import {
  TEAM_CREATION_COST_PILAS,
  TEAM_ROLE_LABELS_PT,
  canKickMember,
  canManageTeam,
  isHeroEligibleForTeamBattle,
  type TeamBattle,
  type TeamEmblemConfig,
  type TeamRole,
} from '@hero/shared';
import { UiIcon } from '../components/UiIcon';
import { useState } from 'react';
import { TeamEmblem } from '../components/TeamEmblem';
import { useCountdown } from '../hooks/useCountdown';
import {
  useBuyTeamUpgrade,
  useCancelTeamBattleCheckIn,
  useChangeTeamMemberRole,
  useCheckInTeamBattle,
  useCreateTeam,
  useDonateToTeam,
  useInviteToTeam,
  useJoinTeam,
  useKickTeamMember,
  useLeaveTeam,
  useMyTeam,
  useResolveTeamBattle,
  useRespondTeamInvite,
  useScheduleTeamBattle,
  useSendTeamChatMessage,
  useTeamsDirectory,
  useUpdateTeamSettings,
} from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';

type TeamSubTab = 'roster_chat' | 'bank_upgrades' | 'battles';

const EMBLEM_COLORS = ['#2563eb', '#dc2626', '#7c3aed', '#16a34a', '#ea580c', '#0891b2'];
const EMBLEM_ACCENTS = ['#facc15', '#38bdf8', '#f8fafc', '#4ade80', '#fb7185'];
const EMBLEM_ICONS: TeamEmblemConfig['icon'][] = ['shield', 'zap', 'trophy', 'flame', 'star'];

function BattleCard({
  battle,
  myTeamId,
  myHeroId,
  myJoinedAt,
  onCheckIn,
  onCancelCheckIn,
  onResolve,
  busy,
}: {
  battle: TeamBattle;
  myTeamId: string;
  myHeroId: string;
  myJoinedAt: string | null;
  onCheckIn: (id: string) => void;
  onCancelCheckIn: (id: string) => void;
  onResolve: (id: string) => void;
  busy: boolean;
}) {
  const countdown = useCountdown(battle.status === 'scheduled' ? battle.startsAt : null);
  const amAttacker = battle.attackerTeamId === myTeamId;
  const enemyTeamName = amAttacker ? battle.defenderTeamName : battle.attackerTeamName;
  const myCheckedIn = battle.participants.some((p) => p.heroId === myHeroId);
  const eligible = myJoinedAt ? isHeroEligibleForTeamBattle(myJoinedAt, battle.scheduledAt) : false;

  const atkParticipants = battle.participants.filter((p) => p.teamId === battle.attackerTeamId);
  const defParticipants = battle.participants.filter((p) => p.teamId === battle.defenderTeamId);
  const iWon = battle.winnerTeamId === myTeamId;
  const myHonorDelta = amAttacker ? battle.attackerHonorDelta : battle.defenderHonorDelta;

  return (
    <div className="rounded-xl border-2 border-white/15 bg-slate-900/90 p-2.5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <UiIcon name="swords" />
          <span className="text-xs xl:text-sm font-black">
            {amAttacker ? 'Ataque' : 'Defesa'} vs{' '}
            <span className="text-yellow-300">{enemyTeamName}</span>
          </span>
        </div>

        {battle.status === 'scheduled' ? (
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] xl:text-[13px] font-extrabold text-amber-300">
              {countdown.isFinished ? 'Pronto!' : `Início em ${countdown.formatted}`}
            </span>
            {eligible ? (
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] xl:text-[13px] font-extrabold text-emerald-300">
                Elegível
              </span>
            ) : (
              <span
                title="Você entrou no time depois que este combate foi agendado"
                className="rounded bg-rose-500/25 px-2 py-0.5 text-[10px] xl:text-[13px] font-extrabold text-rose-300"
              >
                Entrou após agendamento
              </span>
            )}
          </div>
        ) : (
          <span
            className={`rounded px-2 py-0.5 text-[10px] xl:text-[13px] font-black ${
              iWon ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'
            }`}
          >
            {iWon ? 'VITÓRIA' : 'DERROTA'} ({myHonorDelta >= 0 ? `+${myHonorDelta}` : myHonorDelta}{' '}
            Honra)
          </span>
        )}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 text-[10px] xl:text-[13px]">
        <div className="rounded-lg bg-slate-950/60 p-1.5">
          <div className="font-extrabold text-sky-300">
            {battle.attackerTeamName} ({atkParticipants.length})
          </div>
          <div className="truncate font-semibold text-slate-300">
            {atkParticipants.length > 0
              ? atkParticipants.map((p) => `${p.heroName} (Nv.${p.heroLevel})`).join(', ')
              : 'Ninguém apresentado'}
          </div>
        </div>
        <div className="rounded-lg bg-slate-950/60 p-1.5">
          <div className="font-extrabold text-rose-300">
            {battle.defenderTeamName} ({defParticipants.length})
          </div>
          <div className="truncate font-semibold text-slate-300">
            {defParticipants.length > 0
              ? defParticipants.map((p) => `${p.heroName} (Nv.${p.heroLevel})`).join(', ')
              : 'Ninguém apresentado'}
          </div>
        </div>
      </div>

      {battle.status === 'scheduled' ? (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-1.5">
          {countdown.isFinished && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onResolve(battle.id)}
              className="hq-button cursor-pointer bg-yellow-400 px-2.5 py-1 text-[10px] xl:text-[13px] text-slate-950"
            >
              Resolver Agora
            </button>
          )}
          {myCheckedIn ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onCancelCheckIn(battle.id)}
              className="hq-button cursor-pointer bg-slate-700 px-2.5 py-1 text-[10px] xl:text-[13px] text-white"
            >
              Cancelar Presença
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || !eligible}
              onClick={() => onCheckIn(battle.id)}
              className={`hq-button px-2.5 py-1 text-[10px] xl:text-[13px] ${
                eligible
                  ? 'cursor-pointer bg-emerald-400 text-slate-950'
                  : 'cursor-not-allowed bg-slate-700 text-slate-400'
              }`}
            >
              Apresentar-se
            </button>
          )}
        </div>
      ) : (
        battle.battleLog && (
          <div className="mt-2 space-y-1 rounded-lg bg-slate-950/70 p-2 text-[10px] xl:text-[13px]">
            <div className="font-black text-amber-300">
              {battle.battleLog.winReason === 'walkover'
                ? 'Vitória por W.O.!'
                : battle.battleLog.winReason === 'empty_defender_win'
                  ? 'Nenhum herói compareceu (defensor manteve Honra).'
                  : `${battle.battleLog.rounds.length} rodada(s) • Sobreviventes: ${battle.battleLog.attackerSurvivors} vs ${battle.battleLog.defenderSurvivors}`}
            </div>
            {battle.battleLog.rounds.slice(0, 6).map((r) => (
              <div key={r.roundNumber} className="text-slate-300">
                R{r.roundNumber}: <strong>{r.attackerHeroName}</strong> vs{' '}
                <strong>{r.defenderHeroName}</strong> → venceu{' '}
                <span className="font-extrabold text-emerald-300">{r.winnerName}</span> (
                {r.winnerRemainingHp}/{r.winnerMaxHp} HP)
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

interface TeamPageProps {
  heroData: FullHeroPayload;
  onOpenProfile: (heroId: string) => void;
}

export function TeamPage({ heroData, onOpenProfile }: TeamPageProps) {
  const { data: myTeamData, isLoading: loadingMyTeam } = useMyTeam();
  const { data: directoryData } = useTeamsDirectory();

  const createTeam = useCreateTeam();
  const joinTeam = useJoinTeam();
  const leaveTeam = useLeaveTeam();
  const updateSettings = useUpdateTeamSettings();
  const inviteToTeam = useInviteToTeam();
  const respondInvite = useRespondTeamInvite();
  const changeRole = useChangeTeamMemberRole();
  const kickMember = useKickTeamMember();
  const donateToTeam = useDonateToTeam();
  const buyUpgrade = useBuyTeamUpgrade();
  const sendChat = useSendTeamChatMessage();
  const scheduleBattle = useScheduleTeamBattle();
  const checkInBattle = useCheckInTeamBattle();
  const cancelCheckIn = useCancelTeamBattleCheckIn();
  const resolveBattle = useResolveTeamBattle();

  const [subTab, setSubTab] = useState<TeamSubTab>('roster_chat');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Create team form
  const [teamName, setTeamName] = useState('');
  const [teamMotto, setTeamMotto] = useState('');
  const [teamIsOpen, setTeamIsOpen] = useState(true);
  const [emblem, setEmblem] = useState<TeamEmblemConfig>({
    shape: 'shield',
    primaryColor: '#2563eb',
    secondaryColor: '#facc15',
    icon: 'shield',
  });

  // Inside team controls
  const [inviteName, setInviteName] = useState('');
  const [chatText, setChatText] = useState('');
  const [donatePilas, setDonatePilas] = useState('100');
  const [donateChurros, setDonateChurros] = useState('0');
  const [battleMinutes, setBattleMinutes] = useState('5');
  const [selectedOpponentTeamId, setSelectedOpponentTeamId] = useState('');

  const showOk = (text: string) => setFeedback({ kind: 'ok', text });
  const showErr = (err: unknown) =>
    setFeedback({
      kind: 'err',
      text: err instanceof Error ? err.message : 'Erro inesperado.',
    });

  if (loadingMyTeam) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="hq-card bg-slate-950/85 px-6 py-4 text-white">
          <div className="hq-title text-2xl text-yellow-300">Carregando seu time...</div>
        </div>
      </div>
    );
  }

  const team = myTeamData?.team ?? null;

  // =========================================================================
  // ESTADO SEM TIME: Criar time (1000 Pilas) + Convites + Diretório de times
  // =========================================================================
  if (!team || !myTeamData?.bonuses) {
    const myInvites = myTeamData?.myPendingInvites ?? directoryData?.pendingInvites ?? [];
    const teamsList = directoryData?.teams ?? [];
    const canAffordCreate = heroData.hero.pilas >= TEAM_CREATION_COST_PILAS;

    return (
      <div className="flex h-full flex-col gap-2.5 px-3 pb-[86px] xl:pb-[106px] pt-14 xl:pt-[74px] text-white">
        {feedback && (
          <div
            className={`flex items-center justify-between rounded-lg border-2 border-slate-950 px-3 py-1 text-xs xl:text-sm font-extrabold ${
              feedback.kind === 'ok' ? 'bg-emerald-400 text-slate-950' : 'bg-rose-500 text-white'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
              <UiIcon name="close" />
            </button>
          </div>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 md:grid-cols-2">
          {/* Esquerda: Criar Time + Convites Pendentes */}
          <div className="flex min-h-0 flex-col gap-2.5 overflow-y-auto rounded-xl border-[2.5px] border-slate-950 bg-slate-950/80 p-3 backdrop-blur-sm">
            <div>
              <h1 className="hq-title text-xl text-yellow-300">Criar Seu Próprio Time</h1>
              <p className="text-[11px] xl:text-sm font-bold text-slate-300">
                Fundar um time custa{' '}
                <strong className="text-amber-300">{TEAM_CREATION_COST_PILAS} Pilas</strong> e você
                começa como <strong className="text-sky-300">Líder</strong>.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-slate-900/80 p-2.5">
              <TeamEmblem emblem={emblem} className="h-12 w-12" />
              <div className="flex flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap gap-1">
                  {EMBLEM_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setEmblem((e) => ({ ...e, primaryColor: color }))}
                      className={`h-5 w-5 cursor-pointer rounded-full border-2 ${
                        emblem.primaryColor === color ? 'border-white scale-110' : 'border-slate-950'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {EMBLEM_ACCENTS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setEmblem((e) => ({ ...e, secondaryColor: color }))}
                      className={`h-4 w-4 cursor-pointer rounded border-2 ${
                        emblem.secondaryColor === color ? 'border-white scale-110' : 'border-slate-950'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  {EMBLEM_ICONS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setEmblem((e) => ({ ...e, icon }))}
                      className={`cursor-pointer rounded px-1.5 py-0.5 text-[9px] xl:text-xs font-black uppercase ${
                        emblem.icon === icon ? 'bg-yellow-300 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Nome do time (ex: Esquadrão do Pastel)"
                maxLength={30}
                className="w-full rounded-lg border-2 border-slate-700 bg-slate-900 px-3 py-1.5 text-xs xl:text-sm font-bold text-white outline-none focus:border-yellow-300"
              />
              <input
                type="text"
                value={teamMotto}
                onChange={(e) => setTeamMotto(e.target.value)}
                placeholder="Lema da equipe (opcional)"
                maxLength={120}
                className="w-full rounded-lg border-2 border-slate-700 bg-slate-900 px-3 py-1.5 text-xs xl:text-sm font-bold text-white outline-none focus:border-yellow-300"
              />
              <label className="flex cursor-pointer items-center gap-2 text-[11px] xl:text-sm font-bold text-slate-200">
                <input
                  type="checkbox"
                  checked={teamIsOpen}
                  onChange={(e) => setTeamIsOpen(e.target.checked)}
                />
                Time aberto (qualquer herói pode entrar sem convite)
              </label>
              <button
                type="button"
                disabled={createTeam.isPending || teamName.trim().length < 3 || !canAffordCreate}
                onClick={() =>
                  createTeam.mutate(
                    { name: teamName.trim(), motto: teamMotto.trim(), isOpen: teamIsOpen, emblemConfig: emblem },
                    {
                      onSuccess: () => showOk('Time criado com sucesso!'),
                      onError: showErr,
                    },
                  )
                }
                className={`hq-button flex w-full items-center justify-center gap-2 py-2 text-xs xl:text-sm ${
                  canAffordCreate && teamName.trim().length >= 3
                    ? 'cursor-pointer bg-yellow-400 text-slate-950'
                    : 'cursor-not-allowed bg-slate-700 text-slate-400'
                }`}
              >
                <UiIcon name="coin" />
                Criar Time ({TEAM_CREATION_COST_PILAS} Pilas)
              </button>
            </div>

            <div className="mt-1 border-t border-white/15 pt-2">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs xl:text-sm font-black text-sky-300">
                <UiIcon name="mail" /> Convites Recebidos ({myInvites.length})
              </div>
              {myInvites.length === 0 ? (
                <p className="text-[11px] xl:text-sm font-bold text-slate-400">
                  Nenhum convite pendente no momento.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {myInvites.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-sky-400/40 bg-slate-900 p-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <TeamEmblem emblem={inv.teamEmblem} className="h-8 w-8" />
                        <div className="min-w-0">
                          <div className="truncate text-xs xl:text-sm font-black">{inv.teamName}</div>
                          <div className="text-[10px] xl:text-[13px] font-bold text-slate-300">
                            Por {inv.invitedByHeroName} • {inv.teamHonor} Honra
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            respondInvite.mutate(
                              { inviteId: inv.id, accept: true },
                              { onSuccess: () => showOk('Você entrou no time!'), onError: showErr },
                            )
                          }
                          className="hq-button cursor-pointer bg-emerald-400 p-1.5 text-slate-950"
                        >
                          <UiIcon name="check" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondInvite.mutate(
                              { inviteId: inv.id, accept: false },
                              { onSuccess: () => showOk('Convite recusado.'), onError: showErr },
                            )
                          }
                          className="hq-button cursor-pointer bg-rose-500 p-1.5 text-white"
                        >
                          <UiIcon name="close" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Direita: Entrar em um Time existente */}
          <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border-[2.5px] border-slate-950 bg-slate-950/80 p-3 backdrop-blur-sm">
            <div className="mb-2 flex items-center gap-2">
              <UiIcon name="users" className="h-8 w-8" />
              <h2 className="hq-title text-xl text-emerald-300">Times Disponíveis</h2>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {teamsList.length === 0 ? (
                <div className="py-8 text-center text-xs xl:text-sm font-bold text-slate-400">
                  Nenhum time criado ainda. Seja o primeiro!
                </div>
              ) : (
                teamsList.map((entry) => {
                  const full = entry.memberCount >= entry.maxMembers;
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-lg border-2 border-white/15 bg-slate-900/90 p-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <TeamEmblem emblem={entry.emblemConfig} className="h-9 w-9" />
                        <div className="min-w-0">
                          <div className="truncate text-xs xl:text-sm font-black text-white">
                            #{entry.rank} {entry.name}
                          </div>
                          <div className="truncate text-[10px] xl:text-[13px] font-bold text-slate-300">
                            {entry.motto || 'Sem lema'}
                          </div>
                          <div className="text-[10px] xl:text-[13px] font-extrabold text-amber-300">
                            {entry.honor} Honra • {entry.memberCount}/{entry.maxMembers} membros
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!entry.isOpen || full || joinTeam.isPending}
                        onClick={() =>
                          joinTeam.mutate(entry.id, {
                            onSuccess: () => showOk(`Você entrou em ${entry.name}!`),
                            onError: showErr,
                          })
                        }
                        className={`hq-button flex shrink-0 items-center gap-1 px-2.5 py-1.5 text-[10px] xl:text-[13px] ${
                          entry.isOpen && !full
                            ? 'cursor-pointer bg-emerald-400 text-slate-950'
                            : 'cursor-not-allowed bg-slate-700 text-slate-400'
                        }`}
                      >
                        {!entry.isOpen ? (
                          <>
                            <UiIcon name="lock" /> Fechado
                          </>
                        ) : full ? (
                          'Lotado'
                        ) : (
                          'Entrar'
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ESTADO COM TIME: Header + 3 sub-abas (Membros & Chat, Banco & Expansões, Combates)
  // =========================================================================
  const bonuses = myTeamData.bonuses;
  const myRole: TeamRole = myTeamData.myRole ?? 'membro';
  const isOfficer = canManageTeam(myRole);
  const isLeader = myRole === 'lider';
  const opponentTeams = (directoryData?.teams ?? []).filter((t) => t.id !== team.id);
  const activeBattleOpponent =
    selectedOpponentTeamId || opponentTeams[0]?.id || '';

  return (
    <div className="flex h-full flex-col gap-2 px-3 pb-[86px] xl:pb-[106px] pt-14 xl:pt-[74px] text-white">
      {/* Header do Time */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/85 px-3 py-2 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <TeamEmblem emblem={team.emblemConfig} className="h-10 w-10" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="hq-title truncate text-lg leading-none text-yellow-300">
                {team.name}
              </h1>
              <span className="rounded bg-sky-500/25 px-1.5 py-0.5 text-[9px] xl:text-xs font-black uppercase text-sky-300">
                {TEAM_ROLE_LABELS_PT[myRole]}
              </span>
              {myTeamData.myTeamRank && (
                <span className="rounded bg-violet-500/30 px-1.5 py-0.5 text-[9px] xl:text-xs font-black text-violet-200">
                  #{myTeamData.myTeamRank}
                </span>
              )}
            </div>
            <p className="truncate text-[10px] xl:text-[13px] font-bold text-slate-300">
              {team.motto || 'Sem lema definido'} • {myTeamData.members.length}/{bonuses.maxMembers}{' '}
              membros
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg border border-violet-400/50 bg-violet-950/80 px-2 py-1 text-[10px] xl:text-[13px] font-black text-violet-200">
            <UiIcon name="trophy" className="mr-1 inline h-4 w-4 xl:h-6 xl:w-6" />
            {team.honor} Honra
          </span>
          <span className="rounded-lg border border-amber-400/50 bg-amber-950/80 px-2 py-1 text-[10px] xl:text-[13px] font-black text-amber-200">
            Banco: {team.treasuryPilas} Pilas • {team.treasuryChurros} Churros
          </span>
          {isOfficer && (
            <button
              type="button"
              onClick={() =>
                updateSettings.mutate(
                  { isOpen: !team.isOpen },
                  {
                    onSuccess: () =>
                      showOk(team.isOpen ? 'Time fechado (apenas convite).' : 'Time aberto!'),
                    onError: showErr,
                  },
                )
              }
              title="Alternar entrada aberta/somente convite"
              className="hq-button flex cursor-pointer items-center gap-1 bg-slate-800 px-2 py-1 text-[10px] xl:text-[13px] text-white"
            >
              {team.isOpen ? <UiIcon name="unlock" /> : <UiIcon name="lock" />}
              {team.isOpen ? 'Aberto' : 'Fechado'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Deseja realmente sair deste time?')) {
                leaveTeam.mutate(undefined, {
                  onSuccess: () => showOk('Você saiu do time.'),
                  onError: showErr,
                });
              }
            }}
            className="hq-button flex cursor-pointer items-center gap-1 bg-rose-600 px-2 py-1 text-[10px] xl:text-[13px] text-white"
          >
            <UiIcon name="logout" /> Sair
          </button>
        </div>
      </div>

      {/* Sub-abas + Feedback */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(
            [
              { id: 'roster_chat', label: 'Membros & Chat', icon: 'chat' },
              { id: 'bank_upgrades', label: 'Banco & Expansões', icon: 'coin' },
              { id: 'battles', label: 'Combates de Time', icon: 'swords' },
            ] as const
          ).map(({ id, label, icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id as TeamSubTab)}
                className={`hq-button flex cursor-pointer items-center gap-1.5 px-3 py-1 text-[11px] xl:text-sm ${
                  active ? 'bg-yellow-400 text-slate-950' : 'bg-slate-900/90 text-slate-200'
                }`}
              >
                <UiIcon name={icon} />
                {label}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-lg border-2 border-slate-950 px-2.5 py-0.5 text-[10px] xl:text-[13px] font-extrabold ${
              feedback.kind === 'ok' ? 'bg-emerald-400 text-slate-950' : 'bg-rose-500 text-white'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
              <UiIcon name="close" />
            </button>
          </div>
        )}
      </div>

      {/* CONTEÚDO: Membros & Chat */}
      {subTab === 'roster_chat' && (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 md:grid-cols-2">
          {/* Membros */}
          <div className="flex min-h-0 flex-col gap-2 overflow-hidden rounded-xl border-[2.5px] border-slate-950 bg-slate-950/80 p-2.5 backdrop-blur-sm">
            {isOfficer && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!inviteName.trim()) return;
                  inviteToTeam.mutate(
                    { heroName: inviteName.trim() },
                    {
                      onSuccess: () => {
                        setInviteName('');
                        showOk('Convite enviado!');
                      },
                      onError: showErr,
                    },
                  );
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Convidar herói pelo nome..."
                  className="flex-1 rounded-lg border-2 border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] xl:text-sm font-bold text-white outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={inviteToTeam.isPending || !inviteName.trim()}
                  className="hq-button flex cursor-pointer items-center gap-1 bg-sky-400 px-2.5 py-1 text-[10px] xl:text-[13px] text-slate-950"
                >
                  <UiIcon name="userPlus" /> Convidar
                </button>
              </form>
            )}

            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {myTeamData.members.map((m) => {
                const isMe = m.heroId === heroData.hero.id;
                const canKick = !isMe && canKickMember(myRole, m.role);
                return (
                  <div
                    key={m.heroId}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${
                      isMe ? 'border-yellow-300/70 bg-yellow-400/15' : 'border-white/10 bg-slate-900/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {m.role === 'lider' ? (
                          <UiIcon name="crown" />
                        ) : m.role === 'comandante' ? (
                          <UiIcon name="shield" />
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onOpenProfile(m.heroId)}
                          className="cursor-pointer truncate text-xs xl:text-sm font-extrabold hover:text-yellow-300 hover:underline"
                        >
                          {m.heroName}
                        </button>
                        <span className="rounded bg-slate-800 px-1 py-0.5 text-[9px] xl:text-xs font-black text-slate-300">
                          {TEAM_ROLE_LABELS_PT[m.role]}
                        </span>
                      </div>
                      <div className="text-[10px] xl:text-[13px] font-bold text-slate-400">
                        Nv. {m.heroLevel} • Doou {m.donatedPilas}P / {m.donatedChurros}C
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(m.heroId)}
                        title="Visitar perfil"
                        className="hq-button cursor-pointer bg-slate-700 p-1 text-white"
                      >
                        <UiIcon name="user" />
                      </button>
                      {isLeader && !isMe && m.role === 'membro' && (
                        <button
                          type="button"
                          title="Promover a Comandante"
                          onClick={() =>
                            changeRole.mutate(
                              { heroId: m.heroId, role: 'comandante' },
                              { onSuccess: () => showOk(`${m.heroName} promovido!`), onError: showErr },
                            )
                          }
                          className="hq-button cursor-pointer bg-sky-400 p-1 text-slate-950"
                        >
                          <UiIcon name="up" />
                        </button>
                      )}
                      {isLeader && !isMe && m.role === 'comandante' && (
                        <>
                          <button
                            type="button"
                            title="Rebaixar a Membro"
                            onClick={() =>
                              changeRole.mutate(
                                { heroId: m.heroId, role: 'membro' },
                                { onSuccess: () => showOk(`${m.heroName} rebaixado.`), onError: showErr },
                              )
                            }
                            className="hq-button cursor-pointer bg-amber-400 p-1 text-slate-950"
                          >
                            <UiIcon name="down" />
                          </button>
                          <button
                            type="button"
                            title="Passar Liderança"
                            onClick={() => {
                              if (window.confirm(`Transferir liderança para ${m.heroName}?`)) {
                                changeRole.mutate(
                                  { heroId: m.heroId, role: 'lider' },
                                  { onSuccess: () => showOk('Liderança transferida.'), onError: showErr },
                                );
                              }
                            }}
                            className="hq-button cursor-pointer bg-yellow-400 p-1 text-slate-950"
                          >
                            <UiIcon name="crown" />
                          </button>
                        </>
                      )}
                      {canKick && (
                        <button
                          type="button"
                          title="Expulsar membro"
                          onClick={() => {
                            if (window.confirm(`Expulsar ${m.heroName} do time?`)) {
                              kickMember.mutate(m.heroId, {
                                onSuccess: () => showOk(`${m.heroName} foi expulso.`),
                                onError: showErr,
                              });
                            }
                          }}
                          className="hq-button cursor-pointer bg-rose-600 p-1 text-white"
                        >
                          <UiIcon name="trash" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chat da equipe */}
          <div className="flex min-h-0 flex-col gap-2 overflow-hidden rounded-xl border-[2.5px] border-slate-950 bg-slate-950/80 p-2.5 backdrop-blur-sm">
            <div className="flex items-center gap-1.5 text-xs xl:text-sm font-black text-emerald-300">
              <UiIcon name="chat" /> Chat da Equipe
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto rounded-lg bg-slate-900/70 p-2">
              {myTeamData.messages.length === 0 ? (
                <p className="text-[11px] xl:text-sm font-bold text-slate-400">
                  Nenhuma mensagem ainda. Mande um salve!
                </p>
              ) : (
                myTeamData.messages.map((msg) => (
                  <div key={msg.id} className="rounded bg-slate-950/75 px-2 py-1 text-[11px] xl:text-sm">
                    <span className="font-black text-yellow-300">{msg.heroName}</span>{' '}
                    <span className="text-[9px] xl:text-xs font-bold text-slate-400">
                      [{TEAM_ROLE_LABELS_PT[msg.heroRole]}]
                    </span>
                    <span className="font-semibold text-slate-100">: {msg.content}</span>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                sendChat.mutate(chatText.trim(), {
                  onSuccess: () => setChatText(''),
                  onError: showErr,
                });
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                maxLength={500}
                placeholder="Digite no chat do time..."
                className="flex-1 rounded-lg border-2 border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] xl:text-sm font-bold text-white outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                disabled={sendChat.isPending || !chatText.trim()}
                className="hq-button flex cursor-pointer items-center gap-1 bg-emerald-400 px-3 py-1 text-[11px] xl:text-sm text-slate-950"
              >
                <UiIcon name="send" /> Enviar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CONTEÚDO: Banco & Expansões */}
      {subTab === 'bank_upgrades' && (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 md:grid-cols-[260px_1fr]">
          {/* Doar */}
          <div className="flex flex-col gap-2.5 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/80 p-3 backdrop-blur-sm">
            <h2 className="hq-title text-lg text-amber-300">Doar para o Banco</h2>
            <p className="text-[10px] xl:text-[13px] font-bold text-slate-300">
              Seus recursos: <strong>{heroData.hero.pilas} Pilas</strong> e{' '}
              <strong>{heroData.hero.churros} Churros</strong>.
            </p>
            <div className="space-y-1.5">
              <label className="block text-[10px] xl:text-[13px] font-extrabold text-slate-200">Pilas</label>
              <input
                type="number"
                min={0}
                value={donatePilas}
                onChange={(e) => setDonatePilas(e.target.value)}
                className="w-full rounded-lg border-2 border-slate-700 bg-slate-900 px-2.5 py-1 text-xs xl:text-sm font-bold text-white"
              />
              <label className="block text-[10px] xl:text-[13px] font-extrabold text-slate-200">Churros</label>
              <input
                type="number"
                min={0}
                value={donateChurros}
                onChange={(e) => setDonateChurros(e.target.value)}
                className="w-full rounded-lg border-2 border-slate-700 bg-slate-900 px-2.5 py-1 text-xs xl:text-sm font-bold text-white"
              />
              <button
                type="button"
                disabled={donateToTeam.isPending}
                onClick={() =>
                  donateToTeam.mutate(
                    {
                      pilas: Math.max(0, Number.parseInt(donatePilas, 10) || 0),
                      churros: Math.max(0, Number.parseInt(donateChurros, 10) || 0),
                    },
                    {
                      onSuccess: () => showOk('Doação registrada no banco do time!'),
                      onError: showErr,
                    },
                  )
                }
                className="hq-button mt-1 w-full cursor-pointer bg-amber-400 py-1.5 text-xs xl:text-sm text-slate-950"
              >
                Confirmar Doação
              </button>
            </div>
            {!isOfficer && (
              <div className="rounded-lg border border-amber-400/30 bg-amber-950/40 p-2 text-[10px] xl:text-[13px] font-bold text-amber-200">
                Somente <strong>Líder</strong> e <strong>Comandantes</strong> podem comprar
                expansões usando o banco.
              </div>
            )}
          </div>

          {/* 4 Expansões */}
          <div className="grid grid-cols-1 gap-2 overflow-y-auto rounded-xl border-[2.5px] border-slate-950 bg-slate-950/80 p-3 backdrop-blur-sm sm:grid-cols-2">
            {myTeamData.upgrades.map((up) => {
              const canAfford =
                team.treasuryPilas >= up.costPilas && team.treasuryChurros >= up.costChurros;
              return (
                <div
                  key={up.type}
                  className="flex flex-col justify-between gap-2 rounded-xl border-2 border-white/15 bg-slate-900/90 p-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs xl:text-sm font-black text-yellow-300">{up.label}</div>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] xl:text-xs font-black text-sky-300">
                        Nv. {up.currentLevel}/{up.maxLevel}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] xl:text-[13px] font-semibold text-slate-300">
                      {up.description}
                    </p>
                    <div className="mt-1.5 text-[11px] xl:text-sm font-extrabold text-emerald-300">
                      Atual: {up.currentBonusValue}
                      {up.unitLabel === '%' ? '%' : ` ${up.unitLabel}`}
                      {!up.isMaxed && (
                        <span className="text-slate-400">
                          {' '}
                          → Próximo: {up.nextBonusValue}
                          {up.unitLabel === '%' ? '%' : ` ${up.unitLabel}`}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!isOfficer || up.isMaxed || !canAfford || buyUpgrade.isPending}
                    onClick={() =>
                      buyUpgrade.mutate(up.type, {
                        onSuccess: () => showOk(`${up.label} expandida!`),
                        onError: showErr,
                      })
                    }
                    className={`hq-button w-full py-1.5 text-[10px] xl:text-[13px] ${
                      isOfficer && !up.isMaxed && canAfford
                        ? 'cursor-pointer bg-emerald-400 text-slate-950'
                        : 'cursor-not-allowed bg-slate-700 text-slate-400'
                    }`}
                  >
                    {up.isMaxed
                      ? 'Nível Máximo'
                      : !isOfficer
                        ? 'Apenas Líder / Comandante'
                        : `Expandir (${up.costPilas}P + ${up.costChurros}C)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CONTEÚDO: Combates de Time */}
      {subTab === 'battles' && (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden rounded-xl border-[2.5px] border-slate-950 bg-slate-950/80 p-3 backdrop-blur-sm">
          {isOfficer && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-950/40 p-2">
              <span className="text-[11px] xl:text-sm font-black text-rose-200">Agendar Combate:</span>
              <select
                value={activeBattleOpponent}
                onChange={(e) => setSelectedOpponentTeamId(e.target.value)}
                className="rounded-lg border-2 border-slate-700 bg-slate-900 px-2 py-1 text-[11px] xl:text-sm font-bold text-white"
              >
                {opponentTeams.length === 0 ? (
                  <option value="">Sem times rivais</option>
                ) : (
                  opponentTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.honor} Honra)
                    </option>
                  ))
                )}
              </select>
              <select
                value={battleMinutes}
                onChange={(e) => setBattleMinutes(e.target.value)}
                className="rounded-lg border-2 border-slate-700 bg-slate-900 px-2 py-1 text-[11px] xl:text-sm font-bold text-white"
              >
                <option value="1">Em 1 min</option>
                <option value="5">Em 5 min</option>
                <option value="10">Em 10 min</option>
                <option value="30">Em 30 min</option>
              </select>
              <button
                type="button"
                disabled={!activeBattleOpponent || scheduleBattle.isPending}
                onClick={() =>
                  scheduleBattle.mutate(
                    {
                      defenderTeamId: activeBattleOpponent,
                      startsInMinutes: Number.parseInt(battleMinutes, 10) || 5,
                    },
                    {
                      onSuccess: () => showOk('Combate agendado! Avise a equipe para se apresentar.'),
                      onError: showErr,
                    },
                  )
                }
                className="hq-button cursor-pointer bg-rose-500 px-3 py-1 text-[10px] xl:text-[13px] text-white"
              >
                Desafiar Time
              </button>
            </div>
          )}

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {myTeamData.battles.length === 0 ? (
              <div className="py-8 text-center text-xs xl:text-sm font-bold text-slate-400">
                Nenhum combate agendado ou realizado ainda.
              </div>
            ) : (
              myTeamData.battles.map((b) => (
                <BattleCard
                  key={b.id}
                  battle={b}
                  myTeamId={team.id}
                  myHeroId={heroData.hero.id}
                  myJoinedAt={myTeamData.myJoinedAt}
                  busy={
                    checkInBattle.isPending || cancelCheckIn.isPending || resolveBattle.isPending
                  }
                  onCheckIn={(id) =>
                    checkInBattle.mutate(id, {
                      onSuccess: () => showOk('Você se apresentou para o combate!'),
                      onError: showErr,
                    })
                  }
                  onCancelCheckIn={(id) =>
                    cancelCheckIn.mutate(id, {
                      onSuccess: () => showOk('Apresentação cancelada.'),
                      onError: showErr,
                    })
                  }
                  onResolve={(id) =>
                    resolveBattle.mutate(id, {
                      onSuccess: () => showOk('Combate resolvido!'),
                      onError: showErr,
                    })
                  }
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
