import { describe, expect, it } from 'vitest';
import type { HeroInventoryItem } from '../types/item.js';
import { calculateEffectiveStats, calculateMaxHp, compareItemStats } from './stats.js';

describe('stats engine', () => {
  it('calculates max HP using documented formula', () => {
    expect(calculateMaxHp(10, 1)).toBe(100 + 120 + 15);
    expect(calculateMaxHp(25, 10)).toBe(100 + 300 + 150);
  });

  it('sums equipped items, ignores unequipped items, and applies skills booster', () => {
    const equippedWeapon: HeroInventoryItem = {
      id: 'inv-1',
      heroId: 'hero-1',
      templateId: 'weapon_chinelo_arremesso',
      itemLevel: 1,
      bonusStats: { forca: 2, sorte: 1 },
      isEquipped: true,
      isTransmog: false,
      sellPricePilas: 70,
      acquiredAt: '2026-12-19T12:00:00Z',
      template: {
        id: 'weapon_chinelo_arremesso',
        name: 'Chinelo de Tira Reforçada',
        flavorText: 'Precisão absoluta.',
        slot: 'weapon',
        rarity: 'comum',
        minLevel: 1,
        assetKey: 'weapon_chinelo_arremesso',
        baseForca: 3,
        baseResistencia: 0,
        baseMalandragem: 2,
        baseSorte: 0,
        weaponDamage: 5,
        specialEffectKey: 'bonus_damage_25pct',
      },
    };

    const unequippedHat: HeroInventoryItem = {
      id: 'inv-2',
      heroId: 'hero-1',
      templateId: 'head_mascara_panela',
      itemLevel: 1,
      bonusStats: { resistencia: 50 },
      isEquipped: false,
      isTransmog: true,
      sellPricePilas: 65,
      acquiredAt: '2026-12-19T12:00:00Z',
      template: {
        id: 'head_mascara_panela',
        name: 'Máscara de Panela',
        flavorText: 'Transmog visual.',
        slot: 'head',
        rarity: 'comum',
        minLevel: 1,
        assetKey: 'head_mascara_panela',
        baseForca: 0,
        baseResistencia: 3,
        baseMalandragem: 1,
        baseSorte: 0,
        weaponDamage: 0,
        specialEffectKey: 'heal_8pct',
      },
    };

    const result = calculateEffectiveStats({
      baseStats: { forca: 10, resistencia: 10, malandragem: 10, sorte: 10 },
      equippedItems: [equippedWeapon, unequippedHat],
      skillsBoosterPercent: 20,
    });

    expect(result.rawStatsBeforeBooster).toEqual({
      forca: 15,
      resistencia: 10,
      malandragem: 12,
      sorte: 11,
    });
    expect(result.weaponDamage).toBe(5);
    expect(result.skillsMultiplier).toBe(1.2);
    expect(result.stats).toEqual({
      forca: 18,
      resistencia: 12,
      malandragem: 14,
      sorte: 13,
    });
    expect(result.specialEffects).toEqual(['bonus_damage_25pct']);
  });

  it('compares candidate item raw stats against currently equipped item in the same slot', () => {
    const equippedCape = {
      template: {
        baseForca: 5,
        baseResistencia: 4,
        baseMalandragem: 0,
        baseSorte: 0,
        weaponDamage: 0,
      },
      bonusStats: { forca: 2 }, // total 7 Força
    };
    const candidateCape = {
      template: {
        baseForca: 6,
        baseResistencia: 2,
        baseMalandragem: 3,
        baseSorte: 0,
        weaponDamage: 0,
      },
      bonusStats: { forca: 4 }, // total 10 Força
    };

    const comparison = compareItemStats(candidateCape, equippedCape);
    expect(comparison.candidate.forca).toBe(10);
    expect(comparison.equipped.forca).toBe(7);
    expect(comparison.delta.forca).toBe(3);
    expect(comparison.delta.resistencia).toBe(-2);
    expect(comparison.delta.malandragem).toBe(3);
    expect(comparison.delta.sorte).toBe(0);
  });
});
