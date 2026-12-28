import 'dotenv/config';
import { z } from 'zod';

/** Vazio ou ainda com o texto de exemplo (`<cole a chave aqui>`) conta como não preenchido. */
const emptyToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && /^(<.*>)?$/.test(value.trim()) ? undefined : value;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  HOST: z.string().min(1).default('0.0.0.0'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  SUPABASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  SUPABASE_ANON_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SUPABASE_SERVICE_ROLE_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);

export type DataSource = 'local' | 'supabase';

/**
 * Banco usado pela API: `npm run dev:local` e `npm run dev:supabase` escolhem na mão;
 * `npm run dev` usa o Supabase quando as chaves existem e o modo local quando não.
 */
export function resolveDataSource(requested: string | undefined): DataSource {
  if (requested === 'local') {
    if (env.NODE_ENV === 'production') {
      throw new Error('O modo local (dados em memória) não pode ser usado em produção.');
    }
    return 'local';
  }
  if (requested === 'supabase') {
    const missing = (['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'] as const).filter((k) => !env[k]);
    if (missing.length > 0) {
      throw new Error(`Modo Supabase: falta preencher ${missing.join(' e ')} em apps/api/.env.`);
    }
    return 'supabase';
  }
  if (requested !== undefined) {
    throw new Error(`Modo "${requested}" desconhecido. Use "local" ou "supabase".`);
  }
  return env.NODE_ENV === 'development' && !isSupabaseConfigured() ? 'local' : 'supabase';
}

export function isSupabaseConfigured(): boolean {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}
