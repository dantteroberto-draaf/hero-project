import {
  INITIAL_HERO_HONOR,
  INITIAL_HERO_LEVEL,
  INITIAL_HERO_STATS,
  INITIAL_TEAM_HONOR,
  MAX_COURAGE,
  MAX_ENERGY,
  MAX_TRAINING_ENERGY,
  calculateTeamBonuses,
  type ActiveMission,
  type ActiveTraining,
  type AvatarConfig,
  type BoosterBonusPercent,
  type BoosterTier,
  type BoosterType,
  type CombatLog,
  type DailyPatrolRecord,
  type DuelRecord,
  type Hero,
  type HeroBooster,
  type HeroInventoryItem,
  type HeroMessage,
  type HeroMessageKind,
  type HeroPet,
  type ItemTemplate,
  type MissionTemplate,
  type Pose,
  type ShopOffer,
  type Team,
  type TeamBattle,
  type TeamBattleLog,
  type TeamBattleParticipant,
  type TeamChatMessage,
  type TeamEmblemConfig,
  type TeamInvite,
  type TeamMember,
  type TeamRankingEntry,
  type TeamRole,
} from '@hero/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AddInventoryItemInput,
  CreateActiveMissionInput,
  CreateActiveTrainingInput,
  CreateDuelInput,
  CreateHeroRecordInput,
  CreateShopOfferInput,
  GameRepository,
  HeroPatch,
  PlayerRankingEntry,
  PublicHeroSummary,
  UpsertBoosterInput,
} from './repository.js';

interface HeroRow {
  id: string;
  user_id: string;
  name: string;
  title: string;
  bio: string | null;
  level: number;
  xp: number | string;
  pilas: number | string;
  churros: number;
  honor: number;
  energy: number;
  energy_updated_at: string;
  daily_energy_refills: number;
  courage: number;
  courage_updated_at: string;
  daily_courage_refills: number;
  daily_refills_reset_at: string;
  daily_training_used: number;
  daily_training_reset_at: string;
  training_energy: number;
  shop_free_refresh_used_at: string | null;
  patrol_streak: number | null;
  patrol_best_streak: number | null;
  patrol_last_completed_date: string | null;
  stat_forca: number;
  stat_resistencia: number;
  stat_malandragem: number;
  stat_sorte: number;
  active_pose_id: string;
  avatar_config: AvatarConfig;
  team_id: string | null;
}

interface PoseRow {
  id: string;
  name: string;
  rive_state_name: string;
  unlock_source: string;
}

interface ItemTemplateRow {
  id: string;
  name: string;
  flavor_text: string;
  slot: ItemTemplate['slot'];
  rarity: ItemTemplate['rarity'];
  min_level: number;
  asset_key: string;
  base_forca: number;
  base_resistencia: number;
  base_malandragem: number;
  base_sorte: number;
  weapon_damage: number;
  special_effect_key: string | null;
}

interface HeroInventoryRow {
  id: string;
  hero_id: string;
  template_id: string;
  item_level: number;
  bonus_stats: HeroInventoryItem['bonusStats'];
  is_equipped: boolean;
  is_transmog: boolean;
  sell_price_pilas: number;
  acquired_at: string;
  item_templates?: ItemTemplateRow | null;
}

interface MissionTemplateRow {
  id: string;
  region_id: string;
  region_name: string;
  title: string;
  description: string;
  type: MissionTemplate['type'];
  energy_cost: number;
  duration_seconds: number;
  min_level: number;
  base_xp: number;
  base_pilas: number;
  drop_chance: number | string;
  enemy_config: MissionTemplate['enemyConfig'];
}

interface ActiveMissionRow {
  id: string;
  hero_id: string;
  template_id: string;
  started_at: string;
  ends_at: string;
  status: ActiveMission['status'];
  reward_preview: ActiveMission['rewardPreview'];
}

interface ActiveTrainingRow {
  id: string;
  hero_id: string;
  stat_target: ActiveTraining['statTarget'];
  started_at: string;
  ends_at: string;
  status: ActiveTraining['status'];
}

interface HeroBoosterRow {
  id: string;
  hero_id: string;
  booster_type: BoosterType;
  tier: BoosterTier;
  bonus_percent: BoosterBonusPercent;
  expires_at: string;
}

interface DuelRow {
  id: string;
  attacker_id: string;
  defender_id: string;
  winner_id: string;
  honor_delta: number;
  pilas_reward: number;
  is_revenge: boolean;
  revenge_expires_at: string | null;
  combat_log: CombatLog;
  created_at: string;
}

interface PublicHeroRow {
  id: string;
  name: string;
  title: string;
  bio: string | null;
  level: number;
  honor: number;
  active_pose_id: string;
  avatar_config: AvatarConfig;
  stat_forca: number;
  stat_resistencia: number;
  stat_malandragem: number;
  stat_sorte: number;
}

interface RankingRow {
  id: string;
  name: string;
  title: string;
  bio: string | null;
  level: number;
  honor: number;
  active_pose_id: string;
  avatar_config: AvatarConfig;
}

function mapHero(row: HeroRow): Hero {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    title: row.title,
    bio: row.bio ?? '',
    level: row.level,
    xp: Number(row.xp),
    pilas: Number(row.pilas),
    churros: row.churros,
    honor: row.honor,
    energy: row.energy,
    energyUpdatedAt: row.energy_updated_at,
    dailyEnergyRefills: row.daily_energy_refills,
    courage: row.courage,
    courageUpdatedAt: row.courage_updated_at,
    dailyCourageRefills: row.daily_courage_refills,
    dailyRefillsResetAt: row.daily_refills_reset_at,
    dailyTrainingUsed: row.daily_training_used,
    dailyTrainingResetAt: row.daily_training_reset_at,
    trainingEnergy: row.training_energy ?? MAX_TRAINING_ENERGY,
    shopFreeRefreshUsedAt: row.shop_free_refresh_used_at ?? null,
    patrolStreak: row.patrol_streak ?? 0,
    patrolBestStreak: row.patrol_best_streak ?? 0,
    patrolLastCompletedDate: row.patrol_last_completed_date ?? null,
    stats: {
      forca: row.stat_forca,
      resistencia: row.stat_resistencia,
      malandragem: row.stat_malandragem,
      sorte: row.stat_sorte,
    },
    activePoseId: row.active_pose_id,
    avatarConfig: row.avatar_config,
    teamId: row.team_id,
  };
}

function mapPose(row: PoseRow): Pose {
  return {
    id: row.id,
    name: row.name,
    riveStateName: row.rive_state_name,
    unlockSource: row.unlock_source,
  };
}

function mapItemTemplate(row: ItemTemplateRow): ItemTemplate {
  return {
    id: row.id,
    name: row.name,
    flavorText: row.flavor_text,
    slot: row.slot,
    rarity: row.rarity,
    minLevel: row.min_level,
    assetKey: row.asset_key,
    baseForca: row.base_forca,
    baseResistencia: row.base_resistencia,
    baseMalandragem: row.base_malandragem,
    baseSorte: row.base_sorte,
    weaponDamage: row.weapon_damage,
    specialEffectKey: row.special_effect_key,
  };
}

function mapInventoryItem(row: HeroInventoryRow): HeroInventoryItem {
  return {
    id: row.id,
    heroId: row.hero_id,
    templateId: row.template_id,
    itemLevel: row.item_level,
    bonusStats: row.bonus_stats ?? {},
    isEquipped: row.is_equipped,
    isTransmog: row.is_transmog,
    sellPricePilas: row.sell_price_pilas ?? 30,
    acquiredAt: row.acquired_at,
    template: row.item_templates ? mapItemTemplate(row.item_templates) : undefined,
  };
}

function mapMissionTemplate(row: MissionTemplateRow): MissionTemplate {
  return {
    id: row.id,
    regionId: row.region_id,
    regionName: row.region_name,
    title: row.title,
    description: row.description,
    type: row.type,
    energyCost: row.energy_cost,
    durationSeconds: row.duration_seconds,
    minLevel: row.min_level,
    baseXp: row.base_xp,
    basePilas: row.base_pilas,
    dropChance: Number(row.drop_chance),
    enemyConfig: row.enemy_config,
  };
}

function mapActiveMission(row: ActiveMissionRow): ActiveMission {
  return {
    id: row.id,
    heroId: row.hero_id,
    templateId: row.template_id,
    startedAt: row.started_at,
    endsAt: row.ends_at,
    status: row.status,
    rewardPreview: row.reward_preview ?? { xp: 0, pilas: 0 },
  };
}

function mapActiveTraining(row: ActiveTrainingRow): ActiveTraining {
  return {
    id: row.id,
    heroId: row.hero_id,
    statTarget: row.stat_target,
    startedAt: row.started_at,
    endsAt: row.ends_at,
    status: row.status,
  };
}

function mapBooster(row: HeroBoosterRow): HeroBooster {
  return {
    id: row.id,
    heroId: row.hero_id,
    boosterType: row.booster_type,
    tier: row.tier,
    bonusPercent: row.bonus_percent,
    expiresAt: row.expires_at,
  };
}

function mapDuel(row: DuelRow): DuelRecord {
  return {
    id: row.id,
    attackerId: row.attacker_id,
    defenderId: row.defender_id,
    winnerId: row.winner_id,
    honorDelta: row.honor_delta,
    pilasReward: row.pilas_reward,
    isRevenge: row.is_revenge,
    revengeExpiresAt: row.revenge_expires_at,
    combatLog: row.combat_log,
    createdAt: row.created_at,
  };
}

function mapHeroPatch(patch: HeroPatch): Record<string, unknown> {
  const mapped: Record<string, unknown> = {};
  if (patch.title !== undefined) mapped.title = patch.title;
  if (patch.bio !== undefined) mapped.bio = patch.bio;
  if (patch.avatarConfig !== undefined) mapped.avatar_config = patch.avatarConfig;
  if (patch.level !== undefined) mapped.level = patch.level;
  if (patch.xp !== undefined) mapped.xp = patch.xp;
  if (patch.pilas !== undefined) mapped.pilas = patch.pilas;
  if (patch.churros !== undefined) mapped.churros = patch.churros;
  if (patch.honor !== undefined) mapped.honor = patch.honor;
  if (patch.energy !== undefined) mapped.energy = patch.energy;
  if (patch.energyUpdatedAt !== undefined) mapped.energy_updated_at = patch.energyUpdatedAt;
  if (patch.dailyEnergyRefills !== undefined) mapped.daily_energy_refills = patch.dailyEnergyRefills;
  if (patch.courage !== undefined) mapped.courage = patch.courage;
  if (patch.courageUpdatedAt !== undefined) mapped.courage_updated_at = patch.courageUpdatedAt;
  if (patch.dailyCourageRefills !== undefined) {
    mapped.daily_courage_refills = patch.dailyCourageRefills;
  }
  if (patch.dailyRefillsResetAt !== undefined) {
    mapped.daily_refills_reset_at = patch.dailyRefillsResetAt;
  }
  if (patch.dailyTrainingUsed !== undefined) mapped.daily_training_used = patch.dailyTrainingUsed;
  if (patch.dailyTrainingResetAt !== undefined) {
    mapped.daily_training_reset_at = patch.dailyTrainingResetAt;
  }
  if (patch.trainingEnergy !== undefined) {
    mapped.training_energy = patch.trainingEnergy;
  }
  if (patch.shopFreeRefreshUsedAt !== undefined) {
    mapped.shop_free_refresh_used_at = patch.shopFreeRefreshUsedAt;
  }
  if (patch.patrolStreak !== undefined) {
    mapped.patrol_streak = patch.patrolStreak;
  }
  if (patch.patrolBestStreak !== undefined) {
    mapped.patrol_best_streak = patch.patrolBestStreak;
  }
  if (patch.patrolLastCompletedDate !== undefined) {
    mapped.patrol_last_completed_date = patch.patrolLastCompletedDate;
  }
  if (patch.stats?.forca !== undefined) mapped.stat_forca = patch.stats.forca;
  if (patch.stats?.resistencia !== undefined) mapped.stat_resistencia = patch.stats.resistencia;
  if (patch.stats?.malandragem !== undefined) mapped.stat_malandragem = patch.stats.malandragem;
  if (patch.stats?.sorte !== undefined) mapped.stat_sorte = patch.stats.sorte;
  if (patch.activePoseId !== undefined) mapped.active_pose_id = patch.activePoseId;
  if (patch.teamId !== undefined) mapped.team_id = patch.teamId;
  return mapped;
}

interface TeamRow {
  id: string;
  name: string;
  motto: string;
  emblem_config: TeamEmblemConfig;
  leader_id: string | null;
  honor: number;
  is_open: boolean;
  treasury_pilas: number | string;
  treasury_churros: number;
  upgrade_capacity_level: number;
  upgrade_xp_level: number;
  upgrade_regen_level: number;
  upgrade_skills_level: number;
  created_at: string;
}

function mapTeam(row: TeamRow): Team {
  return {
    id: row.id,
    name: row.name,
    motto: row.motto,
    emblemConfig: row.emblem_config ?? {
      shape: 'shield',
      primaryColor: '#2563eb',
      secondaryColor: '#facc15',
      icon: 'shield',
    },
    leaderId: row.leader_id,
    honor: row.honor,
    isOpen: row.is_open,
    treasuryPilas: Number(row.treasury_pilas),
    treasuryChurros: row.treasury_churros,
    upgradeCapacityLevel: row.upgrade_capacity_level,
    upgradeMissionRewardsLevel: row.upgrade_xp_level,
    upgradeRegenLevel: row.upgrade_regen_level,
    upgradeSkillsLevel: row.upgrade_skills_level,
    createdAt: row.created_at,
  };
}

interface HeroPetRow {
  id: string;
  hero_id: string;
  template_id: string;
  nickname: string | null;
  is_equipped: boolean;
  adopted_at: string;
}

function mapHeroPet(row: HeroPetRow): HeroPet {
  return {
    id: row.id,
    heroId: row.hero_id,
    templateId: row.template_id,
    nickname: row.nickname,
    isEquipped: row.is_equipped,
    adoptedAt: row.adopted_at,
  };
}

function throwIfError(error: { message: string } | null): void {
  if (error) {
    throw new Error(`Supabase error: ${error.message}`);
  }
}

export function createSupabaseRepository(client: SupabaseClient): GameRepository {
  return {
    async findHeroByUserId(userId) {
      const { data, error } = await client
        .from('heroes')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      throwIfError(error);
      return data ? mapHero(data as HeroRow) : null;
    },

    async findHeroById(heroId) {
      const { data, error } = await client
        .from('heroes')
        .select('*')
        .eq('id', heroId)
        .maybeSingle();
      throwIfError(error);
      return data ? mapHero(data as HeroRow) : null;
    },

    async findHeroByNameCaseInsensitive(name) {
      const { data, error } = await client
        .from('heroes')
        .select('*')
        .ilike('name', name)
        .maybeSingle();
      throwIfError(error);
      return data ? mapHero(data as HeroRow) : null;
    },

    async createHero(input: CreateHeroRecordInput) {
      const { data, error } = await client
        .from('heroes')
        .insert({
          user_id: input.userId,
          name: input.name,
          title: input.title,
          level: INITIAL_HERO_LEVEL,
          xp: 0,
          pilas: 200,
          churros: 10,
          honor: INITIAL_HERO_HONOR,
          energy: MAX_ENERGY,
          energy_updated_at: input.nowIso,
          daily_energy_refills: 0,
          courage: MAX_COURAGE,
          courage_updated_at: input.nowIso,
          daily_courage_refills: 0,
          daily_refills_reset_at: input.dailyResetDate,
          daily_training_used: 0,
          daily_training_reset_at: input.dailyResetDate,
          training_energy: MAX_TRAINING_ENERGY,
          shop_free_refresh_used_at: null,
          stat_forca: INITIAL_HERO_STATS.forca,
          stat_resistencia: INITIAL_HERO_STATS.resistencia,
          stat_malandragem: INITIAL_HERO_STATS.malandragem,
          stat_sorte: INITIAL_HERO_STATS.sorte,
          active_pose_id: input.activePoseId,
          avatar_config: input.avatarConfig,
        })
        .select('*')
        .single();
      throwIfError(error);
      return mapHero(data as HeroRow);
    },

    async updateHero(heroId, patch) {
      const payload = mapHeroPatch(patch);
      if (Object.keys(payload).length === 0) {
        const existing = await this.findHeroById(heroId);
        if (!existing) throw new Error(`Hero not found: ${heroId}`);
        return existing;
      }

      const { data, error } = await client
        .from('heroes')
        .update(payload)
        .eq('id', heroId)
        .select('*')
        .single();
      throwIfError(error);
      return mapHero(data as HeroRow);
    },

    async listPoses() {
      const { data, error } = await client.from('poses').select('*').order('id');
      throwIfError(error);
      return ((data ?? []) as PoseRow[]).map(mapPose);
    },

    async listHeroPets(heroId) {
      const { data, error } = await client
        .from('hero_pets')
        .select('*')
        .eq('hero_id', heroId)
        .order('adopted_at');
      throwIfError(error);
      return ((data ?? []) as HeroPetRow[]).map(mapHeroPet);
    },

    async addHeroPet({ heroId, templateId, adoptedAt }) {
      const { data, error } = await client
        .from('hero_pets')
        .insert({ hero_id: heroId, template_id: templateId, adopted_at: adoptedAt })
        .select('*')
        .single();
      throwIfError(error);
      return mapHeroPet(data as HeroPetRow);
    },

    async equipHeroPet(heroId, petId) {
      // Primeiro guarda o atual: o índice único só aceita um equipado por herói
      const { error } = await client
        .from('hero_pets')
        .update({ is_equipped: false })
        .eq('hero_id', heroId)
        .eq('is_equipped', true);
      throwIfError(error);
      if (!petId) return;
      const { error: equipError } = await client
        .from('hero_pets')
        .update({ is_equipped: true })
        .eq('hero_id', heroId)
        .eq('id', petId);
      throwIfError(equipError);
    },

    async renameHeroPet(heroId, petId, nickname) {
      const { error } = await client
        .from('hero_pets')
        .update({ nickname })
        .eq('hero_id', heroId)
        .eq('id', petId);
      throwIfError(error);
    },

    async listHeroAchievements(heroId) {
      const { data, error } = await client
        .from('hero_achievements')
        .select('achievement_id, progress, claimed_tier')
        .eq('hero_id', heroId);
      throwIfError(error);
      const rows = (data ?? []) as Array<{
        achievement_id: string;
        progress: number | string;
        claimed_tier: number;
      }>;
      return rows.map((row) => ({
        achievementId: row.achievement_id,
        progress: Number(row.progress),
        claimedTier: row.claimed_tier,
      }));
    },

    async addHeroAchievementProgress(heroId, increments) {
      // Soma no banco (função SQL), para duas ações simultâneas não perderem contagem
      for (const { achievementId, amount } of increments) {
        const { error } = await client.rpc('add_hero_achievement_progress', {
          p_hero_id: heroId,
          p_achievement_id: achievementId,
          p_amount: Math.max(0, Math.floor(amount)),
        });
        throwIfError(error);
      }
    },

    async claimHeroAchievementTier(heroId, achievementId, fromTier, progress) {
      const { error: seedError } = await client
        .from('hero_achievements')
        .upsert(
          { hero_id: heroId, achievement_id: achievementId },
          { onConflict: 'hero_id,achievement_id', ignoreDuplicates: true },
        );
      throwIfError(seedError);
      const { data, error } = await client
        .from('hero_achievements')
        .update({ claimed_tier: fromTier + 1, progress, claimed_at: new Date().toISOString() })
        .eq('hero_id', heroId)
        .eq('achievement_id', achievementId)
        .eq('claimed_tier', fromTier)
        .select('achievement_id');
      throwIfError(error);
      return (data ?? []).length === 1;
    },

    async listHeroPoseIds(heroId) {
      const { data, error } = await client
        .from('hero_poses')
        .select('pose_id')
        .eq('hero_id', heroId);
      throwIfError(error);
      return ((data ?? []) as Array<{ pose_id: string }>).map((row) => row.pose_id);
    },

    async unlockHeroPoses(heroId, poseIds, unlockedAt) {
      if (poseIds.length === 0) return;
      const rows = poseIds.map((poseId) => ({
        hero_id: heroId,
        pose_id: poseId,
        unlocked_at: unlockedAt,
      }));
      const { error } = await client
        .from('hero_poses')
        .upsert(rows, { onConflict: 'hero_id,pose_id' });
      throwIfError(error);
    },

    async listMissionTemplates() {
      const { data, error } = await client
        .from('mission_templates')
        .select('*')
        .order('min_level', { ascending: true })
        .order('energy_cost', { ascending: true });
      throwIfError(error);
      return ((data ?? []) as MissionTemplateRow[]).map(mapMissionTemplate);
    },

    async findMissionTemplateById(templateId) {
      const { data, error } = await client
        .from('mission_templates')
        .select('*')
        .eq('id', templateId)
        .maybeSingle();
      throwIfError(error);
      return data ? mapMissionTemplate(data as MissionTemplateRow) : null;
    },

    async findRunningMission(heroId) {
      const { data, error } = await client
        .from('active_missions')
        .select('*')
        .eq('hero_id', heroId)
        .eq('status', 'running')
        .maybeSingle();
      throwIfError(error);
      return data ? mapActiveMission(data as ActiveMissionRow) : null;
    },

    async createActiveMission(input: CreateActiveMissionInput) {
      const { data, error } = await client
        .from('active_missions')
        .insert({
          hero_id: input.heroId,
          template_id: input.templateId,
          started_at: input.startedAt,
          ends_at: input.endsAt,
          status: 'running',
          reward_preview: input.rewardPreview,
        })
        .select('*')
        .single();
      throwIfError(error);
      return mapActiveMission(data as ActiveMissionRow);
    },

    async updateActiveMission(missionId, patch) {
      const { data, error } = await client
        .from('active_missions')
        .update({ status: patch.status })
        .eq('id', missionId)
        .select('*')
        .single();
      throwIfError(error);
      return mapActiveMission(data as ActiveMissionRow);
    },

    async findRunningTraining(heroId) {
      const { data, error } = await client
        .from('active_trainings')
        .select('*')
        .eq('hero_id', heroId)
        .eq('status', 'running')
        .maybeSingle();
      throwIfError(error);
      return data ? mapActiveTraining(data as ActiveTrainingRow) : null;
    },

    async createActiveTraining(input: CreateActiveTrainingInput) {
      const { data, error } = await client
        .from('active_trainings')
        .insert({
          hero_id: input.heroId,
          stat_target: input.statTarget,
          started_at: input.startedAt,
          ends_at: input.endsAt,
          status: 'running',
        })
        .select('*')
        .single();
      throwIfError(error);
      return mapActiveTraining(data as ActiveTrainingRow);
    },

    async updateActiveTraining(trainingId, patch) {
      const { data, error } = await client
        .from('active_trainings')
        .update({ status: patch.status })
        .eq('id', trainingId)
        .select('*')
        .single();
      throwIfError(error);
      return mapActiveTraining(data as ActiveTrainingRow);
    },

    async listHeroBoosters(heroId) {
      const { data, error } = await client
        .from('hero_boosters')
        .select('*')
        .eq('hero_id', heroId);
      throwIfError(error);
      return ((data ?? []) as HeroBoosterRow[]).map(mapBooster);
    },

    async upsertHeroBooster(input: UpsertBoosterInput) {
      const { data, error } = await client
        .from('hero_boosters')
        .upsert(
          {
            hero_id: input.heroId,
            booster_type: input.boosterType,
            tier: input.tier,
            bonus_percent: input.bonusPercent,
            expires_at: input.expiresAt,
          },
          { onConflict: 'hero_id,booster_type' },
        )
        .select('*')
        .single();
      throwIfError(error);
      return mapBooster(data as HeroBoosterRow);
    },

    async listItemTemplates() {
      const { data, error } = await client
        .from('item_templates')
        .select('*')
        .order('min_level', { ascending: true });
      throwIfError(error);
      return ((data ?? []) as ItemTemplateRow[]).map(mapItemTemplate);
    },

    async listHeroInventory(heroId) {
      const { data, error } = await client
        .from('hero_inventory')
        .select('*, item_templates(*)')
        .eq('hero_id', heroId)
        .order('acquired_at', { ascending: false });
      throwIfError(error);
      return ((data ?? []) as HeroInventoryRow[]).map(mapInventoryItem);
    },

    async findInventoryItemById(heroId, inventoryItemId) {
      const { data, error } = await client
        .from('hero_inventory')
        .select('*, item_templates(*)')
        .eq('hero_id', heroId)
        .eq('id', inventoryItemId)
        .maybeSingle();
      throwIfError(error);
      return data ? mapInventoryItem(data as HeroInventoryRow) : null;
    },

    async addInventoryItem(input: AddInventoryItemInput) {
      const { data, error } = await client
        .from('hero_inventory')
        .insert({
          hero_id: input.heroId,
          template_id: input.templateId,
          item_level: input.itemLevel,
          bonus_stats: input.bonusStats ?? {},
          is_equipped: input.isEquipped ?? false,
          is_transmog: input.isTransmog ?? false,
          sell_price_pilas: input.sellPricePilas ?? 30,
          acquired_at: input.acquiredAt,
        })
        .select('*, item_templates(*)')
        .single();
      throwIfError(error);
      return mapInventoryItem(data as HeroInventoryRow);
    },

    async equipInventoryItem(heroId, inventoryItemId) {
      const target = await this.findInventoryItemById(heroId, inventoryItemId);
      if (!target || !target.template) {
        throw new Error(`Inventory item not found: ${inventoryItemId}`);
      }

      const inventory = await this.listHeroInventory(heroId);
      const sameSlotIds = inventory
        .filter(
          (item) =>
            item.id !== inventoryItemId &&
            item.isEquipped &&
            item.template?.slot === target.template?.slot,
        )
        .map((item) => item.id);

      if (sameSlotIds.length > 0) {
        const { error: clearError } = await client
          .from('hero_inventory')
          .update({ is_equipped: false })
          .eq('hero_id', heroId)
          .in('id', sameSlotIds);
        throwIfError(clearError);
      }

      const { data, error } = await client
        .from('hero_inventory')
        .update({ is_equipped: true })
        .eq('hero_id', heroId)
        .eq('id', inventoryItemId)
        .select('*, item_templates(*)')
        .single();
      throwIfError(error);
      return mapInventoryItem(data as HeroInventoryRow);
    },

    async unequipInventoryItem(heroId, inventoryItemId) {
      const { data, error } = await client
        .from('hero_inventory')
        .update({ is_equipped: false })
        .eq('hero_id', heroId)
        .eq('id', inventoryItemId)
        .select('*, item_templates(*)')
        .single();
      throwIfError(error);
      return mapInventoryItem(data as HeroInventoryRow);
    },

    async setTransmogInventoryItem(heroId, inventoryItemId, enabled) {
      const target = await this.findInventoryItemById(heroId, inventoryItemId);
      if (!target || !target.template) {
        throw new Error(`Inventory item not found: ${inventoryItemId}`);
      }

      if (enabled) {
        const inventory = await this.listHeroInventory(heroId);
        const sameSlotIds = inventory
          .filter(
            (item) =>
              item.id !== inventoryItemId &&
              item.isTransmog &&
              item.template?.slot === target.template?.slot,
          )
          .map((item) => item.id);

        if (sameSlotIds.length > 0) {
          const { error: clearError } = await client
            .from('hero_inventory')
            .update({ is_transmog: false })
            .eq('hero_id', heroId)
            .in('id', sameSlotIds);
          throwIfError(clearError);
        }
      }

      const { data, error } = await client
        .from('hero_inventory')
        .update({ is_transmog: enabled })
        .eq('hero_id', heroId)
        .eq('id', inventoryItemId)
        .select('*, item_templates(*)')
        .single();
      throwIfError(error);
      return mapInventoryItem(data as HeroInventoryRow);
    },

    async deleteInventoryItem(heroId, inventoryItemId) {
      const { error } = await client
        .from('hero_inventory')
        .delete()
        .eq('hero_id', heroId)
        .eq('id', inventoryItemId);
      throwIfError(error);
    },

    async listDuelOpponents(excludeHeroId, targetHonor, limit) {
      const { data, error } = await client
        .from('heroes')
        .select(
          'id, name, title, level, honor, active_pose_id, avatar_config, stat_forca, stat_resistencia, stat_malandragem, stat_sorte',
        )
        .neq('id', excludeHeroId)
        .order('honor', { ascending: false })
        .limit(Math.max(limit * 3, 20));
      throwIfError(error);

      return ((data ?? []) as PublicHeroRow[])
        .sort(
          (a, b) =>
            Math.abs(a.honor - targetHonor) - Math.abs(b.honor - targetHonor) ||
            b.honor - a.honor,
        )
        .slice(0, limit)
        .map(
          (row): PublicHeroSummary => ({
            id: row.id,
            name: row.name,
            title: row.title,
            level: row.level,
            honor: row.honor,
            activePoseId: row.active_pose_id,
            avatarConfig: row.avatar_config,
            stats: {
              forca: row.stat_forca,
              resistencia: row.stat_resistencia,
              malandragem: row.stat_malandragem,
              sorte: row.stat_sorte,
            },
          }),
        );
    },

    async findDuelById(duelId) {
      const { data, error } = await client
        .from('duels')
        .select('*')
        .eq('id', duelId)
        .maybeSingle();
      throwIfError(error);
      return data ? mapDuel(data as DuelRow) : null;
    },

    async findQualifyingRevengeDuel(attackerId, defenderId, nowIso) {
      const { data, error } = await client
        .from('duels')
        .select('*')
        .eq('attacker_id', defenderId)
        .eq('defender_id', attackerId)
        .eq('winner_id', defenderId)
        .gt('revenge_expires_at', nowIso)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      throwIfError(error);
      return data ? mapDuel(data as DuelRow) : null;
    },

    async createDuel(input: CreateDuelInput) {
      const { data, error } = await client
        .from('duels')
        .insert({
          attacker_id: input.attackerId,
          defender_id: input.defenderId,
          winner_id: input.winnerId,
          honor_delta: input.honorDelta,
          pilas_reward: input.pilasReward,
          is_revenge: input.isRevenge,
          revenge_expires_at: input.revengeExpiresAt,
          combat_log: input.combatLog,
          created_at: input.createdAt,
        })
        .select('*')
        .single();
      throwIfError(error);
      return mapDuel(data as DuelRow);
    },

    async listRecentDuelsForHero(heroId, limit) {
      const { data, error } = await client
        .from('duels')
        .select('*')
        .or(`attacker_id.eq.${heroId},defender_id.eq.${heroId}`)
        .order('created_at', { ascending: false })
        .limit(limit);
      throwIfError(error);
      return ((data ?? []) as DuelRow[]).map(mapDuel);
    },

    async listPlayerRankings(limit, offset) {
      const { data, error } = await client
        .from('heroes')
        .select('id, name, title, level, honor, active_pose_id, avatar_config')
        .order('honor', { ascending: false })
        .order('level', { ascending: false })
        .range(offset, offset + limit - 1);
      throwIfError(error);

      return ((data ?? []) as RankingRow[]).map(
        (row, index): PlayerRankingEntry => ({
          rank: offset + index + 1,
          id: row.id,
          name: row.name,
          title: row.title,
          level: row.level,
          honor: row.honor,
          activePoseId: row.active_pose_id,
          avatarConfig: row.avatar_config,
        }),
      );
    },

    async findHeroRank(heroId) {
      const hero = await this.findHeroById(heroId);
      if (!hero) return null;

      const { count, error } = await client
        .from('heroes')
        .select('id', { count: 'exact', head: true })
        .or(
          `honor.gt.${hero.honor},and(honor.eq.${hero.honor},level.gt.${hero.level})`,
        );
      throwIfError(error);
      return (count ?? 0) + 1;
    },

    async listHeroShopOffers(heroId) {
      const { data, error } = await client
        .from('hero_shop_offers')
        .select('*, item_templates(*)')
        .eq('hero_id', heroId)
        .order('slot_index', { ascending: true });
      throwIfError(error);
      return ((data ?? []) as Array<{
        id: string;
        hero_id: string;
        slot_index: number;
        template_id: string;
        item_level: number;
        bonus_stats: HeroInventoryItem['bonusStats'];
        price_pilas: number;
        price_churros: number;
        is_purchased: boolean;
        item_templates?: ItemTemplateRow | null;
      }>).map(
        (row): ShopOffer => ({
          id: row.id,
          heroId: row.hero_id,
          slotIndex: row.slot_index,
          templateId: row.template_id,
          itemLevel: row.item_level,
          bonusStats: row.bonus_stats ?? {},
          pricePilas: row.price_pilas,
          priceChurros: row.price_churros,
          isPurchased: row.is_purchased,
          template: row.item_templates ? mapItemTemplate(row.item_templates) : undefined,
        }),
      );
    },

    async replaceHeroShopOffers(heroId, offers: readonly CreateShopOfferInput[]) {
      const { error: deleteError } = await client
        .from('hero_shop_offers')
        .delete()
        .eq('hero_id', heroId);
      throwIfError(deleteError);

      if (offers.length === 0) return [];

      const { data, error } = await client
        .from('hero_shop_offers')
        .insert(
          offers.map((offer) => ({
            hero_id: heroId,
            slot_index: offer.slotIndex,
            template_id: offer.templateId,
            item_level: offer.itemLevel,
            bonus_stats: offer.bonusStats,
            price_pilas: offer.pricePilas,
            price_churros: offer.priceChurros,
            is_purchased: false,
          })),
        )
        .select('*, item_templates(*)');
      throwIfError(error);

      return ((data ?? []) as Array<{
        id: string;
        hero_id: string;
        slot_index: number;
        template_id: string;
        item_level: number;
        bonus_stats: HeroInventoryItem['bonusStats'];
        price_pilas: number;
        price_churros: number;
        is_purchased: boolean;
        item_templates?: ItemTemplateRow | null;
      }>)
        .sort((a, b) => a.slot_index - b.slot_index)
        .map(
          (row): ShopOffer => ({
            id: row.id,
            heroId: row.hero_id,
            slotIndex: row.slot_index,
            templateId: row.template_id,
            itemLevel: row.item_level,
            bonusStats: row.bonus_stats ?? {},
            pricePilas: row.price_pilas,
            priceChurros: row.price_churros,
            isPurchased: row.is_purchased,
            template: row.item_templates ? mapItemTemplate(row.item_templates) : undefined,
          }),
        );
    },

    async findHeroShopOfferById(heroId, offerId) {
      const { data, error } = await client
        .from('hero_shop_offers')
        .select('*, item_templates(*)')
        .eq('hero_id', heroId)
        .eq('id', offerId)
        .maybeSingle();
      throwIfError(error);
      if (!data) return null;
      const row = data as {
        id: string;
        hero_id: string;
        slot_index: number;
        template_id: string;
        item_level: number;
        bonus_stats: HeroInventoryItem['bonusStats'];
        price_pilas: number;
        price_churros: number;
        is_purchased: boolean;
        item_templates?: ItemTemplateRow | null;
      };
      return {
        id: row.id,
        heroId: row.hero_id,
        slotIndex: row.slot_index,
        templateId: row.template_id,
        itemLevel: row.item_level,
        bonusStats: row.bonus_stats ?? {},
        pricePilas: row.price_pilas,
        priceChurros: row.price_churros,
        isPurchased: row.is_purchased,
        template: row.item_templates ? mapItemTemplate(row.item_templates) : undefined,
      };
    },

    async markShopOfferPurchased(heroId, offerId) {
      const { data, error } = await client
        .from('hero_shop_offers')
        .update({ is_purchased: true })
        .eq('hero_id', heroId)
        .eq('id', offerId)
        .select('*, item_templates(*)')
        .single();
      throwIfError(error);
      const row = data as {
        id: string;
        hero_id: string;
        slot_index: number;
        template_id: string;
        item_level: number;
        bonus_stats: HeroInventoryItem['bonusStats'];
        price_pilas: number;
        price_churros: number;
        is_purchased: boolean;
        item_templates?: ItemTemplateRow | null;
      };
      return {
        id: row.id,
        heroId: row.hero_id,
        slotIndex: row.slot_index,
        templateId: row.template_id,
        itemLevel: row.item_level,
        bonusStats: row.bonus_stats ?? {},
        pricePilas: row.price_pilas,
        priceChurros: row.price_churros,
        isPurchased: row.is_purchased,
        template: row.item_templates ? mapItemTemplate(row.item_templates) : undefined,
      };
    },

    // Teams
    async findTeamById(teamId) {
      const { data, error } = await client
        .from('teams')
        .select('*')
        .eq('id', teamId)
        .maybeSingle();
      throwIfError(error);
      return data ? mapTeam(data as TeamRow) : null;
    },

    async findTeamByNameCaseInsensitive(name) {
      const { data, error } = await client
        .from('teams')
        .select('*')
        .ilike('name', name)
        .maybeSingle();
      throwIfError(error);
      return data ? mapTeam(data as TeamRow) : null;
    },

    async listTeams(limit, offset) {
      return this.listTeamRankings(limit, offset);
    },

    async listTeamRankings(limit, offset) {
      const { data, error } = await client
        .from('teams')
        .select('*, team_members(count)')
        .order('honor', { ascending: false })
        .order('created_at', { ascending: true })
        .range(offset, offset + limit - 1);
      throwIfError(error);

      return ((data ?? []) as Array<TeamRow & { team_members?: Array<{ count: number }> }>).map(
        (row, idx): TeamRankingEntry => {
          const team = mapTeam(row);
          const count = row.team_members?.[0]?.count ?? 0;
          return {
            rank: offset + idx + 1,
            id: team.id,
            name: team.name,
            motto: team.motto,
            emblemConfig: team.emblemConfig,
            honor: team.honor,
            memberCount: count,
            maxMembers: calculateTeamBonuses(team).maxMembers,
            isOpen: team.isOpen,
          };
        },
      );
    },

    async findTeamRank(teamId) {
      const team = await this.findTeamById(teamId);
      if (!team) return null;
      const { count, error } = await client
        .from('teams')
        .select('id', { count: 'exact', head: true })
        .or(
          `honor.gt.${team.honor},and(honor.eq.${team.honor},created_at.lt.${team.createdAt})`,
        );
      throwIfError(error);
      return (count ?? 0) + 1;
    },

    async createTeam(input) {
      const { data, error } = await client
        .from('teams')
        .insert({
          name: input.name,
          motto: input.motto,
          emblem_config: input.emblemConfig,
          leader_id: input.leaderId,
          honor: input.honor ?? INITIAL_TEAM_HONOR,
          is_open: input.isOpen ?? true,
          treasury_pilas: 0,
          treasury_churros: 0,
          upgrade_capacity_level: 0,
          upgrade_xp_level: 0,
          upgrade_regen_level: 0,
          upgrade_skills_level: 0,
          created_at: input.createdAt,
        })
        .select('*')
        .single();
      throwIfError(error);
      return mapTeam(data as TeamRow);
    },

    async updateTeam(teamId, patch) {
      const mapped: Record<string, unknown> = {};
      if (patch.motto !== undefined) mapped.motto = patch.motto;
      if (patch.emblemConfig !== undefined) mapped.emblem_config = patch.emblemConfig;
      if (patch.leaderId !== undefined) mapped.leader_id = patch.leaderId;
      if (patch.honor !== undefined) mapped.honor = patch.honor;
      if (patch.isOpen !== undefined) mapped.is_open = patch.isOpen;
      if (patch.treasuryPilas !== undefined) mapped.treasury_pilas = patch.treasuryPilas;
      if (patch.treasuryChurros !== undefined) mapped.treasury_churros = patch.treasuryChurros;
      if (patch.upgradeCapacityLevel !== undefined) {
        mapped.upgrade_capacity_level = patch.upgradeCapacityLevel;
      }
      if (patch.upgradeMissionRewardsLevel !== undefined) {
        mapped.upgrade_xp_level = patch.upgradeMissionRewardsLevel;
      }
      if (patch.upgradeRegenLevel !== undefined) {
        mapped.upgrade_regen_level = patch.upgradeRegenLevel;
      }
      if (patch.upgradeSkillsLevel !== undefined) {
        mapped.upgrade_skills_level = patch.upgradeSkillsLevel;
      }

      if (Object.keys(mapped).length === 0) {
        const existing = await this.findTeamById(teamId);
        if (!existing) throw new Error(`Team not found: ${teamId}`);
        return existing;
      }

      const { data, error } = await client
        .from('teams')
        .update(mapped)
        .eq('id', teamId)
        .select('*')
        .single();
      throwIfError(error);
      return mapTeam(data as TeamRow);
    },

    async deleteTeam(teamId) {
      const { error } = await client.from('teams').delete().eq('id', teamId);
      throwIfError(error);
    },

    async listTeamMembers(teamId) {
      const { data, error } = await client
        .from('team_members')
        .select('*, heroes(name, title, level, honor)')
        .eq('team_id', teamId);
      throwIfError(error);

      const roleOrder: Record<TeamRole, number> = { lider: 0, comandante: 1, membro: 2 };
      return ((data ?? []) as Array<{
        team_id: string;
        hero_id: string;
        role: TeamRole;
        joined_at: string;
        donated_pilas: number | string;
        donated_churros: number;
        heroes?: { name: string; title: string; level: number; honor: number } | null;
      }>)
        .map(
          (row): TeamMember => ({
            teamId: row.team_id,
            heroId: row.hero_id,
            heroName: row.heroes?.name ?? 'Herói',
            heroTitle: row.heroes?.title ?? '',
            heroLevel: row.heroes?.level ?? 1,
            heroHonor: row.heroes?.honor ?? INITIAL_HERO_HONOR,
            role: row.role,
            joinedAt: row.joined_at,
            donatedPilas: Number(row.donated_pilas),
            donatedChurros: row.donated_churros,
          }),
        )
        .sort((a, b) => roleOrder[a.role] - roleOrder[b.role] || a.joinedAt.localeCompare(b.joinedAt));
    },

    async findTeamMemberByHeroId(heroId) {
      const { data, error } = await client
        .from('team_members')
        .select('*, heroes(name, title, level, honor)')
        .eq('hero_id', heroId)
        .maybeSingle();
      throwIfError(error);
      if (!data) return null;
      const row = data as {
        team_id: string;
        hero_id: string;
        role: TeamRole;
        joined_at: string;
        donated_pilas: number | string;
        donated_churros: number;
        heroes?: { name: string; title: string; level: number; honor: number } | null;
      };
      return {
        teamId: row.team_id,
        heroId: row.hero_id,
        heroName: row.heroes?.name ?? 'Herói',
        heroTitle: row.heroes?.title ?? '',
        heroLevel: row.heroes?.level ?? 1,
        heroHonor: row.heroes?.honor ?? INITIAL_HERO_HONOR,
        role: row.role,
        joinedAt: row.joined_at,
        donatedPilas: Number(row.donated_pilas),
        donatedChurros: row.donated_churros,
      };
    },

    async addTeamMember(input) {
      const { error } = await client.from('team_members').insert({
        team_id: input.teamId,
        hero_id: input.heroId,
        role: input.role,
        joined_at: input.joinedAt,
        donated_pilas: 0,
        donated_churros: 0,
      });
      throwIfError(error);
      const member = await this.findTeamMemberByHeroId(input.heroId);
      if (!member) throw new Error('Failed to reload created team member');
      return member;
    },

    async updateTeamMember(teamId, heroId, patch) {
      const mapped: Record<string, unknown> = {};
      if (patch.role !== undefined) mapped.role = patch.role;
      if (patch.donatedPilas !== undefined) mapped.donated_pilas = patch.donatedPilas;
      if (patch.donatedChurros !== undefined) mapped.donated_churros = patch.donatedChurros;

      const { error } = await client
        .from('team_members')
        .update(mapped)
        .eq('team_id', teamId)
        .eq('hero_id', heroId);
      throwIfError(error);
      const member = await this.findTeamMemberByHeroId(heroId);
      if (!member) throw new Error('Failed to reload updated team member');
      return member;
    },

    async removeTeamMember(teamId, heroId) {
      const { error } = await client
        .from('team_members')
        .delete()
        .eq('team_id', teamId)
        .eq('hero_id', heroId);
      throwIfError(error);
    },

    async listTeamInvitesForHero(heroId) {
      const { data, error } = await client
        .from('team_invites')
        .select(
          '*, teams(name, emblem_config, honor), invited:heroes!team_invites_invited_hero_id_fkey(name), inviter:heroes!team_invites_invited_by_hero_id_fkey(name)',
        )
        .eq('invited_hero_id', heroId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      throwIfError(error);
      return ((data ?? []) as Array<{
        id: string;
        team_id: string;
        invited_hero_id: string;
        invited_by_hero_id: string;
        status: TeamInvite['status'];
        created_at: string;
        teams?: { name: string; emblem_config: TeamEmblemConfig; honor: number } | null;
        invited?: { name: string } | null;
        inviter?: { name: string } | null;
      }>).map(
        (row): TeamInvite => ({
          id: row.id,
          teamId: row.team_id,
          teamName: row.teams?.name ?? 'Time',
          teamEmblem: row.teams?.emblem_config ?? {
            shape: 'shield',
            primaryColor: '#2563eb',
            secondaryColor: '#facc15',
            icon: 'shield',
          },
          teamHonor: row.teams?.honor ?? INITIAL_TEAM_HONOR,
          invitedHeroId: row.invited_hero_id,
          invitedHeroName: row.invited?.name ?? 'Herói',
          invitedByHeroId: row.invited_by_hero_id,
          invitedByHeroName: row.inviter?.name ?? 'Oficial',
          status: row.status,
          createdAt: row.created_at,
        }),
      );
    },

    async listPendingTeamInvitesForTeam(teamId) {
      const { data, error } = await client
        .from('team_invites')
        .select(
          '*, teams(name, emblem_config, honor), invited:heroes!team_invites_invited_hero_id_fkey(name), inviter:heroes!team_invites_invited_by_hero_id_fkey(name)',
        )
        .eq('team_id', teamId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      throwIfError(error);
      return ((data ?? []) as Array<{
        id: string;
        team_id: string;
        invited_hero_id: string;
        invited_by_hero_id: string;
        status: TeamInvite['status'];
        created_at: string;
        teams?: { name: string; emblem_config: TeamEmblemConfig; honor: number } | null;
        invited?: { name: string } | null;
        inviter?: { name: string } | null;
      }>).map(
        (row): TeamInvite => ({
          id: row.id,
          teamId: row.team_id,
          teamName: row.teams?.name ?? 'Time',
          teamEmblem: row.teams?.emblem_config ?? {
            shape: 'shield',
            primaryColor: '#2563eb',
            secondaryColor: '#facc15',
            icon: 'shield',
          },
          teamHonor: row.teams?.honor ?? INITIAL_TEAM_HONOR,
          invitedHeroId: row.invited_hero_id,
          invitedHeroName: row.invited?.name ?? 'Herói',
          invitedByHeroId: row.invited_by_hero_id,
          invitedByHeroName: row.inviter?.name ?? 'Oficial',
          status: row.status,
          createdAt: row.created_at,
        }),
      );
    },

    async findTeamInviteById(inviteId) {
      const { data, error } = await client
        .from('team_invites')
        .select(
          '*, teams(name, emblem_config, honor), invited:heroes!team_invites_invited_hero_id_fkey(name), inviter:heroes!team_invites_invited_by_hero_id_fkey(name)',
        )
        .eq('id', inviteId)
        .maybeSingle();
      throwIfError(error);
      if (!data) return null;
      const row = data as {
        id: string;
        team_id: string;
        invited_hero_id: string;
        invited_by_hero_id: string;
        status: TeamInvite['status'];
        created_at: string;
        teams?: { name: string; emblem_config: TeamEmblemConfig; honor: number } | null;
        invited?: { name: string } | null;
        inviter?: { name: string } | null;
      };
      return {
        id: row.id,
        teamId: row.team_id,
        teamName: row.teams?.name ?? 'Time',
        teamEmblem: row.teams?.emblem_config ?? {
          shape: 'shield',
          primaryColor: '#2563eb',
          secondaryColor: '#facc15',
          icon: 'shield',
        },
        teamHonor: row.teams?.honor ?? INITIAL_TEAM_HONOR,
        invitedHeroId: row.invited_hero_id,
        invitedHeroName: row.invited?.name ?? 'Herói',
        invitedByHeroId: row.invited_by_hero_id,
        invitedByHeroName: row.inviter?.name ?? 'Oficial',
        status: row.status,
        createdAt: row.created_at,
      };
    },

    async createTeamInvite(input) {
      const { data, error } = await client
        .from('team_invites')
        .insert({
          team_id: input.teamId,
          invited_hero_id: input.invitedHeroId,
          invited_by_hero_id: input.invitedByHeroId,
          status: 'pending',
          created_at: input.createdAt,
        })
        .select('id')
        .single();
      throwIfError(error);
      const created = await this.findTeamInviteById((data as { id: string }).id);
      if (!created) throw new Error('Failed to load created team invite');
      return created;
    },

    async updateTeamInviteStatus(inviteId, status) {
      const { error } = await client
        .from('team_invites')
        .update({ status })
        .eq('id', inviteId);
      throwIfError(error);
      const updated = await this.findTeamInviteById(inviteId);
      if (!updated) throw new Error('Failed to load updated team invite');
      return updated;
    },

    async listTeamMessages(teamId, limit) {
      const { data, error } = await client
        .from('team_messages')
        .select('*')
        .eq('team_id', teamId)
        .order('created_at', { ascending: false })
        .limit(limit);
      throwIfError(error);
      return ((data ?? []) as Array<{
        id: string;
        team_id: string;
        hero_id: string;
        hero_name: string;
        hero_role: TeamRole;
        content: string;
        created_at: string;
      }>)
        .reverse()
        .map(
          (row): TeamChatMessage => ({
            id: row.id,
            teamId: row.team_id,
            heroId: row.hero_id,
            heroName: row.hero_name,
            heroRole: row.hero_role,
            content: row.content,
            createdAt: row.created_at,
          }),
        );
    },

    async createTeamMessage(input) {
      const { data, error } = await client
        .from('team_messages')
        .insert({
          team_id: input.teamId,
          hero_id: input.heroId,
          hero_name: input.heroName,
          hero_role: input.heroRole,
          content: input.content,
          created_at: input.createdAt,
        })
        .select('*')
        .single();
      throwIfError(error);
      const row = data as {
        id: string;
        team_id: string;
        hero_id: string;
        hero_name: string;
        hero_role: TeamRole;
        content: string;
        created_at: string;
      };
      return {
        id: row.id,
        teamId: row.team_id,
        heroId: row.hero_id,
        heroName: row.hero_name,
        heroRole: row.hero_role,
        content: row.content,
        createdAt: row.created_at,
      };
    },

    async listTeamBattlesForTeam(teamId, limit) {
      const { data, error } = await client
        .from('team_battles')
        .select(
          '*, attacker:teams!team_battles_attacker_team_id_fkey(name), defender:teams!team_battles_defender_team_id_fkey(name), team_battle_participants(*, heroes(name, level))',
        )
        .or(`attacker_team_id.eq.${teamId},defender_team_id.eq.${teamId}`)
        .order('scheduled_at', { ascending: false })
        .limit(limit);
      throwIfError(error);
      return ((data ?? []) as Array<{
        id: string;
        attacker_team_id: string;
        defender_team_id: string;
        scheduled_by_hero_id: string;
        scheduled_at: string;
        starts_at: string;
        status: TeamBattle['status'];
        winner_team_id: string | null;
        attacker_honor_delta: number;
        defender_honor_delta: number;
        battle_log: TeamBattleLog | null;
        resolved_at: string | null;
        attacker?: { name: string } | null;
        defender?: { name: string } | null;
        team_battle_participants?: Array<{
          battle_id: string;
          team_id: string;
          hero_id: string;
          checked_in_at: string;
          heroes?: { name: string; level: number } | null;
        }>;
      }>).map(
        (row): TeamBattle => ({
          id: row.id,
          attackerTeamId: row.attacker_team_id,
          attackerTeamName: row.attacker?.name ?? 'Time Atacante',
          defenderTeamId: row.defender_team_id,
          defenderTeamName: row.defender?.name ?? 'Time Defensor',
          scheduledByHeroId: row.scheduled_by_hero_id,
          scheduledAt: row.scheduled_at,
          startsAt: row.starts_at,
          status: row.status,
          winnerTeamId: row.winner_team_id,
          attackerHonorDelta: row.attacker_honor_delta,
          defenderHonorDelta: row.defender_honor_delta,
          battleLog: row.battle_log,
          resolvedAt: row.resolved_at,
          participants: (row.team_battle_participants ?? []).map((p) => ({
            battleId: p.battle_id,
            teamId: p.team_id,
            heroId: p.hero_id,
            heroName: p.heroes?.name ?? 'Herói',
            heroLevel: p.heroes?.level ?? 1,
            checkedInAt: p.checked_in_at,
          })),
        }),
      );
    },

    async listScheduledTeamBattlesDue(nowIso) {
      const { data, error } = await client
        .from('team_battles')
        .select(
          '*, attacker:teams!team_battles_attacker_team_id_fkey(name), defender:teams!team_battles_defender_team_id_fkey(name), team_battle_participants(*, heroes(name, level))',
        )
        .eq('status', 'scheduled')
        .lte('starts_at', nowIso)
        .order('starts_at', { ascending: true });
      throwIfError(error);
      return ((data ?? []) as Array<{
        id: string;
        attacker_team_id: string;
        defender_team_id: string;
        scheduled_by_hero_id: string;
        scheduled_at: string;
        starts_at: string;
        status: TeamBattle['status'];
        winner_team_id: string | null;
        attacker_honor_delta: number;
        defender_honor_delta: number;
        battle_log: TeamBattleLog | null;
        resolved_at: string | null;
        attacker?: { name: string } | null;
        defender?: { name: string } | null;
        team_battle_participants?: Array<{
          battle_id: string;
          team_id: string;
          hero_id: string;
          checked_in_at: string;
          heroes?: { name: string; level: number } | null;
        }>;
      }>).map(
        (row): TeamBattle => ({
          id: row.id,
          attackerTeamId: row.attacker_team_id,
          attackerTeamName: row.attacker?.name ?? 'Time Atacante',
          defenderTeamId: row.defender_team_id,
          defenderTeamName: row.defender?.name ?? 'Time Defensor',
          scheduledByHeroId: row.scheduled_by_hero_id,
          scheduledAt: row.scheduled_at,
          startsAt: row.starts_at,
          status: row.status,
          winnerTeamId: row.winner_team_id,
          attackerHonorDelta: row.attacker_honor_delta,
          defenderHonorDelta: row.defender_honor_delta,
          battleLog: row.battle_log,
          resolvedAt: row.resolved_at,
          participants: (row.team_battle_participants ?? []).map((p) => ({
            battleId: p.battle_id,
            teamId: p.team_id,
            heroId: p.hero_id,
            heroName: p.heroes?.name ?? 'Herói',
            heroLevel: p.heroes?.level ?? 1,
            checkedInAt: p.checked_in_at,
          })),
        }),
      );
    },

    async findTeamBattleById(battleId) {
      const { data, error } = await client
        .from('team_battles')
        .select(
          '*, attacker:teams!team_battles_attacker_team_id_fkey(name), defender:teams!team_battles_defender_team_id_fkey(name), team_battle_participants(*, heroes(name, level))',
        )
        .eq('id', battleId)
        .maybeSingle();
      throwIfError(error);
      if (!data) return null;
      const row = data as {
        id: string;
        attacker_team_id: string;
        defender_team_id: string;
        scheduled_by_hero_id: string;
        scheduled_at: string;
        starts_at: string;
        status: TeamBattle['status'];
        winner_team_id: string | null;
        attacker_honor_delta: number;
        defender_honor_delta: number;
        battle_log: TeamBattleLog | null;
        resolved_at: string | null;
        attacker?: { name: string } | null;
        defender?: { name: string } | null;
        team_battle_participants?: Array<{
          battle_id: string;
          team_id: string;
          hero_id: string;
          checked_in_at: string;
          heroes?: { name: string; level: number } | null;
        }>;
      };
      return {
        id: row.id,
        attackerTeamId: row.attacker_team_id,
        attackerTeamName: row.attacker?.name ?? 'Time Atacante',
        defenderTeamId: row.defender_team_id,
        defenderTeamName: row.defender?.name ?? 'Time Defensor',
        scheduledByHeroId: row.scheduled_by_hero_id,
        scheduledAt: row.scheduled_at,
        startsAt: row.starts_at,
        status: row.status,
        winnerTeamId: row.winner_team_id,
        attackerHonorDelta: row.attacker_honor_delta,
        defenderHonorDelta: row.defender_honor_delta,
        battleLog: row.battle_log,
        resolvedAt: row.resolved_at,
        participants: (row.team_battle_participants ?? []).map((p) => ({
          battleId: p.battle_id,
          teamId: p.team_id,
          heroId: p.hero_id,
          heroName: p.heroes?.name ?? 'Herói',
          heroLevel: p.heroes?.level ?? 1,
          checkedInAt: p.checked_in_at,
        })),
      };
    },

    async createTeamBattle(input) {
      const { data, error } = await client
        .from('team_battles')
        .insert({
          attacker_team_id: input.attackerTeamId,
          defender_team_id: input.defenderTeamId,
          scheduled_by_hero_id: input.scheduledByHeroId,
          scheduled_at: input.scheduledAt,
          starts_at: input.startsAt,
          status: 'scheduled',
        })
        .select('id')
        .single();
      throwIfError(error);
      const created = await this.findTeamBattleById((data as { id: string }).id);
      if (!created) throw new Error('Failed to load created team battle');
      return created;
    },

    async claimTeamBattleResolution(battleId, nowIso) {
      const stale = new Date(Date.parse(nowIso) - 60_000).toISOString();
      const { data, error } = await client
        .from('team_battles')
        .update({ resolution_claimed_at: nowIso })
        .eq('id', battleId)
        .eq('status', 'scheduled')
        .or(`resolution_claimed_at.is.null,resolution_claimed_at.lt.${stale}`)
        .select('id');
      throwIfError(error);
      return (data ?? []).length === 1;
    },

    async updateTeamBattle(battleId, patch) {
      const mapped: Record<string, unknown> = {};
      if (patch.status !== undefined) mapped.status = patch.status;
      if (patch.winnerTeamId !== undefined) mapped.winner_team_id = patch.winnerTeamId;
      if (patch.attackerHonorDelta !== undefined) {
        mapped.attacker_honor_delta = patch.attackerHonorDelta;
      }
      if (patch.defenderHonorDelta !== undefined) {
        mapped.defender_honor_delta = patch.defenderHonorDelta;
      }
      if (patch.battleLog !== undefined) mapped.battle_log = patch.battleLog;
      if (patch.resolvedAt !== undefined) mapped.resolved_at = patch.resolvedAt;

      const { error } = await client
        .from('team_battles')
        .update(mapped)
        .eq('id', battleId);
      throwIfError(error);
      const updated = await this.findTeamBattleById(battleId);
      if (!updated) throw new Error('Failed to load updated team battle');
      return updated;
    },

    async addTeamBattleParticipant(input) {
      const { error } = await client.from('team_battle_participants').upsert({
        battle_id: input.battleId,
        team_id: input.teamId,
        hero_id: input.heroId,
        checked_in_at: input.checkedInAt,
      });
      throwIfError(error);
      const { data: heroRow } = await client
        .from('heroes')
        .select('name, level')
        .eq('id', input.heroId)
        .maybeSingle();
      const hero = heroRow as { name: string; level: number } | null;
      return {
        battleId: input.battleId,
        teamId: input.teamId,
        heroId: input.heroId,
        heroName: hero?.name ?? 'Herói',
        heroLevel: hero?.level ?? 1,
        checkedInAt: input.checkedInAt,
      };
    },

    async removeTeamBattleParticipant(battleId, heroId) {
      const { error } = await client
        .from('team_battle_participants')
        .delete()
        .eq('battle_id', battleId)
        .eq('hero_id', heroId);
      throwIfError(error);
    },

    async getDailyPatrolProgress(heroId, patrolDateBrt) {
      const { data, error } = await client
        .from('hero_daily_patrol')
        .select('*')
        .eq('hero_id', heroId)
        .eq('patrol_date', patrolDateBrt)
        .maybeSingle();
      throwIfError(error);
      if (!data) {
        return {
          heroId,
          patrolDate: patrolDateBrt,
          missionsCompleted: 0,
          trainingsCompleted: 0,
          duelsCompleted: 0,
          missionsClaimed: false,
          trainingClaimed: false,
          duelsClaimed: false,
          bonusClaimed: false,
        };
      }
      const row = data as {
        hero_id: string;
        patrol_date: string;
        missions_completed: number;
        trainings_completed: number;
        duels_completed: number;
        missions_claimed: boolean;
        training_claimed: boolean;
        duels_claimed: boolean;
        bonus_claimed: boolean;
      };
      return {
        heroId: row.hero_id,
        patrolDate: row.patrol_date,
        missionsCompleted: row.missions_completed,
        trainingsCompleted: row.trainings_completed,
        duelsCompleted: row.duels_completed,
        missionsClaimed: row.missions_claimed,
        trainingClaimed: row.training_claimed,
        duelsClaimed: row.duels_claimed,
        bonusClaimed: row.bonus_claimed,
      };
    },

    async upsertDailyPatrolProgress(record: DailyPatrolRecord) {
      const { error } = await client.from('hero_daily_patrol').upsert(
        {
          hero_id: record.heroId,
          patrol_date: record.patrolDate,
          missions_completed: record.missionsCompleted,
          trainings_completed: record.trainingsCompleted,
          duels_completed: record.duelsCompleted,
          missions_claimed: record.missionsClaimed,
          training_claimed: record.trainingClaimed,
          duels_claimed: record.duelsClaimed,
          bonus_claimed: record.bonusClaimed,
        },
        { onConflict: 'hero_id,patrol_date' },
      );
      throwIfError(error);
      return { ...record };
    },

    async listHeroMessages(heroId, limit) {
      const { data, error } = await client
        .from('hero_messages')
        .select('*')
        .eq('hero_id', heroId)
        .order('created_at', { ascending: false })
        .limit(limit);
      throwIfError(error);
      return (
        (data ?? []) as Array<{
          id: string;
          hero_id: string;
          kind: HeroMessageKind;
          title: string;
          body: string;
          is_read: boolean;
          metadata: Record<string, unknown> | null;
          created_at: string;
        }>
      ).map(
        (row): HeroMessage => ({
          id: row.id,
          heroId: row.hero_id,
          kind: row.kind,
          title: row.title,
          body: row.body,
          isRead: row.is_read,
          metadata: row.metadata ?? {},
          createdAt: row.created_at,
        }),
      );
    },

    async countUnreadHeroMessages(heroId) {
      const { count, error } = await client
        .from('hero_messages')
        .select('id', { count: 'exact', head: true })
        .eq('hero_id', heroId)
        .eq('is_read', false);
      throwIfError(error);
      return count ?? 0;
    },

    async createHeroMessage(input) {
      const { data, error } = await client
        .from('hero_messages')
        .insert({
          hero_id: input.heroId,
          kind: input.kind,
          title: input.title,
          body: input.body,
          is_read: false,
          metadata: input.metadata ?? {},
          created_at: input.createdAt,
        })
        .select('*')
        .single();
      throwIfError(error);
      const row = data as {
        id: string;
        hero_id: string;
        kind: HeroMessageKind;
        title: string;
        body: string;
        is_read: boolean;
        metadata: Record<string, unknown> | null;
        created_at: string;
      };
      return {
        id: row.id,
        heroId: row.hero_id,
        kind: row.kind,
        title: row.title,
        body: row.body,
        isRead: row.is_read,
        metadata: row.metadata ?? {},
        createdAt: row.created_at,
      };
    },

    async markHeroMessageRead(heroId, messageId) {
      const { data, error } = await client
        .from('hero_messages')
        .update({ is_read: true })
        .eq('hero_id', heroId)
        .eq('id', messageId)
        .select('*')
        .maybeSingle();
      throwIfError(error);
      if (!data) return null;
      const row = data as {
        id: string;
        hero_id: string;
        kind: HeroMessageKind;
        title: string;
        body: string;
        is_read: boolean;
        metadata: Record<string, unknown> | null;
        created_at: string;
      };
      return {
        id: row.id,
        heroId: row.hero_id,
        kind: row.kind,
        title: row.title,
        body: row.body,
        isRead: row.is_read,
        metadata: row.metadata ?? {},
        createdAt: row.created_at,
      };
    },

    async markAllHeroMessagesRead(heroId) {
      const { error } = await client
        .from('hero_messages')
        .update({ is_read: true })
        .eq('hero_id', heroId)
        .eq('is_read', false);
      throwIfError(error);
    },

    async deleteHeroMessage(heroId, messageId) {
      const { error } = await client
        .from('hero_messages')
        .delete()
        .eq('hero_id', heroId)
        .eq('id', messageId);
      throwIfError(error);
    },

    async markRevengeUsedOnMessages(heroId, attackerId) {
      const { data, error } = await client
        .from('hero_messages')
        .select('id, metadata')
        .eq('hero_id', heroId)
        .eq('kind', 'duel_defense');
      throwIfError(error);
      for (const row of (data ?? []) as Array<{
        id: string;
        metadata: Record<string, unknown> | null;
      }>) {
        const meta = row.metadata ?? {};
        if (meta.attackerId === attackerId && !meta.revengeUsed) {
          const { error: updError } = await client
            .from('hero_messages')
            .update({ metadata: { ...meta, revengeUsed: true } })
            .eq('id', row.id);
          throwIfError(updError);
        }
      }
    },
  };
}
