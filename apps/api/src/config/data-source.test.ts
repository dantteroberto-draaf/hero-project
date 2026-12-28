import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryRepository, seedDevRivals, withDevWallet } from '../db/memory-repository.js';

async function loadWith(vars: Record<string, string>) {
  vi.resetModules();
  const base = { NODE_ENV: 'development', SUPABASE_URL: '', SUPABASE_SERVICE_ROLE_KEY: '' };
  for (const [key, value] of Object.entries({ ...base, ...vars })) vi.stubEnv(key, value);
  return import('./env.js');
}

const KEYS = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'chave' };

describe('escolha entre banco local e Supabase', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('dev:local ignora as chaves preenchidas', async () => {
    expect((await loadWith(KEYS)).resolveDataSource('local')).toBe('local');
  });

  it('dev automático segue as chaves', async () => {
    expect((await loadWith({})).resolveDataSource(undefined)).toBe('local');
    expect((await loadWith(KEYS)).resolveDataSource(undefined)).toBe('supabase');
  });

  it('dev:supabase avisa o que falta, inclusive com o texto de exemplo no lugar da chave', async () => {
    const env = await loadWith({ ...KEYS, SUPABASE_SERVICE_ROLE_KEY: '<chave service_role/secret>' });
    expect(() => env.resolveDataSource('supabase')).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });

  it('nunca usa memória em produção', async () => {
    const env = await loadWith({ NODE_ENV: 'production' });
    expect(() => env.resolveDataSource('local')).toThrow();
    expect(env.resolveDataSource(undefined)).toBe('supabase');
  });

  it('herói novo local nasce com 9999 e os rivais ficam com a carteira normal', async () => {
    const memory = createMemoryRepository();
    await seedDevRivals(memory);
    const repo = withDevWallet(memory);
    const nowIso = new Date().toISOString();
    const hero = await repo.createHero({
      userId: 'dev-eu',
      name: 'Eu',
      title: 'x',
      activePoseId: 'maos_na_cintura',
      avatarConfig: {
        skinTone: '#fff',
        hairStyle: 'careca',
        hairColor: '#000',
        faceStyle: 'serio',
        suitPrimaryColor: '#000',
        suitSecondaryColor: '#fff',
      },
      dailyResetDate: nowIso.slice(0, 10),
      nowIso,
    });
    expect(await repo.findHeroByUserId('dev-eu')).toMatchObject({ id: hero.id, pilas: 9999, churros: 9999 });
    expect(await repo.findHeroByUserId('dev-rival-taxa')).toMatchObject({ pilas: 200, churros: 10 });
  });
});
