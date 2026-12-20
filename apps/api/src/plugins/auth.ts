import type { FastifyReply, FastifyRequest } from 'fastify';
import { isSupabaseConfigured } from '../config/env.js';
import { verifySupabaseJwt } from '../db/supabase.js';

export interface AuthUser {
  id: string;
  email?: string | null;
}

export type TokenVerifier = (accessToken: string) => Promise<AuthUser | null>;

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
}

export function createRequireAuth(customVerifier?: TokenVerifier) {
  return async function requireAuth(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    if (!customVerifier && !isSupabaseConfigured()) {
      await reply.code(503).send({
        error: 'SERVICE_UNAVAILABLE',
        message: 'Autenticação Supabase ainda não foi configurada na API.',
      });
      return;
    }

    const header = request.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      await reply.code(401).send({
        error: 'UNAUTHORIZED',
        message: 'Token Bearer ausente ou inválido.',
      });
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      await reply.code(401).send({
        error: 'UNAUTHORIZED',
        message: 'Token Bearer vazio.',
      });
      return;
    }

    const user = customVerifier
      ? await customVerifier(token)
      : await verifySupabaseJwt(token).then((u) =>
          u ? { id: u.id, email: u.email ?? null } : null,
        );

    if (!user) {
      await reply.code(401).send({
        error: 'UNAUTHORIZED',
        message: 'Sessão inválida ou expirada.',
      });
      return;
    }

    request.authUser = user;
  };
}

export const requireAuth = createRequireAuth();
