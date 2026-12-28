import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';
import { resolveDueTeamBattles } from '../teams/teams.service.js';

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

  fastify.get('/rankings/teams', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const query = rankingsQuerySchema.parse(request.query);
    const repo = ctx.getRepository();
    const now = ctx.now();

    await resolveDueTeamBattles(repo, now);
    const state = await loadConsolidatedHero(repo, userId, now);
    const [teams, myTeamRank] = await Promise.all([
      repo.listTeamRankings(query.limit, query.offset),
      state.team ? repo.findTeamRank(state.team.id) : Promise.resolve(null),
    ]);

    return {
      teams,
      myTeamRank,
      myTeamId: state.team?.id ?? null,
      limit: query.limit,
      offset: query.offset,
    };
  });
};
