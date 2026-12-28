-- =============================================================================
-- Hero Project — Migration 009: Trajes e Cintos
-- Peitoral ('chest') vira Traje ('suit') e Calça ('legs') vira Cinto ('belt').
-- Nenhum jogador perde item: cada peça antiga é trocada pela nova equivalente, de mesma
-- raridade e atributos base, mantendo bônus, preço de venda, equipado e transmog.
-- =============================================================================

BEGIN;

-- 1. Libera os slots novos (os antigos ainda existem até o fim da conversão)
ALTER TABLE public.item_templates DROP CONSTRAINT IF EXISTS item_templates_slot_check;

-- 2. Catálogo novo: 6 trajes + 6 cintos
INSERT INTO public.item_templates (
  id, name, flavor_text, slot, rarity, min_level, asset_key,
  base_forca, base_resistencia, base_malandragem, base_sorte, weapon_damage,
  special_effect_key
)
VALUES
  (
    'suit_uniforme_pelada',
    'Uniforme da Pelada de Domingo',
    'A camisa é 10, o fôlego é de goleiro reserva.',
    'suit', 'comum', 1, 'suit_uniforme_pelada',
    2, 3, 0, 0, 0,
    NULL
  ),
  (
    'suit_junino_remendado',
    'Traje Junino Remendado',
    'Casa três vezes por ano, sempre em junho e sempre com fiado no buquê.',
    'suit', 'comum', 1, 'suit_junino_remendado',
    1, 2, 0, 2, 0,
    NULL
  ),
  (
    'suit_gari_reluzente',
    'Macacão de Gari Reluzente',
    'Limpa a rua, a calçada e, se precisar, a cara do vilão.',
    'suit', 'raro', 1, 'suit_gari_reluzente',
    2, 5, 2, 2, 0,
    'shield_mitigation'
  ),
  (
    'suit_sindico_plantao',
    'Traje Social do Síndico de Plantão',
    'Autoridade máxima do térreo à cobertura. Multa até meteoro sem crachá.',
    'suit', 'raro', 1, 'suit_sindico_plantao',
    1, 4, 4, 2, 0,
    'armor_pierce'
  ),
  (
    'suit_frevo_turbinado',
    'Traje de Frevo Turbinado',
    'Já derrubou três capangas e uma caixa de som sem perder o passo.',
    'suit', 'epico', 1, 'suit_frevo_turbinado',
    4, 8, 2, 3, 0,
    'heal_8pct'
  ),
  (
    'suit_vaqueiro_cosmico',
    'Gibão do Vaqueiro Cósmico',
    'Feito de couro, coragem e poeira de estrela. Não lavar na máquina.',
    'suit', 'epico', 1, 'suit_vaqueiro_cosmico',
    6, 7, 2, 2, 0,
    'crit_burn'
  ),
  (
    'belt_pochete_feirante',
    'Pochete Neon do Feirante',
    'Guarda troco, chiclete e segredos de Estado. O zíper emperra nos três.',
    'belt', 'comum', 1, 'belt_pochete_feirante',
    0, 2, 2, 1, 0,
    NULL
  ),
  (
    'belt_corda_varal',
    'Cinto de Corda de Varal',
    'Segura a calça, a dignidade e uma meia que ninguém reconhece.',
    'belt', 'comum', 1, 'belt_corda_varal',
    1, 1, 1, 2, 0,
    NULL
  ),
  (
    'belt_fivela_rodeio',
    'Fivelão de Rodeio Orbital',
    'Dá para ver do espaço. Dá também para fritar um ovo.',
    'belt', 'raro', 1, 'belt_fivela_rodeio',
    3, 4, 2, 2, 0,
    'armor_pierce'
  ),
  (
    'belt_ferramentas_tio',
    'Cinto de Ferramentas do Tio',
    'Resolve qualquer problema com fita isolante e confiança injustificada.',
    'belt', 'raro', 1, 'belt_ferramentas_tio',
    3, 3, 3, 2, 0,
    'shield_mitigation'
  ),
  (
    'belt_campeao_bairro',
    'Cinturão de Campeão do Bairro',
    'Conquistado na sinuca, defendido no dominó, nunca lavado.',
    'belt', 'epico', 1, 'belt_campeao_bairro',
    6, 5, 3, 2, 0,
    'bonus_damage_25pct'
  ),
  (
    'belt_mil_fitinhas',
    'Cinto das Mil Fitinhas',
    'Cada nó é um pedido. O vilão também fez o dele: pediu arrego.',
    'belt', 'epico', 1, 'belt_mil_fitinhas',
    2, 5, 2, 7, 0,
    'heal_8pct'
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

-- 3. Converte o que já está com os jogadores e na vitrine da Dona Márcia
CREATE TEMP TABLE slot_conversion (old_id text PRIMARY KEY, new_id text NOT NULL) ON COMMIT DROP;
INSERT INTO slot_conversion (old_id, new_id)
VALUES
  ('chest_regata_canelada_justica', 'suit_uniforme_pelada'),
  ('chest_colete_flanelinha_vip', 'suit_gari_reluzente'),
  ('chest_armadura_pote_sorvete', 'suit_frevo_turbinado'),
  ('legs_bermuda_tactel_bolsos', 'belt_pochete_feirante'),
  ('legs_calca_cinto_fivela', 'belt_fivela_rodeio');

UPDATE public.hero_inventory AS inv
SET template_id = c.new_id
FROM slot_conversion AS c
WHERE inv.template_id = c.old_id;

UPDATE public.hero_shop_offers AS offer
SET template_id = c.new_id
FROM slot_conversion AS c
WHERE offer.template_id = c.old_id;

-- 4. Aposenta as peças antigas e fecha a lista de slots
DELETE FROM public.item_templates WHERE slot IN ('chest', 'legs');

ALTER TABLE public.item_templates
  ADD CONSTRAINT item_templates_slot_check
  CHECK (slot IN ('head', 'cape', 'suit', 'weapon', 'belt', 'boots'));

COMMIT;
