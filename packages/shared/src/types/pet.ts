import type { HeroStats } from './hero.js';

export type PetEffectKey =
  | 'mordida_tornozelo'
  | 'cruzou_na_frente'
  | 'olhar_pidao'
  | 'calma_absoluta'
  | 'grito_no_ouvido'
  | 'rasante_na_laje';

export interface PetTemplate {
  id: string;
  name: string;
  description: string;
  assetKey: string;
  /** Bônus no nível de desbloqueio; cresce com o nível do herói. */
  baseStats: HeroStats;
  effectKey: PetEffectKey;
  costPilas: number;
}

export interface HeroPet {
  id: string;
  heroId: string;
  templateId: string;
  nickname: string | null;
  isEquipped: boolean;
  adoptedAt: string;
}

/** Acompanhante levado para a luta. */
export interface CombatPet {
  name: string;
  effectKey: PetEffectKey;
}

export interface PetTurnEvent {
  effectKey: PetEffectKey;
  petName: string;
  /** Dano causado pelo próprio acompanhante (já somado ao dano do turno). */
  damage?: number;
  heal?: number;
}
