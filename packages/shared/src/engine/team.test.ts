import { describe, expect, it } from 'vitest';
import {
  calculateTeamBattleHonorDeltas,
  calculateTeamBattleReward,
  findTeamAttackBlock,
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

  describe('fila 1v1', () => {
    const fighter = (id: string, level: number, forca: number) => ({
      id,
      name: id,
      title: '',
      level,
      stats: { forca, resistencia: 20, malandragem: 10, sorte: 10 },
      weaponDamage: 0,
    });
    const log = simulateTeamBattle({
      attackerTeam: { id: 'a', name: 'A' },
      defenderTeam: { id: 'b', name: 'B' },
      attackerFighters: [fighter('a-forte', 20, 40), fighter('a-novato', 2, 12)],
      defenderFighters: [fighter('b-medio', 8, 20), fighter('b-chefe', 15, 24), fighter('b-novato', 1, 9)],
      seed: 'fila',
    });

    it('entra do nível mais baixo ao mais alto', () => {
      expect(log.fighters?.map((f) => f.heroId)).toEqual([
        'a-novato', 'a-forte', 'b-novato', 'b-medio', 'b-chefe',
      ]);
      expect(log.rounds[0]).toMatchObject({ attackerHeroId: 'a-novato', defenderHeroId: 'b-novato' });
    });

    it('o vencedor segue na arena com o HP que sobrou', () => {
      log.rounds.slice(1).forEach((round, i) => {
        const previous = log.rounds[i]!;
        const attackerStayed = previous.winnerHeroId === previous.attackerHeroId;
        expect(attackerStayed ? round.attackerHeroId : round.defenderHeroId).toBe(previous.winnerHeroId);
        expect(attackerStayed ? round.attackerHpBefore : round.defenderHpBefore).toBe(
          previous.winnerRemainingHp,
        );
      });
      const eliminated = log.rounds.map((r) => r.loserHeroId);
      expect(new Set(eliminated).size).toBe(eliminated.length);
    });

    it('guarda golpes que batem com o HP e o dano de cada rodada', () => {
      for (const round of log.rounds) {
        const last = round.turns!.at(-1)!;
        expect(last.attackerHp).toBe(round.attackerHpAfter);
        expect(last.defenderHp).toBe(round.defenderHpAfter);
        const dealt = round.turns!.filter((t) => t.by === 'attacker').reduce((n, t) => n + t.damage, 0);
        expect(dealt).toBe(round.attackerDamage);
        const loserHp =
          round.loserHeroId === round.attackerHeroId ? round.attackerHpAfter : round.defenderHpAfter;
        expect(round.finish).toBe(loserHp === 0 ? 'knockout' : 'decision');
      }
      const best = Math.max(
        ...log.fighters!.map((f) => log.rounds.filter((r) => r.winnerHeroId === f.heroId).length),
      );
      expect(log.mvp?.knockouts).toBe(best);
    });
  });

  it('limita ataques e protege quem acabou de ser atacado', () => {
    const now = new Date('2026-12-20T15:00:00Z');
    const battle = (
      attackerTeamId: string,
      defenderTeamId: string,
      resolvedAt: string | null = null,
    ) => ({
      attackerTeamId,
      defenderTeamId,
      status: resolvedAt ? ('resolved' as const) : ('scheduled' as const),
      resolvedAt,
    });
    expect(findTeamAttackBlock('a', 'b', [], now)).toBeNull();
    expect(findTeamAttackBlock('a', 'b', [battle('a', 'c')], now)?.reason).toBe('attack_in_progress');
    expect(findTeamAttackBlock('a', 'b', [battle('c', 'b')], now)?.reason).toBe('defender_busy');
    // Estar se defendendo não impede de atacar
    expect(findTeamAttackBlock('a', 'b', [battle('b', 'a')], now)).toBeNull();
    expect(findTeamAttackBlock('a', 'b', [battle('c', 'b', '2026-12-20T14:45:00Z')], now)).toEqual({
      reason: 'defender_protected',
      until: '2026-12-20T15:15:00.000Z',
    });
    expect(findTeamAttackBlock('a', 'b', [battle('c', 'b', '2026-12-20T14:30:00Z')], now)).toBeNull();
  });

  it('paga bônus maior por vitória no braço do que por W.O. ou derrota', () => {
    const win = calculateTeamBattleReward(10, true, 'combat');
    const wo = calculateTeamBattleReward(10, true, 'walkover');
    const loss = calculateTeamBattleReward(10, false, 'combat');
    expect(win.pilas).toBeGreaterThan(wo.pilas);
    expect(wo.pilas).toBeGreaterThan(loss.pilas);
    expect(loss.xp).toBeGreaterThan(0);
    expect(calculateTeamBattleReward(10, true, 'empty_defender_win')).toEqual({ xp: 0, pilas: 0 });
  });
});
