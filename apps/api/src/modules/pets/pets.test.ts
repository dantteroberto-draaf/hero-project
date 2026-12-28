import { PET_CATALOG, PET_UNLOCK_LEVEL } from '@hero/shared';
import { describe, expect, it } from 'vitest';
import { createHarness } from '../test-harness.js';

const CARAMELO = 'pet_vira_lata_caramelo';
const CAPIVARA = 'pet_capivara_zen';

async function setup(level: number) {
  const h = await createHarness();
  const heroId = await h.createHero('ana');
  await h.repo.updateHero(heroId, { level, pilas: 100000 });
  const pets = async () => (await h.call('ana', 'GET', '/pets')).body;
  return { ...h, heroId, pets };
}

describe('Acompanhantes', () => {
  it(`fica bloqueado abaixo do nível ${PET_UNLOCK_LEVEL}, mas mostra a vitrine`, async () => {
    const h = await setup(PET_UNLOCK_LEVEL - 1);
    const listing = await h.pets();
    expect(listing).toMatchObject({ unlocked: false, unlockLevel: 60 });
    expect(listing.pets).toHaveLength(PET_CATALOG.length);

    const adopt = await h.call('ana', 'POST', `/pets/${CARAMELO}/adopt`);
    expect(adopt.status).toBe(403);
    expect(adopt.body.error).toBe('PETS_LOCKED');
    expect(await h.repo.listHeroPets(h.heroId)).toHaveLength(0);
    await h.app.close();
  });

  it('adota pagando em Pilas, equipa um por vez, dá apelido e guarda', async () => {
    const h = await setup(PET_UNLOCK_LEVEL);
    const cost = PET_CATALOG.find((p) => p.id === CARAMELO)!.costPilas;
    const first = await h.call('ana', 'POST', `/pets/${CARAMELO}/adopt`);
    expect(first.status).toBe(201);
    expect(first.body.pilas).toBe(100000 - cost);
    expect((await h.call('ana', 'POST', `/pets/${CARAMELO}/adopt`)).status).toBe(409);
    expect((await h.call('ana', 'POST', '/pets/pet_dragao/adopt')).status).toBe(404);

    await h.call('ana', 'POST', `/pets/${CAPIVARA}/adopt`);
    const owned = await h.repo.listHeroPets(h.heroId);
    expect(owned.filter((p) => p.isEquipped).map((p) => p.templateId)).toEqual([CARAMELO]);

    const capivara = owned.find((p) => p.templateId === CAPIVARA)!;
    await h.call('ana', 'POST', `/pets/${capivara.id}/equip`);
    await h.call('ana', 'PATCH', `/pets/${capivara.id}`, { nickname: 'Dona Calma' });
    const hero = await h.call('ana', 'GET', '/me/hero');
    expect(hero.body.equippedPet).toEqual({ assetKey: CAPIVARA, name: 'Dona Calma' });
    expect(
      (await h.call('ana', 'PATCH', `/pets/${capivara.id}`, { nickname: 'x'.repeat(21) })).status,
    ).toBe(400);

    await h.call('ana', 'POST', '/pets/unequip');
    expect((await h.call('ana', 'GET', '/me/hero')).body.equippedPet).toBeNull();
    await h.app.close();
  });

  it('não deixa mexer no acompanhante dos outros nem adotar sem Pilas', async () => {
    const h = await setup(PET_UNLOCK_LEVEL);
    await h.call('ana', 'POST', `/pets/${CARAMELO}/adopt`);
    const [pet] = await h.repo.listHeroPets(h.heroId);
    const thiefId = await h.createHero('ladrao');
    await h.repo.updateHero(thiefId, { level: 60, pilas: 10 });
    expect((await h.call('ladrao', 'POST', `/pets/${pet!.id}/equip`)).status).toBe(404);
    expect((await h.call('ladrao', 'POST', `/pets/${CARAMELO}/adopt`)).body.error).toBe(
      'INSUFFICIENT_PILAS',
    );
    await h.app.close();
  });

  it('soma os bônus na ficha e entra no duelo com efeito, visual e conquista', async () => {
    const h = await setup(PET_UNLOCK_LEVEL);
    const before = (await h.call('ana', 'GET', '/me/hero')).body.effectiveStats.stats;
    await h.call('ana', 'POST', `/pets/${CARAMELO}/adopt`);
    const after = (await h.call('ana', 'GET', '/me/hero')).body.effectiveStats.stats;
    expect(after.malandragem - before.malandragem).toBe(16);
    expect(after.sorte - before.sorte).toBe(13);

    const rivalId = await h.createHero('rival');
    const duel = await h.call('ana', 'POST', '/duels/attack', { defenderId: rivalId });
    const { attacker, defender } = duel.body.combatLog;
    expect(attacker.visual.petAssetKey).toBe(CARAMELO);
    expect(attacker.pet).toEqual({ name: 'Vira-Lata Caramelo', effectKey: 'mordida_tornozelo' });
    expect(defender.pet).toBeUndefined();

    const { achievements } = (await h.call('ana', 'GET', '/achievements')).body;
    const progress = (id: string) =>
      achievements.find((a: { id: string }) => a.id === id).progress;
    expect(progress('coracao_de_mae')).toBe(1);
    expect(progress('dupla_dinamitada')).toBe(1);
    await h.app.close();
  });
});
