import {
  DAILY_PATROL_TASKS_CONFIG,
  applyXpGain,
  buildDailyPatrolState,
  calculateNextPatrolStreak,
  getBrtDateString,
  getDailyPatrolBonusRewards,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { recordAchievements } from '../achievements/achievements.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';
import { loadHeroDailyPatrolState } from './patrol.service.js';

const claimTaskSchema = z.object({
  taskType: z.enum(['missions', 'training', 'duels']),
});

export const patrolRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/patrol', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    return loadHeroDailyPatrolState(repo, state.hero, now);
  });

  fastify.post('/patrol/claim-task', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = claimTaskSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const todayBrt = getBrtDateString(now);

    const state = await loadConsolidatedHero(repo, userId, now);
    const record = await repo.getDailyPatrolProgress(state.hero.id, todayBrt);
    const cfg = DAILY_PATROL_TASKS_CONFIG.find((c) => c.type === body.taskType);
    if (!cfg) {
      throw new HttpError(400, 'INVALID_TASK', 'Tarefa da patrulha inválida.');
    }

    const currentCount =
      body.taskType === 'missions'
        ? record.missionsCompleted
        : body.taskType === 'training'
          ? record.trainingsCompleted
          : record.duelsCompleted;
    const alreadyClaimed =
      body.taskType === 'missions'
        ? record.missionsClaimed
        : body.taskType === 'training'
          ? record.trainingClaimed
          : record.duelsClaimed;

    if (alreadyClaimed) {
      throw new HttpError(409, 'TASK_ALREADY_CLAIMED', 'Esta recompensa já foi resgatada hoje.');
    }

    if (currentCount < cfg.target) {
      throw new HttpError(
        400,
        'TASK_NOT_COMPLETED',
        `Complete ${cfg.target - currentCount} vez(es) para resgatar esta tarefa.`,
      );
    }

    const updatedRecord = {
      ...record,
      missionsClaimed: body.taskType === 'missions' ? true : record.missionsClaimed,
      trainingClaimed: body.taskType === 'training' ? true : record.trainingClaimed,
      duelsClaimed: body.taskType === 'duels' ? true : record.duelsClaimed,
    };

    const xpResult = applyXpGain(state.hero.level, state.hero.xp, cfg.rewardXp);
    const updatedHero = await repo.updateHero(state.hero.id, {
      level: xpResult.level,
      xp: xpResult.xp,
      pilas: state.hero.pilas + cfg.rewardPilas,
    });
    await repo.upsertDailyPatrolProgress(updatedRecord);

    const patrol = buildDailyPatrolState(
      updatedRecord,
      {
        streak: updatedHero.patrolStreak,
        bestStreak: updatedHero.patrolBestStreak,
        lastCompletedDate: updatedHero.patrolLastCompletedDate,
      },
      todayBrt,
    );

    return {
      patrol,
      hero: updatedHero,
      xpGained: cfg.rewardXp,
      pilasGained: cfg.rewardPilas,
      levelsGained: xpResult.levelsGained,
    };
  });

  fastify.post('/patrol/claim-bonus', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const todayBrt = getBrtDateString(now);

    const state = await loadConsolidatedHero(repo, userId, now);
    const record = await repo.getDailyPatrolProgress(state.hero.id, todayBrt);

    if (record.bonusClaimed) {
      throw new HttpError(409, 'BONUS_ALREADY_CLAIMED', 'O bônus diário já foi resgatado hoje.');
    }

    const patrolBefore = buildDailyPatrolState(
      record,
      {
        streak: state.hero.patrolStreak,
        bestStreak: state.hero.patrolBestStreak,
        lastCompletedDate: state.hero.patrolLastCompletedDate,
      },
      todayBrt,
    );

    if (!patrolBefore.allTasksCompleted) {
      throw new HttpError(
        400,
        'PATROL_NOT_COMPLETED',
        'Conclua as 3 tarefas da Patrulha do Dia para liberar o pacote bônus!',
      );
    }

    const nextStreak = calculateNextPatrolStreak(
      state.hero.patrolLastCompletedDate,
      todayBrt,
      state.hero.patrolStreak,
    );
    const nextBestStreak = Math.max(state.hero.patrolBestStreak, nextStreak);
    const bonus = getDailyPatrolBonusRewards(nextStreak);
    const xpResult = applyXpGain(state.hero.level, state.hero.xp, bonus.xp);

    const updatedHero = await repo.updateHero(state.hero.id, {
      level: xpResult.level,
      xp: xpResult.xp,
      pilas: state.hero.pilas + bonus.pilas,
      churros: state.hero.churros + bonus.churros,
      patrolStreak: nextStreak,
      patrolBestStreak: nextBestStreak,
      patrolLastCompletedDate: todayBrt,
    });

    const updatedRecord = { ...record, bonusClaimed: true };
    await repo.upsertDailyPatrolProgress(updatedRecord);
    await recordAchievements(repo, state.hero.id, { patrol_bonuses: 1 });

    const patrol = buildDailyPatrolState(
      updatedRecord,
      {
        streak: updatedHero.patrolStreak,
        bestStreak: updatedHero.patrolBestStreak,
        lastCompletedDate: updatedHero.patrolLastCompletedDate,
      },
      todayBrt,
    );

    return {
      patrol,
      hero: updatedHero,
      xpGained: bonus.xp,
      pilasGained: bonus.pilas,
      churrosGained: bonus.churros,
      levelsGained: xpResult.levelsGained,
      streak: nextStreak,
    };
  });
};
