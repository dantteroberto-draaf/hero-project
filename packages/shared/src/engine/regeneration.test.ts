import { describe, expect, it } from 'vitest';
import {
  calculateHeroCourage,
  calculateHeroEnergy,
  calculateLazyRegeneration,
  consolidateResourceForBoosterChange,
  getEffectiveRegenIntervalSeconds,
} from './regeneration.js';

describe('lazy regeneration engine', () => {
  it('reduces regen interval proportionally with booster bonus percent', () => {
    expect(getEffectiveRegenIntervalSeconds(360, 0)).toBe(360);
    expect(getEffectiveRegenIntervalSeconds(360, 20)).toBe(300); // 360 / 1.2 = 300s (5 min)
    expect(getEffectiveRegenIntervalSeconds(300, 20)).toBe(250);
  });

  it('regenerates energy naturally at 1 per 6 minutes and preserves remainder', () => {
    const start = new Date('2026-12-19T12:00:00Z');
    const now = new Date('2026-12-19T12:15:00Z'); // 15 min = 2 full + 3 min remainder

    const result = calculateHeroEnergy({
      currentValue: 50,
      updatedAt: start,
      now,
    });

    expect(result.value).toBe(52);
    expect(result.gained).toBe(2);
    expect(result.isFull).toBe(false);
    expect(result.nextPointInSeconds).toBe(180);
    expect(result.updatedAt.toISOString()).toBe('2026-12-19T12:12:00.000Z');
  });

  it('regenerates courage faster with +20% booster', () => {
    const start = new Date('2026-12-19T12:00:00Z');
    const now = new Date('2026-12-19T12:25:00Z'); // 1500s / 250s = 6 points

    const result = calculateHeroCourage({
      currentValue: 40,
      updatedAt: start,
      now,
      booster: {
        bonusPercent: 20,
        expiresAt: '2026-12-26T12:00:00Z',
      },
    });

    expect(result.value).toBe(46);
    expect(result.gained).toBe(6);
    expect(result.effectiveIntervalSeconds).toBe(250);
  });

  it('handles piecewise exact regeneration when booster expires mid-interval', () => {
    const start = new Date('2026-12-19T12:00:00Z');
    const boosterExpires = new Date('2026-12-19T12:10:00Z'); // 600s at 300s/pt (+20%) => 2.0 pts
    const now = new Date('2026-12-19T12:22:00Z'); // 720s at 360s/pt (base) => 2.0 pts

    const result = consolidateResourceForBoosterChange({
      currentValue: 20,
      maxValue: 100,
      baseIntervalSeconds: 360,
      updatedAt: start,
      now,
      booster: {
        bonusPercent: 20,
        expiresAt: boosterExpires,
      },
    });

    expect(result.value).toBe(24);
    expect(result.gained).toBe(4);
    expect(result.effectiveIntervalSeconds).toBe(360);
    expect(result.updatedAt.toISOString()).toBe('2026-12-19T12:22:00.000Z');
  });

  it('caps resource at maxValue and resets updatedAt to now', () => {
    const start = new Date('2026-12-19T00:00:00Z');
    const now = new Date('2026-12-19T20:00:00Z');

    const result = calculateHeroEnergy({
      currentValue: 95,
      updatedAt: start,
      now,
    });

    expect(result.value).toBe(100);
    expect(result.gained).toBe(5);
    expect(result.isFull).toBe(true);
    expect(result.nextPointInSeconds).toBe(0);
    expect(result.updatedAt.toISOString()).toBe(now.toISOString());
  });

  it('keeps updatedAt unchanged when zero points are gained without crossing expiry', () => {
    const start = new Date('2026-12-19T12:00:00Z');
    const now = new Date('2026-12-19T12:02:00Z');

    const result = calculateLazyRegeneration({
      currentValue: 50,
      maxValue: 100,
      baseIntervalSeconds: 360,
      updatedAt: start,
      now,
    });

    expect(result.gained).toBe(0);
    expect(result.value).toBe(50);
    expect(result.updatedAt.toISOString()).toBe(start.toISOString());
    expect(result.nextPointInSeconds).toBe(240);
  });

  it('stacks team regen bonus with and without active booster', () => {
    const start = new Date('2026-12-19T12:00:00Z');
    const now = new Date('2026-12-19T12:05:00Z'); // 300s

    // Sem energético, +20% do time => 360 / 1.2 = 300s => ganha exatamente 1 ponto
    const teamOnly = calculateHeroEnergy({
      currentValue: 50,
      updatedAt: start,
      now,
      teamBonusPercent: 20,
    });
    expect(teamOnly.value).toBe(51);
    expect(teamOnly.effectiveIntervalSeconds).toBe(300);

    // Com energético +20% + time +30% => 360 / 1.5 = 240s
    const stacked = calculateHeroEnergy({
      currentValue: 50,
      updatedAt: start,
      now,
      teamBonusPercent: 30,
      booster: {
        bonusPercent: 20,
        expiresAt: '2026-12-26T12:00:00Z',
      },
    });
    expect(stacked.value).toBe(51);
    expect(stacked.effectiveIntervalSeconds).toBe(240);
  });
});
