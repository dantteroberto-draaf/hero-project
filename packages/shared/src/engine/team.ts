import {
  TEAM_BASE_CAPACITY,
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
  TeamBattleLog,
  TeamBattleRoundLog,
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

export interface SimulateTeamBattleInput {
  attackerTeam: { id: string; name: string };
  defenderTeam: { id: string; name: string };
  attackerFighters: readonly CombatantInput[];
  defenderFighters: readonly CombatantInput[];
  seed: string;
}

/**
 * Simula combate eliminatório entre times no estilo Hero Zero:
 * os combatentes se enfrentam em fila e o vencedor permanece em campo
 * mantendo o HP restante para a próxima rodada.
 */
export function simulateTeamBattle(input: SimulateTeamBattleInput): TeamBattleLog {
  const attackerInitialCount = input.attackerFighters.length;
  const defenderInitialCount = input.defenderFighters.length;

  if (attackerInitialCount === 0 && defenderInitialCount === 0) {
    return {
      attackerTeamId: input.attackerTeam.id,
      attackerTeamName: input.attackerTeam.name,
      defenderTeamId: input.defenderTeam.id,
      defenderTeamName: input.defenderTeam.name,
      winnerTeamId: input.defenderTeam.id,
      winReason: 'empty_defender_win',
      attackerInitialCount: 0,
      defenderInitialCount: 0,
      attackerSurvivors: 0,
      defenderSurvivors: 0,
      rounds: [],
    };
  }

  if (defenderInitialCount === 0) {
    return {
      attackerTeamId: input.attackerTeam.id,
      attackerTeamName: input.attackerTeam.name,
      defenderTeamId: input.defenderTeam.id,
      defenderTeamName: input.defenderTeam.name,
      winnerTeamId: input.attackerTeam.id,
      winReason: 'walkover',
      attackerInitialCount,
      defenderInitialCount: 0,
      attackerSurvivors: attackerInitialCount,
      defenderSurvivors: 0,
      rounds: [],
    };
  }

  if (attackerInitialCount === 0) {
    return {
      attackerTeamId: input.attackerTeam.id,
      attackerTeamName: input.attackerTeam.name,
      defenderTeamId: input.defenderTeam.id,
      defenderTeamName: input.defenderTeam.name,
      winnerTeamId: input.defenderTeam.id,
      winReason: 'walkover',
      attackerInitialCount: 0,
      defenderInitialCount,
      attackerSurvivors: 0,
      defenderSurvivors: defenderInitialCount,
      rounds: [],
    };
  }

  const rng = createSeededRng(input.seed);
  const attackerQueue = input.attackerFighters.map((fighter) => ({
    fighter,
    maxHp: calculateMaxHp(fighter.stats.resistencia, fighter.level),
    currentHp: calculateMaxHp(fighter.stats.resistencia, fighter.level),
  }));
  const defenderQueue = input.defenderFighters.map((fighter) => ({
    fighter,
    maxHp: calculateMaxHp(fighter.stats.resistencia, fighter.level),
    currentHp: calculateMaxHp(fighter.stats.resistencia, fighter.level),
  }));

  const rounds: TeamBattleRoundLog[] = [];
  let atkIdx = 0;
  let defIdx = 0;
  let roundNumber = 1;

  while (atkIdx < attackerQueue.length && defIdx < defenderQueue.length) {
    const atkEntry = attackerQueue[atkIdx]!;
    const defEntry = defenderQueue[defIdx]!;

    const log = simulateCombat(atkEntry.fighter, defEntry.fighter, {
      rng,
      attackerStartHp: atkEntry.currentHp,
      defenderStartHp: defEntry.currentHp,
    });

    const lastTurn = log.turns[log.turns.length - 1];
    const atkWonRound = log.winnerId === atkEntry.fighter.id;

    if (lastTurn) {
      if (lastTurn.attackerId === atkEntry.fighter.id) {
        atkEntry.currentHp = lastTurn.attackerHpAfter;
        defEntry.currentHp = lastTurn.defenderHpAfter;
      } else {
        defEntry.currentHp = lastTurn.attackerHpAfter;
        atkEntry.currentHp = lastTurn.defenderHpAfter;
      }
    }

    const winnerEntry = atkWonRound ? atkEntry : defEntry;
    const winnerRemainingHp = Math.max(1, winnerEntry.currentHp);
    winnerEntry.currentHp = winnerRemainingHp;

    rounds.push({
      roundNumber,
      attackerHeroId: atkEntry.fighter.id,
      attackerHeroName: atkEntry.fighter.name,
      defenderHeroId: defEntry.fighter.id,
      defenderHeroName: defEntry.fighter.name,
      winnerHeroId: winnerEntry.fighter.id,
      winnerName: winnerEntry.fighter.name,
      winnerRemainingHp,
      winnerMaxHp: winnerEntry.maxHp,
      totalTurns: log.totalTurns,
    });

    if (atkWonRound) {
      defIdx += 1;
    } else {
      atkIdx += 1;
    }
    roundNumber += 1;
  }

  const attackerSurvivors = attackerQueue.length - atkIdx;
  const defenderSurvivors = defenderQueue.length - defIdx;
  const winnerTeamId =
    attackerSurvivors > 0 ? input.attackerTeam.id : input.defenderTeam.id;

  return {
    attackerTeamId: input.attackerTeam.id,
    attackerTeamName: input.attackerTeam.name,
    defenderTeamId: input.defenderTeam.id,
    defenderTeamName: input.defenderTeam.name,
    winnerTeamId,
    winReason: 'combat',
    attackerInitialCount,
    defenderInitialCount,
    attackerSurvivors,
    defenderSurvivors,
    rounds,
  };
}
