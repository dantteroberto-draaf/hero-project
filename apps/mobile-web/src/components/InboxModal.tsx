import type { CombatLog } from '@hero/shared';
import { TeamBattleViewer } from './TeamBattleViewer';
import { UiIcon } from './UiIcon';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import {
  useAttackDuel,
  useDeleteMessage,
  useInbox,
  useMarkAllMessagesRead,
  useMarkMessageRead,
  useRespondTeamInvite,
} from '../hooks/useGameData';
import { fetchDuelById, type InboxMessageDto } from '../services/api';

type InboxFilter = 'all' | 'duels' | 'team';

interface InboxModalProps {
  playerHeroId: string;
  onClose: () => void;
  onOpenProfile: (heroId: string) => void;
  onOpenCombatViewer: (data: {
    combatLog: CombatLog;
    title: string;
    badges: string[];
  }) => void;
}

export function InboxModal({
  onClose,
  onOpenProfile,
  onOpenCombatViewer,
}: InboxModalProps) {
  const { token } = useAuth();
  const { data, isLoading } = useInbox();
  const markRead = useMarkMessageRead();
  const markAllRead = useMarkAllMessagesRead();
  const deleteMsg = useDeleteMessage();
  const attackDuel = useAttackDuel();
  const respondInvite = useRespondTeamInvite();

  const [filter, setFilter] = useState<InboxFilter>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loadingReplayId, setLoadingReplayId] = useState<string | null>(null);

  const [battleReplay, setBattleReplay] = useState<{ battleId: string; teamId: string } | null>(null);
  const messages = data?.messages ?? [];
  const filtered = messages.filter((msg) => {
    if (filter === 'duels') return msg.kind === 'duel_defense';
    if (filter === 'team') return msg.kind === 'team_invite' || msg.kind === 'team_battle';
    return true;
  });

  const handleOpenReplay = async (msg: InboxMessageDto) => {
    const duelId = typeof msg.metadata.duelId === 'string' ? msg.metadata.duelId : null;
    if (!duelId || !token) return;
    setFeedback(null);
    setLoadingReplayId(msg.id);
    try {
      const res = await fetchDuelById(token, duelId);
      if (!msg.isRead) markRead.mutate(msg.id);
      const attackerName =
        typeof msg.metadata.attackerName === 'string' ? msg.metadata.attackerName : 'Rival';
      const defenderWon = Boolean(msg.metadata.defenderWon);
      onOpenCombatViewer({
        combatLog: res.duel.combatLog,
        title: `Defesa vs ${attackerName}`,
        badges: [defenderWon ? 'Defesa Vitoriosa!' : 'Base Invadida'],
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao abrir replay.',
      });
    } finally {
      setLoadingReplayId(null);
    }
  };

  const handleRevenge = (msg: InboxMessageDto) => {
    const attackerId =
      typeof msg.metadata.attackerId === 'string' ? msg.metadata.attackerId : null;
    const attackerName =
      typeof msg.metadata.attackerName === 'string' ? msg.metadata.attackerName : 'Rival';
    if (!attackerId) return;
    setFeedback(null);
    attackDuel.mutate(
      { defenderId: attackerId, isRevenge: true },
      {
        onSuccess: (res) => {
          if (!msg.isRead) markRead.mutate(msg.id);
          onOpenCombatViewer({
            combatLog: res.combatLog,
            title: `REVANCHE vs ${attackerName}!`,
            badges: [
              'REVANCHE (+25% Honra)',
              `Honra ${res.rewards.attackerHonorDelta >= 0 ? '+' : ''}${res.rewards.attackerHonorDelta}`,
              ...(res.rewards.pilasReward > 0 ? [`+${res.rewards.pilasReward} Pilas`] : []),
            ],
          });
        },
        onError: (err) => setFeedback({ type: 'err', text: err.message }),
      },
    );
  };

  const handleRespondInvite = (msg: InboxMessageDto, accept: boolean) => {
    const inviteId =
      typeof msg.metadata.inviteId === 'string' ? msg.metadata.inviteId : null;
    if (!inviteId) return;
    setFeedback(null);
    respondInvite.mutate(
      { inviteId, accept },
      {
        onSuccess: () => {
          if (!msg.isRead) markRead.mutate(msg.id);
          setFeedback({
            type: 'ok',
            text: accept ? 'Você entrou no time!' : 'Convite recusado.',
          });
        },
        onError: (err) => setFeedback({ type: 'err', text: err.message }),
      },
    );
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="hq-card flex h-[86%] max-h-[600px] w-full max-w-3xl flex-col overflow-hidden !bg-slate-950/95 text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b-[3px] border-slate-950 bg-amber-400 px-4 py-2.5 text-slate-950">
          <div className="flex items-center gap-2">
            <UiIcon name="hudMail" className="-my-2 h-10 w-10" />
            <h2 className="hq-title text-2xl leading-none">Correio do Herói</h2>
            {(data?.unreadCount ?? 0) > 0 && (
              <span className="rounded-full border-2 border-slate-950 bg-rose-500 px-2 py-0.5 text-[10px] xl:text-[13px] font-black text-white">
                {data?.unreadCount} não lida(s)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {(data?.unreadCount ?? 0) > 0 && (
              <button
                type="button"
                disabled={markAllRead.isPending}
                onClick={() => markAllRead.mutate()}
                className="hq-button flex cursor-pointer items-center gap-1 bg-white px-2.5 py-1 text-[10px] xl:text-[13px] text-slate-950"
              >
                <UiIcon name="check" />
                Marcar lidas
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
            className="hud-sprite-button flex h-8 w-8 items-center justify-center"
            >
              <UiIcon name="close" className="h-8 w-8" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-1.5 border-b border-white/10 bg-slate-900/90 px-4 py-2">
          {(
            [
              { id: 'all', label: `Todas (${messages.length})` },
              {
                id: 'duels',
                label: `Duelos (${messages.filter((m) => m.kind === 'duel_defense').length})`,
              },
              {
                id: 'team',
                label: `Time (${messages.filter((m) => m.kind === 'team_invite' || m.kind === 'team_battle').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`cursor-pointer rounded-full border-2 px-3 py-0.5 text-[10px] xl:text-[13px] font-extrabold transition-colors ${
                filter === tab.id
                  ? 'border-yellow-300 bg-yellow-400 text-slate-950'
                  : 'border-white/20 bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {feedback && (
          <div
            className={`mx-4 mt-2 rounded-lg border px-3 py-1.5 text-xs xl:text-sm font-bold ${
              feedback.type === 'ok'
                ? 'border-emerald-400 bg-emerald-950/80 text-emerald-200'
                : 'border-rose-400 bg-rose-950/80 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Messages List */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
          {isLoading ? (
            <div className="py-10 text-center text-xs xl:text-sm font-bold text-slate-300">
              Abrindo malote dos correios...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-xs xl:text-sm font-bold text-slate-400">
              Nenhuma mensagem por aqui.
            </div>
          ) : (
            filtered.map((msg) => {
              const attackerId =
                typeof msg.metadata.attackerId === 'string' ? msg.metadata.attackerId : null;
              const isInvitePending =
                msg.kind === 'team_invite' &&
                typeof msg.metadata.inviteId === 'string' &&
                (data?.pendingTeamInvites ?? []).some(
                  (inv) => inv.id === msg.metadata.inviteId,
                );

              return (
                <article
                  key={msg.id}
                  onClick={() => {
                    if (!msg.isRead) markRead.mutate(msg.id);
                  }}
                  className={`rounded-xl border-2 p-3 transition-colors ${
                    msg.isRead
                      ? 'border-white/15 bg-slate-900/70'
                      : 'border-yellow-300 bg-slate-800/95 shadow-[0_0_0_1px_rgba(253,224,71,0.35)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div
                        className="mt-0.5 h-8 w-8 shrink-0"
                      >
                        {msg.kind === 'duel_defense' ? (
                          <UiIcon name="shieldAlert" className="h-8 w-8" />
                        ) : msg.kind === 'team_invite' || msg.kind === 'team_battle' ? (
                          <UiIcon name="users" className="h-8 w-8" />
                        ) : (
                          <UiIcon name="mail" className="h-8 w-8" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {!msg.isRead && (
                            <span className="h-2 w-2 rounded-full bg-yellow-300" />
                          )}
                          <h3 className="text-xs xl:text-sm font-extrabold text-yellow-300">{msg.title}</h3>
                          <span className="text-[9px] xl:text-xs font-bold text-slate-400">
                            {formatDate(msg.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] xl:text-sm font-semibold text-slate-200">
                          {msg.body}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      title="Apagar mensagem"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteMsg.mutate(msg.id);
                      }}
                      className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <UiIcon name="trash" />
                    </button>
                  </div>

                  {/* Contextual CTAs */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-10">
                    {msg.kind === 'duel_defense' && (
                      <>
                        {typeof msg.metadata.duelId === 'string' && (
                          <button
                            type="button"
                            disabled={loadingReplayId === msg.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleOpenReplay(msg);
                            }}
                            className="hq-button cursor-pointer bg-slate-700 px-2.5 py-1 text-[10px] xl:text-[13px] text-white"
                          >
                            {loadingReplayId === msg.id ? 'Abrindo...' : 'Ver Luta'}
                          </button>
                        )}
                        {attackerId && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenProfile(attackerId);
                            }}
                            className="hq-button flex cursor-pointer items-center gap-1 bg-sky-600 px-2.5 py-1 text-[10px] xl:text-[13px] text-white"
                          >
                            <UiIcon name="user" /> Perfil
                          </button>
                        )}
                        {msg.canRevenge && (
                          <button
                            type="button"
                            disabled={attackDuel.isPending}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRevenge(msg);
                            }}
                            className="hq-button flex cursor-pointer items-center gap-1 bg-rose-500 px-2.5 py-1 text-[10px] xl:text-[13px] text-white"
                          >
                            <UiIcon name="swords" /> Revanche! (+25% Honra)
                          </button>
                        )}
                        {!msg.canRevenge && Boolean(msg.metadata.revengeUsed) && (
                          <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[9px] xl:text-xs font-black text-emerald-300">
                            Revanche realizada!
                          </span>
                        )}
                      </>
                    )}

                    {msg.kind === 'team_battle' &&
                      msg.metadata.phase === 'resolved' &&
                      typeof msg.metadata.battleId === 'string' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!msg.isRead) markRead.mutate(msg.id);
                            setBattleReplay({
                              battleId: msg.metadata.battleId as string,
                              teamId: String(msg.metadata.teamId ?? ''),
                            });
                          }}
                          className="hq-button flex cursor-pointer items-center gap-1 bg-sky-400 px-2.5 py-1 text-[10px] text-slate-950 xl:text-[13px]"
                        >
                          <UiIcon name="play" /> Ver combate
                        </button>
                      )}

                    {isInvitePending && (
                      <>
                        <button
                          type="button"
                          disabled={respondInvite.isPending}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRespondInvite(msg, true);
                          }}
                          className="hq-button cursor-pointer bg-emerald-500 px-3 py-1 text-[10px] xl:text-[13px] text-slate-950"
                        >
                          Aceitar Convite
                        </button>
                        <button
                          type="button"
                          disabled={respondInvite.isPending}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRespondInvite(msg, false);
                          }}
                          className="hq-button cursor-pointer bg-slate-700 px-3 py-1 text-[10px] xl:text-[13px] text-white"
                        >
                          Recusar
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {battleReplay && (
        <TeamBattleViewer
          battleId={battleReplay.battleId}
          myTeamId={battleReplay.teamId}
          onClose={() => setBattleReplay(null)}
        />
      )}
    </div>
  );
}
