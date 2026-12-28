import { ACHIEVEMENT_CATEGORIES, STAT_KEYS, applyXpGain, type HeroStats } from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';
import { loadAchievementsState } from './achievements.service.js';

const paramsSchema = z.object({ achievementId: z.string().trim().min(1) });

export const achievementsRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/achievements', { preHandler: ctx.requireAuth }, async (request) => {
    const repo = ctx.getRepository();
    const { hero } = await loadConsolidatedHero(repo, getAuthUserId(request), ctx.now());
    return { categories: ACHIEVEMENT_CATEGORIES, ...(await loadAchievementsState(repo, hero)) };
  });

  fastify.post(
    '/achievements/:achievementId/claim',
    { preHandler: ctx.requireAuth },
    async (request) => {
      const { achievementId } = paramsSchema.parse(request.params);
      const repo = ctx.getRepository();
      const { hero } = await loadConsolidatedHero(repo, getAuthUserId(request), ctx.now());

      const before = await loadAchievementsState(repo, hero);
      const achievement = before.achievements.find((a) => a.id === achievementId);
      if (!achievement) {
        throw new HttpError(404, 'ACHIEVEMENT_NOT_FOUND', 'Conquista não encontrada.');
      }
      const tier = achievement.nextTier;
      if (!tier) {
        throw new HttpError(409, 'ACHIEVEMENT_COMPLETED', 'Esta conquista já foi toda resgatada.');
      }
      if (!achievement.canClaim) {
        throw new HttpError(
          400,
          'ACHIEVEMENT_NOT_REACHED',
          `Ainda falta chegar a ${tier.target} (atual: ${achievement.progress}).`,
        );
      }

      // Marca primeiro: se dois cliques chegarem juntos, só um recebe o prêmio
      const claimed = await repo.claimHeroAchievementTier(
        hero.id,
        achievement.id,
        achievement.claimedTier,
        achievement.progress,
      );
      if (!claimed) {
        throw new HttpError(409, 'ACHIEVEMENT_ALREADY_CLAIMED', 'Este prêmio já foi resgatado.');
      }

      const { reward } = tier;
      const xpResult = applyXpGain(hero.level, hero.xp, reward.xp ?? 0);
      const stats: HeroStats = { ...hero.stats };
      for (const key of STAT_KEYS) stats[key] += reward.stats?.[key] ?? 0;

      const updatedHero = await repo.updateHero(hero.id, {
        level: xpResult.level,
        xp: xpResult.xp,
        pilas: hero.pilas + (reward.pilas ?? 0),
        churros: hero.churros + (reward.churros ?? 0),
        ...(reward.stats ? { stats } : {}),
      });

      return {
        achievementId: achievement.id,
        tier: tier.number,
        reward,
        levelsGained: xpResult.levelsGained,
        hero: updatedHero,
        ...(await loadAchievementsState(repo, updatedHero)),
      };
    },
  );
};
