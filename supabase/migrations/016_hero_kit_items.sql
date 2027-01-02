-- =============================================================================
-- Hero Project — Migration 016: Linha genérica de herói
-- 20 itens novos: 5 máscaras, 5 trajes, 5 botas e 5 capas que combinam entre si.
-- =============================================================================

BEGIN;

INSERT INTO public.item_templates (
  id, name, flavor_text, slot, rarity, min_level, asset_key,
  base_forca, base_resistencia, base_malandragem, base_sorte, weapon_damage,
  special_effect_key
)
VALUES
  (
    'head_mascara_anonimo',
    'Máscara do Herói Anônimo',
    'Esconde a identidade de todo mundo, menos da sua mãe.',
    'head', 'comum', 1, 'head_mascara_anonimo',
    0, 1, 3, 0, 0,
    NULL
  ),
  (
    'head_bandana_vigilante',
    'Bandana do Vigilante de Beco',
    'Era a faixa do cursinho de caratê. Faixa vermelha não existe lá.',
    'head', 'comum', 1, 'head_bandana_vigilante',
    1, 1, 1, 1, 0,
    NULL
  ),
  (
    'head_capuz_luta_livre',
    'Máscara de Luta Livre do Ginásio',
    'Quem perde tira a máscara. Você nunca ganhou, mas ninguém percebeu.',
    'head', 'raro', 1, 'head_capuz_luta_livre',
    4, 3, 1, 1, 0,
    'bonus_damage_25pct'
  ),
  (
    'head_capuz_justiceiro',
    'Capuz do Justiceiro Noturno',
    'Os olhos brilham no escuro. A conta de luz também.',
    'head', 'raro', 1, 'head_capuz_justiceiro',
    1, 2, 5, 1, 0,
    'armor_pierce'
  ),
  (
    'head_capacete_astronauta',
    'Capacete de Astronauta da Laje',
    'Um pequeno passo para o homem, um tombo enorme na caixa-d''água.',
    'head', 'epico', 1, 'head_capacete_astronauta',
    3, 6, 2, 4, 0,
    'shield_mitigation'
  ),
  (
    'suit_heroi_iniciante',
    'Collant do Herói Iniciante',
    'Vem com calção por cima e três meses de período de experiência.',
    'suit', 'comum', 1, 'suit_heroi_iniciante',
    2, 2, 1, 1, 0,
    NULL
  ),
  (
    'suit_vigilante_beco',
    'Traje do Vigilante de Beco',
    'Placas de tatame costuradas. Resistente a soco, não a lavanderia.',
    'suit', 'raro', 1, 'suit_vigilante_beco',
    3, 4, 3, 1, 0,
    'armor_pierce'
  ),
  (
    'suit_raio_de_vila',
    'Traje do Raio de Vila',
    'Tão rápido que chega antes do próprio atraso.',
    'suit', 'raro', 1, 'suit_raio_de_vila',
    2, 2, 5, 2, 0,
    'bonus_damage_25pct'
  ),
  (
    'suit_astronauta_laje',
    'Traje Espacial da Laje',
    'Papel-alumínio de primeira. Também assa batata.',
    'suit', 'epico', 1, 'suit_astronauta_laje',
    3, 8, 2, 4, 0,
    'shield_mitigation'
  ),
  (
    'suit_gladiador_bronze',
    'Couraça do Gladiador de Bronze',
    'O tanquinho vem esculpido. O seu continua por baixo, descansando.',
    'suit', 'epico', 1, 'suit_gladiador_bronze',
    7, 7, 1, 2, 0,
    'crit_burn'
  ),
  (
    'boots_heroi_iniciante',
    'Botas do Herói Iniciante',
    'Galocha laranja com confiança de cano alto.',
    'boots', 'comum', 1, 'boots_heroi_iniciante',
    1, 2, 1, 0, 0,
    NULL
  ),
  (
    'boots_vigilante_beco',
    'Coturno do Vigilante de Beco',
    'Duas fivelas por pé: uma segura a bota, a outra segura a pose.',
    'boots', 'raro', 1, 'boots_vigilante_beco',
    3, 3, 3, 1, 0,
    'armor_pierce'
  ),
  (
    'boots_gladiador_bronze',
    'Caneleiras do Gladiador de Bronze',
    'Aprovadas em arena, pelada e quina de mesa.',
    'boots', 'raro', 1, 'boots_gladiador_bronze',
    4, 4, 1, 1, 0,
    'shield_mitigation'
  ),
  (
    'boots_raio_de_vila',
    'Botas do Raio de Vila',
    'As asinhas não voam, mas abrem caminho na fila do pão.',
    'boots', 'raro', 1, 'boots_raio_de_vila',
    2, 1, 6, 2, 0,
    'bonus_damage_25pct'
  ),
  (
    'boots_astronauta_laje',
    'Botas Lunares da Laje',
    'Cada passo parece em câmera lenta. É o peso, não a gravidade.',
    'boots', 'epico', 1, 'boots_astronauta_laje',
    3, 6, 3, 3, 0,
    'heal_8pct'
  ),
  (
    'cape_heroi_iniciante',
    'Capa do Herói Iniciante',
    'Prende em porta de elevador com precisão de profissional.',
    'cape', 'comum', 1, 'cape_heroi_iniciante',
    1, 1, 1, 2, 0,
    NULL
  ),
  (
    'cape_vigilante_beco',
    'Capa Rasgada do Vigilante',
    'Cada furo tem uma história. A maioria envolve cerca de arame.',
    'cape', 'raro', 1, 'cape_vigilante_beco',
    2, 2, 5, 1, 0,
    'armor_pierce'
  ),
  (
    'cape_raio_de_vila',
    'Capa do Raio de Vila',
    'Dá choque em quem pisa na barra. Quase sempre é você.',
    'cape', 'raro', 1, 'cape_raio_de_vila',
    3, 1, 4, 2, 0,
    'crit_burn'
  ),
  (
    'cape_astronauta_laje',
    'Capa da Noite Estrelada',
    'Mostra o céu que a fumaça do churrasco escondeu.',
    'cape', 'epico', 1, 'cape_astronauta_laje',
    2, 4, 3, 6, 0,
    'heal_8pct'
  ),
  (
    'cape_gladiador_bronze',
    'Manto do Gladiador de Bronze',
    'Pelo de tapete legítimo, com cheiro de sala de vó.',
    'cape', 'epico', 1, 'cape_gladiador_bronze',
    5, 6, 1, 3, 0,
    'shield_mitigation'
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
