import type {
  AchievementCategoryId,
  AchievementReward,
  AchievementsState,
  ActiveMission,
  ActiveTraining,
  BoosterCatalogEntry,
  BoosterTier,
  BoosterType,
  CombatLog,
  CreateHeroInput,
  DailyPatrolState,
  DailyPatrolTaskType,
  DuelRecord,
  Hero,
  HeroBooster,
  HeroInventoryItem,
  HeroMessage,
  HeroPet,
  HeroPoseCatalogItem,
  HeroStats,
  MissionTemplate,
  PetTemplate,
  Pose,
  ShopOffer,
  StatKey,
  Team,
  TeamBattle,
  TeamBonuses,
  TeamChatMessage,
  TeamEmblemConfig,
  TeamInvite,
  TeamMember,
  TeamRankingEntry,
  TeamRole,
  TeamUpgradeType,
  UpdateHeroAppearanceInput,
} from '@hero/shared';

export interface ApiHealthResponse {
  status: 'ok';
  service: string;
  timestamp: string;
  supabaseConfigured: boolean;
  devAuthMode: boolean;
  config: {
    maxEnergy: number;
    maxCourage: number;
    maxDailyEnergyRefills: number;
    maxDailyCourageRefills: number;
    orientation: 'landscape';
  };
}

export interface EffectiveStatsDto {
  stats: HeroStats;
  rawStatsBeforeBooster: HeroStats;
  teamBaseStatBonus?: HeroStats;
  teamSkillsBonusPercent?: number;
  weaponDamage: number;
  skillsMultiplier: number;
  specialEffects: string[];
}

export interface ActiveMissionWithTimer extends ActiveMission {
  remainingSeconds: number;
}

export interface ActiveTrainingWithTimer extends ActiveTraining {
  remainingSeconds: number;
}

export interface FullHeroPayload {
  hero: Hero;
  team: {
    id: string;
    name: string;
    honor: number;
    role: TeamRole | null;
    emblemConfig: TeamEmblemConfig;
    bonuses: TeamBonuses;
  } | null;
  xpToNextLevel: number;
  maxHp: number;
  effectiveStats: EffectiveStatsDto;
  resources: {
    energy: {
      current: number;
      nextPointInSeconds: number;
      effectiveIntervalSeconds: number;
      dailyRefillsUsed: number;
    };
    courage: {
      current: number;
      nextPointInSeconds: number;
      effectiveIntervalSeconds: number;
      dailyRefillsUsed: number;
    };
    trainingEnergy: {
      current: number;
      max: number;
    };
  };
  activeBoosters: HeroBooster[];
  unlockedPoseIds: string[];
  unreadMessagesCount: number;
  patrolSummary: {
    claimableCount: number;
    streak: number;
    bestStreak: number;
  };
  equippedPet: { assetKey: string; name: string } | null;
  achievementsSummary: { claimableCount: number };
  equippedItems: HeroInventoryItem[];
  transmogItems: HeroInventoryItem[];
  activeMission: ActiveMissionWithTimer | null;
  activeTraining: ActiveTrainingWithTimer | null;
}

export interface MissionTemplateDto extends MissionTemplate {
  unlocked: boolean;
}

export interface RegionDto {
  id: string;
  name: string;
  unlockLevel: number;
  subtitle: string;
  mapImage: string | null;
  itemPowerBonus: number;
  unlocked: boolean;
}

export interface MissionsResponse {
  regions: RegionDto[];
  missions: MissionTemplateDto[];
  activeMission: ActiveMissionWithTimer | null;
  energy: {
    current: number;
    max: number;
    nextPointInSeconds: number;
    effectiveIntervalSeconds: number;
    dailyRefillsUsed: number;
    dailyRefillsRemaining: number;
  };
}

export interface MissionClaimResponse {
  won: boolean;
  xpGained: number;
  pilasGained: number;
  levelsGained: number;
  xpToNextLevel: number;
  droppedItem: HeroInventoryItem | null;
  combatLog: CombatLog | null;
  hero: Hero;
}

export interface RefillResponse {
  resource: 'energy' | 'courage';
  costPaid: number;
  dailyRefillsUsed: number;
  dailyRefillsRemaining: number;
  hero: Hero;
}

export interface TrainingStartResponse {
  trainingEnergyCost: number;
  trainingEnergyRemaining: number;
  durationSeconds: number;
  dailyTrainingRemaining: number;
  activeTraining: ActiveTrainingWithTimer;
  hero: Hero;
}

export interface ShopResponse {
  offers: ShopOffer[];
  freeRefreshAvailable: boolean;
  refreshChurrosCost: number;
  hero: Hero;
}

export interface ShopRefreshResponse extends ShopResponse {
  usedFreeRefresh: boolean;
  churrosPaid: number;
}

export interface ShopBuyResponse {
  purchasedItem: HeroInventoryItem;
  offerId: string;
  hero: Hero;
}

export interface SellItemResponse {
  soldItemId: string;
  pilasEarned: number;
  hero: Hero;
}

export interface PublicHeroProfileResponse {
  hero: {
    id: string;
    name: string;
    title: string;
    bio: string;
    level: number;
    honor: number;
    activePoseId: string;
    avatarConfig: Hero['avatarConfig'];
    stats: HeroStats;
  };
  team: {
    id: string;
    name: string;
    honor: number;
    role: TeamRole;
    emblemConfig: TeamEmblemConfig;
  } | null;
  rank: number | null;
  maxHp: number;
  effectiveStats: EffectiveStatsDto;
  equippedPet: { assetKey: string; name: string } | null;
  equippedItems: HeroInventoryItem[];
  transmogItems: HeroInventoryItem[];
  isOwnHero: boolean;
}

export interface TrainingClaimResponse {
  statTarget: StatKey;
  newStatValue: number;
  hero: Hero;
}

export interface BoostersResponse {
  catalog: BoosterCatalogEntry[];
  active: HeroBooster[];
}

export interface ActivateBoosterResponse {
  booster: HeroBooster;
  costPaid: number;
  currency: 'pilas' | 'churros';
  hero: Hero;
}

export interface InventoryResponse {
  items: HeroInventoryItem[];
  effectiveStats: EffectiveStatsDto;
  poses: {
    activePoseId: string;
    unlockedPoseIds: string[];
    catalog: Pose[];
  };
}

export interface PublicOpponentDto {
  id: string;
  name: string;
  title: string;
  level: number;
  honor: number;
  activePoseId: string;
  avatarConfig: Hero['avatarConfig'];
  stats: HeroStats;
}

export interface DuelsOpponentsResponse {
  opponents: PublicOpponentDto[];
  recentDuels: DuelRecord[];
  courage: number;
  maxCourage: number;
  courageCost: number;
  nextPointInSeconds: number;
}

export interface DuelAttackResponse {
  duel: DuelRecord;
  won: boolean;
  rewards: {
    attackerHonorDelta: number;
    defenderHonorDelta: number;
    pilasReward: number;
  };
  combatLog: CombatLog;
  hero: Hero;
}

export interface RankingEntryDto {
  rank: number;
  id: string;
  name: string;
  title: string;
  level: number;
  honor: number;
  activePoseId: string;
  avatarConfig: Hero['avatarConfig'];
}

export interface RankingsResponse {
  players: RankingEntryDto[];
  myRank: number | null;
  limit: number;
  offset: number;
}

export interface TeamRankingsResponse {
  teams: TeamRankingEntry[];
  myTeamRank: number | null;
  myTeamId: string | null;
  limit: number;
  offset: number;
}

export interface TeamUpgradeViewDto {
  type: TeamUpgradeType;
  label: string;
  description: string;
  unitLabel: string;
  perLevel: number;
  currentLevel: number;
  nextLevel: number;
  maxLevel: number;
  currentBonusValue: number;
  nextBonusValue: number;
  costPilas: number;
  costChurros: number;
  isMaxed: boolean;
}

export interface TeamsDirectoryResponse {
  teams: TeamRankingEntry[];
  pendingInvites: TeamInvite[];
  creationCostPilas: number;
  myTeamId: string | null;
}

export interface MyTeamResponse {
  team: Team | null;
  bonuses: TeamBonuses | null;
  myRole: TeamRole | null;
  myJoinedAt: string | null;
  myTeamRank: number | null;
  members: TeamMember[];
  pendingInvites: TeamInvite[];
  messages: TeamChatMessage[];
  battles: TeamBattle[];
  upgrades: TeamUpgradeViewDto[];
  myPendingInvites: TeamInvite[];
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3333').replace(/\/$/, '');

export async function apiFetch<T>(
  path: string,
  options: {
    token?: string | null;
    method?: string;
    body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    let code = `HTTP_${response.status}`;
    let message = response.statusText || 'Erro ao comunicar com a API.';
    let details: Record<string, unknown> | undefined;

    try {
      const errorJson = (await response.json()) as {
        error?: string;
        message?: string;
        details?: Record<string, unknown>;
      };
      if (errorJson.error) code = errorJson.error;
      if (errorJson.message) message = errorJson.message;
      details = errorJson.details;
    } catch {
      // mantém fallback de texto
    }

    throw new ApiError(response.status, code, message, details);
  }

  return (await response.json()) as T;
}

export const fetchHealth = () => apiFetch<ApiHealthResponse>('/health');

export const fetchMeHero = (token: string) => apiFetch<FullHeroPayload>('/me/hero', { token });

export const createHero = (token: string, payload: CreateHeroInput) =>
  apiFetch<FullHeroPayload>('/me/hero', { token, method: 'POST', body: payload });

export const selectHeroPose = (token: string, poseId: string) =>
  apiFetch<{ activePoseId: string; hero: Hero }>('/hero/pose', {
    token,
    method: 'POST',
    body: { poseId },
  });

export const fetchMissions = (token: string) => apiFetch<MissionsResponse>('/missions', { token });

export const startMission = (token: string, templateId: string) =>
  apiFetch<{ activeMission: ActiveMissionWithTimer; hero: Hero }>('/missions/start', {
    token,
    method: 'POST',
    body: { templateId },
  });

export const claimMission = (token: string) =>
  apiFetch<MissionClaimResponse>('/missions/claim', { token, method: 'POST' });

export const cancelMission = (token: string) =>
  apiFetch<{ cancelledMissionId: string; hero: Hero }>('/missions/cancel', {
    token,
    method: 'POST',
  });

export const refillResource = (token: string, resource: 'energy' | 'courage') =>
  apiFetch<RefillResponse>('/resources/refill', {
    token,
    method: 'POST',
    body: { resource },
  });

export const startTraining = (token: string, statTarget: StatKey) =>
  apiFetch<TrainingStartResponse>('/training/start', {
    token,
    method: 'POST',
    body: { statTarget },
  });

export const claimTraining = (token: string) =>
  apiFetch<TrainingClaimResponse>('/training/claim', { token, method: 'POST' });

export const fetchBoosters = (token: string) => apiFetch<BoostersResponse>('/boosters', { token });

export const activateBooster = (
  token: string,
  boosterType: BoosterType,
  tier: BoosterTier,
) =>
  apiFetch<ActivateBoosterResponse>('/boosters/activate', {
    token,
    method: 'POST',
    body: { boosterType, tier },
  });

export const fetchInventory = (token: string) =>
  apiFetch<InventoryResponse>('/inventory', { token });

export const equipInventoryItem = (token: string, inventoryItemId: string) =>
  apiFetch<{ item: HeroInventoryItem; effectiveStats: EffectiveStatsDto }>('/inventory/equip', {
    token,
    method: 'POST',
    body: { inventoryItemId },
  });

export const unequipInventoryItem = (token: string, inventoryItemId: string) =>
  apiFetch<{ item: HeroInventoryItem; effectiveStats: EffectiveStatsDto }>('/inventory/unequip', {
    token,
    method: 'POST',
    body: { inventoryItemId },
  });

export const setTransmogInventoryItem = (
  token: string,
  inventoryItemId: string,
  enabled: boolean,
) =>
  apiFetch<{ item: HeroInventoryItem }>('/inventory/transmog', {
    token,
    method: 'POST',
    body: { inventoryItemId, enabled },
  });

export const fetchDuelOpponents = (token: string) =>
  apiFetch<DuelsOpponentsResponse>('/duels/opponents', { token });

export const attackDuel = (token: string, defenderId: string, isRevenge = false) =>
  apiFetch<DuelAttackResponse>('/duels/attack', {
    token,
    method: 'POST',
    body: { defenderId, isRevenge },
  });

export const fetchRankings = (token: string, limit = 50, offset = 0) =>
  apiFetch<RankingsResponse>(`/rankings/players?limit=${limit}&offset=${offset}`, { token });

export const fetchShop = (token: string) => apiFetch<ShopResponse>('/shop', { token });

export const refreshShop = (token: string) =>
  apiFetch<ShopRefreshResponse>('/shop/refresh', { token, method: 'POST' });

export const buyShopOffer = (token: string, offerId: string) =>
  apiFetch<ShopBuyResponse>('/shop/buy', { token, method: 'POST', body: { offerId } });

export const sellShopItem = (token: string, inventoryItemId: string) =>
  apiFetch<SellItemResponse>('/shop/sell', {
    token,
    method: 'POST',
    body: { inventoryItemId },
  });

export const fetchHeroProfile = (token: string, heroId: string) =>
  apiFetch<PublicHeroProfileResponse>(`/heroes/${heroId}/profile`, { token });

export const fetchTeamRankings = (token: string, limit = 50, offset = 0) =>
  apiFetch<TeamRankingsResponse>(`/rankings/teams?limit=${limit}&offset=${offset}`, { token });

export const fetchTeamsDirectory = (token: string) =>
  apiFetch<TeamsDirectoryResponse>('/teams', { token });

export const fetchMyTeam = (token: string) => apiFetch<MyTeamResponse>('/teams/my', { token });

export const createTeam = (
  token: string,
  payload: {
    name: string;
    motto: string;
    isOpen: boolean;
    emblemConfig: TeamEmblemConfig;
  },
) => apiFetch<MyTeamResponse>('/teams', { token, method: 'POST', body: payload });

export const joinTeam = (token: string, teamId: string) =>
  apiFetch<MyTeamResponse>(`/teams/${teamId}/join`, { token, method: 'POST' });

export const leaveTeam = (token: string) =>
  apiFetch<{ left: boolean }>('/teams/leave', { token, method: 'POST' });

export const updateTeamSettings = (
  token: string,
  payload: { motto?: string; isOpen?: boolean },
) => apiFetch<MyTeamResponse>('/teams/my/settings', { token, method: 'PATCH', body: payload });

export const inviteToTeam = (
  token: string,
  payload: { heroId?: string; heroName?: string },
) => apiFetch<{ invite: TeamInvite }>('/teams/my/invites', { token, method: 'POST', body: payload });

export const respondTeamInvite = (token: string, inviteId: string, accept: boolean) =>
  apiFetch<{ accepted: boolean } & Partial<MyTeamResponse>>(
    `/teams/invites/${inviteId}/respond`,
    { token, method: 'POST', body: { accept } },
  );

export const changeTeamMemberRole = (token: string, heroId: string, role: TeamRole) =>
  apiFetch<MyTeamResponse>(`/teams/my/members/${heroId}/role`, {
    token,
    method: 'POST',
    body: { role },
  });

export const kickTeamMember = (token: string, heroId: string) =>
  apiFetch<MyTeamResponse>(`/teams/my/members/${heroId}`, { token, method: 'DELETE' });

export const donateToTeam = (token: string, payload: { pilas: number; churros: number }) =>
  apiFetch<MyTeamResponse>('/teams/my/donate', { token, method: 'POST', body: payload });

export const buyTeamUpgrade = (token: string, upgradeType: TeamUpgradeType) =>
  apiFetch<MyTeamResponse>('/teams/my/upgrades', {
    token,
    method: 'POST',
    body: { upgradeType },
  });

export const sendTeamChatMessage = (token: string, content: string) =>
  apiFetch<{ message: TeamChatMessage }>('/teams/my/chat', {
    token,
    method: 'POST',
    body: { content },
  });

export const scheduleTeamBattle = (
  token: string,
  defenderTeamId: string,
  startsInMinutes = 10,
) =>
  apiFetch<{ battle: TeamBattle }>('/teams/battles/schedule', {
    token,
    method: 'POST',
    body: { defenderTeamId, startsInMinutes },
  });

export const checkInTeamBattle = (token: string, battleId: string) =>
  apiFetch<{ battle: TeamBattle }>(`/teams/battles/${battleId}/check-in`, {
    token,
    method: 'POST',
  });

export const cancelTeamBattleCheckIn = (token: string, battleId: string) =>
  apiFetch<{ battle: TeamBattle }>(`/teams/battles/${battleId}/check-in`, {
    token,
    method: 'DELETE',
  });

export const resolveTeamBattle = (token: string, battleId: string) =>
  apiFetch<{ battle: TeamBattle }>(`/teams/battles/${battleId}/resolve`, {
    token,
    method: 'POST',
  });

// --- Fase 2: Aparência, Poses, Patrulha do Dia e Correio ---

export interface HeroPoseViewDto extends HeroPoseCatalogItem {
  unlocked: boolean;
  isActive: boolean;
}

export interface HeroPosesResponse {
  activePoseId: string;
  poses: HeroPoseViewDto[];
}

export interface InboxMessageDto extends HeroMessage {
  canRevenge: boolean;
}

export interface InboxResponse {
  messages: InboxMessageDto[];
  unreadCount: number;
  pendingTeamInvites: TeamInvite[];
}

export interface ClaimPatrolTaskResponse {
  patrol: DailyPatrolState;
  hero: Hero;
  xpGained: number;
  pilasGained: number;
  levelsGained: number;
}

export interface ClaimPatrolBonusResponse {
  patrol: DailyPatrolState;
  hero: Hero;
  xpGained: number;
  pilasGained: number;
  churrosGained: number;
  levelsGained: number;
  streak: number;
}

export const updateHeroAppearance = (token: string, payload: UpdateHeroAppearanceInput) =>
  apiFetch<{ hero: Hero }>('/me/hero/appearance', {
    token,
    method: 'PATCH',
    body: payload,
  });

export const fetchHeroPoses = (token: string) =>
  apiFetch<HeroPosesResponse>('/hero/poses', { token });

export const unlockHeroPose = (token: string, poseId: string, autoEquip = true) =>
  apiFetch<{ hero: Hero; unlockedPoseIds: string[]; activePoseId: string }>(
    '/hero/poses/unlock',
    {
      token,
      method: 'POST',
      body: { poseId, autoEquip },
    },
  );

export const fetchPatrol = (token: string) =>
  apiFetch<DailyPatrolState>('/patrol', { token });

export const claimPatrolTask = (token: string, taskType: DailyPatrolTaskType) =>
  apiFetch<ClaimPatrolTaskResponse>('/patrol/claim-task', {
    token,
    method: 'POST',
    body: { taskType },
  });

export const claimPatrolBonus = (token: string) =>
  apiFetch<ClaimPatrolBonusResponse>('/patrol/claim-bonus', {
    token,
    method: 'POST',
  });

export const fetchInbox = (token: string) => apiFetch<InboxResponse>('/inbox', { token });

export const markInboxMessageRead = (token: string, messageId: string) =>
  apiFetch<{ message: HeroMessage }>(`/inbox/${messageId}/read`, {
    token,
    method: 'POST',
  });

export const markAllInboxMessagesRead = (token: string) =>
  apiFetch<{ ok: boolean }>('/inbox/read-all', {
    token,
    method: 'POST',
  });

export const deleteInboxMessage = (token: string, messageId: string) =>
  apiFetch<{ deleted: boolean }>(`/inbox/${messageId}`, {
    token,
    method: 'DELETE',
  });

export const fetchDuelById = (token: string, duelId: string) =>
  apiFetch<{ duel: DuelRecord }>(`/duels/${duelId}`, { token });

export interface AchievementsResponse extends AchievementsState {
  categories: { id: AchievementCategoryId; label: string }[];
}

export interface ClaimAchievementResponse extends AchievementsState {
  achievementId: string;
  tier: number;
  reward: AchievementReward;
  levelsGained: number;
  hero: Hero;
}

export const fetchAchievements = (token: string) =>
  apiFetch<AchievementsResponse>('/achievements', { token });

export const claimAchievement = (token: string, achievementId: string) =>
  apiFetch<ClaimAchievementResponse>(`/achievements/${achievementId}/claim`, {
    token,
    method: 'POST',
  });

export interface PetEntry {
  template: PetTemplate;
  effect: { name: string; description: string };
  bonusStats: HeroStats;
  owned: HeroPet | null;
}

export interface PetsResponse {
  unlocked: boolean;
  unlockLevel: number;
  pilas: number;
  pets: PetEntry[];
}

export const fetchPets = (token: string) => apiFetch<PetsResponse>('/pets', { token });

export const adoptPet = (token: string, templateId: string) =>
  apiFetch<PetsResponse>(`/pets/${templateId}/adopt`, { token, method: 'POST' });

/** `null` guarda o acompanhante atual em casa. */
export const equipPet = (token: string, petId: string | null) =>
  apiFetch<PetsResponse>(petId ? `/pets/${petId}/equip` : '/pets/unequip', { token, method: 'POST' });

export const renamePet = (token: string, petId: string, nickname: string) =>
  apiFetch<PetsResponse>(`/pets/${petId}`, { token, method: 'PATCH', body: { nickname } });

/** Combate com fichas e golpes, para o replay. */
export const fetchTeamBattle = (token: string, battleId: string) =>
  apiFetch<{ battle: TeamBattle }>(`/teams/battles/${battleId}`, { token });
