import {
  COMBAT_CRIT_MULTIPLIER,
  COMBAT_MAX_TURNS,
  COMBAT_RELATIVE_SMOOTHING,
  ELO_K_FACTOR,
  REVENGE_BONUS_MULTIPLIER,
} from '../constants/game.js';
import type {
  CombatLog,
  CombatTurnEvent,
  CombatantSnapshot,
  CombatantVisualSnapshot,
} from '../types/duel.js';
import type { HeroStats } from '../types/hero.js';
import type { EquipmentSlot, HeroInventoryItem } from '../types/item.js';
import { PET_EFFECTS } from '../constants/pets.js';
import type { CombatPet, PetTurnEvent } from '../types/pet.js';
import { calculateMaxHp } from './stats.js';

export interface CombatantInput {
  id: string;
  name: string;
  title: string;
  level: number;
  stats: HeroStats;
  weaponDamage: number;
  specialEffects?: readonly string[];
  visual?: CombatantVisualSnapshot;
  pet?: CombatPet;
}

/**
 * Extrai os `assetKey` visuais por slot (prioriza `isTransmog` sobre `isEquipped`).
 */
export function extractVisualAssetKeys(
  items: readonly HeroInventoryItem[],
): Partial<Record<EquipmentSlot, string>> {
  const result: Partial<Record<EquipmentSlot, string>> = {};
  for (const item of items) {
    const slot = item.template?.slot;
    const assetKey = item.template?.assetKey;
    if (!slot || !assetKey || !item.isEquipped) continue;
    result[slot] = assetKey;
  }
  for (const item of items) {
    const slot = item.template?.slot;
    const assetKey = item.template?.assetKey;
    if (!slot || !assetKey || !item.isTransmog) continue;
    result[slot] = assetKey;
  }
  return result;
}

export interface SimulateCombatOptions {
  seed?: number | string;
  rng?: () => number;
  attackerStartHp?: number;
  defenderStartHp?: number;
}

export interface DuelRewardInput {
  attackerHonor: number;
  defenderHonor: number;
  defenderLevel: number;
  attackerWon: boolean;
  isRevenge?: boolean;
}

export interface DuelRewardResult {
  attackerHonorDelta: number;
  defenderHonorDelta: number;
  pilasReward: number;
}

const DODGE_ONOMATOPOEIAS = ['SWOOSH!', 'OPA!', 'SUMIU!'] as const;
const CRIT_ONOMATOPOEIAS = ['KABOOM!', 'SMASH!', 'CRACK!'] as const;
const LUCK_ONOMATOPOEIAS = ['ZAP!', 'SORTE!'] as const;
const NORMAL_ONOMATOPOEIAS = ['POW!', 'TAPA!', 'BAM!'] as const;

export function clamp(min: number, max: number, value: number): number {
  return Math.min(max, Math.max(min, value));
}

function hashSeed(seed: number | string): number {
  const str = String(seed);
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i += 1) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * PRNG determinístico (xmur3 + mulberry32) para reprodução exata de combates no servidor.
 */
export function createSeededRng(seed: number | string): () => number {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickOne<T>(items: readonly T[], rng: () => number): T {
  const idx = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[idx] as T;
}

/**
 * Dano base por turno:
 *   DanoBase = 10 + (Força * 2.2) + DanoArma
 */
export function calculateBaseDamage(forca: number, weaponDamage: number): number {
  return 10 + Math.max(0, forca) * 2.2 + Math.max(0, weaponDamage);
}

/**
 * Redução de dano (mitigação por Resistência com retorno decrescente):
 *   Mitigação = R_def / (R_def + 150 + 10 * L_atk)
 */
export function calculateDamageMitigation(
  defenderResistencia: number,
  attackerLevel: number,
): number {
  const rDef = Math.max(0, defenderResistencia);
  const lAtk = Math.max(1, attackerLevel);
  return rDef / (rDef + 150 + 10 * lAtk);
}

/**
 * Chance de crítico relativa (Malandragem atacante vs defensor):
 *   clamp(0.05, 0.45, 0.15 * (M_atk + 50) / (M_def + 50))
 */
export function calculateCritChance(
  attackerMalandragem: number,
  defenderMalandragem: number,
): number {
  const ratio =
    (Math.max(0, attackerMalandragem) + COMBAT_RELATIVE_SMOOTHING) /
    (Math.max(0, defenderMalandragem) + COMBAT_RELATIVE_SMOOTHING);
  return clamp(0.05, 0.45, 0.15 * ratio);
}

/**
 * Chance de esquiva relativa (Malandragem defensor vs atacante):
 *   clamp(0.03, 0.35, 0.12 * (M_def + 50) / (M_atk + 50))
 */
export function calculateDodgeChance(
  attackerMalandragem: number,
  defenderMalandragem: number,
): number {
  const ratio =
    (Math.max(0, defenderMalandragem) + COMBAT_RELATIVE_SMOOTHING) /
    (Math.max(0, attackerMalandragem) + COMBAT_RELATIVE_SMOOTHING);
  return clamp(0.03, 0.35, 0.12 * ratio);
}

/**
 * Chance de efeito especial / Golpe de Sorte relativa (Sorte atacante vs defensor):
 *   clamp(0.05, 0.40, 0.14 * (S_atk + 50) / (S_def + 50))
 */
export function calculateLuckChance(
  attackerSorte: number,
  defenderSorte: number,
): number {
  const ratio =
    (Math.max(0, attackerSorte) + COMBAT_RELATIVE_SMOOTHING) /
    (Math.max(0, defenderSorte) + COMBAT_RELATIVE_SMOOTHING);
  return clamp(0.05, 0.4, 0.14 * ratio);
}

/**
 * Bônus suave de drop PvE fora de combate baseado na Sorte do herói e nível da missão.
 */
export function calculatePveDropBonus(heroSorte: number, missionLevel: number): number {
  const s = Math.max(0, heroSorte);
  const lvl = Math.max(1, missionLevel);
  return 0.35 * (s / (s + 50 + lvl * 15));
}

function toSnapshot(input: CombatantInput): CombatantSnapshot {
  return {
    id: input.id,
    name: input.name,
    title: input.title,
    level: Math.max(1, Math.floor(input.level)),
    maxHp: calculateMaxHp(input.stats.resistencia, input.level),
    stats: { ...input.stats },
    weaponDamage: Math.max(0, input.weaponDamage),
    ...(input.visual ? { visual: input.visual } : {}),
    ...(input.pet ? { pet: input.pet } : {}),
  };
}

/**
 * Motor de combate determinístico por turnos (máx. 25 turnos).
 * Em cada `CombatTurnEvent`, `attackerId`/`attackerHpAfter` representam quem atacou no turno
 * e `defenderId`/`defenderHpAfter` representam quem recebeu o ataque no turno.
 */
export function simulateCombat(
  attacker: CombatantInput,
  defender: CombatantInput,
  options: SimulateCombatOptions = {},
): CombatLog {
  const rng =
    options.rng ?? createSeededRng(options.seed ?? `${attacker.id}:${defender.id}`);

  const attackerSnap = toSnapshot(attacker);
  const defenderSnap = toSnapshot(defender);

  let attackerHp =
    options.attackerStartHp !== undefined
      ? clamp(1, attackerSnap.maxHp, Math.round(options.attackerStartHp))
      : attackerSnap.maxHp;
  let defenderHp =
    options.defenderStartHp !== undefined
      ? clamp(1, defenderSnap.maxHp, Math.round(options.defenderStartHp))
      : defenderSnap.maxHp;

  const attackerEffects =
    attacker.specialEffects && attacker.specialEffects.length > 0
      ? attacker.specialEffects
      : ['bonus_damage_25pct'];
  const defenderEffects =
    defender.specialEffects && defender.specialEffects.length > 0
      ? defender.specialEffects
      : ['bonus_damage_25pct'];

  // Proteção deixada por acompanhantes: reduz só o próximo golpe recebido por cada lado
  const guard = { attacker: 0, defender: 0 };

  const turns: CombatTurnEvent[] = [];

  for (let turn = 1; turn <= COMBAT_MAX_TURNS; turn += 1) {
    const isAttackerTurn = turn % 2 === 1;
    const actor = isAttackerTurn ? attackerSnap : defenderSnap;
    const target = isAttackerTurn ? defenderSnap : attackerSnap;
    const actorEffects = isAttackerTurn ? attackerEffects : defenderEffects;

    let actorHp = isAttackerTurn ? attackerHp : defenderHp;
    let targetHp = isAttackerTurn ? defenderHp : attackerHp;

    const dodgeChance = calculateDodgeChance(
      actor.stats.malandragem,
      target.stats.malandragem,
    );
    const isDodge = rng() < dodgeChance;

    let damage = 0;
    let isCrit = false;
    let luckEffect: string | null = null;
    let petEvent: PetTurnEvent | null = null;
    let onomatopoeia: string;

    if (isDodge) {
      onomatopoeia = pickOne(DODGE_ONOMATOPOEIAS, rng);
    } else {
      const variance = 0.9 + rng() * 0.2;
      let rawDamage = calculateBaseDamage(actor.stats.forca, actor.weaponDamage) * variance;

      const critChance = calculateCritChance(
        actor.stats.malandragem,
        target.stats.malandragem,
      );
      isCrit = rng() < critChance;
      if (isCrit) {
        rawDamage *= COMBAT_CRIT_MULTIPLIER;
      }

      let mitigation = calculateDamageMitigation(target.stats.resistencia, actor.level);
      const luckChance = calculateLuckChance(actor.stats.sorte, target.stats.sorte);
      if (rng() < luckChance) {
        const chosenEffect = pickOne(actorEffects, rng);
        luckEffect = chosenEffect;

        switch (chosenEffect) {
          case 'armor_pierce':
            mitigation *= 0.6;
            break;
          case 'heal_8pct': {
            const healAmount = Math.max(1, Math.round(actor.maxHp * 0.08));
            actorHp = Math.min(actor.maxHp, actorHp + healAmount);
            break;
          }
          case 'shield_mitigation': {
            const healAmount = Math.max(1, Math.round(actor.maxHp * 0.05));
            actorHp = Math.min(actor.maxHp, actorHp + healAmount);
            rawDamage *= 1.1;
            break;
          }
          case 'crit_burn':
          case 'bonus_damage_25pct':
          default:
            rawDamage *= 1.25;
            break;
        }
      }

      // Sem acompanhante não há sorteio extra: combates antigos continuam reproduzíveis
      let extraHit = 0;
      if (actor.pet && rng() < luckChance) {
        const { name: petName, effectKey } = actor.pet;
        petEvent = { effectKey, petName };
        const side = isAttackerTurn ? 'attacker' : 'defender';
        switch (effectKey) {
          case 'mordida_tornozelo':
            rawDamage *= PET_EFFECTS.mordida_tornozelo.damageMultiplier;
            break;
          case 'cruzou_na_frente':
            if (isCrit) rawDamage *= PET_EFFECTS.cruzou_na_frente.critMultiplier;
            else guard[side] = Math.max(guard[side], PET_EFFECTS.cruzou_na_frente.guard);
            break;
          case 'olhar_pidao': {
            const healed = Math.min(
              actor.maxHp - actorHp,
              Math.round(actor.maxHp * PET_EFFECTS.olhar_pidao.healPercent),
            );
            actorHp += healed;
            petEvent.heal = healed;
            break;
          }
          case 'calma_absoluta':
            guard[side] = Math.max(guard[side], PET_EFFECTS.calma_absoluta.guard);
            break;
          case 'grito_no_ouvido':
            mitigation *= PET_EFFECTS.grito_no_ouvido.mitigationMultiplier;
            break;
          case 'rasante_na_laje':
            extraHit = rawDamage * PET_EFFECTS.rasante_na_laje.extraHitPercent;
            break;
        }
      }

      const targetSide = isAttackerTurn ? 'defender' : 'attacker';
      const taken = (1 - mitigation) * (1 - guard[targetSide]);
      guard[targetSide] = 0;
      damage = Math.max(1, Math.round(rawDamage * taken));
      if (petEvent && extraHit > 0) {
        petEvent.damage = Math.max(1, Math.round(extraHit * taken));
        damage += petEvent.damage;
      }
      targetHp = Math.max(0, targetHp - damage);

      if (isCrit) {
        onomatopoeia = pickOne(CRIT_ONOMATOPOEIAS, rng);
      } else if (luckEffect !== null) {
        onomatopoeia = pickOne(LUCK_ONOMATOPOEIAS, rng);
      } else {
        onomatopoeia = pickOne(NORMAL_ONOMATOPOEIAS, rng);
      }
    }

    if (isAttackerTurn) {
      attackerHp = actorHp;
      defenderHp = targetHp;
    } else {
      defenderHp = actorHp;
      attackerHp = targetHp;
    }

    turns.push({
      turn,
      attackerId: actor.id,
      defenderId: target.id,
      damage,
      isCrit,
      isDodge,
      luckEffect,
      ...(petEvent ? { petEvent } : {}),
      onomatopoeia,
      attackerHpAfter: actorHp,
      defenderHpAfter: targetHp,
    });

    if (targetHp <= 0) {
      break;
    }
  }

  let winnerId: string;
  if (defenderHp <= 0) {
    winnerId = attackerSnap.id;
  } else if (attackerHp <= 0) {
    winnerId = defenderSnap.id;
  } else {
    const attackerPct = attackerHp / attackerSnap.maxHp;
    const defenderPct = defenderHp / defenderSnap.maxHp;
    winnerId = attackerPct >= defenderPct ? attackerSnap.id : defenderSnap.id;
  }

  return {
    attacker: attackerSnap,
    defender: defenderSnap,
    turns,
    winnerId,
    totalTurns: turns.length,
  };
}

/**
 * Calcula variação de Honra (Elo simplificado, K = 24) e recompensa em Pilas.
 * Revanche vencida dentro de 24h concede +25% de Honra e Pilas extras.
 */
export function calculateDuelRewards(input: DuelRewardInput): DuelRewardResult {
  const expectedScore =
    1 / (1 + Math.pow(10, (input.defenderHonor - input.attackerHonor) / 400));

  if (input.attackerWon) {
    const rawWinDelta =
      ELO_K_FACTOR * (1 - expectedScore) +
      Math.max(0, (input.defenderHonor - input.attackerHonor) / 40);
    const baseHonor = clamp(4, 35, Math.round(rawWinDelta));
    const basePilas = Math.round(30 + Math.max(1, Math.floor(input.defenderLevel)) * 12);

    const multiplier = input.isRevenge ? REVENGE_BONUS_MULTIPLIER : 1;
    const attackerHonorDelta = Math.round(baseHonor * multiplier);
    const pilasReward = Math.round(basePilas * multiplier);

    return {
      attackerHonorDelta,
      defenderHonorDelta: -baseHonor,
      pilasReward,
    };
  }

  const lossHonor = clamp(4, 24, Math.round(ELO_K_FACTOR * expectedScore));
  return {
    attackerHonorDelta: -lossHonor,
    defenderHonorDelta: lossHonor,
    pilasReward: 0,
  };
}
