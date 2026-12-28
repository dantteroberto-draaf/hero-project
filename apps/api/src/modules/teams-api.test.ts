import { TEAM_CREATION_COST_PILAS } from '@hero/shared';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../app.js';
import { createMemoryRepository } from '../db/memory-repository.js';

function createTestHarness() {
  let currentNow = new Date('2026-12-20T15:00:00.000Z');
  const repo = createMemoryRepository();
  return {
    repo,
    getNow: () => currentNow,
    advanceMinutes: (minutes: number) => {
      currentNow = new Date(currentNow.getTime() + minutes * 60 * 1000);
    },
    build: () =>
      buildApp({
        repository: repo,
        verifyToken: async (token) => ({ id: token, email: `${token}@test.local` }),
        now: () => currentNow,
        random: () => 0.99, // determinístico, sem drop aleatório
      }),
  };
}

function auth(userId: string) {
  return { authorization: `Bearer ${userId}` };
}

describe('teams API end-to-end', () => {
  it('handles full lifecycle: create (1000 pilas), invite, roles, chat, donate, upgrades, bonuses, and battle eligibility', async () => {
    const harness = createTestHarness();
    const app = await harness.build();

    try {
      // Criar 4 heróis: leaderA, memberA, lateMemberA, leaderB
      const createHero = async (userId: string, name: string) => {
        const res = await app.inject({
          method: 'POST',
          url: '/me/hero',
          headers: auth(userId),
          payload: { name },
        });
        expect(res.statusCode).toBe(201);
        return (res.json() as { hero: { id: string; name: string } }).hero;
      };

      const leaderA = await createHero('u-leader-a', 'Capitao Pastel');
      const memberA = await createHero('u-member-a', 'Sargento Caldo');
      const lateMemberA = await createHero('u-late-a', 'Recruta Atrasado');
      const leaderB = await createHero('u-leader-b', 'Baronesa Boleto');

      // Bloqueia criação sem 1000 pilas
      const failCreate = await app.inject({
        method: 'POST',
        url: '/teams',
        headers: auth('u-leader-a'),
        payload: { name: 'Esquadrao Sem Grana', motto: 'Ops', isOpen: false },
      });
      expect(failCreate.statusCode).toBe(400);
      expect(failCreate.json()).toMatchObject({ error: 'INSUFFICIENT_PILAS' });

      // Dá recursos para criar e doar
      await harness.repo.updateHero(leaderA.id, { pilas: 5000, churros: 20 });
      await harness.repo.updateHero(leaderB.id, { pilas: 1500, churros: 5 });

      const createA = await app.inject({
        method: 'POST',
        url: '/teams',
        headers: auth('u-leader-a'),
        payload: { name: 'Esquadrao Coxinha', motto: 'Crocância e justiça', isOpen: false },
      });
      expect(createA.statusCode).toBe(201);
      const teamA = (createA.json() as { team: { id: string; honor: number } }).team;

      // Verifica débito exato de 1000 Pilas
      const leaderAAfterCreate = await harness.repo.findHeroById(leaderA.id);
      expect(leaderAAfterCreate?.pilas).toBe(5000 - TEAM_CREATION_COST_PILAS);

      // Cria Time B rival
      const createB = await app.inject({
        method: 'POST',
        url: '/teams',
        headers: auth('u-leader-b'),
        payload: { name: 'Cartel do Boleto', motto: 'Vence amanhã', isOpen: true },
      });
      expect(createB.statusCode).toBe(201);
      const teamB = (createB.json() as { team: { id: string } }).team;

      // Convida memberA e aceita
      const invRes = await app.inject({
        method: 'POST',
        url: '/teams/my/invites',
        headers: auth('u-leader-a'),
        payload: { heroName: 'Sargento Caldo' },
      });
      expect(invRes.statusCode).toBe(201);
      const inviteId = (invRes.json() as { invite: { id: string } }).invite.id;

      const acceptRes = await app.inject({
        method: 'POST',
        url: `/teams/invites/${inviteId}/respond`,
        headers: auth('u-member-a'),
        payload: { accept: true },
      });
      expect(acceptRes.statusCode).toBe(200);
      expect(acceptRes.json()).toMatchObject({ accepted: true, myRole: 'membro' });

      // Chat da equipe funciona
      const msgRes = await app.inject({
        method: 'POST',
        url: '/teams/my/chat',
        headers: auth('u-member-a'),
        payload: { content: 'Salve time!' },
      });
      expect(msgRes.statusCode).toBe(201);

      // Doação de Pilas e Churros para o banco do time
      const donateRes = await app.inject({
        method: 'POST',
        url: '/teams/my/donate',
        headers: auth('u-leader-a'),
        payload: { pilas: 3800, churros: 15 },
      });
      expect(donateRes.statusCode).toBe(200);
      expect((donateRes.json() as { team: { treasuryPilas: number; treasuryChurros: number } }).team).toMatchObject({
        treasuryPilas: 3800,
        treasuryChurros: 15,
      });

      // Membro comum NÃO pode comprar expansão
      const memberUpgrade = await app.inject({
        method: 'POST',
        url: '/teams/my/upgrades',
        headers: auth('u-member-a'),
        payload: { upgradeType: 'capacity' },
      });
      expect(memberUpgrade.statusCode).toBe(403);

      // Líder promove memberA a comandante -> comandante pode comprar expansão!
      const promoteRes = await app.inject({
        method: 'POST',
        url: `/teams/my/members/${memberA.id}/role`,
        headers: auth('u-leader-a'),
        payload: { role: 'comandante' },
      });
      expect(promoteRes.statusCode).toBe(200);

      // Compra as 4 expansões
      for (const upgradeType of ['capacity', 'mission_rewards', 'regen', 'skills'] as const) {
        const upRes = await app.inject({
          method: 'POST',
          url: '/teams/my/upgrades',
          headers: auth('u-member-a'),
          payload: { upgradeType },
        });
        expect(upRes.statusCode).toBe(200);
      }

      // Verifica bônus efetivos no /me/hero (capacidade 17, skills +2% sobre baseStats, regen +5%)
      const myHeroRes = await app.inject({
        method: 'GET',
        url: '/me/hero',
        headers: auth('u-leader-a'),
      });
      expect(myHeroRes.statusCode).toBe(200);
      const myHeroJson = myHeroRes.json() as {
        team: { bonuses: { maxMembers: number; missionRewardsBonusPercent: number; regenBonusPercent: number; skillsBaseBonusPercent: number } };
        resources: { energy: { effectiveIntervalSeconds: number } };
        effectiveStats: { teamSkillsBonusPercent: number };
      };
      expect(myHeroJson.team.bonuses).toEqual({
        maxMembers: 17,
        missionRewardsBonusPercent: 5,
        regenBonusPercent: 5,
        skillsBaseBonusPercent: 2,
      });
      expect(myHeroJson.effectiveStats.teamSkillsBonusPercent).toBe(2);
      expect(myHeroJson.resources.energy.effectiveIntervalSeconds).toBeCloseTo(360 / 1.05, 4);

      // Verifica bônus de +5% em XP e Pilas na missão
      const startMissionRes = await app.inject({
        method: 'POST',
        url: '/missions/start',
        headers: auth('u-leader-a'),
        payload: { templateId: 'suburbio_fila_loterica' }, // baseXp 45, basePilas 55
      });
      expect(startMissionRes.statusCode).toBe(201);
      harness.advanceMinutes(3);
      const claimMissionRes = await app.inject({
        method: 'POST',
        url: '/missions/claim',
        headers: auth('u-leader-a'),
      });
      expect(claimMissionRes.statusCode).toBe(200);
      expect((claimMissionRes.json() as { xpGained: number; pilasGained: number }).xpGained).toBe(
        Math.floor(45 * 1.05),
      );
      expect((claimMissionRes.json() as { pilasGained: number }).pilasGained).toBe(
        Math.floor(55 * 1.05),
      );

      // Agendar combate entre Time A e Time B (em 5 min)
      const scheduleRes = await app.inject({
        method: 'POST',
        url: '/teams/battles/schedule',
        headers: auth('u-leader-a'),
        payload: { defenderTeamId: teamB.id, startsInMinutes: 5 },
      });
      expect(scheduleRes.statusCode).toBe(201);
      const battleId = (scheduleRes.json() as { battle: { id: string } }).battle.id;

      // Membro antigo (memberA) PODE se apresentar
      const checkInOk = await app.inject({
        method: 'POST',
        url: `/teams/battles/${battleId}/check-in`,
        headers: auth('u-member-a'),
      });
      expect(checkInOk.statusCode).toBe(200);

      // Avança 1 min e recruta lateMemberA DEPOIS do agendamento
      harness.advanceMinutes(1);
      const lateInv = await app.inject({
        method: 'POST',
        url: '/teams/my/invites',
        headers: auth('u-leader-a'),
        payload: { heroId: lateMemberA.id },
      });
      const lateInvId = (lateInv.json() as { invite: { id: string } }).invite.id;
      await app.inject({
        method: 'POST',
        url: `/teams/invites/${lateInvId}/respond`,
        headers: auth('u-late-a'),
        payload: { accept: true },
      });

      // lateMemberA NÃO pode se apresentar para o combate agendado antes de sua entrada!
      const checkInBlocked = await app.inject({
        method: 'POST',
        url: `/teams/battles/${battleId}/check-in`,
        headers: auth('u-late-a'),
      });
      expect(checkInBlocked.statusCode).toBe(403);
      expect(checkInBlocked.json()).toMatchObject({ error: 'NOT_ELIGIBLE_JOINED_AFTER_SCHEDULE' });

      // Comandante pode expulsar membro comum, mas NÃO pode expulsar outro comandante/líder
      const kickLeader = await app.inject({
        method: 'DELETE',
        url: `/teams/my/members/${leaderA.id}`,
        headers: auth('u-member-a'),
      });
      expect(kickLeader.statusCode).toBe(403);

      const kickLate = await app.inject({
        method: 'DELETE',
        url: `/teams/my/members/${lateMemberA.id}`,
        headers: auth('u-member-a'),
      });
      expect(kickLate.statusCode).toBe(200);

      // Avança para além de startsAt e resolve combate via GET /rankings/teams
      harness.advanceMinutes(10);
      const rankingsRes = await app.inject({
        method: 'GET',
        url: '/rankings/teams',
        headers: auth('u-leader-a'),
      });
      expect(rankingsRes.statusCode).toBe(200);
      const rankings = rankingsRes.json() as {
        teams: Array<{ id: string; honor: number; rank: number }>;
        myTeamRank: number;
      };
      expect(rankings.teams).toHaveLength(2);
      // Time A tinha 2 heróis + bônus de skills vs 1 herói do Time B -> tende a vencer e liderar o ranking
      const teamAEntry = rankings.teams.find((t) => t.id === teamA.id);
      const teamBEntry = rankings.teams.find((t) => t.id === teamB.id);
      expect(teamAEntry!.honor).not.toBe(1000);
      expect(teamBEntry!.honor).not.toBe(1000);
      expect(teamAEntry!.honor + teamBEntry!.honor).toBe(2000);
      expect(rankings.teams[0]!.honor).toBeGreaterThanOrEqual(rankings.teams[1]!.honor);
    } finally {
      await app.close();
    }
  });
});
