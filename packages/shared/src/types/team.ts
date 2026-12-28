export type TeamRole = 'lider' | 'comandante' | 'membro';

export type TeamUpgradeType = 'capacity' | 'mission_rewards' | 'regen' | 'skills';

export type TeamInviteStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

export type TeamBattleStatus = 'scheduled' | 'resolved';

export interface TeamEmblemConfig {
  shape: string;
  primaryColor: string;
  secondaryColor: string;
  icon: string;
}

export interface Team {
  id: string;
  name: string;
  motto: string;
  emblemConfig: TeamEmblemConfig;
  leaderId: string | null;
  honor: number;
  isOpen: boolean;
  treasuryPilas: number;
  treasuryChurros: number;
  upgradeCapacityLevel: number;
  upgradeMissionRewardsLevel: number;
  upgradeRegenLevel: number;
  upgradeSkillsLevel: number;
  createdAt: string;
}

export interface TeamBonuses {
  maxMembers: number;
  missionRewardsBonusPercent: number;
  regenBonusPercent: number;
  skillsBaseBonusPercent: number;
}

export interface TeamMember {
  teamId: string;
  heroId: string;
  heroName: string;
  heroTitle: string;
  heroLevel: number;
  heroHonor: number;
  role: TeamRole;
  joinedAt: string;
  donatedPilas: number;
  donatedChurros: number;
}

export interface TeamInvite {
  id: string;
  teamId: string;
  teamName: string;
  teamEmblem: TeamEmblemConfig;
  teamHonor: number;
  invitedHeroId: string;
  invitedHeroName: string;
  invitedByHeroId: string;
  invitedByHeroName: string;
  status: TeamInviteStatus;
  createdAt: string;
}

export interface TeamChatMessage {
  id: string;
  teamId: string;
  heroId: string;
  heroName: string;
  heroRole: TeamRole;
  content: string;
  createdAt: string;
}

export interface TeamBattleParticipant {
  battleId: string;
  teamId: string;
  heroId: string;
  heroName: string;
  heroLevel: number;
  checkedInAt: string;
}

export interface TeamBattleRoundLog {
  roundNumber: number;
  attackerHeroId: string;
  attackerHeroName: string;
  defenderHeroId: string;
  defenderHeroName: string;
  winnerHeroId: string;
  winnerName: string;
  winnerRemainingHp: number;
  winnerMaxHp: number;
  totalTurns: number;
}

export interface TeamBattleLog {
  attackerTeamId: string;
  attackerTeamName: string;
  defenderTeamId: string;
  defenderTeamName: string;
  winnerTeamId: string;
  winReason: 'combat' | 'walkover' | 'empty_defender_win';
  attackerInitialCount: number;
  defenderInitialCount: number;
  attackerSurvivors: number;
  defenderSurvivors: number;
  rounds: TeamBattleRoundLog[];
}

export interface TeamBattle {
  id: string;
  attackerTeamId: string;
  attackerTeamName: string;
  defenderTeamId: string;
  defenderTeamName: string;
  scheduledByHeroId: string;
  scheduledAt: string;
  startsAt: string;
  status: TeamBattleStatus;
  winnerTeamId: string | null;
  attackerHonorDelta: number;
  defenderHonorDelta: number;
  battleLog: TeamBattleLog | null;
  resolvedAt: string | null;
  participants: TeamBattleParticipant[];
}

export interface TeamRankingEntry {
  rank: number;
  id: string;
  name: string;
  motto: string;
  emblemConfig: TeamEmblemConfig;
  honor: number;
  memberCount: number;
  maxMembers: number;
  isOpen: boolean;
}
