-- =============================================================================
-- Hero Project — Migration 002: Seed inicial idempotente do MVP
-- Conteúdo:
--   - 2 poses iniciais
--   - 1 região brasileira (Subúrbio Tranquilo) com 7 missões cômicas (4 tempo + 3 combate)
--   - 15 itens cômicos distribuídos pelos 6 slots de equipamento
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Poses iniciais (2)
-- -----------------------------------------------------------------------------
INSERT INTO public.poses (id, name, rive_state_name, unlock_source)
VALUES
  ('maos_na_cintura', 'Mãos na Cintura Clássica', 'pose_hands_on_hips', 'starter'),
  ('bracos_cruzados', 'Braços Cruzados', 'pose_arms_crossed', 'starter')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  rive_state_name = EXCLUDED.rive_state_name,
  unlock_source = EXCLUDED.unlock_source;

-- -----------------------------------------------------------------------------
-- 2. Missões da região inicial: Subúrbio Tranquilo (7 missões)
-- -----------------------------------------------------------------------------
INSERT INTO public.mission_templates (
  id,
  region_id,
  region_name,
  title,
  description,
  type,
  energy_cost,
  duration_seconds,
  min_level,
  base_xp,
  base_pilas,
  drop_chance,
  enemy_config
)
VALUES
  -- Missões de tempo (4)
  (
    'suburbio_fila_loterica',
    'suburbio_tranquilo',
    'Subúrbio Tranquilo',
    'Sobrevivente da Fila da Lotérica',
    'Segure a senha 042 antes do fechamento sem perder a paciência com quem tenta furar a fila.',
    'timed',
    10,
    120,
    1,
    45,
    55,
    0.150,
    NULL
  ),
  (
    'suburbio_pipa_rede',
    'suburbio_tranquilo',
    'Subúrbio Tranquilo',
    'Resgate da Pipa na Rede',
    'Escale a laje vizinha para recuperar a raia do sobrinho sem derrubar a antena da novela.',
    'timed',
    12,
    180,
    1,
    65,
    75,
    0.180,
    NULL
  ),
  (
    'suburbio_churrasco_domingo',
    'suburbio_tranquilo',
    'Subúrbio Tranquilo',
    'Guardião do Churrasco de Domingo',
    'Vigie a picanha na grelha contra tios palpiteiros e cães caramelos estrategistas.',
    'timed',
    15,
    240,
    2,
    95,
    110,
    0.200,
    NULL
  ),
  (
    'suburbio_busao_lotado',
    'suburbio_tranquilo',
    'Subúrbio Tranquilo',
    'Corrida do Busão das 18h',
    'Conquiste o último assento perto da janela usando pura física de cotovelos educados.',
    'timed',
    18,
    300,
    3,
    130,
    145,
    0.220,
    NULL
  ),
  -- Missões de combate contra vilões folclóricos (3)
  (
    'suburbio_saci_apagao',
    'suburbio_tranquilo',
    'Subúrbio Tranquilo',
    'Saci do Apagão',
    'Um redemoinho travesso desligou o disjuntor bem na hora dos pênaltis. Encare o Saci!',
    'combat',
    15,
    60,
    1,
    85,
    95,
    0.250,
    '{"name":"Saci do Apagão","title":"Terror do Disjuntor","level":1,"forca":9,"resistencia":8,"malandragem":13,"sorte":11,"weaponDamage":4,"assetKey":"enemy_saci_apagao"}'::jsonb
  ),
  (
    'suburbio_boto_baile',
    'suburbio_tranquilo',
    'Subúrbio Tranquilo',
    'Boto Sedutor de Baile',
    'De terno branco impecável, ele está roubando os salgadinhos e os corações do salão comunitário.',
    'combat',
    18,
    90,
    2,
    125,
    140,
    0.280,
    '{"name":"Boto Sedutor de Baile","title":"Galã da Madrugada","level":2,"forca":12,"resistencia":11,"malandragem":14,"sorte":15,"weaponDamage":6,"assetKey":"enemy_boto_baile"}'::jsonb
  ),
  (
    'suburbio_curupira_asfalto',
    'suburbio_tranquilo',
    'Subúrbio Tranquilo',
    'Curupira Guardião do Asfalto',
    'Furioso com o quebra-mola fora da norma, o Curupira partiu para cima com passos enganadores.',
    'combat',
    22,
    120,
    3,
    175,
    195,
    0.320,
    '{"name":"Curupira Guardião do Asfalto","title":"Rei dos Pés Trocados","level":3,"forca":16,"resistencia":15,"malandragem":16,"sorte":13,"weaponDamage":8,"assetKey":"enemy_curupira_asfalto"}'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  region_id = EXCLUDED.region_id,
  region_name = EXCLUDED.region_name,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  type = EXCLUDED.type,
  energy_cost = EXCLUDED.energy_cost,
  duration_seconds = EXCLUDED.duration_seconds,
  min_level = EXCLUDED.min_level,
  base_xp = EXCLUDED.base_xp,
  base_pilas = EXCLUDED.base_pilas,
  drop_chance = EXCLUDED.drop_chance,
  enemy_config = EXCLUDED.enemy_config;

-- -----------------------------------------------------------------------------
-- 3. Itens cômicos iniciais (15 itens nos 6 slots)
--    head: 3 | cape: 2 | chest: 3 | weapon: 3 | legs: 2 | boots: 2
-- -----------------------------------------------------------------------------
INSERT INTO public.item_templates (
  id,
  name,
  flavor_text,
  slot,
  rarity,
  min_level,
  asset_key,
  base_forca,
  base_resistencia,
  base_malandragem,
  base_sorte,
  weapon_damage,
  special_effect_key
)
VALUES
  -- HEAD (3)
  (
    'head_mascara_panela',
    'Máscara de Panela de Pressão',
    'Não deixa a identidade escapar, nem o cheiro de feijão.',
    'head',
    'comum',
    1,
    'head_mascara_panela',
    0, 3, 1, 0, 0,
    NULL
  ),
  (
    'head_oculos_juliet_papelao',
    'Juliet de Papelão Espelhado',
    'Brilha mais que farol alto na rodovia e aumenta a autoestima instantaneamente.',
    'head',
    'raro',
    2,
    'head_oculos_juliet_papelao',
    1, 2, 4, 2, 0,
    'crit_burn'
  ),
  (
    'head_capacete_moto_heroi',
    'Capacete do Entregador Relâmpago',
    'Adesivado com 14 chamas para ganhar mais velocidade aerodinâmica.',
    'head',
    'epico',
    4,
    'head_capacete_moto_heroi',
    3, 5, 4, 3, 0,
    'shield_mitigation'
  ),
  -- CAPE (2)
  (
    'cape_toalha_mesa_xadrez',
    'Capa de Toalha da Vó',
    'Manchada de molho de tomate, mas carrega a bênção da família inteira.',
    'cape',
    'comum',
    1,
    'cape_toalha_mesa_xadrez',
    0, 2, 1, 2, 0,
    NULL
  ),
  (
    'cape_lona_circo_azul',
    'Capa de Lona Dramática',
    'Faz um barulhão heróico mesmo quando não tem vento nenhum.',
    'cape',
    'raro',
    3,
    'cape_lona_circo_azul',
    2, 4, 2, 4, 0,
    'heal_8pct'
  ),
  -- CHEST (3)
  (
    'chest_regata_canelada_justica',
    'Regata Canelada da Justiça',
    'Clássico absoluto do domingo brasileiro, agora com costura reforçada.',
    'chest',
    'comum',
    1,
    'chest_regata_canelada_justica',
    2, 3, 0, 0, 0,
    NULL
  ),
  (
    'chest_colete_flanelinha_vip',
    'Colete Refletivo de Elite',
    'Cega os inimigos sob qualquer poste de iluminação pública.',
    'chest',
    'raro',
    2,
    'chest_colete_flanelinha_vip',
    2, 5, 2, 2, 0,
    'shield_mitigation'
  ),
  (
    'chest_armadura_pote_sorvete',
    'Peitoral de Potes de Sorvete',
    'Você abre esperando chocolate e só encontra feijão e proteção máxima.',
    'chest',
    'epico',
    4,
    'chest_armadura_pote_sorvete',
    4, 8, 2, 3, 0,
    'heal_8pct'
  ),
  -- WEAPON (3)
  (
    'weapon_chinelo_arremesso',
    'Chinelo de Tira Reforçada',
    'Precisão teleguiada em curvas impossíveis dentro de casa.',
    'weapon',
    'comum',
    1,
    'weapon_chinelo_arremesso',
    3, 0, 2, 0, 5,
    NULL
  ),
  (
    'weapon_vassoura_piacava_turbo',
    'Vassoura de Piaçava Turbo',
    'Varre poeira, boletos atrasados e capangas desavisados.',
    'weapon',
    'raro',
    2,
    'weapon_vassoura_piacava_turbo',
    5, 1, 3, 1, 9,
    'armor_pierce'
  ),
  (
    'weapon_rodo_justica_cosmica',
    'Rodo da Justiça Cósmica',
    'Seca o chão da injustiça com apenas uma puxada lendária.',
    'weapon',
    'epico',
    4,
    'weapon_rodo_justica_cosmica',
    7, 2, 4, 3, 14,
    'bonus_damage_25pct'
  ),
  -- LEGS (2)
  (
    'legs_bermuda_tactel_bolsos',
    'Bermuda Tactel com 9 Bolsos',
    'Cabe celular, chaves, cartões, um pastel e ainda sobra espaço para estratégia.',
    'legs',
    'comum',
    1,
    'legs_bermuda_tactel_bolsos',
    0, 2, 2, 1, 0,
    NULL
  ),
  (
    'legs_calca_cinto_fivela',
    'Cinto de Fivela Dourada',
    'Aumenta a firmeza da postura e o respeito em qualquer reunião de condomínio.',
    'legs',
    'raro',
    3,
    'legs_calca_cinto_fivela',
    3, 4, 2, 2, 0,
    'armor_pierce'
  ),
  -- BOOTS (2)
  (
    'boots_sandalia_meia_tatica',
    'Sandália com Meia Tática',
    'Polêmica estética absoluta, porém conforto e esquiva comprovados.',
    'boots',
    'comum',
    1,
    'boots_sandalia_meia_tatica',
    0, 1, 3, 1, 0,
    NULL
  ),
  (
    'boots_tenis_luzinha_turbinado',
    'Tênis de Luzinha Turbinado',
    'Cada piscada no calcanhar recarrega a confiança para desviar no último segundo.',
    'boots',
    'raro',
    3,
    'boots_tenis_luzinha_turbinado',
    2, 3, 5, 2, 0,
    'crit_burn'
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  flavor_text = EXCLUDED.flavor_text,
  slot = EXCLUDED.slot,
  rarity = EXCLUDED.rarity,
  min_level = EXCLUDED.min_level,
  asset_key = EXCLUDED.asset_key,
  base_forca = EXCLUDED.base_forca,
  base_resistencia = EXCLUDED.base_resistencia,
  base_malandragem = EXCLUDED.base_malandragem,
  base_sorte = EXCLUDED.base_sorte,
  weapon_damage = EXCLUDED.weapon_damage,
  special_effect_key = EXCLUDED.special_effect_key;

COMMIT;
