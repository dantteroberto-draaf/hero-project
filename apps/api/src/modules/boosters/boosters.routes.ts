import {
  BOOSTER_CATALOG,
  BOOSTER_DURATION_DAYS,
  COURAGE_REGEN_INTERVAL_SECONDS,
  ENERGY_REGEN_INTERVAL_SECONDS,
  MAX_COURAGE,
  MAX_ENERGY,
  consolidateResourceForBoosterChange,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { getBoosterRowByType, loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

const activateBoosterSchema = z.object({
  boosterType: z.enum(['skills', 'courage', 'energy']),
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const boostersRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/boosters', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    return {
      catalog: BOOSTER_CATALOG,
      active: state.activeBoosters,
    };
  });

  fastify.post('/boosters/activate', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = activateBoosterSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowMs = now.getTime();

    const entry = BOOSTER_CATALOG.find(
      (item) => item.boosterType === body.boosterType && item.tier === body.tier,
    );
    if (!entry) {
      throw new HttpError(404, 'BOOSTER_NOT_FOUND', 'Energético não encontrado no catálogo.');
    }

    const state = await loadConsolidatedHero(repo, userId, now);
    const { hero } = state;

    if (entry.currency === 'pilas' && hero.pilas < entry.cost) {
      throw new HttpError(
        400,
        'INSUFFICIENT_FUNDS',
        `Pilas insuficientes para ativar ${entry.label} (custo: ${entry.cost}).`,
        { currency: 'pilas', required: entry.cost, current: hero.pilas },
      );
    }

    if (entry.currency === 'churros' && hero.churros < entry.cost) {
      throw new HttpError(
        400,
        'INSUFFICIENT_FUNDS',
        `Churros insuficientes para ativar ${entry.label} (custo: ${entry.cost}).`,
        { currency: 'churros', required: entry.cost, current: hero.churros },
      );
    }

    // Consolida explicitamente energia/coragem até `now` antes de alterar o booster
    const existingBooster = getBoosterRowByType(state.allBoosters, body.boosterType);
    const heroPatch: Parameters<typeof repo.updateHero>[1] =
      entry.currency === 'pilas'
        ? { pilas: hero.pilas - entry.cost }
        : { churros: hero.churros - entry.cost };

    if (body.boosterType === 'energy') {
      const consolidated = consolidateResourceForBoosterChange({
        currentValue: hero.energy,
        maxValue: MAX_ENERGY,
        baseIntervalSeconds: ENERGY_REGEN_INTERVAL_SECONDS,
        updatedAt: hero.energyUpdatedAt,
        now,
        booster: existingBooster
          ? {
              bonusPercent: existingBooster.bonusPercent,
              expiresAt: existingBooster.expiresAt,
            }
          : null,
      });
      heroPatch.energy = consolidated.value;
      heroPatch.energyUpdatedAt = now.toISOString();
    } else if (body.boosterType === 'courage') {
      const consolidated = consolidateResourceForBoosterChange({
        currentValue: hero.courage,
        maxValue: MAX_COURAGE,
        baseIntervalSeconds: COURAGE_REGEN_INTERVAL_SECONDS,
        updatedAt: hero.courageUpdatedAt,
        now,
        booster: existingBooster
          ? {
              bonusPercent: existingBooster.bonusPercent,
              expiresAt: existingBooster.expiresAt,
            }
          : null,
      });
      heroPatch.courage = consolidated.value;
      heroPatch.courageUpdatedAt = now.toISOString();
    }

    const updatedHero = await repo.updateHero(hero.id, heroPatch);

    const existingExpiryMs = existingBooster ? new Date(existingBooster.expiresAt).getTime() : 0;
    const isRenewingSameActiveTier =
      existingBooster !== null &&
      existingBooster.tier === entry.tier &&
      existingExpiryMs > nowMs;

    const baseExpiryMs = isRenewingSameActiveTier ? existingExpiryMs : nowMs;
    const expiresAt = new Date(baseExpiryMs + BOOSTER_DURATION_DAYS * MS_PER_DAY).toISOString();

    const booster = await repo.upsertHeroBooster({
      heroId: hero.id,
      boosterType: entry.boosterType,
      tier: entry.tier,
      bonusPercent: entry.bonusPercent,
      expiresAt,
    });

    return {
      booster,
      costPaid: entry.cost,
      currency: entry.currency,
      hero: updatedHero,
    };
  });
};
