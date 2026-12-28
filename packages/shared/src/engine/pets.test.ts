import { describe, expect, it } from 'vitest';
import { PET_CATALOG, PET_EFFECTS, PET_UNLOCK_LEVEL } from '../constants/pets.js';
import type { HeroPet, PetEffectKey } from '../types/pet.js';
import { simulateCombat, type CombatantInput } from './combat.js';
import { calculatePetBonusStats, resolveEquippedPet } from './pets.js';

const pet = (templateId: string, isEquipped = true): HeroPet => ({
  id: templateId,
  heroId: 'h',
  templateId,
  nickname: null,
  isEquipped,
  adoptedAt: '2026-01-01T00:00:00Z',
});

const fighter = (id: string, effectKey?: PetEffectKey): CombatantInput => ({
  id,
  name: id,
  title: '',
  level: 60,
  stats: { forca: 60, resistencia: 90, malandragem: 60, sorte: 60 },
  weaponDamage: 20,
  specialEffects: ['armor_pierce'],
  ...(effectKey ? { pet: { name: 'Bicho', effectKey } } : {}),
});

/** Sorteio previsível: valores na ordem em que o motor consome, repetindo o último. */
const script = (...values: number[]) => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)]!;
};

// esquiva não, variância neutra, crítico não, Sorte do item não, Sorte do acompanhante sim
const PET_PROC = [0.99, 0.5, 0.99, 0.99, 0.0, 0.0];
const NO_PROC = [0.99, 0.5, 0.99, 0.99, 0.99, 0.0];
const firstTurn = (effect: PetEffectKey, rolls: number[], hp?: number) =>
  simulateCombat(fighter('a', effect), fighter('b'), {
    rng: script(...rolls, 0.99),
    ...(hp ? { attackerStartHp: hp } : {}),
  });

describe('acompanhantes', () => {
  it('só valem a partir do nível de desbloqueio e quando equipados', () => {
    const owned = [pet('pet_gato_preto', false), pet('pet_capivara_zen')];
    expect(resolveEquippedPet(owned, PET_UNLOCK_LEVEL - 1)).toBeNull();
    expect(resolveEquippedPet([pet('pet_gato_preto', false)], 60)).toBeNull();
    expect(resolveEquippedPet(owned, 60)?.template.id).toBe('pet_capivara_zen');
  });

  it('dão bônus nos quatro atributos, que cresce com o nível', () => {
    for (const template of PET_CATALOG) {
      const at60 = calculatePetBonusStats(template, 60);
      const at110 = calculatePetBonusStats(template, 110);
      for (const key of ['forca', 'resistencia', 'malandragem', 'sorte'] as const) {
        expect(at60[key]).toBe(template.baseStats[key]);
        expect(at60[key]).toBeGreaterThan(0);
        expect(at110[key]).toBe(template.baseStats[key] * 2);
      }
    }
    expect(new Set(PET_CATALOG.map((p) => p.effectKey)).size).toBe(PET_CATALOG.length);
  });

  it('caramelo morde e pombo dá golpe extra', () => {
    const normal = firstTurn('mordida_tornozelo', NO_PROC).turns[0]!;
    const bite = firstTurn('mordida_tornozelo', PET_PROC).turns[0]!;
    expect(normal.petEvent).toBeUndefined();
    expect(bite.petEvent).toMatchObject({ effectKey: 'mordida_tornozelo', petName: 'Bicho' });
    expect(bite.damage / normal.damage).toBeCloseTo(1.2, 1);

    const dive = firstTurn('rasante_na_laje', PET_PROC).turns[0]!;
    expect(dive.petEvent?.damage).toBeGreaterThan(0);
    expect(dive.damage).toBe(normal.damage + dive.petEvent!.damage!);
  });

  it('papagaio fura a Resistência e gato amplia o crítico', () => {
    const normal = firstTurn('grito_no_ouvido', NO_PROC).turns[0]!;
    expect(firstTurn('grito_no_ouvido', PET_PROC).turns[0]!.damage).toBeGreaterThan(normal.damage);

    const crit = [0.99, 0.5, 0.0, 0.99, 0.99, 0.0];
    const catCrit = [0.99, 0.5, 0.0, 0.99, 0.0, 0.0];
    const ratio =
      firstTurn('cruzou_na_frente', catCrit).turns[0]!.damage /
      firstTurn('cruzou_na_frente', crit).turns[0]!.damage;
    expect(ratio).toBeCloseTo(PET_EFFECTS.cruzou_na_frente.critMultiplier, 1);
  });

  it('mofadinho cura sem passar do máximo', () => {
    const hurt = firstTurn('olhar_pidao', PET_PROC, 500).turns[0]!;
    expect(hurt.petEvent?.heal).toBeGreaterThan(0);
    expect(hurt.attackerHpAfter).toBe(500 + hurt.petEvent!.heal!);
    const full = firstTurn('olhar_pidao', PET_PROC);
    expect(full.turns[0]!.petEvent?.heal).toBe(0);
    expect(full.turns[0]!.attackerHpAfter).toBe(full.attacker.maxHp);
  });

  it('capivara e gato protegem só contra o próximo golpe', () => {
    // Turno 2 e 4: rival bate sem sorteios especiais
    const hit = [0.99, 0.5, 0.99, 0.99, 0.0];
    const guarded = firstTurn('calma_absoluta', [...PET_PROC, ...hit, ...NO_PROC, ...hit]);
    const plain = firstTurn('calma_absoluta', [...NO_PROC, ...hit, ...NO_PROC, ...hit]);
    expect(guarded.turns[1]!.damage / plain.turns[1]!.damage).toBeCloseTo(0.6, 1);
    expect(guarded.turns[3]!.damage).toBe(plain.turns[3]!.damage);
  });

  it('não muda combates sem acompanhante e segue determinístico com ele', () => {
    const plain = simulateCombat(fighter('a'), fighter('b'), { seed: 's' });
    expect(plain.turns.every((t) => t.petEvent === undefined)).toBe(true);
    const once = simulateCombat(fighter('a', 'rasante_na_laje'), fighter('b', 'olhar_pidao'), { seed: 's' });
    const twice = simulateCombat(fighter('a', 'rasante_na_laje'), fighter('b', 'olhar_pidao'), { seed: 's' });
    expect(twice).toEqual(once);
  });
});
