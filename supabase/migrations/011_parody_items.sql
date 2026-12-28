-- =============================================================================
-- Hero Project — Migration 011: Paródias heroicas
-- 18 itens novos nos 6 slots. Seguem as mesmas regras de loja e de drop dos demais.
-- =============================================================================

BEGIN;

INSERT INTO public.item_templates (
  id, name, flavor_text, slot, rarity, min_level, asset_key,
  base_forca, base_resistencia, base_malandragem, base_sorte, weapon_damage,
  special_effect_key
)
VALUES
  (
    'head_capacete_lata_repulsora',
    'Capacete de Lata Repulsora',
    'Era lata de azeite de 5 litros. Hoje repele laser, vizinho e telemarketing.',
    'head', 'lendario', 1, 'head_capacete_lata_repulsora',
    5, 7, 3, 4, 0,
    'shield_mitigation'
  ),
  (
    'suit_reator_220v',
    'Traje Reator 220V',
    'Feito de geladeira velha. Não ligar junto com o chuveiro.',
    'suit', 'lendario', 1, 'suit_reator_220v',
    6, 9, 3, 4, 0,
    'bonus_damage_25pct'
  ),
  (
    'boots_propulsoras_churrasqueira',
    'Botas Propulsoras de Churrasqueira',
    'Decolam em três minutos ou assim que o carvão pegar.',
    'boots', 'epico', 1, 'boots_propulsoras_churrasqueira',
    5, 4, 5, 2, 0,
    'crit_burn'
  ),
  (
    'head_capuz_morcego_beco',
    'Capuz do Morcego do Beco',
    'Eu sou a noite. Eu sou a sombra. Eu sou alérgico a manga.',
    'head', 'epico', 1, 'head_capuz_morcego_beco',
    2, 4, 7, 3, 0,
    'armor_pierce'
  ),
  (
    'cape_guarda_chuva_recortado',
    'Capa Sombria de Guarda-Chuva Recortado',
    'Plana entre os prédios e ainda serve em dia de garoa.',
    'cape', 'epico', 1, 'cape_guarda_chuva_recortado',
    2, 6, 6, 2, 0,
    'shield_mitigation'
  ),
  (
    'suit_noturno_borracha',
    'Traje Noturno de Borracha Preta',
    'Quatro câmaras de ar e um sonho. Range quando anda escondido.',
    'suit', 'epico', 1, 'suit_noturno_borracha',
    3, 7, 6, 2, 0,
    'armor_pierce'
  ),
  (
    'belt_utilidades_gambiarreiro',
    'Cinto de Utilidades do Gambiarreiro',
    'Tem um bolso para cada emergência e um benjamim para todas.',
    'belt', 'lendario', 1, 'belt_utilidades_gambiarreiro',
    4, 5, 8, 4, 0,
    'armor_pierce'
  ),
  (
    'suit_estrelado_bairro',
    'Traje Estrelado do Bairro',
    'Costurado com sobra de bandeirinha. Defende a rua de cima e a de baixo.',
    'suit', 'epico', 1, 'suit_estrelado_bairro',
    5, 7, 2, 3, 0,
    'shield_mitigation'
  ),
  (
    'weapon_calota_caminhao',
    'Calota Indestrutível de Caminhão',
    'Caiu de uma carreta na BR e nunca mais parou de quicar.',
    'weapon', 'lendario', 1, 'weapon_calota_caminhao',
    7, 8, 3, 3, 16,
    'shield_mitigation'
  ),
  (
    'cape_cortina_sala',
    'Capa Rubra de Cortina da Sala',
    'A mãe ainda não percebeu. O varão veio junto.',
    'cape', 'raro', 1, 'cape_cortina_sala',
    4, 3, 1, 3, 0,
    'heal_8pct'
  ),
  (
    'suit_solar_sunga',
    'Traje Solar com Sunga por Cima',
    'Movido a sol de meio-dia. A sunga por cima é questão de aerodinâmica.',
    'suit', 'lendario', 1, 'suit_solar_sunga',
    9, 7, 2, 4, 0,
    'crit_burn'
  ),
  (
    'boots_supersonicas_vermelhas',
    'Botas Vermelhas Supersônicas',
    'Galochas com escapamento. Quebram a barreira do som e a do condomínio.',
    'boots', 'epico', 1, 'boots_supersonicas_vermelhas',
    4, 3, 7, 2, 0,
    'bonus_damage_25pct'
  ),
  (
    'weapon_arco_desentupidor',
    'Arco de Cabo de Vassoura e Flecha Desentupidor',
    'Nunca erra o alvo. Às vezes não solta mais dele.',
    'weapon', 'epico', 1, 'weapon_arco_desentupidor',
    4, 2, 8, 4, 15,
    'armor_pierce'
  ),
  (
    'belt_aljava_pvc',
    'Cinto Aljava de Tubo PVC',
    'Seis desentupidores à mão e nenhum banheiro por perto.',
    'belt', 'raro', 1, 'belt_aljava_pvc',
    2, 2, 5, 2, 0,
    'armor_pierce'
  ),
  (
    'weapon_marreta_trovejante',
    'Marreta de Obra Trovejante',
    'Só o pedreiro digno consegue erguê-la antes das sete da manhã.',
    'weapon', 'lendario', 1, 'weapon_marreta_trovejante',
    11, 4, 2, 4, 20,
    'bonus_damage_25pct'
  ),
  (
    'head_capacete_alado_motoboy',
    'Capacete Alado de Motoboy Supersônico',
    'As asas são de pombo voluntário. A entrega chega antes do pedido.',
    'head', 'raro', 1, 'head_capacete_alado_motoboy',
    1, 2, 6, 1, 0,
    'bonus_damage_25pct'
  ),
  (
    'suit_teia_barbante',
    'Traje Teia de Barbante',
    'Crochê da tia Neide. Gruda em parede, sofá e gato.',
    'suit', 'raro', 1, 'suit_teia_barbante',
    2, 3, 5, 1, 0,
    'heal_8pct'
  ),
  (
    'suit_esmeralda_led',
    'Traje Esmeralda de LED',
    'Doze metros de fita de LED e uma força de vontade que vem com controle remoto.',
    'suit', 'epico', 1, 'suit_esmeralda_led',
    4, 5, 3, 6, 0,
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

COMMIT;
