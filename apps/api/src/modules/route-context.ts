import type { FastifyReply, FastifyRequest } from 'fastify';
import type { GameRepository } from '../db/repository.js';

export interface ApiContext {
  getRepository: () => GameRepository;
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  now: () => Date;
  random: () => number;
  devAuthMode?: boolean;
}

export function getAuthUserId(request: FastifyRequest): string {
  const userId = request.authUser?.id;
  if (!userId) {
    throw new Error('authUser missing on authenticated route');
  }
  return userId;
}
