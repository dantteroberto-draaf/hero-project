import type {
  ActiveMission,
  ActiveTraining,
  BoosterCatalogEntry,
  BoosterTier,
  BoosterType,
  CombatLog,
  CreateHeroInput,
  DuelRecord,
  Hero,
  HeroBooster,
  HeroInventoryItem,
  HeroStats,
  MissionTemplate,
  Pose,
  ShopOffer,
  StatKey,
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
    level: number;
    honor: number;
    activePoseId: string;
    avatarConfig: Hero['avatarConfig'];
    stats: HeroStats;
  };
  rank: number | null;
  maxHp: number;
  effectiveStats: EffectiveStatsDto;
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
