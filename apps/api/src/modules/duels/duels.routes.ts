import {
  DUEL_COURAGE_COST,
  MAX_COURAGE,
  REVENGE_WINDOW_HOURS,
  calculateDuelRewards,
  calculateEffectiveStats,
  simulateCombat,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  getActiveBoosterByType,
  loadConsolidatedHero,
} from '../heroes/hero-state.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

const attackSchema = z.object({
  defenderId: z.string().trim().min(1),
  isRevenge: z.boolean().default(false),
});

const MS_PER_HOUR = 60 * 60 * 1000;

export const duelsRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/duels/opponents', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const [opponents, recentDuels] = await Promise.all([
      repo.listDuelOpponents(state.hero.id, state.hero.honor, 10),
      repo.listRecentDuelsForHero(state.hero.id, 10),
    ]);

    return {
      opponents,
      recentDuels,
      courage: state.courageState.value,
      maxCourage: MAX_COURAGE,
      courageCost: DUEL_COURAGE_COST,
      nextPointInSeconds: state.courageState.nextPointInSeconds,
    };
  });

  fastify.post('/duels/attack', { preHandler: ctx.requireAuth }, async (request, reply) => {
    const userId = getAuthUserId(request);
    const body = attackSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowIso = now.toISOString();

    const state = await loadConsolidatedHero(repo, userId, now);
    const attacker = state.hero;

    if (body.defenderId === attacker.id) {
      throw new HttpError(400, 'INVALID_DEFENDER', 'Você não pode duelar contra si mesmo.');
    }

    if (attacker.courage < DUEL_COURAGE_COST) {
      throw new HttpError(
        400,
        'INSUFFICIENT_COURAGE',
        `Coragem insuficiente (necessário: ${DUEL_COURAGE_COST}, atual: ${attacker.courage}).`,
      );
    }

    const defender = await repo.findHeroById(body.defenderId);
    if (!defender) {
      throw new HttpError(404, 'DEFENDER_NOT_FOUND', 'Oponente não encontrado.');
    }

    if (body.isRevenge) {
      const qualifying = await repo.findQualifyingRevengeDuel(attacker.id, defender.id, nowIso);
      if (!qualifying) {
        throw new HttpError(
          400,
          'INVALID_REVENGE',
          'Nenhuma derrota elegível para revanche dentro de 24h contra este oponente.',
        );
      }
    }

    const [attackerInventory, defenderInventory, defenderBoosters] = await Promise.all([
      repo.listHeroInventory(attacker.id),
      repo.listHeroInventory(defender.id),
      repo.listHeroBoosters(defender.id),
    ]);

    const defenderSkillsBooster = getActiveBoosterByType(defenderBoosters, 'skills', now);

    const attackerEffective = calculateEffectiveStats({
      baseStats: attacker.stats,
      equippedItems: attackerInventory,
      skillsBoosterPercent: state.skillsBoosterPercent,
    });
    const defenderEffective = calculateEffectiveStats({
      baseStats: defender.stats,
      equippedItems: defenderInventory,
      skillsBoosterPercent: defenderSkillsBooster?.bonusPercent ?? 0,
    });

    const seed = `${attacker.id}:${defender.id}:${nowIso}`;
    const combatLog = simulateCombat(
      {
        id: attacker.id,
        name: attacker.name,
        title: attacker.title,
        level: attacker.level,
        stats: attackerEffective.stats,
        weaponDamage: attackerEffective.weaponDamage,
        specialEffects: attackerEffective.specialEffects,
      },
      {
        id: defender.id,
        name: defender.name,
        title: defender.title,
        level: defender.level,
        stats: defenderEffective.stats,
        weaponDamage: defenderEffective.weaponDamage,
        specialEffects: defenderEffective.specialEffects,
      },
      { seed },
    );

    const attackerWon = combatLog.winnerId === attacker.id;
    const rewards = calculateDuelRewards({
      attackerHonor: attacker.honor,
      defenderHonor: defender.honor,
      defenderLevel: defender.level,
      attackerWon,
      isRevenge: body.isRevenge,
    });

    const nextAttackerHonor = Math.max(0, attacker.honor + rewards.attackerHonorDelta);
    const nextDefenderHonor = Math.max(0, defender.honor + rewards.defenderHonorDelta);

    const updatedAttacker = await repo.updateHero(attacker.id, {
      courage: attacker.courage - DUEL_COURAGE_COST,
      courageUpdatedAt: state.courageState.updatedAt.toISOString(),
      honor: nextAttackerHonor,
      pilas: attacker.pilas + rewards.pilasReward,
    });

    await repo.updateHero(defender.id, {
      honor: nextDefenderHonor,
    });

    const revengeExpiresAt = attackerWon
      ? new Date(now.getTime() + REVENGE_WINDOW_HOURS * MS_PER_HOUR).toISOString()
      : null;

    const duel = await repo.createDuel({
      attackerId: attacker.id,
      defenderId: defender.id,
      winnerId: combatLog.winnerId,
      honorDelta: rewards.attackerHonorDelta,
      pilasReward: rewards.pilasReward,
      isRevenge: body.isRevenge,
      revengeExpiresAt,
      combatLog,
      createdAt: nowIso,
    });

    return reply.code(201).send({
      duel,
      won: attackerWon,
      rewards,
      combatLog,
      hero: updatedAttacker,
    });
  });
};
