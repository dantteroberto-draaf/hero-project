import type {
  ActiveMission,
  ActiveTraining,
  AvatarConfig,
  BoosterBonusPercent,
  BoosterTier,
  BoosterType,
  CombatLog,
  DailyPatrolRecord,
  DuelRecord,
  Hero,
  HeroAchievementRecord,
  HeroBooster,
  HeroInventoryItem,
  HeroMessage,
  HeroMessageKind,
  HeroPet,
  HeroStats,
  ItemTemplate,
  MissionStatus,
  MissionTemplate,
  Pose,
  ShopOffer,
  StatKey,
  Team,
  TeamBattle,
  TeamBattleLog,
  TeamBattleParticipant,
  TeamBattleStatus,
  TeamChatMessage,
  TeamEmblemConfig,
  TeamInvite,
  TeamInviteStatus,
  TeamMember,
  TeamRankingEntry,
  TeamRole,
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
  bio?: string;
  avatarConfig?: AvatarConfig;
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
  patrolStreak?: number;
  patrolBestStreak?: number;
  patrolLastCompletedDate?: string | null;
  stats?: Partial<HeroStats>;
  activePoseId?: string;
  teamId?: string | null;
}

export interface CreateHeroMessageInput {
  heroId: string;
  kind: HeroMessageKind;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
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

export interface CreateTeamRecordInput {
  name: string;
  motto: string;
  emblemConfig: TeamEmblemConfig;
  leaderId: string;
  honor?: number;
  isOpen?: boolean;
  createdAt: string;
}

export interface TeamPatch {
  motto?: string;
  emblemConfig?: TeamEmblemConfig;
  leaderId?: string | null;
  honor?: number;
  isOpen?: boolean;
  treasuryPilas?: number;
  treasuryChurros?: number;
  upgradeCapacityLevel?: number;
  upgradeMissionRewardsLevel?: number;
  upgradeRegenLevel?: number;
  upgradeSkillsLevel?: number;
}

export interface AddTeamMemberInput {
  teamId: string;
  heroId: string;
  role: TeamRole;
  joinedAt: string;
}

export interface TeamMemberPatch {
  role?: TeamRole;
  donatedPilas?: number;
  donatedChurros?: number;
}

export interface CreateTeamInviteInput {
  teamId: string;
  invitedHeroId: string;
  invitedByHeroId: string;
  createdAt: string;
}

export interface CreateTeamMessageInput {
  teamId: string;
  heroId: string;
  heroName: string;
  heroRole: TeamRole;
  content: string;
  createdAt: string;
}

export interface CreateTeamBattleInput {
  attackerTeamId: string;
  defenderTeamId: string;
  scheduledByHeroId: string;
  scheduledAt: string;
  startsAt: string;
}

export interface TeamBattlePatch {
  status?: TeamBattleStatus;
  winnerTeamId?: string | null;
  attackerHonorDelta?: number;
  defenderHonorDelta?: number;
  battleLog?: TeamBattleLog | null;
  resolvedAt?: string | null;
}

export interface AddTeamBattleParticipantInput {
  battleId: string;
  teamId: string;
  heroId: string;
  checkedInAt: string;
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
  findDuelById(duelId: string): Promise<DuelRecord | null>;
  findQualifyingRevengeDuel(
    attackerId: string,
    defenderId: string,
    nowIso: string,
  ): Promise<DuelRecord | null>;
  createDuel(input: CreateDuelInput): Promise<DuelRecord>;
  listRecentDuelsForHero(heroId: string, limit: number): Promise<DuelRecord[]>;

  // Daily Patrol (Patrulha do Dia)
  getDailyPatrolProgress(heroId: string, patrolDateBrt: string): Promise<DailyPatrolRecord>;
  upsertDailyPatrolProgress(record: DailyPatrolRecord): Promise<DailyPatrolRecord>;

  // Hero Inbox (Correio do Herói)
  listHeroMessages(heroId: string, limit: number): Promise<HeroMessage[]>;
  countUnreadHeroMessages(heroId: string): Promise<number>;
  createHeroMessage(input: CreateHeroMessageInput): Promise<HeroMessage>;
  markHeroMessageRead(heroId: string, messageId: string): Promise<HeroMessage | null>;
  markAllHeroMessagesRead(heroId: string): Promise<void>;
  deleteHeroMessage(heroId: string, messageId: string): Promise<void>;
  markRevengeUsedOnMessages(heroId: string, attackerId: string): Promise<void>;

  // Conquistas
  listHeroAchievements(heroId: string): Promise<HeroAchievementRecord[]>;
  /** Soma `amount` ao contador de cada conquista. */
  addHeroAchievementProgress(
    heroId: string,
    increments: readonly { achievementId: string; amount: number }[],
  ): Promise<void>;
  /**
   * Avança o tier resgatado de `fromTier` para `fromTier + 1`, guardando o progresso visto.
   * Devolve `false` se outro resgate chegou antes (evita recompensa em dobro).
   */
  claimHeroAchievementTier(
    heroId: string,
    achievementId: string,
    fromTier: number,
    progress: number,
  ): Promise<boolean>;

  // Acompanhantes
  listHeroPets(heroId: string): Promise<HeroPet[]>;
  addHeroPet(input: { heroId: string; templateId: string; adoptedAt: string }): Promise<HeroPet>;
  /** Deixa só este acompanhante equipado; `null` guarda todos. */
  equipHeroPet(heroId: string, petId: string | null): Promise<void>;
  renameHeroPet(heroId: string, petId: string, nickname: string | null): Promise<void>;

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

  // Teams
  findTeamById(teamId: string): Promise<Team | null>;
  findTeamByNameCaseInsensitive(name: string): Promise<Team | null>;
  listTeams(limit: number, offset: number): Promise<TeamRankingEntry[]>;
  listTeamRankings(limit: number, offset: number): Promise<TeamRankingEntry[]>;
  findTeamRank(teamId: string): Promise<number | null>;
  createTeam(input: CreateTeamRecordInput): Promise<Team>;
  updateTeam(teamId: string, patch: TeamPatch): Promise<Team>;
  deleteTeam(teamId: string): Promise<void>;

  // Team Members
  listTeamMembers(teamId: string): Promise<TeamMember[]>;
  findTeamMemberByHeroId(heroId: string): Promise<TeamMember | null>;
  addTeamMember(input: AddTeamMemberInput): Promise<TeamMember>;
  updateTeamMember(teamId: string, heroId: string, patch: TeamMemberPatch): Promise<TeamMember>;
  removeTeamMember(teamId: string, heroId: string): Promise<void>;

  // Team Invites
  listTeamInvitesForHero(heroId: string): Promise<TeamInvite[]>;
  listPendingTeamInvitesForTeam(teamId: string): Promise<TeamInvite[]>;
  findTeamInviteById(inviteId: string): Promise<TeamInvite | null>;
  createTeamInvite(input: CreateTeamInviteInput): Promise<TeamInvite>;
  updateTeamInviteStatus(inviteId: string, status: TeamInviteStatus): Promise<TeamInvite>;

  // Team Chat
  listTeamMessages(teamId: string, limit: number): Promise<TeamChatMessage[]>;
  createTeamMessage(input: CreateTeamMessageInput): Promise<TeamChatMessage>;

  // Team Battles
  listTeamBattlesForTeam(teamId: string, limit: number): Promise<TeamBattle[]>;
  listScheduledTeamBattlesDue(nowIso: string): Promise<TeamBattle[]>;
  findTeamBattleById(battleId: string): Promise<TeamBattle | null>;
  createTeamBattle(input: CreateTeamBattleInput): Promise<TeamBattle>;
  /**
   * Reserva um combate vencido para ser resolvido. `false` = outra requisição já está cuidando
   * dele (reserva vale 1 minuto, para um erro no meio não travar o combate).
   */
  claimTeamBattleResolution(battleId: string, nowIso: string): Promise<boolean>;
  updateTeamBattle(battleId: string, patch: TeamBattlePatch): Promise<TeamBattle>;
  addTeamBattleParticipant(input: AddTeamBattleParticipantInput): Promise<TeamBattleParticipant>;
  removeTeamBattleParticipant(battleId: string, heroId: string): Promise<void>;
}
