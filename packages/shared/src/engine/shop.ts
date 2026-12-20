import {
  SELL_PRICE_MAX_RATIO,
  SELL_PRICE_MIN_RATIO,
  SHOP_OFFER_COUNT,
  STAT_KEYS,
} from '../constants/game.js';
import type { HeroInventoryItem, ItemRarity, ItemTemplate } from '../types/item.js';

export interface GeneratedShopOffer {
  slotIndex: number;
  templateId: string;
  itemLevel: number;
  bonusStats: HeroInventoryItem['bonusStats'];
  pricePilas: number;
  priceChurros: number;
}

export interface GenerateShopOffersInput {
  heroLevel: number;
  templates: readonly ItemTemplate[];
  rng?: () => number;
  count?: number;
}

const RARITY_SCALE_MULTIPLIER: Readonly<Record<ItemRarity, number>> = {
  comum: 1.0,
  raro: 1.35,
  epico: 1.75,
  lendario: 2.2,
};

const PILAS_BASE_BY_RARITY: Readonly<Record<ItemRarity, readonly [number, number]>> = {
  comum: [70, 130],
  raro: [160, 280],
  epico: [320, 500],
  lendario: [520, 780],
};

function randomInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/**
 * Rola atributos bônus escalados pelo poder/nível do herói ou região.
 * Itens não têm nível exigido: quanto maior o nível/região, mais fortes os atributos!
 */
export function rollScaledItemBonusStats(
  template: ItemTemplate,
  powerLevel: number,
  rng: () => number = Math.random,
): HeroInventoryItem['bonusStats'] {
  const lvl = Math.max(1, Math.floor(powerLevel));
  const rarityMult = RARITY_SCALE_MULTIPLIER[template.rarity];

  const baseMin = lvl <= 1 ? 0 : Math.floor((lvl - 1) * 0.85 * rarityMult);
  const baseMax = Math.max(baseMin + 1, Math.ceil((2 + (lvl - 1) * 1.45) * rarityMult));
  const totalBudget = randomInt(baseMin, baseMax, rng);

  const bonusStats: HeroInventoryItem['bonusStats'] = {};
  if (totalBudget <= 0) return bonusStats;

  const preferredStats = STAT_KEYS.filter((key) => {
    if (key === 'forca') return template.baseForca > 0;
    if (key === 'resistencia') return template.baseResistencia > 0;
    if (key === 'malandragem') return template.baseMalandragem > 0;
    return template.baseSorte > 0;
  });

  const statPool = preferredStats.length > 0 ? preferredStats : STAT_KEYS;
  let remaining = totalBudget;

  // Distribui o orçamento de atributos em 1 a 3 atributos do item
  const picks = Math.min(remaining, Math.max(1, Math.min(3, Math.ceil(totalBudget / 4))));
  for (let i = 0; i < picks && remaining > 0; i += 1) {
    const statKey = statPool[Math.min(statPool.length - 1, Math.floor(rng() * statPool.length))]!;
    const share = i === picks - 1 ? remaining : Math.max(1, Math.floor(remaining * (0.35 + rng() * 0.4)));
    bonusStats[statKey] = (bonusStats[statKey] ?? 0) + share;
    remaining -= share;
  }

  return bonusStats;
}

/**
 * Gera ofertas aleatórias para a Lojinha da Dona Márcia.
 * Todos os itens do catálogo podem aparecer; os atributos escalam com o nível do herói.
 */
export function generateShopOffers(input: GenerateShopOffersInput): GeneratedShopOffer[] {
  const rng = input.rng ?? Math.random;
  const count = Math.max(1, Math.min(SHOP_OFFER_COUNT, input.count ?? SHOP_OFFER_COUNT));
  const safeLevel = Math.max(1, Math.floor(input.heroLevel));

  const pool = input.templates;
  if (pool.length === 0) return [];

  const offers: GeneratedShopOffer[] = [];
  let churrosOffersCount = 0;

  for (let slotIndex = 0; slotIndex < count; slotIndex += 1) {
    // Em níveis mais altos, favorece levemente itens raros/épicos no sorteio
    const rarityRoll = rng() + Math.min(0.28, (safeLevel - 1) * 0.01);
    const desiredRarities: ItemRarity[] =
      rarityRoll > 0.92
        ? ['epico', 'lendario', 'raro']
        : rarityRoll > 0.58
          ? ['raro', 'epico', 'comum']
          : ['comum', 'raro'];

    const filteredPool = pool.filter((t) => desiredRarities.includes(t.rarity));
    const activePool = filteredPool.length > 0 ? filteredPool : pool;

    const pickedIndex = Math.min(activePool.length - 1, Math.floor(rng() * activePool.length));
    const template = activePool[pickedIndex] as ItemTemplate;

    const bonusStats = rollScaledItemBonusStats(template, safeLevel, rng);

    const canBeChurros =
      churrosOffersCount < 2 &&
      (template.rarity === 'epico' ||
        template.rarity === 'lendario' ||
        (template.rarity === 'raro' && rng() < 0.25));

    let pricePilas = 0;
    let priceChurros = 0;

    if (canBeChurros && rng() < 0.45) {
      priceChurros =
        template.rarity === 'lendario'
          ? randomInt(5, 8, rng)
          : template.rarity === 'epico'
            ? randomInt(4, 6, rng)
            : randomInt(3, 4, rng);
      churrosOffersCount += 1;
    } else {
      const [minPrice, maxPrice] = PILAS_BASE_BY_RARITY[template.rarity];
      const levelScale = 1 + (safeLevel - 1) * 0.12;
      pricePilas = Math.round(randomInt(minPrice, maxPrice, rng) * levelScale);
    }

    offers.push({
      slotIndex,
      templateId: template.id,
      itemLevel: safeLevel,
      bonusStats,
      pricePilas,
      priceChurros,
    });
  }

  return offers;
}

/**
 * Estima o valor base em Pilas de um item (usado para calcular o valor de venda de drops e itens iniciais).
 */
export function estimateItemBasePilasValue(rarity: ItemRarity, itemLevel: number): number {
  const [minPrice, maxPrice] = PILAS_BASE_BY_RARITY[rarity];
  const midpoint = (minPrice + maxPrice) / 2;
  const levelScale = 1 + (Math.max(1, Math.floor(itemLevel)) - 1) * 0.12;
  return Math.max(10, Math.round(midpoint * levelScale));
}

/**
 * Calcula o valor de venda de volta para a Dona Márcia:
 * sempre aleatório entre 60% e 80% do valor de compra, nunca igual ou maior ao valor pago.
 */
export function calculateSellPricePilas(
  purchaseValuePilas: number,
  rng: () => number = Math.random,
): number {
  const safePurchase = Math.max(2, Math.floor(purchaseValuePilas));
  const clampedRng = Math.min(0.999999, Math.max(0, rng()));
  const ratio =
    SELL_PRICE_MIN_RATIO + clampedRng * (SELL_PRICE_MAX_RATIO - SELL_PRICE_MIN_RATIO);
  const raw = Math.round(safePurchase * ratio);
  return Math.max(1, Math.min(safePurchase - 1, raw));
}
