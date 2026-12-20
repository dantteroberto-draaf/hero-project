export type BoosterType = 'skills' | 'courage' | 'energy';

export type BoosterTier = 1 | 2 | 3;

export type BoosterBonusPercent = 10 | 15 | 20;

export type BoosterCurrency = 'pilas' | 'churros';

export interface HeroBooster {
  id: string;
  heroId: string;
  boosterType: BoosterType;
  tier: BoosterTier;
  bonusPercent: BoosterBonusPercent;
  expiresAt: string;
}

export interface BoosterCatalogEntry {
  boosterType: BoosterType;
  tier: BoosterTier;
  label: string;
  bonusPercent: BoosterBonusPercent;
  currency: BoosterCurrency;
  durationDays: number;
  cost: number;
}
