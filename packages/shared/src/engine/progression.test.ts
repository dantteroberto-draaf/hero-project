import { describe, expect, it } from 'vitest';
import { applyXpGain, getXpForNextLevel } from './progression.js';

describe('progression engine', () => {
  it('matches documented XP curve benchmarks', () => {
    expect(getXpForNextLevel(1)).toBe(100);
    expect(getXpForNextLevel(5)).toBe(1211);
    expect(getXpForNextLevel(10)).toBe(3548);
    expect(getXpForNextLevel(20)).toBe(10389); // floor(100 * 20^1.55) = floor(10389.54...)
  });

  it('clamps invalid levels to level 1', () => {
    expect(getXpForNextLevel(0)).toBe(100);
    expect(getXpForNextLevel(-5)).toBe(100);
  });

  it('handles single level-up with remainder XP', () => {
    const result = applyXpGain(1, 50, 80);
    expect(result).toEqual({
      level: 2,
      xp: 30,
      levelsGained: 1,
      xpToNextLevel: getXpForNextLevel(2),
    });
  });

  it('handles multi-level jumps in cascade', () => {
    // L1→L2: 100, L2→L3: floor(100 * 2^1.55) = 292, total = 392
    const l2Cost = getXpForNextLevel(2);
    const result = applyXpGain(1, 0, 100 + l2Cost + 25);
    expect(result.level).toBe(3);
    expect(result.levelsGained).toBe(2);
    expect(result.xp).toBe(25);
    expect(result.xpToNextLevel).toBe(getXpForNextLevel(3));
  });

  it('ignores negative XP gains', () => {
    const result = applyXpGain(3, 40, -100);
    expect(result).toEqual({
      level: 3,
      xp: 40,
      levelsGained: 0,
      xpToNextLevel: getXpForNextLevel(3),
    });
  });
});
