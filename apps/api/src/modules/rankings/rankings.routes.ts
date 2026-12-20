import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

const rankingsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const rankingsRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/rankings/players', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const query = rankingsQuerySchema.parse(request.query);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const [players, myRank] = await Promise.all([
      repo.listPlayerRankings(query.limit, query.offset),
      repo.findHeroRank(state.hero.id),
    ]);

    return {
      players,
      myRank,
      limit: query.limit,
      offset: query.offset,
    };
  });
};
