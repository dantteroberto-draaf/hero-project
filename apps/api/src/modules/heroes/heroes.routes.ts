import {
  calculateEffectiveStats,
  calculateMaxHp,
  calculateSellPricePilas,
  estimateItemBasePilasValue,
  getBrtDateString,
  type AvatarConfig,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';
import {
  buildFullHeroPayload,
  consolidateHeroRecord,
  getActiveBoosterByType,
  loadConsolidatedHero,
} from './hero-state.service.js';

const STARTER_POSES = ['maos_na_cintura', 'bracos_cruzados'] as const;
const STARTER_EQUIPPED_TEMPLATE_IDS = [
  'chest_regata_canelada_justica',
  'weapon_chinelo_arremesso',
] as const;

const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  skinTone: '#f1c27d',
  hairStyle: 'curto_classico',
  hairColor: '#1f2937',
  faceStyle: 'confiante',
  suitPrimaryColor: '#2563eb',
  suitSecondaryColor: '#facc15',
};

const createHeroSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Nome do herói deve ter pelo menos 3 caracteres.')
    .max(24, 'Nome do herói deve ter no máximo 24 caracteres.'),
  title: z.string().trim().min(2).max(40).optional(),
  activePoseId: z.enum(STARTER_POSES).optional(),
  avatarConfig: z
    .object({
      skinTone: z.string().min(1),
      hairStyle: z.string().min(1),
      hairColor: z.string().min(1),
      faceStyle: z.string().min(1),
      suitPrimaryColor: z.string().min(1),
      suitSecondaryColor: z.string().min(1),
    })
    .optional(),
});

const selectPoseSchema = z.object({
  poseId: z.string().trim().min(1),
});

export const heroesRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/me/hero', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    return buildFullHeroPayload(repo, state, now);
  });

  fastify.post('/me/hero', { preHandler: ctx.requireAuth }, async (request, reply) => {
    const userId = getAuthUserId(request);
    const body = createHeroSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowIso = now.toISOString();

    const existingForUser = await repo.findHeroByUserId(userId);
    if (existingForUser) {
      throw new HttpError(409, 'HERO_ALREADY_EXISTS', 'Esta conta já possui um herói.');
    }

    const existingName = await repo.findHeroByNameCaseInsensitive(body.name);
    if (existingName) {
      throw new HttpError(409, 'HERO_NAME_TAKEN', 'Já existe um herói com este nome.');
    }

    const hero = await repo.createHero({
      userId,
      name: body.name,
      title: body.title ?? 'Herói de Primeira Viagem',
      activePoseId: body.activePoseId ?? 'maos_na_cintura',
      avatarConfig: body.avatarConfig ?? DEFAULT_AVATAR_CONFIG,
      dailyResetDate: getBrtDateString(now),
      nowIso,
    });

    await repo.unlockHeroPoses(hero.id, STARTER_POSES, nowIso);

    const templates = await repo.listItemTemplates();
    const templateMap = new Map(templates.map((t) => [t.id, t]));
    for (const templateId of STARTER_EQUIPPED_TEMPLATE_IDS) {
      const tpl = templateMap.get(templateId);
      if (tpl) {
        const sellPricePilas = calculateSellPricePilas(
          estimateItemBasePilasValue(tpl.rarity, 1),
          ctx.random,
        );
        await repo.addInventoryItem({
          heroId: hero.id,
          templateId,
          itemLevel: 1,
          isEquipped: true,
          isTransmog: false,
          sellPricePilas,
          acquiredAt: nowIso,
        });
      }
    }

    const state = await consolidateHeroRecord(repo, hero, now);
    const payload = await buildFullHeroPayload(repo, state, now);
    return reply.code(201).send(payload);
  });

  fastify.post('/hero/pose', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = selectPoseSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const unlockedPoseIds = await repo.listHeroPoseIds(state.hero.id);

    if (!unlockedPoseIds.includes(body.poseId)) {
      throw new HttpError(403, 'POSE_NOT_UNLOCKED', 'Esta pose ainda não foi desbloqueada.');
    }

    const updatedHero = await repo.updateHero(state.hero.id, {
      activePoseId: body.poseId,
    });

    return {
      activePoseId: updatedHero.activePoseId,
      hero: updatedHero,
    };
  });

  fastify.get('/heroes/:heroId/profile', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const params = z.object({ heroId: z.string().trim().min(1) }).parse(request.params);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const targetHero = await repo.findHeroById(params.heroId);
    if (!targetHero) {
      throw new HttpError(404, 'HERO_NOT_FOUND', 'Herói não encontrado.');
    }

    const [viewerHero, inventory, boosters, rank] = await Promise.all([
      repo.findHeroByUserId(userId),
      repo.listHeroInventory(targetHero.id),
      repo.listHeroBoosters(targetHero.id),
      repo.findHeroRank(targetHero.id),
    ]);

    const skillsBooster = getActiveBoosterByType(boosters, 'skills', now);
    const effectiveStats = calculateEffectiveStats({
      baseStats: targetHero.stats,
      equippedItems: inventory,
      skillsBoosterPercent: skillsBooster?.bonusPercent ?? 0,
    });
    const maxHp = calculateMaxHp(effectiveStats.stats.resistencia, targetHero.level);

    return {
      hero: {
        id: targetHero.id,
        name: targetHero.name,
        title: targetHero.title,
        level: targetHero.level,
        honor: targetHero.honor,
        activePoseId: targetHero.activePoseId,
        avatarConfig: targetHero.avatarConfig,
        stats: targetHero.stats,
      },
      rank,
      maxHp,
      effectiveStats,
      equippedItems: inventory.filter((item) => item.isEquipped),
      transmogItems: inventory.filter((item) => item.isTransmog),
      isOwnHero: viewerHero?.id === targetHero.id,
    };
  });
};
