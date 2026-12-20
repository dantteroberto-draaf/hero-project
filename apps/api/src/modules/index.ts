import type { FastifyPluginAsync } from 'fastify';
import { boostersRoutes } from './boosters/boosters.routes.js';
import { duelsRoutes } from './duels/duels.routes.js';
import { healthRoutes } from './health/health.routes.js';
import { heroesRoutes } from './heroes/heroes.routes.js';
import { inventoryRoutes } from './inventory/inventory.routes.js';
import { missionsRoutes } from './missions/missions.routes.js';
import { rankingsRoutes } from './rankings/rankings.routes.js';
import { resourcesRoutes } from './resources/resources.routes.js';
import type { ApiContext } from './route-context.js';
import { shopRoutes } from './shop/shop.routes.js';
import { trainingRoutes } from './training/training.routes.js';

export const registerModules: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  await fastify.register(healthRoutes, ctx);
  await fastify.register(heroesRoutes, ctx);
  await fastify.register(missionsRoutes, ctx);
  await fastify.register(resourcesRoutes, ctx);
  await fastify.register(trainingRoutes, ctx);
  await fastify.register(boostersRoutes, ctx);
  await fastify.register(inventoryRoutes, ctx);
  await fastify.register(duelsRoutes, ctx);
  await fastify.register(rankingsRoutes, ctx);
  await fastify.register(shopRoutes, ctx);
};
