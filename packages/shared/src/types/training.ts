import type { StatKey } from './hero.js';

export type TrainingStatus = 'running' | 'claimed' | 'cancelled';

export interface ActiveTraining {
  id: string;
  heroId: string;
  statTarget: StatKey;
  startedAt: string;
  endsAt: string;
  status: TrainingStatus;
}
