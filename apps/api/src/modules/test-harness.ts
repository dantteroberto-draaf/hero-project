import { buildApp } from '../app.js';
import { createMemoryRepository } from '../db/memory-repository.js';

/** API em memória com relógio controlado, para os testes de integração. */
export async function createHarness({ random = () => 0.01 }: { random?: () => number } = {}) {
  let currentTime = new Date('2026-12-19T15:00:00Z'); // 12:00 BRT
  const repo = createMemoryRepository();
  const app = await buildApp({
    repository: repo,
    verifyToken: async (token) => ({ id: `user-${token}`, email: `${token}@test.local` }),
    now: () => currentTime,
    random,
  });

  const call = async (
    who: string,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    url: string,
    payload?: Record<string, unknown>,
  ) => {
    const res = await app.inject({
      method,
      url,
      headers: { authorization: `Bearer ${who}` },
      ...(payload ? { payload } : {}),
    });
    return { status: res.statusCode, body: res.json() };
  };

  const createHero = async (who: string, name = `Herói ${who}`): Promise<string> => {
    const { status, body } = await call(who, 'POST', '/me/hero', { name });
    if (status !== 201) throw new Error(`Falha ao criar ${name}: ${JSON.stringify(body)}`);
    return body.hero.id as string;
  };

  return {
    app,
    repo,
    call,
    createHero,
    now: () => currentTime,
    advanceSeconds: (seconds: number) => {
      currentTime = new Date(currentTime.getTime() + seconds * 1000);
    },
  };
}
