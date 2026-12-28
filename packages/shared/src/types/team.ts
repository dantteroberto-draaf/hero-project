import type { CombatantVisualSnapshot } from './duel.js';
import type { PetEffectKey } from './pet.js';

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

/** Ficha de quem entrou na fila, guardada uma vez só (as rodadas apontam pelo id). */
export interface TeamBattleFighter {
  heroId: string;
  name: string;
  level: number;
  maxHp: number;
  side: 'attacker' | 'defender';
  visual?: CombatantVisualSnapshot;
  petName?: string;
}

/** Golpe resumido para o replay: os campos opcionais só aparecem quando aconteceram. */
export interface TeamBattleTurn {
  by: 'attacker' | 'defender';
  damage: number;
  /** HP de cada lado depois do golpe. */
  attackerHp: number;
  defenderHp: number;
  crit?: true;
  dodge?: true;
  luck?: string;
  pet?: PetEffectKey;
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
  attackerHpBefore: number;
  attackerHpAfter: number;
  defenderHpBefore: number;
  defenderHpAfter: number;
  /** Dano total causado por cada lado nesta rodada. */
  attackerDamage: number;
  defenderDamage: number;
  loserHeroId: string;
  /** `decision`: acabou o limite de turnos e venceu quem tinha mais HP proporcional. */
  finish: 'knockout' | 'decision';
  /** Só no detalhe do combate; a lista do time vem sem os golpes. */
  turns?: TeamBattleTurn[];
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
  mvp: TeamBattleMvp | null;
  fighters?: TeamBattleFighter[];
}

export interface TeamBattleMvp {
  heroId: string;
  name: string;
  side: 'attacker' | 'defender';
  knockouts: number;
  damage: number;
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
