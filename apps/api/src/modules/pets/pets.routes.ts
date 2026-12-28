import {
  PET_CATALOG,
  PET_EFFECT_LABELS_PT,
  PET_NICKNAME_MAX,
  PET_UNLOCK_LEVEL,
  calculatePetBonusStats,
  getPetTemplate,
  type Hero,
} from '@hero/shared';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { GameRepository } from '../../db/repository.js';
import { recordAchievements } from '../achievements/achievements.service.js';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

const nicknameSchema = z.object({
  /** Vazio volta para o nome original. */
  nickname: z.string().trim().max(PET_NICKNAME_MAX, `Apelido de até ${PET_NICKNAME_MAX} letras.`),
});

async function buildPetsPayload(repo: GameRepository, hero: Hero) {
  const owned = await repo.listHeroPets(hero.id);
  const unlocked = hero.level >= PET_UNLOCK_LEVEL;
  return {
    unlocked,
    unlockLevel: PET_UNLOCK_LEVEL,
    pilas: hero.pilas,
    pets: PET_CATALOG.map((template) => {
      const pet = owned.find((p) => p.templateId === template.id) ?? null;
      return {
        template,
        effect: PET_EFFECT_LABELS_PT[template.effectKey],
        bonusStats: calculatePetBonusStats(template, Math.max(hero.level, PET_UNLOCK_LEVEL)),
        owned: pet,
      };
    }),
  };
}

export const petsRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  const loadHero = async (request: FastifyRequest) => {
    const repo = ctx.getRepository();
    const { hero } = await loadConsolidatedHero(repo, getAuthUserId(request), ctx.now());
    return { repo, hero };
  };

  const loadUnlockedHero = async (request: FastifyRequest) => {
    const loaded = await loadHero(request);
    if (loaded.hero.level < PET_UNLOCK_LEVEL) {
      throw new HttpError(
        403,
        'PETS_LOCKED',
        `Acompanhantes são desbloqueados no nível ${PET_UNLOCK_LEVEL}.`,
      );
    }
    return loaded;
  };

  const findOwnedPet = async (repo: GameRepository, heroId: string, request: FastifyRequest) => {
    const { petId } = z.object({ petId: z.string().trim().min(1) }).parse(request.params);
    const pet = (await repo.listHeroPets(heroId)).find((p) => p.id === petId);
    if (!pet) throw new HttpError(404, 'PET_NOT_FOUND', 'Este acompanhante não mora com você.');
    return pet;
  };

  fastify.get('/pets', { preHandler: ctx.requireAuth }, async (request) => {
    const { repo, hero } = await loadHero(request);
    return buildPetsPayload(repo, hero);
  });

  fastify.post('/pets/:templateId/adopt', { preHandler: ctx.requireAuth }, async (request, reply) => {
    const { templateId } = z.object({ templateId: z.string().trim().min(1) }).parse(request.params);
    const { repo, hero } = await loadUnlockedHero(request);

    const template = getPetTemplate(templateId);
    if (!template) throw new HttpError(404, 'PET_NOT_FOUND', 'Acompanhante não encontrado.');

    const owned = await repo.listHeroPets(hero.id);
    if (owned.some((pet) => pet.templateId === template.id)) {
      throw new HttpError(409, 'PET_ALREADY_ADOPTED', `${template.name} já mora com você.`);
    }
    if (hero.pilas < template.costPilas) {
      throw new HttpError(
        400,
        'INSUFFICIENT_PILAS',
        `Pilas insuficientes (necessário: ${template.costPilas}).`,
      );
    }

    const pet = await repo.addHeroPet({
      heroId: hero.id,
      templateId: template.id,
      adoptedAt: ctx.now().toISOString(),
    });
    const updatedHero = await repo.updateHero(hero.id, { pilas: hero.pilas - template.costPilas });
    // O primeiro já sai passeando com o dono
    if (!owned.some((p) => p.isEquipped)) await repo.equipHeroPet(hero.id, pet.id);
    await recordAchievements(repo, hero.id, { pets_adopted: 1 });

    return reply.code(201).send(await buildPetsPayload(repo, updatedHero));
  });

  fastify.post('/pets/:petId/equip', { preHandler: ctx.requireAuth }, async (request) => {
    const { repo, hero } = await loadUnlockedHero(request);
    const pet = await findOwnedPet(repo, hero.id, request);
    await repo.equipHeroPet(hero.id, pet.id);
    return buildPetsPayload(repo, hero);
  });

  fastify.post('/pets/unequip', { preHandler: ctx.requireAuth }, async (request) => {
    const { repo, hero } = await loadHero(request);
    await repo.equipHeroPet(hero.id, null);
    return buildPetsPayload(repo, hero);
  });

  fastify.patch('/pets/:petId', { preHandler: ctx.requireAuth }, async (request) => {
    const { nickname } = nicknameSchema.parse(request.body);
    const { repo, hero } = await loadUnlockedHero(request);
    const pet = await findOwnedPet(repo, hero.id, request);
    await repo.renameHeroPet(hero.id, pet.id, nickname || null);
    return buildPetsPayload(repo, hero);
  });
};
