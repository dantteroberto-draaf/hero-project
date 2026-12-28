import {
  buildDailyPatrolState,
  getBrtDateString,
  type DailyPatrolState,
  type DailyPatrolTaskType,
  type Hero,
} from '@hero/shared';
import type { GameRepository } from '../../db/repository.js';

export async function recordPatrolActivity(
  repo: GameRepository,
  heroId: string,
  taskType: DailyPatrolTaskType,
  now: Date,
): Promise<void> {
  const todayBrt = getBrtDateString(now);
  const current = await repo.getDailyPatrolProgress(heroId, todayBrt);

  const next = { ...current };
  if (taskType === 'missions') next.missionsCompleted += 1;
  else if (taskType === 'training') next.trainingsCompleted += 1;
  else if (taskType === 'duels') next.duelsCompleted += 1;

  await repo.upsertDailyPatrolProgress(next);
}

export async function loadHeroDailyPatrolState(
  repo: GameRepository,
  hero: Hero,
  now: Date,
): Promise<DailyPatrolState> {
  const todayBrt = getBrtDateString(now);
  const record = await repo.getDailyPatrolProgress(hero.id, todayBrt);
  return buildDailyPatrolState(
    record,
    {
      streak: hero.patrolStreak,
      bestStreak: hero.patrolBestStreak,
      lastCompletedDate: hero.patrolLastCompletedDate,
    },
    todayBrt,
  );
}
