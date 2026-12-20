import type { HeroInventoryItem, ItemTemplate } from './item.js';

export interface ShopOffer {
  id: string;
  heroId: string;
  slotIndex: number;
  templateId: string;
  itemLevel: number;
  bonusStats: HeroInventoryItem['bonusStats'];
  pricePilas: number;
  priceChurros: number;
  isPurchased: boolean;
  template?: ItemTemplate;
}

export interface ShopState {
  offers: ShopOffer[];
  freeRefreshAvailable: boolean;
  refreshChurrosCost: number;
}
