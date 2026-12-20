import { buildApp } from './app.js';
import { env, isSupabaseConfigured } from './config/env.js';
import { createMemoryRepository, seedDevRivals } from './db/memory-repository.js';

const DEV_TOKEN_PATTERN = /^dev:([a-zA-Z0-9_-]{1,40})$/;

async function start(): Promise<void> {
  const useLocalDevMode = env.NODE_ENV === 'development' && !isSupabaseConfigured();

  let app;
  if (useLocalDevMode) {
    const repo = createMemoryRepository();
    await seedDevRivals(repo);
    app = await buildApp({
      repository: repo,
      devAuthMode: true,
      verifyToken: async (token) => {
        const match = DEV_TOKEN_PATTERN.exec(token);
        if (!match?.[1]) return null;
        const slug = match[1].toLowerCase();
        return { id: `dev-${slug}`, email: `${slug}@dev.local` };
      },
    });
    app.log.warn(
      'Modo DEV LOCAL ativo (repositório em memória + 3 rivais prontos + login dev:<id>). Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em apps/api/.env para usar Supabase real.',
    );
  } else {
    app = await buildApp();
  }

  try {
    await app.listen({ port: env.PORT, host: env.HOST });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

void start();
