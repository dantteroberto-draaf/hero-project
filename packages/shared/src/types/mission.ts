export type MissionType = 'timed' | 'combat';

export type MissionStatus = 'running' | 'claimed' | 'cancelled';

export interface EnemyConfig {
  name: string;
  title: string;
  level: number;
  forca: number;
  resistencia: number;
  malandragem: number;
  sorte: number;
  weaponDamage: number;
  assetKey: string;
}

export interface MissionTemplate {
  id: string;
  regionId: string;
  regionName: string;
  title: string;
  description: string;
  type: MissionType;
  energyCost: number;
  durationSeconds: number;
  minLevel: number;
  baseXp: number;
  basePilas: number;
  dropChance: number;
  enemyConfig: EnemyConfig | null;
}

export interface MissionRewardPreview {
  xp: number;
  pilas: number;
  possibleDropRarity?: 'comum' | 'raro' | 'epico' | 'lendario';
}

export interface ActiveMission {
  id: string;
  heroId: string;
  templateId: string;
  startedAt: string;
  endsAt: string;
  status: MissionStatus;
  rewardPreview: MissionRewardPreview;
}
