import type { HeroStats } from '../types/hero.js';
import type { HeroInventoryItem, ItemTemplate } from '../types/item.js';

export interface ItemStatTotals {
  forca: number;
  resistencia: number;
  malandragem: number;
  sorte: number;
  weaponDamage: number;
}

export interface ItemStatComparison {
  candidate: ItemStatTotals;
  equipped: ItemStatTotals;
  delta: ItemStatTotals;
  totalCandidateStats: number;
  totalEquippedStats: number;
  totalDelta: number;
}

export function getItemTotalStats(
  template: Pick<
    ItemTemplate,
    'baseForca' | 'baseResistencia' | 'baseMalandragem' | 'baseSorte' | 'weaponDamage'
  >,
  bonusStats?: HeroInventoryItem['bonusStats'],
): ItemStatTotals {
  return {
    forca: template.baseForca + (bonusStats?.forca ?? 0),
    resistencia: template.baseResistencia + (bonusStats?.resistencia ?? 0),
    malandragem: template.baseMalandragem + (bonusStats?.malandragem ?? 0),
    sorte: template.baseSorte + (bonusStats?.sorte ?? 0),
    weaponDamage: template.weaponDamage,
  };
}

export function compareItemStats(
  candidate: {
    template: Pick<
      ItemTemplate,
      'baseForca' | 'baseResistencia' | 'baseMalandragem' | 'baseSorte' | 'weaponDamage'
    >;
    bonusStats?: HeroInventoryItem['bonusStats'];
  },
  equipped?: {
    template: Pick<
      ItemTemplate,
      'baseForca' | 'baseResistencia' | 'baseMalandragem' | 'baseSorte' | 'weaponDamage'
    >;
    bonusStats?: HeroInventoryItem['bonusStats'];
  } | null,
): ItemStatComparison {
  const c = getItemTotalStats(candidate.template, candidate.bonusStats);
  const e: ItemStatTotals = equipped
    ? getItemTotalStats(equipped.template, equipped.bonusStats)
    : { forca: 0, resistencia: 0, malandragem: 0, sorte: 0, weaponDamage: 0 };

  const sumTotals = (t: ItemStatTotals) =>
    t.forca + t.resistencia + t.malandragem + t.sorte + t.weaponDamage;
  const totalCandidateStats = sumTotals(c);
  const totalEquippedStats = sumTotals(e);
  const totalDelta = totalCandidateStats - totalEquippedStats;

  return {
    candidate: c,
    equipped: e,
    delta: {
      forca: c.forca - e.forca,
      resistencia: c.resistencia - e.resistencia,
      malandragem: c.malandragem - e.malandragem,
      sorte: c.sorte - e.sorte,
      weaponDamage: c.weaponDamage - e.weaponDamage,
    },
    totalCandidateStats,
    totalEquippedStats,
    totalDelta,
  };
}

export interface EffectiveStatsInput {
  baseStats: HeroStats;
  equippedItems?: readonly HeroInventoryItem[];
  skillsBoosterPercent?: number;
  teamSkillsBonusPercent?: number;
  /** Bônus do acompanhante equipado (ver `resolveEquippedPet`). */
  petBonusStats?: HeroStats | null;
}

export interface EffectiveStatsResult {
  stats: HeroStats;
  rawStatsBeforeBooster: HeroStats;
  teamBaseStatBonus: HeroStats;
  teamSkillsBonusPercent: number;
  weaponDamage: number;
  skillsMultiplier: number;
  specialEffects: string[];
}

/**
 * Vida máxima (HP):
 *   HP = 100 + (Resistência * 12) + (Nível * 15)
 */
export function calculateMaxHp(resistencia: number, level: number): number {
  return 100 + Math.max(0, resistencia) * 12 + Math.max(1, level) * 15;
}

/**
 * Soma atributos base + bônus de time (calculado EXCLUSIVAMENTE sobre baseStats)
 * + itens equipados (template + bônus) + acompanhante e aplica o multiplicador do Energético
 * de Habilidades (+10% / +15% / +20%), coletando efeitos especiais.
 */
export function calculateEffectiveStats(input: EffectiveStatsInput): EffectiveStatsResult {
  const teamSkillsBonusPercent = Math.max(0, input.teamSkillsBonusPercent ?? 0);
  const teamBaseStatBonus: HeroStats = {
    forca: Math.floor((input.baseStats.forca * teamSkillsBonusPercent) / 100),
    resistencia: Math.floor((input.baseStats.resistencia * teamSkillsBonusPercent) / 100),
    malandragem: Math.floor((input.baseStats.malandragem * teamSkillsBonusPercent) / 100),
    sorte: Math.floor((input.baseStats.sorte * teamSkillsBonusPercent) / 100),
  };

  const raw: HeroStats = {
    forca: input.baseStats.forca + teamBaseStatBonus.forca,
    resistencia: input.baseStats.resistencia + teamBaseStatBonus.resistencia,
    malandragem: input.baseStats.malandragem + teamBaseStatBonus.malandragem,
    sorte: input.baseStats.sorte + teamBaseStatBonus.sorte,
  };

  let weaponDamage = 0;
  const effectSet = new Set<string>();

  for (const item of input.equippedItems ?? []) {
    if (!item.isEquipped) continue;

    if (item.template) {
      raw.forca += item.template.baseForca;
      raw.resistencia += item.template.baseResistencia;
      raw.malandragem += item.template.baseMalandragem;
      raw.sorte += item.template.baseSorte;
      weaponDamage += item.template.weaponDamage;

      if (item.template.specialEffectKey) {
        effectSet.add(item.template.specialEffectKey);
      }
    }

    if (item.bonusStats) {
      raw.forca += item.bonusStats.forca ?? 0;
      raw.resistencia += item.bonusStats.resistencia ?? 0;
      raw.malandragem += item.bonusStats.malandragem ?? 0;
      raw.sorte += item.bonusStats.sorte ?? 0;
    }
  }

  if (input.petBonusStats) {
    raw.forca += input.petBonusStats.forca;
    raw.resistencia += input.petBonusStats.resistencia;
    raw.malandragem += input.petBonusStats.malandragem;
    raw.sorte += input.petBonusStats.sorte;
  }

  const bonusPercent = Math.max(0, input.skillsBoosterPercent ?? 0);
  const skillsMultiplier = 1 + bonusPercent / 100;

  const stats: HeroStats = {
    forca: Math.floor(raw.forca * skillsMultiplier),
    resistencia: Math.floor(raw.resistencia * skillsMultiplier),
    malandragem: Math.floor(raw.malandragem * skillsMultiplier),
    sorte: Math.floor(raw.sorte * skillsMultiplier),
  };

  return {
    stats,
    rawStatsBeforeBooster: raw,
    teamBaseStatBonus,
    teamSkillsBonusPercent,
    weaponDamage,
    skillsMultiplier,
    specialEffects: [...effectSet],
  };
}
