export type DailyPatrolTaskType = 'missions' | 'training' | 'duels';

export interface DailyPatrolRecord {
  heroId: string;
  patrolDate: string;
  missionsCompleted: number;
  trainingsCompleted: number;
  duelsCompleted: number;
  missionsClaimed: boolean;
  trainingClaimed: boolean;
  duelsClaimed: boolean;
  bonusClaimed: boolean;
}

export interface DailyPatrolTaskProgress {
  type: DailyPatrolTaskType;
  label: string;
  description: string;
  current: number;
  target: number;
  rewardPilas: number;
  rewardXp: number;
  claimed: boolean;
  canClaim: boolean;
}

export interface DailyPatrolState {
  dateBrt: string;
  streak: number;
  bestStreak: number;
  tasks: DailyPatrolTaskProgress[];
  allTasksCompleted: boolean;
  bonusClaimed: boolean;
  canClaimBonus: boolean;
  bonusPilas: number;
  bonusChurros: number;
  bonusXp: number;
  claimableCount: number;
}

export type HeroMessageKind = 'duel_defense' | 'team_invite' | 'team_battle' | 'system';

export interface HeroMessage {
  id: string;
  heroId: string;
  kind: HeroMessageKind;
  title: string;
  body: string;
  isRead: boolean;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface HeroPoseCatalogItem {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  riveStateName: string;
  unlockSource: 'starter' | 'shop';
  costPilas: number;
  costChurros: number;
}
