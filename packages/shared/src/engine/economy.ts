import {
  BRT_TIMEZONE,
  MAX_DAILY_COURAGE_REFILLS,
  MAX_DAILY_ENERGY_REFILLS,
  TRAINING_ENERGY_COST,
} from '../constants/game.js';

export type RefillResourceType = 'energy' | 'courage';

const brtDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BRT_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Retorna a data no fuso horário de Brasília (America/Sao_Paulo) no formato YYYY-MM-DD.
 */
export function getBrtDateString(date: Date = new Date()): string {
  return brtDateFormatter.format(date);
}

/**
 * Indica se o reset diário (00h BRT) já ocorreu desde `lastResetDate` (YYYY-MM-DD).
 */
export function needsDailyReset(lastResetDate: string, now: Date = new Date()): boolean {
  return getBrtDateString(now) > lastResetDate;
}

/**
 * Custo em Pilas para recarga instantânea diária de Energia ou Coragem:
 *   CustoRecarga(L, r) = floor(50 * L^1.2 * (1 + 0.5 * r))
 * onde `r = 0` na 1ª recarga do dia e `r = 1` na 2ª (+50%).
 */
export function getDailyRefillCost(heroLevel: number, refillsUsedToday: number): number {
  const safeLevel = Math.max(1, Math.floor(heroLevel));
  const safeRefills = Math.max(0, Math.floor(refillsUsedToday));
  return Math.floor(50 * Math.pow(safeLevel, 1.2) * (1 + 0.5 * safeRefills));
}

/**
 * Verifica se o jogador ainda tem recargas diárias disponíveis para o recurso.
 */
export function canPurchaseDailyRefill(
  refillsUsedToday: number,
  resourceType: RefillResourceType,
): boolean {
  const limit =
    resourceType === 'energy' ? MAX_DAILY_ENERGY_REFILLS : MAX_DAILY_COURAGE_REFILLS;
  return Math.max(0, Math.floor(refillsUsedToday)) < limit;
}

/**
 * Verifica se o jogador possui Energia de Treino suficiente para iniciar uma sessão.
 */
export function canStartTraining(trainingEnergy: number): boolean {
  return Math.max(0, Math.floor(trainingEnergy)) >= TRAINING_ENERGY_COST;
}

/**
 * Custo legado em Pilas (mantido como referência).
 * No fluxo atual, treinos consomem Energia de Treino (`TRAINING_ENERGY_COST`).
 */
export function getTrainingPilasCost(currentStatValue: number): number {
  const safeStat = Math.max(1, Math.floor(currentStatValue));
  return Math.floor(15 * Math.pow(safeStat, 1.35));
}

/**
 * Duração em segundos de uma sessão de treino do MVP, escalando suavemente com o atributo.
 */
export function getTrainingDurationSeconds(currentStatValue: number): number {
  const safeStat = Math.max(1, Math.floor(currentStatValue));
  return Math.min(1800, 60 + Math.max(0, safeStat - 10) * 15);
}
