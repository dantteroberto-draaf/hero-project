import { describe, expect, it } from 'vitest';
import { createHarness } from '../test-harness.js';

type Entry = { id: string; progress: number; claimedTier: number; canClaim: boolean };

async function setup() {
  const h = await createHarness();
  const heroId = await h.createHero('ana');
  const list = async () => (await h.call('ana', 'GET', '/achievements')).body;
  const entry = async (id: string): Promise<Entry> =>
    (await list()).achievements.find((a: Entry) => a.id === id);
  const claim = (id: string) => h.call('ana', 'POST', `/achievements/${id}/claim`);
  return { ...h, heroId, list, entry, claim };
}

describe('Conquistas heroicas', () => {
  it('conta missões, treinos, duelos, compras e vendas nas ações reais', async () => {
    const h = await setup();
    await h.repo.updateHero(h.heroId, { pilas: 100000, churros: 100 });
    const rivalId = await h.createHero('rival');

    await h.call('ana', 'POST', '/missions/start', { templateId: 'suburbio_saci_apagao' });
    h.advanceSeconds(60);
    const mission = await h.call('ana', 'POST', '/missions/claim');
    expect(mission.status).toBe(200);

    await h.call('ana', 'POST', '/training/start', { statTarget: 'forca' });
    h.advanceSeconds(3600);
    expect((await h.call('ana', 'POST', '/training/claim')).status).toBe(200);

    const duel = await h.call('ana', 'POST', '/duels/attack', { defenderId: rivalId });
    expect(duel.status).toBe(201);

    const offers = (await h.call('ana', 'GET', '/shop')).body.offers;
    const offer = offers.find((o: { pricePilas: number }) => o.pricePilas > 0);
    const bought = await h.call('ana', 'POST', '/shop/buy', { offerId: offer.id });
    await h.call('ana', 'POST', '/shop/sell', { inventoryItemId: bought.body.purchasedItem.id });

    expect((await h.entry('faz_tudo_do_bairro')).progress).toBe(1);
    expect((await h.entry('exterminador_de_lendas')).progress).toBe(mission.body.won ? 1 : 0);
    expect((await h.entry('rato_de_academia')).progress).toBe(1);
    expect((await h.entry('dono_da_rua')).progress).toBe(1);
    expect((await h.entry('colecionador_de_vitorias')).progress).toBe(duel.body.won ? 1 : 0);
    expect((await h.entry('freguesia_vip')).progress).toBe(1);
    expect((await h.entry('desapega')).progress).toBe(1);
    expect((await h.entry('mao_aberta')).progress).toBe(offer.pricePilas);
    await h.app.close();
  });

  it('entrega o prêmio de cada tier uma vez só e em ordem', async () => {
    const h = await setup();
    expect((await h.claim('subindo_na_vida')).body.error).toBe('ACHIEVEMENT_NOT_REACHED');
    expect((await h.claim('nao_existe')).status).toBe(404);

    // Veterano: três tiers de nível liberados de uma vez (retroativo)
    const before = await h.repo.updateHero(h.heroId, { level: 30 });
    const hud = await h.call('ana', 'GET', '/me/hero');
    expect(hud.body.achievementsSummary.claimableCount).toBe((await h.list()).claimableCount);

    const first = await h.claim('subindo_na_vida');
    expect(first.body).toMatchObject({ tier: 1, reward: { pilas: 200 } });
    expect(first.body.hero.pilas).toBe(before.pilas + 200);
    await h.claim('subindo_na_vida');
    const third = await h.claim('subindo_na_vida');
    expect(third.body.tier).toBe(3);
    expect(third.body.hero.stats.resistencia).toBe(before.stats.resistencia + 2);
    expect(third.body.hero.churros).toBe(before.churros + 6);
    expect((await h.claim('subindo_na_vida')).status).toBe(400);
    await h.app.close();
  });

  it('não paga em dobro com cliques simultâneos', async () => {
    const h = await setup();
    const before = await h.repo.updateHero(h.heroId, { level: 5 });
    const results = await Promise.all([1, 2, 3].map(() => h.claim('subindo_na_vida')));
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect((await h.repo.findHeroById(h.heroId))?.pilas).toBe(before.pilas + 200);
    await h.app.close();
  });

  it('guarda título exclusivo até a conquista ser resgatada', async () => {
    const h = await setup();
    const title = 'Síndico do Universo';
    const wear = () => h.call('ana', 'PATCH', '/me/hero/appearance', { title });
    const early = await wear();
    expect(early.status).toBe(403);
    expect(early.body.error).toBe('TITLE_LOCKED');

    await h.repo.updateHero(h.heroId, { level: 60 });
    for (let i = 0; i < 4; i += 1) expect((await h.claim('subindo_na_vida')).status).toBe(200);
    expect((await h.list()).unlockedTitles).toEqual([title]);
    expect((await wear()).body.hero.title).toBe(title);
    expect((await h.claim('subindo_na_vida')).body.error).toBe('ACHIEVEMENT_COMPLETED');
    await h.app.close();
  });
});
