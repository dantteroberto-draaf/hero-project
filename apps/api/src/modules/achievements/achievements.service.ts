import {
  ACHIEVEMENTS,
  buildAchievementsState,
  deriveAchievementMetrics,
  type AchievementsState,
  type CountedAchievementMetric,
  type Hero,
} from '@hero/shared';
import type { GameRepository } from '../../db/repository.js';

/** Soma as métricas de uma ação nas conquistas que dependem delas. */
export async function recordAchievements(
  repo: GameRepository,
  heroId: string,
  metrics: Partial<Record<CountedAchievementMetric, number>>,
): Promise<void> {
  const increments = ACHIEVEMENTS.flatMap(({ id, metric }) => {
    const amount = metrics[metric as CountedAchievementMetric] ?? 0;
    return amount > 0 ? [{ achievementId: id, amount }] : [];
  });
  if (increments.length > 0) await repo.addHeroAchievementProgress(heroId, increments);
}

export async function loadAchievementsState(
  repo: GameRepository,
  hero: Hero,
): Promise<AchievementsState> {
  const [records, poseIds] = await Promise.all([
    repo.listHeroAchievements(hero.id),
    repo.listHeroPoseIds(hero.id),
  ]);
  return buildAchievementsState(records, deriveAchievementMetrics(hero, poseIds.length));
}
