import { describe, expect, it } from 'vitest';
import type { ItemTemplate } from '../types/item.js';
import { createSeededRng } from './combat.js';
import {
  calculateSellPricePilas,
  estimateItemBasePilasValue,
  generateShopOffers,
  rollScaledItemBonusStats,
} from './shop.js';

const sampleTemplates: ItemTemplate[] = [
  {
    id: 'head_comum',
    name: 'Máscara de Panela',
    flavorText: 'Comum.',
    slot: 'head',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'head_mascara_panela',
    baseForca: 0,
    baseResistencia: 3,
    baseMalandragem: 1,
    baseSorte: 0,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'weapon_raro',
    name: 'Vassoura Turbo',
    flavorText: 'Rara.',
    slot: 'weapon',
    rarity: 'raro',
    minLevel: 2,
    assetKey: 'weapon_vassoura_piacava_turbo',
    baseForca: 5,
    baseResistencia: 1,
    baseMalandragem: 3,
    baseSorte: 1,
    weaponDamage: 9,
    specialEffectKey: 'armor_pierce',
  },
  {
    id: 'weapon_epico',
    name: 'Rodo Cósmico',
    flavorText: 'Épico.',
    slot: 'weapon',
    rarity: 'epico',
    minLevel: 4,
    assetKey: 'weapon_rodo_justica_cosmica',
    baseForca: 7,
    baseResistencia: 2,
    baseMalandragem: 4,
    baseSorte: 3,
    weaponDamage: 14,
    specialEffectKey: 'bonus_damage_25pct',
  },
];

describe('Dona Márcia shop engine', () => {
  it('generates 9 deterministic offers with valid pricing', () => {
    const a = generateShopOffers({
      heroLevel: 2,
      templates: sampleTemplates,
      rng: createSeededRng('marcia-1'),
    });
    const b = generateShopOffers({
      heroLevel: 2,
      templates: sampleTemplates,
      rng: createSeededRng('marcia-1'),
    });

    expect(a).toEqual(b);
    expect(a).toHaveLength(9);

    for (let i = 0; i < a.length; i += 1) {
      const offer = a[i]!;
      expect(offer.slotIndex).toBe(i);
      expect(offer.pricePilas > 0 || offer.priceChurros > 0).toBe(true);
      expect(offer.itemLevel).toBeGreaterThanOrEqual(1);
    }
  });

  it('calculates Dona Márcia sell price strictly between 60% and 80% of purchase value', () => {
    expect(calculateSellPricePilas(100, () => 0)).toBe(60);
    expect(calculateSellPricePilas(100, () => 0.5)).toBe(70);
    expect(calculateSellPricePilas(100, () => 0.9999)).toBe(80);
    expect(calculateSellPricePilas(100, () => 0.9999)).toBeLessThan(100);
    expect(estimateItemBasePilasValue('comum', 1)).toBe(100);
    expect(estimateItemBasePilasValue('epico', 1)).toBe(410);
  });

  it('scales item bonus stats noticeably higher as hero/region level increases', () => {
    const lowBonus = rollScaledItemBonusStats(sampleTemplates[1]!, 1, createSeededRng('s'));
    const highBonus = rollScaledItemBonusStats(sampleTemplates[1]!, 30, createSeededRng('s'));
    const sum = (b: Record<string, number | undefined>) =>
      Object.values(b).reduce((acc, v) => acc + (v ?? 0), 0);

    expect(sum(highBonus)).toBeGreaterThan(sum(lowBonus) * 5);
  });
});
