-- =============================================================================
-- Hero Project — Migration 010: Postura Clássica 3/4
-- Nova pose inicial gratuita. As feições novas (olhos, bocas, narizes, orelhas e barbas)
-- ficam no jsonb `heroes.avatar_config` e não precisam de coluna.
-- =============================================================================

BEGIN;

INSERT INTO public.poses (id, name, rive_state_name, unlock_source)
VALUES
  ('postura_lateral', 'Postura Clássica 3/4', 'pose_classic_three_quarter', 'starter')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  rive_state_name = EXCLUDED.rive_state_name,
  unlock_source = EXCLUDED.unlock_source;

-- Quem já joga também ganha a pose
INSERT INTO public.hero_poses (hero_id, pose_id)
SELECT h.id, 'postura_lateral' FROM public.heroes AS h
ON CONFLICT DO NOTHING;

COMMIT;
