import {
  applyXpGain,
  calculateTeamBattleHonorDeltas,
  calculateTeamBattleReward,
  calculateTeamBonuses,
  getTeamUpgradeCost,
  getTeamUpgradeLevel,
  isHeroEligibleForTeamBattle,
  resolveEquippedPet,
  simulateTeamBattle,
  TEAM_UPGRADE_METADATA,
  TEAM_UPGRADE_TYPES,
  type CombatantInput,
  type Team,
  type TeamBattle,
  type TeamBattleLog,
  type TeamBattleReward,
  type TeamBonuses,
  type TeamRole,
} from '@hero/shared';
import type { GameRepository } from '../../db/repository.js';
import { recordAchievements } from '../achievements/achievements.service.js';
import { loadHeroCombatProfile } from '../heroes/combat-profile.js';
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

  const boosters = await repo.listHeroBoosters(heroId);
  const { combatant } = await loadHeroCombatProfile(repo, hero, {
    skillsBoosterPercent: getActiveBoosterByType(boosters, 'skills', now)?.bonusPercent ?? 0,
    teamSkillsBonusPercent,
  });
  return combatant;
}

async function grantBattleReward(
  repo: GameRepository,
  heroId: string,
  won: boolean,
  winReason: TeamBattleLog['winReason'],
  now: Date,
): Promise<TeamBattleReward> {
  const hero = await repo.findHeroById(heroId);
  if (!hero) return { xp: 0, pilas: 0 };

  const reward = calculateTeamBattleReward(hero.level, won, winReason);
  const xpResult = applyXpGain(hero.level, hero.xp, reward.xp);
  await repo.updateHero(heroId, {
    level: xpResult.level,
    xp: xpResult.xp,
    pilas: hero.pilas + reward.pilas,
  });
  const pets = winReason === 'combat' ? await repo.listHeroPets(heroId) : [];
  await recordAchievements(repo, heroId, {
    team_battles_fought: 1,
    team_battles_won: won ? 1 : 0,
    battles_with_pet: resolveEquippedPet(pets, hero.level) ? 1 : 0,
  });
  return reward;
}

function describeBattleResult(
  log: TeamBattleLog,
  view: {
    isAtk: boolean;
    teamWon: boolean;
    fought: boolean;
    honorDelta: number;
    reward: TeamBattleReward;
  },
): string {
  const honor = `${view.honorDelta >= 0 ? '+' : ''}${view.honorDelta} de Honra do Time`;
  if (log.winReason === 'empty_defender_win') return 'Ninguém apareceu dos dois lados. A Honra ficou igual.';
  if (log.winReason === 'walkover' && !view.fought) {
    return `Ninguém do seu time se apresentou e o combate foi perdido por W.O. (${honor}).`;
  }
  const attackerKos = log.rounds.filter((r) => r.winnerHeroId === r.attackerHeroId).length;
  const defenderKos = log.rounds.length - attackerKos;
  const [ours, theirs] = view.isAtk ? [attackerKos, defenderKos] : [defenderKos, attackerKos];
  const summary =
    log.winReason === 'walkover'
      ? 'O adversário não apareceu: vitória por W.O.'
      : `Nocautes: ${ours} a ${theirs}.${log.mvp ? ` Destaque: ${log.mvp.name}, com ${log.mvp.knockouts}.` : ''}`;
  return `${summary} ${honor}. Você recebeu ${view.reward.xp} XP e ${view.reward.pilas} Pilas.`;
}

/** Tira fichas e golpes do log: a lista do time só precisa do resumo. */
function summarizeBattle(battle: TeamBattle): TeamBattle {
  if (!battle.battleLog) return battle;
  const { fighters: _fighters, ...log } = battle.battleLog;
  return {
    ...battle,
    battleLog: { ...log, rounds: log.rounds.map(({ turns: _turns, ...round }) => round) },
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

    if (!(await repo.claimTeamBattleResolution(battle.id, now.toISOString()))) continue;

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

    // Quem saiu (ou foi expulso) depois de se apresentar não luta mais por este time
    const currentTeamOf = new Map(
      [...attackerMembers, ...defenderMembers].map((m) => [m.heroId, m.teamId]),
    );
    const participants = freshBattle.participants.filter(
      (p) => currentTeamOf.get(p.heroId) === p.teamId,
    );

    for (const p of participants) {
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

    const presentIds = new Set(participants.map((p) => p.heroId));
    // Time que não mandou ninguém também precisa saber que perdeu por W.O.
    const absentees = [...attackerMembers, ...defenderMembers].filter(
      (m) =>
        !presentIds.has(m.heroId) &&
        !participants.some((p) => p.teamId === m.teamId) &&
        isHeroEligibleForTeamBattle(m.joinedAt, battle.scheduledAt),
    );

    for (const { heroId, teamId } of [...participants, ...absentees]) {
      const fought = presentIds.has(heroId);
      const isAtk = teamId === attackerTeam.id;
      const teamWon = isAtk === attackerWon;
      const opponent = isAtk ? defenderTeam : attackerTeam;
      const honorDelta = isAtk ? deltas.attackerHonorDelta : deltas.defenderHonorDelta;
      const reward = fought
        ? await grantBattleReward(repo, heroId, teamWon, log.winReason, now)
        : { xp: 0, pilas: 0 };

      await repo.createHeroMessage({
        heroId,
        kind: 'team_battle',
        title: `${teamWon ? 'Vitória' : 'Derrota'} do time contra ${opponent.name}`,
        body: describeBattleResult(log, { isAtk, teamWon, fought, honorDelta, reward }),
        metadata: {
          battleId: freshBattle.id,
          phase: 'resolved',
          teamId,
          opponentTeamName: opponent.name,
          won: teamWon,
          honorDelta,
        },
        createdAt: now.toISOString(),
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
    battles: battles.map(summarizeBattle),
    upgrades,
    myPendingInvites,
  };
}
