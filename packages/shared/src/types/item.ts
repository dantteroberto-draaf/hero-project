export type EquipmentSlot = 'head' | 'cape' | 'chest' | 'weapon' | 'legs' | 'boots';

export type ItemRarity = 'comum' | 'raro' | 'epico' | 'lendario';

export interface ItemTemplate {
  id: string;
  name: string;
  flavorText: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  minLevel: number;
  assetKey: string;
  baseForca: number;
  baseResistencia: number;
  baseMalandragem: number;
  baseSorte: number;
  weaponDamage: number;
  specialEffectKey: string | null;
}

export interface HeroInventoryItem {
  id: string;
  heroId: string;
  templateId: string;
  itemLevel: number;
  bonusStats: Partial<Record<'forca' | 'resistencia' | 'malandragem' | 'sorte', number>>;
  isEquipped: boolean;
  isTransmog: boolean;
  sellPricePilas: number;
  acquiredAt: string;
  template?: ItemTemplate;
}
