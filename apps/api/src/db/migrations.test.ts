import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EQUIPMENT_SLOTS, type EnemyConfig } from '@hero/shared';
import { describe, expect, it } from 'vitest';

const currentDir = dirname(fileURLToPath(import.meta.url));
const migrationsDir = resolve(currentDir, '../../../../supabase/migrations');

const EXPECTED_TABLES = [
  'poses',
  'teams',
  'heroes',
  'hero_poses',
  'item_templates',
  'hero_inventory',
  'mission_templates',
  'active_missions',
  'active_trainings',
  'hero_boosters',
  'duels',
] as const;

describe('supabase MVP migrations', () => {
  const schemaSql = readFileSync(resolve(migrationsDir, '001_initial_schema.sql'), 'utf-8');
  const seedSql = readFileSync(resolve(migrationsDir, '002_seed_mvp.sql'), 'utf-8');

  it('creates all 11 MVP tables with RLS enabled and direct writes revoked', () => {
    for (const table of EXPECTED_TABLES) {
      expect(schemaSql).toContain(`CREATE TABLE public.${table} (`);
      expect(schemaSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
      expect(schemaSql).toContain(
        `REVOKE INSERT, UPDATE, DELETE ON public.${table} FROM anon, authenticated;`,
      );
    }

    expect(schemaSql).toContain('CREATE OR REPLACE FUNCTION public.current_hero_id()');
    expect(schemaSql).toContain('ADD CONSTRAINT teams_leader_id_fkey');
  });

  it('seeds 2 starter poses in 002_seed_mvp.sql', () => {
    expect(seedSql).toContain("'maos_na_cintura'");
    expect(seedSql).toContain("'bracos_cruzados'");
    expect(seedSql).toContain("INSERT INTO public.poses");
    const poseMatches = seedSql.match(/'(?:maos_na_cintura|bracos_cruzados)'/g) ?? [];
    expect(poseMatches).toHaveLength(2);
  });

  it('seeds 7 missions in suburbio_tranquilo with valid EnemyConfig JSON for combat missions', () => {
    const missionMatches = (seedSql.match(/'suburbio_[a-z_]+'/g) ?? []).filter(
      (id) => id !== "'suburbio_tranquilo'",
    );
    expect(missionMatches).toHaveLength(7);

    const enemyJsonMatches = [...seedSql.matchAll(/'(\{"name":[^']+\})'::jsonb/g)];
    expect(enemyJsonMatches).toHaveLength(3);

    const requiredEnemyKeys: Array<keyof EnemyConfig> = [
      'name',
      'title',
      'level',
      'forca',
      'resistencia',
      'malandragem',
      'sorte',
      'weaponDamage',
      'assetKey',
    ];

    for (const match of enemyJsonMatches) {
      const jsonText = match[1];
      expect(jsonText).toBeDefined();
      const parsed = JSON.parse(jsonText as string) as EnemyConfig;
      for (const key of requiredEnemyKeys) {
        expect(parsed[key]).toBeDefined();
      }
      expect(typeof parsed.level).toBe('number');
      expect(typeof parsed.weaponDamage).toBe('number');
    }
  });

  it('seeds 15 items covering all 6 equipment slots', () => {
    const slotCounts = new Map<string, number>();

    for (const slot of EQUIPMENT_SLOTS) {
      const regex = new RegExp(`'${slot}_[a-z0-9_]+',\\s*\\n\\s*'`, 'g');
      const count = (seedSql.match(regex) ?? []).length;
      slotCounts.set(slot, count);
      expect(count, `expected at least 2 items for slot ${slot}`).toBeGreaterThanOrEqual(2);
    }

    const totalItems = [...slotCounts.values()].reduce((sum, n) => sum + n, 0);
    expect(totalItems).toBe(15);
  });

  it('adds training_energy, shop_free_refresh_used_at, and hero_shop_offers RLS in migration 003', () => {
    const shopSql = readFileSync(
      resolve(migrationsDir, '003_training_energy_and_shop.sql'),
      'utf-8',
    );
    expect(shopSql).toContain('ADD COLUMN IF NOT EXISTS training_energy');
    expect(shopSql).toContain('ADD COLUMN IF NOT EXISTS shop_free_refresh_used_at');
    expect(shopSql).toContain('CREATE TABLE IF NOT EXISTS public.hero_shop_offers');
    expect(shopSql).toContain('ALTER TABLE public.hero_shop_offers ENABLE ROW LEVEL SECURITY;');
    expect(shopSql).toContain(
      'REVOKE INSERT, UPDATE, DELETE ON public.hero_shop_offers FROM anon, authenticated;',
    );
  });

  it('adds sell_price_pilas column in migration 004', () => {
    const sellSql = readFileSync(
      resolve(migrationsDir, '004_item_sell_price.sql'),
      'utf-8',
    );
    expect(sellSql).toContain('ADD COLUMN IF NOT EXISTS sell_price_pilas');
    expect(sellSql).toContain('CHECK (sell_price_pilas >= 1)');
  });

  it('seeds regions 10/20/30/40/50 and removes item min_level gates in migration 005', () => {
    const regionsSql = readFileSync(
      resolve(migrationsDir, '005_regions_and_no_item_levels.sql'),
      'utf-8',
    );
    expect(regionsSql).toContain('UPDATE public.item_templates SET min_level = 1;');
    for (const region of [
      'centro_caotico',
      'litoral_turistico',
      'sertao_escaldante',
      'mata_fechada',
      'capital_cosmica',
    ]) {
      expect(regionsSql).toContain(`'${region}'`);
    }
  });
});
