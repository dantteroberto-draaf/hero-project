-- =============================================================================
-- Hero Project — Migration 007: Fase 2 (Bio/Aparência, Poses, Patrulha do Dia e Correio)
-- =============================================================================

BEGIN;

ALTER TABLE public.heroes
  ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '';

ALTER TABLE public.heroes
  ADD COLUMN IF NOT EXISTS patrol_streak INTEGER NOT NULL DEFAULT 0 CHECK (patrol_streak >= 0);

ALTER TABLE public.heroes
  ADD COLUMN IF NOT EXISTS patrol_best_streak INTEGER NOT NULL DEFAULT 0 CHECK (patrol_best_streak >= 0);

ALTER TABLE public.heroes
  ADD COLUMN IF NOT EXISTS patrol_last_completed_date DATE;

-- 3 novas poses desbloqueáveis na loja de poses
INSERT INTO public.poses (id, name, rive_state_name, unlock_source)
VALUES
  ('pouso_heroi', 'Pouso de Herói', 'pose_hero_landing', 'shop'),
  ('samba_heroico', 'Ginga Heroica', 'pose_heroic_samba', 'shop'),
  ('pose_anime', 'Pose Dramática de Anime', 'pose_anime_dramatic', 'shop')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  rive_state_name = EXCLUDED.rive_state_name,
  unlock_source = EXCLUDED.unlock_source;

-- Patrulha do Dia (Checklist Diário)
CREATE TABLE IF NOT EXISTS public.hero_daily_patrol (
  hero_id UUID NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  patrol_date DATE NOT NULL,
  missions_completed INTEGER NOT NULL DEFAULT 0 CHECK (missions_completed >= 0),
  trainings_completed INTEGER NOT NULL DEFAULT 0 CHECK (trainings_completed >= 0),
  duels_completed INTEGER NOT NULL DEFAULT 0 CHECK (duels_completed >= 0),
  missions_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  training_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  duels_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  bonus_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (hero_id, patrol_date)
);

ALTER TABLE public.hero_daily_patrol ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "hero_daily_patrol_select_own" ON public.hero_daily_patrol;
CREATE POLICY "hero_daily_patrol_select_own"
  ON public.hero_daily_patrol
  FOR SELECT
  TO authenticated
  USING (hero_id = public.current_hero_id());

REVOKE INSERT, UPDATE, DELETE ON public.hero_daily_patrol FROM anon, authenticated;

-- Correio do Herói (Inbox)
CREATE TABLE IF NOT EXISTS public.hero_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hero_id UUID NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('duel_defense', 'team_invite', 'team_battle', 'system')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hero_messages_hero_created_idx
  ON public.hero_messages (hero_id, created_at DESC);

ALTER TABLE public.hero_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "hero_messages_select_own" ON public.hero_messages;
CREATE POLICY "hero_messages_select_own"
  ON public.hero_messages
  FOR SELECT
  TO authenticated
  USING (hero_id = public.current_hero_id());

REVOKE INSERT, UPDATE, DELETE ON public.hero_messages FROM anon, authenticated;

COMMIT;
