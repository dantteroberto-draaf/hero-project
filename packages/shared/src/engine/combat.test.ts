import { describe, expect, it } from 'vitest';
import {
  calculateBaseDamage,
  calculateCritChance,
  calculateDamageMitigation,
  calculateDodgeChance,
  calculateDuelRewards,
  calculateLuckChance,
  calculatePveDropBonus,
  createSeededRng,
  extractVisualAssetKeys,
  simulateCombat,
  type CombatantInput,
} from './combat.js';
import type { HeroInventoryItem } from '../types/item.js';

const baseHero: CombatantInput = {
  id: 'hero-a',
  name: 'Capitão Boleto',
  title: 'Terror do Carnê',
  level: 5,
  stats: { forca: 20, resistencia: 18, malandragem: 15, sorte: 12 },
  weaponDamage: 8,
};

const baseEnemy: CombatantInput = {
  id: 'hero-b',
  name: 'Saci do Apagão',
  title: 'Terror do Disjuntor',
  level: 5,
  stats: { forca: 18, resistencia: 16, malandragem: 15, sorte: 12 },
  weaponDamage: 6,
};

describe('combat engine formulas', () => {
  it('computes base damage and diminishing mitigation correctly', () => {
    expect(calculateBaseDamage(10, 5)).toBe(37);
    expect(calculateDamageMitigation(0, 1)).toBe(0);
    expect(calculateDamageMitigation(200, 5)).toBeCloseTo(200 / (200 + 150 + 50), 6);
  });

  it('keeps equal high malandragem and sorte balanced at baseline rates', () => {
    expect(calculateCritChance(5000, 5000)).toBeCloseTo(0.15, 6);
    expect(calculateDodgeChance(5000, 5000)).toBeCloseTo(0.12, 6);
    expect(calculateLuckChance(5000, 5000)).toBeCloseTo(0.14, 6);
  });

  it('clamps relative crit, dodge, and luck chances at min/max bounds', () => {
    expect(calculateCritChance(0, 10000)).toBe(0.05);
    expect(calculateCritChance(10000, 0)).toBe(0.45);
    expect(calculateDodgeChance(10000, 0)).toBe(0.03);
    expect(calculateDodgeChance(0, 10000)).toBe(0.35);
    expect(calculateLuckChance(0, 10000)).toBe(0.05);
    expect(calculateLuckChance(10000, 0)).toBe(0.4);
  });

  it('computes smooth PvE drop bonus from sorte', () => {
    expect(calculatePveDropBonus(0, 1)).toBe(0);
    expect(calculatePveDropBonus(65, 1)).toBeCloseTo(0.175, 6);
    expect(calculatePveDropBonus(10000, 1)).toBeLessThan(0.35);
  });

  it('produces identical combat logs for identical seeds', () => {
    const log1 = simulateCombat(baseHero, baseEnemy, { seed: 'duel-seed-123' });
    const log2 = simulateCombat(baseHero, baseEnemy, { seed: 'duel-seed-123' });
    const log3 = simulateCombat(baseHero, baseEnemy, { seed: 'duel-seed-999' });

    expect(log1).toEqual(log2);
    expect(log1.totalTurns).toBe(log1.turns.length);
    expect(log1.turns.length).toBeGreaterThan(0);
    expect(log1.turns.length).toBeLessThanOrEqual(25);
    expect([baseHero.id, baseEnemy.id]).toContain(log1.winnerId);
    expect(log1).not.toEqual(log3);
  });

  it('creates deterministic seeded RNG values inside [0, 1)', () => {
    const rngA = createSeededRng('abc');
    const rngB = createSeededRng('abc');
    for (let i = 0; i < 20; i += 1) {
      const val = rngA();
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);
      expect(val).toBe(rngB());
    }
  });

  it('triggers luck effects such as heal_8pct and armor_pierce', () => {
    // Sequence: dodge=0.99 (no), variance=0.5 (1.0x), crit=0.99 (no), luck=0.01 (yes), effect=0, onomatopoeia=0
    const makeFixedRng = () => {
      const seq = [0.99, 0.5, 0.99, 0.01, 0.0, 0.0];
      let idx = 0;
      return () => {
        const value = seq[idx % seq.length] ?? 0.5;
        idx += 1;
        return value;
      };
    };

    const healHero: CombatantInput = {
      ...baseHero,
      specialEffects: ['heal_8pct'],
    };
    const pierceHero: CombatantInput = {
      ...baseHero,
      specialEffects: ['armor_pierce'],
    };

    const healLog = simulateCombat(healHero, baseEnemy, { rng: makeFixedRng() });
    expect(healLog.turns[0]?.luckEffect).toBe('heal_8pct');

    const pierceLog = simulateCombat(pierceHero, baseEnemy, { rng: makeFixedRng() });
    expect(pierceLog.turns[0]?.luckEffect).toBe('armor_pierce');
    expect(pierceLog.turns[0]?.damage).toBeGreaterThan(0);
  });

  it('resolves timeout at 25 turns by highest remaining HP percentage', () => {
    const tankA: CombatantInput = {
      id: 'tank-a',
      name: 'Muralha A',
      title: 'Indestrutível',
      level: 1,
      stats: { forca: 1, resistencia: 500, malandragem: 10, sorte: 10 },
      weaponDamage: 0,
    };
    const tankB: CombatantInput = {
      id: 'tank-b',
      name: 'Muralha B',
      title: 'Mais Fraco',
      level: 1,
      stats: { forca: 1, resistencia: 400, malandragem: 10, sorte: 10 },
      weaponDamage: 0,
    };

    const log = simulateCombat(tankA, tankB, { seed: 'timeout-test' });
    expect(log.totalTurns).toBe(25);
    expect(log.winnerId).toBe('tank-a');
  });

  it('calculates Elo honor deltas and +25% revenge bonus', () => {
    const normalWin = calculateDuelRewards({
      attackerHonor: 1000,
      defenderHonor: 1000,
      defenderLevel: 5,
      attackerWon: true,
      isRevenge: false,
    });
    const revengeWin = calculateDuelRewards({
      attackerHonor: 1000,
      defenderHonor: 1000,
      defenderLevel: 5,
      attackerWon: true,
      isRevenge: true,
    });
    const upsetWin = calculateDuelRewards({
      attackerHonor: 900,
      defenderHonor: 1300,
      defenderLevel: 5,
      attackerWon: true,
    });
    const loss = calculateDuelRewards({
      attackerHonor: 1000,
      defenderHonor: 1000,
      defenderLevel: 5,
      attackerWon: false,
    });

    expect(normalWin.attackerHonorDelta).toBe(12);
    expect(normalWin.defenderHonorDelta).toBe(-12);
    expect(normalWin.pilasReward).toBe(90);

    expect(revengeWin.attackerHonorDelta).toBe(Math.round(normalWin.attackerHonorDelta * 1.25));
    expect(revengeWin.pilasReward).toBe(Math.round(normalWin.pilasReward * 1.25));

    expect(upsetWin.attackerHonorDelta).toBeGreaterThan(normalWin.attackerHonorDelta);
    expect(upsetWin.attackerHonorDelta).toBeLessThanOrEqual(35);

    expect(loss.attackerHonorDelta).toBe(-12);
    expect(loss.defenderHonorDelta).toBe(12);
    expect(loss.pilasReward).toBe(0);
  });

  it('extracts visual asset keys prioritizing transmog and preserves visual snapshots in combat logs', () => {
    const items: HeroInventoryItem[] = [
      {
        id: 'i1',
        heroId: 'h1',
        templateId: 'head_a',
        itemLevel: 1,
        bonusStats: {},
        isEquipped: true,
        isTransmog: false,
        sellPricePilas: 10,
        acquiredAt: '2026-12-27T00:00:00Z',
        template: {
          id: 'head_a',
          name: 'Capacete',
          flavorText: '',
          slot: 'head',
          rarity: 'comum',
          minLevel: 1,
          assetKey: 'head_capacete_entregador',
          baseForca: 1,
          baseResistencia: 1,
          baseMalandragem: 0,
          baseSorte: 0,
          weaponDamage: 0,
          specialEffectKey: null,
        },
      },
      {
        id: 'i2',
        heroId: 'h1',
        templateId: 'head_b',
        itemLevel: 1,
        bonusStats: {},
        isEquipped: false,
        isTransmog: true,
        sellPricePilas: 10,
        acquiredAt: '2026-12-27T00:00:00Z',
        template: {
          id: 'head_b',
          name: 'Juliet',
          flavorText: '',
          slot: 'head',
          rarity: 'raro',
          minLevel: 1,
          assetKey: 'head_juliet_papelao',
          baseForca: 0,
          baseResistencia: 0,
          baseMalandragem: 1,
          baseSorte: 0,
          weaponDamage: 0,
          specialEffectKey: null,
        },
      },
      {
        id: 'i3',
        heroId: 'h1',
        templateId: 'cape_a',
        itemLevel: 1,
        bonusStats: {},
        isEquipped: true,
        isTransmog: false,
        sellPricePilas: 10,
        acquiredAt: '2026-12-27T00:00:00Z',
        template: {
          id: 'cape_a',
          name: 'Capa Lona',
          flavorText: '',
          slot: 'cape',
          rarity: 'comum',
          minLevel: 1,
          assetKey: 'cape_lona_caminhao',
          baseForca: 0,
          baseResistencia: 1,
          baseMalandragem: 0,
          baseSorte: 0,
          weaponDamage: 0,
          specialEffectKey: null,
        },
      },
    ];

    const visualKeys = extractVisualAssetKeys(items);
    expect(visualKeys).toEqual({
      head: 'head_juliet_papelao',
      cape: 'cape_lona_caminhao',
    });

    const avatarA = {
      gender: 'masculino' as const,
      skinTone: '#f1c27d',
      hairStyle: 'anime_goku',
      hairColor: '#1f2937',
      faceStyle: 'confiante',
      suitPrimaryColor: '#f8fafc',
      suitSecondaryColor: '#38bdf8',
    };
    const log = simulateCombat(
      { ...baseHero, visual: { poseId: 'disparo_teia', avatarConfig: avatarA, equippedAssetKeys: visualKeys } },
      { ...baseEnemy, visual: { poseId: 'bracos_cruzados', avatarConfig: avatarA, equippedAssetKeys: {} } },
      { seed: 'visual-check' },
    );

    expect(log.attacker.visual?.poseId).toBe('disparo_teia');
    expect(log.attacker.visual?.equippedAssetKeys).toEqual(visualKeys);
    expect(log.defender.visual?.poseId).toBe('bracos_cruzados');
  });
});
