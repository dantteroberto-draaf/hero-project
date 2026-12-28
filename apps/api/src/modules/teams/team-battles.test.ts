import { TEAM_BATTLE_PROTECTION_MINUTES } from '@hero/shared';
import { describe, expect, it } from 'vitest';
import { createHarness } from '../test-harness.js';

async function setup() {
  const h = await createHarness();
  const team = async (leader: string, name: string, members: string[] = []) => {
    await h.repo.updateHero(await h.createHero(leader), { pilas: 5000 });
    const created = await h.call(leader, 'POST', '/teams', { name });
    const id = created.body.team.id as string;
    for (const member of members) {
      await h.createHero(member);
      expect((await h.call(member, 'POST', `/teams/${id}/join`)).status).toBeLessThan(300);
    }
    return id;
  };
  const attack = (who: string, defenderTeamId: string, startsInMinutes = 5) =>
    h.call(who, 'POST', '/teams/battles/schedule', { defenderTeamId, startsInMinutes });
  const inbox = async (who: string) =>
    (await h.call(who, 'GET', '/inbox')).body.messages.filter(
      (m: { kind: string }) => m.kind === 'team_battle',
    );
  const honor = async (id: string) => (await h.repo.findTeamById(id))!.honor;
  return { ...h, team, attack, inbox, honor };
}

describe('Combates entre times', () => {
  it('só oficiais atacam, com 1 ataque e 1 defesa por vez e folga depois', async () => {
    const h = await setup();
    const a = await h.team('ana', 'Time A', ['alvo']);
    const b = await h.team('bia', 'Time B');
    const c = await h.team('caio', 'Time C');

    expect((await h.attack('alvo', b)).status).toBe(403);
    expect((await h.attack('ana', a)).status).toBe(400);
    expect((await h.attack('ana', b)).status).toBe(201);
    expect((await h.attack('ana', c)).body.error).toBe('ATTACK_ALREADY_SCHEDULED');
    expect((await h.attack('caio', b)).body.error).toBe('DEFENDER_ALREADY_UNDER_ATTACK');
    // Quem está sendo atacado pode revidar em outra frente
    expect((await h.attack('bia', c)).status).toBe(201);

    h.advanceSeconds(6 * 60);
    expect((await h.attack('caio', b)).body.error).toBe('DEFENDER_PROTECTED');
    h.advanceSeconds(TEAM_BATTLE_PROTECTION_MINUTES * 60);
    expect((await h.attack('caio', b)).status).toBe(201);
    await h.app.close();
  });

  it('avisa os dois times, apresenta o oficial e fecha a lista no início', async () => {
    const h = await setup();
    await h.team('ana', 'Time A', ['alvo']);
    const b = await h.team('bia', 'Time B');
    const { battle } = (await h.attack('ana', b)).body;
    expect(battle.participants.map((p: { heroName: string }) => p.heroName)).toEqual(['Herói ana']);
    expect(await h.inbox('ana')).toHaveLength(0);
    expect((await h.inbox('alvo'))[0].title).toContain('Ataque marcado contra Time B');
    expect((await h.inbox('bia'))[0]).toMatchObject({
      title: 'Time A vai atacar seu time!',
      metadata: { phase: 'scheduled', battleId: battle.id },
    });

    const checkIn = `/teams/battles/${battle.id}/check-in`;
    expect((await h.call('bia', 'POST', checkIn)).status).toBe(200);
    expect((await h.call('bia', 'DELETE', checkIn)).body.battle.participants).toHaveLength(1);
    h.advanceSeconds(5 * 60);
    expect((await h.call('bia', 'POST', checkIn)).body.error).toBe('BATTLE_ALREADY_STARTED');
    await h.app.close();
  });

  it('luta em fila, move a Honra, paga os presentes e entrega relatório e replay', async () => {
    const h = await setup();
    const a = await h.team('ana', 'Time A', ['alvo', 'faltoso']);
    const b = await h.team('bia', 'Time B');
    const anaId = (await h.repo.findHeroByUserId('user-ana'))!.id;
    await h.repo.updateHero(anaId, {
      level: 20,
      stats: { forca: 80, resistencia: 80, malandragem: 40, sorte: 40 },
    });
    const { battle } = (await h.attack('ana', b)).body;
    for (const who of ['alvo', 'bia']) {
      await h.call(who, 'POST', `/teams/battles/${battle.id}/check-in`);
    }
    const pilasBefore = (await h.repo.findHeroById(anaId))!.pilas;
    h.advanceSeconds(5 * 60);

    // Várias telas abertas ao mesmo tempo: o resultado só pode valer uma vez
    await Promise.all(['ana', 'alvo', 'bia'].map((who) => h.call(who, 'GET', '/teams/my')));
    const delta = (await h.honor(a)) - 1000;
    expect(delta).toBeGreaterThan(0);
    expect(await h.honor(b)).toBe(1000 - delta);
    expect((await h.repo.findHeroById(anaId))!.pilas).toBe(pilasBefore + 80 + 20 * 20);

    const listed = (await h.call('ana', 'GET', '/teams/my')).body.battles[0];
    expect(listed.battleLog.fighters).toBeUndefined();
    expect(listed.battleLog.rounds[0].turns).toBeUndefined();

    const detail = (await h.call('bia', 'GET', `/teams/battles/${battle.id}`)).body.battle;
    expect(detail.battleLog.fighters.map((f: { name: string }) => f.name)).toEqual([
      'Herói alvo', 'Herói ana', 'Herói bia',
    ]);
    expect(detail.battleLog.fighters[0].visual.poseId).toBeDefined();
    expect(detail.battleLog.rounds.at(-1).turns.length).toBeGreaterThan(0);

    const reports = (await h.inbox('ana')).filter(
      (m: { metadata: { phase: string } }) => m.metadata.phase === 'resolved',
    );
    expect(reports).toHaveLength(1);
    expect(reports[0].body).toContain('Nocautes:');
    // Quem não se apresentou não recebe bônus nem relatório de presença
    expect(await h.inbox('faltoso')).toHaveLength(1);

    const { achievements } = (await h.call('ana', 'GET', '/achievements')).body;
    const progress = (id: string) => achievements.find((x: { id: string }) => x.id === id).progress;
    expect(progress('uniao_faz_o_acucar')).toBe(1);
    expect(progress('taca_na_estante')).toBe(1);

    await h.createHero('curioso');
    expect((await h.call('curioso', 'GET', `/teams/battles/${battle.id}`)).status).toBe(403);
    await h.app.close();
  });

  it('dá W.O. ao defensor ausente e avisa quem faltou', async () => {
    const h = await setup();
    const a = await h.team('ana', 'Time A');
    const b = await h.team('bia', 'Time B');
    await h.attack('ana', b);
    h.advanceSeconds(5 * 60);
    const { battles } = (await h.call('ana', 'GET', '/teams/my')).body;
    expect(battles[0].battleLog).toMatchObject({ winReason: 'walkover', winnerTeamId: a });
    expect((await h.inbox('bia'))[0].body).toContain('W.O.');
    await h.app.close();
  });

  it('não deixa lutar quem saiu do time depois de se apresentar', async () => {
    const h = await setup();
    await h.team('ana', 'Time A', ['alvo']);
    const b = await h.team('bia', 'Time B');
    const { battle } = (await h.attack('ana', b)).body;
    await h.call('alvo', 'POST', `/teams/battles/${battle.id}/check-in`);
    await h.call('bia', 'POST', `/teams/battles/${battle.id}/check-in`);
    await h.call('alvo', 'POST', '/teams/leave');
    h.advanceSeconds(5 * 60);
    const detail = (await h.call('ana', 'GET', `/teams/battles/${battle.id}`)).body.battle;
    expect(detail.battleLog.attackerInitialCount).toBe(1);
    await h.app.close();
  });
});
