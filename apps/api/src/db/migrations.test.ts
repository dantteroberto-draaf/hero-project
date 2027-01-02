import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EQUIPMENT_SLOTS,
  HERO_POSE_CATALOG,
  PET_CATALOG,
  SPECIAL_EFFECT_LABELS_PT,
  type EnemyConfig,
} from '@hero/shared';
import { describe, expect, it } from 'vitest';
import { DEFAULT_ITEMS } from './memory-repository.js';
import { HERO_KIT_ITEMS } from './hero-kit-items.js';
import { PARODY_ITEMS } from './parody-items.js';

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

/** Slots do seed original; a migration 009 troca chest/legs por suit/belt. */
const LEGACY_SLOTS = ['head', 'cape', 'chest', 'weapon', 'legs', 'boots'] as const;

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

    for (const slot of LEGACY_SLOTS) {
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

  it('adds full teams system schema and RLS policies in migration 006', () => {
    const teamsSql = readFileSync(
      resolve(migrationsDir, '006_teams_system.sql'),
      'utf-8',
    );
    expect(teamsSql).toContain('ADD COLUMN IF NOT EXISTS honor');
    expect(teamsSql).toContain('ADD COLUMN IF NOT EXISTS treasury_churros');
    expect(teamsSql).toContain('ADD COLUMN IF NOT EXISTS upgrade_regen_level');
    expect(teamsSql).toContain('ADD COLUMN IF NOT EXISTS upgrade_skills_level');
    expect(teamsSql).toContain('ADD COLUMN IF NOT EXISTS is_open');

    for (const table of [
      'team_members',
      'team_invites',
      'team_messages',
      'team_battles',
      'team_battle_participants',
    ]) {
      expect(teamsSql).toContain(`CREATE TABLE IF NOT EXISTS public.${table} (`);
      expect(teamsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
      expect(teamsSql).toContain(
        `REVOKE INSERT, UPDATE, DELETE ON public.${table} FROM anon, authenticated;`,
      );
    }
  });

  it('adds Phase 2 bio, patrol streak, poses, daily patrol, and hero messages in migration 007', () => {
    const phase2Sql = readFileSync(
      resolve(migrationsDir, '007_phase2_social_retention.sql'),
      'utf-8',
    );
    expect(phase2Sql).toContain('ADD COLUMN IF NOT EXISTS bio');
    expect(phase2Sql).toContain('ADD COLUMN IF NOT EXISTS patrol_streak');
    expect(phase2Sql).toContain('ADD COLUMN IF NOT EXISTS patrol_best_streak');
    expect(phase2Sql).toContain('ADD COLUMN IF NOT EXISTS patrol_last_completed_date');

    for (const poseId of ['pouso_heroi', 'samba_heroico', 'pose_anime']) {
      expect(phase2Sql).toContain(`'${poseId}'`);
    }

    for (const table of ['hero_daily_patrol', 'hero_messages']) {
      expect(phase2Sql).toContain(`CREATE TABLE IF NOT EXISTS public.${table} (`);
      expect(phase2Sql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
      expect(phase2Sql).toContain(
        `REVOKE INSERT, UPDATE, DELETE ON public.${table} FROM anon, authenticated;`,
      );
    }
  });

  it('replaces samba_heroico and pose_anime with the 4 new superhero poses in migration 008', () => {
    const posesSql = readFileSync(
      resolve(migrationsDir, '008_hero_poses_catalog.sql'),
      'utf-8',
    );
    for (const poseId of [
      'postura_poder',
      'punho_erguido',
      'disparo_teia',
      'levitacao_heroica',
    ]) {
      expect(posesSql).toContain(`'${poseId}'`);
    }
    expect(posesSql).toContain("WHERE active_pose_id IN ('samba_heroico', 'pose_anime')");
    expect(posesSql).toContain("DELETE FROM public.hero_poses");
    expect(posesSql).toContain("DELETE FROM public.poses");
  });

  it('replaces chest/legs with suit/belt in migration 009, matching the in-memory catalog', () => {
    const suitsSql = readFileSync(resolve(migrationsDir, '009_suits_and_belts.sql'), 'utf-8');
    const slotList = EQUIPMENT_SLOTS.map((slot) => `'${slot}'`).join(', ');
    expect(suitsSql).toContain(`CHECK (slot IN (${slotList}))`);

    const catalog = DEFAULT_ITEMS.filter(
      (t) => (t.slot === 'suit' || t.slot === 'belt') &&
        !PARODY_ITEMS.includes(t) &&
        !HERO_KIT_ITEMS.includes(t),
    );
    expect(catalog).toHaveLength(12);
    for (const t of catalog) {
      expect(suitsSql).toContain(`'${t.id}'`);
      expect(suitsSql).toContain(`'${t.name}'`);
      expect(suitsSql).toContain(`'${t.flavorText}'`);
      expect(suitsSql).toContain(
        `${t.baseForca}, ${t.baseResistencia}, ${t.baseMalandragem}, ${t.baseSorte}, 0,`,
      );
    }
    // Toda peça aposentada do seed tem uma substituta
    for (const [, oldId] of seedSql.matchAll(/'((?:chest|legs)_[a-z_]+)',\s*\n/g)) {
      expect(suitsSql).toMatch(new RegExp(`'${oldId}', '(?:suit|belt)_`));
    }
  });

  it('adds the free 3/4 pose for everyone in migration 010', () => {
    const sql = readFileSync(resolve(migrationsDir, '010_classic_pose.sql'), 'utf-8');
    const pose = HERO_POSE_CATALOG.find((p) => p.id === 'postura_lateral');
    expect(pose).toMatchObject({ unlockSource: 'starter', costPilas: 0, costChurros: 0 });
    expect(sql).toContain(`('${pose?.id}', '${pose?.name}', '${pose?.riveStateName}', 'starter')`);
    expect(sql).toContain('INSERT INTO public.hero_poses');
    expect(sql).toContain('ON CONFLICT (id) DO UPDATE');
  });

  it('seeds the parody items in migration 011, matching the in-memory catalog', () => {
    const sql = readFileSync(resolve(migrationsDir, '011_parody_items.sql'), 'utf-8');
    expect(sql).toContain('ON CONFLICT (id) DO UPDATE');
    expect(PARODY_ITEMS.length).toBeGreaterThanOrEqual(15);
    expect(new Set(PARODY_ITEMS.map((t) => t.slot))).toEqual(new Set(EQUIPMENT_SLOTS));
    expect(new Set(PARODY_ITEMS.map((t) => t.rarity))).toEqual(
      new Set(['raro', 'epico', 'lendario']),
    );
    for (const t of PARODY_ITEMS) {
      expect(sql).toContain(
        [
          `    '${t.id}',`,
          `    '${t.name}',`,
          `    '${t.flavorText}',`,
          `    '${t.slot}', '${t.rarity}', 1, '${t.assetKey}',`,
          `    ${t.baseForca}, ${t.baseResistencia}, ${t.baseMalandragem}, ${t.baseSorte}, ${t.weaponDamage},`,
          `    '${t.specialEffectKey}'`,
        ].join('\n'),
      );
      expect(SPECIAL_EFFECT_LABELS_PT[t.specialEffectKey ?? '']).toBeDefined();
    }
    // O catálogo inteiro (loja e drops) recebe as novidades sem repetir id
    expect(new Set(DEFAULT_ITEMS.map((t) => t.id)).size).toBe(DEFAULT_ITEMS.length);
    expect(DEFAULT_ITEMS).toEqual(expect.arrayContaining(PARODY_ITEMS));
  });

  it('seeds the generic hero line in migration 016, matching the in-memory catalog', () => {
    const sql = readFileSync(resolve(migrationsDir, '016_hero_kit_items.sql'), 'utf-8');
    const text = (value: string) => `'${value.replaceAll("'", "''")}'`;
    for (const slot of ['head', 'suit', 'boots', 'cape']) {
      expect(HERO_KIT_ITEMS.filter((t) => t.slot === slot)).toHaveLength(5);
    }
    for (const t of HERO_KIT_ITEMS) {
      expect(sql).toContain(
        [
          `    ${text(t.id)},`,
          `    ${text(t.name)},`,
          `    ${text(t.flavorText)},`,
          `    '${t.slot}', '${t.rarity}', 1, '${t.assetKey}',`,
          `    ${t.baseForca}, ${t.baseResistencia}, ${t.baseMalandragem}, ${t.baseSorte}, 0,`,
          `    ${t.specialEffectKey ? text(t.specialEffectKey) : 'NULL'}`,
        ].join('\n'),
      );
      if (t.specialEffectKey) expect(SPECIAL_EFFECT_LABELS_PT[t.specialEffectKey]).toBeDefined();
    }
    expect(DEFAULT_ITEMS).toEqual(expect.arrayContaining(HERO_KIT_ITEMS));
  });

  it('protects achievements and their counter function in migration 012', () => {
    const sql = readFileSync(resolve(migrationsDir, '012_achievements.sql'), 'utf-8');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.hero_achievements (');
    expect(sql).toContain('ALTER TABLE public.hero_achievements ENABLE ROW LEVEL SECURITY;');
    expect(sql).toContain(
      'REVOKE INSERT, UPDATE, DELETE ON public.hero_achievements FROM anon, authenticated;',
    );
    expect(sql).toMatch(
      /REVOKE ALL ON FUNCTION public\.add_hero_achievement_progress[^;]+FROM PUBLIC, anon, authenticated;/,
    );
  });

  it('seeds the pet catalog in migration 013, matching @hero/shared', () => {
    const sql = readFileSync(resolve(migrationsDir, '013_pets.sql'), 'utf-8');
    for (const table of ['pet_templates', 'hero_pets']) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS public.${table} (`);
      expect(sql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
      expect(sql).toContain(
        `REVOKE INSERT, UPDATE, DELETE ON public.${table} FROM anon, authenticated;`,
      );
    }
    for (const pet of PET_CATALOG) {
      const { forca, resistencia, malandragem, sorte } = pet.baseStats;
      expect(sql).toContain(`'${pet.id}', '${pet.name}',\n    '${pet.description}',`);
      expect(sql).toContain(
        `'${pet.assetKey}', ${forca}, ${resistencia}, ${malandragem}, ${sorte}, '${pet.effectKey}', ${pet.costPilas}`,
      );
    }
  });

  it('limits scheduled team battles to one attack and one defense in migration 014', () => {
    const sql = readFileSync(resolve(migrationsDir, '014_team_battle_rules.sql'), 'utf-8');
    expect(sql).toMatch(/UNIQUE INDEX[^;]+\(attacker_team_id\) WHERE status = 'scheduled'/);
    expect(sql).toMatch(/UNIQUE INDEX[^;]+\(defender_team_id\) WHERE status = 'scheduled'/);
    expect(sql).toContain('ADD COLUMN IF NOT EXISTS resolution_claimed_at');
  });
});
