export type StatKey = 'forca' | 'resistencia' | 'malandragem' | 'sorte';

export interface HeroStats {
  forca: number;
  resistencia: number;
  malandragem: number;
  sorte: number;
}

export interface AvatarConfig {
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  faceStyle: string;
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
