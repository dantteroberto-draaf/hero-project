import type { BoosterTier, BoosterType, CreateHeroInput, StatKey } from '@hero/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  activateBooster,
  ApiError,
  attackDuel,
  buyShopOffer,
  claimMission,
  claimTraining,
  createHero,
  equipInventoryItem,
  fetchBoosters,
  fetchDuelOpponents,
  fetchHeroProfile,
  fetchInventory,
  fetchMeHero,
  fetchMissions,
  fetchRankings,
  fetchShop,
  refillResource,
  refreshShop,
  selectHeroPose,
  sellShopItem,
  setTransmogInventoryItem,
  startMission,
  startTraining,
  unequipInventoryItem,
} from '../services/api';
import { useAuth } from './useAuth';

export function useHero() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['hero', token],
    queryFn: () => fetchMeHero(token as string),
    enabled: Boolean(token),
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 404) return false;
      return failureCount < 1;
    },
    refetchInterval: 30_000,
  });
}

export function useMissions() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['missions', token],
    queryFn: () => fetchMissions(token as string),
    enabled: Boolean(token),
  });
}

export function useInventory() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['inventory', token],
    queryFn: () => fetchInventory(token as string),
    enabled: Boolean(token),
  });
}

export function useBoosters() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['boosters', token],
    queryFn: () => fetchBoosters(token as string),
    enabled: Boolean(token),
  });
}

export function useDuelsOpponents() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['duels', token],
    queryFn: () => fetchDuelOpponents(token as string),
    enabled: Boolean(token),
  });
}

export function useRankings() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['rankings', token],
    queryFn: () => fetchRankings(token as string),
    enabled: Boolean(token),
  });
}

export function useShop() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['shop', token],
    queryFn: () => fetchShop(token as string),
    enabled: Boolean(token),
  });
}

export function useHeroProfile(heroId: string | null) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['hero-profile', heroId, token],
    queryFn: () => fetchHeroProfile(token as string, heroId as string),
    enabled: Boolean(token && heroId),
  });
}

function useInvalidateAll() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['hero'] });
    void queryClient.invalidateQueries({ queryKey: ['missions'] });
    void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    void queryClient.invalidateQueries({ queryKey: ['boosters'] });
    void queryClient.invalidateQueries({ queryKey: ['duels'] });
    void queryClient.invalidateQueries({ queryKey: ['rankings'] });
    void queryClient.invalidateQueries({ queryKey: ['shop'] });
  };
}

export function useCreateHero() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (payload: CreateHeroInput) => createHero(token as string, payload),
    onSuccess: invalidateAll,
  });
}

export function useSelectPose() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (poseId: string) => selectHeroPose(token as string, poseId),
    onSuccess: invalidateAll,
  });
}

export function useStartMission() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (templateId: string) => startMission(token as string, templateId),
    onSuccess: invalidateAll,
  });
}

export function useClaimMission() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: () => claimMission(token as string),
    onSuccess: invalidateAll,
  });
}

export function useRefillResource() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (resource: 'energy' | 'courage') => refillResource(token as string, resource),
    onSuccess: invalidateAll,
  });
}

export function useStartTraining() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (statTarget: StatKey) => startTraining(token as string, statTarget),
    onSuccess: invalidateAll,
  });
}

export function useClaimTraining() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: () => claimTraining(token as string),
    onSuccess: invalidateAll,
  });
}

export function useActivateBooster() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: ({ boosterType, tier }: { boosterType: BoosterType; tier: BoosterTier }) =>
      activateBooster(token as string, boosterType, tier),
    onSuccess: invalidateAll,
  });
}

export function useEquipItem() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (inventoryItemId: string) => equipInventoryItem(token as string, inventoryItemId),
    onSuccess: invalidateAll,
  });
}

export function useUnequipItem() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (inventoryItemId: string) =>
      unequipInventoryItem(token as string, inventoryItemId),
    onSuccess: invalidateAll,
  });
}

export function useSetTransmog() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: ({ inventoryItemId, enabled }: { inventoryItemId: string; enabled: boolean }) =>
      setTransmogInventoryItem(token as string, inventoryItemId, enabled),
    onSuccess: invalidateAll,
  });
}

export function useAttackDuel() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: ({ defenderId, isRevenge = false }: { defenderId: string; isRevenge?: boolean }) =>
      attackDuel(token as string, defenderId, isRevenge),
    onSuccess: invalidateAll,
  });
}

export function useRefreshShop() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: () => refreshShop(token as string),
    onSuccess: invalidateAll,
  });
}

export function useBuyShopOffer() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (offerId: string) => buyShopOffer(token as string, offerId),
    onSuccess: invalidateAll,
  });
}

export function useSellShopItem() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (inventoryItemId: string) => sellShopItem(token as string, inventoryItemId),
    onSuccess: invalidateAll,
  });
}
