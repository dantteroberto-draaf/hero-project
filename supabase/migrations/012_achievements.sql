-- =============================================================================
-- Hero Project — Migration 012: Conquistas Heroicas
-- Contador por conquista e último tier resgatado. O catálogo (metas e prêmios) fica em
-- @hero/shared; nível, Honra, atributos e poses são lidos direto do herói (retroativo).
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.hero_achievements (
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  achievement_id text NOT NULL,
  progress bigint NOT NULL DEFAULT 0 CHECK (progress >= 0),
  claimed_tier int NOT NULL DEFAULT 0 CHECK (claimed_tier BETWEEN 0 AND 10),
  claimed_at timestamptz,
  PRIMARY KEY (hero_id, achievement_id)
);

ALTER TABLE public.hero_achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "hero_achievements_select_own" ON public.hero_achievements;
CREATE POLICY "hero_achievements_select_own"
  ON public.hero_achievements
  FOR SELECT
  TO authenticated
  USING (hero_id = public.current_hero_id());

REVOKE INSERT, UPDATE, DELETE ON public.hero_achievements FROM anon, authenticated;

-- Soma atômica: duas ações ao mesmo tempo não perdem contagem. Só a API pode chamar.
CREATE OR REPLACE FUNCTION public.add_hero_achievement_progress(
  p_hero_id uuid,
  p_achievement_id text,
  p_amount bigint
) RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
  INSERT INTO public.hero_achievements AS a (hero_id, achievement_id, progress)
  VALUES (p_hero_id, p_achievement_id, GREATEST(p_amount, 0))
  ON CONFLICT (hero_id, achievement_id)
  DO UPDATE SET progress = a.progress + GREATEST(p_amount, 0);
$$;

REVOKE ALL ON FUNCTION public.add_hero_achievement_progress(uuid, text, bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_hero_achievement_progress(uuid, text, bigint) TO service_role;

COMMIT;
