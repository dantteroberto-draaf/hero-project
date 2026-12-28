import {
  MAX_TRAINING_ENERGY,
  TRAINING_ENERGY_COST,
  canStartTraining,
  getTrainingDurationSeconds,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { recordAchievements } from '../achievements/achievements.service.js';
import { HttpError } from '../http-error.js';
import { recordPatrolActivity } from '../patrol/patrol.service.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

const startTrainingSchema = z.object({
  statTarget: z.enum(['forca', 'resistencia', 'malandragem', 'sorte']),
});

export const trainingRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.post('/training/start', { preHandler: ctx.requireAuth }, async (request, reply) => {
    const userId = getAuthUserId(request);
    const body = startTrainingSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const { hero } = state;

    if (!canStartTraining(hero.trainingEnergy)) {
      throw new HttpError(
        400,
        'INSUFFICIENT_TRAINING_ENERGY',
        `Energia de treino insuficiente (máx. ${MAX_TRAINING_ENERGY}/dia, renova às 00h BRT).`,
      );
    }

    const existing = await repo.findRunningTraining(hero.id);
    if (existing) {
      throw new HttpError(409, 'TRAINING_ALREADY_RUNNING', 'Já existe um treino em andamento.');
    }

    const currentStatValue = hero.stats[body.statTarget];
    const durationSeconds = getTrainingDurationSeconds(currentStatValue);
    const startedAt = now.toISOString();
    const endsAt = new Date(now.getTime() + durationSeconds * 1000).toISOString();

    const updatedHero = await repo.updateHero(hero.id, {
      trainingEnergy: hero.trainingEnergy - TRAINING_ENERGY_COST,
      dailyTrainingUsed: hero.dailyTrainingUsed + 1,
    });

    const activeTraining = await repo.createActiveTraining({
      heroId: hero.id,
      statTarget: body.statTarget,
      startedAt,
      endsAt,
    });

    return reply.code(201).send({
      trainingEnergyCost: TRAINING_ENERGY_COST,
      trainingEnergyRemaining: updatedHero.trainingEnergy,
      durationSeconds,
      dailyTrainingRemaining: updatedHero.trainingEnergy,
      activeTraining: {
        ...activeTraining,
        remainingSeconds: durationSeconds,
      },
      hero: updatedHero,
    });
  });

  fastify.post('/training/claim', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowMs = now.getTime();

    const state = await loadConsolidatedHero(repo, userId, now);
    const activeTraining = await repo.findRunningTraining(state.hero.id);
    if (!activeTraining) {
      throw new HttpError(404, 'NO_ACTIVE_TRAINING', 'Nenhum treino em andamento.');
    }

    const endsAtMs = new Date(activeTraining.endsAt).getTime();
    if (nowMs < endsAtMs) {
      const remainingSeconds = Math.ceil((endsAtMs - nowMs) / 1000);
      throw new HttpError(
        400,
        'TRAINING_NOT_FINISHED',
        `Treino ainda em andamento (faltam ${remainingSeconds}s).`,
        { remainingSeconds },
      );
    }

    const target = activeTraining.statTarget;
    const newValue = state.hero.stats[target] + 1;

    const updatedHero = await repo.updateHero(state.hero.id, {
      stats: {
        [target]: newValue,
      },
    });

    await repo.updateActiveTraining(activeTraining.id, { status: 'claimed' });
    await recordPatrolActivity(repo, state.hero.id, 'training', now);
    await recordAchievements(repo, state.hero.id, { trainings_completed: 1 });

    return {
      statTarget: target,
      newStatValue: newValue,
      hero: updatedHero,
    };
  });
};
