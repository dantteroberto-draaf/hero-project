import { STAT_KEYS } from '../constants/game.js';
import { PET_STAT_GROWTH_PER_LEVEL, PET_UNLOCK_LEVEL, getPetTemplate } from '../constants/pets.js';
import type { HeroStats } from '../types/hero.js';
import type { CombatPet, HeroPet, PetTemplate } from '../types/pet.js';

export function calculatePetBonusStats(template: PetTemplate, heroLevel: number): HeroStats {
  const growth = 1 + Math.max(0, heroLevel - PET_UNLOCK_LEVEL) * PET_STAT_GROWTH_PER_LEVEL;
  const stats: HeroStats = { forca: 0, resistencia: 0, malandragem: 0, sorte: 0 };
  for (const key of STAT_KEYS) stats[key] = Math.round(template.baseStats[key] * growth);
  return stats;
}

export interface EquippedPetProfile {
  template: PetTemplate;
  bonusStats: HeroStats;
  combatPet: CombatPet;
}

/** Tudo que o acompanhante equipado acrescenta ao herói; `null` se não há ou o nível não permite. */
export function resolveEquippedPet(
  pets: readonly HeroPet[],
  heroLevel: number,
): EquippedPetProfile | null {
  if (heroLevel < PET_UNLOCK_LEVEL) return null;
  const pet = pets.find((p) => p.isEquipped);
  const template = pet && getPetTemplate(pet.templateId);
  if (!pet || !template) return null;
  return {
    template,
    bonusStats: calculatePetBonusStats(template, heroLevel),
    combatPet: { name: pet.nickname || template.name, effectKey: template.effectKey },
  };
}
