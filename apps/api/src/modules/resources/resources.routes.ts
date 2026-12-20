import {
  MAX_COURAGE,
  MAX_DAILY_COURAGE_REFILLS,
  MAX_DAILY_ENERGY_REFILLS,
  MAX_ENERGY,
  canPurchaseDailyRefill,
  getDailyRefillCost,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

const refillSchema = z.object({
  resource: z.enum(['energy', 'courage']),
});

export const resourcesRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.post('/resources/refill', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = refillSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowIso = now.toISOString();

    const state = await loadConsolidatedHero(repo, userId, now);
    const { hero } = state;

    const isEnergy = body.resource === 'energy';
    const refillsUsed = isEnergy ? hero.dailyEnergyRefills : hero.dailyCourageRefills;
    const maxRefills = isEnergy ? MAX_DAILY_ENERGY_REFILLS : MAX_DAILY_COURAGE_REFILLS;

    if (!canPurchaseDailyRefill(refillsUsed, body.resource)) {
      throw new HttpError(
        400,
        'DAILY_REFILL_LIMIT_REACHED',
        `Limite diário de recargas (${maxRefills}/dia) atingido.`,
      );
    }

    const cost = getDailyRefillCost(hero.level, refillsUsed);
    if (hero.pilas < cost) {
      throw new HttpError(
        400,
        'INSUFFICIENT_PILAS',
        `Pilas insuficientes para recarregar (custo: ${cost}).`,
        { required: cost, current: hero.pilas },
      );
    }

    const updatedHero = await repo.updateHero(
      hero.id,
      isEnergy
        ? {
            pilas: hero.pilas - cost,
            energy: MAX_ENERGY,
            energyUpdatedAt: nowIso,
            dailyEnergyRefills: refillsUsed + 1,
          }
        : {
            pilas: hero.pilas - cost,
            courage: MAX_COURAGE,
            courageUpdatedAt: nowIso,
            dailyCourageRefills: refillsUsed + 1,
          },
    );

    return {
      resource: body.resource,
      costPaid: cost,
      dailyRefillsUsed: refillsUsed + 1,
      dailyRefillsRemaining: maxRefills - (refillsUsed + 1),
      hero: updatedHero,
    };
  });
};
