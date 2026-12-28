import {
  COURAGE_REGEN_INTERVAL_SECONDS,
  ENERGY_REGEN_INTERVAL_SECONDS,
  MAX_COURAGE,
  MAX_ENERGY,
} from '../constants/game.js';

export interface ActiveRegenBooster {
  bonusPercent: number;
  expiresAt: Date | string;
}

export interface LazyRegenInput {
  currentValue: number;
  maxValue: number;
  updatedAt: Date | string;
  now?: Date | string;
  baseIntervalSeconds: number;
  booster?: ActiveRegenBooster | null;
  teamBonusPercent?: number;
}

export interface LazyRegenResult {
  value: number;
  gained: number;
  updatedAt: Date;
  effectiveIntervalSeconds: number;
  nextPointInSeconds: number;
  isFull: boolean;
}

function toTimestampMs(value: Date | string): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

/**
 * Intervalo efetivo de regeneração considerando o bônus percentual do energético:
 *   Intervalo_efetivo = Intervalo_base / (1 + bonus_percent / 100)
 */
export function getEffectiveRegenIntervalSeconds(
  baseIntervalSeconds: number,
  bonusPercent: number = 0,
): number {
  return baseIntervalSeconds / (1 + Math.max(0, bonusPercent) / 100);
}

/**
 * Calcula regeneração preguiçosa (lazy regeneration) de forma exata, inclusive quando
 * um energético expira exatamente no meio do intervalo entre `updatedAt` e `now`.
 */
export function calculateLazyRegeneration(input: LazyRegenInput): LazyRegenResult {
  const maxValue = Math.max(0, Math.floor(input.maxValue));
  const clampedCurrent = Math.min(maxValue, Math.max(0, Math.floor(input.currentValue)));
  const updatedAtMs = toTimestampMs(input.updatedAt);
  const nowMs = input.now !== undefined ? toTimestampMs(input.now) : Date.now();
  const baseInterval = input.baseIntervalSeconds;

  const boosterExpiresMs = input.booster ? toTimestampMs(input.booster.expiresAt) : null;
  const boosterBonus = input.booster ? Math.max(0, input.booster.bonusPercent) : 0;
  const teamBonus = Math.max(0, input.teamBonusPercent ?? 0);
  const boosterActiveAtNow =
    boosterExpiresMs !== null && boosterBonus > 0 && boosterExpiresMs > nowMs;
  const effectiveIntervalAtNow = getEffectiveRegenIntervalSeconds(
    baseInterval,
    (boosterActiveAtNow ? boosterBonus : 0) + teamBonus,
  );

  // Já está cheio ou relógio não avançou
  if (clampedCurrent >= maxValue) {
    return {
      value: maxValue,
      gained: 0,
      updatedAt: new Date(nowMs),
      effectiveIntervalSeconds: effectiveIntervalAtNow,
      nextPointInSeconds: 0,
      isFull: true,
    };
  }

  if (nowMs <= updatedAtMs) {
    return {
      value: clampedCurrent,
      gained: 0,
      updatedAt: new Date(updatedAtMs),
      effectiveIntervalSeconds: effectiveIntervalAtNow,
      nextPointInSeconds: Math.ceil(effectiveIntervalAtNow),
      isFull: false,
    };
  }

  // Acumula unidades fracionárias em 2 trechos caso o booster expire entre updatedAt e now
  const crossedBoosterBoundary =
    boosterExpiresMs !== null &&
    boosterBonus > 0 &&
    boosterExpiresMs > updatedAtMs &&
    boosterExpiresMs <= nowMs;

  let totalUnits = 0;

  if (crossedBoosterBoundary && boosterExpiresMs !== null) {
    const boostedSeconds = (boosterExpiresMs - updatedAtMs) / 1000;
    const boostedInterval = getEffectiveRegenIntervalSeconds(baseInterval, boosterBonus + teamBonus);
    const unboostedInterval = getEffectiveRegenIntervalSeconds(baseInterval, teamBonus);
    const unboostedSeconds = (nowMs - boosterExpiresMs) / 1000;
    totalUnits = boostedSeconds / boostedInterval + unboostedSeconds / unboostedInterval;
  } else {
    const elapsedSeconds = (nowMs - updatedAtMs) / 1000;
    const activeDuringWindow =
      boosterExpiresMs !== null && boosterBonus > 0 && boosterExpiresMs > nowMs;
    const interval = getEffectiveRegenIntervalSeconds(
      baseInterval,
      (activeDuringWindow ? boosterBonus : 0) + teamBonus,
    );
    totalUnits = elapsedSeconds / interval;
  }

  const gained = Math.min(maxValue - clampedCurrent, Math.floor(totalUnits));
  const value = Math.min(maxValue, clampedCurrent + gained);
  const isFull = value >= maxValue;

  if (isFull) {
    return {
      value,
      gained,
      updatedAt: new Date(nowMs),
      effectiveIntervalSeconds: effectiveIntervalAtNow,
      nextPointInSeconds: 0,
      isFull: true,
    };
  }

  const remainderUnits = totalUnits - gained;
  const remainderSeconds = remainderUnits * effectiveIntervalAtNow;
  const nextPointInSeconds = Math.max(
    1,
    Math.ceil((1 - remainderUnits) * effectiveIntervalAtNow - 1e-9),
  );

  const nextUpdatedAt =
    gained === 0 && !crossedBoosterBoundary
      ? new Date(updatedAtMs)
      : new Date(nowMs - Math.round(remainderSeconds * 1000));

  return {
    value,
    gained,
    updatedAt: nextUpdatedAt,
    effectiveIntervalSeconds: effectiveIntervalAtNow,
    nextPointInSeconds,
    isFull: false,
  };
}

export interface HeroResourceRegenParams {
  currentValue: number;
  updatedAt: Date | string;
  now?: Date | string;
  booster?: ActiveRegenBooster | null;
  teamBonusPercent?: number;
}

export function calculateHeroEnergy(params: HeroResourceRegenParams): LazyRegenResult {
  return calculateLazyRegeneration({
    ...params,
    maxValue: MAX_ENERGY,
    baseIntervalSeconds: ENERGY_REGEN_INTERVAL_SECONDS,
  });
}

export function calculateHeroCourage(params: HeroResourceRegenParams): LazyRegenResult {
  return calculateLazyRegeneration({
    ...params,
    maxValue: MAX_COURAGE,
    baseIntervalSeconds: COURAGE_REGEN_INTERVAL_SECONDS,
  });
}

/**
 * Consolida a energia ou coragem acumulada até `now` antes de ativar, trocar de tier
 * ou expirar um energético de regeneração, evitando distorções retroativas.
 */
export function consolidateResourceForBoosterChange(input: LazyRegenInput): LazyRegenResult {
  return calculateLazyRegeneration(input);
}
