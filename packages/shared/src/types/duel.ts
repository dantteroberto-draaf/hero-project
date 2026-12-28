import type { AvatarConfig, HeroStats } from './hero.js';
import type { EquipmentSlot } from './item.js';

export interface CombatantVisualSnapshot {
  poseId: string;
  avatarConfig: AvatarConfig;
  equippedAssetKeys: Partial<Record<EquipmentSlot, string>>;
}

export interface CombatantSnapshot {
  id: string;
  name: string;
  title: string;
  level: number;
  maxHp: number;
  stats: HeroStats;
  weaponDamage: number;
  visual?: CombatantVisualSnapshot;
}

export interface CombatTurnEvent {
  turn: number;
  attackerId: string;
  defenderId: string;
  damage: number;
  isCrit: boolean;
  isDodge: boolean;
  luckEffect: string | null;
  onomatopoeia: string;
  attackerHpAfter: number;
  defenderHpAfter: number;
}

export interface CombatLog {
  attacker: CombatantSnapshot;
  defender: CombatantSnapshot;
  turns: CombatTurnEvent[];
  winnerId: string;
  totalTurns: number;
}

export interface DuelRecord {
  id: string;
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
