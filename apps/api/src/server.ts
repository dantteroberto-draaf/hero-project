import { buildApp } from './app.js';
import { env, resolveDataSource, type DataSource } from './config/env.js';
import { createMemoryRepository, seedDevRivals, withDevWallet } from './db/memory-repository.js';

const DEV_TOKEN_PATTERN = /^dev:([a-zA-Z0-9_-]{1,40})$/;

async function start(): Promise<void> {
  let dataSource: DataSource;
  try {
    dataSource = resolveDataSource(process.argv[2]);
  } catch (err) {
    console.error(`\n${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  }

  let app;
  if (dataSource === 'local') {
    const repo = createMemoryRepository();
    await seedDevRivals(repo);
    app = await buildApp({
      repository: withDevWallet(repo),
      devAuthMode: true,
      verifyToken: async (token) => {
        const match = DEV_TOKEN_PATTERN.exec(token);
        if (!match?.[1]) return null;
        const slug = match[1].toLowerCase();
        return { id: `dev-${slug}`, email: `${slug}@dev.local` };
      },
    });
    app.log.warn(
      'Modo DEV LOCAL ativo (repositório em memória + 3 rivais prontos + login dev:<id>). Para usar o Supabase: npm run dev:supabase.',
    );
  } else {
    app = await buildApp();
    app.log.info('Modo SUPABASE ativo (dados reais + login por e-mail).');
  }

  try {
    await app.listen({ port: env.PORT, host: env.HOST });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

void start();
