import { ACHIEVEMENTS } from '../constants/achievements.js';
import type {
  AchievementDefinition,
  AchievementProgress,
  AchievementsState,
  DerivedAchievementMetric,
  HeroAchievementRecord,
} from '../types/achievement.js';
import type { Hero } from '../types/hero.js';

export type DerivedMetricValues = Record<DerivedAchievementMetric, number>;

export function deriveAchievementMetrics(
  hero: Pick<Hero, 'level' | 'honor' | 'stats'>,
  unlockedPoseCount: number,
): DerivedMetricValues {
  const { forca, resistencia, malandragem, sorte } = hero.stats;
  return {
    level: hero.level,
    honor: hero.honor,
    stats_total: forca + resistencia + malandragem + sorte,
    poses_unlocked: unlockedPoseCount,
  };
}

function isDerived(metric: string, derived: DerivedMetricValues): metric is DerivedAchievementMetric {
  return metric in derived;
}

export function evaluateAchievement(
  definition: AchievementDefinition,
  record: HeroAchievementRecord | undefined,
  derived: DerivedMetricValues,
): AchievementProgress {
  const stored = record?.progress ?? 0;
  // O maior valor já visto vale: perder Honra depois não tira a conquista de ninguém
  const progress = isDerived(definition.metric, derived)
    ? Math.max(stored, derived[definition.metric])
    : stored;
  const totalTiers = definition.tiers.length;
  const claimedTier = Math.min(totalTiers, Math.max(0, record?.claimedTier ?? 0));
  const reachedTier = definition.tiers.filter((tier) => progress >= tier.target).length;
  const next = definition.tiers[claimedTier];
  const shownTarget = (next ?? definition.tiers[totalTiers - 1])?.target ?? 0;

  return {
    id: definition.id,
    category: definition.category,
    name: definition.name,
    description: definition.description.replace('{n}', shownTarget.toLocaleString('pt-BR')),
    progress,
    claimedTier,
    reachedTier,
    totalTiers,
    nextTier: next ? { number: claimedTier + 1, target: next.target, reward: next.reward } : null,
    canClaim: Boolean(next) && reachedTier > claimedTier,
  };
}

export function buildAchievementsState(
  records: readonly HeroAchievementRecord[],
  derived: DerivedMetricValues,
): AchievementsState {
  const byId = new Map(records.map((record) => [record.achievementId, record]));
  const achievements = ACHIEVEMENTS.map((definition) =>
    evaluateAchievement(definition, byId.get(definition.id), derived),
  );
  return {
    achievements,
    // Cada tier pronto conta: quem volta depois de um tempo vê quantos resgates tem à espera
    claimableCount: achievements.reduce(
      (sum, a) => sum + Math.max(0, a.reachedTier - a.claimedTier),
      0,
    ),
    unlockedTitles: getClaimedAchievementTitles(records),
  };
}

export function getClaimedAchievementTitles(records: readonly HeroAchievementRecord[]): string[] {
  return records.flatMap((record) => {
    const definition = ACHIEVEMENTS.find((a) => a.id === record.achievementId);
    return (definition?.tiers.slice(0, record.claimedTier) ?? []).flatMap((tier) =>
      tier.reward.title ? [tier.reward.title] : [],
    );
  });
}
