import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_TITLES,
} from '../constants/achievements.js';
import { buildAchievementsState, deriveAchievementMetrics } from './achievements.js';

const newHero = {
  level: 1,
  honor: 1000,
  stats: { forca: 10, resistencia: 10, malandragem: 10, sorte: 10 },
};

describe('conquistas heroicas', () => {
  it('tem catálogo coerente: ids e métricas únicos, metas crescentes e recompensa em todo tier', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    expect(new Set(ACHIEVEMENTS.map((a) => a.metric)).size).toBe(ACHIEVEMENTS.length);
    expect(new Set(ACHIEVEMENTS.map((a) => a.category))).toEqual(
      new Set(ACHIEVEMENT_CATEGORIES.map((c) => c.id)),
    );
    expect(new Set(ACHIEVEMENT_TITLES).size).toBe(ACHIEVEMENT_TITLES.length);
    for (const { tiers, description } of ACHIEVEMENTS) {
      expect(tiers).toHaveLength(4);
      expect(description).toContain('{n}');
      tiers.forEach((tier, i) => {
        if (i > 0) expect(tier.target).toBeGreaterThan(tiers[i - 1]!.target);
        expect(Object.keys(tier.reward).length).toBeGreaterThan(0);
        if (tier.reward.title) expect(tier.reward.title.length).toBeLessThanOrEqual(40);
      });
    }
  });

  it('calcula progresso retroativo a partir do herói', () => {
    const veteran = {
      level: 32,
      honor: 1250,
      stats: { forca: 50, resistencia: 40, malandragem: 30, sorte: 20 },
    };
    const state = buildAchievementsState([], deriveAchievementMetrics(veteran, 5));
    const level = state.achievements.find((a) => a.id === 'subindo_na_vida');
    expect(level).toMatchObject({ progress: 32, reachedTier: 3, claimedTier: 0, canClaim: true });
    expect(level?.nextTier).toMatchObject({ number: 1, target: 5 });
    // 3 níveis + 2 atributos + 2 honra + 2 poses
    expect(state.claimableCount).toBe(9);
  });

  it('respeita tiers já resgatados e libera só os títulos conquistados', () => {
    const state = buildAchievementsState(
      [
        { achievementId: 'rato_de_academia', progress: 300, claimedTier: 4 },
        { achievementId: 'desapega', progress: 21, claimedTier: 1 },
      ],
      deriveAchievementMetrics(newHero, 2),
    );
    const byId = new Map(state.achievements.map((a) => [a.id, a]));
    expect(byId.get('rato_de_academia')).toMatchObject({ nextTier: null, canClaim: false });
    expect(byId.get('desapega')).toMatchObject({ canClaim: true, reachedTier: 2 });
    expect(byId.get('desapega')?.description).toContain('20');
    expect(state.claimableCount).toBe(1);
    expect(state.unlockedTitles).toEqual(['Monstro da Laje']);
  });

  it('não retira conquista de Honra quando a Honra cai depois', () => {
    const derived = deriveAchievementMetrics({ ...newHero, honor: 900 }, 2);
    const state = buildAchievementsState(
      [{ achievementId: 'honra_ate_no_nome', progress: 1230, claimedTier: 0 }],
      derived,
    );
    expect(state.achievements.find((a) => a.id === 'honra_ate_no_nome')).toMatchObject({
      progress: 1230,
      reachedTier: 2,
    });
  });
});
