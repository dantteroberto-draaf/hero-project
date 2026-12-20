import {
  GAME_VIEWPORT,
  MAX_COURAGE,
  MAX_DAILY_COURAGE_REFILLS,
  MAX_DAILY_ENERGY_REFILLS,
  MAX_ENERGY,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { isSupabaseConfigured } from '../../config/env.js';
import type { ApiContext } from '../route-context.js';

export const healthRoutes: FastifyPluginAsync<Partial<ApiContext>> = async (fastify, ctx) => {
  fastify.get('/health', async () => {
    return {
      status: 'ok' as const,
      service: 'hero-api',
      timestamp: new Date().toISOString(),
      supabaseConfigured: isSupabaseConfigured(),
      devAuthMode: Boolean(ctx.devAuthMode),
      config: {
        maxEnergy: MAX_ENERGY,
        maxCourage: MAX_COURAGE,
        maxDailyEnergyRefills: MAX_DAILY_ENERGY_REFILLS,
        maxDailyCourageRefills: MAX_DAILY_COURAGE_REFILLS,
        orientation: GAME_VIEWPORT.orientation,
      },
    };
  });
};
