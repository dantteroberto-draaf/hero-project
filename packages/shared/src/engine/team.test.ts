import { describe, expect, it } from 'vitest';
import {
  calculateTeamBattleHonorDeltas,
  calculateTeamBonuses,
  canKickMember,
  canManageTeam,
  getTeamUpgradeCost,
  isHeroEligibleForTeamBattle,
  simulateTeamBattle,
} from './team.js';

describe('team engine', () => {
  it('calculates the 4 team expansion bonuses properly', () => {
    expect(calculateTeamBonuses(null)).toEqual({
      maxMembers: 0,
      missionRewardsBonusPercent: 0,
      regenBonusPercent: 0,
      skillsBaseBonusPercent: 0,
    });

    expect(
      calculateTeamBonuses({
        upgradeCapacityLevel: 0,
        upgradeMissionRewardsLevel: 0,
        upgradeRegenLevel: 0,
        upgradeSkillsLevel: 0,
      }),
    ).toEqual({
      maxMembers: 15,
      missionRewardsBonusPercent: 0,
      regenBonusPercent: 0,
      skillsBaseBonusPercent: 0,
    });

    expect(
      calculateTeamBonuses({
        upgradeCapacityLevel: 3,
        upgradeMissionRewardsLevel: 2,
        upgradeRegenLevel: 4,
        upgradeSkillsLevel: 5,
      }),
    ).toEqual({
      maxMembers: 21,
      missionRewardsBonusPercent: 10,
      regenBonusPercent: 20,
      skillsBaseBonusPercent: 10,
    });
  });

  it('computes progressive upgrade costs and respects max level', () => {
    const lvl0 = getTeamUpgradeCost('capacity', 0);
    const lvl1 = getTeamUpgradeCost('capacity', 1);
    const maxed = getTeamUpgradeCost('capacity', 10);

    expect(lvl0.pilas).toBe(600);
    expect(lvl0.churros).toBe(2);
    expect(lvl0.isMaxed).toBe(false);
    expect(lvl1.pilas).toBeGreaterThan(lvl0.pilas);
    expect(lvl1.churros).toBe(4);
    expect(maxed.isMaxed).toBe(true);
    expect(maxed.pilas).toBe(0);
    expect(maxed.churros).toBe(0);
  });

  it('enforces leader/commander/member permissions', () => {
    expect(canManageTeam('lider')).toBe(true);
    expect(canManageTeam('comandante')).toBe(true);
    expect(canManageTeam('membro')).toBe(false);

    expect(canKickMember('lider', 'comandante')).toBe(true);
    expect(canKickMember('lider', 'membro')).toBe(true);
    expect(canKickMember('lider', 'lider')).toBe(false);
    expect(canKickMember('comandante', 'membro')).toBe(true);
    expect(canKickMember('comandante', 'comandante')).toBe(false);
    expect(canKickMember('comandante', 'lider')).toBe(false);
    expect(canKickMember('membro', 'membro')).toBe(false);
  });

  it('enforces battle eligibility strictly by joinedAt <= scheduledAt', () => {
    const scheduledAt = '2026-12-20T15:00:00.000Z';
    expect(isHeroEligibleForTeamBattle('2026-12-20T14:59:59.000Z', scheduledAt)).toBe(true);
    expect(isHeroEligibleForTeamBattle('2026-12-20T15:00:00.000Z', scheduledAt)).toBe(true);
    expect(isHeroEligibleForTeamBattle('2026-12-20T15:00:01.000Z', scheduledAt)).toBe(false);
  });

  it('simulates team battle with walkover, empty draw, and HP carryover', () => {
    const empty = simulateTeamBattle({
      attackerTeam: { id: 'a', name: 'Time A' },
      defenderTeam: { id: 'b', name: 'Time B' },
      attackerFighters: [],
      defenderFighters: [],
      seed: 'seed-empty',
    });
    expect(empty.winReason).toBe('empty_defender_win');
    expect(empty.winnerTeamId).toBe('b');
    expect(calculateTeamBattleHonorDeltas(1000, 1000, false, 'empty_defender_win')).toEqual({
      attackerHonorDelta: 0,
      defenderHonorDelta: 0,
    });

    const strongFighter = {
      id: 'h1',
      name: 'Capitão Pão',
      title: 'Herói',
      level: 10,
      stats: { forca: 60, resistencia: 50, malandragem: 30, sorte: 20 },
      weaponDamage: 18,
    };
    const weak1 = {
      id: 'e1',
      name: 'Vilão 1',
      title: 'Capanga',
      level: 1,
      stats: { forca: 8, resistencia: 8, malandragem: 8, sorte: 8 },
      weaponDamage: 2,
    };
    const weak2 = {
      id: 'e2',
      name: 'Vilão 2',
      title: 'Capanga',
      level: 1,
      stats: { forca: 8, resistencia: 8, malandragem: 8, sorte: 8 },
      weaponDamage: 2,
    };

    const wo = simulateTeamBattle({
      attackerTeam: { id: 'a', name: 'Time A' },
      defenderTeam: { id: 'b', name: 'Time B' },
      attackerFighters: [strongFighter],
      defenderFighters: [],
      seed: 'seed-wo',
    });
    expect(wo.winReason).toBe('walkover');
    expect(wo.winnerTeamId).toBe('a');

    const log = simulateTeamBattle({
      attackerTeam: { id: 'a', name: 'Time A' },
      defenderTeam: { id: 'b', name: 'Time B' },
      attackerFighters: [strongFighter],
      defenderFighters: [weak1, weak2],
      seed: 'seed-combat',
    });
    expect(log.winReason).toBe('combat');
    expect(log.winnerTeamId).toBe('a');
    expect(log.rounds).toHaveLength(2);
    expect(log.attackerSurvivors).toBe(1);
    expect(log.defenderSurvivors).toBe(0);
    expect(log.rounds[0]?.winnerRemainingHp).toBeGreaterThan(0);

    const deltas = calculateTeamBattleHonorDeltas(1000, 1000, true, 'combat');
    expect(deltas.attackerHonorDelta).toBeGreaterThan(0);
    expect(deltas.defenderHonorDelta).toBe(-deltas.attackerHonorDelta);
  });
});
