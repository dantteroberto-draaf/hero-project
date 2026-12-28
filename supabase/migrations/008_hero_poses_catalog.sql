-- =============================================================================
-- Hero Project — Migration 008: Atualização do catálogo de poses
-- Substitui 'samba_heroico' e 'pose_anime' pelas 4 novas poses de super-herói.
-- =============================================================================

BEGIN;

INSERT INTO public.poses (id, name, rive_state_name, unlock_source)
VALUES
  ('postura_poder', 'Postura de Poder', 'pose_power_stance', 'shop'),
  ('punho_erguido', 'Punho Erguido', 'pose_raised_fist', 'shop'),
  ('disparo_teia', 'Lançador Urbano', 'pose_web_shooter', 'shop'),
  ('levitacao_heroica', 'Levitação Heroica', 'pose_heroic_levitation', 'shop')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  rive_state_name = EXCLUDED.rive_state_name,
  unlock_source = EXCLUDED.unlock_source;

-- Migra heróis que usavam as poses removidas para a pose inicial clássica
UPDATE public.heroes
SET active_pose_id = 'maos_na_cintura'
WHERE active_pose_id IN ('samba_heroico', 'pose_anime');

DELETE FROM public.hero_poses
WHERE pose_id IN ('samba_heroico', 'pose_anime');

DELETE FROM public.poses
WHERE id IN ('samba_heroico', 'pose_anime');

COMMIT;
