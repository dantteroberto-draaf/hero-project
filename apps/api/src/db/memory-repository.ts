import { randomUUID } from 'node:crypto';
import {
  HERO_POSE_CATALOG,
  INITIAL_HERO_HONOR,
  INITIAL_HERO_LEVEL,
  INITIAL_HERO_STATS,
  INITIAL_TEAM_HONOR,
  MAX_COURAGE,
  MAX_ENERGY,
  MAX_TRAINING_ENERGY,
  STARTER_POSE_IDS,
  calculateTeamBonuses,
  type ActiveMission,
  type ActiveTraining,
  type DailyPatrolRecord,
  type DuelRecord,
  type Hero,
  type HeroAchievementRecord,
  type HeroBooster,
  type HeroInventoryItem,
  type HeroMessage,
  type HeroPet,
  type ItemTemplate,
  type MissionTemplate,
  type Pose,
  type ShopOffer,
  type Team,
  type TeamBattle,
  type TeamBattleParticipant,
  type TeamChatMessage,
  type TeamInvite,
  type TeamMember,
  type TeamRankingEntry,
  type TeamRole,
} from '@hero/shared';
import { HERO_KIT_ITEMS } from './hero-kit-items.js';
import { PARODY_ITEMS } from './parody-items.js';
import type {
  GameRepository,
  PlayerRankingEntry,
  PublicHeroSummary,
} from './repository.js';

const DEFAULT_POSES: Pose[] = HERO_POSE_CATALOG.map((p) => ({
  id: p.id,
  name: p.name,
  riveStateName: p.riveStateName,
  unlockSource: p.unlockSource,
}));

const DEFAULT_MISSIONS: MissionTemplate[] = [
  {
    id: 'suburbio_fila_loterica',
    regionId: 'suburbio_tranquilo',
    regionName: 'Subúrbio Tranquilo',
    title: 'Sobrevivente da Fila da Lotérica',
    description: 'Segure a senha 042 antes do fechamento sem perder a paciência.',
    type: 'timed',
    energyCost: 10,
    durationSeconds: 120,
    minLevel: 1,
    baseXp: 45,
    basePilas: 55,
    dropChance: 0.15,
    enemyConfig: null,
  },
  {
    id: 'suburbio_pipa_rede',
    regionId: 'suburbio_tranquilo',
    regionName: 'Subúrbio Tranquilo',
    title: 'Resgate da Pipa na Rede',
    description: 'Recupere a raia sem derrubar a antena da novela.',
    type: 'timed',
    energyCost: 12,
    durationSeconds: 180,
    minLevel: 1,
    baseXp: 65,
    basePilas: 75,
    dropChance: 0.18,
    enemyConfig: null,
  },
  {
    id: 'suburbio_churrasco_domingo',
    regionId: 'suburbio_tranquilo',
    regionName: 'Subúrbio Tranquilo',
    title: 'Guardião do Churrasco de Domingo',
    description: 'Vigie a picanha contra tios palpiteiros e cães caramelos.',
    type: 'timed',
    energyCost: 15,
    durationSeconds: 240,
    minLevel: 1,
    baseXp: 95,
    basePilas: 110,
    dropChance: 0.2,
    enemyConfig: null,
  },
  {
    id: 'suburbio_busao_lotado',
    regionId: 'suburbio_tranquilo',
    regionName: 'Subúrbio Tranquilo',
    title: 'Corrida do Busão das 18h',
    description: 'Conquiste o último assento perto da janela.',
    type: 'timed',
    energyCost: 18,
    durationSeconds: 300,
    minLevel: 1,
    baseXp: 130,
    basePilas: 145,
    dropChance: 0.22,
    enemyConfig: null,
  },
  {
    id: 'suburbio_saci_apagao',
    regionId: 'suburbio_tranquilo',
    regionName: 'Subúrbio Tranquilo',
    title: 'Saci do Apagão',
    description: 'Encare o Saci que desligou o disjuntor na hora dos pênaltis.',
    type: 'combat',
    energyCost: 15,
    durationSeconds: 60,
    minLevel: 1,
    baseXp: 85,
    basePilas: 95,
    dropChance: 0.25,
    enemyConfig: {
      name: 'Saci do Apagão',
      title: 'Terror do Disjuntor',
      level: 1,
      forca: 9,
      resistencia: 8,
      malandragem: 13,
      sorte: 11,
      weaponDamage: 4,
      assetKey: 'enemy_saci_apagao',
    },
  },
  {
    id: 'suburbio_boto_baile',
    regionId: 'suburbio_tranquilo',
    regionName: 'Subúrbio Tranquilo',
    title: 'Boto Sedutor de Baile',
    description: 'Ele está roubando os salgadinhos e os corações do salão.',
    type: 'combat',
    energyCost: 18,
    durationSeconds: 90,
    minLevel: 1,
    baseXp: 125,
    basePilas: 140,
    dropChance: 0.28,
    enemyConfig: {
      name: 'Boto Sedutor de Baile',
      title: 'Galã da Madrugada',
      level: 2,
      forca: 12,
      resistencia: 11,
      malandragem: 14,
      sorte: 15,
      weaponDamage: 6,
      assetKey: 'enemy_boto_baile',
    },
  },
  {
    id: 'suburbio_curupira_asfalto',
    regionId: 'suburbio_tranquilo',
    regionName: 'Subúrbio Tranquilo',
    title: 'Curupira Guardião do Asfalto',
    description: 'Furioso com o quebra-mola fora da norma.',
    type: 'combat',
    energyCost: 22,
    durationSeconds: 120,
    minLevel: 1,
    baseXp: 175,
    basePilas: 195,
    dropChance: 0.32,
    enemyConfig: {
      name: 'Curupira Guardião do Asfalto',
      title: 'Rei dos Pés Trocados',
      level: 3,
      forca: 16,
      resistencia: 15,
      malandragem: 16,
      sorte: 13,
      weaponDamage: 8,
      assetKey: 'enemy_curupira_asfalto',
    },
  },
  // CENTRO CAÓTICO (Nível 10)
  {
    id: 'centro_fila_banco',
    regionId: 'centro_caotico',
    regionName: 'Centro Caótico',
    title: 'Guerreiro da Agência Bancária',
    description: 'Sobrevoe 40 minutos de música de espera para pagar um único boleto.',
    type: 'timed',
    energyCost: 16,
    durationSeconds: 180,
    minLevel: 10,
    baseXp: 220,
    basePilas: 240,
    dropChance: 0.28,
    enemyConfig: null,
  },
  {
    id: 'centro_camelodromo',
    regionId: 'centro_caotico',
    regionName: 'Centro Caótico',
    title: 'Resgate no Camelódromo',
    description: 'Encontre o carregador original no meio de 300 barracas idênticas.',
    type: 'timed',
    energyCost: 18,
    durationSeconds: 240,
    minLevel: 10,
    baseXp: 260,
    basePilas: 290,
    dropChance: 0.3,
    enemyConfig: null,
  },
  {
    id: 'centro_cuca_lab',
    regionId: 'centro_caotico',
    regionName: 'Centro Caótico',
    title: 'Cuca do Laboratório Clandestino',
    description: 'A vilã está fabricando taxas de serviço mutantes no último andar!',
    type: 'combat',
    energyCost: 22,
    durationSeconds: 120,
    minLevel: 10,
    baseXp: 360,
    basePilas: 390,
    dropChance: 0.36,
    enemyConfig: {
      name: 'Cuca do Laboratório',
      title: 'Doutora do Juro Composto',
      level: 10,
      forca: 28,
      resistencia: 26,
      malandragem: 25,
      sorte: 24,
      weaponDamage: 12,
      assetKey: 'enemy_cuca_lab',
    },
  },
  // LITORAL TURÍSTICO (Nível 20)
  {
    id: 'litoral_guarda_sol',
    regionId: 'litoral_turistico',
    regionName: 'Litoral Turístico',
    title: 'Guarda-Sol Voador',
    description: 'Detenha um guarda-sol desgovernado antes que derrube o cooler.',
    type: 'timed',
    energyCost: 18,
    durationSeconds: 210,
    minLevel: 20,
    baseXp: 480,
    basePilas: 520,
    dropChance: 0.32,
    enemyConfig: null,
  },
  {
    id: 'litoral_conta_quiosque',
    regionId: 'litoral_turistico',
    regionName: 'Litoral Turístico',
    title: 'Mistério da Conta do Quiosque',
    description: 'Audite 14 porções de isca que viraram R$ 900.',
    type: 'timed',
    energyCost: 20,
    durationSeconds: 270,
    minLevel: 20,
    baseXp: 560,
    basePilas: 610,
    dropChance: 0.34,
    enemyConfig: null,
  },
  {
    id: 'litoral_iara_boleto',
    regionId: 'litoral_turistico',
    regionName: 'Litoral Turístico',
    title: 'Iara das Águas Rasas',
    description: 'Com canto hipnótico, vende milho por R$ 40.',
    type: 'combat',
    energyCost: 24,
    durationSeconds: 150,
    minLevel: 20,
    baseXp: 740,
    basePilas: 780,
    dropChance: 0.4,
    enemyConfig: {
      name: 'Iara das Águas Rasas',
      title: 'Sereia da Alta Temporada',
      level: 20,
      forca: 48,
      resistencia: 45,
      malandragem: 50,
      sorte: 46,
      weaponDamage: 22,
      assetKey: 'enemy_iara_boleto',
    },
  },
  // SERTÃO ESCALDANTE (Nível 30)
  {
    id: 'sertao_ventilador_heroi',
    regionId: 'sertao_escaldante',
    regionName: 'Sertão Escaldante',
    title: 'Corrida do Ventilador Turbo',
    description: 'Garanta a última tomada livre da sala.',
    type: 'timed',
    energyCost: 20,
    durationSeconds: 240,
    minLevel: 30,
    baseXp: 880,
    basePilas: 920,
    dropChance: 0.36,
    enemyConfig: null,
  },
  {
    id: 'sertao_caminhao_pipa',
    regionId: 'sertao_escaldante',
    regionName: 'Sertão Escaldante',
    title: 'Escolta do Caminhão-Pipa',
    description: 'Proteja a água gelada através da poeira satírica.',
    type: 'timed',
    energyCost: 22,
    durationSeconds: 300,
    minLevel: 30,
    baseXp: 1020,
    basePilas: 1080,
    dropChance: 0.38,
    enemyConfig: null,
  },
  {
    id: 'sertao_mula_turbo',
    regionId: 'sertao_escaldante',
    regionName: 'Sertão Escaldante',
    title: 'Mula Sem Cabeça Turbo',
    description: 'Com escapamento aberto e chamas neon, ela racha o asfalto.',
    type: 'combat',
    energyCost: 26,
    durationSeconds: 180,
    minLevel: 30,
    baseXp: 1280,
    basePilas: 1360,
    dropChance: 0.44,
    enemyConfig: {
      name: 'Mula Sem Cabeça Turbo',
      title: 'Rei do Grau Flamejante',
      level: 30,
      forca: 74,
      resistencia: 70,
      malandragem: 72,
      sorte: 65,
      weaponDamage: 34,
      assetKey: 'enemy_mula_turbo',
    },
  },
  // MATA FECHADA (Nível 40)
  {
    id: 'mata_wifi_zero',
    regionId: 'mata_fechada',
    regionName: 'Mata Fechada',
    title: 'Caçada ao Sinal 4G',
    description: 'Suba na árvore mais alta para enviar o áudio de 7 minutos.',
    type: 'timed',
    energyCost: 22,
    durationSeconds: 270,
    minLevel: 40,
    baseXp: 1450,
    basePilas: 1520,
    dropChance: 0.4,
    enemyConfig: null,
  },
  {
    id: 'mata_mosquitos_titan',
    regionId: 'mata_fechada',
    regionName: 'Mata Fechada',
    title: 'Batalhão do Pernilongo Gigante',
    description: 'Defenda o acampamento usando apenas raquete elétrica.',
    type: 'timed',
    energyCost: 24,
    durationSeconds: 330,
    minLevel: 40,
    baseXp: 1680,
    basePilas: 1750,
    dropChance: 0.42,
    enemyConfig: null,
  },
  {
    id: 'mata_mapinguari_selva',
    regionId: 'mata_fechada',
    regionName: 'Mata Fechada',
    title: 'Mapinguari da Selva',
    description: 'O titã acordou mal-humorado porque pisaram na grama.',
    type: 'combat',
    energyCost: 28,
    durationSeconds: 210,
    minLevel: 40,
    baseXp: 2100,
    basePilas: 2200,
    dropChance: 0.48,
    enemyConfig: {
      name: 'Mapinguari da Selva',
      title: 'Colosso Ancestral',
      level: 40,
      forca: 105,
      resistencia: 110,
      malandragem: 92,
      sorte: 88,
      weaponDamage: 46,
      assetKey: 'enemy_mapinguari',
    },
  },
  // BRASÍLIA CÓSMICA (Nível 50)
  {
    id: 'capital_carimbo_dourado',
    regionId: 'capital_cosmica',
    regionName: 'Brasília Cósmica',
    title: 'O Carimbo Dourado Interdimensional',
    description: 'Reúna 3 assinaturas com firma reconhecida.',
    type: 'timed',
    energyCost: 24,
    durationSeconds: 300,
    minLevel: 50,
    baseXp: 2400,
    basePilas: 2600,
    dropChance: 0.44,
    enemyConfig: null,
  },
  {
    id: 'capital_planalto_espacial',
    regionId: 'capital_cosmica',
    regionName: 'Brasília Cósmica',
    title: 'Patrulha da Esplanada Estelar',
    description: 'Intercepte drones burocratas antes que taxem o oxigênio.',
    type: 'timed',
    energyCost: 26,
    durationSeconds: 360,
    minLevel: 50,
    baseXp: 2750,
    basePilas: 2950,
    dropChance: 0.46,
    enemyConfig: null,
  },
  {
    id: 'capital_boitata_supremo',
    regionId: 'capital_cosmica',
    regionName: 'Brasília Cósmica',
    title: 'Boitatá em Chamas Cósmicas',
    description: 'A serpente de fogo final ameaça incendiar o servidor!',
    type: 'combat',
    energyCost: 30,
    durationSeconds: 240,
    minLevel: 50,
    baseXp: 3400,
    basePilas: 3600,
    dropChance: 0.55,
    enemyConfig: {
      name: 'Boitatá em Chamas Cósmicas',
      title: 'Lenda Suprema do Brasil',
      level: 50,
      forca: 145,
      resistencia: 140,
      malandragem: 132,
      sorte: 128,
      weaponDamage: 62,
      assetKey: 'enemy_boitata',
    },
  },
];

export const DEFAULT_ITEMS: ItemTemplate[] = [
  // HEAD (3)
  {
    id: 'head_mascara_panela',
    name: 'Máscara de Panela de Pressão',
    flavorText: 'Não deixa a identidade escapar, nem o cheiro de feijão.',
    slot: 'head',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'head_mascara_panela',
    baseForca: 0,
    baseResistencia: 3,
    baseMalandragem: 1,
    baseSorte: 0,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'head_oculos_juliet_papelao',
    name: 'Juliet de Papelão Espelhado',
    flavorText: 'Brilha mais que farol alto na rodovia.',
    slot: 'head',
    rarity: 'raro',
    minLevel: 2,
    assetKey: 'head_oculos_juliet_papelao',
    baseForca: 1,
    baseResistencia: 2,
    baseMalandragem: 4,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'crit_burn',
  },
  {
    id: 'head_capacete_moto_heroi',
    name: 'Capacete do Entregador Relâmpago',
    flavorText: 'Adesivado com 14 chamas para ganhar aerodinâmica.',
    slot: 'head',
    rarity: 'epico',
    minLevel: 4,
    assetKey: 'head_capacete_moto_heroi',
    baseForca: 3,
    baseResistencia: 5,
    baseMalandragem: 4,
    baseSorte: 3,
    weaponDamage: 0,
    specialEffectKey: 'shield_mitigation',
  },
  // CAPE (2)
  {
    id: 'cape_toalha_mesa_xadrez',
    name: 'Capa de Toalha da Vó',
    flavorText: 'Manchada de molho de tomate, mas carrega a bênção da família.',
    slot: 'cape',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'cape_toalha_mesa_xadrez',
    baseForca: 0,
    baseResistencia: 2,
    baseMalandragem: 1,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'cape_lona_circo_azul',
    name: 'Capa de Lona Dramática',
    flavorText: 'Faz um barulhão heróico mesmo sem vento nenhum.',
    slot: 'cape',
    rarity: 'raro',
    minLevel: 3,
    assetKey: 'cape_lona_circo_azul',
    baseForca: 2,
    baseResistencia: 4,
    baseMalandragem: 2,
    baseSorte: 4,
    weaponDamage: 0,
    specialEffectKey: 'heal_8pct',
  },
  // TRAJES (6)
  {
    id: 'suit_uniforme_pelada',
    name: 'Uniforme da Pelada de Domingo',
    flavorText: 'A camisa é 10, o fôlego é de goleiro reserva.',
    slot: 'suit',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'suit_uniforme_pelada',
    baseForca: 2,
    baseResistencia: 3,
    baseMalandragem: 0,
    baseSorte: 0,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'suit_junino_remendado',
    name: 'Traje Junino Remendado',
    flavorText: 'Casa três vezes por ano, sempre em junho e sempre com fiado no buquê.',
    slot: 'suit',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'suit_junino_remendado',
    baseForca: 1,
    baseResistencia: 2,
    baseMalandragem: 0,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'suit_gari_reluzente',
    name: 'Macacão de Gari Reluzente',
    flavorText: 'Limpa a rua, a calçada e, se precisar, a cara do vilão.',
    slot: 'suit',
    rarity: 'raro',
    minLevel: 1,
    assetKey: 'suit_gari_reluzente',
    baseForca: 2,
    baseResistencia: 5,
    baseMalandragem: 2,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'shield_mitigation',
  },
  {
    id: 'suit_sindico_plantao',
    name: 'Traje Social do Síndico de Plantão',
    flavorText: 'Autoridade máxima do térreo à cobertura. Multa até meteoro sem crachá.',
    slot: 'suit',
    rarity: 'raro',
    minLevel: 1,
    assetKey: 'suit_sindico_plantao',
    baseForca: 1,
    baseResistencia: 4,
    baseMalandragem: 4,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'armor_pierce',
  },
  {
    id: 'suit_frevo_turbinado',
    name: 'Traje de Frevo Turbinado',
    flavorText: 'Já derrubou três capangas e uma caixa de som sem perder o passo.',
    slot: 'suit',
    rarity: 'epico',
    minLevel: 1,
    assetKey: 'suit_frevo_turbinado',
    baseForca: 4,
    baseResistencia: 8,
    baseMalandragem: 2,
    baseSorte: 3,
    weaponDamage: 0,
    specialEffectKey: 'heal_8pct',
  },
  {
    id: 'suit_vaqueiro_cosmico',
    name: 'Gibão do Vaqueiro Cósmico',
    flavorText: 'Feito de couro, coragem e poeira de estrela. Não lavar na máquina.',
    slot: 'suit',
    rarity: 'epico',
    minLevel: 1,
    assetKey: 'suit_vaqueiro_cosmico',
    baseForca: 6,
    baseResistencia: 7,
    baseMalandragem: 2,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'crit_burn',
  },
  // WEAPON (3)
  {
    id: 'weapon_chinelo_arremesso',
    name: 'Chinelo de Tira Reforçada',
    flavorText: 'Precisão teleguiada dentro de casa.',
    slot: 'weapon',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'weapon_chinelo_arremesso',
    baseForca: 3,
    baseResistencia: 0,
    baseMalandragem: 2,
    baseSorte: 0,
    weaponDamage: 5,
    specialEffectKey: null,
  },
  {
    id: 'weapon_vassoura_piacava_turbo',
    name: 'Vassoura de Piaçava Turbo',
    flavorText: 'Varre poeira, boletos atrasados e capangas desavisados.',
    slot: 'weapon',
    rarity: 'raro',
    minLevel: 2,
    assetKey: 'weapon_vassoura_piacava_turbo',
    baseForca: 5,
    baseResistencia: 1,
    baseMalandragem: 3,
    baseSorte: 1,
    weaponDamage: 9,
    specialEffectKey: 'armor_pierce',
  },
  {
    id: 'weapon_rodo_justica_cosmica',
    name: 'Rodo da Justiça Cósmica',
    flavorText: 'Seca o chão da injustiça com uma puxada lendária.',
    slot: 'weapon',
    rarity: 'epico',
    minLevel: 4,
    assetKey: 'weapon_rodo_justica_cosmica',
    baseForca: 7,
    baseResistencia: 2,
    baseMalandragem: 4,
    baseSorte: 3,
    weaponDamage: 14,
    specialEffectKey: 'bonus_damage_25pct',
  },
  // CINTOS (6)
  {
    id: 'belt_pochete_feirante',
    name: 'Pochete Neon do Feirante',
    flavorText: 'Guarda troco, chiclete e segredos de Estado. O zíper emperra nos três.',
    slot: 'belt',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'belt_pochete_feirante',
    baseForca: 0,
    baseResistencia: 2,
    baseMalandragem: 2,
    baseSorte: 1,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'belt_corda_varal',
    name: 'Cinto de Corda de Varal',
    flavorText: 'Segura a calça, a dignidade e uma meia que ninguém reconhece.',
    slot: 'belt',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'belt_corda_varal',
    baseForca: 1,
    baseResistencia: 1,
    baseMalandragem: 1,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'belt_fivela_rodeio',
    name: 'Fivelão de Rodeio Orbital',
    flavorText: 'Dá para ver do espaço. Dá também para fritar um ovo.',
    slot: 'belt',
    rarity: 'raro',
    minLevel: 1,
    assetKey: 'belt_fivela_rodeio',
    baseForca: 3,
    baseResistencia: 4,
    baseMalandragem: 2,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'armor_pierce',
  },
  {
    id: 'belt_ferramentas_tio',
    name: 'Cinto de Ferramentas do Tio',
    flavorText: 'Resolve qualquer problema com fita isolante e confiança injustificada.',
    slot: 'belt',
    rarity: 'raro',
    minLevel: 1,
    assetKey: 'belt_ferramentas_tio',
    baseForca: 3,
    baseResistencia: 3,
    baseMalandragem: 3,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'shield_mitigation',
  },
  {
    id: 'belt_campeao_bairro',
    name: 'Cinturão de Campeão do Bairro',
    flavorText: 'Conquistado na sinuca, defendido no dominó, nunca lavado.',
    slot: 'belt',
    rarity: 'epico',
    minLevel: 1,
    assetKey: 'belt_campeao_bairro',
    baseForca: 6,
    baseResistencia: 5,
    baseMalandragem: 3,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'bonus_damage_25pct',
  },
  {
    id: 'belt_mil_fitinhas',
    name: 'Cinto das Mil Fitinhas',
    flavorText: 'Cada nó é um pedido. O vilão também fez o dele: pediu arrego.',
    slot: 'belt',
    rarity: 'epico',
    minLevel: 1,
    assetKey: 'belt_mil_fitinhas',
    baseForca: 2,
    baseResistencia: 5,
    baseMalandragem: 2,
    baseSorte: 7,
    weaponDamage: 0,
    specialEffectKey: 'heal_8pct',
  },
  // BOOTS (2)
  {
    id: 'boots_sandalia_meia_tatica',
    name: 'Sandália com Meia Tática',
    flavorText: 'Conforto e esquiva comprovados.',
    slot: 'boots',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'boots_sandalia_meia_tatica',
    baseForca: 0,
    baseResistencia: 1,
    baseMalandragem: 3,
    baseSorte: 1,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'boots_tenis_luzinha_turbinado',
    name: 'Tênis de Luzinha Turbinado',
    flavorText: 'Cada piscada recarrega a confiança para desviar.',
    slot: 'boots',
    rarity: 'raro',
    minLevel: 3,
    assetKey: 'boots_tenis_luzinha_turbinado',
    baseForca: 2,
    baseResistencia: 3,
    baseMalandragem: 5,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'crit_burn',
  },
  ...PARODY_ITEMS,
  ...HERO_KIT_ITEMS,
];

function cloneHero(hero: Hero): Hero {
  return {
    ...hero,
    stats: { ...hero.stats },
    avatarConfig: { ...hero.avatarConfig },
  };
}

export function createMemoryRepository(): GameRepository {
  const heroes = new Map<string, Hero>();
  const poses = new Map<string, Pose>(DEFAULT_POSES.map((p) => [p.id, { ...p }]));
  const heroPoses = new Map<string, Set<string>>();
  const missions = new Map<string, MissionTemplate>(
    DEFAULT_MISSIONS.map((m) => [m.id, { ...m }]),
  );
  const activeMissions = new Map<string, ActiveMission>();
  const activeTrainings = new Map<string, ActiveTraining>();
  const boosters = new Map<string, HeroBooster>();
  const itemTemplates = new Map<string, ItemTemplate>(
    DEFAULT_ITEMS.map((i) => [i.id, { ...i }]),
  );
  const inventory = new Map<string, HeroInventoryItem>();
  const shopOffers = new Map<string, ShopOffer[]>();
  const duels: DuelRecord[] = [];
  const dailyPatrols = new Map<string, DailyPatrolRecord>();
  const heroMessages: HeroMessage[] = [];
  const heroPets: HeroPet[] = [];
  const heroAchievements = new Map<string, HeroAchievementRecord>();

  const teams = new Map<string, Team>();
  const teamMembers = new Map<string, {
    teamId: string;
    heroId: string;
    role: TeamRole;
    joinedAt: string;
    donatedPilas: number;
    donatedChurros: number;
  }>();
  const teamInvites = new Map<string, {
    id: string;
    teamId: string;
    invitedHeroId: string;
    invitedByHeroId: string;
    status: TeamInvite['status'];
    createdAt: string;
  }>();
  const teamMessages: TeamChatMessage[] = [];
  const teamBattles = new Map<string, Omit<TeamBattle, 'attackerTeamName' | 'defenderTeamName' | 'participants'>>();
  const teamBattleClaims = new Map<string, number>();
  const teamBattleParticipants = new Map<string, Map<string, {
    battleId: string;
    teamId: string;
    heroId: string;
    checkedInAt: string;
  }>>();

  function cloneTeam(team: Team): Team {
    return { ...team, emblemConfig: { ...team.emblemConfig } };
  }

  function hydrateMember(raw: {
    teamId: string;
    heroId: string;
    role: TeamRole;
    joinedAt: string;
    donatedPilas: number;
    donatedChurros: number;
  }): TeamMember {
    const hero = heroes.get(raw.heroId);
    return {
      teamId: raw.teamId,
      heroId: raw.heroId,
      heroName: hero?.name ?? 'Herói',
      heroTitle: hero?.title ?? '',
      heroLevel: hero?.level ?? 1,
      heroHonor: hero?.honor ?? INITIAL_HERO_HONOR,
      role: raw.role,
      joinedAt: raw.joinedAt,
      donatedPilas: raw.donatedPilas,
      donatedChurros: raw.donatedChurros,
    };
  }

  function hydrateInvite(raw: {
    id: string;
    teamId: string;
    invitedHeroId: string;
    invitedByHeroId: string;
    status: TeamInvite['status'];
    createdAt: string;
  }): TeamInvite {
    const team = teams.get(raw.teamId);
    const invited = heroes.get(raw.invitedHeroId);
    const invitedBy = heroes.get(raw.invitedByHeroId);
    return {
      id: raw.id,
      teamId: raw.teamId,
      teamName: team?.name ?? 'Time',
      teamEmblem: team
        ? { ...team.emblemConfig }
        : { shape: 'shield', primaryColor: '#2563eb', secondaryColor: '#facc15', icon: 'shield' },
      teamHonor: team?.honor ?? INITIAL_TEAM_HONOR,
      invitedHeroId: raw.invitedHeroId,
      invitedHeroName: invited?.name ?? 'Herói',
      invitedByHeroId: raw.invitedByHeroId,
      invitedByHeroName: invitedBy?.name ?? 'Oficial',
      status: raw.status,
      createdAt: raw.createdAt,
    };
  }

  function hydrateBattle(
    raw: Omit<TeamBattle, 'attackerTeamName' | 'defenderTeamName' | 'participants'>,
  ): TeamBattle {
    const atk = teams.get(raw.attackerTeamId);
    const def = teams.get(raw.defenderTeamId);
    const participantsMap = teamBattleParticipants.get(raw.id);
    const participants: TeamBattleParticipant[] = participantsMap
      ? [...participantsMap.values()]
          .sort((a, b) => a.checkedInAt.localeCompare(b.checkedInAt))
          .map((p) => {
            const hero = heroes.get(p.heroId);
            return {
              battleId: p.battleId,
              teamId: p.teamId,
              heroId: p.heroId,
              heroName: hero?.name ?? 'Herói',
              heroLevel: hero?.level ?? 1,
              checkedInAt: p.checkedInAt,
            };
          })
      : [];
    return {
      ...raw,
      attackerTeamName: atk?.name ?? 'Time Atacante',
      defenderTeamName: def?.name ?? 'Time Defensor',
      battleLog: raw.battleLog
        ? { ...raw.battleLog, rounds: raw.battleLog.rounds.map((r) => ({ ...r })) }
        : null,
      participants,
    };
  }

  function buildTeamRankingEntries(limit: number, offset: number): TeamRankingEntry[] {
    const memberCounts = new Map<string, number>();
    for (const m of teamMembers.values()) {
      memberCounts.set(m.teamId, (memberCounts.get(m.teamId) ?? 0) + 1);
    }

    return [...teams.values()]
      .sort((a, b) => b.honor - a.honor || a.createdAt.localeCompare(b.createdAt))
      .slice(offset, offset + limit)
      .map((t, idx) => ({
        rank: offset + idx + 1,
        id: t.id,
        name: t.name,
        motto: t.motto,
        emblemConfig: { ...t.emblemConfig },
        honor: t.honor,
        memberCount: memberCounts.get(t.id) ?? 0,
        maxMembers: calculateTeamBonuses(t).maxMembers,
        isOpen: t.isOpen,
      }));
  }

  function hydrateShopOffer(offer: ShopOffer): ShopOffer {
    const template = itemTemplates.get(offer.templateId);
    return {
      ...offer,
      bonusStats: { ...offer.bonusStats },
      template: template ? { ...template } : undefined,
    };
  }

  function hydrateInventory(item: HeroInventoryItem): HeroInventoryItem {
    const template = itemTemplates.get(item.templateId);
    return {
      ...item,
      bonusStats: { ...item.bonusStats },
      template: template ? { ...template } : undefined,
    };
  }

  function achievementRecord(heroId: string, achievementId: string): HeroAchievementRecord {
    const key = `${heroId}:${achievementId}`;
    const record = heroAchievements.get(key) ?? { achievementId, progress: 0, claimedTier: 0 };
    heroAchievements.set(key, record);
    return record;
  }

  return {
    async listHeroPets(heroId) {
      return heroPets.filter((pet) => pet.heroId === heroId).map((pet) => ({ ...pet }));
    },

    async addHeroPet({ heroId, templateId, adoptedAt }) {
      if (heroPets.some((pet) => pet.heroId === heroId && pet.templateId === templateId)) {
        throw new Error(`Hero already has pet: ${templateId}`);
      }
      const pet: HeroPet = {
        id: randomUUID(),
        heroId,
        templateId,
        nickname: null,
        isEquipped: false,
        adoptedAt,
      };
      heroPets.push(pet);
      return { ...pet };
    },

    async equipHeroPet(heroId, petId) {
      for (const pet of heroPets) {
        if (pet.heroId === heroId) pet.isEquipped = pet.id === petId;
      }
    },

    async renameHeroPet(heroId, petId, nickname) {
      const pet = heroPets.find((p) => p.heroId === heroId && p.id === petId);
      if (pet) pet.nickname = nickname;
    },

    async listHeroAchievements(heroId) {
      return [...heroAchievements]
        .filter(([key]) => key.startsWith(`${heroId}:`))
        .map(([, record]) => ({ ...record }));
    },

    async addHeroAchievementProgress(heroId, increments) {
      for (const { achievementId, amount } of increments) {
        achievementRecord(heroId, achievementId).progress += Math.max(0, Math.floor(amount));
      }
    },

    async claimHeroAchievementTier(heroId, achievementId, fromTier, progress) {
      const record = achievementRecord(heroId, achievementId);
      if (record.claimedTier !== fromTier) return false;
      record.claimedTier = fromTier + 1;
      record.progress = Math.max(record.progress, progress);
      return true;
    },

    async findHeroByUserId(userId) {
      for (const hero of heroes.values()) {
        if (hero.userId === userId) return cloneHero(hero);
      }
      return null;
    },

    async findHeroById(heroId) {
      const hero = heroes.get(heroId);
      return hero ? cloneHero(hero) : null;
    },

    async findHeroByNameCaseInsensitive(name) {
      const needle = name.toLowerCase();
      for (const hero of heroes.values()) {
        if (hero.name.toLowerCase() === needle) return cloneHero(hero);
      }
      return null;
    },

    async createHero(input) {
      const hero: Hero = {
        id: randomUUID(),
        userId: input.userId,
        name: input.name,
        title: input.title,
        bio: '',
        level: INITIAL_HERO_LEVEL,
        xp: 0,
        pilas: 200,
        churros: 10,
        honor: INITIAL_HERO_HONOR,
        energy: MAX_ENERGY,
        energyUpdatedAt: input.nowIso,
        dailyEnergyRefills: 0,
        courage: MAX_COURAGE,
        courageUpdatedAt: input.nowIso,
        dailyCourageRefills: 0,
        dailyRefillsResetAt: input.dailyResetDate,
        dailyTrainingUsed: 0,
        dailyTrainingResetAt: input.dailyResetDate,
        trainingEnergy: MAX_TRAINING_ENERGY,
        shopFreeRefreshUsedAt: null,
        patrolStreak: 0,
        patrolBestStreak: 0,
        patrolLastCompletedDate: null,
        stats: { ...INITIAL_HERO_STATS },
        activePoseId: input.activePoseId,
        avatarConfig: { ...input.avatarConfig },
        teamId: null,
      };
      heroes.set(hero.id, hero);
      return cloneHero(hero);
    },

    async updateHero(heroId, patch) {
      const hero = heroes.get(heroId);
      if (!hero) throw new Error(`Hero not found: ${heroId}`);

      const updated: Hero = {
        ...hero,
        title: patch.title ?? hero.title,
        bio: patch.bio !== undefined ? patch.bio : hero.bio,
        level: patch.level ?? hero.level,
        xp: patch.xp ?? hero.xp,
        pilas: patch.pilas ?? hero.pilas,
        churros: patch.churros ?? hero.churros,
        honor: patch.honor ?? hero.honor,
        energy: patch.energy ?? hero.energy,
        energyUpdatedAt: patch.energyUpdatedAt ?? hero.energyUpdatedAt,
        dailyEnergyRefills: patch.dailyEnergyRefills ?? hero.dailyEnergyRefills,
        courage: patch.courage ?? hero.courage,
        courageUpdatedAt: patch.courageUpdatedAt ?? hero.courageUpdatedAt,
        dailyCourageRefills: patch.dailyCourageRefills ?? hero.dailyCourageRefills,
        dailyRefillsResetAt: patch.dailyRefillsResetAt ?? hero.dailyRefillsResetAt,
        dailyTrainingUsed: patch.dailyTrainingUsed ?? hero.dailyTrainingUsed,
        dailyTrainingResetAt: patch.dailyTrainingResetAt ?? hero.dailyTrainingResetAt,
        trainingEnergy: patch.trainingEnergy ?? hero.trainingEnergy,
        shopFreeRefreshUsedAt:
          patch.shopFreeRefreshUsedAt !== undefined
            ? patch.shopFreeRefreshUsedAt
            : hero.shopFreeRefreshUsedAt,
        patrolStreak: patch.patrolStreak ?? hero.patrolStreak,
        patrolBestStreak: patch.patrolBestStreak ?? hero.patrolBestStreak,
        patrolLastCompletedDate:
          patch.patrolLastCompletedDate !== undefined
            ? patch.patrolLastCompletedDate
            : hero.patrolLastCompletedDate,
        stats: {
          forca: patch.stats?.forca ?? hero.stats.forca,
          resistencia: patch.stats?.resistencia ?? hero.stats.resistencia,
          malandragem: patch.stats?.malandragem ?? hero.stats.malandragem,
          sorte: patch.stats?.sorte ?? hero.stats.sorte,
        },
        activePoseId: patch.activePoseId ?? hero.activePoseId,
        avatarConfig: patch.avatarConfig ? { ...patch.avatarConfig } : { ...hero.avatarConfig },
        teamId: patch.teamId !== undefined ? patch.teamId : hero.teamId,
      };

      heroes.set(heroId, updated);
      return cloneHero(updated);
    },

    async listPoses() {
      return [...poses.values()].map((p) => ({ ...p }));
    },

    async listHeroPoseIds(heroId) {
      return [...(heroPoses.get(heroId) ?? new Set<string>())];
    },

    async unlockHeroPoses(heroId, poseIds) {
      const current = heroPoses.get(heroId) ?? new Set<string>();
      for (const id of poseIds) {
        current.add(id);
      }
      heroPoses.set(heroId, current);
    },

    async listMissionTemplates() {
      return [...missions.values()].map((m) => ({ ...m }));
    },

    async findMissionTemplateById(templateId) {
      const m = missions.get(templateId);
      return m ? { ...m } : null;
    },

    async findRunningMission(heroId) {
      for (const m of activeMissions.values()) {
        if (m.heroId === heroId && m.status === 'running') {
          return { ...m, rewardPreview: { ...m.rewardPreview } };
        }
      }
      return null;
    },

    async createActiveMission(input) {
      const record: ActiveMission = {
        id: randomUUID(),
        heroId: input.heroId,
        templateId: input.templateId,
        startedAt: input.startedAt,
        endsAt: input.endsAt,
        status: 'running',
        rewardPreview: { ...input.rewardPreview },
      };
      activeMissions.set(record.id, record);
      return { ...record, rewardPreview: { ...record.rewardPreview } };
    },

    async updateActiveMission(missionId, patch) {
      const record = activeMissions.get(missionId);
      if (!record) throw new Error(`Active mission not found: ${missionId}`);
      const updated: ActiveMission = { ...record, status: patch.status };
      activeMissions.set(missionId, updated);
      return { ...updated, rewardPreview: { ...updated.rewardPreview } };
    },

    async findRunningTraining(heroId) {
      for (const t of activeTrainings.values()) {
        if (t.heroId === heroId && t.status === 'running') return { ...t };
      }
      return null;
    },

    async createActiveTraining(input) {
      const record: ActiveTraining = {
        id: randomUUID(),
        heroId: input.heroId,
        statTarget: input.statTarget,
        startedAt: input.startedAt,
        endsAt: input.endsAt,
        status: 'running',
      };
      activeTrainings.set(record.id, record);
      return { ...record };
    },

    async updateActiveTraining(trainingId, patch) {
      const record = activeTrainings.get(trainingId);
      if (!record) throw new Error(`Active training not found: ${trainingId}`);
      const updated: ActiveTraining = { ...record, status: patch.status };
      activeTrainings.set(trainingId, updated);
      return { ...updated };
    },

    async listHeroBoosters(heroId) {
      return [...boosters.values()]
        .filter((b) => b.heroId === heroId)
        .map((b) => ({ ...b }));
    },

    async upsertHeroBooster(input) {
      const key = `${input.heroId}:${input.boosterType}`;
      const existing = boosters.get(key);
      const record: HeroBooster = {
        id: existing?.id ?? randomUUID(),
        heroId: input.heroId,
        boosterType: input.boosterType,
        tier: input.tier,
        bonusPercent: input.bonusPercent,
        expiresAt: input.expiresAt,
      };
      boosters.set(key, record);
      return { ...record };
    },

    async listItemTemplates() {
      return [...itemTemplates.values()].map((i) => ({ ...i }));
    },

    async listHeroInventory(heroId) {
      return [...inventory.values()]
        .filter((item) => item.heroId === heroId)
        .sort((a, b) => b.acquiredAt.localeCompare(a.acquiredAt))
        .map(hydrateInventory);
    },

    async findInventoryItemById(heroId, inventoryItemId) {
      const item = inventory.get(inventoryItemId);
      if (!item || item.heroId !== heroId) return null;
      return hydrateInventory(item);
    },

    async addInventoryItem(input) {
      const item: HeroInventoryItem = {
        id: randomUUID(),
        heroId: input.heroId,
        templateId: input.templateId,
        itemLevel: input.itemLevel,
        bonusStats: { ...(input.bonusStats ?? {}) },
        isEquipped: input.isEquipped ?? false,
        isTransmog: input.isTransmog ?? false,
        sellPricePilas: input.sellPricePilas ?? 30,
        acquiredAt: input.acquiredAt,
      };
      inventory.set(item.id, item);
      return hydrateInventory(item);
    },

    async equipInventoryItem(heroId, inventoryItemId) {
      const target = inventory.get(inventoryItemId);
      if (!target || target.heroId !== heroId) {
        throw new Error(`Inventory item not found: ${inventoryItemId}`);
      }
      const targetSlot = itemTemplates.get(target.templateId)?.slot;
      for (const item of inventory.values()) {
        if (
          item.heroId === heroId &&
          item.id !== inventoryItemId &&
          itemTemplates.get(item.templateId)?.slot === targetSlot
        ) {
          item.isEquipped = false;
        }
      }
      target.isEquipped = true;
      return hydrateInventory(target);
    },

    async unequipInventoryItem(heroId, inventoryItemId) {
      const target = inventory.get(inventoryItemId);
      if (!target || target.heroId !== heroId) {
        throw new Error(`Inventory item not found: ${inventoryItemId}`);
      }
      target.isEquipped = false;
      return hydrateInventory(target);
    },

    async setTransmogInventoryItem(heroId, inventoryItemId, enabled) {
      const target = inventory.get(inventoryItemId);
      if (!target || target.heroId !== heroId) {
        throw new Error(`Inventory item not found: ${inventoryItemId}`);
      }
      if (enabled) {
        const targetSlot = itemTemplates.get(target.templateId)?.slot;
        for (const item of inventory.values()) {
          if (
            item.heroId === heroId &&
            item.id !== inventoryItemId &&
            itemTemplates.get(item.templateId)?.slot === targetSlot
          ) {
            item.isTransmog = false;
          }
        }
      }
      target.isTransmog = enabled;
      return hydrateInventory(target);
    },

    async deleteInventoryItem(heroId, inventoryItemId) {
      const target = inventory.get(inventoryItemId);
      if (target && target.heroId === heroId) {
        inventory.delete(inventoryItemId);
      }
    },

    async listDuelOpponents(excludeHeroId, targetHonor, limit) {
      return [...heroes.values()]
        .filter((h) => h.id !== excludeHeroId)
        .sort(
          (a, b) =>
            Math.abs(a.honor - targetHonor) - Math.abs(b.honor - targetHonor) ||
            b.honor - a.honor,
        )
        .slice(0, limit)
        .map(
          (h): PublicHeroSummary => ({
            id: h.id,
            name: h.name,
            title: h.title,
            level: h.level,
            honor: h.honor,
            activePoseId: h.activePoseId,
            avatarConfig: { ...h.avatarConfig },
            stats: { ...h.stats },
          }),
        );
    },

    async findDuelById(duelId) {
      const found = duels.find((d) => d.id === duelId);
      return found ? { ...found } : null;
    },

    async findQualifyingRevengeDuel(attackerId, defenderId, nowIso) {
      const nowMs = new Date(nowIso).getTime();
      const found = duels.find(
        (d) =>
          d.attackerId === defenderId &&
          d.defenderId === attackerId &&
          d.winnerId === defenderId &&
          d.revengeExpiresAt !== null &&
          new Date(d.revengeExpiresAt).getTime() > nowMs,
      );
      return found ? { ...found } : null;
    },

    async createDuel(input) {
      const record: DuelRecord = {
        id: randomUUID(),
        ...input,
      };
      duels.unshift(record);
      return { ...record };
    },

    async listRecentDuelsForHero(heroId, limit) {
      return duels
        .filter((d) => d.attackerId === heroId || d.defenderId === heroId)
        .slice(0, limit)
        .map((d) => ({ ...d }));
    },

    async listPlayerRankings(limit, offset) {
      return [...heroes.values()]
        .sort((a, b) => b.honor - a.honor || b.level - a.level)
        .slice(offset, offset + limit)
        .map(
          (h, index): PlayerRankingEntry => ({
            rank: offset + index + 1,
            id: h.id,
            name: h.name,
            title: h.title,
            level: h.level,
            honor: h.honor,
            activePoseId: h.activePoseId,
            avatarConfig: { ...h.avatarConfig },
          }),
        );
    },

    async findHeroRank(heroId) {
      const sorted = [...heroes.values()].sort(
        (a, b) => b.honor - a.honor || b.level - a.level,
      );
      const index = sorted.findIndex((h) => h.id === heroId);
      return index === -1 ? null : index + 1;
    },

    async listHeroShopOffers(heroId) {
      const list = shopOffers.get(heroId) ?? [];
      return [...list].sort((a, b) => a.slotIndex - b.slotIndex).map(hydrateShopOffer);
    },

    async replaceHeroShopOffers(heroId, offers) {
      const created: ShopOffer[] = offers.map((offer) => ({
        id: randomUUID(),
        heroId,
        slotIndex: offer.slotIndex,
        templateId: offer.templateId,
        itemLevel: offer.itemLevel,
        bonusStats: { ...offer.bonusStats },
        pricePilas: offer.pricePilas,
        priceChurros: offer.priceChurros,
        isPurchased: false,
      }));
      shopOffers.set(heroId, created);
      return created.map(hydrateShopOffer);
    },

    async findHeroShopOfferById(heroId, offerId) {
      const list = shopOffers.get(heroId) ?? [];
      const found = list.find((o) => o.id === offerId);
      return found ? hydrateShopOffer(found) : null;
    },

    async markShopOfferPurchased(heroId, offerId) {
      const list = shopOffers.get(heroId) ?? [];
      const found = list.find((o) => o.id === offerId);
      if (!found) {
        throw new Error(`Shop offer not found: ${offerId}`);
      }
      found.isPurchased = true;
      return hydrateShopOffer(found);
    },

    // Teams
    async findTeamById(teamId) {
      const t = teams.get(teamId);
      return t ? cloneTeam(t) : null;
    },

    async findTeamByNameCaseInsensitive(name) {
      const lower = name.toLowerCase();
      for (const t of teams.values()) {
        if (t.name.toLowerCase() === lower) return cloneTeam(t);
      }
      return null;
    },

    async listTeams(limit, offset) {
      return buildTeamRankingEntries(limit, offset);
    },

    async listTeamRankings(limit, offset) {
      return buildTeamRankingEntries(limit, offset);
    },

    async findTeamRank(teamId) {
      const sorted = [...teams.values()].sort(
        (a, b) => b.honor - a.honor || a.createdAt.localeCompare(b.createdAt),
      );
      const idx = sorted.findIndex((t) => t.id === teamId);
      return idx === -1 ? null : idx + 1;
    },

    async createTeam(input) {
      const team: Team = {
        id: randomUUID(),
        name: input.name,
        motto: input.motto,
        emblemConfig: { ...input.emblemConfig },
        leaderId: input.leaderId,
        honor: input.honor ?? INITIAL_TEAM_HONOR,
        isOpen: input.isOpen ?? true,
        treasuryPilas: 0,
        treasuryChurros: 0,
        upgradeCapacityLevel: 0,
        upgradeMissionRewardsLevel: 0,
        upgradeRegenLevel: 0,
        upgradeSkillsLevel: 0,
        createdAt: input.createdAt,
      };
      teams.set(team.id, team);
      return cloneTeam(team);
    },

    async updateTeam(teamId, patch) {
      const team = teams.get(teamId);
      if (!team) throw new Error(`Team not found: ${teamId}`);
      const updated: Team = {
        ...team,
        motto: patch.motto ?? team.motto,
        emblemConfig: patch.emblemConfig ? { ...patch.emblemConfig } : { ...team.emblemConfig },
        leaderId: patch.leaderId !== undefined ? patch.leaderId : team.leaderId,
        honor: patch.honor ?? team.honor,
        isOpen: patch.isOpen ?? team.isOpen,
        treasuryPilas: patch.treasuryPilas ?? team.treasuryPilas,
        treasuryChurros: patch.treasuryChurros ?? team.treasuryChurros,
        upgradeCapacityLevel: patch.upgradeCapacityLevel ?? team.upgradeCapacityLevel,
        upgradeMissionRewardsLevel:
          patch.upgradeMissionRewardsLevel ?? team.upgradeMissionRewardsLevel,
        upgradeRegenLevel: patch.upgradeRegenLevel ?? team.upgradeRegenLevel,
        upgradeSkillsLevel: patch.upgradeSkillsLevel ?? team.upgradeSkillsLevel,
      };
      teams.set(teamId, updated);
      return cloneTeam(updated);
    },

    async deleteTeam(teamId) {
      teams.delete(teamId);
      for (const [heroId, m] of teamMembers.entries()) {
        if (m.teamId === teamId) teamMembers.delete(heroId);
      }
      for (const [inviteId, inv] of teamInvites.entries()) {
        if (inv.teamId === teamId) teamInvites.delete(inviteId);
      }
      for (let i = teamMessages.length - 1; i >= 0; i -= 1) {
        if (teamMessages[i]?.teamId === teamId) teamMessages.splice(i, 1);
      }
      for (const [battleId, b] of teamBattles.entries()) {
        if (b.attackerTeamId === teamId || b.defenderTeamId === teamId) {
          teamBattles.delete(battleId);
          teamBattleParticipants.delete(battleId);
        }
      }
    },

    async listTeamMembers(teamId) {
      const roleOrder: Record<TeamRole, number> = { lider: 0, comandante: 1, membro: 2 };
      return [...teamMembers.values()]
        .filter((m) => m.teamId === teamId)
        .sort((a, b) => roleOrder[a.role] - roleOrder[b.role] || a.joinedAt.localeCompare(b.joinedAt))
        .map(hydrateMember);
    },

    async findTeamMemberByHeroId(heroId) {
      const raw = teamMembers.get(heroId);
      return raw ? hydrateMember(raw) : null;
    },

    async addTeamMember(input) {
      const raw = {
        teamId: input.teamId,
        heroId: input.heroId,
        role: input.role,
        joinedAt: input.joinedAt,
        donatedPilas: 0,
        donatedChurros: 0,
      };
      teamMembers.set(input.heroId, raw);
      return hydrateMember(raw);
    },

    async updateTeamMember(teamId, heroId, patch) {
      const existing = teamMembers.get(heroId);
      if (!existing || existing.teamId !== teamId) {
        throw new Error(`Team member not found: ${heroId} in ${teamId}`);
      }
      const updated = {
        ...existing,
        role: patch.role ?? existing.role,
        donatedPilas: patch.donatedPilas ?? existing.donatedPilas,
        donatedChurros: patch.donatedChurros ?? existing.donatedChurros,
      };
      teamMembers.set(heroId, updated);
      return hydrateMember(updated);
    },

    async removeTeamMember(teamId, heroId) {
      const existing = teamMembers.get(heroId);
      if (existing && existing.teamId === teamId) {
        teamMembers.delete(heroId);
      }
    },

    async listTeamInvitesForHero(heroId) {
      return [...teamInvites.values()]
        .filter((inv) => inv.invitedHeroId === heroId && inv.status === 'pending')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(hydrateInvite);
    },

    async listPendingTeamInvitesForTeam(teamId) {
      return [...teamInvites.values()]
        .filter((inv) => inv.teamId === teamId && inv.status === 'pending')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(hydrateInvite);
    },

    async findTeamInviteById(inviteId) {
      const raw = teamInvites.get(inviteId);
      return raw ? hydrateInvite(raw) : null;
    },

    async createTeamInvite(input) {
      const raw = {
        id: randomUUID(),
        teamId: input.teamId,
        invitedHeroId: input.invitedHeroId,
        invitedByHeroId: input.invitedByHeroId,
        status: 'pending' as const,
        createdAt: input.createdAt,
      };
      teamInvites.set(raw.id, raw);
      return hydrateInvite(raw);
    },

    async updateTeamInviteStatus(inviteId, status) {
      const raw = teamInvites.get(inviteId);
      if (!raw) throw new Error(`Team invite not found: ${inviteId}`);
      raw.status = status;
      return hydrateInvite(raw);
    },

    async listTeamMessages(teamId, limit) {
      return teamMessages
        .filter((m) => m.teamId === teamId)
        .slice(-limit)
        .map((m) => ({ ...m }));
    },

    async createTeamMessage(input) {
      const msg: TeamChatMessage = {
        id: randomUUID(),
        teamId: input.teamId,
        heroId: input.heroId,
        heroName: input.heroName,
        heroRole: input.heroRole,
        content: input.content,
        createdAt: input.createdAt,
      };
      teamMessages.push(msg);
      return { ...msg };
    },

    async listTeamBattlesForTeam(teamId, limit) {
      return [...teamBattles.values()]
        .filter((b) => b.attackerTeamId === teamId || b.defenderTeamId === teamId)
        .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt))
        .slice(0, limit)
        .map(hydrateBattle);
    },

    async listScheduledTeamBattlesDue(nowIso) {
      const nowMs = new Date(nowIso).getTime();
      return [...teamBattles.values()]
        .filter((b) => b.status === 'scheduled' && new Date(b.startsAt).getTime() <= nowMs)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        .map(hydrateBattle);
    },

    async findTeamBattleById(battleId) {
      const raw = teamBattles.get(battleId);
      return raw ? hydrateBattle(raw) : null;
    },

    async createTeamBattle(input) {
      const raw: Omit<TeamBattle, 'attackerTeamName' | 'defenderTeamName' | 'participants'> = {
        id: randomUUID(),
        attackerTeamId: input.attackerTeamId,
        defenderTeamId: input.defenderTeamId,
        scheduledByHeroId: input.scheduledByHeroId,
        scheduledAt: input.scheduledAt,
        startsAt: input.startsAt,
        status: 'scheduled',
        winnerTeamId: null,
        attackerHonorDelta: 0,
        defenderHonorDelta: 0,
        battleLog: null,
        resolvedAt: null,
      };
      teamBattles.set(raw.id, raw);
      teamBattleParticipants.set(raw.id, new Map());
      return hydrateBattle(raw);
    },

    async claimTeamBattleResolution(battleId, nowIso) {
      const battle = teamBattles.get(battleId);
      if (!battle || battle.status !== 'scheduled') return false;
      const claimedAt = teamBattleClaims.get(battleId);
      if (claimedAt !== undefined && Date.parse(nowIso) - claimedAt < 60_000) return false;
      teamBattleClaims.set(battleId, Date.parse(nowIso));
      return true;
    },

    async updateTeamBattle(battleId, patch) {
      const raw = teamBattles.get(battleId);
      if (!raw) throw new Error(`Team battle not found: ${battleId}`);
      const updated = {
        ...raw,
        status: patch.status ?? raw.status,
        winnerTeamId: patch.winnerTeamId !== undefined ? patch.winnerTeamId : raw.winnerTeamId,
        attackerHonorDelta: patch.attackerHonorDelta ?? raw.attackerHonorDelta,
        defenderHonorDelta: patch.defenderHonorDelta ?? raw.defenderHonorDelta,
        battleLog: patch.battleLog !== undefined ? patch.battleLog : raw.battleLog,
        resolvedAt: patch.resolvedAt !== undefined ? patch.resolvedAt : raw.resolvedAt,
      };
      teamBattles.set(battleId, updated);
      return hydrateBattle(updated);
    },

    async addTeamBattleParticipant(input) {
      let map = teamBattleParticipants.get(input.battleId);
      if (!map) {
        map = new Map();
        teamBattleParticipants.set(input.battleId, map);
      }
      map.set(input.heroId, {
        battleId: input.battleId,
        teamId: input.teamId,
        heroId: input.heroId,
        checkedInAt: input.checkedInAt,
      });
      const hero = heroes.get(input.heroId);
      return {
        battleId: input.battleId,
        teamId: input.teamId,
        heroId: input.heroId,
        heroName: hero?.name ?? 'Herói',
        heroLevel: hero?.level ?? 1,
        checkedInAt: input.checkedInAt,
      };
    },

    async removeTeamBattleParticipant(battleId, heroId) {
      teamBattleParticipants.get(battleId)?.delete(heroId);
    },

    async getDailyPatrolProgress(heroId, patrolDateBrt) {
      const key = `${heroId}:${patrolDateBrt}`;
      const existing = dailyPatrols.get(key);
      if (existing) return { ...existing };
      return {
        heroId,
        patrolDate: patrolDateBrt,
        missionsCompleted: 0,
        trainingsCompleted: 0,
        duelsCompleted: 0,
        missionsClaimed: false,
        trainingClaimed: false,
        duelsClaimed: false,
        bonusClaimed: false,
      };
    },

    async upsertDailyPatrolProgress(record) {
      const key = `${record.heroId}:${record.patrolDate}`;
      const stored: DailyPatrolRecord = { ...record };
      dailyPatrols.set(key, stored);
      return { ...stored };
    },

    async listHeroMessages(heroId, limit) {
      return heroMessages
        .filter((m) => m.heroId === heroId)
        .slice(0, limit)
        .map((m) => ({ ...m, metadata: { ...m.metadata } }));
    },

    async countUnreadHeroMessages(heroId) {
      let count = 0;
      for (const m of heroMessages) {
        if (m.heroId === heroId && !m.isRead) count += 1;
      }
      return count;
    },

    async createHeroMessage(input) {
      const msg: HeroMessage = {
        id: randomUUID(),
        heroId: input.heroId,
        kind: input.kind,
        title: input.title,
        body: input.body,
        isRead: false,
        metadata: input.metadata ? { ...input.metadata } : {},
        createdAt: input.createdAt,
      };
      heroMessages.unshift(msg);
      return { ...msg, metadata: { ...msg.metadata } };
    },

    async markHeroMessageRead(heroId, messageId) {
      const found = heroMessages.find((m) => m.heroId === heroId && m.id === messageId);
      if (!found) return null;
      found.isRead = true;
      return { ...found, metadata: { ...found.metadata } };
    },

    async markAllHeroMessagesRead(heroId) {
      for (const m of heroMessages) {
        if (m.heroId === heroId) m.isRead = true;
      }
    },

    async deleteHeroMessage(heroId, messageId) {
      const idx = heroMessages.findIndex((m) => m.heroId === heroId && m.id === messageId);
      if (idx >= 0) heroMessages.splice(idx, 1);
    },

    async markRevengeUsedOnMessages(heroId, attackerId) {
      for (const m of heroMessages) {
        if (
          m.heroId === heroId &&
          m.kind === 'duel_defense' &&
          m.metadata.attackerId === attackerId &&
          !m.metadata.revengeUsed
        ) {
          m.metadata = { ...m.metadata, revengeUsed: true };
        }
      }
    },
  };
}

/**
 * Popula 3 heróis rivais cômicos apenas no modo dev local (`npm run dev` sem Supabase),
 * garantindo que Duelos PvP e Rankings funcionem imediatamente.
 */
/**
 * Só no modo local: todo herói novo já nasce com dinheiro de sobra para testar a loja e, se
 * pedido (`npm run dev:local:60`), num nível alto para testar acompanhantes e regiões.
 */
export const DEV_WALLET = { pilas: 9999, churros: 9999 } as const;

export function withDevWallet(repo: GameRepository, level = 1): GameRepository {
  const boost = Math.round((level - 1) * 1.5);
  return {
    ...repo,
    async createHero(input) {
      const hero = await repo.createHero(input);
      const stats = {
        forca: hero.stats.forca + boost,
        resistencia: hero.stats.resistencia + boost,
        malandragem: hero.stats.malandragem + boost,
        sorte: hero.stats.sorte + boost,
      };
      return repo.updateHero(hero.id, { ...DEV_WALLET, level, stats });
    },
  };
}

export async function seedDevRivals(repo: GameRepository): Promise<void> {
  const nowIso = new Date().toISOString();
  const dailyDate = nowIso.slice(0, 10);

  const rivals = [
    {
      userId: 'dev-rival-taxa',
      name: 'Dr. Taxa Extra',
      title: 'Senhor da Conveniência',
      honor: 960,
      level: 1,
      activePoseId: 'maos_na_cintura',
      stats: { forca: 9, resistencia: 9, malandragem: 11, sorte: 10 },
      avatarConfig: {
        gender: 'masculino' as const,
        skinTone: '#e0ac69',
        hairStyle: 'espetado',
        hairColor: '#7c2d12',
        faceStyle: 'serio',
        suitPrimaryColor: '#dc2626',
        suitSecondaryColor: '#fde047',
      },
      items: ['head_mascara_panela', 'weapon_chinelo_arremesso'],
    },
    {
      userId: 'dev-rival-wifi',
      name: 'Vingador do Wi-Fi',
      title: 'Guardador do Roteador',
      honor: 1020,
      level: 2,
      activePoseId: 'bracos_cruzados',
      stats: { forca: 12, resistencia: 11, malandragem: 13, sorte: 11 },
      avatarConfig: {
        gender: 'masculino' as const,
        skinTone: '#c68642',
        hairStyle: 'curto_classico',
        hairColor: '#111827',
        faceStyle: 'confiante',
        suitPrimaryColor: '#7c3aed',
        suitSecondaryColor: '#38bdf8',
      },
      items: ['suit_uniforme_pelada', 'boots_sandalia_meia_tatica', 'cape_toalha_mesa_xadrez'],
    },
    {
      userId: 'dev-rival-fofoca',
      name: 'Dona Fofoca Cósmica',
      title: 'Radar da Rua Inteira',
      honor: 1120,
      level: 3,
      activePoseId: 'bracos_cruzados',
      stats: { forca: 14, resistencia: 15, malandragem: 14, sorte: 15 },
      avatarConfig: {
        gender: 'feminino' as const,
        skinTone: '#8d5524',
        hairStyle: 'black_power',
        hairColor: '#1f2937',
        faceStyle: 'sorriso',
        suitPrimaryColor: '#16a34a',
        suitSecondaryColor: '#facc15',
      },
      items: ['belt_pochete_feirante', 'suit_junino_remendado', 'cape_toalha_mesa_xadrez', 'weapon_chinelo_arremesso'],
    },
  ];

  for (const rival of rivals) {
    const existing = await repo.findHeroByUserId(rival.userId);
    if (existing) continue;

    const hero = await repo.createHero({
      userId: rival.userId,
      name: rival.name,
      title: rival.title,
      activePoseId: rival.activePoseId,
      avatarConfig: rival.avatarConfig,
      dailyResetDate: dailyDate,
      nowIso,
    });

    await repo.updateHero(hero.id, {
      honor: rival.honor,
      level: rival.level,
      stats: rival.stats,
    });

    await repo.unlockHeroPoses(hero.id, STARTER_POSE_IDS, nowIso);

    for (const templateId of rival.items) {
      await repo.addInventoryItem({
        heroId: hero.id,
        templateId,
        itemLevel: rival.level,
        isEquipped: true,
        isTransmog: false,
        acquiredAt: nowIso,
      });
    }
  }

  // Semeia 2 times rivais para que o Ranking de Times, Entrar em Time e Combates funcionem imediatamente no modo dev
  const existingSindicato = await repo.findTeamByNameCaseInsensitive('Sindicato da Taxa Extra');
  const taxaHero = await repo.findHeroByUserId('dev-rival-taxa');
  if (!existingSindicato && taxaHero && !taxaHero.teamId) {
    const joinedAt = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const sindicato = await repo.createTeam({
      name: 'Sindicato da Taxa Extra',
      motto: 'Se é grátis, a gente cria uma taxinha de conveniência.',
      emblemConfig: {
        shape: 'shield',
        primaryColor: '#dc2626',
        secondaryColor: '#facc15',
        icon: 'zap',
      },
      leaderId: taxaHero.id,
      honor: 980,
      isOpen: true,
      createdAt: joinedAt,
    });
    await repo.updateTeam(sindicato.id, {
      treasuryPilas: 1500,
      treasuryChurros: 4,
      upgradeCapacityLevel: 1,
    });
    await repo.addTeamMember({
      teamId: sindicato.id,
      heroId: taxaHero.id,
      role: 'lider',
      joinedAt,
    });
    await repo.updateHero(taxaHero.id, { teamId: sindicato.id });
    await repo.createTeamMessage({
      teamId: sindicato.id,
      heroId: taxaHero.id,
      heroName: taxaHero.name,
      heroRole: 'lider',
      content: 'Bem-vindos! Lembrem de doar Pilas no banco para expandir a taxa.',
      createdAt: joinedAt,
    });
  }

  const existingLiga = await repo.findTeamByNameCaseInsensitive('Liga do Wi-Fi Caído');
  const fofocaHero = await repo.findHeroByUserId('dev-rival-fofoca');
  const wifiHero = await repo.findHeroByUserId('dev-rival-wifi');
  if (!existingLiga && fofocaHero && wifiHero && !fofocaHero.teamId) {
    const joinedAt = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const liga = await repo.createTeam({
      name: 'Liga do Wi-Fi Caído',
      motto: 'A gente reinicia o roteador até o mal desistir.',
      emblemConfig: {
        shape: 'circle',
        primaryColor: '#7c3aed',
        secondaryColor: '#38bdf8',
        icon: 'trophy',
      },
      leaderId: fofocaHero.id,
      honor: 1060,
      isOpen: true,
      createdAt: joinedAt,
    });
    await repo.updateTeam(liga.id, {
      treasuryPilas: 2200,
      treasuryChurros: 6,
      upgradeMissionRewardsLevel: 1,
      upgradeRegenLevel: 1,
    });
    await repo.addTeamMember({
      teamId: liga.id,
      heroId: fofocaHero.id,
      role: 'lider',
      joinedAt,
    });
    await repo.updateHero(fofocaHero.id, { teamId: liga.id });
    if (!wifiHero.teamId) {
      await repo.addTeamMember({
        teamId: liga.id,
        heroId: wifiHero.id,
        role: 'comandante',
        joinedAt,
      });
      await repo.updateHero(wifiHero.id, { teamId: liga.id });
    }
    await repo.createTeamMessage({
      teamId: liga.id,
      heroId: fofocaHero.id,
      heroName: fofocaHero.name,
      heroRole: 'lider',
      content: 'Alguém viu a senha do roteador da vizinha? Precisamos agendar combate!',
      createdAt: joinedAt,
    });
  }
}
