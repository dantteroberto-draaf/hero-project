import { randomUUID } from 'node:crypto';
import {
  INITIAL_HERO_HONOR,
  INITIAL_HERO_LEVEL,
  INITIAL_HERO_STATS,
  MAX_COURAGE,
  MAX_ENERGY,
  MAX_TRAINING_ENERGY,
  type ActiveMission,
  type ActiveTraining,
  type DuelRecord,
  type Hero,
  type HeroBooster,
  type HeroInventoryItem,
  type ItemTemplate,
  type MissionTemplate,
  type Pose,
  type ShopOffer,
} from '@hero/shared';
import type {
  GameRepository,
  PlayerRankingEntry,
  PublicHeroSummary,
} from './repository.js';

const DEFAULT_POSES: Pose[] = [
  {
    id: 'maos_na_cintura',
    name: 'Mãos na Cintura Clássica',
    riveStateName: 'pose_hands_on_hips',
    unlockSource: 'starter',
  },
  {
    id: 'bracos_cruzados',
    name: 'Braços Cruzados',
    riveStateName: 'pose_arms_crossed',
    unlockSource: 'starter',
  },
  {
    id: 'pouso_heroi',
    name: 'Pouso de Herói',
    riveStateName: 'pose_hero_landing',
    unlockSource: 'shop',
  },
];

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

const DEFAULT_ITEMS: ItemTemplate[] = [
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
  // CHEST (3)
  {
    id: 'chest_regata_canelada_justica',
    name: 'Regata Canelada da Justiça',
    flavorText: 'Clássico absoluto do domingo brasileiro.',
    slot: 'chest',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'chest_regata_canelada_justica',
    baseForca: 2,
    baseResistencia: 3,
    baseMalandragem: 0,
    baseSorte: 0,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'chest_colete_flanelinha_vip',
    name: 'Colete Refletivo de Elite',
    flavorText: 'Cega os inimigos sob qualquer poste de iluminação.',
    slot: 'chest',
    rarity: 'raro',
    minLevel: 2,
    assetKey: 'chest_colete_flanelinha_vip',
    baseForca: 2,
    baseResistencia: 5,
    baseMalandragem: 2,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'shield_mitigation',
  },
  {
    id: 'chest_armadura_pote_sorvete',
    name: 'Peitoral de Potes de Sorvete',
    flavorText: 'Você abre esperando chocolate e só encontra proteção máxima.',
    slot: 'chest',
    rarity: 'epico',
    minLevel: 4,
    assetKey: 'chest_armadura_pote_sorvete',
    baseForca: 4,
    baseResistencia: 8,
    baseMalandragem: 2,
    baseSorte: 3,
    weaponDamage: 0,
    specialEffectKey: 'heal_8pct',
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
  // LEGS (2)
  {
    id: 'legs_bermuda_tactel_bolsos',
    name: 'Bermuda Tactel com 9 Bolsos',
    flavorText: 'Cabe celular, chaves e estratégia.',
    slot: 'legs',
    rarity: 'comum',
    minLevel: 1,
    assetKey: 'legs_bermuda_tactel_bolsos',
    baseForca: 0,
    baseResistencia: 2,
    baseMalandragem: 2,
    baseSorte: 1,
    weaponDamage: 0,
    specialEffectKey: null,
  },
  {
    id: 'legs_calca_cinto_fivela',
    name: 'Cinto de Fivela Dourada',
    flavorText: 'Aumenta a firmeza da postura em reuniões de condomínio.',
    slot: 'legs',
    rarity: 'raro',
    minLevel: 3,
    assetKey: 'legs_calca_cinto_fivela',
    baseForca: 3,
    baseResistencia: 4,
    baseMalandragem: 2,
    baseSorte: 2,
    weaponDamage: 0,
    specialEffectKey: 'armor_pierce',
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

  return {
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
        stats: {
          forca: patch.stats?.forca ?? hero.stats.forca,
          resistencia: patch.stats?.resistencia ?? hero.stats.resistencia,
          malandragem: patch.stats?.malandragem ?? hero.stats.malandragem,
          sorte: patch.stats?.sorte ?? hero.stats.sorte,
        },
        activePoseId: patch.activePoseId ?? hero.activePoseId,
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
  };
}

/**
 * Popula 3 heróis rivais cômicos apenas no modo dev local (`npm run dev` sem Supabase),
 * garantindo que Duelos PvP e Rankings funcionem imediatamente.
 */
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
        skinTone: '#c68642',
        hairStyle: 'curto_classico',
        hairColor: '#111827',
        faceStyle: 'confiante',
        suitPrimaryColor: '#7c3aed',
        suitSecondaryColor: '#38bdf8',
      },
      items: ['chest_regata_canelada_justica', 'boots_sandalia_meia_tatica', 'cape_toalha_mesa_xadrez'],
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
        skinTone: '#8d5524',
        hairStyle: 'black_power',
        hairColor: '#1f2937',
        faceStyle: 'sorriso',
        suitPrimaryColor: '#16a34a',
        suitSecondaryColor: '#facc15',
      },
      items: ['legs_bermuda_tactel_bolsos', 'cape_toalha_mesa_xadrez', 'weapon_chinelo_arremesso'],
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

    await repo.unlockHeroPoses(hero.id, ['maos_na_cintura', 'bracos_cruzados'], nowIso);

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
}
