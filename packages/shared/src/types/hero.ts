export type StatKey = 'forca' | 'resistencia' | 'malandragem' | 'sorte';

export type HeroGender = 'masculino' | 'feminino';

export type EyeStyle = 'classico' | 'anime' | 'determinado' | 'fofo' | 'desconfiado' | 'fechado';

export type MouthStyle = 'sorriso' | 'serio' | 'sorrisao' | 'malandro' | 'surpreso' | 'determinado';

export type EyebrowStyle = 'normal' | 'grossa' | 'arqueada' | 'brava' | 'fina' | 'unibrow';

export type NoseStyle =
  | 'classico'
  | 'batata'
  | 'pontudo'
  | 'arrebitado'
  | 'largo'
  | 'fino';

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
