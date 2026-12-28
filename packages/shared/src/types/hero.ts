export type StatKey = 'forca' | 'resistencia' | 'malandragem' | 'sorte';

export type HeroGender = 'masculino' | 'feminino';

export type EyeStyle =
  | 'classico'
  | 'anime'
  | 'determinado'
  | 'fofo'
  | 'desconfiado'
  | 'fechado'
  | 'vesgo'
  | 'arregalado'
  | 'sono'
  | 'estrela'
  | 'piscadinha';

export type MouthStyle =
  | 'sorriso'
  | 'serio'
  | 'sorrisao'
  | 'malandro'
  | 'surpreso'
  | 'determinado'
  | 'lingua_fora'
  | 'dente_faltando'
  | 'grito'
  | 'biquinho'
  | 'palito';

export type EyebrowStyle = 'normal' | 'grossa' | 'arqueada' | 'brava' | 'fina' | 'unibrow';

export type NoseStyle =
  | 'classico'
  | 'batata'
  | 'pontudo'
  | 'arrebitado'
  | 'largo'
  | 'fino'
  | 'gancho'
  | 'porquinho'
  | 'comprido'
  | 'bolinha';

export type EarStyle =
  | 'normal'
  | 'abano'
  | 'pontuda'
  | 'pequena'
  | 'brinco_argola'
  | 'alargador';

export type BeardStyle =
  | 'nenhuma'
  | 'bigode_fino'
  | 'bigode_cheio'
  | 'cavanhaque'
  | 'barba_por_fazer'
  | 'barba_lenhador'
  | 'barba_longa'
  | 'costeletas';

export type FaceShape = 'oval' | 'quadrado' | 'redondo' | 'afilado' | 'coracao';

export interface HeroStats {
  forca: number;
  resistencia: number;
  malandragem: number;
  sorte: number;
}

export interface AvatarConfig {
  gender?: HeroGender;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  faceStyle: string;
  eyeStyle?: EyeStyle;
  mouthStyle?: MouthStyle;
  eyebrowStyle?: EyebrowStyle;
  noseStyle?: NoseStyle;
  faceShape?: FaceShape;
  earStyle?: EarStyle;
  beardStyle?: BeardStyle;
  showWeapon?: boolean;
  suitPrimaryColor: string;
  suitSecondaryColor: string;
}

export interface Pose {
  id: string;
  name: string;
  riveStateName: string;
  unlockSource: string;
}

export interface HeroPose {
  heroId: string;
  poseId: string;
  unlockedAt: string;
}

export interface Hero {
  id: string;
  userId: string;
  name: string;
  title: string;
  bio: string;
  level: number;
  xp: number;
  pilas: number;
  churros: number;
  honor: number;
  energy: number;
  energyUpdatedAt: string;
  dailyEnergyRefills: number;
  courage: number;
  courageUpdatedAt: string;
  dailyCourageRefills: number;
  dailyRefillsResetAt: string;
  dailyTrainingUsed: number;
  dailyTrainingResetAt: string;
  trainingEnergy: number;
  shopFreeRefreshUsedAt: string | null;
  patrolStreak: number;
  patrolBestStreak: number;
  patrolLastCompletedDate: string | null;
  stats: HeroStats;
  activePoseId: string;
  avatarConfig: AvatarConfig;
  teamId: string | null;
}

export interface CreateHeroInput {
  name: string;
  title?: string;
  activePoseId?: string;
  avatarConfig: AvatarConfig;
}

export interface UpdateHeroAppearanceInput {
  title?: string;
  bio?: string;
  avatarConfig?: Partial<AvatarConfig>;
}
