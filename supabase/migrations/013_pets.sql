-- =============================================================================
-- Hero Project — Migration 013: Acompanhantes (nível 60)
-- Adoção direta em Pilas: sem sorteio pago nem caixa surpresa (Lei nº 15.211/2025).
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.pet_templates (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  asset_key text NOT NULL,
  base_forca int NOT NULL DEFAULT 0,
  base_resistencia int NOT NULL DEFAULT 0,
  base_malandragem int NOT NULL DEFAULT 0,
  base_sorte int NOT NULL DEFAULT 0,
  effect_key text NOT NULL,
  cost_pilas int NOT NULL CHECK (cost_pilas >= 0)
);

INSERT INTO public.pet_templates (
  id, name, description, asset_key,
  base_forca, base_resistencia, base_malandragem, base_sorte, effect_key, cost_pilas
)
VALUES
  (
    'pet_vira_lata_caramelo', 'Vira-Lata Caramelo',
    'Patrimônio nacional. Não foi você que adotou, foi ele que deixou.',
    'pet_vira_lata_caramelo', 6, 5, 16, 13, 'mordida_tornozelo', 6000
  ),
  (
    'pet_gato_preto', 'Gato Preto do Azar Alheio',
    'Dá azar, sim. Só que nunca para o dono.',
    'pet_gato_preto', 4, 5, 14, 18, 'cruzou_na_frente', 9000
  ),
  (
    'pet_cachorro_mofadinho', 'Cachorro Mofadinho',
    'Tomou banho uma vez, em 2019. O remelinho é parte do charme.',
    'pet_cachorro_mofadinho', 5, 17, 5, 14, 'olhar_pidao', 9000
  ),
  (
    'pet_capivara_zen', 'Capivara Zen',
    'Já foi ameaçada por onça, prefeito e drone. Continuou mastigando.',
    'pet_capivara_zen', 13, 19, 4, 6, 'calma_absoluta', 14000
  ),
  (
    'pet_papagaio_sincerao', 'Papagaio Sincerão',
    'Fala a verdade, somente a verdade e o que ouviu da vizinha.',
    'pet_papagaio_sincerao', 16, 5, 15, 6, 'grito_no_ouvido', 14000
  ),
  (
    'pet_pombo_bombado', 'Pombo de Praça Bombado',
    'Treina peito todo dia e cobra pedágio de quem tem pipoca.',
    'pet_pombo_bombado', 19, 14, 5, 6, 'rasante_na_laje', 20000
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  asset_key = EXCLUDED.asset_key,
  base_forca = EXCLUDED.base_forca,
  base_resistencia = EXCLUDED.base_resistencia,
  base_malandragem = EXCLUDED.base_malandragem,
  base_sorte = EXCLUDED.base_sorte,
  effect_key = EXCLUDED.effect_key,
  cost_pilas = EXCLUDED.cost_pilas;

CREATE TABLE IF NOT EXISTS public.hero_pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hero_id uuid NOT NULL REFERENCES public.heroes(id) ON DELETE CASCADE,
  template_id text NOT NULL REFERENCES public.pet_templates(id) ON DELETE RESTRICT,
  nickname text CHECK (char_length(nickname) BETWEEN 1 AND 20),
  is_equipped boolean NOT NULL DEFAULT false,
  adopted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hero_id, template_id)
);

-- No máximo um acompanhante equipado por herói
CREATE UNIQUE INDEX IF NOT EXISTS hero_pets_one_equipped_idx
  ON public.hero_pets (hero_id) WHERE is_equipped;

CREATE INDEX IF NOT EXISTS hero_pets_template_idx ON public.hero_pets (template_id);

ALTER TABLE public.pet_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_pets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pet_templates_select_all" ON public.pet_templates;
CREATE POLICY "pet_templates_select_all"
  ON public.pet_templates FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "hero_pets_select_own" ON public.hero_pets;
CREATE POLICY "hero_pets_select_own"
  ON public.hero_pets FOR SELECT TO authenticated USING (hero_id = public.current_hero_id());

REVOKE INSERT, UPDATE, DELETE ON public.pet_templates FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.hero_pets FROM anon, authenticated;

COMMIT;
