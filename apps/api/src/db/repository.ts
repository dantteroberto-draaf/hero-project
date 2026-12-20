import type {
  ActiveMission,
  ActiveTraining,
  AvatarConfig,
  BoosterBonusPercent,
  BoosterTier,
  BoosterType,
  CombatLog,
  DuelRecord,
  Hero,
  HeroBooster,
  HeroInventoryItem,
  HeroStats,
  ItemTemplate,
  MissionStatus,
  MissionTemplate,
  Pose,
  ShopOffer,
  StatKey,
  TrainingStatus,
} from '@hero/shared';

export interface PublicHeroSummary {
  id: string;
  name: string;
  title: string;
  level: number;
  honor: number;
  activePoseId: string;
  avatarConfig: AvatarConfig;
  stats: HeroStats;
}

export interface PlayerRankingEntry {
  rank: number;
  id: string;
  name: string;
  title: string;
  level: number;
  honor: number;
  activePoseId: string;
  avatarConfig: AvatarConfig;
}

export interface CreateHeroRecordInput {
  userId: string;
  name: string;
  title: string;
  activePoseId: string;
  avatarConfig: AvatarConfig;
  dailyResetDate: string;
  nowIso: string;
}

export interface HeroPatch {
  title?: string;
  level?: number;
  xp?: number;
  pilas?: number;
  churros?: number;
  honor?: number;
  energy?: number;
  energyUpdatedAt?: string;
  dailyEnergyRefills?: number;
  courage?: number;
  courageUpdatedAt?: string;
  dailyCourageRefills?: number;
  dailyRefillsResetAt?: string;
  dailyTrainingUsed?: number;
  dailyTrainingResetAt?: string;
  trainingEnergy?: number;
  shopFreeRefreshUsedAt?: string | null;
  stats?: Partial<HeroStats>;
  activePoseId?: string;
}

export interface CreateActiveMissionInput {
  heroId: string;
  templateId: string;
  startedAt: string;
  endsAt: string;
  rewardPreview: ActiveMission['rewardPreview'];
}

export interface CreateActiveTrainingInput {
  heroId: string;
  statTarget: StatKey;
  startedAt: string;
  endsAt: string;
}

export interface UpsertBoosterInput {
  heroId: string;
  boosterType: BoosterType;
  tier: BoosterTier;
  bonusPercent: BoosterBonusPercent;
  expiresAt: string;
}

export interface AddInventoryItemInput {
  heroId: string;
  templateId: string;
  itemLevel: number;
  bonusStats?: HeroInventoryItem['bonusStats'];
  isEquipped?: boolean;
  isTransmog?: boolean;
  sellPricePilas?: number;
  acquiredAt: string;
}

export interface CreateDuelInput {
  attackerId: string;
  defenderId: string;
  winnerId: string;
  honorDelta: number;
  pilasReward: number;
  isRevenge: boolean;
  revengeExpiresAt: string | null;
  combatLog: CombatLog;
  createdAt: string;
}

export interface CreateShopOfferInput {
  slotIndex: number;
  templateId: string;
  itemLevel: number;
  bonusStats: HeroInventoryItem['bonusStats'];
  pricePilas: number;
  priceChurros: number;
}

export interface GameRepository {
  // Heroes
  findHeroByUserId(userId: string): Promise<Hero | null>;
  findHeroById(heroId: string): Promise<Hero | null>;
  findHeroByNameCaseInsensitive(name: string): Promise<Hero | null>;
  createHero(input: CreateHeroRecordInput): Promise<Hero>;
  updateHero(heroId: string, patch: HeroPatch): Promise<Hero>;

  // Poses
  listPoses(): Promise<Pose[]>;
  listHeroPoseIds(heroId: string): Promise<string[]>;
  unlockHeroPoses(heroId: string, poseIds: readonly string[], unlockedAt: string): Promise<void>;

  // Missions
  listMissionTemplates(): Promise<MissionTemplate[]>;
  findMissionTemplateById(templateId: string): Promise<MissionTemplate | null>;
  findRunningMission(heroId: string): Promise<ActiveMission | null>;
  createActiveMission(input: CreateActiveMissionInput): Promise<ActiveMission>;
  updateActiveMission(
    missionId: string,
    patch: { status: MissionStatus },
  ): Promise<ActiveMission>;

  // Training
  findRunningTraining(heroId: string): Promise<ActiveTraining | null>;
  createActiveTraining(input: CreateActiveTrainingInput): Promise<ActiveTraining>;
  updateActiveTraining(
    trainingId: string,
    patch: { status: TrainingStatus },
  ): Promise<ActiveTraining>;

  // Boosters
  listHeroBoosters(heroId: string): Promise<HeroBooster[]>;
  upsertHeroBooster(input: UpsertBoosterInput): Promise<HeroBooster>;

  // Inventory & Items
  listItemTemplates(): Promise<ItemTemplate[]>;
  listHeroInventory(heroId: string): Promise<HeroInventoryItem[]>;
  findInventoryItemById(heroId: string, inventoryItemId: string): Promise<HeroInventoryItem | null>;
  addInventoryItem(input: AddInventoryItemInput): Promise<HeroInventoryItem>;
  equipInventoryItem(heroId: string, inventoryItemId: string): Promise<HeroInventoryItem>;
  unequipInventoryItem(heroId: string, inventoryItemId: string): Promise<HeroInventoryItem>;
  setTransmogInventoryItem(
    heroId: string,
    inventoryItemId: string,
    enabled: boolean,
  ): Promise<HeroInventoryItem>;
  deleteInventoryItem(heroId: string, inventoryItemId: string): Promise<void>;

  // Duels
  listDuelOpponents(excludeHeroId: string, targetHonor: number, limit: number): Promise<PublicHeroSummary[]>;
  findQualifyingRevengeDuel(
    attackerId: string,
    defenderId: string,
    nowIso: string,
  ): Promise<DuelRecord | null>;
  createDuel(input: CreateDuelInput): Promise<DuelRecord>;
  listRecentDuelsForHero(heroId: string, limit: number): Promise<DuelRecord[]>;

  // Rankings
  listPlayerRankings(limit: number, offset: number): Promise<PlayerRankingEntry[]>;
  findHeroRank(heroId: string): Promise<number | null>;

  // Lojinha da Dona Márcia
  listHeroShopOffers(heroId: string): Promise<ShopOffer[]>;
  replaceHeroShopOffers(
    heroId: string,
    offers: readonly CreateShopOfferInput[],
  ): Promise<ShopOffer[]>;
  findHeroShopOfferById(heroId: string, offerId: string): Promise<ShopOffer | null>;
  markShopOfferPurchased(heroId: string, offerId: string): Promise<ShopOffer>;
}
