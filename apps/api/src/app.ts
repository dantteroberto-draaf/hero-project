import cors from '@fastify/cors';
import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { env } from './config/env.js';
import type { GameRepository } from './db/repository.js';
import { createSupabaseRepository } from './db/supabase-repository.js';
import { getSupabaseAdmin } from './db/supabase.js';
import { HttpError } from './modules/http-error.js';
import { registerModules } from './modules/index.js';
import { createRequireAuth, type TokenVerifier } from './plugins/auth.js';

export interface BuildAppOptions {
  repository?: GameRepository;
  verifyToken?: TokenVerifier;
  now?: () => Date;
  random?: () => number;
  devAuthMode?: boolean;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
  });

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  await app.register(cors, {
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    credentials: true,
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      void reply.code(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Dados inválidos na requisição.',
        issues: error.issues,
      });
      return;
    }

    if (error instanceof HttpError) {
      void reply.code(error.statusCode).send({
        error: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      });
      return;
    }

    app.log.error(error);
    void reply.code(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno no servidor.',
    });
  });

  let cachedSupabaseRepo: GameRepository | null = null;
  const getRepository = (): GameRepository => {
    if (options.repository) return options.repository;
    if (!cachedSupabaseRepo) {
      cachedSupabaseRepo = createSupabaseRepository(getSupabaseAdmin());
    }
    return cachedSupabaseRepo;
  };

  await app.register(registerModules, {
    getRepository,
    requireAuth: createRequireAuth(options.verifyToken),
    now: options.now ?? (() => new Date()),
    random: options.random ?? Math.random,
    devAuthMode: Boolean(options.devAuthMode),
  });

  return app;
}
