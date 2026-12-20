import { describe, expect, it } from 'vitest';
import {
  BOOSTER_CATALOG,
  BOOSTER_DURATION_DAYS,
  BOOSTER_TYPES,
  DUEL_COURAGE_COST,
  EQUIPMENT_SLOTS,
  GAME_VIEWPORT,
  MAX_COURAGE,
  MAX_DAILY_COURAGE_REFILLS,
  MAX_DAILY_ENERGY_REFILLS,
  MAX_ENERGY,
  REGIONS,
  STAT_KEYS,
  getRegionUnlockLevel,
} from './game.js';

describe('@hero/shared game constants', () => {
  it('configures horizontal landscape viewport', () => {
    expect(GAME_VIEWPORT.orientation).toBe('landscape');
    expect(GAME_VIEWPORT.width).toBeGreaterThan(GAME_VIEWPORT.height);
    expect(GAME_VIEWPORT.aspectRatio).toBe('16 / 9');
  });

  it('defines expected resource caps and daily refill limits', () => {
    expect(MAX_ENERGY).toBe(100);
    expect(MAX_COURAGE).toBe(100);
    expect(DUEL_COURAGE_COST).toBe(20);
    expect(MAX_DAILY_ENERGY_REFILLS).toBe(2);
    expect(MAX_DAILY_COURAGE_REFILLS).toBe(2);
  });

  it('defines 4 main stats and 6 equipment slots', () => {
    expect(STAT_KEYS).toEqual(['forca', 'resistencia', 'malandragem', 'sorte']);
    expect(EQUIPMENT_SLOTS).toEqual(['head', 'cape', 'chest', 'weapon', 'legs', 'boots']);
  });

  it('defines regions unlocking at levels 1, 10, 20, 30, 40, and 50', () => {
    expect(REGIONS.map((r) => r.unlockLevel)).toEqual([1, 10, 20, 30, 40, 50]);
    expect(getRegionUnlockLevel('suburbio_tranquilo')).toBe(1);
    expect(getRegionUnlockLevel('centro_caotico')).toBe(10);
    expect(getRegionUnlockLevel('capital_cosmica')).toBe(50);
  });

  it('defines booster catalog with 3 categories x 3 tiers following anti-P2W rules', () => {
    expect(BOOSTER_TYPES).toEqual(['skills', 'courage', 'energy']);
    expect(BOOSTER_CATALOG).toHaveLength(9);

    for (const type of BOOSTER_TYPES) {
      const entries = BOOSTER_CATALOG.filter((item) => item.boosterType === type).sort(
        (a, b) => a.tier - b.tier,
      );
      expect(entries).toHaveLength(3);
      expect(entries[0]).toMatchObject({
        tier: 1,
        bonusPercent: 10,
        currency: 'pilas',
        durationDays: BOOSTER_DURATION_DAYS,
      });
      expect(entries[1]).toMatchObject({
        tier: 2,
        bonusPercent: 15,
        currency: 'pilas',
        durationDays: BOOSTER_DURATION_DAYS,
      });
      expect(entries[2]).toMatchObject({
        tier: 3,
        bonusPercent: 20,
        currency: 'churros',
        durationDays: BOOSTER_DURATION_DAYS,
      });
    }
  });
});
