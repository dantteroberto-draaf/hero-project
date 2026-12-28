import { describe, expect, it } from 'vitest';
import {
  buildDailyPatrolState,
  calculateNextPatrolStreak,
  getDailyPatrolBonusRewards,
  getEffectivePatrolStreak,
  getPreviousBrtDate,
} from './patrol.js';

describe('daily patrol engine', () => {
  it('computes previous BRT date across month and year boundaries', () => {
    expect(getPreviousBrtDate('2026-12-27')).toBe('2026-12-26');
    expect(getPreviousBrtDate('2026-03-01')).toBe('2026-02-28');
    expect(getPreviousBrtDate('2027-01-01')).toBe('2026-12-31');
  });

  it('tracks consecutive streak, keeps same day, and resets when broken', () => {
    expect(calculateNextPatrolStreak(null, '2026-12-27', 0)).toBe(1);
    expect(calculateNextPatrolStreak('2026-12-26', '2026-12-27', 3)).toBe(4);
    expect(calculateNextPatrolStreak('2026-12-27', '2026-12-27', 4)).toBe(4);
    expect(calculateNextPatrolStreak('2026-12-20', '2026-12-27', 5)).toBe(1);

    expect(getEffectivePatrolStreak('2026-12-27', '2026-12-27', 4)).toBe(4);
    expect(getEffectivePatrolStreak('2026-12-26', '2026-12-27', 4)).toBe(4);
    expect(getEffectivePatrolStreak('2026-12-25', '2026-12-27', 4)).toBe(0);
  });

  it('scales bonus pilas by streak and caps at +75%', () => {
    expect(getDailyPatrolBonusRewards(1)).toEqual({ pilas: 150, churros: 2, xp: 80 });
    expect(getDailyPatrolBonusRewards(2)).toEqual({ pilas: 173, churros: 2, xp: 80 });
    expect(getDailyPatrolBonusRewards(6)).toEqual({ pilas: 263, churros: 2, xp: 80 });
    expect(getDailyPatrolBonusRewards(20)).toEqual({ pilas: 263, churros: 2, xp: 80 });
  });

  it('builds patrol state with claimable counts and bonus availability', () => {
    const state = buildDailyPatrolState(
      {
        heroId: 'h1',
        patrolDate: '2026-12-27',
        missionsCompleted: 3,
        trainingsCompleted: 1,
        duelsCompleted: 1,
        missionsClaimed: true,
        trainingClaimed: false,
        duelsClaimed: false,
        bonusClaimed: false,
      },
      { streak: 2, bestStreak: 5, lastCompletedDate: '2026-12-26' },
      '2026-12-27',
    );

    expect(state.allTasksCompleted).toBe(true);
    expect(state.canClaimBonus).toBe(true);
    expect(state.claimableCount).toBe(3); // training + duels + bonus
    expect(state.streak).toBe(2);
    expect(state.bestStreak).toBe(5);
    expect(state.bonusPilas).toBe(195); // preview streak 3 -> +30% -> 195
    expect(state.tasks.find((t) => t.type === 'missions')?.current).toBe(2);
    expect(state.tasks.find((t) => t.type === 'missions')?.canClaim).toBe(false);
  });
});
