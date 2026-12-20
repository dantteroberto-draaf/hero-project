-- =============================================================================
-- Hero Project — Migration 003: Energia de Treino e Lojinha da Dona Márcia
-- =============================================================================

BEGIN;

-- Energia de treino (10/dia, reset às 00h BRT) + controle de refresh grátis da lojinha
ALTER TABLE public.heroes
  ADD COLUMN IF NOT EXISTS training_energy int NOT NULL DEFAULT 10
    CHECK (training_energy >= 0 AND training_energy <= 10);

ALTER TABLE public.heroes
  ADD COLUMN IF NOT EXISTS shop_free_refresh_used_at date;

-- Ofertas aleatórias da Lojinha da Dona Márcia (grade 3x3 por herói)
CREATE TABLE IF NOT EXISTS public.hero_shop_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  slot_index int NOT NULL CHECK (slot_index >= 0 AND slot_index < 9),
  template_id text NOT NULL REFERENCES public.item_templates(id) ON DELETE RESTRICT,
  item_level int NOT NULL DEFAULT 1 CHECK (item_level >= 1),
  bonus_stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  price_pilas int NOT NULL DEFAULT 0 CHECK (price_pilas >= 0),
  price_churros int NOT NULL DEFAULT 0 CHECK (price_churros >= 0),
  is_purchased boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hero_id, slot_index),
  CHECK (price_pilas > 0 OR price_churros > 0)
);

CREATE INDEX IF NOT EXISTS idx_hero_shop_offers_hero_id
  ON public.hero_shop_offers (hero_id);

-- RLS e bloqueio de escrita direta pelo cliente
ALTER TABLE public.hero_shop_offers ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.hero_shop_offers FROM anon, authenticated;

DROP POLICY IF EXISTS hero_shop_offers_select_own ON public.hero_shop_offers;
CREATE POLICY hero_shop_offers_select_own
  ON public.hero_shop_offers
  FOR SELECT
  TO authenticated
  USING (hero_id = public.current_hero_id());

COMMIT;
