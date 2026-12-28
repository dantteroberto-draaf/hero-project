import {
  ACHIEVEMENT_TITLES,
  AVATAR_BEARD_STYLES,
  AVATAR_EAR_STYLES,
  AVATAR_EYEBROW_STYLES,
  AVATAR_EYE_STYLES,
  AVATAR_FACE_SHAPES,
  AVATAR_MOUTH_STYLES,
  AVATAR_NOSE_STYLES,
  HERO_POSE_CATALOG,
  REVENGE_WINDOW_HOURS,
  STARTER_POSE_IDS,
  calculateEffectiveStats,
  calculateMaxHp,
  calculateTeamBonuses,
  extractVisualAssetKeys,
  getBrtDateString,
  simulateCombat,
  type AvatarConfig,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadAchievementsState } from '../achievements/achievements.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';
import {
  buildFullHeroPayload,
  consolidateHeroRecord,
  getActiveBoosterByType,
  loadConsolidatedHero,
} from './hero-state.service.js';

const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  gender: 'masculino',
  skinTone: '#f1c27d',
  hairStyle: 'curto_classico',
  hairColor: '#1f2937',
  faceStyle: 'confiante',
  eyeStyle: 'classico',
  mouthStyle: 'sorriso',
  eyebrowStyle: 'normal',
  faceShape: 'oval',
  showWeapon: true,
  suitPrimaryColor: '#f8fafc',
  suitSecondaryColor: '#38bdf8',
};

/** Os valores aceitos saem do mesmo catálogo que o site exibe. */
function optionEnum<T extends string>(options: readonly { id: T }[]) {
  return z.enum(options.map((option) => option.id) as [T, ...T[]]).optional();
}

const faceFields = {
  eyeStyle: optionEnum(AVATAR_EYE_STYLES),
  mouthStyle: optionEnum(AVATAR_MOUTH_STYLES),
  eyebrowStyle: optionEnum(AVATAR_EYEBROW_STYLES),
  noseStyle: optionEnum(AVATAR_NOSE_STYLES),
  faceShape: optionEnum(AVATAR_FACE_SHAPES),
  earStyle: optionEnum(AVATAR_EAR_STYLES),
  beardStyle: optionEnum(AVATAR_BEARD_STYLES),
};

const createHeroSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Nome do herói deve ter pelo menos 3 caracteres.')
    .max(24, 'Nome do herói deve ter no máximo 24 caracteres.'),
  title: z.string().trim().min(2).max(40).optional(),
  activePoseId: z
    .string()
    .refine((id) => STARTER_POSE_IDS.includes(id), 'Escolha uma das poses iniciais.')
    .optional(),
  avatarConfig: z
    .object({
      gender: z.enum(['masculino', 'feminino']).optional(),
      skinTone: z.string().min(1),
      hairStyle: z.string().min(1),
      hairColor: z.string().min(1),
      faceStyle: z.string().min(1),
      ...faceFields,
      showWeapon: z.boolean().optional(),
      suitPrimaryColor: z.string().min(1),
      suitSecondaryColor: z.string().min(1),
    })
    .optional(),
});

const selectPoseSchema = z.object({
  poseId: z.string().trim().min(1),
});

const unlockPoseSchema = z.object({
  poseId: z.string().trim().min(1),
  autoEquip: z.boolean().optional(),
});

const updateAppearanceSchema = z.object({
  title: z.string().trim().min(2, 'Título deve ter pelo menos 2 caracteres.').max(40).optional(),
  bio: z.string().trim().max(160, 'Bio deve ter no máximo 160 caracteres.').optional(),
  avatarConfig: z
    .object({
      gender: z.enum(['masculino', 'feminino']).optional(),
      skinTone: z.string().min(1).optional(),
      hairStyle: z.string().min(1).optional(),
      hairColor: z.string().min(1).optional(),
      faceStyle: z.string().min(1).optional(),
      ...faceFields,
      showWeapon: z.boolean().optional(),
      suitPrimaryColor: z.string().min(1).optional(),
      suitSecondaryColor: z.string().min(1).optional(),
    })
    .optional(),
});

function lockedTitle(title: string): HttpError {
  return new HttpError(
    403,
    'TITLE_LOCKED',
    `O título "${title}" é exclusivo de quem resgatou a conquista correspondente.`,
  );
}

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

    if (body.title && ACHIEVEMENT_TITLES.includes(body.title)) throw lockedTitle(body.title);

    const hero = await repo.createHero({
      userId,
      name: body.name,
      title: body.title ?? 'Herói de Primeira Viagem',
      activePoseId: body.activePoseId ?? 'maos_na_cintura',
      avatarConfig: body.avatarConfig ?? DEFAULT_AVATAR_CONFIG,
      dailyResetDate: getBrtDateString(now),
      nowIso,
    });

    await repo.unlockHeroPoses(hero.id, STARTER_POSE_IDS, nowIso);

    await repo.createHeroMessage({
      heroId: hero.id,
      kind: 'system',
      title: 'Bem-vindo à Vizinhança!',
      body: 'Seu Correio do Herói chegou! Aqui você recebe relatórios de defesa (com direito a Revanche!), convites de Time e resultados de combates.',
      createdAt: nowIso,
    });

    // No ambiente dev com rivais semeados, cria 1 ataque passado de Dr. Taxa Extra para testar Revanche imediatamente.
    const devRival = await repo.findHeroByUserId('dev-rival-taxa');
    if (devRival && devRival.id !== hero.id) {
      const rivalInventory = await repo.listHeroInventory(devRival.id);
      const rivalEff = calculateEffectiveStats({
        baseStats: devRival.stats,
        equippedItems: rivalInventory,
        skillsBoosterPercent: 0,
      });
      const sampleLog = simulateCombat(
        {
          id: devRival.id,
          name: devRival.name,
          title: devRival.title,
          level: devRival.level,
          stats: rivalEff.stats,
          weaponDamage: rivalEff.weaponDamage,
          specialEffects: rivalEff.specialEffects,
          visual: {
            poseId: devRival.activePoseId,
            avatarConfig: devRival.avatarConfig,
            equippedAssetKeys: extractVisualAssetKeys(rivalInventory),
          },
        },
        {
          id: hero.id,
          name: hero.name,
          title: hero.title,
          level: hero.level,
          stats: hero.stats,
          weaponDamage: 0,
          specialEffects: [],
          visual: {
            poseId: hero.activePoseId,
            avatarConfig: hero.avatarConfig,
            equippedAssetKeys: {},
          },
        },
        { seed: `welcome-duel:${hero.id}` },
      );
      const forcedLog = { ...sampleLog, winnerId: devRival.id };
      const revengeExpiresAt = new Date(
        now.getTime() + REVENGE_WINDOW_HOURS * 60 * 60 * 1000,
      ).toISOString();
      const welcomeDuel = await repo.createDuel({
        attackerId: devRival.id,
        defenderId: hero.id,
        winnerId: devRival.id,
        honorDelta: 0,
        pilasReward: 0,
        isRevenge: false,
        revengeExpiresAt,
        combatLog: forcedLog,
        createdAt: nowIso,
      });
      await repo.createHeroMessage({
        heroId: hero.id,
        kind: 'duel_defense',
        title: `${devRival.name} te provocou no portão!`,
        body: `${devRival.name} deixou uma taxinha de boas-vindas no seu quintal. Dê uma Revanche em até 24h para ganhar +25% de Honra!`,
        metadata: {
          duelId: welcomeDuel.id,
          attackerId: devRival.id,
          attackerName: devRival.name,
          attackerLevel: devRival.level,
          defenderWon: false,
          honorDelta: 0,
          revengeExpiresAt,
          revengeUsed: false,
        },
        createdAt: nowIso,
      });
    }

    // Heróis começam sem nenhum traje equipado (de pijama e descalços, estilo Hero Zero).
    const state = await consolidateHeroRecord(repo, hero, now);
    const payload = await buildFullHeroPayload(repo, state, now);
    return reply.code(201).send(payload);
  });

  fastify.patch('/me/hero/appearance', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = updateAppearanceSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    if (body.title && body.title !== state.hero.title && ACHIEVEMENT_TITLES.includes(body.title)) {
      const { unlockedTitles } = await loadAchievementsState(repo, state.hero);
      if (!unlockedTitles.includes(body.title)) throw lockedTitle(body.title);
    }

    const nextAvatarConfig: AvatarConfig = {
      ...state.hero.avatarConfig,
      ...(body.avatarConfig ?? {}),
    };

    const updatedHero = await repo.updateHero(state.hero.id, {
      title: body.title ?? state.hero.title,
      bio: body.bio !== undefined ? body.bio : state.hero.bio,
      avatarConfig: nextAvatarConfig,
    });

    return { hero: updatedHero };
  });

  fastify.get('/hero/poses', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const unlockedSet = new Set(await repo.listHeroPoseIds(state.hero.id));

    return {
      activePoseId: state.hero.activePoseId,
      poses: HERO_POSE_CATALOG.map((pose) => ({
        ...pose,
        unlocked: unlockedSet.has(pose.id),
        isActive: state.hero.activePoseId === pose.id,
      })),
    };
  });

  fastify.post('/hero/poses/unlock', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = unlockPoseSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const poseItem = HERO_POSE_CATALOG.find((p) => p.id === body.poseId);
    if (!poseItem) {
      throw new HttpError(404, 'POSE_NOT_FOUND', 'Pose não encontrada no catálogo.');
    }

    const unlockedPoseIds = await repo.listHeroPoseIds(state.hero.id);
    if (unlockedPoseIds.includes(poseItem.id)) {
      throw new HttpError(409, 'POSE_ALREADY_UNLOCKED', 'Você já desbloqueou esta pose.');
    }

    if (poseItem.costPilas > 0 && state.hero.pilas < poseItem.costPilas) {
      throw new HttpError(
        400,
        'INSUFFICIENT_PILAS',
        `Pilas insuficientes (necessário: ${poseItem.costPilas}).`,
      );
    }

    if (poseItem.costChurros > 0 && state.hero.churros < poseItem.costChurros) {
      throw new HttpError(
        400,
        'INSUFFICIENT_CHURROS',
        `Churros insuficientes (necessário: ${poseItem.costChurros}).`,
      );
    }

    await repo.unlockHeroPoses(state.hero.id, [poseItem.id], now.toISOString());

    const updatedHero = await repo.updateHero(state.hero.id, {
      pilas: state.hero.pilas - poseItem.costPilas,
      churros: state.hero.churros - poseItem.costChurros,
      activePoseId: body.autoEquip ? poseItem.id : state.hero.activePoseId,
    });

    const nextUnlocked = [...unlockedPoseIds, poseItem.id];
    return {
      hero: updatedHero,
      unlockedPoseIds: nextUnlocked,
      activePoseId: updatedHero.activePoseId,
    };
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

    const [viewerHero, inventory, boosters, rank, targetTeamMember] = await Promise.all([
      repo.findHeroByUserId(userId),
      repo.listHeroInventory(targetHero.id),
      repo.listHeroBoosters(targetHero.id),
      repo.findHeroRank(targetHero.id),
      repo.findTeamMemberByHeroId(targetHero.id),
    ]);

    const targetTeam = targetTeamMember
      ? await repo.findTeamById(targetTeamMember.teamId)
      : null;
    const targetTeamBonuses = calculateTeamBonuses(targetTeam);

    const skillsBooster = getActiveBoosterByType(boosters, 'skills', now);
    const effectiveStats = calculateEffectiveStats({
      baseStats: targetHero.stats,
      equippedItems: inventory,
      skillsBoosterPercent: skillsBooster?.bonusPercent ?? 0,
      teamSkillsBonusPercent: targetTeamBonuses.skillsBaseBonusPercent,
    });
    const maxHp = calculateMaxHp(effectiveStats.stats.resistencia, targetHero.level);

    return {
      hero: {
        id: targetHero.id,
        name: targetHero.name,
        title: targetHero.title,
        bio: targetHero.bio,
        level: targetHero.level,
        honor: targetHero.honor,
        activePoseId: targetHero.activePoseId,
        avatarConfig: targetHero.avatarConfig,
        stats: targetHero.stats,
      },
      team: targetTeam && targetTeamMember
        ? {
            id: targetTeam.id,
            name: targetTeam.name,
            honor: targetTeam.honor,
            role: targetTeamMember.role,
            emblemConfig: targetTeam.emblemConfig,
          }
        : null,
      rank,
      maxHp,
      effectiveStats,
      equippedItems: inventory.filter((item) => item.isEquipped),
      transmogItems: inventory.filter((item) => item.isTransmog),
      isOwnHero: viewerHero?.id === targetHero.id,
    };
  });
};
