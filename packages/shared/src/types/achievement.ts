import type { HeroStats } from './hero.js';

export type AchievementCategoryId =
  | 'heroi_treino'
  | 'missoes'
  | 'duelos_honra'
  | 'economia_loja'
  | 'times_social'
  | 'acompanhantes';

/** Lidas direto do herói: valem também para quem já jogava antes das conquistas. */
export type DerivedAchievementMetric = 'level' | 'stats_total' | 'poses_unlocked' | 'honor';

/** Contadas pelo servidor a cada ação. */
export type CountedAchievementMetric =
  | 'trainings_completed'
  | 'missions_completed'
  | 'combat_missions_won'
  | 'items_dropped'
  | 'patrol_bonuses'
  | 'duels_fought'
  | 'duels_won'
  | 'revenges_won'
  | 'items_bought'
  | 'items_sold'
  | 'pilas_spent'
  | 'team_battles_fought'
  | 'team_battles_won'
  | 'pilas_donated'
  | 'pets_adopted'
  | 'battles_with_pet';

export type AchievementMetric = DerivedAchievementMetric | CountedAchievementMetric;

export interface AchievementReward {
  pilas?: number;
  xp?: number;
  churros?: number;
  /** Pontos somados aos atributos base. */
  stats?: Partial<HeroStats>;
  /** Título cômico que só esta conquista libera. */
  title?: string;
}

export interface AchievementTier {
  target: number;
  reward: AchievementReward;
}

export interface AchievementDefinition {
  id: string;
  category: AchievementCategoryId;
  metric: AchievementMetric;
  name: string;
  /** `{n}` vira a meta do tier atual. */
  description: string;
  tiers: readonly AchievementTier[];
}

export interface HeroAchievementRecord {
  achievementId: string;
  progress: number;
  /** Quantos tiers já foram resgatados. */
  claimedTier: number;
}

export interface AchievementProgress {
  id: string;
  category: AchievementCategoryId;
  name: string;
  description: string;
  progress: number;
  claimedTier: number;
  /** Quantos tiers a meta atual já alcança (resgatados ou não). */
  reachedTier: number;
  totalTiers: number;
  /** Próximo tier a resgatar; `null` quando tudo foi resgatado. */
  nextTier: { number: number; target: number; reward: AchievementReward } | null;
  canClaim: boolean;
}

export interface AchievementsState {
  achievements: AchievementProgress[];
  claimableCount: number;
  unlockedTitles: string[];
}
