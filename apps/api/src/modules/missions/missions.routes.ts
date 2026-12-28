import {
  MAX_DAILY_ENERGY_REFILLS,
  MAX_ENERGY,
  REGIONS,
  applyXpGain,
  calculateEffectiveStats,
  calculatePveDropBonus,
  calculateSellPricePilas,
  estimateItemBasePilasValue,
  extractVisualAssetKeys,
  getRegionById,
  getRegionUnlockLevel,
  rollScaledItemBonusStats,
  simulateCombat,
  type CombatLog,
  type HeroInventoryItem,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { recordAchievements } from '../achievements/achievements.service.js';
import { HttpError } from '../http-error.js';
import { recordPatrolActivity } from '../patrol/patrol.service.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

const startMissionSchema = z.object({
  templateId: z.string().trim().min(1),
});

export const missionsRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/missions', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowMs = now.getTime();

    const state = await loadConsolidatedHero(repo, userId, now);
    const [templates, activeMission] = await Promise.all([
      repo.listMissionTemplates(),
      repo.findRunningMission(state.hero.id),
    ]);

    const rewardsMult = 1 + state.teamBonuses.missionRewardsBonusPercent / 100;

    return {
      regions: REGIONS.map((region) => ({
        ...region,
        unlocked: state.hero.level >= region.unlockLevel,
      })),
      missions: templates.map((template) => ({
        ...template,
        baseXp: Math.floor(template.baseXp * rewardsMult),
        basePilas: Math.floor(template.basePilas * rewardsMult),
        unlocked: state.hero.level >= getRegionUnlockLevel(template.regionId),
      })),
      teamMissionBonusPercent: state.teamBonuses.missionRewardsBonusPercent,
      activeMission: activeMission
        ? {
            ...activeMission,
            remainingSeconds: Math.max(
              0,
              Math.ceil((new Date(activeMission.endsAt).getTime() - nowMs) / 1000),
            ),
          }
        : null,
      energy: {
        current: state.energyState.value,
        max: MAX_ENERGY,
        nextPointInSeconds: state.energyState.nextPointInSeconds,
        effectiveIntervalSeconds: state.energyState.effectiveIntervalSeconds,
        dailyRefillsUsed: state.hero.dailyEnergyRefills,
        dailyRefillsRemaining: Math.max(
          0,
          MAX_DAILY_ENERGY_REFILLS - state.hero.dailyEnergyRefills,
        ),
      },
    };
  });

  fastify.post('/missions/start', { preHandler: ctx.requireAuth }, async (request, reply) => {
    const userId = getAuthUserId(request);
    const body = startMissionSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const existing = await repo.findRunningMission(state.hero.id);
    if (existing) {
      throw new HttpError(409, 'MISSION_ALREADY_RUNNING', 'Já existe uma missão em andamento.');
    }

    const template = await repo.findMissionTemplateById(body.templateId);
    if (!template) {
      throw new HttpError(404, 'MISSION_NOT_FOUND', 'Missão não encontrada.');
    }

    const regionUnlockLevel = getRegionUnlockLevel(template.regionId);
    if (state.hero.level < regionUnlockLevel) {
      const regionName = getRegionById(template.regionId)?.name ?? template.regionName;
      throw new HttpError(
        400,
        'REGION_LOCKED',
        `A região ${regionName} é desbloqueada no nível ${regionUnlockLevel}.`,
      );
    }

    if (state.hero.energy < template.energyCost) {
      throw new HttpError(
        400,
        'INSUFFICIENT_ENERGY',
        `Energia insuficiente (necessário: ${template.energyCost}, atual: ${state.hero.energy}).`,
      );
    }

    const startedAt = now.toISOString();
    const endsAt = new Date(now.getTime() + template.durationSeconds * 1000).toISOString();

    const updatedHero = await repo.updateHero(state.hero.id, {
      energy: state.hero.energy - template.energyCost,
      energyUpdatedAt: state.energyState.updatedAt.toISOString(),
    });

    const rewardsMult = 1 + state.teamBonuses.missionRewardsBonusPercent / 100;
    const activeMission = await repo.createActiveMission({
      heroId: state.hero.id,
      templateId: template.id,
      startedAt,
      endsAt,
      rewardPreview: {
        xp: Math.floor(template.baseXp * rewardsMult),
        pilas: Math.floor(template.basePilas * rewardsMult),
      },
    });

    return reply.code(201).send({
      activeMission: {
        ...activeMission,
        remainingSeconds: template.durationSeconds,
      },
      hero: updatedHero,
    });
  });

  fastify.post('/missions/claim', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowMs = now.getTime();

    const state = await loadConsolidatedHero(repo, userId, now);
    const activeMission = await repo.findRunningMission(state.hero.id);
    if (!activeMission) {
      throw new HttpError(404, 'NO_ACTIVE_MISSION', 'Nenhuma missão em andamento.');
    }

    const endsAtMs = new Date(activeMission.endsAt).getTime();
    if (nowMs < endsAtMs) {
      const remainingSeconds = Math.ceil((endsAtMs - nowMs) / 1000);
      throw new HttpError(
        400,
        'MISSION_NOT_FINISHED',
        `Missão ainda em andamento (faltam ${remainingSeconds}s).`,
        { remainingSeconds },
      );
    }

    const template = await repo.findMissionTemplateById(activeMission.templateId);
    if (!template) {
      throw new HttpError(404, 'MISSION_NOT_FOUND', 'Template da missão não encontrado.');
    }

    const inventory = await repo.listHeroInventory(state.hero.id);
    const effective = calculateEffectiveStats({
      baseStats: state.hero.stats,
      equippedItems: inventory,
      skillsBoosterPercent: state.skillsBoosterPercent,
      teamSkillsBonusPercent: state.teamBonuses.skillsBaseBonusPercent,
    });

    let won = true;
    let combatLog: CombatLog | null = null;

    if (template.type === 'combat' && template.enemyConfig) {
      const enemy = template.enemyConfig;
      const hash = [...template.id].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const enemyHairs = ['espetado', 'moicano', 'topete_elvis', 'anime_sasuke', 'curto_classico', 'black_power'];
      const enemySkins = ['#f1c27d', '#e0ac69', '#c68642', '#f9d5b2'];
      const enemyGear = [
        'suit_sindico_plantao',
        'suit_gari_reluzente',
        'suit_vaqueiro_cosmico',
        'suit_junino_remendado',
      ];
      const enemySuits = ['#7f1d1d', '#312e81', '#064e3b', '#581c87', '#1e293b'];
      combatLog = simulateCombat(
        {
          id: state.hero.id,
          name: state.hero.name,
          title: state.hero.title,
          level: state.hero.level,
          stats: effective.stats,
          weaponDamage: effective.weaponDamage,
          specialEffects: effective.specialEffects,
          visual: {
            poseId: state.hero.activePoseId,
            avatarConfig: state.hero.avatarConfig,
            equippedAssetKeys: extractVisualAssetKeys(inventory),
          },
        },
        {
          id: `enemy:${template.id}`,
          name: enemy.name,
          title: enemy.title,
          level: enemy.level,
          stats: {
            forca: enemy.forca,
            resistencia: enemy.resistencia,
            malandragem: enemy.malandragem,
            sorte: enemy.sorte,
          },
          weaponDamage: enemy.weaponDamage,
          visual: {
            poseId: hash % 2 === 0 ? 'punho_erguido' : 'disparo_teia',
            avatarConfig: {
              gender: hash % 5 === 0 ? 'feminino' : 'masculino',
              skinTone: enemySkins[hash % enemySkins.length]!,
              hairStyle: enemyHairs[hash % enemyHairs.length]!,
              hairColor: hash % 3 === 0 ? '#dc2626' : '#1f2937',
              faceStyle: 'serio',
              eyeStyle: 'determinado',
              eyebrowStyle: 'brava',
              mouthStyle: 'determinado',
              suitPrimaryColor: enemySuits[hash % enemySuits.length]!,
              suitSecondaryColor: '#facc15',
            },
            equippedAssetKeys: {
              suit: enemyGear[hash % enemyGear.length]!,
              belt: hash % 3 === 0 ? 'belt_campeao_bairro' : 'belt_fivela_rodeio',
              weapon: hash % 2 === 0 ? 'weapon_chinelo_arremesso' : 'weapon_vassoura_piacava_turbo',
            },
          },
        },
        { seed: activeMission.id },
      );
      won = combatLog.winnerId === state.hero.id;
    }

    const rewardsMult = 1 + state.teamBonuses.missionRewardsBonusPercent / 100;
    const xpGained = won
      ? Math.floor(template.baseXp * rewardsMult)
      : Math.floor(template.baseXp * 0.25 * rewardsMult);
    const pilasGained = won ? Math.floor(template.basePilas * rewardsMult) : 0;

    let droppedItem: HeroInventoryItem | null = null;
    if (won) {
      const effectiveDropChance = Math.min(
        0.9,
        template.dropChance + calculatePveDropBonus(effective.stats.sorte, template.minLevel),
      );
      if (ctx.random() < effectiveDropChance) {
        const allItems = await repo.listItemTemplates();
        if (allItems.length > 0) {
          const pickedIndex = Math.min(
            allItems.length - 1,
            Math.floor(ctx.random() * allItems.length),
          );
          const picked = allItems[pickedIndex];
          if (picked) {
            const regionPower = getRegionUnlockLevel(template.regionId);
            const powerLevel = Math.max(state.hero.level, regionPower);
            const bonusStats = rollScaledItemBonusStats(picked, powerLevel, ctx.random);
            const sellPricePilas = calculateSellPricePilas(
              estimateItemBasePilasValue(picked.rarity, powerLevel),
              ctx.random,
            );
            droppedItem = await repo.addInventoryItem({
              heroId: state.hero.id,
              templateId: picked.id,
              itemLevel: powerLevel,
              bonusStats,
              isEquipped: false,
              isTransmog: false,
              sellPricePilas,
              acquiredAt: now.toISOString(),
            });
          }
        }
      }
    }

    const xpResult = applyXpGain(state.hero.level, state.hero.xp, xpGained);

    const updatedHero = await repo.updateHero(state.hero.id, {
      level: xpResult.level,
      xp: xpResult.xp,
      pilas: state.hero.pilas + pilasGained,
    });

    await repo.updateActiveMission(activeMission.id, { status: 'claimed' });
    await recordPatrolActivity(repo, state.hero.id, 'missions', now);
    await recordAchievements(repo, state.hero.id, {
      missions_completed: 1,
      combat_missions_won: combatLog && won ? 1 : 0,
      items_dropped: droppedItem ? 1 : 0,
    });

    return {
      won,
      xpGained,
      pilasGained,
      levelsGained: xpResult.levelsGained,
      xpToNextLevel: xpResult.xpToNextLevel,
      droppedItem,
      combatLog,
      hero: updatedHero,
    };
  });

  // Desistir libera o herói na hora, mas não devolve Energia nem paga recompensa.
  fastify.post('/missions/cancel', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const activeMission = await repo.findRunningMission(state.hero.id);
    if (!activeMission) {
      throw new HttpError(404, 'NO_ACTIVE_MISSION', 'Nenhuma missão em andamento.');
    }
    if (now.getTime() >= new Date(activeMission.endsAt).getTime()) {
      throw new HttpError(
        409,
        'MISSION_ALREADY_FINISHED',
        'A missão já terminou: resgate a recompensa em vez de cancelar.',
      );
    }

    await repo.updateActiveMission(activeMission.id, { status: 'cancelled' });
    return { cancelledMissionId: activeMission.id, hero: state.hero };
  });
};
