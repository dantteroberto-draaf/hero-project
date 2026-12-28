import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';

export const inboxRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/inbox', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowMs = now.getTime();

    const state = await loadConsolidatedHero(repo, userId, now);
    const [messages, pendingTeamInvites] = await Promise.all([
      repo.listHeroMessages(state.hero.id, 60),
      repo.listTeamInvitesForHero(state.hero.id),
    ]);

    const enrichedMessages = messages.map((msg) => {
      if (msg.kind !== 'duel_defense') {
        return { ...msg, canRevenge: false };
      }

      const revengeExpiresAt =
        typeof msg.metadata.revengeExpiresAt === 'string'
          ? msg.metadata.revengeExpiresAt
          : null;
      const revengeUsed = Boolean(msg.metadata.revengeUsed);
      const defenderWon = Boolean(msg.metadata.defenderWon);
      const canRevenge = Boolean(
        !revengeUsed &&
          !defenderWon &&
          revengeExpiresAt &&
          new Date(revengeExpiresAt).getTime() > nowMs,
      );

      return { ...msg, canRevenge };
    });

    const unreadCount = enrichedMessages.filter((m) => !m.isRead).length;

    return {
      messages: enrichedMessages,
      unreadCount,
      pendingTeamInvites,
    };
  });

  fastify.post('/inbox/:messageId/read', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const params = z.object({ messageId: z.string().trim().min(1) }).parse(request.params);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const updated = await repo.markHeroMessageRead(state.hero.id, params.messageId);
    if (!updated) {
      throw new HttpError(404, 'MESSAGE_NOT_FOUND', 'Mensagem não encontrada.');
    }

    return { message: updated };
  });

  fastify.post('/inbox/read-all', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    await repo.markAllHeroMessagesRead(state.hero.id);
    return { ok: true };
  });

  fastify.delete('/inbox/:messageId', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const params = z.object({ messageId: z.string().trim().min(1) }).parse(request.params);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    await repo.deleteHeroMessage(state.hero.id, params.messageId);
    return { deleted: true };
  });
};
