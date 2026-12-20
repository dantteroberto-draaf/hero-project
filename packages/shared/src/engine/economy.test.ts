import { describe, expect, it } from 'vitest';
import {
  canPurchaseDailyRefill,
  canStartTraining,
  getBrtDateString,
  getDailyRefillCost,
  getTrainingDurationSeconds,
  getTrainingPilasCost,
  needsDailyReset,
} from './economy.js';

describe('economy engine', () => {
  it('formats dates accurately in BRT timezone across UTC midnight', () => {
    // 2026-12-20T01:30:00Z is 2026-12-19 22:30 BRT (-03:00)
    const lateNightBrt = new Date('2026-12-20T01:30:00Z');
    // 2026-12-20T03:05:00Z is 2026-12-20 00:05 BRT (-03:00)
    const earlyMorningBrt = new Date('2026-12-20T03:05:00Z');

    expect(getBrtDateString(lateNightBrt)).toBe('2026-12-19');
    expect(getBrtDateString(earlyMorningBrt)).toBe('2026-12-20');

    expect(needsDailyReset('2026-12-19', lateNightBrt)).toBe(false);
    expect(needsDailyReset('2026-12-19', earlyMorningBrt)).toBe(true);
  });

  it('calculates daily refill cost scaling by level and refill index', () => {
    expect(getDailyRefillCost(1, 0)).toBe(50);
    expect(getDailyRefillCost(1, 1)).toBe(75); // +50%
    expect(getDailyRefillCost(10, 0)).toBe(Math.floor(50 * Math.pow(10, 1.2)));
    expect(getDailyRefillCost(10, 1)).toBe(Math.floor(50 * Math.pow(10, 1.2) * 1.5));
  });

  it('enforces max 2 daily refills for energy and courage', () => {
    expect(canPurchaseDailyRefill(0, 'energy')).toBe(true);
    expect(canPurchaseDailyRefill(1, 'energy')).toBe(true);
    expect(canPurchaseDailyRefill(2, 'energy')).toBe(false);
    expect(canPurchaseDailyRefill(0, 'courage')).toBe(true);
    expect(canPurchaseDailyRefill(1, 'courage')).toBe(true);
    expect(canPurchaseDailyRefill(2, 'courage')).toBe(false);
  });

  it('calculates training pilas cost and duration', () => {
    expect(getTrainingPilasCost(10)).toBe(Math.floor(15 * Math.pow(10, 1.35)));
    expect(getTrainingPilasCost(20)).toBeGreaterThan(getTrainingPilasCost(10));

    expect(getTrainingDurationSeconds(10)).toBe(60);
    expect(getTrainingDurationSeconds(14)).toBe(120);
    expect(getTrainingDurationSeconds(500)).toBe(1800);
  });

  it('validates training energy requirement', () => {
    expect(canStartTraining(10)).toBe(true);
    expect(canStartTraining(1)).toBe(true);
    expect(canStartTraining(0)).toBe(false);
    expect(canStartTraining(-2)).toBe(false);
  });
});
