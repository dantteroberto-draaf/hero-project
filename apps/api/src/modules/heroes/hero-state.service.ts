import {
  MAX_TRAINING_ENERGY,
  calculateHeroCourage,
  calculateHeroEnergy,
  calculateMaxHp,
  calculateTeamBonuses,
  getBrtDateString,
  getXpForNextLevel,
  needsDailyReset,
  type BoosterType,
  type Hero,
  type HeroBooster,
  type LazyRegenResult,
  type Team,
  type TeamBonuses,
  type TeamRole,
} from '@hero/shared';
import { loadAchievementsState } from '../achievements/achievements.service.js';
import { loadHeroDailyPatrolState } from '../patrol/patrol.service.js';
import type { GameRepository, HeroPatch } from '../../db/repository.js';
import { HttpError } from '../http-error.js';
import { loadHeroCombatProfile } from './combat-profile.js';

export interface ConsolidatedHeroState {
  hero: Hero;
  energyState: LazyRegenResult;
  courageState: LazyRegenResult;
  allBoosters: HeroBooster[];
  activeBoosters: HeroBooster[];
  skillsBoosterPercent: number;
  team: Team | null;
  teamRole: TeamRole | null;
  teamBonuses: TeamBonuses;
}

/** Percentuais que entram na ficha de combate do próprio jogador. */
export function bonusesOf(state: ConsolidatedHeroState) {
  return {
    skillsBoosterPercent: state.skillsBoosterPercent,
    teamSkillsBonusPercent: state.teamBonuses.skillsBaseBonusPercent,
  };
}

export function getActiveBoosterByType(
  boosters: readonly HeroBooster[],
  type: BoosterType,
  now: Date,
): HeroBooster | null {
  const nowMs = now.getTime();
  return (
    boosters.find(
      (b) => b.boosterType === type && new Date(b.expiresAt).getTime() > nowMs,
    ) ?? null
  );
}

export function getBoosterRowByType(
  boosters: readonly HeroBooster[],
  type: BoosterType,
): HeroBooster | null {
  return boosters.find((b) => b.boosterType === type) ?? null;
}

export async function loadConsolidatedHero(
  repo: GameRepository,
  userId: string,
  now: Date,
): Promise<ConsolidatedHeroState> {
  const hero = await repo.findHeroByUserId(userId);
  if (!hero) {
    throw new HttpError(404, 'HERO_NOT_FOUND', 'Herói não encontrado. Crie seu herói primeiro.');
  }

  return consolidateHeroRecord(repo, hero, now);
}

export async function consolidateHeroRecord(
  repo: GameRepository,
  hero: Hero,
  now: Date,
): Promise<ConsolidatedHeroState> {
  const [allBoosters, teamMember] = await Promise.all([
    repo.listHeroBoosters(hero.id),
    repo.findTeamMemberByHeroId(hero.id),
  ]);
  const team = teamMember ? await repo.findTeamById(teamMember.teamId) : null;
  const teamBonuses = calculateTeamBonuses(team);

  const energyBooster = getBoosterRowByType(allBoosters, 'energy');
  const courageBooster = getBoosterRowByType(allBoosters, 'courage');
  const skillsBooster = getActiveBoosterByType(allBoosters, 'skills', now);

  const energyState = calculateHeroEnergy({
    currentValue: hero.energy,
    updatedAt: hero.energyUpdatedAt,
    now,
    booster: energyBooster
      ? { bonusPercent: energyBooster.bonusPercent, expiresAt: energyBooster.expiresAt }
      : null,
    teamBonusPercent: teamBonuses.regenBonusPercent,
  });

  const courageState = calculateHeroCourage({
    currentValue: hero.courage,
    updatedAt: hero.courageUpdatedAt,
    now,
    booster: courageBooster
      ? { bonusPercent: courageBooster.bonusPercent, expiresAt: courageBooster.expiresAt }
      : null,
    teamBonusPercent: teamBonuses.regenBonusPercent,
  });

  const patch: HeroPatch = {};
  const todayBrt = getBrtDateString(now);

  if (needsDailyReset(hero.dailyRefillsResetAt, now)) {
    patch.dailyEnergyRefills = 0;
    patch.dailyCourageRefills = 0;
    patch.dailyRefillsResetAt = todayBrt;
  }

  if (needsDailyReset(hero.dailyTrainingResetAt, now)) {
    patch.dailyTrainingUsed = 0;
    patch.trainingEnergy = MAX_TRAINING_ENERGY;
    patch.dailyTrainingResetAt = todayBrt;
  }

  const nextEnergyUpdatedAt = energyState.updatedAt.toISOString();
  if (
    energyState.value !== hero.energy ||
    new Date(nextEnergyUpdatedAt).getTime() !== new Date(hero.energyUpdatedAt).getTime()
  ) {
    patch.energy = energyState.value;
    patch.energyUpdatedAt = nextEnergyUpdatedAt;
  }

  const nextCourageUpdatedAt = courageState.updatedAt.toISOString();
  if (
    courageState.value !== hero.courage ||
    new Date(nextCourageUpdatedAt).getTime() !== new Date(hero.courageUpdatedAt).getTime()
  ) {
    patch.courage = courageState.value;
    patch.courageUpdatedAt = nextCourageUpdatedAt;
  }

  const consolidatedHero =
    Object.keys(patch).length > 0 ? await repo.updateHero(hero.id, patch) : hero;

  const nowMs = now.getTime();
  const activeBoosters = allBoosters.filter((b) => new Date(b.expiresAt).getTime() > nowMs);

  return {
    hero: consolidatedHero,
    energyState,
    courageState,
    allBoosters,
    activeBoosters,
    skillsBoosterPercent: skillsBooster?.bonusPercent ?? 0,
    team,
    teamRole: teamMember?.role ?? null,
    teamBonuses,
  };
}

export async function buildFullHeroPayload(
  repo: GameRepository,
  state: ConsolidatedHeroState,
  now: Date,
) {
  const [profile, unlockedPoseIds, activeMission, activeTraining, unreadMessagesCount, patrolState, achievements] =
    await Promise.all([
      loadHeroCombatProfile(repo, state.hero, bonusesOf(state)),
      repo.listHeroPoseIds(state.hero.id),
      repo.findRunningMission(state.hero.id),
      repo.findRunningTraining(state.hero.id),
      repo.countUnreadHeroMessages(state.hero.id),
      loadHeroDailyPatrolState(repo, state.hero, now),
      loadAchievementsState(repo, state.hero),
    ]);

  const { inventory, effective, pet } = profile;

  const maxHp = calculateMaxHp(effective.stats.resistencia, state.hero.level);
  const nowMs = now.getTime();

  return {
    hero: state.hero,
    team: state.team
      ? {
          id: state.team.id,
          name: state.team.name,
          honor: state.team.honor,
          role: state.teamRole,
          emblemConfig: state.team.emblemConfig,
          bonuses: state.teamBonuses,
        }
      : null,
    xpToNextLevel: getXpForNextLevel(state.hero.level),
    maxHp,
    effectiveStats: effective,
    resources: {
      energy: {
        current: state.energyState.value,
        nextPointInSeconds: state.energyState.nextPointInSeconds,
        effectiveIntervalSeconds: state.energyState.effectiveIntervalSeconds,
        dailyRefillsUsed: state.hero.dailyEnergyRefills,
      },
      courage: {
        current: state.courageState.value,
        nextPointInSeconds: state.courageState.nextPointInSeconds,
        effectiveIntervalSeconds: state.courageState.effectiveIntervalSeconds,
        dailyRefillsUsed: state.hero.dailyCourageRefills,
      },
      trainingEnergy: {
        current: state.hero.trainingEnergy,
        max: MAX_TRAINING_ENERGY,
      },
    },
    activeBoosters: state.activeBoosters,
    unlockedPoseIds,
    unreadMessagesCount,
    patrolSummary: {
      claimableCount: patrolState.claimableCount,
      streak: patrolState.streak,
      bestStreak: patrolState.bestStreak,
    },
    equippedPet: pet ? { assetKey: pet.template.assetKey, name: pet.combatPet.name } : null,
    achievementsSummary: { claimableCount: achievements.claimableCount },
    equippedItems: inventory.filter((item) => item.isEquipped),
    transmogItems: inventory.filter((item) => item.isTransmog),
    activeMission: activeMission
      ? {
          ...activeMission,
          remainingSeconds: Math.max(
            0,
            Math.ceil((new Date(activeMission.endsAt).getTime() - nowMs) / 1000),
          ),
        }
      : null,
    activeTraining: activeTraining
      ? {
          ...activeTraining,
          remainingSeconds: Math.max(
            0,
            Math.ceil((new Date(activeTraining.endsAt).getTime() - nowMs) / 1000),
          ),
        }
      : null,
  };
}
