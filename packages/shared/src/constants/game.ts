import type { BoosterCatalogEntry, BoosterType } from '../types/booster.js';
import type { HeroStats, StatKey } from '../types/hero.js';
import type { EquipmentSlot, ItemRarity } from '../types/item.js';

export const GAME_VIEWPORT = {
  width: 1280,
  height: 720,
  aspectRatio: '16 / 9',
  orientation: 'landscape' as const,
};

export const MAX_ENERGY = 100;
export const ENERGY_REGEN_INTERVAL_SECONDS = 360; // 1 energia a cada 6 min (10/hora)

export const MAX_COURAGE = 100;
export const DUEL_COURAGE_COST = 20;
export const COURAGE_REGEN_INTERVAL_SECONDS = 300; // 1 coragem a cada 5 min

export const MAX_DAILY_ENERGY_REFILLS = 2;
export const MAX_DAILY_COURAGE_REFILLS = 2;
export const MAX_DAILY_TRAINING_UNITS = 10;
export const MAX_TRAINING_ENERGY = 10;
export const TRAINING_ENERGY_COST = 1;
export const SHOP_OFFER_COUNT = 9;
export const SHOP_REFRESH_CHURROS_COST = 2;
export const SHOP_CHURROS_TO_PILAS_EQUIVALENT = 80;
export const SELL_PRICE_MIN_RATIO = 0.6;
export const SELL_PRICE_MAX_RATIO = 0.8;
export const BRT_TIMEZONE = 'America/Sao_Paulo';

export const SPECIAL_EFFECT_LABELS_PT: Readonly<
  Record<string, { name: string; description: string }>
> = {
  bonus_damage_25pct: {
    name: 'Golpe Poderoso',
    description: 'Na Sorte, causa +25% de dano extra no turno.',
  },
  crit_burn: {
    name: 'Queimada de Respeito',
    description: 'Na Sorte, incendeia o golpe causando +25% de dano extra.',
  },
  armor_pierce: {
    name: 'Fura-Defesa',
    description: 'Na Sorte, ignora 40% da mitigação de Resistência do oponente.',
  },
  heal_8pct: {
    name: 'Respiro Heroico',
    description: 'Na Sorte, recupera 8% do seu HP máximo durante o combate.',
  },
  shield_mitigation: {
    name: 'Postura Blindada',
    description: 'Na Sorte, recupera 5% do HP máximo e causa +10% de dano.',
  },
};

export const INITIAL_HERO_LEVEL = 1;
export const INITIAL_HERO_HONOR = 1000;
export const INITIAL_HERO_STATS: Readonly<HeroStats> = {
  forca: 10,
  resistencia: 10,
  malandragem: 10,
  sorte: 10,
};

export const COMBAT_MAX_TURNS = 25;
export const COMBAT_CRIT_MULTIPLIER = 1.6;
export const COMBAT_RELATIVE_SMOOTHING = 50;
export const ELO_K_FACTOR = 24;
export const REVENGE_WINDOW_HOURS = 24;
export const REVENGE_BONUS_MULTIPLIER = 1.25;

export const BOOSTER_DURATION_DAYS = 7;

export const BOOSTER_TYPES: readonly BoosterType[] = ['skills', 'courage', 'energy'] as const;

export const BOOSTER_LABELS_PT: Readonly<Record<BoosterType, string>> = {
  skills: 'Energético de Habilidades',
  courage: 'Energético de Coragem',
  energy: 'Energético de Energia',
};

export const BOOSTER_CATALOG: readonly BoosterCatalogEntry[] = [
  {
    boosterType: 'skills',
    tier: 1,
    label: 'Café Coado +10%',
    bonusPercent: 10,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 350,
  },
  {
    boosterType: 'skills',
    tier: 2,
    label: 'Guaraná Duplo +15%',
    bonusPercent: 15,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 900,
  },
  {
    boosterType: 'skills',
    tier: 3,
    label: 'Açaí Turbo +20%',
    bonusPercent: 20,
    currency: 'churros',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 12,
  },
  {
    boosterType: 'courage',
    tier: 1,
    label: 'Água de Coco +10%',
    bonusPercent: 10,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 250,
  },
  {
    boosterType: 'courage',
    tier: 2,
    label: 'Caldo de Cana +15%',
    bonusPercent: 15,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 700,
  },
  {
    boosterType: 'courage',
    tier: 3,
    label: 'Catuaba Heroica +20%',
    bonusPercent: 20,
    currency: 'churros',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 10,
  },
  {
    boosterType: 'energy',
    tier: 1,
    label: 'Mate Gelado +10%',
    bonusPercent: 10,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 250,
  },
  {
    boosterType: 'energy',
    tier: 2,
    label: 'Energia de Padaria +15%',
    bonusPercent: 15,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 700,
  },
  {
    boosterType: 'energy',
    tier: 3,
    label: 'Expresso do Bairro +20%',
    bonusPercent: 20,
    currency: 'churros',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 10,
  },
] as const;

export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = [
  'head',
  'cape',
  'chest',
  'weapon',
  'legs',
  'boots',
] as const;

export const EQUIPMENT_SLOT_LABELS_PT: Readonly<Record<EquipmentSlot, string>> = {
  head: 'Cabeça / Máscara',
  cape: 'Capa',
  chest: 'Peitoral / Traje',
  weapon: 'Arma / Acessório',
  legs: 'Calça / Cinto',
  boots: 'Botas',
};

export const ITEM_RARITIES: readonly ItemRarity[] = [
  'comum',
  'raro',
  'epico',
  'lendario',
] as const;

export const ITEM_RARITY_LABELS_PT: Readonly<Record<ItemRarity, string>> = {
  comum: 'Comum',
  raro: 'Raro',
  epico: 'Épico',
  lendario: 'Lendário',
};

export const STAT_KEYS: readonly StatKey[] = [
  'forca',
  'resistencia',
  'malandragem',
  'sorte',
] as const;

export const STAT_LABELS_PT: Readonly<Record<StatKey, string>> = {
  forca: 'Força',
  resistencia: 'Resistência',
  malandragem: 'Malandragem',
  sorte: 'Sorte',
};

export interface RegionDefinition {
  id: string;
  name: string;
  unlockLevel: number;
  subtitle: string;
  mapImage: string | null;
  itemPowerBonus: number;
}

export const REGIONS: readonly RegionDefinition[] = [
  {
    id: 'suburbio_tranquilo',
    name: 'Subúrbio Tranquilo',
    unlockLevel: 1,
    subtitle: 'Onde todo herói começa defendendo a fila da lotérica.',
    mapImage: '/regions/suburbio_tranquilo.png',
    itemPowerBonus: 0,
  },
  {
    id: 'centro_caotico',
    name: 'Centro Caótico',
    unlockLevel: 10,
    subtitle: 'Trânsito travado, camelôs cósmicos e boletos voadores.',
    mapImage: null,
    itemPowerBonus: 10,
  },
  {
    id: 'litoral_turistico',
    name: 'Litoral Turístico',
    unlockLevel: 20,
    subtitle: 'Farofeiros heroicos contra preços abusivos de quiosque.',
    mapImage: null,
    itemPowerBonus: 20,
  },
  {
    id: 'sertao_escaldante',
    name: 'Sertão Escaldante',
    unlockLevel: 30,
    subtitle: 'Sol de rachar e lendas lendárias do interior brasileiro.',
    mapImage: null,
    itemPowerBonus: 30,
  },
  {
    id: 'mata_fechada',
    name: 'Mata Fechada',
    unlockLevel: 40,
    subtitle: 'Território ancestral dos maiores vilões folclóricos.',
    mapImage: null,
    itemPowerBonus: 40,
  },
  {
    id: 'capital_cosmica',
    name: 'Brasília Cósmica',
    unlockLevel: 50,
    subtitle: 'O ápice burocrático e interdimensional da justiça!',
    mapImage: null,
    itemPowerBonus: 50,
  },
] as const;

export function getRegionById(regionId: string): RegionDefinition | undefined {
  return REGIONS.find((region) => region.id === regionId);
}

export function getRegionUnlockLevel(regionId: string): number {
  return getRegionById(regionId)?.unlockLevel ?? 1;
}
