-- =============================================================================
-- Hero Project — Migration 001: Schema inicial do MVP + Políticas RLS
-- Banco: PostgreSQL (Supabase)
-- Regras: Servidor (Node.js API com service_role) é autoritativo para escritas.
-- =============================================================================

BEGIN;

-- Extensão necessária para gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Trigger helper para manter updated_at sempre sincronizado no servidor
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. Catálogo de poses
-- -----------------------------------------------------------------------------
CREATE TABLE public.poses (
  id text PRIMARY KEY,
  name text NOT NULL,
  rive_state_name text NOT NULL,
  unlock_source text NOT NULL DEFAULT 'starter',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. Times / Guildas (reservada para Fase 2; FK leader_id adicionada após heroes)
-- -----------------------------------------------------------------------------
CREATE TABLE public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  motto text NOT NULL DEFAULT '',
  emblem_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  leader_id uuid,
  treasury_pilas bigint NOT NULL DEFAULT 0 CHECK (treasury_pilas >= 0),
  upgrade_xp_level int NOT NULL DEFAULT 0 CHECK (upgrade_xp_level >= 0),
  upgrade_capacity_level int NOT NULL DEFAULT 0 CHECK (upgrade_capacity_level >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. Heróis (estado principal do jogador)
-- -----------------------------------------------------------------------------
CREATE TABLE public.heroes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL UNIQUE,
  title text NOT NULL DEFAULT 'Herói de Primeira Viagem',
  level int NOT NULL DEFAULT 1 CHECK (level >= 1),
  xp bigint NOT NULL DEFAULT 0 CHECK (xp >= 0),
  pilas bigint NOT NULL DEFAULT 200 CHECK (pilas >= 0),
  churros int NOT NULL DEFAULT 10 CHECK (churros >= 0),
  honor int NOT NULL DEFAULT 1000 CHECK (honor >= 0),
  energy int NOT NULL DEFAULT 100 CHECK (energy >= 0 AND energy <= 100),
  energy_updated_at timestamptz NOT NULL DEFAULT now(),
  daily_energy_refills int NOT NULL DEFAULT 0 CHECK (daily_energy_refills >= 0 AND daily_energy_refills <= 2),
  courage int NOT NULL DEFAULT 100 CHECK (courage >= 0 AND courage <= 100),
  courage_updated_at timestamptz NOT NULL DEFAULT now(),
  daily_courage_refills int NOT NULL DEFAULT 0 CHECK (daily_courage_refills >= 0 AND daily_courage_refills <= 2),
  daily_refills_reset_at date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
  daily_training_used int NOT NULL DEFAULT 0 CHECK (daily_training_used >= 0),
  daily_training_reset_at date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
  stat_forca int NOT NULL DEFAULT 10 CHECK (stat_forca >= 1),
  stat_resistencia int NOT NULL DEFAULT 10 CHECK (stat_resistencia >= 1),
  stat_malandragem int NOT NULL DEFAULT 10 CHECK (stat_malandragem >= 1),
  stat_sorte int NOT NULL DEFAULT 10 CHECK (stat_sorte >= 1),
  active_pose_id text NOT NULL DEFAULT 'maos_na_cintura' REFERENCES public.poses(id),
  avatar_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  team_id uuid REFERENCES public.teams(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_heroes_set_updated_at
  BEFORE UPDATE ON public.heroes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.teams
  ADD CONSTRAINT teams_leader_id_fkey
  FOREIGN KEY (leader_id)
  REFERENCES public.heroes(id)
  ON DELETE SET NULL;

CREATE UNIQUE INDEX idx_heroes_name_lower ON public.heroes (lower(name));
CREATE INDEX idx_heroes_honor_desc ON public.heroes (honor DESC, level DESC);
CREATE INDEX idx_heroes_level_desc ON public.heroes (level DESC, xp DESC);
CREATE INDEX idx_heroes_team_id ON public.heroes (team_id);

-- -----------------------------------------------------------------------------
-- 4. Poses desbloqueadas por herói
-- -----------------------------------------------------------------------------
CREATE TABLE public.hero_poses (
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  pose_id text NOT NULL REFERENCES public.poses(id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (hero_id, pose_id)
);

-- -----------------------------------------------------------------------------
-- 5. Catálogo estático de itens
-- -----------------------------------------------------------------------------
CREATE TABLE public.item_templates (
  id text PRIMARY KEY,
  name text NOT NULL,
  flavor_text text NOT NULL DEFAULT '',
  slot text NOT NULL CHECK (slot IN ('head', 'cape', 'chest', 'weapon', 'legs', 'boots')),
  rarity text NOT NULL CHECK (rarity IN ('comum', 'raro', 'epico', 'lendario')),
  min_level int NOT NULL DEFAULT 1 CHECK (min_level >= 1),
  asset_key text NOT NULL,
  base_forca int NOT NULL DEFAULT 0 CHECK (base_forca >= 0),
  base_resistencia int NOT NULL DEFAULT 0 CHECK (base_resistencia >= 0),
  base_malandragem int NOT NULL DEFAULT 0 CHECK (base_malandragem >= 0),
  base_sorte int NOT NULL DEFAULT 0 CHECK (base_sorte >= 0),
  weapon_damage int NOT NULL DEFAULT 0 CHECK (weapon_damage >= 0),
  special_effect_key text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_item_templates_slot_level ON public.item_templates (slot, min_level);

-- -----------------------------------------------------------------------------
-- 6. Inventário do herói (status via is_equipped; visual via is_transmog)
-- -----------------------------------------------------------------------------
CREATE TABLE public.hero_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  template_id text NOT NULL REFERENCES public.item_templates(id) ON DELETE RESTRICT,
  item_level int NOT NULL DEFAULT 1 CHECK (item_level >= 1),
  bonus_stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_equipped boolean NOT NULL DEFAULT false,
  is_transmog boolean NOT NULL DEFAULT false,
  acquired_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_hero_inventory_hero_id ON public.hero_inventory (hero_id);
CREATE INDEX idx_hero_inventory_hero_equipped ON public.hero_inventory (hero_id) WHERE is_equipped = true;
CREATE INDEX idx_hero_inventory_hero_transmog ON public.hero_inventory (hero_id) WHERE is_transmog = true;

-- -----------------------------------------------------------------------------
-- 7. Catálogo de missões por região
-- -----------------------------------------------------------------------------
CREATE TABLE public.mission_templates (
  id text PRIMARY KEY,
  region_id text NOT NULL,
  region_name text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  type text NOT NULL CHECK (type IN ('timed', 'combat')),
  energy_cost int NOT NULL CHECK (energy_cost > 0),
  duration_seconds int NOT NULL CHECK (duration_seconds >= 0),
  min_level int NOT NULL DEFAULT 1 CHECK (min_level >= 1),
  base_xp int NOT NULL CHECK (base_xp >= 0),
  base_pilas int NOT NULL CHECK (base_pilas >= 0),
  drop_chance numeric(4,3) NOT NULL DEFAULT 0.150 CHECK (drop_chance >= 0 AND drop_chance <= 1),
  enemy_config jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((type = 'timed' AND enemy_config IS NULL) OR (type = 'combat' AND enemy_config IS NOT NULL))
);

CREATE INDEX idx_mission_templates_region_level ON public.mission_templates (region_id, min_level);

-- -----------------------------------------------------------------------------
-- 8. Missões em andamento
-- -----------------------------------------------------------------------------
CREATE TABLE public.active_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  template_id text NOT NULL REFERENCES public.mission_templates(id) ON DELETE RESTRICT,
  started_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'claimed', 'cancelled')),
  reward_preview jsonb NOT NULL DEFAULT '{}'::jsonb,
  CHECK (ends_at >= started_at)
);

CREATE UNIQUE INDEX idx_active_missions_one_running_per_hero
  ON public.active_missions (hero_id)
  WHERE status = 'running';
CREATE INDEX idx_active_missions_hero_status ON public.active_missions (hero_id, status);

-- -----------------------------------------------------------------------------
-- 9. Treinos em andamento
-- -----------------------------------------------------------------------------
CREATE TABLE public.active_trainings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  stat_target text NOT NULL CHECK (stat_target IN ('forca', 'resistencia', 'malandragem', 'sorte')),
  started_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'claimed', 'cancelled')),
  CHECK (ends_at >= started_at)
);

CREATE UNIQUE INDEX idx_active_trainings_one_running_per_hero
  ON public.active_trainings (hero_id)
  WHERE status = 'running';
CREATE INDEX idx_active_trainings_hero_status ON public.active_trainings (hero_id, status);

-- -----------------------------------------------------------------------------
-- 10. Energéticos (Boosters temporários — máx. 1 ativo por categoria)
-- -----------------------------------------------------------------------------
CREATE TABLE public.hero_boosters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  booster_type text NOT NULL CHECK (booster_type IN ('skills', 'courage', 'energy')),
  tier int NOT NULL CHECK (tier IN (1, 2, 3)),
  bonus_percent int NOT NULL CHECK (bonus_percent IN (10, 15, 20)),
  expires_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hero_id, booster_type),
  CHECK (
    (tier = 1 AND bonus_percent = 10)
    OR (tier = 2 AND bonus_percent = 15)
    OR (tier = 3 AND bonus_percent = 20)
  )
);

CREATE TRIGGER trg_hero_boosters_set_updated_at
  BEFORE UPDATE ON public.hero_boosters
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_hero_boosters_hero_expires ON public.hero_boosters (hero_id, expires_at);

-- -----------------------------------------------------------------------------
-- 11. Histórico de duelos PvP assíncronos
-- -----------------------------------------------------------------------------
CREATE TABLE public.duels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attacker_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  defender_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  winner_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  honor_delta int NOT NULL,
  pilas_reward int NOT NULL DEFAULT 0 CHECK (pilas_reward >= 0),
  is_revenge boolean NOT NULL DEFAULT false,
  revenge_expires_at timestamptz,
  combat_log jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (attacker_id <> defender_id),
  CHECK (winner_id = attacker_id OR winner_id = defender_id)
);

CREATE INDEX idx_duels_attacker_created ON public.duels (attacker_id, created_at DESC);
CREATE INDEX idx_duels_defender_created ON public.duels (defender_id, created_at DESC);

-- =============================================================================
-- Row Level Security (RLS) e proteção contra escrita direta pelo cliente
-- =============================================================================

-- Helper para resolver o hero_id do usuário autenticado via JWT
CREATE OR REPLACE FUNCTION public.current_hero_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.heroes WHERE user_id = auth.uid() LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.current_hero_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_hero_id() TO authenticated;

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.poses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.heroes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_poses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mission_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.active_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.active_trainings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_boosters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.duels ENABLE ROW LEVEL SECURITY;

-- Bloquear INSERT/UPDATE/DELETE para anon e authenticated (API usa service_role)
REVOKE INSERT, UPDATE, DELETE ON public.poses FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.teams FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.heroes FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.hero_poses FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.item_templates FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.hero_inventory FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.mission_templates FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.active_missions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.active_trainings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.hero_boosters FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.duels FROM anon, authenticated;

-- Políticas de leitura pública para catálogos estáticos
CREATE POLICY poses_select_public
  ON public.poses
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY item_templates_select_public
  ON public.item_templates
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY mission_templates_select_public
  ON public.mission_templates
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Times (leitura para jogadores autenticados)
CREATE POLICY teams_select_authenticated
  ON public.teams
  FOR SELECT
  TO authenticated
  USING (true);

-- Herói: cada usuário lê apenas o próprio registro diretamente via cliente
-- (Rankings públicos e busca de oponentes passam pela API Node.js)
CREATE POLICY heroes_select_own
  ON public.heroes
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Tabelas filhas do herói: apenas leitura do próprio herói
CREATE POLICY hero_poses_select_own
  ON public.hero_poses
  FOR SELECT
  TO authenticated
  USING (hero_id = public.current_hero_id());

CREATE POLICY hero_inventory_select_own
  ON public.hero_inventory
  FOR SELECT
  TO authenticated
  USING (hero_id = public.current_hero_id());

CREATE POLICY active_missions_select_own
  ON public.active_missions
  FOR SELECT
  TO authenticated
  USING (hero_id = public.current_hero_id());

CREATE POLICY active_trainings_select_own
  ON public.active_trainings
  FOR SELECT
  TO authenticated
  USING (hero_id = public.current_hero_id());

CREATE POLICY hero_boosters_select_own
  ON public.hero_boosters
  FOR SELECT
  TO authenticated
  USING (hero_id = public.current_hero_id());

-- Duelos: jogador lê apenas duelos em que participou (atacante ou defensor)
CREATE POLICY duels_select_participant
  ON public.duels
  FOR SELECT
  TO authenticated
  USING (
    attacker_id = public.current_hero_id()
    OR defender_id = public.current_hero_id()
  );

COMMIT;
