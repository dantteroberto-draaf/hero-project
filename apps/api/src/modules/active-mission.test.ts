import { describe, expect, it } from 'vitest';
import { createHarness } from './test-harness.js';

describe('Missão em andamento', () => {
  it('bloqueia outra missão até o resgate e libera depois', async () => {
    const h = await createHarness();
    await h.createHero('ana');
    const start = await h.call('ana', 'POST', '/missions/start', { templateId: 'suburbio_fila_loterica' });
    expect(start.status).toBe(201);

    for (const templateId of ['suburbio_pipa_rede', 'suburbio_fila_loterica']) {
      const second = await h.call('ana', 'POST', '/missions/start', { templateId });
      expect(second.status).toBe(409);
      expect(second.body.error).toBe('MISSION_ALREADY_RUNNING');
    }

    h.advanceSeconds(60);
    const half = await h.call('ana', 'GET', '/missions');
    expect(half.body.activeMission).toMatchObject({
      templateId: 'suburbio_fila_loterica',
      remainingSeconds: 60,
    });

    // Terminada mas não resgatada continua bloqueando
    h.advanceSeconds(60);
    expect(
      (await h.call('ana', 'POST', '/missions/start', { templateId: 'suburbio_pipa_rede' })).status,
    ).toBe(409);
    expect((await h.call('ana', 'POST', '/missions/claim')).status).toBe(200);
    expect(
      (await h.call('ana', 'POST', '/missions/start', { templateId: 'suburbio_pipa_rede' })).status,
    ).toBe(201);
    await h.app.close();
  });

  it('cancela sem recompensa nem reembolso, e só antes do fim', async () => {
    const h = await createHarness();
    await h.createHero('bia');
    expect((await h.call('bia', 'POST', '/missions/cancel')).status).toBe(404);

    const start = await h.call('bia', 'POST', '/missions/start', { templateId: 'suburbio_pipa_rede' });
    const cancel = await h.call('bia', 'POST', '/missions/cancel');
    expect(cancel.status).toBe(200);
    expect(cancel.body.hero).toMatchObject({
      energy: start.body.hero.energy,
      pilas: start.body.hero.pilas,
      xp: start.body.hero.xp,
    });
    expect((await h.call('bia', 'GET', '/missions')).body.activeMission).toBeNull();
    expect((await h.call('bia', 'POST', '/missions/claim')).status).toBe(404);

    await h.call('bia', 'POST', '/missions/start', { templateId: 'suburbio_pipa_rede' });
    h.advanceSeconds(180);
    const late = await h.call('bia', 'POST', '/missions/cancel');
    expect(late.status).toBe(409);
    expect(late.body.error).toBe('MISSION_ALREADY_FINISHED');
    await h.app.close();
  });
});
