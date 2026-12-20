-- =============================================================================
-- Hero Project — Migration 005: Regiões por nível (10/20/30/40/50) e itens sem nível
-- =============================================================================

BEGIN;

-- Itens não têm requisito de nível: se o herói possui, pode equipar!
UPDATE public.item_templates SET min_level = 1;

-- Todas as missões de Subúrbio Tranquilo são liberadas desde o nível 1
UPDATE public.mission_templates
  SET min_level = 1
  WHERE region_id = 'suburbio_tranquilo';

-- Novas regiões brasileiras (desbloqueiam nos níveis 10, 20, 30, 40 e 50)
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
  -- CENTRO CAÓTICO (Nível 10)
  (
    'centro_fila_banco',
    'centro_caotico',
    'Centro Caótico',
    'Guerreiro da Agência Bancária',
    'Sobrevoe 40 minutos de música de espera para pagar um único boleto.',
    'timed', 16, 180, 10, 220, 240, 0.280, NULL
  ),
  (
    'centro_camelodromo',
    'centro_caotico',
    'Centro Caótico',
    'Resgate no Camelódromo',
    'Encontre o carregador original no meio de 300 barracas idênticas.',
    'timed', 18, 240, 10, 260, 290, 0.300, NULL
  ),
  (
    'centro_cuca_lab',
    'centro_caotico',
    'Centro Caótico',
    'Cuca do Laboratório Clandestino',
    'A vilã está fabricando taxas de serviço mutantes no último andar!',
    'combat', 22, 120, 10, 360, 390, 0.360,
    '{"name":"Cuca do Laboratório","title":"Doutora do Juro Composto","level":10,"forca":28,"resistencia":26,"malandragem":25,"sorte":24,"weaponDamage":12,"assetKey":"enemy_cuca_lab"}'::jsonb
  ),
  -- LITORAL TURÍSTICO (Nível 20)
  (
    'litoral_guarda_sol',
    'litoral_turistico',
    'Litoral Turístico',
    'Guarda-Sol Voador',
    'Detenha um guarda-sol desgovernado antes que derrube o cooler de cerveja.',
    'timed', 18, 210, 20, 480, 520, 0.320, NULL
  ),
  (
    'litoral_conta_quiosque',
    'litoral_turistico',
    'Litoral Turístico',
    'Mistério da Conta do Quiosque',
    'Audite 14 porções de isca de peixe que misteriosamente viraram R$ 900.',
    'timed', 20, 270, 20, 560, 610, 0.340, NULL
  ),
  (
    'litoral_iara_boleto',
    'litoral_turistico',
    'Litoral Turístico',
    'Iara das Águas Rasas',
    'Com canto hipnótico, ela convence turistas a comprar milho por R$ 40.',
    'combat', 24, 150, 20, 740, 780, 0.400,
    '{"name":"Iara das Águas Rasas","title":"Sereia da Alta Temporada","level":20,"forca":48,"resistencia":45,"malandragem":50,"sorte":46,"weaponDamage":22,"assetKey":"enemy_iara_boleto"}'::jsonb
  ),
  -- SERTÃO ESCALDANTE (Nível 30)
  (
    'sertao_ventilador_heroi',
    'sertao_escaldante',
    'Sertão Escaldante',
    'Corrida do Ventilador Turbo',
    'Garanta a última tomada livre da sala antes que o calor derreta a capa.',
    'timed', 20, 240, 30, 880, 920, 0.360, NULL
  ),
  (
    'sertao_caminhao_pipa',
    'sertao_escaldante',
    'Sertão Escaldante',
    'Escolta do Caminhão-Pipa',
    'Proteja a água gelada através de 12 quilômetros de poeira satírica.',
    'timed', 22, 300, 30, 1020, 1080, 0.380, NULL
  ),
  (
    'sertao_mula_turbo',
    'sertao_escaldante',
    'Sertão Escaldante',
    'Mula Sem Cabeça Turbo',
    'Com escapamento aberto e chamas neon, ela está rachando o asfalto.',
    'combat', 26, 180, 30, 1280, 1360, 0.440,
    '{"name":"Mula Sem Cabeça Turbo","title":"Rei do Grau Flamejante","level":30,"forca":74,"resistencia":70,"malandragem":72,"sorte":65,"weaponDamage":34,"assetKey":"enemy_mula_turbo"}'::jsonb
  ),
  -- MATA FECHADA (Nível 40)
  (
    'mata_wifi_zero',
    'mata_fechada',
    'Mata Fechada',
    'Caçada ao Sinal 4G',
    'Suba na árvore mais alta para enviar o áudio de 7 minutos no grupo da família.',
    'timed', 22, 270, 40, 1450, 1520, 0.400, NULL
  ),
  (
    'mata_mosquitos_titan',
    'mata_fechada',
    'Mata Fechada',
    'Batalhão do Pernilongo Gigante',
    'Defenda o acampamento usando apenas raquete elétrica e fé.',
    'timed', 24, 330, 40, 1680, 1750, 0.420, NULL
  ),
  (
    'mata_mapinguari_selva',
    'mata_fechada',
    'Mata Fechada',
    'Mapinguari da Selva',
    'O titã de um olho só acordou mal-humorado porque pisaram na grama.',
    'combat', 28, 210, 40, 2100, 2200, 0.480,
    '{"name":"Mapinguari da Selva","title":"Colosso Ancestral","level":40,"forca":105,"resistencia":110,"malandragem":92,"sorte":88,"weaponDamage":46,"assetKey":"enemy_mapinguari"}'::jsonb
  ),
  -- BRASÍLIA CÓSMICA (Nível 50)
  (
    'capital_carimbo_dourado',
    'capital_cosmica',
    'Brasília Cósmica',
    'O Carimbo Dourado Interdimensional',
    'Reúna 3 assinaturas com firma reconhecida em menos de 10 minutos cósmicos.',
    'timed', 24, 300, 50, 2400, 2600, 0.440, NULL
  ),
  (
    'capital_planalto_espacial',
    'capital_cosmica',
    'Brasília Cósmica',
    'Patrulha da Esplanada Estelar',
    'Intercepte drones burocratas antes que aprovem a taxa do oxigênio.',
    'timed', 26, 360, 50, 2750, 2950, 0.460, NULL
  ),
  (
    'capital_boitata_supremo',
    'capital_cosmica',
    'Brasília Cósmica',
    'Boitatá em Chamas Cósmicas',
    'A serpente de fogo final ameaça incendiar o próprio servidor!',
    'combat', 30, 240, 50, 3400, 3600, 0.550,
    '{"name":"Boitatá em Chamas Cósmicas","title":"Lenda Suprema do Brasil","level":50,"forca":145,"resistencia":140,"malandragem":132,"sorte":128,"weaponDamage":62,"assetKey":"enemy_boitata"}'::jsonb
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

COMMIT;
