import {
  calculateEffectiveStats,
  extractVisualAssetKeys,
  resolveEquippedPet,
  type CombatantInput,
  type EffectiveStatsResult,
  type EquippedPetProfile,
  type Hero,
  type HeroInventoryItem,
} from '@hero/shared';
import type { GameRepository } from '../../db/repository.js';

export interface HeroCombatProfile {
  inventory: HeroInventoryItem[];
  effective: EffectiveStatsResult;
  pet: EquippedPetProfile | null;
  /** Ficha pronta para `simulateCombat`, com itens, visual e acompanhante. */
  combatant: CombatantInput;
}

/**
 * Ficha completa do herói: atributos base + time + itens + acompanhante + energético.
 * Todo lugar que mostra ou usa atributos efetivos passa por aqui, para os números baterem.
 */
export async function loadHeroCombatProfile(
  repo: GameRepository,
  hero: Hero,
  bonuses: { skillsBoosterPercent: number; teamSkillsBonusPercent: number },
): Promise<HeroCombatProfile> {
  const [inventory, pets] = await Promise.all([
    repo.listHeroInventory(hero.id),
    repo.listHeroPets(hero.id),
  ]);
  const pet = resolveEquippedPet(pets, hero.level);
  const effective = calculateEffectiveStats({
    baseStats: hero.stats,
    equippedItems: inventory,
    petBonusStats: pet?.bonusStats ?? null,
    ...bonuses,
  });

  return {
    inventory,
    effective,
    pet,
    combatant: {
      id: hero.id,
      name: hero.name,
      title: hero.title,
      level: hero.level,
      stats: effective.stats,
      weaponDamage: effective.weaponDamage,
      specialEffects: effective.specialEffects,
      visual: {
        poseId: hero.activePoseId,
        avatarConfig: hero.avatarConfig,
        equippedAssetKeys: extractVisualAssetKeys(inventory),
        ...(pet ? { petAssetKey: pet.template.assetKey } : {}),
      },
      ...(pet ? { pet: pet.combatPet } : {}),
    },
  };
}
