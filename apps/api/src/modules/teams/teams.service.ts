import {
  calculateEffectiveStats,
  calculateTeamBattleHonorDeltas,
  calculateTeamBonuses,
  getTeamUpgradeCost,
  getTeamUpgradeLevel,
  isHeroEligibleForTeamBattle,
  simulateTeamBattle,
  TEAM_UPGRADE_METADATA,
  TEAM_UPGRADE_TYPES,
  type CombatantInput,
  type Team,
  type TeamBattle,
  type TeamBonuses,
  type TeamRole,
} from '@hero/shared';
import type { GameRepository } from '../../db/repository.js';
import { recordAchievements } from '../achievements/achievements.service.js';
import { getActiveBoosterByType } from '../heroes/hero-state.service.js';

export interface ResolvedTeamUpgradeView {
  type: (typeof TEAM_UPGRADE_TYPES)[number];
  label: string;
  description: string;
  unitLabel: string;
  perLevel: number;
  currentLevel: number;
  nextLevel: number;
  maxLevel: number;
  currentBonusValue: number;
  nextBonusValue: number;
  costPilas: number;
  costChurros: number;
  isMaxed: boolean;
}

export function buildTeamUpgradesView(team: Team, bonuses: TeamBonuses): ResolvedTeamUpgradeView[] {
  return TEAM_UPGRADE_TYPES.map((type) => {
    const meta = TEAM_UPGRADE_METADATA[type];
    const currentLevel = getTeamUpgradeLevel(team, type);
    const cost = getTeamUpgradeCost(type, currentLevel);
    let currentBonusValue = 0;
    if (type === 'capacity') currentBonusValue = bonuses.maxMembers;
    else if (type === 'mission_rewards') currentBonusValue = bonuses.missionRewardsBonusPercent;
    else if (type === 'regen') currentBonusValue = bonuses.regenBonusPercent;
    else currentBonusValue = bonuses.skillsBaseBonusPercent;

    return {
      type,
      label: meta.label,
      description: meta.description,
      unitLabel: meta.unitLabel,
      perLevel: meta.perLevel,
      currentLevel: cost.currentLevel,
      nextLevel: cost.nextLevel,
      maxLevel: cost.maxLevel,
      currentBonusValue,
      nextBonusValue: cost.isMaxed ? currentBonusValue : currentBonusValue + meta.perLevel,
      costPilas: cost.pilas,
      costChurros: cost.churros,
      isMaxed: cost.isMaxed,
    };
  });
}

async function buildCombatantForHero(
  repo: GameRepository,
  heroId: string,
  teamSkillsBonusPercent: number,
  now: Date,
): Promise<CombatantInput | null> {
  const hero = await repo.findHeroById(heroId);
  if (!hero) return null;

  const [inventory, boosters] = await Promise.all([
    repo.listHeroInventory(heroId),
    repo.listHeroBoosters(heroId),
  ]);
  const skillsBooster = getActiveBoosterByType(boosters, 'skills', now);

  const effective = calculateEffectiveStats({
    baseStats: hero.stats,
    equippedItems: inventory,
    skillsBoosterPercent: skillsBooster?.bonusPercent ?? 0,
    teamSkillsBonusPercent,
  });

  return {
    id: hero.id,
    name: hero.name,
    title: hero.title,
    level: hero.level,
    stats: effective.stats,
    weaponDamage: effective.weaponDamage,
    specialEffects: effective.specialEffects,
  };
}

/**
 * Resolve automaticamente todos os combates agendados cujo `startsAt <= now`.
 * Também garante que heróis dev NPC (`userId` iniciado em `dev-rival-`) elegíveis
 * se apresentem automaticamente para manter o modo local divertido e responsivo.
 */
export async function resolveDueTeamBattles(
  repo: GameRepository,
  now: Date,
): Promise<TeamBattle[]> {
  const dueBattles = await repo.listScheduledTeamBattlesDue(now.toISOString());
  const resolved: TeamBattle[] = [];

  for (const battle of dueBattles) {
    const [attackerTeam, defenderTeam] = await Promise.all([
      repo.findTeamById(battle.attackerTeamId),
      repo.findTeamById(battle.defenderTeamId),
    ]);

    if (!attackerTeam || !defenderTeam) {
      continue;
    }

    const attackerBonuses = calculateTeamBonuses(attackerTeam);
    const defenderBonuses = calculateTeamBonuses(defenderTeam);

    const [attackerMembers, defenderMembers] = await Promise.all([
      repo.listTeamMembers(attackerTeam.id),
      repo.listTeamMembers(defenderTeam.id),
    ]);

    const checkedInIds = new Set(battle.participants.map((p) => p.heroId));
    for (const member of [...attackerMembers, ...defenderMembers]) {
      if (checkedInIds.has(member.heroId)) continue;
      if (!isHeroEligibleForTeamBattle(member.joinedAt, battle.scheduledAt)) continue;
      const hero = await repo.findHeroById(member.heroId);
      if (hero?.userId.startsWith('dev-rival-')) {
        await repo.addTeamBattleParticipant({
          battleId: battle.id,
          teamId: member.teamId,
          heroId: member.heroId,
          checkedInAt: now.toISOString(),
        });
        checkedInIds.add(member.heroId);
      }
    }

    const freshBattle = (await repo.findTeamBattleById(battle.id)) ?? battle;
    const atkFighters: CombatantInput[] = [];
    const defFighters: CombatantInput[] = [];

    for (const p of freshBattle.participants) {
      if (p.teamId === attackerTeam.id) {
        const fighter = await buildCombatantForHero(
          repo,
          p.heroId,
          attackerBonuses.skillsBaseBonusPercent,
          now,
        );
        if (fighter) atkFighters.push(fighter);
      } else if (p.teamId === defenderTeam.id) {
        const fighter = await buildCombatantForHero(
          repo,
          p.heroId,
          defenderBonuses.skillsBaseBonusPercent,
          now,
        );
        if (fighter) defFighters.push(fighter);
      }
    }

    const log = simulateTeamBattle({
      attackerTeam: { id: attackerTeam.id, name: attackerTeam.name },
      defenderTeam: { id: defenderTeam.id, name: defenderTeam.name },
      attackerFighters: atkFighters,
      defenderFighters: defFighters,
      seed: `${freshBattle.id}:${freshBattle.startsAt}`,
    });

    const attackerWon = log.winnerTeamId === attackerTeam.id;
    const deltas = calculateTeamBattleHonorDeltas(
      attackerTeam.honor,
      defenderTeam.honor,
      attackerWon,
      log.winReason,
    );

    await Promise.all([
      repo.updateTeam(attackerTeam.id, {
        honor: Math.max(0, attackerTeam.honor + deltas.attackerHonorDelta),
      }),
      repo.updateTeam(defenderTeam.id, {
        honor: Math.max(0, defenderTeam.honor + deltas.defenderHonorDelta),
      }),
    ]);

    const updated = await repo.updateTeamBattle(freshBattle.id, {
      status: 'resolved',
      winnerTeamId: log.winnerTeamId,
      attackerHonorDelta: deltas.attackerHonorDelta,
      defenderHonorDelta: deltas.defenderHonorDelta,
      battleLog: log,
      resolvedAt: now.toISOString(),
    });

    const resolvedIso = now.toISOString();
    for (const p of freshBattle.participants) {
      const isAtk = p.teamId === attackerTeam.id;
      const teamWon = isAtk ? attackerWon : !attackerWon;
      const opponentTeamName = isAtk ? defenderTeam.name : attackerTeam.name;
      const honorDelta = isAtk ? deltas.attackerHonorDelta : deltas.defenderHonorDelta;
      await recordAchievements(repo, p.heroId, {
        team_battles_fought: 1,
        team_battles_won: teamWon ? 1 : 0,
      });
      await repo.createHeroMessage({
        heroId: p.heroId,
        kind: 'team_battle',
        title: teamWon
          ? `Vitória do time vs ${opponentTeamName}!`
          : `Derrota do time vs ${opponentTeamName}`,
        body: teamWon
          ? `Seu time venceu o combate agendado contra ${opponentTeamName}! (${honorDelta >= 0 ? '+' : ''}${honorDelta} Honra do Time)`
          : `Seu time perdeu o combate contra ${opponentTeamName} (${honorDelta} Honra do Time). Hora de treinar mais!`,
        metadata: {
          battleId: freshBattle.id,
          teamId: p.teamId,
          opponentTeamName,
          won: teamWon,
          honorDelta,
        },
        createdAt: resolvedIso,
      });
    }

    resolved.push(updated);
  }

  return resolved;
}

export async function buildMyTeamPayload(
  repo: GameRepository,
  heroId: string,
  now: Date,
) {
  await resolveDueTeamBattles(repo, now);

  const member = await repo.findTeamMemberByHeroId(heroId);
  const myPendingInvites = await repo.listTeamInvitesForHero(heroId);

  if (!member) {
    return {
      team: null,
      bonuses: null,
      myRole: null as TeamRole | null,
      myJoinedAt: null as string | null,
      myTeamRank: null as number | null,
      members: [],
      pendingInvites: [],
      messages: [],
      battles: [],
      upgrades: [],
      myPendingInvites,
    };
  }

  const team = await repo.findTeamById(member.teamId);
  if (!team) {
    return {
      team: null,
      bonuses: null,
      myRole: null as TeamRole | null,
      myJoinedAt: null as string | null,
      myTeamRank: null as number | null,
      members: [],
      pendingInvites: [],
      messages: [],
      battles: [],
      upgrades: [],
      myPendingInvites,
    };
  }

  const [members, pendingInvites, messages, battles, myTeamRank] = await Promise.all([
    repo.listTeamMembers(team.id),
    repo.listPendingTeamInvitesForTeam(team.id),
    repo.listTeamMessages(team.id, 60),
    repo.listTeamBattlesForTeam(team.id, 20),
    repo.findTeamRank(team.id),
  ]);

  const bonuses = calculateTeamBonuses(team);
  const upgrades = buildTeamUpgradesView(team, bonuses);

  return {
    team,
    bonuses,
    myRole: member.role,
    myJoinedAt: member.joinedAt,
    myTeamRank,
    members,
    pendingInvites,
    messages,
    battles,
    upgrades,
    myPendingInvites,
  };
}
