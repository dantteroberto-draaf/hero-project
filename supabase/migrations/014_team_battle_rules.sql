-- =============================================================================
-- Hero Project — Migration 014: Regras de combate entre times
-- No máximo 1 ataque e 1 defesa marcados por time (garantido no banco, mesmo com dois oficiais
-- clicando juntos) e reserva de resolução, para Honra e bônus não serem pagos em dobro.
-- =============================================================================

BEGIN;

ALTER TABLE public.team_battles
  ADD COLUMN IF NOT EXISTS resolution_claimed_at timestamptz;

-- Combates marcados em excesso antes desta regra: fica o que começa primeiro
DELETE FROM public.team_battles AS extra
USING public.team_battles AS kept
WHERE extra.status = 'scheduled'
  AND kept.status = 'scheduled'
  AND (extra.attacker_team_id = kept.attacker_team_id
    OR extra.defender_team_id = kept.defender_team_id)
  AND (kept.starts_at, kept.id) < (extra.starts_at, extra.id);

CREATE UNIQUE INDEX IF NOT EXISTS team_battles_one_scheduled_attack_idx
  ON public.team_battles (attacker_team_id) WHERE status = 'scheduled';

CREATE UNIQUE INDEX IF NOT EXISTS team_battles_one_scheduled_defense_idx
  ON public.team_battles (defender_team_id) WHERE status = 'scheduled';

COMMIT;
