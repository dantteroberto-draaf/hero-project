import type { PetEffectKey, PetTemplate } from '../types/pet.js';

export const PET_UNLOCK_LEVEL = 60;
export const PET_NICKNAME_MAX = 20;
/** A cada nível acima do desbloqueio, o bônus do acompanhante cresce 2%. */
export const PET_STAT_GROWTH_PER_LEVEL = 0.02;

export const PET_EFFECTS = {
  mordida_tornozelo: { damageMultiplier: 1.2 },
  cruzou_na_frente: { critMultiplier: 1.35, guard: 0.25 },
  olhar_pidao: { healPercent: 0.07 },
  calma_absoluta: { guard: 0.4 },
  grito_no_ouvido: { mitigationMultiplier: 0.55 },
  rasante_na_laje: { extraHitPercent: 0.35 },
} as const satisfies Record<PetEffectKey, Record<string, number>>;

export const PET_EFFECT_LABELS_PT: Readonly<
  Record<PetEffectKey, { name: string; description: string; callout: string }>
> = {
  mordida_tornozelo: {
    name: 'Mordida no Tornozelo',
    description: 'Na Sorte, o golpe do turno causa +20% de dano.',
    callout: 'mordeu o tornozelo do adversário',
  },
  cruzou_na_frente: {
    name: 'Cruzou na Frente',
    description:
      'Na Sorte, amplia o crítico em 35%. Sem crítico, reduz em 25% o próximo dano recebido.',
    callout: 'cruzou na frente e espalhou azar',
  },
  olhar_pidao: {
    name: 'Olhar Pidão',
    description: 'Na Sorte, recupera 7% do HP máximo do herói.',
    callout: 'fez um olhar pidão que curou até a alma',
  },
  calma_absoluta: {
    name: 'Calma Absoluta',
    description: 'Na Sorte, reduz em 40% o próximo dano recebido.',
    callout: 'ficou tão calma que o próximo golpe vem mais fraco',
  },
  grito_no_ouvido: {
    name: 'Grito no Ouvido',
    description: 'Na Sorte, ignora 45% da mitigação de Resistência do oponente.',
    callout: 'gritou umas verdades no ouvido do adversário',
  },
  rasante_na_laje: {
    name: 'Rasante na Laje',
    description: 'Na Sorte, ataca junto e causa 35% do dano do herói em um golpe extra.',
    callout: 'deu um rasante e acertou um golpe extra',
  },
};

export const PET_CATALOG: readonly PetTemplate[] = [
  {
    id: 'pet_vira_lata_caramelo',
    name: 'Vira-Lata Caramelo',
    description: 'Patrimônio nacional. Não foi você que adotou, foi ele que deixou.',
    assetKey: 'pet_vira_lata_caramelo',
    baseStats: { forca: 6, resistencia: 5, malandragem: 16, sorte: 13 },
    effectKey: 'mordida_tornozelo',
    costPilas: 6000,
  },
  {
    id: 'pet_gato_preto',
    name: 'Gato Preto do Azar Alheio',
    description: 'Dá azar, sim. Só que nunca para o dono.',
    assetKey: 'pet_gato_preto',
    baseStats: { forca: 4, resistencia: 5, malandragem: 14, sorte: 18 },
    effectKey: 'cruzou_na_frente',
    costPilas: 9000,
  },
  {
    id: 'pet_cachorro_mofadinho',
    name: 'Cachorro Mofadinho',
    description: 'Tomou banho uma vez, em 2019. O remelinho é parte do charme.',
    assetKey: 'pet_cachorro_mofadinho',
    baseStats: { forca: 5, resistencia: 17, malandragem: 5, sorte: 14 },
    effectKey: 'olhar_pidao',
    costPilas: 9000,
  },
  {
    id: 'pet_capivara_zen',
    name: 'Capivara Zen',
    description: 'Já foi ameaçada por onça, prefeito e drone. Continuou mastigando.',
    assetKey: 'pet_capivara_zen',
    baseStats: { forca: 13, resistencia: 19, malandragem: 4, sorte: 6 },
    effectKey: 'calma_absoluta',
    costPilas: 14000,
  },
  {
    id: 'pet_papagaio_sincerao',
    name: 'Papagaio Sincerão',
    description: 'Fala a verdade, somente a verdade e o que ouviu da vizinha.',
    assetKey: 'pet_papagaio_sincerao',
    baseStats: { forca: 16, resistencia: 5, malandragem: 15, sorte: 6 },
    effectKey: 'grito_no_ouvido',
    costPilas: 14000,
  },
  {
    id: 'pet_pombo_bombado',
    name: 'Pombo de Praça Bombado',
    description: 'Treina peito todo dia e cobra pedágio de quem tem pipoca.',
    assetKey: 'pet_pombo_bombado',
    baseStats: { forca: 19, resistencia: 14, malandragem: 5, sorte: 6 },
    effectKey: 'rasante_na_laje',
    costPilas: 20000,
  },
] as const;

export function getPetTemplate(templateId: string): PetTemplate | undefined {
  return PET_CATALOG.find((pet) => pet.id === templateId);
}
