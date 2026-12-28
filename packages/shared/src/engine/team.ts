import {
  TEAM_BASE_CAPACITY,
  TEAM_BATTLE_PROTECTION_MINUTES,
  TEAM_CAPACITY_PER_LEVEL,
  TEAM_ELO_K_FACTOR,
  TEAM_MAX_UPGRADE_LEVEL,
  TEAM_MISSION_REWARDS_PERCENT_PER_LEVEL,
  TEAM_REGEN_PERCENT_PER_LEVEL,
  TEAM_SKILLS_BASE_PERCENT_PER_LEVEL,
  TEAM_UPGRADE_METADATA,
} from '../constants/game.js';
import type {
  Team,
  TeamBattle,
  TeamBattleLog,
  TeamBattleMvp,
  TeamBattleRoundLog,
  TeamBattleTurn,
  TeamBonuses,
  TeamRole,
  TeamUpgradeType,
} from '../types/team.js';
import { clamp, createSeededRng, simulateCombat, type CombatantInput } from './combat.js';
import { calculateMaxHp } from './stats.js';

export const EMPTY_TEAM_BONUSES: Readonly<TeamBonuses> = {
  maxMembers: 0,
  missionRewardsBonusPercent: 0,
  regenBonusPercent: 0,
  skillsBaseBonusPercent: 0,
};

export function calculateTeamBonuses(
  team: Pick<
    Team,
    | 'upgradeCapacityLevel'
    | 'upgradeMissionRewardsLevel'
    | 'upgradeRegenLevel'
    | 'upgradeSkillsLevel'
  > | null,
): TeamBonuses {
  if (!team) {
    return { ...EMPTY_TEAM_BONUSES };
  }

  return {
    maxMembers: TEAM_BASE_CAPACITY + Math.max(0, team.upgradeCapacityLevel) * TEAM_CAPACITY_PER_LEVEL,
    missionRewardsBonusPercent:
      Math.max(0, team.upgradeMissionRewardsLevel) * TEAM_MISSION_REWARDS_PERCENT_PER_LEVEL,
    regenBonusPercent: Math.max(0, team.upgradeRegenLevel) * TEAM_REGEN_PERCENT_PER_LEVEL,
    skillsBaseBonusPercent:
      Math.max(0, team.upgradeSkillsLevel) * TEAM_SKILLS_BASE_PERCENT_PER_LEVEL,
  };
}

export function getTeamUpgradeLevel(team: Team, upgradeType: TeamUpgradeType): number {
  switch (upgradeType) {
    case 'capacity':
      return team.upgradeCapacityLevel;
    case 'mission_rewards':
      return team.upgradeMissionRewardsLevel;
    case 'regen':
      return team.upgradeRegenLevel;
    case 'skills':
      return team.upgradeSkillsLevel;
  }
}

export interface TeamUpgradeCost {
  type: TeamUpgradeType;
  currentLevel: number;
  nextLevel: number;
  maxLevel: number;
  pilas: number;
  churros: number;
  isMaxed: boolean;
}

export function getTeamUpgradeCost(
  upgradeType: TeamUpgradeType,
  currentLevel: number,
): TeamUpgradeCost {
  const safeLevel = Math.max(0, Math.floor(currentLevel));
  const meta = TEAM_UPGRADE_METADATA[upgradeType];
  const isMaxed = safeLevel >= TEAM_MAX_UPGRADE_LEVEL;

  return {
    type: upgradeType,
    currentLevel: safeLevel,
    nextLevel: isMaxed ? TEAM_MAX_UPGRADE_LEVEL : safeLevel + 1,
    maxLevel: TEAM_MAX_UPGRADE_LEVEL,
    pilas: isMaxed ? 0 : Math.floor(meta.basePilas * Math.pow(1.65, safeLevel)),
    churros: isMaxed ? 0 : (safeLevel + 1) * meta.baseChurros,
    isMaxed,
  };
}

export function canManageTeam(role: TeamRole | null | undefined): boolean {
  return role === 'lider' || role === 'comandante';
}

export function canKickMember(actorRole: TeamRole, targetRole: TeamRole): boolean {
  if (actorRole === 'lider') {
    return targetRole === 'comandante' || targetRole === 'membro';
  }
  if (actorRole === 'comandante') {
    return targetRole === 'membro';
  }
  return false;
}

/**
 * Um herói só pode se apresentar para um combate de time se entrou no time
 * ANTES (ou exatamente no instante) em que o combate foi agendado.
 */
export function isHeroEligibleForTeamBattle(
  joinedAtIso: string,
  battleScheduledAtIso: string,
): boolean {
  const joinedMs = new Date(joinedAtIso).getTime();
  const scheduledMs = new Date(battleScheduledAtIso).getTime();
  if (Number.isNaN(joinedMs) || Number.isNaN(scheduledMs)) return false;
  return joinedMs <= scheduledMs;
}

export function calculateTeamBattleHonorDeltas(
  attackerHonor: number,
  defenderHonor: number,
  attackerWon: boolean,
  winReason: TeamBattleLog['winReason'] = 'combat',
): { attackerHonorDelta: number; defenderHonorDelta: number } {
  if (winReason === 'empty_defender_win') {
    return { attackerHonorDelta: 0, defenderHonorDelta: 0 };
  }

  const expectedAttacker =
    1 / (1 + Math.pow(10, (defenderHonor - attackerHonor) / 400));

  if (attackerWon) {
    const raw = TEAM_ELO_K_FACTOR * (1 - expectedAttacker);
    const delta = clamp(8, 48, Math.round(raw));
    return { attackerHonorDelta: delta, defenderHonorDelta: -delta };
  }

  const raw = TEAM_ELO_K_FACTOR * expectedAttacker;
  const delta = clamp(8, 48, Math.round(raw));
  return { attackerHonorDelta: -delta, defenderHonorDelta: delta };
}

export interface TeamBattleReward {
  xp: number;
  pilas: number;
}

/** Bônus de quem se apresentou. Vitória por W.O. paga metade; se ninguém veio, não paga. */
export function calculateTeamBattleReward(
  heroLevel: number,
  won: boolean,
  winReason: TeamBattleLog['winReason'],
): TeamBattleReward {
  if (winReason === 'empty_defender_win') return { xp: 0, pilas: 0 };
  const share = !won ? 0.25 : winReason === 'walkover' ? 0.5 : 1;
  const level = Math.max(1, Math.floor(heroLevel));
  return {
    xp: Math.round((60 + level * 15) * share),
    pilas: Math.round((80 + level * 20) * share),
  };
}

export type TeamAttackBlock =
  | { reason: 'attack_in_progress' }
  | { reason: 'defender_busy' }
  | { reason: 'defender_protected'; until: string };

type BattleWindow = Pick<
  TeamBattle,
  'attackerTeamId' | 'defenderTeamId' | 'status' | 'resolvedAt'
>;

/**
 * Regras de ataque: cada time tem no máximo 1 ataque e 1 defesa marcados ao mesmo tempo, e quem
 * acabou de ser atacado ganha uma folga. Devolve o motivo do bloqueio ou `null` se pode atacar.
 */
export function findTeamAttackBlock(
  attackerTeamId: string,
  defenderTeamId: string,
  battles: readonly BattleWindow[],
  now: Date,
): TeamAttackBlock | null {
  const scheduled = battles.filter((b) => b.status === 'scheduled');
  if (scheduled.some((b) => b.attackerTeamId === attackerTeamId)) {
    return { reason: 'attack_in_progress' };
  }
  if (scheduled.some((b) => b.defenderTeamId === defenderTeamId)) {
    return { reason: 'defender_busy' };
  }
  const lastDefense = Math.max(
    ...battles
      .filter((b) => b.status === 'resolved' && b.defenderTeamId === defenderTeamId && b.resolvedAt)
      .map((b) => Date.parse(b.resolvedAt as string)),
    -Infinity,
  );
  const until = lastDefense + TEAM_BATTLE_PROTECTION_MINUTES * 60_000;
  return until > now.getTime()
    ? { reason: 'defender_protected', until: new Date(until).toISOString() }
    : null;
}

export interface SimulateTeamBattleInput {
  attackerTeam: { id: string; name: string };
  defenderTeam: { id: string; name: string };
  attackerFighters: readonly CombatantInput[];
  defenderFighters: readonly CombatantInput[];
  seed: string;
}

interface QueueEntry {
  fighter: CombatantInput;
  side: 'attacker' | 'defender';
  maxHp: number;
  currentHp: number;
  knockouts: number;
  damage: number;
}

/** Fila do mais fraco para o mais forte: os veteranos entram por último para fechar a conta. */
function buildQueue(fighters: readonly CombatantInput[], side: QueueEntry['side']): QueueEntry[] {
  return [...fighters]
    .sort((a, b) => a.level - b.level)
    .map((fighter) => {
      const maxHp = calculateMaxHp(fighter.stats.resistencia, fighter.level);
      return { fighter, side, maxHp, currentHp: maxHp, knockouts: 0, damage: 0 };
    });
}

function pickMvp(entries: readonly QueueEntry[]): TeamBattleMvp | null {
  const [best] = [...entries].sort((a, b) => b.knockouts - a.knockouts || b.damage - a.damage);
  if (!best || best.damage <= 0) return null;
  return {
    heroId: best.fighter.id,
    name: best.fighter.name,
    side: best.side,
    knockouts: best.knockouts,
    damage: best.damage,
  };
}

/**
 * Combate eliminatório em fila 1v1: o vencedor continua na arena com o HP que sobrou e encara o
 * próximo, até um dos lados ficar sem ninguém.
 */
export function simulateTeamBattle(input: SimulateTeamBattleInput): TeamBattleLog {
  const attackers = buildQueue(input.attackerFighters, 'attacker');
  const defenders = buildQueue(input.defenderFighters, 'defender');
  const everyone = [...attackers, ...defenders];

  const result = (
    outcome: Pick<TeamBattleLog, 'winnerTeamId' | 'winReason' | 'attackerSurvivors' | 'defenderSurvivors'>,
    rounds: TeamBattleRoundLog[] = [],
  ): TeamBattleLog => ({
    attackerTeamId: input.attackerTeam.id,
    attackerTeamName: input.attackerTeam.name,
    defenderTeamId: input.defenderTeam.id,
    defenderTeamName: input.defenderTeam.name,
    attackerInitialCount: attackers.length,
    defenderInitialCount: defenders.length,
    ...outcome,
    rounds,
    mvp: pickMvp(everyone),
    fighters: everyone.map(({ fighter, side, maxHp }) => ({
      heroId: fighter.id,
      name: fighter.name,
      level: fighter.level,
      maxHp,
      side,
      ...(fighter.visual ? { visual: fighter.visual } : {}),
      ...(fighter.pet ? { petName: fighter.pet.name } : {}),
    })),
  });

  if (attackers.length === 0 || defenders.length === 0) {
    const attackerWins = attackers.length > 0;
    return result({
      winnerTeamId: attackerWins ? input.attackerTeam.id : input.defenderTeam.id,
      winReason: everyone.length === 0 ? 'empty_defender_win' : 'walkover',
      attackerSurvivors: attackers.length,
      defenderSurvivors: defenders.length,
    });
  }

  const rng = createSeededRng(input.seed);
  const rounds: TeamBattleRoundLog[] = [];
  let atkIdx = 0;
  let defIdx = 0;

  while (atkIdx < attackers.length && defIdx < defenders.length) {
    const atk = attackers[atkIdx]!;
    const def = defenders[defIdx]!;
    const before = { attacker: atk.currentHp, defender: def.currentHp };

    const log = simulateCombat(atk.fighter, def.fighter, {
      rng,
      attackerStartHp: atk.currentHp,
      defenderStartHp: def.currentHp,
    });

    const dealt = { attacker: 0, defender: 0 };
    const turns = log.turns.map((turn): TeamBattleTurn => {
      const by = turn.attackerId === atk.fighter.id ? 'attacker' : 'defender';
      dealt[by] += turn.damage;
      [atk.currentHp, def.currentHp] =
        by === 'attacker'
          ? [turn.attackerHpAfter, turn.defenderHpAfter]
          : [turn.defenderHpAfter, turn.attackerHpAfter];
      return {
        by,
        damage: turn.damage,
        attackerHp: atk.currentHp,
        defenderHp: def.currentHp,
        ...(turn.isCrit ? { crit: true as const } : {}),
        ...(turn.isDodge ? { dodge: true as const } : {}),
        ...(turn.luckEffect ? { luck: turn.luckEffect } : {}),
        ...(turn.petEvent ? { pet: turn.petEvent.effectKey } : {}),
      };
    });

    const attackerWon = log.winnerId === atk.fighter.id;
    const [winner, loser] = attackerWon ? [atk, def] : [def, atk];
    winner.currentHp = Math.max(1, winner.currentHp);
    winner.knockouts += 1;
    atk.damage += dealt.attacker;
    def.damage += dealt.defender;

    rounds.push({
      roundNumber: rounds.length + 1,
      attackerHeroId: atk.fighter.id,
      attackerHeroName: atk.fighter.name,
      defenderHeroId: def.fighter.id,
      defenderHeroName: def.fighter.name,
      winnerHeroId: winner.fighter.id,
      winnerName: winner.fighter.name,
      winnerRemainingHp: winner.currentHp,
      winnerMaxHp: winner.maxHp,
      totalTurns: log.totalTurns,
      attackerHpBefore: before.attacker,
      attackerHpAfter: atk.currentHp,
      defenderHpBefore: before.defender,
      defenderHpAfter: def.currentHp,
      attackerDamage: dealt.attacker,
      defenderDamage: dealt.defender,
      loserHeroId: loser.fighter.id,
      finish: loser.currentHp <= 0 ? 'knockout' : 'decision',
      turns,
    });

    if (attackerWon) defIdx += 1;
    else atkIdx += 1;
  }

  const attackerSurvivors = attackers.length - atkIdx;
  return result(
    {
      winnerTeamId: attackerSurvivors > 0 ? input.attackerTeam.id : input.defenderTeam.id,
      winReason: 'combat',
      attackerSurvivors,
      defenderSurvivors: defenders.length - defIdx,
    },
    rounds,
  );
}
