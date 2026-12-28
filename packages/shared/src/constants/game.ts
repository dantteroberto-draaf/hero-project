import type { BoosterCatalogEntry, BoosterType } from '../types/booster.js';
import type { HeroStats, StatKey } from '../types/hero.js';
import type { EquipmentSlot, ItemRarity } from '../types/item.js';

export const GAME_VIEWPORT = {
  width: 1280,
  height: 720,
  aspectRatio: '16 / 9',
  orientation: 'landscape' as const,
};

export const MAX_ENERGY = 100;
export const ENERGY_REGEN_INTERVAL_SECONDS = 360; // 1 energia a cada 6 min (10/hora)

export const MAX_COURAGE = 100;
export const DUEL_COURAGE_COST = 20;
export const COURAGE_REGEN_INTERVAL_SECONDS = 300; // 1 coragem a cada 5 min

export const MAX_DAILY_ENERGY_REFILLS = 2;
export const MAX_DAILY_COURAGE_REFILLS = 2;
export const MAX_DAILY_TRAINING_UNITS = 10;
export const MAX_TRAINING_ENERGY = 10;
export const TRAINING_ENERGY_COST = 1;
export const SHOP_OFFER_COUNT = 9;
export const SHOP_REFRESH_CHURROS_COST = 2;
export const SHOP_CHURROS_TO_PILAS_EQUIVALENT = 80;
export const SELL_PRICE_MIN_RATIO = 0.6;
export const SELL_PRICE_MAX_RATIO = 0.8;
export const BRT_TIMEZONE = 'America/Sao_Paulo';

export const SPECIAL_EFFECT_LABELS_PT: Readonly<
  Record<string, { name: string; description: string }>
> = {
  bonus_damage_25pct: {
    name: 'Golpe Poderoso',
    description: 'Na Sorte, causa +25% de dano extra no turno.',
  },
  crit_burn: {
    name: 'Queimada de Respeito',
    description: 'Na Sorte, incendeia o golpe causando +25% de dano extra.',
  },
  armor_pierce: {
    name: 'Fura-Defesa',
    description: 'Na Sorte, ignora 40% da mitigação de Resistência do oponente.',
  },
  heal_8pct: {
    name: 'Respiro Heroico',
    description: 'Na Sorte, recupera 8% do seu HP máximo durante o combate.',
  },
  shield_mitigation: {
    name: 'Postura Blindada',
    description: 'Na Sorte, recupera 5% do HP máximo e causa +10% de dano.',
  },
};

export const INITIAL_HERO_LEVEL = 1;
export const INITIAL_HERO_HONOR = 1000;
export const INITIAL_HERO_STATS: Readonly<HeroStats> = {
  forca: 10,
  resistencia: 10,
  malandragem: 10,
  sorte: 10,
};

export const COMBAT_MAX_TURNS = 25;
export const COMBAT_CRIT_MULTIPLIER = 1.6;
export const COMBAT_RELATIVE_SMOOTHING = 50;
export const ELO_K_FACTOR = 24;
export const REVENGE_WINDOW_HOURS = 24;
export const REVENGE_BONUS_MULTIPLIER = 1.25;

export const BOOSTER_DURATION_DAYS = 7;

export const BOOSTER_TYPES: readonly BoosterType[] = ['skills', 'courage', 'energy'] as const;

export const BOOSTER_LABELS_PT: Readonly<Record<BoosterType, string>> = {
  skills: 'Energético de Habilidades',
  courage: 'Energético de Coragem',
  energy: 'Energético de Energia',
};

export const BOOSTER_CATALOG: readonly BoosterCatalogEntry[] = [
  {
    boosterType: 'skills',
    tier: 1,
    label: 'Café Coado +10%',
    bonusPercent: 10,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 350,
  },
  {
    boosterType: 'skills',
    tier: 2,
    label: 'Guaraná Duplo +15%',
    bonusPercent: 15,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 900,
  },
  {
    boosterType: 'skills',
    tier: 3,
    label: 'Açaí Turbo +20%',
    bonusPercent: 20,
    currency: 'churros',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 12,
  },
  {
    boosterType: 'courage',
    tier: 1,
    label: 'Água de Coco +10%',
    bonusPercent: 10,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 250,
  },
  {
    boosterType: 'courage',
    tier: 2,
    label: 'Caldo de Cana +15%',
    bonusPercent: 15,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 700,
  },
  {
    boosterType: 'courage',
    tier: 3,
    label: 'Catuaba Heroica +20%',
    bonusPercent: 20,
    currency: 'churros',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 10,
  },
  {
    boosterType: 'energy',
    tier: 1,
    label: 'Mate Gelado +10%',
    bonusPercent: 10,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 250,
  },
  {
    boosterType: 'energy',
    tier: 2,
    label: 'Energia de Padaria +15%',
    bonusPercent: 15,
    currency: 'pilas',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 700,
  },
  {
    boosterType: 'energy',
    tier: 3,
    label: 'Expresso do Bairro +20%',
    bonusPercent: 20,
    currency: 'churros',
    durationDays: BOOSTER_DURATION_DAYS,
    cost: 10,
  },
] as const;

export const EQUIPMENT_SLOTS: readonly EquipmentSlot[] = [
  'head',
  'cape',
  'suit',
  'weapon',
  'belt',
  'boots',
] as const;

export const EQUIPMENT_SLOT_LABELS_PT: Readonly<Record<EquipmentSlot, string>> = {
  head: 'Cabeça / Máscara',
  cape: 'Capa',
  suit: 'Traje',
  weapon: 'Arma / Acessório',
  belt: 'Cinto',
  boots: 'Botas',
};

export const ITEM_RARITIES: readonly ItemRarity[] = [
  'comum',
  'raro',
  'epico',
  'lendario',
] as const;

export const ITEM_RARITY_LABELS_PT: Readonly<Record<ItemRarity, string>> = {
  comum: 'Comum',
  raro: 'Raro',
  epico: 'Épico',
  lendario: 'Lendário',
};

export const STAT_KEYS: readonly StatKey[] = [
  'forca',
  'resistencia',
  'malandragem',
  'sorte',
] as const;

export const STAT_LABELS_PT: Readonly<Record<StatKey, string>> = {
  forca: 'Força',
  resistencia: 'Resistência',
  malandragem: 'Malandragem',
  sorte: 'Sorte',
};

export interface RegionDefinition {
  id: string;
  name: string;
  unlockLevel: number;
  subtitle: string;
  mapImage: string | null;
  itemPowerBonus: number;
}

export const REGIONS: readonly RegionDefinition[] = [
  {
    id: 'suburbio_tranquilo',
    name: 'Subúrbio Tranquilo',
    unlockLevel: 1,
    subtitle: 'Onde todo herói começa defendendo a fila da lotérica.',
    mapImage: '/regions/suburbio_tranquilo.png',
    itemPowerBonus: 0,
  },
  {
    id: 'centro_caotico',
    name: 'Centro Caótico',
    unlockLevel: 10,
    subtitle: 'Trânsito travado, camelôs cósmicos e boletos voadores.',
    mapImage: '/regions/centro_caotico.png',
    itemPowerBonus: 10,
  },
  {
    id: 'litoral_turistico',
    name: 'Litoral Turístico',
    unlockLevel: 20,
    subtitle: 'Farofeiros heroicos contra preços abusivos de quiosque.',
    mapImage: '/regions/litoral_turistico.png',
    itemPowerBonus: 20,
  },
  {
    id: 'sertao_escaldante',
    name: 'Sertão Escaldante',
    unlockLevel: 30,
    subtitle: 'Sol de rachar e lendas lendárias do interior brasileiro.',
    mapImage: '/regions/sertao_escaldante.png',
    itemPowerBonus: 30,
  },
  {
    id: 'mata_fechada',
    name: 'Mata Fechada',
    unlockLevel: 40,
    subtitle: 'Território ancestral dos maiores vilões folclóricos.',
    mapImage: '/regions/mata_fechada.png',
    itemPowerBonus: 40,
  },
  {
    id: 'capital_cosmica',
    name: 'Brasília Cósmica',
    unlockLevel: 50,
    subtitle: 'O ápice burocrático e interdimensional da justiça!',
    mapImage: '/regions/capital_cosmica.png',
    itemPowerBonus: 50,
  },
] as const;

import type { TeamRole, TeamUpgradeType } from '../types/team.js';

export const TEAM_CREATION_COST_PILAS = 1000;
export const INITIAL_TEAM_HONOR = 1000;
export const TEAM_BASE_CAPACITY = 15;
export const TEAM_CAPACITY_PER_LEVEL = 2;
export const TEAM_MISSION_REWARDS_PERCENT_PER_LEVEL = 5;
export const TEAM_REGEN_PERCENT_PER_LEVEL = 5;
export const TEAM_SKILLS_BASE_PERCENT_PER_LEVEL = 2;
export const TEAM_MAX_UPGRADE_LEVEL = 10;
export const TEAM_ELO_K_FACTOR = 32;
/** Depois de ser atacado, o time fica protegido por este tempo. */
export const TEAM_BATTLE_PROTECTION_MINUTES = 30;

export const TEAM_ROLE_LABELS_PT: Readonly<Record<TeamRole, string>> = {
  lider: 'Líder',
  comandante: 'Comandante',
  membro: 'Membro',
};

export interface TeamUpgradeMetadata {
  type: TeamUpgradeType;
  label: string;
  description: string;
  basePilas: number;
  baseChurros: number;
  unitLabel: string;
  perLevel: number;
}

export const TEAM_UPGRADE_TYPES: readonly TeamUpgradeType[] = [
  'capacity',
  'mission_rewards',
  'regen',
  'skills',
] as const;

export const TEAM_UPGRADE_METADATA: Readonly<Record<TeamUpgradeType, TeamUpgradeMetadata>> = {
  capacity: {
    type: 'capacity',
    label: 'Expansão de Quartel',
    description: 'Aumenta o limite máximo de integrantes do time (+2 vagas por nível).',
    basePilas: 600,
    baseChurros: 2,
    unitLabel: 'vagas',
    perLevel: TEAM_CAPACITY_PER_LEVEL,
  },
  mission_rewards: {
    type: 'mission_rewards',
    label: 'Central de Contratos',
    description: 'Aumenta o XP e os Pilas ganhos em missões (+5% por nível).',
    basePilas: 800,
    baseChurros: 2,
    unitLabel: '%',
    perLevel: TEAM_MISSION_REWARDS_PERCENT_PER_LEVEL,
  },
  regen: {
    type: 'regen',
    label: 'Cafeteira Industrial',
    description: 'Acelera a recuperação de Energia e Coragem (+5% por nível).',
    basePilas: 900,
    baseChurros: 2,
    unitLabel: '%',
    perLevel: TEAM_REGEN_PERCENT_PER_LEVEL,
  },
  skills: {
    type: 'skills',
    label: 'Sala de Treino do Time',
    description: 'Bônus percentual sobre os atributos BASE do herói (+2% por nível).',
    basePilas: 1100,
    baseChurros: 2,
    unitLabel: '%',
    perLevel: TEAM_SKILLS_BASE_PERCENT_PER_LEVEL,
  },
};

export function getRegionById(regionId: string): RegionDefinition | undefined {
  return REGIONS.find((region) => region.id === regionId);
}

export function getRegionUnlockLevel(regionId: string): number {
  return getRegionById(regionId)?.unlockLevel ?? 1;
}

import type { DailyPatrolTaskType, HeroPoseCatalogItem } from '../types/phase2.js';

export const HERO_POSE_CATALOG: readonly HeroPoseCatalogItem[] = [
  {
    id: 'maos_na_cintura',
    name: 'Mãos na Cintura Clássica',
    shortLabel: 'Cintura',
    description: 'Postura firme de herói de bairro pronto para salvar o domingo.',
    riveStateName: 'pose_hands_on_hips',
    unlockSource: 'starter',
    costPilas: 0,
    costChurros: 0,
  },
  {
    id: 'bracos_cruzados',
    name: 'Braços Cruzados',
    shortLabel: 'Cruzados',
    description: 'Aquele olhar de quem não cai em conversa fiada de vilão.',
    riveStateName: 'pose_arms_crossed',
    unlockSource: 'starter',
    costPilas: 0,
    costChurros: 0,
  },
  {
    id: 'postura_lateral',
    name: 'Postura Clássica 3/4',
    shortLabel: 'Clássica',
    description: 'Braços relaxados e corpo de ladinho, igual foto de RG que deu certo.',
    riveStateName: 'pose_classic_three_quarter',
    unlockSource: 'starter',
    costPilas: 0,
    costChurros: 0,
  },
  {
    id: 'pouso_heroi',
    name: 'Pouso de Herói',
    shortLabel: 'Pouso',
    description: 'Aterrissagem dramática direto na laje — cuidado com o joelho!',
    riveStateName: 'pose_hero_landing',
    unlockSource: 'shop',
    costPilas: 400,
    costChurros: 0,
  },
  {
    id: 'postura_poder',
    name: 'Postura de Poder',
    shortLabel: 'Poder',
    description: 'Peito estufado e queixo erguido pronto para encarar qualquer boleto.',
    riveStateName: 'pose_power_stance',
    unlockSource: 'shop',
    costPilas: 500,
    costChurros: 0,
  },
  {
    id: 'punho_erguido',
    name: 'Punho Erguido',
    shortLabel: 'Punho',
    description: 'Punho fechado erguido na altura do ombro: respeito imediato no bairro.',
    riveStateName: 'pose_raised_fist',
    unlockSource: 'shop',
    costPilas: 650,
    costChurros: 0,
  },
  {
    id: 'disparo_teia',
    name: 'Lançador Urbano',
    shortLabel: 'Lançador',
    description: 'Base aberta, braço estendido e mira travada no perigo mais próximo.',
    riveStateName: 'pose_web_shooter',
    unlockSource: 'shop',
    costPilas: 800,
    costChurros: 0,
  },
  {
    id: 'levitacao_heroica',
    name: 'Levitação Heroica',
    shortLabel: 'Levitação',
    description: 'Flutuando acima do trânsito e dos problemas do condomínio.',
    riveStateName: 'pose_heroic_levitation',
    unlockSource: 'shop',
    costPilas: 0,
    costChurros: 5,
  },
] as const;

/** Poses gratuitas, liberadas desde a criação do herói. */
export const STARTER_POSE_IDS: readonly string[] = HERO_POSE_CATALOG.filter(
  (pose) => pose.unlockSource === 'starter',
).map((pose) => pose.id);

export const HERO_COMIC_TITLES: readonly string[] = [
  'Terror do Boleto',
  'Defensor do Churrasco',
  'Vingador da Fila',
  'Lenda do Wi-Fi',
  'Guardião da Pamonha',
  'Mestre da Gambiarra',
  'Terror do Juro Composto',
  'Flagelo do Motoboy Atrasado',
  'Paladino do Pão de Queijo',
  'Sentinela do Ventilador',
  'Campeão da Lotérica',
  'Ameaça do Condomínio',
] as const;

export interface DailyPatrolTaskConfig {
  type: DailyPatrolTaskType;
  label: string;
  description: string;
  target: number;
  rewardPilas: number;
  rewardXp: number;
}

export const DAILY_PATROL_TASKS_CONFIG: readonly DailyPatrolTaskConfig[] = [
  {
    type: 'missions',
    label: 'Ronda no Bairro',
    description: 'Conclua 2 missões hoje.',
    target: 2,
    rewardPilas: 80,
    rewardXp: 40,
  },
  {
    type: 'training',
    label: 'Suor na Academia',
    description: 'Finalize 1 sessão de treino hoje.',
    target: 1,
    rewardPilas: 60,
    rewardXp: 35,
  },
  {
    type: 'duels',
    label: 'Justiça na Arena',
    description: 'Participe de 1 duelo hoje.',
    target: 1,
    rewardPilas: 90,
    rewardXp: 45,
  },
] as const;

export const DAILY_PATROL_BASE_BONUS = {
  pilas: 150,
  churros: 2,
  xp: 80,
} as const;

export const DAILY_PATROL_STREAK_STEP_PCT = 15;
export const DAILY_PATROL_STREAK_MAX_PCT = 75;

import type {
  BeardStyle,
  EarStyle,
  EyeStyle,
  EyebrowStyle,
  FaceShape,
  MouthStyle,
  NoseStyle,
} from '../types/hero.js';

export interface AvatarOption<T extends string = string> {
  id: T;
  label: string;
}

export interface AvatarHairOption extends AvatarOption<string> {
  category: 'classic' | 'anime';
}

export const AVATAR_EYE_STYLES: readonly AvatarOption<EyeStyle>[] = [
  { id: 'classico', label: 'Clássico' },
  { id: 'anime', label: 'Anime' },
  { id: 'determinado', label: 'Determinado' },
  { id: 'fofo', label: 'Fofo' },
  { id: 'desconfiado', label: 'Malandro' },
  { id: 'fechado', label: 'Zen ^ ^' },
  { id: 'vesgo', label: 'Vesgo' },
  { id: 'arregalado', label: 'Arregalado' },
  { id: 'sono', label: 'Sono' },
  { id: 'estrela', label: 'Estrela' },
  { id: 'piscadinha', label: 'Piscadinha' },
] as const;

export const AVATAR_MOUTH_STYLES: readonly AvatarOption<MouthStyle>[] = [
  { id: 'sorriso', label: 'Sorriso' },
  { id: 'serio', label: 'Sério' },
  { id: 'sorrisao', label: 'Sorrisão' },
  { id: 'malandro', label: 'De Canto' },
  { id: 'surpreso', label: 'Empolgado' },
  { id: 'determinado', label: 'Brabo' },
  { id: 'lingua_fora', label: 'Língua de Fora' },
  { id: 'dente_faltando', label: 'Banguela' },
  { id: 'grito', label: 'Grito de Gol' },
  { id: 'biquinho', label: 'Biquinho' },
  { id: 'palito', label: 'Palito no Canto' },
] as const;

export const AVATAR_EYEBROW_STYLES: readonly AvatarOption<EyebrowStyle>[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'grossa', label: 'Grossa' },
  { id: 'arqueada', label: 'Arqueada' },
  { id: 'brava', label: 'Shonen' },
  { id: 'fina', label: 'Fina' },
  { id: 'unibrow', label: 'Monocelha' },
] as const;

export const AVATAR_NOSE_STYLES: readonly AvatarOption<NoseStyle>[] = [
  { id: 'classico', label: 'Clássico' },
  { id: 'batata', label: 'Batata' },
  { id: 'pontudo', label: 'Pontudo' },
  { id: 'arrebitado', label: 'Arrebitado' },
  { id: 'largo', label: 'Largo' },
  { id: 'fino', label: 'Fino' },
  { id: 'gancho', label: 'Gancho' },
  { id: 'porquinho', label: 'Porquinho' },
  { id: 'comprido', label: 'Comprido' },
  { id: 'bolinha', label: 'Bolinha' },
] as const;

export const AVATAR_EAR_STYLES: readonly AvatarOption<EarStyle>[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'abano', label: 'Abano' },
  { id: 'pontuda', label: 'Pontuda' },
  { id: 'pequena', label: 'Pequena' },
  { id: 'brinco_argola', label: 'Argola' },
  { id: 'alargador', label: 'Alargador' },
] as const;

export const AVATAR_BEARD_STYLES: readonly AvatarOption<BeardStyle>[] = [
  { id: 'nenhuma', label: 'Sem Barba' },
  { id: 'bigode_fino', label: 'Bigode Fino' },
  { id: 'bigode_cheio', label: 'Bigodão' },
  { id: 'cavanhaque', label: 'Cavanhaque' },
  { id: 'barba_por_fazer', label: 'Por Fazer' },
  { id: 'barba_lenhador', label: 'Lenhador' },
  { id: 'barba_longa', label: 'Barbona' },
  { id: 'costeletas', label: 'Costeletas' },
] as const;

export const AVATAR_FACE_SHAPES: readonly AvatarOption<FaceShape>[] = [
  { id: 'oval', label: 'Oval' },
  { id: 'quadrado', label: 'Quadrado' },
  { id: 'redondo', label: 'Redondo' },
  { id: 'afilado', label: 'Afilado' },
  { id: 'coracao', label: 'Coração' },
] as const;

export const AVATAR_HAIR_STYLES: readonly AvatarHairOption[] = [
  { id: 'curto_classico', label: 'Clássico', category: 'classic' },
  { id: 'espetado', label: 'Espetado', category: 'classic' },
  { id: 'black_power', label: 'Black Power', category: 'classic' },
  { id: 'longo_ondulado', label: 'Longo', category: 'classic' },
  { id: 'rabo_de_cavalo', label: 'Rabo de Cavalo', category: 'classic' },
  { id: 'careca', label: 'Careca (Saitama)', category: 'classic' },
  { id: 'moicano', label: 'Moicano Punk', category: 'classic' },
  { id: 'topete_elvis', label: 'Topete Gigante', category: 'classic' },
  { id: 'franja_emo', label: 'Franja Rebelde', category: 'classic' },
  { id: 'maria_chiquinha', label: 'Maria-Chiquinha', category: 'classic' },
  { id: 'dreads', label: 'Dreadlocks', category: 'classic' },
  { id: 'calvo_lateral', label: 'Calvo Raiz', category: 'classic' },
  { id: 'anime_goku', label: 'Ventania', category: 'anime' },
  { id: 'anime_sasuke', label: 'Ronin', category: 'anime' },
  { id: 'anime_naruto', label: 'Cometa', category: 'anime' },
  { id: 'anime_sakura', label: 'Boneca', category: 'anime' },
  { id: 'anime_meliodas', label: 'Lobo', category: 'anime' },
] as const;

export const AVATAR_HAIR_COLORS: readonly string[] = [
  '#1f2937',
  '#7c2d12',
  '#eab308',
  '#dc2626',
  '#2563eb',
  '#ec4899',
  '#e2e8f0',
  '#16a34a',
] as const;
