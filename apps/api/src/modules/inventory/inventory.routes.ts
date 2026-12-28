import { calculateEffectiveStats } from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

const equipSchema = z.object({
  inventoryItemId: z.string().trim().min(1),
});

const transmogSchema = z.object({
  inventoryItemId: z.string().trim().min(1),
  enabled: z.boolean().default(true),
});

export const inventoryRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/inventory', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const [items, unlockedPoseIds, poseCatalog] = await Promise.all([
      repo.listHeroInventory(state.hero.id),
      repo.listHeroPoseIds(state.hero.id),
      repo.listPoses(),
    ]);

    const effectiveStats = calculateEffectiveStats({
      baseStats: state.hero.stats,
      equippedItems: items,
      skillsBoosterPercent: state.skillsBoosterPercent,
      teamSkillsBonusPercent: state.teamBonuses.skillsBaseBonusPercent,
    });

    return {
      items,
      effectiveStats,
      poses: {
        activePoseId: state.hero.activePoseId,
        unlockedPoseIds,
        catalog: poseCatalog,
      },
    };
  });

  fastify.post('/inventory/equip', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = equipSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const target = await repo.findInventoryItemById(state.hero.id, body.inventoryItemId);
    if (!target || !target.template) {
      throw new HttpError(404, 'ITEM_NOT_FOUND', 'Item não encontrado no inventário.');
    }

    // Itens não têm nível exigido: se o herói possui no inventário, pode equipar!
    const equippedItem = await repo.equipInventoryItem(state.hero.id, target.id);
    const items = await repo.listHeroInventory(state.hero.id);
    const effectiveStats = calculateEffectiveStats({
      baseStats: state.hero.stats,
      equippedItems: items,
      skillsBoosterPercent: state.skillsBoosterPercent,
      teamSkillsBonusPercent: state.teamBonuses.skillsBaseBonusPercent,
    });

    return {
      item: equippedItem,
      effectiveStats,
    };
  });

  fastify.post('/inventory/unequip', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = equipSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const target = await repo.findInventoryItemById(state.hero.id, body.inventoryItemId);
    if (!target || !target.template) {
      throw new HttpError(404, 'ITEM_NOT_FOUND', 'Item não encontrado no inventário.');
    }

    const item = await repo.unequipInventoryItem(state.hero.id, target.id);
    const items = await repo.listHeroInventory(state.hero.id);
    const effectiveStats = calculateEffectiveStats({
      baseStats: state.hero.stats,
      equippedItems: items,
      skillsBoosterPercent: state.skillsBoosterPercent,
      teamSkillsBonusPercent: state.teamBonuses.skillsBaseBonusPercent,
    });

    return {
      item,
      effectiveStats,
    };
  });

  fastify.post('/inventory/transmog', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = transmogSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const target = await repo.findInventoryItemById(state.hero.id, body.inventoryItemId);
    if (!target || !target.template) {
      throw new HttpError(404, 'ITEM_NOT_FOUND', 'Item não encontrado no inventário.');
    }

    const updatedItem = await repo.setTransmogInventoryItem(
      state.hero.id,
      target.id,
      body.enabled,
    );

    return {
      item: updatedItem,
    };
  });
};
