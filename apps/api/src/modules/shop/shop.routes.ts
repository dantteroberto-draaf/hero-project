import {
  SHOP_CHURROS_TO_PILAS_EQUIVALENT,
  SHOP_OFFER_COUNT,
  SHOP_REFRESH_CHURROS_COST,
  calculateSellPricePilas,
  generateShopOffers,
  getBrtDateString,
  needsDailyReset,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { recordAchievements } from '../achievements/achievements.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

const buyOfferSchema = z.object({
  offerId: z.string().trim().min(1),
});

const sellItemSchema = z.object({
  inventoryItemId: z.string().trim().min(1),
});

function isFreeRefreshAvailable(lastFreeRefreshDate: string | null, now: Date): boolean {
  if (!lastFreeRefreshDate) return true;
  return needsDailyReset(lastFreeRefreshDate, now);
}

export const shopRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/shop', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    let offers = await repo.listHeroShopOffers(state.hero.id);

    if (offers.length === 0) {
      const templates = await repo.listItemTemplates();
      const generated = generateShopOffers({
        heroLevel: state.hero.level,
        templates,
        rng: ctx.random,
        count: SHOP_OFFER_COUNT,
      });
      offers = await repo.replaceHeroShopOffers(state.hero.id, generated);
    }

    return {
      offers,
      freeRefreshAvailable: isFreeRefreshAvailable(state.hero.shopFreeRefreshUsedAt, now),
      refreshChurrosCost: SHOP_REFRESH_CHURROS_COST,
      hero: state.hero,
    };
  });

  fastify.post('/shop/refresh', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const { hero } = state;
    const freeAvailable = isFreeRefreshAvailable(hero.shopFreeRefreshUsedAt, now);

    let updatedHero = hero;
    let churrosPaid = 0;

    if (freeAvailable) {
      updatedHero = await repo.updateHero(hero.id, {
        shopFreeRefreshUsedAt: getBrtDateString(now),
      });
    } else {
      if (hero.churros < SHOP_REFRESH_CHURROS_COST) {
        throw new HttpError(
          400,
          'INSUFFICIENT_CHURROS',
          `Churros insuficientes para atualizar agora (custo: ${SHOP_REFRESH_CHURROS_COST} Churros).`,
          { required: SHOP_REFRESH_CHURROS_COST, current: hero.churros },
        );
      }
      churrosPaid = SHOP_REFRESH_CHURROS_COST;
      updatedHero = await repo.updateHero(hero.id, {
        churros: hero.churros - SHOP_REFRESH_CHURROS_COST,
      });
    }

    const templates = await repo.listItemTemplates();
    const generated = generateShopOffers({
      heroLevel: updatedHero.level,
      templates,
      rng: ctx.random,
      count: SHOP_OFFER_COUNT,
    });
    const offers = await repo.replaceHeroShopOffers(updatedHero.id, generated);

    return {
      offers,
      usedFreeRefresh: freeAvailable,
      churrosPaid,
      freeRefreshAvailable: false,
      refreshChurrosCost: SHOP_REFRESH_CHURROS_COST,
      hero: updatedHero,
    };
  });

  fastify.post('/shop/buy', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = buyOfferSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const { hero } = state;

    const offer = await repo.findHeroShopOfferById(hero.id, body.offerId);
    if (!offer || !offer.template) {
      throw new HttpError(404, 'OFFER_NOT_FOUND', 'Oferta não encontrada na Lojinha da Dona Márcia.');
    }

    if (offer.isPurchased) {
      throw new HttpError(400, 'OFFER_ALREADY_PURCHASED', 'Este item já foi comprado.');
    }

    if (offer.pricePilas > 0 && hero.pilas < offer.pricePilas) {
      throw new HttpError(
        400,
        'INSUFFICIENT_FUNDS',
        `Pilas insuficientes (custo: ${offer.pricePilas} Pilas).`,
        { currency: 'pilas', required: offer.pricePilas, current: hero.pilas },
      );
    }

    if (offer.priceChurros > 0 && hero.churros < offer.priceChurros) {
      throw new HttpError(
        400,
        'INSUFFICIENT_FUNDS',
        `Churros insuficientes (custo: ${offer.priceChurros} Churros).`,
        { currency: 'churros', required: offer.priceChurros, current: hero.churros },
      );
    }

    const updatedHero = await repo.updateHero(hero.id, {
      pilas: hero.pilas - offer.pricePilas,
      churros: hero.churros - offer.priceChurros,
    });

    await repo.markShopOfferPurchased(hero.id, offer.id);

    const purchaseBasisPilas =
      offer.pricePilas > 0
        ? offer.pricePilas
        : offer.priceChurros * SHOP_CHURROS_TO_PILAS_EQUIVALENT;
    const sellPricePilas = calculateSellPricePilas(purchaseBasisPilas, ctx.random);

    const purchasedItem = await repo.addInventoryItem({
      heroId: hero.id,
      templateId: offer.templateId,
      itemLevel: offer.itemLevel,
      bonusStats: offer.bonusStats,
      isEquipped: false,
      isTransmog: false,
      sellPricePilas,
      acquiredAt: now.toISOString(),
    });

    await recordAchievements(repo, hero.id, { items_bought: 1, pilas_spent: offer.pricePilas });

    return {
      purchasedItem,
      offerId: offer.id,
      hero: updatedHero,
    };
  });

  fastify.post('/shop/sell', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = sellItemSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const { hero } = state;

    const item = await repo.findInventoryItemById(hero.id, body.inventoryItemId);
    if (!item) {
      throw new HttpError(404, 'ITEM_NOT_FOUND', 'Item não encontrado no seu inventário.');
    }

    if (item.isEquipped) {
      throw new HttpError(
        400,
        'CANNOT_SELL_EQUIPPED_ITEM',
        'Desequipe este item antes de vendê-lo para a Dona Márcia.',
      );
    }

    const pilasEarned = item.sellPricePilas;
    await repo.deleteInventoryItem(hero.id, item.id);
    const updatedHero = await repo.updateHero(hero.id, {
      pilas: hero.pilas + pilasEarned,
    });

    await recordAchievements(repo, hero.id, { items_sold: 1 });

    return {
      soldItemId: item.id,
      pilasEarned,
      hero: updatedHero,
    };
  });
};
