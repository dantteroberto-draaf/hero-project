import {
  INITIAL_HERO_HONOR,
  INITIAL_HERO_LEVEL,
  INITIAL_HERO_STATS,
  MAX_COURAGE,
  MAX_ENERGY,
  MAX_TRAINING_ENERGY,
  type ActiveMission,
  type ActiveTraining,
  type AvatarConfig,
  type BoosterBonusPercent,
  type BoosterTier,
  type BoosterType,
  type CombatLog,
  type DuelRecord,
  type Hero,
  type HeroBooster,
  type HeroInventoryItem,
  type ItemTemplate,
  type MissionTemplate,
  type Pose,
  type ShopOffer,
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
  if (patch.stats?.forca !== undefined) mapped.stat_forca = patch.stats.forca;
  if (patch.stats?.resistencia !== undefined) mapped.stat_resistencia = patch.stats.resistencia;
  if (patch.stats?.malandragem !== undefined) mapped.stat_malandragem = patch.stats.malandragem;
  if (patch.stats?.sorte !== undefined) mapped.stat_sorte = patch.stats.sorte;
  if (patch.activePoseId !== undefined) mapped.active_pose_id = patch.activePoseId;
  return mapped;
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
  };
}
