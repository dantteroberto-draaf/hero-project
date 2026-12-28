import {
  DAILY_PATROL_BASE_BONUS,
  DAILY_PATROL_STREAK_MAX_PCT,
  DAILY_PATROL_STREAK_STEP_PCT,
  DAILY_PATROL_TASKS_CONFIG,
} from '../constants/game.js';
import type {
  DailyPatrolRecord,
  DailyPatrolState,
  DailyPatrolTaskProgress,
  DailyPatrolTaskType,
} from '../types/phase2.js';

/**
 * Subtrai 1 dia calendário de uma data `YYYY-MM-DD` (via meio-dia UTC para evitar DST).
 */
export function getPreviousBrtDate(dateBrt: string): string {
  const parts = dateBrt.split('-').map(Number);
  const year = parts[0] ?? 1970;
  const month = (parts[1] ?? 1) - 1;
  const day = parts[2] ?? 1;
  const dt = new Date(Date.UTC(year, month, day, 12, 0, 0));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

/**
 * Calcula a nova ofensiva diária (streak) ao concluir o bônus da Patrulha do Dia.
 */
export function calculateNextPatrolStreak(
  lastCompletedDate: string | null,
  todayBrt: string,
  currentStreak: number,
): number {
  const normalizedCurrent = Math.max(0, Math.floor(currentStreak));
  if (lastCompletedDate === todayBrt) {
    return normalizedCurrent;
  }
  if (lastCompletedDate === getPreviousBrtDate(todayBrt)) {
    return normalizedCurrent + 1;
  }
  return 1;
}

/**
 * Retorna a ofensiva efetiva exibida no dia (0 se o jogador quebrou a sequência).
 */
export function getEffectivePatrolStreak(
  lastCompletedDate: string | null,
  todayBrt: string,
  currentStreak: number,
): number {
  const normalizedCurrent = Math.max(0, Math.floor(currentStreak));
  if (lastCompletedDate === todayBrt || lastCompletedDate === getPreviousBrtDate(todayBrt)) {
    return normalizedCurrent;
  }
  return 0;
}

/**
 * Recompensas do pacote bônus diário aplicando o multiplicador de ofensiva sobre Pilas.
 */
export function getDailyPatrolBonusRewards(streak: number): {
  pilas: number;
  churros: number;
  xp: number;
} {
  const bonusPct = Math.min(
    DAILY_PATROL_STREAK_MAX_PCT,
    Math.max(0, Math.floor(streak) - 1) * DAILY_PATROL_STREAK_STEP_PCT,
  );
  return {
    pilas: Math.round(DAILY_PATROL_BASE_BONUS.pilas * (1 + bonusPct / 100)),
    churros: DAILY_PATROL_BASE_BONUS.churros,
    xp: DAILY_PATROL_BASE_BONUS.xp,
  };
}

function getTaskProgressRaw(
  record: DailyPatrolRecord,
  taskType: DailyPatrolTaskType,
): { current: number; claimed: boolean } {
  switch (taskType) {
    case 'missions':
      return { current: record.missionsCompleted, claimed: record.missionsClaimed };
    case 'training':
      return { current: record.trainingsCompleted, claimed: record.trainingClaimed };
    case 'duels':
      return { current: record.duelsCompleted, claimed: record.duelsClaimed };
  }
}

export function buildDailyPatrolState(
  record: DailyPatrolRecord,
  heroStreakInfo: { streak: number; bestStreak: number; lastCompletedDate: string | null },
  todayBrt: string,
): DailyPatrolState {
  const tasks: DailyPatrolTaskProgress[] = DAILY_PATROL_TASKS_CONFIG.map((cfg) => {
    const raw = getTaskProgressRaw(record, cfg.type);
    const cappedCurrent = Math.min(cfg.target, Math.max(0, raw.current));
    const canClaim = cappedCurrent >= cfg.target && !raw.claimed;
    return {
      type: cfg.type,
      label: cfg.label,
      description: cfg.description,
      current: cappedCurrent,
      target: cfg.target,
      rewardPilas: cfg.rewardPilas,
      rewardXp: cfg.rewardXp,
      claimed: raw.claimed,
      canClaim,
    };
  });

  const allTasksCompleted = tasks.every((t) => t.current >= t.target);
  const canClaimBonus = allTasksCompleted && !record.bonusClaimed;
  const effectiveStreak = getEffectivePatrolStreak(
    heroStreakInfo.lastCompletedDate,
    todayBrt,
    heroStreakInfo.streak,
  );
  const previewStreak = record.bonusClaimed
    ? effectiveStreak
    : calculateNextPatrolStreak(heroStreakInfo.lastCompletedDate, todayBrt, heroStreakInfo.streak);
  const bonus = getDailyPatrolBonusRewards(previewStreak);

  const claimableCount =
    tasks.filter((t) => t.canClaim).length + (canClaimBonus ? 1 : 0);

  return {
    dateBrt: todayBrt,
    streak: effectiveStreak,
    bestStreak: Math.max(0, heroStreakInfo.bestStreak),
    tasks,
    allTasksCompleted,
    bonusClaimed: record.bonusClaimed,
    canClaimBonus,
    bonusPilas: bonus.pilas,
    bonusChurros: bonus.churros,
    bonusXp: bonus.xp,
    claimableCount,
  };
}
