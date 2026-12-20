-- =============================================================================
-- Hero Project — Migration 004: Valor de venda dos itens (Lojinha da Dona Márcia)
-- =============================================================================

BEGIN;

ALTER TABLE public.hero_inventory
  ADD COLUMN IF NOT EXISTS sell_price_pilas int NOT NULL DEFAULT 30
    CHECK (sell_price_pilas >= 1);

COMMIT;
