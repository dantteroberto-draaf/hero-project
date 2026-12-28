import { describe, expect, it } from 'vitest';
import { buildApp } from '../app.js';
import { createMemoryRepository } from '../db/memory-repository.js';

function createTestHarness() {
  let currentTime = new Date('2026-12-19T15:00:00Z'); // 12:00 BRT
  const repo = createMemoryRepository();

  const appPromise = buildApp({
    repository: repo,
    verifyToken: async (token) => {
      if (token === 'token-alice') return { id: 'user-alice', email: 'alice@test.local' };
      if (token === 'token-bob') return { id: 'user-bob', email: 'bob@test.local' };
      return null;
    },
    now: () => currentTime,
    random: () => 0.01, // garante drop de item em missões vencidas nos testes
  });

  const advanceSeconds = (seconds: number) => {
    currentTime = new Date(currentTime.getTime() + seconds * 1000);
  };

  const setTime = (iso: string) => {
    currentTime = new Date(iso);
  };

  return { appPromise, repo, advanceSeconds, setTime, getTime: () => currentTime };
}

describe('MVP authoritative API (all 17 routes)', () => {
  it('guards authenticated routes and handles hero lifecycle + pose selection', async () => {
    const { appPromise } = createTestHarness();
    const app = await appPromise;

    try {
      // Sem token → 401
      const unauth = await app.inject({ method: 'GET', url: '/me/hero' });
      expect(unauth.statusCode).toBe(401);

      // Antes de criar herói → 404
      const missing = await app.inject({
        method: 'GET',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(missing.statusCode).toBe(404);

      // Criar Alice (heroína, começa de pijama e descalça — 0 itens equipados) → 201
      const createAlice = await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
        payload: {
          name: 'Capitã Boleto',
          title: 'Terror do Carnê',
          avatarConfig: {
            gender: 'feminino',
            skinTone: '#f1c27d',
            hairStyle: 'longo_ondulado',
            hairColor: '#1f2937',
            faceStyle: 'confiante',
            suitPrimaryColor: '#f8fafc',
            suitSecondaryColor: '#38bdf8',
          },
        },
      });
      expect(createAlice.statusCode).toBe(201);
      const aliceBody = createAlice.json();
      expect(aliceBody.hero.name).toBe('Capitã Boleto');
      expect(aliceBody.hero.avatarConfig.gender).toBe('feminino');
      expect(aliceBody.unlockedPoseIds).toEqual([
        'maos_na_cintura',
        'bracos_cruzados',
        'postura_lateral',
      ]);
      expect(aliceBody.equippedItems).toHaveLength(0);
      expect(aliceBody.effectiveStats.weaponDamage).toBe(0);

      // Nome duplicado (case-insensitive) → 409
      const dupName = await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-bob' },
        payload: { name: 'capitã boleto' },
      });
      expect(dupName.statusCode).toBe(409);

      // Trocar para pose desbloqueada → 200
      const switchPose = await app.inject({
        method: 'POST',
        url: '/hero/pose',
        headers: { authorization: 'Bearer token-alice' },
        payload: { poseId: 'bracos_cruzados' },
      });
      expect(switchPose.statusCode).toBe(200);
      expect(switchPose.json().activePoseId).toBe('bracos_cruzados');

      // Trocar para pose bloqueada → 403
      const lockedPose = await app.inject({
        method: 'POST',
        url: '/hero/pose',
        headers: { authorization: 'Bearer token-alice' },
        payload: { poseId: 'pouso_heroi' },
      });
      expect(lockedPose.statusCode).toBe(403);
    } finally {
      await app.close();
    }
  });

  it('runs timed and combat missions with timer enforcement and drop roll', async () => {
    const { appPromise, advanceSeconds } = createTestHarness();
    const app = await appPromise;

    try {
      await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
        payload: { name: 'Super Fila' },
      });

      const listRes = await app.inject({
        method: 'GET',
        url: '/missions',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(listRes.statusCode).toBe(200);
      expect(listRes.json().regions).toHaveLength(6);
      expect(
        listRes.json().missions.filter((m: { regionId: string }) => m.regionId === 'suburbio_tranquilo'),
      ).toHaveLength(7);

      // Região nível 10 bloqueada no nível 1 → REGION_LOCKED
      const lockedRegion = await app.inject({
        method: 'POST',
        url: '/missions/start',
        headers: { authorization: 'Bearer token-alice' },
        payload: { templateId: 'centro_fila_banco' },
      });
      expect(lockedRegion.statusCode).toBe(400);
      expect(lockedRegion.json().error).toBe('REGION_LOCKED');

      // Inicia missão de tempo (120s, 10 energia)
      const startTimed = await app.inject({
        method: 'POST',
        url: '/missions/start',
        headers: { authorization: 'Bearer token-alice' },
        payload: { templateId: 'suburbio_fila_loterica' },
      });
      expect(startTimed.statusCode).toBe(201);
      expect(startTimed.json().hero.energy).toBe(90);

      // Claim antecipado → 400
      const earlyClaim = await app.inject({
        method: 'POST',
        url: '/missions/claim',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(earlyClaim.statusCode).toBe(400);
      expect(earlyClaim.json().error).toBe('MISSION_NOT_FINISHED');

      // Avança 120s e faz claim
      advanceSeconds(120);
      const claimTimed = await app.inject({
        method: 'POST',
        url: '/missions/claim',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(claimTimed.statusCode).toBe(200);
      expect(claimTimed.json().won).toBe(true);
      expect(claimTimed.json().xpGained).toBe(45);
      expect(claimTimed.json().pilasGained).toBe(55);
      expect(claimTimed.json().droppedItem).not.toBeNull();

      // Missão de combate (Saci do Apagão)
      const startCombat = await app.inject({
        method: 'POST',
        url: '/missions/start',
        headers: { authorization: 'Bearer token-alice' },
        payload: { templateId: 'suburbio_saci_apagao' },
      });
      expect(startCombat.statusCode).toBe(201);
      advanceSeconds(60);

      const claimCombat = await app.inject({
        method: 'POST',
        url: '/missions/claim',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(claimCombat.statusCode).toBe(200);
      expect(claimCombat.json().combatLog).not.toBeNull();
      expect(claimCombat.json().combatLog.turns.length).toBeGreaterThan(0);
    } finally {
      await app.close();
    }
  });

  it('enforces daily refill limits, BRT reset, and training timers', async () => {
    const { appPromise, repo, advanceSeconds, setTime } = createTestHarness();
    const app = await appPromise;

    try {
      await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
        payload: { name: 'Treinadora Raiz' },
      });

      // 1ª recarga de energia: custo 50 (L1, r=0)
      const r1 = await app.inject({
        method: 'POST',
        url: '/resources/refill',
        headers: { authorization: 'Bearer token-alice' },
        payload: { resource: 'energy' },
      });
      expect(r1.statusCode).toBe(200);
      expect(r1.json().costPaid).toBe(50);
      expect(r1.json().dailyRefillsUsed).toBe(1);

      // 2ª recarga de energia: custo 75 (L1, r=1)
      const r2 = await app.inject({
        method: 'POST',
        url: '/resources/refill',
        headers: { authorization: 'Bearer token-alice' },
        payload: { resource: 'energy' },
      });
      expect(r2.statusCode).toBe(200);
      expect(r2.json().costPaid).toBe(75);
      expect(r2.json().dailyRefillsUsed).toBe(2);

      // 3ª recarga no mesmo dia BRT → 400
      const r3 = await app.inject({
        method: 'POST',
        url: '/resources/refill',
        headers: { authorization: 'Bearer token-alice' },
        payload: { resource: 'energy' },
      });
      expect(r3.statusCode).toBe(400);
      expect(r3.json().error).toBe('DAILY_REFILL_LIMIT_REACHED');

      // Virada para o próximo dia BRT (00:10 BRT = 03:10 UTC)
      setTime('2026-12-20T03:10:00Z');
      const rNextDay = await app.inject({
        method: 'POST',
        url: '/resources/refill',
        headers: { authorization: 'Bearer token-alice' },
        payload: { resource: 'energy' },
      });
      expect(rNextDay.statusCode).toBe(200);
      expect(rNextDay.json().costPaid).toBe(50);
      expect(rNextDay.json().dailyRefillsUsed).toBe(1);

      // Mesmo com apenas 25 Pilas, Alice consegue treinar pois treino usa Energia de Treino (0 Pilas!)
      const startTrainingAlice = await app.inject({
        method: 'POST',
        url: '/training/start',
        headers: { authorization: 'Bearer token-alice' },
        payload: { statTarget: 'forca' },
      });
      expect(startTrainingAlice.statusCode).toBe(201);
      expect(startTrainingAlice.json().hero.pilas).toBe(25);
      expect(startTrainingAlice.json().hero.trainingEnergy).toBe(9);
      expect(startTrainingAlice.json().activeTraining.statTarget).toBe('forca');

      const earlyClaim = await app.inject({
        method: 'POST',
        url: '/training/claim',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(earlyClaim.statusCode).toBe(400);
      expect(earlyClaim.json().error).toBe('TRAINING_NOT_FINISHED');

      advanceSeconds(60);
      const claimTraining = await app.inject({
        method: 'POST',
        url: '/training/claim',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(claimTraining.statusCode).toBe(200);
      expect(claimTraining.json().newStatValue).toBe(11);
      expect(claimTraining.json().hero.pilas).toBe(25);

      // Zera energia de treino para validar bloqueio e reset no dia seguinte BRT
      await repo.updateHero(startTrainingAlice.json().hero.id, { trainingEnergy: 0 });
      const noTrainingEnergy = await app.inject({
        method: 'POST',
        url: '/training/start',
        headers: { authorization: 'Bearer token-alice' },
        payload: { statTarget: 'sorte' },
      });
      expect(noTrainingEnergy.statusCode).toBe(400);
      expect(noTrainingEnergy.json().error).toBe('INSUFFICIENT_TRAINING_ENERGY');

      // Próximo dia BRT restaura 10 de Energia de Treino
      setTime('2026-12-21T03:10:00Z');
      const heroNextDay = await app.inject({
        method: 'GET',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(heroNextDay.statusCode).toBe(200);
      expect(heroNextDay.json().hero.trainingEnergy).toBe(10);
    } finally {
      await app.close();
    }
  });

  it('serves Lojinha da Dona Márcia with 1 free daily refresh, Churros refresh, and buying', async () => {
    const { appPromise, repo, setTime } = createTestHarness();
    const app = await appPromise;

    try {
      const createRes = await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
        payload: { name: 'Cliente VIP' },
      });
      const aliceId = createRes.json().hero.id as string;
      await repo.updateHero(aliceId, { pilas: 2000, churros: 10 });

      const shop1 = await app.inject({
        method: 'GET',
        url: '/shop',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(shop1.statusCode).toBe(200);
      expect(shop1.json().offers).toHaveLength(9);
      expect(shop1.json().freeRefreshAvailable).toBe(true);

      // 1º refresh é grátis no dia
      const refreshFree = await app.inject({
        method: 'POST',
        url: '/shop/refresh',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(refreshFree.statusCode).toBe(200);
      expect(refreshFree.json().usedFreeRefresh).toBe(true);
      expect(refreshFree.json().churrosPaid).toBe(0);
      expect(refreshFree.json().freeRefreshAvailable).toBe(false);
      expect(refreshFree.json().hero.churros).toBe(10);

      // 2º refresh no mesmo dia custa 2 Churros
      const refreshPaid = await app.inject({
        method: 'POST',
        url: '/shop/refresh',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(refreshPaid.statusCode).toBe(200);
      expect(refreshPaid.json().usedFreeRefresh).toBe(false);
      expect(refreshPaid.json().churrosPaid).toBe(2);
      expect(refreshPaid.json().hero.churros).toBe(8);

      // Compra a primeira oferta
      const offer = refreshPaid.json().offers[0];
      const buyRes = await app.inject({
        method: 'POST',
        url: '/shop/buy',
        headers: { authorization: 'Bearer token-alice' },
        payload: { offerId: offer.id },
      });
      expect(buyRes.statusCode).toBe(200);
      const boughtItem = buyRes.json().purchasedItem;
      expect(boughtItem.templateId).toBe(offer.templateId);

      // sellPricePilas sempre entre 60% e 80% do valor de compra
      const purchaseBasis = offer.pricePilas > 0 ? offer.pricePilas : offer.priceChurros * 80;
      expect(boughtItem.sellPricePilas).toBeGreaterThanOrEqual(Math.floor(purchaseBasis * 0.6));
      expect(boughtItem.sellPricePilas).toBeLessThanOrEqual(Math.ceil(purchaseBasis * 0.8));
      expect(boughtItem.sellPricePilas).toBeLessThan(purchaseBasis);

      // Comprar de novo a mesma oferta → 400
      const buyAgain = await app.inject({
        method: 'POST',
        url: '/shop/buy',
        headers: { authorization: 'Bearer token-alice' },
        payload: { offerId: offer.id },
      });
      expect(buyAgain.statusCode).toBe(400);
      expect(buyAgain.json().error).toBe('OFFER_ALREADY_PURCHASED');

      // Equipar o item comprado e tentar vender equipado → 400 CANNOT_SELL_EQUIPPED_ITEM
      const equipBought = await app.inject({
        method: 'POST',
        url: '/inventory/equip',
        headers: { authorization: 'Bearer token-alice' },
        payload: { inventoryItemId: boughtItem.id },
      });
      expect(equipBought.statusCode).toBe(200);

      const sellEquipped = await app.inject({
        method: 'POST',
        url: '/shop/sell',
        headers: { authorization: 'Bearer token-alice' },
        payload: { inventoryItemId: boughtItem.id },
      });
      expect(sellEquipped.statusCode).toBe(400);
      expect(sellEquipped.json().error).toBe('CANNOT_SELL_EQUIPPED_ITEM');

      // Desequipa o item comprado e vende de volta para a Dona Márcia
      const unequipBought = await app.inject({
        method: 'POST',
        url: '/inventory/unequip',
        headers: { authorization: 'Bearer token-alice' },
        payload: { inventoryItemId: boughtItem.id },
      });
      expect(unequipBought.statusCode).toBe(200);

      const pilasBeforeSell = buyRes.json().hero.pilas as number;
      const sellRes = await app.inject({
        method: 'POST',
        url: '/shop/sell',
        headers: { authorization: 'Bearer token-alice' },
        payload: { inventoryItemId: boughtItem.id },
      });
      expect(sellRes.statusCode).toBe(200);
      expect(sellRes.json().pilasEarned).toBe(boughtItem.sellPricePilas);
      expect(sellRes.json().hero.pilas).toBe(pilasBeforeSell + boughtItem.sellPricePilas);

      // Nível 1 pode equipar qualquer item no inventário (mesmo épico)
      const epicWeapon = await repo.addInventoryItem({
        heroId: aliceId,
        templateId: 'weapon_rodo_justica_cosmica',
        itemLevel: 1,
        sellPricePilas: 280,
        isEquipped: false,
        isTransmog: false,
        acquiredAt: new Date().toISOString(),
      });
      const equipEpic = await app.inject({
        method: 'POST',
        url: '/inventory/equip',
        headers: { authorization: 'Bearer token-alice' },
        payload: { inventoryItemId: epicWeapon.id },
      });
      expect(equipEpic.statusCode).toBe(200);
      expect(equipEpic.json().item.isEquipped).toBe(true);

      // Desequipar item de volta para a mochila → 200
      const unequipEpic = await app.inject({
        method: 'POST',
        url: '/inventory/unequip',
        headers: { authorization: 'Bearer token-alice' },
        payload: { inventoryItemId: epicWeapon.id },
      });
      expect(unequipEpic.statusCode).toBe(200);
      expect(unequipEpic.json().item.isEquipped).toBe(false);
      expect(unequipEpic.json().effectiveStats.weaponDamage).toBe(0);

      // Perfil público de herói (não vaza userId, pilas ou churros)
      await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-bob' },
        payload: { name: 'Rival Visitado' },
      });
      const profileRes = await app.inject({
        method: 'GET',
        url: `/heroes/${aliceId}/profile`,
        headers: { authorization: 'Bearer token-bob' },
      });
      expect(profileRes.statusCode).toBe(200);
      const profile = profileRes.json();
      expect(profile.hero.name).toBe('Cliente VIP');
      expect(profile.hero.userId).toBeUndefined();
      expect(profile.hero.pilas).toBeUndefined();
      expect(profile.hero.churros).toBeUndefined();
      expect(profile.isOwnHero).toBe(false);
      expect(profile.rank).toBeGreaterThanOrEqual(1);

      // Dia seguinte BRT libera refresh grátis novamente
      setTime('2026-12-20T03:10:00Z');
      const shopNextDay = await app.inject({
        method: 'GET',
        url: '/shop',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(shopNextDay.statusCode).toBe(200);
      expect(shopNextDay.json().freeRefreshAvailable).toBe(true);
    } finally {
      await app.close();
    }
  });

  it('activates boosters with energy consolidation, equips/transmogs items, duels, and ranks', async () => {
    const { appPromise, repo, advanceSeconds } = createTestHarness();
    const app = await appPromise;

    try {
      const aliceCreate = await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
        payload: { name: 'Raio do Bairro' },
      });
      const bobCreate = await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-bob' },
        payload: { name: 'Boleto Selvagem' },
      });
      const aliceId = aliceCreate.json().hero.id as string;
      const bobId = bobCreate.json().hero.id as string;

      // Dá Pilas, Churros e gasta energia de Alice para testar consolidação ao ativar booster de energia
      await repo.updateHero(aliceId, { pilas: 2000, churros: 15, energy: 50 });
      advanceSeconds(720); // 12 min = +2 energia natural (antes de ativar o booster)

      const boostersRes = await app.inject({
        method: 'GET',
        url: '/boosters',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(boostersRes.statusCode).toBe(200);
      expect(boostersRes.json().catalog).toHaveLength(9);

      const activateEnergy = await app.inject({
        method: 'POST',
        url: '/boosters/activate',
        headers: { authorization: 'Bearer token-alice' },
        payload: { boosterType: 'energy', tier: 1 },
      });
      expect(activateEnergy.statusCode).toBe(200);
      expect(activateEnergy.json().hero.energy).toBe(52);
      expect(activateEnergy.json().booster.bonusPercent).toBe(10);

      // Ativa energético de habilidades Tier 3 (Churros)
      const activateSkills = await app.inject({
        method: 'POST',
        url: '/boosters/activate',
        headers: { authorization: 'Bearer token-alice' },
        payload: { boosterType: 'skills', tier: 3 },
      });
      expect(activateSkills.statusCode).toBe(200);
      expect(activateSkills.json().currency).toBe('churros');
      expect(activateSkills.json().hero.churros).toBe(3);

      // Inventário: adiciona chapéu, equipa e ativa transmog
      const hat = await repo.addInventoryItem({
        heroId: aliceId,
        templateId: 'head_mascara_panela',
        itemLevel: 1,
        isEquipped: false,
        isTransmog: false,
        acquiredAt: new Date().toISOString(),
      });

      const invRes = await app.inject({
        method: 'GET',
        url: '/inventory',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(invRes.statusCode).toBe(200);
      expect(invRes.json().effectiveStats.skillsMultiplier).toBe(1.2);

      const equipRes = await app.inject({
        method: 'POST',
        url: '/inventory/equip',
        headers: { authorization: 'Bearer token-alice' },
        payload: { inventoryItemId: hat.id },
      });
      expect(equipRes.statusCode).toBe(200);
      expect(equipRes.json().item.isEquipped).toBe(true);

      const transmogRes = await app.inject({
        method: 'POST',
        url: '/inventory/transmog',
        headers: { authorization: 'Bearer token-alice' },
        payload: { inventoryItemId: hat.id, enabled: true },
      });
      expect(transmogRes.statusCode).toBe(200);
      expect(transmogRes.json().item.isTransmog).toBe(true);

      // Duelos: lista oponentes (sem campos privados)
      const opponentsRes = await app.inject({
        method: 'GET',
        url: '/duels/opponents',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(opponentsRes.statusCode).toBe(200);
      const opponent = opponentsRes.json().opponents[0];
      expect(opponent.id).toBe(bobId);
      expect(opponent.userId).toBeUndefined();
      expect(opponent.pilas).toBeUndefined();
      expect(opponent.churros).toBeUndefined();

      // Revanche sem derrota prévia → 400
      const invalidRevenge = await app.inject({
        method: 'POST',
        url: '/duels/attack',
        headers: { authorization: 'Bearer token-alice' },
        payload: { defenderId: bobId, isRevenge: true },
      });
      expect(invalidRevenge.statusCode).toBe(400);
      expect(invalidRevenge.json().error).toBe('INVALID_REVENGE');

      // Alice ataca Bob (consome 20 Coragem)
      const attackRes = await app.inject({
        method: 'POST',
        url: '/duels/attack',
        headers: { authorization: 'Bearer token-alice' },
        payload: { defenderId: bobId },
      });
      expect(attackRes.statusCode).toBe(201);
      expect(attackRes.json().hero.courage).toBe(80);
      expect(attackRes.json().combatLog.turns.length).toBeGreaterThan(0);

      // Se Alice venceu, Bob tem revanche válida dentro de 24h
      if (attackRes.json().won) {
        const bobRevenge = await app.inject({
          method: 'POST',
          url: '/duels/attack',
          headers: { authorization: 'Bearer token-bob' },
          payload: { defenderId: aliceId, isRevenge: true },
        });
        expect(bobRevenge.statusCode).toBe(201);
        expect(bobRevenge.json().duel.isRevenge).toBe(true);
      }

      // Rankings públicos ordenados por honra desc
      const rankingRes = await app.inject({
        method: 'GET',
        url: '/rankings/players?limit=10&offset=0',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(rankingRes.statusCode).toBe(200);
      const rankingBody = rankingRes.json();
      expect(rankingBody.players).toHaveLength(2);
      expect(rankingBody.players[0].rank).toBe(1);
      expect(rankingBody.players[0].honor).toBeGreaterThanOrEqual(rankingBody.players[1].honor);
      expect(rankingBody.myRank).toBeGreaterThanOrEqual(1);
      expect(rankingBody.players[0].userId).toBeUndefined();
      expect(rankingBody.players[0].pilas).toBeUndefined();
    } finally {
      await app.close();
    }
  });
});
