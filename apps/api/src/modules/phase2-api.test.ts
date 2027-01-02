import { describe, expect, it } from 'vitest';
import { buildApp } from '../app.js';
import { createMemoryRepository } from '../db/memory-repository.js';

function createHarness() {
  let currentTime = new Date('2026-12-27T15:00:00Z'); // 12:00 BRT
  const repo = createMemoryRepository();

  const appPromise = buildApp({
    repository: repo,
    verifyToken: async (token) => {
      if (token === 'token-alice') return { id: 'user-alice', email: 'alice@test.local' };
      if (token === 'token-bob') return { id: 'user-bob', email: 'bob@test.local' };
      return null;
    },
    now: () => currentTime,
    random: () => 0.99,
  });

  const advanceSeconds = (seconds: number) => {
    currentTime = new Date(currentTime.getTime() + seconds * 1000);
  };

  const setTime = (iso: string) => {
    currentTime = new Date(iso);
  };

  return { appPromise, repo, advanceSeconds, setTime };
}

describe('Phase 2 authoritative API (appearance, poses, patrol, inbox & revenge)', () => {
  it('updates hero appearance + bio, exposes bio in public profile, and unlocks/equips poses', async () => {
    const { appPromise, repo } = createHarness();
    const app = await appPromise;

    try {
      const createRes = await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
        payload: { name: 'Heroína Estrela' },
      });
      expect(createRes.statusCode).toBe(201);
      const aliceId = createRes.json().hero.id as string;
      expect(createRes.json().hero.bio).toBe('');

      // Atualiza aparência + título + bio
      const patchRes = await app.inject({
        method: 'PATCH',
        url: '/me/hero/appearance',
        headers: { authorization: 'Bearer token-alice' },
        payload: {
          title: 'Lenda do Wi-Fi',
          bio: 'Defendendo a laje desde 2026!',
          avatarConfig: {
            gender: 'feminino',
            hairStyle: 'anime_goku',
            hairColor: '#dc2626',
            eyeStyle: 'anime',
            mouthStyle: 'malandro',
            eyebrowStyle: 'brava',
            noseStyle: 'batata',
            faceShape: 'afilado',
            showWeapon: false,
          },
        },
      });
      expect(patchRes.statusCode).toBe(200);
      expect(patchRes.json().hero.title).toBe('Lenda do Wi-Fi');
      expect(patchRes.json().hero.bio).toBe('Defendendo a laje desde 2026!');
      expect(patchRes.json().hero.avatarConfig.gender).toBe('feminino');
      expect(patchRes.json().hero.avatarConfig.hairStyle).toBe('anime_goku');
      expect(patchRes.json().hero.avatarConfig.eyeStyle).toBe('anime');
      expect(patchRes.json().hero.avatarConfig.mouthStyle).toBe('malandro');
      expect(patchRes.json().hero.avatarConfig.eyebrowStyle).toBe('brava');
      expect(patchRes.json().hero.avatarConfig.noseStyle).toBe('batata');
      expect(patchRes.json().hero.avatarConfig.faceShape).toBe('afilado');
      expect(patchRes.json().hero.avatarConfig.showWeapon).toBe(false);

      // Feições, orelhas e barbas novas passam pela validação; valor inventado não
      const patchFace = (avatarConfig: Record<string, string>) =>
        app.inject({
          method: 'PATCH',
          url: '/me/hero/appearance',
          headers: { authorization: 'Bearer token-alice' },
          payload: { avatarConfig },
        });
      const face = {
        eyeStyle: 'vesgo',
        mouthStyle: 'dente_faltando',
        noseStyle: 'porquinho',
        earStyle: 'abano',
        beardStyle: 'barba_lenhador',
      };
      const faceRes = await patchFace(face);
      expect(faceRes.statusCode).toBe(200);
      expect(faceRes.json().hero.avatarConfig).toMatchObject(face);
      expect((await patchFace({ beardStyle: 'barba_de_bode_espacial' })).statusCode).toBe(400);

      // Perfil público inclui bio
      const profileRes = await app.inject({
        method: 'GET',
        url: `/heroes/${aliceId}/profile`,
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(profileRes.statusCode).toBe(200);
      expect(profileRes.json().hero.bio).toBe('Defendendo a laje desde 2026!');

      // Lista as 8 poses no catálogo
      const posesRes = await app.inject({
        method: 'GET',
        url: '/hero/poses',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(posesRes.statusCode).toBe(200);
      expect(posesRes.json().poses).toHaveLength(8);

      // Tentar comprar pouso_heroi (400 Pilas) com apenas 200 Pilas -> 400
      const poorUnlock = await app.inject({
        method: 'POST',
        url: '/hero/poses/unlock',
        headers: { authorization: 'Bearer token-alice' },
        payload: { poseId: 'pouso_heroi' },
      });
      expect(poorUnlock.statusCode).toBe(400);
      expect(poorUnlock.json().error).toBe('INSUFFICIENT_PILAS');

      // Dá Pilas e compra pouso_heroi com autoEquip
      await repo.updateHero(aliceId, { pilas: 500, churros: 10 });
      const unlockPilas = await app.inject({
        method: 'POST',
        url: '/hero/poses/unlock',
        headers: { authorization: 'Bearer token-alice' },
        payload: { poseId: 'pouso_heroi', autoEquip: true },
      });
      expect(unlockPilas.statusCode).toBe(200);
      expect(unlockPilas.json().hero.pilas).toBe(100);
      expect(unlockPilas.json().activePoseId).toBe('pouso_heroi');

      // Recompra -> 409
      const dupUnlock = await app.inject({
        method: 'POST',
        url: '/hero/poses/unlock',
        headers: { authorization: 'Bearer token-alice' },
        payload: { poseId: 'pouso_heroi' },
      });
      expect(dupUnlock.statusCode).toBe(409);

      // Compra levitacao_heroica com Churros (5)
      const unlockChurros = await app.inject({
        method: 'POST',
        url: '/hero/poses/unlock',
        headers: { authorization: 'Bearer token-alice' },
        payload: { poseId: 'levitacao_heroica' },
      });
      expect(unlockChurros.statusCode).toBe(200);
      expect(unlockChurros.json().hero.churros).toBe(5);
      expect(unlockChurros.json().unlockedPoseIds).toContain('levitacao_heroica');
    } finally {
      await app.close();
    }
  });

  it('tracks Daily Patrol from missions/training/duels, awards bonus, and handles streaks', async () => {
    const { appPromise, repo, advanceSeconds, setTime } = createHarness();
    const app = await appPromise;

    try {
      const aliceRes = await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
        payload: { name: 'Patrulheiro Zé' },
      });
      await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-bob' },
        payload: { name: 'Alvo Fácil' },
      });
      const aliceId = aliceRes.json().hero.id as string;
      const bobHero = await repo.findHeroByNameCaseInsensitive('Alvo Fácil');
      expect(bobHero).not.toBeNull();

      // 2 missões
      for (let i = 0; i < 2; i += 1) {
        await app.inject({
          method: 'POST',
          url: '/missions/start',
          headers: { authorization: 'Bearer token-alice' },
          payload: { templateId: 'suburbio_fila_loterica' },
        });
        advanceSeconds(120);
        await app.inject({
          method: 'POST',
          url: '/missions/claim',
          headers: { authorization: 'Bearer token-alice' },
        });
      }

      // 1 treino
      await app.inject({
        method: 'POST',
        url: '/training/start',
        headers: { authorization: 'Bearer token-alice' },
        payload: { statTarget: 'forca' },
      });
      advanceSeconds(60);
      await app.inject({
        method: 'POST',
        url: '/training/claim',
        headers: { authorization: 'Bearer token-alice' },
      });

      // 1 duelo
      await app.inject({
        method: 'POST',
        url: '/duels/attack',
        headers: { authorization: 'Bearer token-alice' },
        payload: { defenderId: bobHero?.id },
      });

      // Checa estado da patrulha: todas as 3 tarefas completas + bônus disponível
      const patrolRes = await app.inject({
        method: 'GET',
        url: '/patrol',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(patrolRes.statusCode).toBe(200);
      expect(patrolRes.json().allTasksCompleted).toBe(true);
      expect(patrolRes.json().canClaimBonus).toBe(true);
      expect(patrolRes.json().claimableCount).toBe(4);

      // Resgata cada tarefa e bônus
      for (const taskType of ['missions', 'training', 'duels']) {
        const claimTask = await app.inject({
          method: 'POST',
          url: '/patrol/claim-task',
          headers: { authorization: 'Bearer token-alice' },
          payload: { taskType },
        });
        expect(claimTask.statusCode).toBe(200);
      }

      const churrosBeforeBonus = (await repo.findHeroById(aliceId))?.churros ?? 0;
      const claimBonus = await app.inject({
        method: 'POST',
        url: '/patrol/claim-bonus',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(claimBonus.statusCode).toBe(200);
      expect(claimBonus.json().streak).toBe(1);
      expect(claimBonus.json().churrosGained).toBe(2);
      expect(claimBonus.json().hero.churros).toBe(churrosBeforeBonus + 2);

      // No dia seguinte BRT, conclui novamente -> streak sobe para 2
      setTime('2026-12-28T15:00:00Z');
      await repo.upsertDailyPatrolProgress({
        heroId: aliceId,
        patrolDate: '2026-12-28',
        missionsCompleted: 2,
        trainingsCompleted: 1,
        duelsCompleted: 1,
        missionsClaimed: false,
        trainingClaimed: false,
        duelsClaimed: false,
        bonusClaimed: false,
      });
      const claimBonusDay2 = await app.inject({
        method: 'POST',
        url: '/patrol/claim-bonus',
        headers: { authorization: 'Bearer token-alice' },
      });
      expect(claimBonusDay2.statusCode).toBe(200);
      expect(claimBonusDay2.json().streak).toBe(2);
      expect(claimBonusDay2.json().pilasGained).toBe(173); // +15% de streak
    } finally {
      await app.close();
    }
  });

  it('delivers inbox messages for welcome, duel defenses (with replay & revenge), and team invites', async () => {
    const { appPromise, repo } = createHarness();
    const app = await appPromise;

    try {
      const aliceRes = await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-alice' },
        payload: { name: 'Atacante Pop' },
      });
      const bobRes = await app.inject({
        method: 'POST',
        url: '/me/hero',
        headers: { authorization: 'Bearer token-bob' },
        payload: { name: 'Defensor Pop' },
      });
      const aliceId = aliceRes.json().hero.id as string;
      const bobId = bobRes.json().hero.id as string;

      // Dá vantagem clara para Alice vencer e gerar revanche para Bob
      await repo.updateHero(aliceId, {
        pilas: 2000,
        stats: { forca: 30, resistencia: 30, malandragem: 25, sorte: 20 },
      });

      const attackRes = await app.inject({
        method: 'POST',
        url: '/duels/attack',
        headers: { authorization: 'Bearer token-alice' },
        payload: { defenderId: bobId },
      });
      expect(attackRes.statusCode).toBe(201);
      expect(attackRes.json().won).toBe(true);
      const duelId = attackRes.json().duel.id as string;

      // Alice cria um time e convida Bob
      const teamRes = await app.inject({
        method: 'POST',
        url: '/teams',
        headers: { authorization: 'Bearer token-alice' },
        payload: {
          name: 'Liga do Correio',
          motto: 'Entrega expressa!',
          isOpen: true,
          emblemConfig: {
            shape: 'shield',
            primaryColor: '#2563eb',
            secondaryColor: '#facc15',
            icon: 'zap',
          },
        },
      });
      expect(teamRes.statusCode).toBe(201);

      const inviteRes = await app.inject({
        method: 'POST',
        url: '/teams/my/invites',
        headers: { authorization: 'Bearer token-alice' },
        payload: { heroId: bobId },
      });
      expect(inviteRes.statusCode).toBe(201);

      // Bob verifica o Correio: boas-vindas + defesa (canRevenge=true) + convite de time
      const bobInbox = await app.inject({
        method: 'GET',
        url: '/inbox',
        headers: { authorization: 'Bearer token-bob' },
      });
      expect(bobInbox.statusCode).toBe(200);
      expect(bobInbox.json().unreadCount).toBe(3);

      const defenseMsg = bobInbox.json().messages.find(
        (m: { kind: string }) => m.kind === 'duel_defense',
      );
      expect(defenseMsg).toBeDefined();
      expect(defenseMsg.canRevenge).toBe(true);

      const inviteMsg = bobInbox.json().messages.find(
        (m: { kind: string }) => m.kind === 'team_invite',
      );
      expect(inviteMsg).toBeDefined();

      // Replay do duelo acessível por Bob
      const replayRes = await app.inject({
        method: 'GET',
        url: `/duels/${duelId}`,
        headers: { authorization: 'Bearer token-bob' },
      });
      expect(replayRes.statusCode).toBe(200);
      expect(replayRes.json().duel.combatLog.turns.length).toBeGreaterThan(0);

      // Bob dá revanche -> canRevenge vira false na mensagem
      const revengeRes = await app.inject({
        method: 'POST',
        url: '/duels/attack',
        headers: { authorization: 'Bearer token-bob' },
        payload: { defenderId: aliceId, isRevenge: true },
      });
      expect(revengeRes.statusCode).toBe(201);

      const bobInboxAfter = await app.inject({
        method: 'GET',
        url: '/inbox',
        headers: { authorization: 'Bearer token-bob' },
      });
      const defenseAfter = bobInboxAfter.json().messages.find(
        (m: { kind: string }) => m.kind === 'duel_defense',
      );
      expect(defenseAfter.canRevenge).toBe(false);

      // Marcar tudo como lido e deletar uma mensagem
      const readAll = await app.inject({
        method: 'POST',
        url: '/inbox/read-all',
        headers: { authorization: 'Bearer token-bob' },
      });
      expect(readAll.statusCode).toBe(200);

      const delRes = await app.inject({
        method: 'DELETE',
        url: `/inbox/${defenseMsg.id}`,
        headers: { authorization: 'Bearer token-bob' },
      });
      expect(delRes.statusCode).toBe(200);

      const finalInbox = await app.inject({
        method: 'GET',
        url: '/inbox',
        headers: { authorization: 'Bearer token-bob' },
      });
      expect(finalInbox.json().unreadCount).toBe(0);
      expect(finalInbox.json().messages).toHaveLength(2);
    } finally {
      await app.close();
    }
  });
});
