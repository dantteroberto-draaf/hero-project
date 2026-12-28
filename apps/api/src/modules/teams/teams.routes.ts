import {
  TEAM_CREATION_COST_PILAS,
  TEAM_ROLE_LABELS_PT,
  calculateTeamBonuses,
  canKickMember,
  canManageTeam,
  findTeamAttackBlock,
  getTeamUpgradeCost,
  getTeamUpgradeLevel,
  isHeroEligibleForTeamBattle,
  type Team,
  type TeamAttackBlock,
  type TeamBattle,
  type TeamRole,
  type TeamUpgradeType,
} from '@hero/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { GameRepository } from '../../db/repository.js';
import { loadConsolidatedHero } from '../heroes/hero-state.service.js';
import { recordAchievements } from '../achievements/achievements.service.js';
import { HttpError } from '../http-error.js';
import { getAuthUserId, type ApiContext } from '../route-context.js';
import { buildMyTeamPayload, resolveDueTeamBattles } from './teams.service.js';

const emblemSchema = z
  .object({
    shape: z.enum(['shield', 'circle', 'diamond']).default('shield'),
    primaryColor: z.string().trim().min(4).max(16).default('#2563eb'),
    secondaryColor: z.string().trim().min(4).max(16).default('#facc15'),
    icon: z.enum(['shield', 'zap', 'trophy', 'flame', 'star']).default('shield'),
  })
  .default({
    shape: 'shield',
    primaryColor: '#2563eb',
    secondaryColor: '#facc15',
    icon: 'shield',
  });

const createTeamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Nome do time deve ter pelo menos 3 caracteres.')
    .max(30, 'Nome do time deve ter no máximo 30 caracteres.'),
  motto: z.string().trim().max(120).default(''),
  isOpen: z.boolean().default(true),
  emblemConfig: emblemSchema.optional(),
});

const settingsSchema = z.object({
  motto: z.string().trim().max(120).optional(),
  isOpen: z.boolean().optional(),
});

const inviteSchema = z.object({
  heroId: z.string().trim().min(1).optional(),
  heroName: z.string().trim().min(1).optional(),
});

const respondInviteSchema = z.object({
  accept: z.boolean(),
});

const changeRoleSchema = z.object({
  role: z.enum(['lider', 'comandante', 'membro']),
});

const donateSchema = z.object({
  pilas: z.coerce.number().int().min(0).default(0),
  churros: z.coerce.number().int().min(0).default(0),
});

const upgradeSchema = z.object({
  upgradeType: z.enum(['capacity', 'mission_rewards', 'regen', 'skills']),
});

const chatMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Digite uma mensagem.')
    .max(500, 'Mensagem muito longa (máx. 500 caracteres).'),
});

const scheduleBattleSchema = z.object({
  defenderTeamId: z.string().trim().min(1),
  startsInMinutes: z.coerce.number().int().min(1).max(60).default(10),
});

async function requireTeamOfficer(repo: ReturnType<ApiContext['getRepository']>, heroId: string) {
  const member = await repo.findTeamMemberByHeroId(heroId);
  if (!member) {
    throw new HttpError(404, 'NOT_IN_TEAM', 'Você não faz parte de um time.');
  }
  if (!canManageTeam(member.role)) {
    throw new HttpError(
      403,
      'TEAM_PERMISSION_DENIED',
      'Apenas Líder e Comandantes podem executar esta ação.',
    );
  }
  const team = await repo.findTeamById(member.teamId);
  if (!team) {
    throw new HttpError(404, 'TEAM_NOT_FOUND', 'Time não encontrado.');
  }
  return { member, team };
}

function attackBlockedError(block: TeamAttackBlock, defenderName: string, now: Date): HttpError {
  if (block.reason === 'attack_in_progress') {
    return new HttpError(
      409,
      'ATTACK_ALREADY_SCHEDULED',
      'Seu time já tem um ataque marcado. Espere ele terminar para declarar outro.',
    );
  }
  if (block.reason === 'defender_busy') {
    return new HttpError(
      409,
      'DEFENDER_ALREADY_UNDER_ATTACK',
      `${defenderName} já está se preparando para outro ataque.`,
    );
  }
  const minutes = Math.ceil((Date.parse(block.until) - now.getTime()) / 60_000);
  return new HttpError(
    409,
    'DEFENDER_PROTECTED',
    `${defenderName} acabou de ser atacado e está protegido por mais ${minutes} min.`,
    { until: block.until },
  );
}

/** Avisa no Correio todo mundo que pode lutar, dos dois lados. */
async function notifyScheduledBattle(
  repo: GameRepository,
  battle: TeamBattle,
  attackerTeam: Team,
  defenderTeam: Team,
  declaredBy: string,
  nowIso: string,
): Promise<void> {
  for (const team of [attackerTeam, defenderTeam]) {
    const isAttack = team.id === attackerTeam.id;
    const opponent = isAttack ? defenderTeam : attackerTeam;
    for (const member of await repo.listTeamMembers(team.id)) {
      if (member.heroId === declaredBy) continue;
      if (!isHeroEligibleForTeamBattle(member.joinedAt, battle.scheduledAt)) continue;
      await repo.createHeroMessage({
        heroId: member.heroId,
        kind: 'team_battle',
        title: isAttack ? `Ataque marcado contra ${opponent.name}!` : `${opponent.name} vai atacar seu time!`,
        body: 'Abra a aba Time, em Combates, e apresente-se antes do início. Quem não se apresenta não luta.',
        metadata: {
          battleId: battle.id,
          phase: 'scheduled',
          teamId: team.id,
          opponentTeamName: opponent.name,
          startsAt: battle.startsAt,
        },
        createdAt: nowIso,
      });
    }
  }
}

function assertNotStarted(battle: TeamBattle, now: Date): void {
  if (now.getTime() >= Date.parse(battle.startsAt)) {
    throw new HttpError(400, 'BATTLE_ALREADY_STARTED', 'O combate já começou: a lista está fechada.');
  }
}

export const teamsRoutes: FastifyPluginAsync<ApiContext> = async (fastify, ctx) => {
  fastify.get('/teams', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    await resolveDueTeamBattles(repo, now);
    const state = await loadConsolidatedHero(repo, userId, now);
    const [teams, pendingInvites] = await Promise.all([
      repo.listTeams(50, 0),
      repo.listTeamInvitesForHero(state.hero.id),
    ]);

    return {
      teams,
      pendingInvites,
      creationCostPilas: TEAM_CREATION_COST_PILAS,
      myTeamId: state.hero.teamId,
    };
  });

  fastify.get('/teams/my', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    return buildMyTeamPayload(repo, state.hero.id, now);
  });

  fastify.post('/teams', { preHandler: ctx.requireAuth }, async (request, reply) => {
    const userId = getAuthUserId(request);
    const body = createTeamSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowIso = now.toISOString();

    const state = await loadConsolidatedHero(repo, userId, now);
    if (state.hero.teamId || (await repo.findTeamMemberByHeroId(state.hero.id))) {
      throw new HttpError(409, 'ALREADY_IN_TEAM', 'Você já pertence a um time.');
    }

    if (state.hero.pilas < TEAM_CREATION_COST_PILAS) {
      throw new HttpError(
        400,
        'INSUFFICIENT_PILAS',
        `Pilas insuficientes para criar um time (custo: ${TEAM_CREATION_COST_PILAS}, atual: ${state.hero.pilas}).`,
      );
    }

    const existing = await repo.findTeamByNameCaseInsensitive(body.name);
    if (existing) {
      throw new HttpError(409, 'TEAM_NAME_TAKEN', 'Já existe um time com este nome.');
    }

    const team = await repo.createTeam({
      name: body.name,
      motto: body.motto,
      emblemConfig: body.emblemConfig ?? {
        shape: 'shield',
        primaryColor: '#2563eb',
        secondaryColor: '#facc15',
        icon: 'shield',
      },
      leaderId: state.hero.id,
      isOpen: body.isOpen,
      createdAt: nowIso,
    });

    await repo.addTeamMember({
      teamId: team.id,
      heroId: state.hero.id,
      role: 'lider',
      joinedAt: nowIso,
    });

    await repo.updateHero(state.hero.id, {
      pilas: state.hero.pilas - TEAM_CREATION_COST_PILAS,
      teamId: team.id,
    });

    await repo.createTeamMessage({
      teamId: team.id,
      heroId: state.hero.id,
      heroName: state.hero.name,
      heroRole: 'lider',
      content: `Time "${team.name}" fundado! Bora dominar o ranking!`,
      createdAt: nowIso,
    });

    const payload = await buildMyTeamPayload(repo, state.hero.id, now);
    return reply.code(201).send(payload);
  });

  fastify.post('/teams/:teamId/join', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const params = z.object({ teamId: z.string().trim().min(1) }).parse(request.params);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowIso = now.toISOString();

    const state = await loadConsolidatedHero(repo, userId, now);
    if (state.hero.teamId || (await repo.findTeamMemberByHeroId(state.hero.id))) {
      throw new HttpError(409, 'ALREADY_IN_TEAM', 'Saia do seu time atual antes de entrar em outro.');
    }

    const team = await repo.findTeamById(params.teamId);
    if (!team) {
      throw new HttpError(404, 'TEAM_NOT_FOUND', 'Time não encontrado.');
    }
    if (!team.isOpen) {
      throw new HttpError(403, 'TEAM_CLOSED', 'Este time aceita apenas jogadores convidados.');
    }

    const members = await repo.listTeamMembers(team.id);
    const bonuses = calculateTeamBonuses(team);
    if (members.length >= bonuses.maxMembers) {
      throw new HttpError(400, 'TEAM_FULL', 'Este time já atingiu o limite máximo de membros.');
    }

    await repo.addTeamMember({
      teamId: team.id,
      heroId: state.hero.id,
      role: 'membro',
      joinedAt: nowIso,
    });
    await repo.updateHero(state.hero.id, { teamId: team.id });

    await repo.createTeamMessage({
      teamId: team.id,
      heroId: state.hero.id,
      heroName: state.hero.name,
      heroRole: 'membro',
      content: `${state.hero.name} entrou no time!`,
      createdAt: nowIso,
    });

    return buildMyTeamPayload(repo, state.hero.id, now);
  });

  fastify.post('/teams/leave', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const member = await repo.findTeamMemberByHeroId(state.hero.id);
    if (!member) {
      throw new HttpError(404, 'NOT_IN_TEAM', 'Você não faz parte de um time.');
    }

    const members = await repo.listTeamMembers(member.teamId);
    const others = members.filter((m) => m.heroId !== state.hero.id);

    await repo.removeTeamMember(member.teamId, state.hero.id);
    await repo.updateHero(state.hero.id, { teamId: null });

    if (others.length === 0) {
      await repo.deleteTeam(member.teamId);
    } else if (member.role === 'lider') {
      // Transfere liderança para o comandante mais antigo ou membro mais antigo
      const successor =
        others.find((m) => m.role === 'comandante') ?? others[0]!;
      await repo.updateTeamMember(member.teamId, successor.heroId, { role: 'lider' });
      await repo.updateTeam(member.teamId, { leaderId: successor.heroId });
    }

    return { left: true };
  });

  fastify.patch('/teams/my/settings', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = settingsSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const { team } = await requireTeamOfficer(repo, state.hero.id);

    await repo.updateTeam(team.id, {
      ...(body.motto !== undefined ? { motto: body.motto } : {}),
      ...(body.isOpen !== undefined ? { isOpen: body.isOpen } : {}),
    });

    return buildMyTeamPayload(repo, state.hero.id, now);
  });

  fastify.post('/teams/my/invites', { preHandler: ctx.requireAuth }, async (request, reply) => {
    const userId = getAuthUserId(request);
    const body = inviteSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    if (!body.heroId && !body.heroName) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Informe o nome ou ID do herói.');
    }

    const state = await loadConsolidatedHero(repo, userId, now);
    const { team } = await requireTeamOfficer(repo, state.hero.id);

    const targetHero = body.heroId
      ? await repo.findHeroById(body.heroId)
      : await repo.findHeroByNameCaseInsensitive(body.heroName as string);
    if (!targetHero) {
      throw new HttpError(404, 'HERO_NOT_FOUND', 'Herói não encontrado.');
    }

    if (targetHero.teamId || (await repo.findTeamMemberByHeroId(targetHero.id))) {
      throw new HttpError(409, 'HERO_ALREADY_IN_TEAM', 'Este herói já pertence a um time.');
    }

    const existingInvites = await repo.listPendingTeamInvitesForTeam(team.id);
    if (existingInvites.some((inv) => inv.invitedHeroId === targetHero.id)) {
      throw new HttpError(409, 'INVITE_ALREADY_SENT', 'Já existe um convite pendente para este herói.');
    }

    const invite = await repo.createTeamInvite({
      teamId: team.id,
      invitedHeroId: targetHero.id,
      invitedByHeroId: state.hero.id,
      createdAt: now.toISOString(),
    });

    await repo.createHeroMessage({
      heroId: targetHero.id,
      kind: 'team_invite',
      title: `Convite do time ${team.name}!`,
      body: `${state.hero.name} convidou você para fazer parte do time ${team.name}.`,
      metadata: {
        inviteId: invite.id,
        teamId: team.id,
        teamName: team.name,
        invitedByHeroName: state.hero.name,
      },
      createdAt: now.toISOString(),
    });

    return reply.code(201).send({ invite });
  });

  fastify.post('/teams/invites/:inviteId/respond', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const params = z.object({ inviteId: z.string().trim().min(1) }).parse(request.params);
    const body = respondInviteSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowIso = now.toISOString();

    const state = await loadConsolidatedHero(repo, userId, now);
    const invite = await repo.findTeamInviteById(params.inviteId);
    if (!invite || invite.invitedHeroId !== state.hero.id) {
      throw new HttpError(404, 'INVITE_NOT_FOUND', 'Convite não encontrado.');
    }
    if (invite.status !== 'pending') {
      throw new HttpError(400, 'INVITE_NOT_PENDING', 'Este convite já foi respondido.');
    }

    if (!body.accept) {
      await repo.updateTeamInviteStatus(invite.id, 'declined');
      return { accepted: false };
    }

    if (state.hero.teamId || (await repo.findTeamMemberByHeroId(state.hero.id))) {
      throw new HttpError(409, 'ALREADY_IN_TEAM', 'Você já faz parte de um time.');
    }

    const team = await repo.findTeamById(invite.teamId);
    if (!team) {
      throw new HttpError(404, 'TEAM_NOT_FOUND', 'O time deste convite não existe mais.');
    }

    const members = await repo.listTeamMembers(team.id);
    const bonuses = calculateTeamBonuses(team);
    if (members.length >= bonuses.maxMembers) {
      throw new HttpError(400, 'TEAM_FULL', 'O time já atingiu o limite máximo de membros.');
    }

    await repo.updateTeamInviteStatus(invite.id, 'accepted');
    await repo.addTeamMember({
      teamId: team.id,
      heroId: state.hero.id,
      role: 'membro',
      joinedAt: nowIso,
    });
    await repo.updateHero(state.hero.id, { teamId: team.id });

    await repo.createTeamMessage({
      teamId: team.id,
      heroId: state.hero.id,
      heroName: state.hero.name,
      heroRole: 'membro',
      content: `${state.hero.name} aceitou o convite e entrou no time!`,
      createdAt: nowIso,
    });

    return {
      accepted: true,
      ...(await buildMyTeamPayload(repo, state.hero.id, now)),
    };
  });

  fastify.post('/teams/my/members/:heroId/role', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const params = z.object({ heroId: z.string().trim().min(1) }).parse(request.params);
    const body = changeRoleSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const actor = await repo.findTeamMemberByHeroId(state.hero.id);
    if (!actor) {
      throw new HttpError(404, 'NOT_IN_TEAM', 'Você não faz parte de um time.');
    }
    if (actor.role !== 'lider') {
      throw new HttpError(403, 'ONLY_LEADER', 'Apenas o Líder pode alterar cargos.');
    }
    if (params.heroId === state.hero.id) {
      throw new HttpError(400, 'INVALID_TARGET', 'Use outro membro para transferir a liderança.');
    }

    const target = await repo.findTeamMemberByHeroId(params.heroId);
    if (!target || target.teamId !== actor.teamId) {
      throw new HttpError(404, 'MEMBER_NOT_FOUND', 'Integrante não encontrado neste time.');
    }

    const nextRole: TeamRole = body.role;
    if (nextRole === 'lider') {
      await repo.updateTeamMember(actor.teamId, state.hero.id, { role: 'comandante' });
      await repo.updateTeamMember(actor.teamId, target.heroId, { role: 'lider' });
      await repo.updateTeam(actor.teamId, { leaderId: target.heroId });
    } else {
      await repo.updateTeamMember(actor.teamId, target.heroId, { role: nextRole });
    }

    await repo.createTeamMessage({
      teamId: actor.teamId,
      heroId: state.hero.id,
      heroName: state.hero.name,
      heroRole: nextRole === 'lider' ? 'comandante' : 'lider',
      content: `${target.heroName} agora é ${TEAM_ROLE_LABELS_PT[nextRole]}.`,
      createdAt: now.toISOString(),
    });

    return buildMyTeamPayload(repo, state.hero.id, now);
  });

  fastify.delete('/teams/my/members/:heroId', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const params = z.object({ heroId: z.string().trim().min(1) }).parse(request.params);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const { member: actor, team } = await requireTeamOfficer(repo, state.hero.id);

    if (params.heroId === state.hero.id) {
      throw new HttpError(400, 'INVALID_TARGET', 'Use a opção Sair para deixar o time.');
    }

    const target = await repo.findTeamMemberByHeroId(params.heroId);
    if (!target || target.teamId !== team.id) {
      throw new HttpError(404, 'MEMBER_NOT_FOUND', 'Integrante não encontrado neste time.');
    }

    if (!canKickMember(actor.role, target.role)) {
      throw new HttpError(
        403,
        'CANNOT_KICK_ROLE',
        'Você não tem permissão para expulsar um integrante deste cargo.',
      );
    }

    await repo.removeTeamMember(team.id, target.heroId);
    await repo.updateHero(target.heroId, { teamId: null });

    await repo.createTeamMessage({
      teamId: team.id,
      heroId: state.hero.id,
      heroName: state.hero.name,
      heroRole: actor.role,
      content: `${target.heroName} foi expulso do time.`,
      createdAt: now.toISOString(),
    });

    return buildMyTeamPayload(repo, state.hero.id, now);
  });

  fastify.post('/teams/my/donate', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = donateSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    if (body.pilas <= 0 && body.churros <= 0) {
      throw new HttpError(400, 'INVALID_DONATION', 'Informe pelo menos 1 Pila ou 1 Churro para doar.');
    }

    const state = await loadConsolidatedHero(repo, userId, now);
    const member = await repo.findTeamMemberByHeroId(state.hero.id);
    if (!member) {
      throw new HttpError(404, 'NOT_IN_TEAM', 'Você não faz parte de um time.');
    }

    if (state.hero.pilas < body.pilas) {
      throw new HttpError(400, 'INSUFFICIENT_PILAS', 'Pilas insuficientes para esta doação.');
    }
    if (state.hero.churros < body.churros) {
      throw new HttpError(400, 'INSUFFICIENT_CHURROS', 'Churros insuficientes para esta doação.');
    }

    const team = await repo.findTeamById(member.teamId);
    if (!team) {
      throw new HttpError(404, 'TEAM_NOT_FOUND', 'Time não encontrado.');
    }

    await Promise.all([
      repo.updateHero(state.hero.id, {
        pilas: state.hero.pilas - body.pilas,
        churros: state.hero.churros - body.churros,
      }),
      repo.updateTeam(team.id, {
        treasuryPilas: team.treasuryPilas + body.pilas,
        treasuryChurros: team.treasuryChurros + body.churros,
      }),
      repo.updateTeamMember(team.id, state.hero.id, {
        donatedPilas: member.donatedPilas + body.pilas,
        donatedChurros: member.donatedChurros + body.churros,
      }),
    ]);

    await recordAchievements(repo, state.hero.id, { pilas_donated: body.pilas });

    const parts: string[] = [];
    if (body.pilas > 0) parts.push(`${body.pilas} Pilas`);
    if (body.churros > 0) parts.push(`${body.churros} Churros`);
    await repo.createTeamMessage({
      teamId: team.id,
      heroId: state.hero.id,
      heroName: state.hero.name,
      heroRole: member.role,
      content: `${state.hero.name} doou ${parts.join(' e ')} para o banco do time!`,
      createdAt: now.toISOString(),
    });

    return buildMyTeamPayload(repo, state.hero.id, now);
  });

  fastify.post('/teams/my/upgrades', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const body = upgradeSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const { member, team } = await requireTeamOfficer(repo, state.hero.id);

    const upgradeType: TeamUpgradeType = body.upgradeType;
    const currentLevel = getTeamUpgradeLevel(team, upgradeType);
    const cost = getTeamUpgradeCost(upgradeType, currentLevel);
    if (cost.isMaxed) {
      throw new HttpError(400, 'UPGRADE_MAXED', 'Esta expansão já está no nível máximo.');
    }

    if (team.treasuryPilas < cost.pilas) {
      throw new HttpError(
        400,
        'INSUFFICIENT_TEAM_PILAS',
        `O banco do time precisa de ${cost.pilas} Pilas (atual: ${team.treasuryPilas}).`,
      );
    }
    if (team.treasuryChurros < cost.churros) {
      throw new HttpError(
        400,
        'INSUFFICIENT_TEAM_CHURROS',
        `O banco do time precisa de ${cost.churros} Churros (atual: ${team.treasuryChurros}).`,
      );
    }

    const patch: Parameters<typeof repo.updateTeam>[1] = {
      treasuryPilas: team.treasuryPilas - cost.pilas,
      treasuryChurros: team.treasuryChurros - cost.churros,
    };

    if (upgradeType === 'capacity') patch.upgradeCapacityLevel = currentLevel + 1;
    else if (upgradeType === 'mission_rewards') {
      patch.upgradeMissionRewardsLevel = currentLevel + 1;
    } else if (upgradeType === 'regen') patch.upgradeRegenLevel = currentLevel + 1;
    else patch.upgradeSkillsLevel = currentLevel + 1;

    await repo.updateTeam(team.id, patch);

    await repo.createTeamMessage({
      teamId: team.id,
      heroId: state.hero.id,
      heroName: state.hero.name,
      heroRole: member.role,
      content: `${state.hero.name} comprou uma expansão do time (Nível ${currentLevel + 1})!`,
      createdAt: now.toISOString(),
    });

    return buildMyTeamPayload(repo, state.hero.id, now);
  });

  fastify.get('/teams/my/chat', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const member = await repo.findTeamMemberByHeroId(state.hero.id);
    if (!member) {
      throw new HttpError(404, 'NOT_IN_TEAM', 'Você não faz parte de um time.');
    }

    const messages = await repo.listTeamMessages(member.teamId, 60);
    return { messages };
  });

  fastify.post('/teams/my/chat', { preHandler: ctx.requireAuth }, async (request, reply) => {
    const userId = getAuthUserId(request);
    const body = chatMessageSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const member = await repo.findTeamMemberByHeroId(state.hero.id);
    if (!member) {
      throw new HttpError(404, 'NOT_IN_TEAM', 'Você não faz parte de um time.');
    }

    const message = await repo.createTeamMessage({
      teamId: member.teamId,
      heroId: state.hero.id,
      heroName: state.hero.name,
      heroRole: member.role,
      content: body.content,
      createdAt: now.toISOString(),
    });

    return reply.code(201).send({ message });
  });

  fastify.post('/teams/battles/schedule', { preHandler: ctx.requireAuth }, async (request, reply) => {
    const userId = getAuthUserId(request);
    const body = scheduleBattleSchema.parse(request.body);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const nowIso = now.toISOString();

    const state = await loadConsolidatedHero(repo, userId, now);
    const { member, team: attackerTeam } = await requireTeamOfficer(repo, state.hero.id);

    if (body.defenderTeamId === attackerTeam.id) {
      throw new HttpError(400, 'INVALID_OPPONENT_TEAM', 'Você não pode agendar combate contra o próprio time.');
    }

    const defenderTeam = await repo.findTeamById(body.defenderTeamId);
    if (!defenderTeam) {
      throw new HttpError(404, 'TEAM_NOT_FOUND', 'Time adversário não encontrado.');
    }

    // Combates vencidos e ainda não resolvidos não podem ocupar a vaga
    await resolveDueTeamBattles(repo, now);
    const battles = await Promise.all(
      [attackerTeam.id, defenderTeam.id].map((id) => repo.listTeamBattlesForTeam(id, 20)),
    );
    const block = findTeamAttackBlock(attackerTeam.id, defenderTeam.id, battles.flat(), now);
    if (block) throw attackBlockedError(block, defenderTeam.name, now);

    const startsAt = new Date(now.getTime() + body.startsInMinutes * 60 * 1000).toISOString();
    const battle = await repo
      .createTeamBattle({
        attackerTeamId: attackerTeam.id,
        defenderTeamId: defenderTeam.id,
        scheduledByHeroId: state.hero.id,
        scheduledAt: nowIso,
        startsAt,
      })
      .catch((error: unknown) => {
        // Dois oficiais no mesmo instante: o índice único do banco segura o segundo
        const message = error instanceof Error ? error.message : '';
        if (message.includes('one_scheduled_attack')) {
          throw attackBlockedError({ reason: 'attack_in_progress' }, defenderTeam.name, now);
        }
        if (message.includes('one_scheduled_defense')) {
          throw attackBlockedError({ reason: 'defender_busy' }, defenderTeam.name, now);
        }
        throw error;
      });

    // Já apresenta automaticamente o oficial que agendou
    await repo.addTeamBattleParticipant({
      battleId: battle.id,
      teamId: attackerTeam.id,
      heroId: state.hero.id,
      checkedInAt: nowIso,
    });

    await repo.createTeamMessage({
      teamId: attackerTeam.id,
      heroId: state.hero.id,
      heroName: state.hero.name,
      heroRole: member.role,
      content: `Combate agendado contra "${defenderTeam.name}"! Apresentem-se antes do início.`,
      createdAt: nowIso,
    });

    await notifyScheduledBattle(repo, battle, attackerTeam, defenderTeam, state.hero.id, nowIso);

    const refreshed = await repo.findTeamBattleById(battle.id);
    return reply.code(201).send({ battle: refreshed ?? battle });
  });

  fastify.post('/teams/battles/:battleId/check-in', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const params = z.object({ battleId: z.string().trim().min(1) }).parse(request.params);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const member = await repo.findTeamMemberByHeroId(state.hero.id);
    if (!member) {
      throw new HttpError(404, 'NOT_IN_TEAM', 'Você não faz parte de um time.');
    }

    const battle = await repo.findTeamBattleById(params.battleId);
    if (!battle) {
      throw new HttpError(404, 'BATTLE_NOT_FOUND', 'Combate de time não encontrado.');
    }
    if (battle.status !== 'scheduled') {
      throw new HttpError(400, 'BATTLE_ALREADY_RESOLVED', 'Este combate já foi resolvido.');
    }
    assertNotStarted(battle, now);
    if (battle.attackerTeamId !== member.teamId && battle.defenderTeamId !== member.teamId) {
      throw new HttpError(403, 'NOT_BATTLE_TEAM', 'Seu time não participa deste combate.');
    }

    if (!isHeroEligibleForTeamBattle(member.joinedAt, battle.scheduledAt)) {
      throw new HttpError(
        403,
        'NOT_ELIGIBLE_JOINED_AFTER_SCHEDULE',
        'Você só pode participar de combates agendados depois que entrou no time.',
      );
    }

    await repo.addTeamBattleParticipant({
      battleId: battle.id,
      teamId: member.teamId,
      heroId: state.hero.id,
      checkedInAt: now.toISOString(),
    });

    const updated = await repo.findTeamBattleById(battle.id);
    return { battle: updated };
  });

  fastify.delete('/teams/battles/:battleId/check-in', { preHandler: ctx.requireAuth }, async (request) => {
    const userId = getAuthUserId(request);
    const params = z.object({ battleId: z.string().trim().min(1) }).parse(request.params);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const state = await loadConsolidatedHero(repo, userId, now);
    const battle = await repo.findTeamBattleById(params.battleId);
    if (!battle) {
      throw new HttpError(404, 'BATTLE_NOT_FOUND', 'Combate de time não encontrado.');
    }
    if (battle.status !== 'scheduled') {
      throw new HttpError(400, 'BATTLE_ALREADY_RESOLVED', 'Este combate já foi resolvido.');
    }
    assertNotStarted(battle, now);

    await repo.removeTeamBattleParticipant(battle.id, state.hero.id);
    const updated = await repo.findTeamBattleById(battle.id);
    return { battle: updated };
  });

  // Detalhe com fichas e golpes, para o replay. Só para quem é de um dos dois times.
  fastify.get('/teams/battles/:battleId', { preHandler: ctx.requireAuth }, async (request) => {
    const params = z.object({ battleId: z.string().trim().min(1) }).parse(request.params);
    const repo = ctx.getRepository();
    const now = ctx.now();
    const { hero } = await loadConsolidatedHero(repo, getAuthUserId(request), now);

    await resolveDueTeamBattles(repo, now);
    const battle = await repo.findTeamBattleById(params.battleId);
    if (!battle) {
      throw new HttpError(404, 'BATTLE_NOT_FOUND', 'Combate de time não encontrado.');
    }
    const member = await repo.findTeamMemberByHeroId(hero.id);
    const belongs =
      battle.participants.some((p) => p.heroId === hero.id) ||
      member?.teamId === battle.attackerTeamId ||
      member?.teamId === battle.defenderTeamId;
    if (!belongs) {
      throw new HttpError(403, 'NOT_BATTLE_TEAM', 'Seu time não participa deste combate.');
    }
    return { battle };
  });

  fastify.post('/teams/battles/:battleId/resolve', { preHandler: ctx.requireAuth }, async (request) => {
    const params = z.object({ battleId: z.string().trim().min(1) }).parse(request.params);
    const repo = ctx.getRepository();
    const now = ctx.now();

    const battle = await repo.findTeamBattleById(params.battleId);
    if (!battle) {
      throw new HttpError(404, 'BATTLE_NOT_FOUND', 'Combate de time não encontrado.');
    }
    if (battle.status === 'resolved') {
      return { battle };
    }

    if (now.getTime() < new Date(battle.startsAt).getTime()) {
      const remainingSeconds = Math.ceil(
        (new Date(battle.startsAt).getTime() - now.getTime()) / 1000,
      );
      throw new HttpError(
        400,
        'TEAM_BATTLE_NOT_STARTED',
        `O combate ainda não começou (faltam ${remainingSeconds}s).`,
        { remainingSeconds },
      );
    }

    await resolveDueTeamBattles(repo, now);
    const updated = await repo.findTeamBattleById(battle.id);
    return { battle: updated };
  });
};
