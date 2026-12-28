import type {
  BoosterTier,
  BoosterType,
  CreateHeroInput,
  DailyPatrolTaskType,
  StatKey,
  TeamEmblemConfig,
  TeamRole,
  TeamUpgradeType,
  UpdateHeroAppearanceInput,
} from '@hero/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  activateBooster,
  adoptPet,
  ApiError,
  attackDuel,
  buyShopOffer,
  buyTeamUpgrade,
  cancelMission,
  claimAchievement,
  cancelTeamBattleCheckIn,
  changeTeamMemberRole,
  checkInTeamBattle,
  claimMission,
  claimPatrolBonus,
  claimPatrolTask,
  claimTraining,
  createHero,
  createTeam,
  deleteInboxMessage,
  donateToTeam,
  equipInventoryItem,
  equipPet,
  fetchAchievements,
  fetchBoosters,
  fetchDuelOpponents,
  fetchHeroPoses,
  fetchHeroProfile,
  fetchInbox,
  fetchInventory,
  fetchMeHero,
  fetchMissions,
  fetchMyTeam,
  fetchPatrol,
  fetchPets,
  fetchRankings,
  fetchShop,
  fetchTeamBattle,
  fetchTeamRankings,
  fetchTeamsDirectory,
  inviteToTeam,
  joinTeam,
  kickTeamMember,
  leaveTeam,
  markAllInboxMessagesRead,
  markInboxMessageRead,
  refillResource,
  refreshShop,
  renamePet,
  resolveTeamBattle,
  respondTeamInvite,
  scheduleTeamBattle,
  selectHeroPose,
  sellShopItem,
  sendTeamChatMessage,
  setTransmogInventoryItem,
  startMission,
  startTraining,
  unequipInventoryItem,
  unlockHeroPose,
  updateHeroAppearance,
  updateTeamSettings,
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

export function useMyTeam() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['my-team', token],
    queryFn: () => fetchMyTeam(token as string),
    enabled: Boolean(token),
    refetchInterval: 15_000,
  });
}

export function useTeamsDirectory() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['teams', token],
    queryFn: () => fetchTeamsDirectory(token as string),
    enabled: Boolean(token),
  });
}

export function useTeamRankings() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['team-rankings', token],
    queryFn: () => fetchTeamRankings(token as string),
    enabled: Boolean(token),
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
    void queryClient.invalidateQueries({ queryKey: ['team-rankings'] });
    void queryClient.invalidateQueries({ queryKey: ['shop'] });
    void queryClient.invalidateQueries({ queryKey: ['teams'] });
    void queryClient.invalidateQueries({ queryKey: ['my-team'] });
    void queryClient.invalidateQueries({ queryKey: ['patrol'] });
    void queryClient.invalidateQueries({ queryKey: ['inbox'] });
    void queryClient.invalidateQueries({ queryKey: ['poses'] });
    void queryClient.invalidateQueries({ queryKey: ['achievements'] });
    void queryClient.invalidateQueries({ queryKey: ['pets'] });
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

export function useCancelMission() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: () => cancelMission(token as string),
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

export function useCreateTeam() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      motto: string;
      isOpen: boolean;
      emblemConfig: TeamEmblemConfig;
    }) => createTeam(token as string, payload),
    onSuccess: invalidateAll,
  });
}

export function useJoinTeam() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (teamId: string) => joinTeam(token as string, teamId),
    onSuccess: invalidateAll,
  });
}

export function useLeaveTeam() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: () => leaveTeam(token as string),
    onSuccess: invalidateAll,
  });
}

export function useUpdateTeamSettings() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (payload: { motto?: string; isOpen?: boolean }) =>
      updateTeamSettings(token as string, payload),
    onSuccess: invalidateAll,
  });
}

export function useInviteToTeam() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (payload: { heroId?: string; heroName?: string }) =>
      inviteToTeam(token as string, payload),
    onSuccess: invalidateAll,
  });
}

export function useRespondTeamInvite() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: ({ inviteId, accept }: { inviteId: string; accept: boolean }) =>
      respondTeamInvite(token as string, inviteId, accept),
    onSuccess: invalidateAll,
  });
}

export function useChangeTeamMemberRole() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: ({ heroId, role }: { heroId: string; role: TeamRole }) =>
      changeTeamMemberRole(token as string, heroId, role),
    onSuccess: invalidateAll,
  });
}

export function useKickTeamMember() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (heroId: string) => kickTeamMember(token as string, heroId),
    onSuccess: invalidateAll,
  });
}

export function useDonateToTeam() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (payload: { pilas: number; churros: number }) =>
      donateToTeam(token as string, payload),
    onSuccess: invalidateAll,
  });
}

export function useBuyTeamUpgrade() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (upgradeType: TeamUpgradeType) => buyTeamUpgrade(token as string, upgradeType),
    onSuccess: invalidateAll,
  });
}

export function useSendTeamChatMessage() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (content: string) => sendTeamChatMessage(token as string, content),
    onSuccess: invalidateAll,
  });
}

export function useScheduleTeamBattle() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: ({
      defenderTeamId,
      startsInMinutes = 10,
    }: {
      defenderTeamId: string;
      startsInMinutes?: number;
    }) => scheduleTeamBattle(token as string, defenderTeamId, startsInMinutes),
    onSuccess: invalidateAll,
  });
}

export function useCheckInTeamBattle() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (battleId: string) => checkInTeamBattle(token as string, battleId),
    onSuccess: invalidateAll,
  });
}

export function useCancelTeamBattleCheckIn() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (battleId: string) => cancelTeamBattleCheckIn(token as string, battleId),
    onSuccess: invalidateAll,
  });
}

export function useResolveTeamBattle() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (battleId: string) => resolveTeamBattle(token as string, battleId),
    onSuccess: invalidateAll,
  });
}

export function usePatrol() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['patrol', token],
    queryFn: () => fetchPatrol(token as string),
    enabled: Boolean(token),
  });
}

export function useClaimPatrolTask() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (taskType: DailyPatrolTaskType) => claimPatrolTask(token as string, taskType),
    onSuccess: invalidateAll,
  });
}

export function useClaimPatrolBonus() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: () => claimPatrolBonus(token as string),
    onSuccess: invalidateAll,
  });
}

export function useInbox() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['inbox', token],
    queryFn: () => fetchInbox(token as string),
    enabled: Boolean(token),
    refetchInterval: 20_000,
  });
}

export function useMarkMessageRead() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (messageId: string) => markInboxMessageRead(token as string, messageId),
    onSuccess: invalidateAll,
  });
}

export function useMarkAllMessagesRead() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: () => markAllInboxMessagesRead(token as string),
    onSuccess: invalidateAll,
  });
}

export function useDeleteMessage() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (messageId: string) => deleteInboxMessage(token as string, messageId),
    onSuccess: invalidateAll,
  });
}

export function useHeroPoses() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['poses', token],
    queryFn: () => fetchHeroPoses(token as string),
    enabled: Boolean(token),
  });
}

export function useUnlockHeroPose() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: ({ poseId, autoEquip = true }: { poseId: string; autoEquip?: boolean }) =>
      unlockHeroPose(token as string, poseId, autoEquip),
    onSuccess: invalidateAll,
  });
}

export function useUpdateHeroAppearance() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (payload: UpdateHeroAppearanceInput) =>
      updateHeroAppearance(token as string, payload),
    onSuccess: invalidateAll,
  });
}

export function useAchievements() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['achievements', token],
    queryFn: () => fetchAchievements(token as string),
    enabled: Boolean(token),
  });
}

export function useClaimAchievement() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (achievementId: string) => claimAchievement(token as string, achievementId),
    onSuccess: invalidateAll,
  });
}

export function usePets() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['pets', token],
    queryFn: () => fetchPets(token as string),
    enabled: Boolean(token),
  });
}

export function useAdoptPet() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (templateId: string) => adoptPet(token as string, templateId),
    onSuccess: invalidateAll,
  });
}

export function useEquipPet() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: (petId: string | null) => equipPet(token as string, petId),
    onSuccess: invalidateAll,
  });
}

export function useRenamePet() {
  const { token } = useAuth();
  const invalidateAll = useInvalidateAll();
  return useMutation({
    mutationFn: ({ petId, nickname }: { petId: string; nickname: string }) =>
      renamePet(token as string, petId, nickname),
    onSuccess: invalidateAll,
  });
}

export function useTeamBattle(battleId: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['team-battle', token, battleId],
    queryFn: () => fetchTeamBattle(token as string, battleId),
    enabled: Boolean(token),
    // Combate resolvido não muda mais
    staleTime: Infinity,
  });
}
