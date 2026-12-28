import { canManageTeam } from '@hero/shared';
import { UiIcon } from '../components/UiIcon';
import { useRef, useState } from 'react';
import { TeamEmblem } from '../components/TeamEmblem';
import { useJoinTeam, useRankings, useScheduleTeamBattle, useTeamRankings } from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';

interface RankingPageProps {
  heroData: FullHeroPayload;
  onOpenProfile: (heroId: string) => void;
}

export function RankingPage({ heroData, onOpenProfile }: RankingPageProps) {
  const [mode, setMode] = useState<'players' | 'teams'>('players');
  const { data: playersData, isLoading: loadingPlayers } = useRankings();
  const { data: teamsData, isLoading: loadingTeams } = useTeamRankings();
  const joinTeam = useJoinTeam();
  const attackTeam = useScheduleTeamBattle();
  const canAttack = canManageTeam(heroData.team?.role);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const lastTapRef = useRef<{ id: string; time: number } | null>(null);

  const handleNamePointerUp = (heroId: string, pointerType: string) => {
    if (pointerType !== 'touch') return;
    const now = Date.now();
    if (lastTapRef.current && lastTapRef.current.id === heroId && now - lastTapRef.current.time < 350) {
      onOpenProfile(heroId);
      lastTapRef.current = null;
    } else {
      lastTapRef.current = { id: heroId, time: now };
    }
  };

  return (
    <div className="flex h-full flex-col gap-2.5 px-3 pb-[86px] xl:pb-[106px] low:pb-[74px] pt-14 xl:pt-[74px]">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 px-4 py-2 text-white backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <UiIcon name="trophy" className="h-8 w-8" />
          <div>
            <h1 className="hq-title text-xl leading-none text-violet-300">
              {mode === 'players' ? 'Ranking Geral de Heróis' : 'Ranking de Times'}
            </h1>
            <p className="text-[10px] xl:text-[13px] font-bold text-slate-200">
              {mode === 'players'
                ? 'Clique em Perfil ou toque 2x no nome do herói para visitar a base dele.'
                : 'Classificação das equipes baseada na Honra conquistada nos combates.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex gap-1 rounded-full border-2 border-slate-950 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setMode('players')}
              className={`cursor-pointer rounded-full px-3 py-0.5 text-[10px] xl:text-[13px] font-black transition ${
                mode === 'players' ? 'bg-yellow-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Heróis
            </button>
            <button
              type="button"
              onClick={() => setMode('teams')}
              className={`cursor-pointer rounded-full px-3 py-0.5 text-[10px] xl:text-[13px] font-black transition ${
                mode === 'teams' ? 'bg-yellow-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Times
            </button>
          </div>

          {mode === 'players' && playersData?.myRank && (
            <div className="rounded-full border-2 border-slate-950 bg-yellow-400 px-3 py-0.5 text-xs xl:text-sm font-black text-slate-950">
              #{playersData.myRank}
            </div>
          )}
          {mode === 'teams' && teamsData?.myTeamRank && (
            <div className="rounded-full border-2 border-slate-950 bg-emerald-400 px-3 py-0.5 text-xs xl:text-sm font-black text-slate-950">
              Seu time: #{teamsData.myTeamRank}
            </div>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border-2 border-slate-950 px-3 py-1 text-center text-xs font-black xl:text-sm ${
            feedback.ok ? 'bg-emerald-400 text-slate-950' : 'bg-rose-600 text-white'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex-1 overflow-y-auto rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 p-3 text-white backdrop-blur-sm">
        {mode === 'players' ? (
          loadingPlayers ? (
            <div className="py-8 text-center text-sm font-bold text-slate-300">
              Carregando ranking...
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {playersData?.players.map((row) => {
                const isMe = row.id === heroData.hero.id;
                return (
                  <div
                    key={row.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border-2 px-3 py-2 ${
                      isMe
                        ? 'border-yellow-300 bg-yellow-400/25'
                        : 'border-white/15 bg-slate-900/80'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-slate-950 font-black text-slate-950 ${
                          row.rank === 1
                            ? 'bg-yellow-400'
                            : row.rank === 2
                              ? 'bg-slate-200'
                              : row.rank === 3
                                ? 'bg-amber-500'
                                : 'bg-slate-400'
                        }`}
                      >
                        #{row.rank}
                      </div>
                      <div className="min-w-0">
                        <div
                          onDoubleClick={() => onOpenProfile(row.id)}
                          onPointerUp={(e) => handleNamePointerUp(row.id, e.pointerType)}
                          title="Toque 2x para visitar a base do herói"
                          className="cursor-pointer truncate text-sm font-extrabold text-white underline-offset-2 hover:text-yellow-300 hover:underline"
                        >
                          {row.name}{' '}
                          {isMe && (
                            <span className="rounded bg-blue-500 px-1.5 py-0.5 text-[9px] xl:text-xs text-white">
                              VOCÊ
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[11px] xl:text-sm font-bold text-slate-300">
                          {row.title} • Nv. {row.level}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="rounded-lg border border-violet-300/60 bg-violet-950/80 px-2.5 py-1 text-xs xl:text-sm font-extrabold text-violet-200">
                        {row.honor} Honra
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenProfile(row.id)}
                        className="hq-button flex cursor-pointer items-center gap-1 bg-sky-400 px-2.5 py-1 text-[10px] xl:text-[13px] text-slate-950"
                      >
                        <UiIcon name="user" />
                        Perfil
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : loadingTeams ? (
          <div className="py-8 text-center text-sm font-bold text-slate-300">
            Carregando ranking de times...
          </div>
        ) : (teamsData?.teams.length ?? 0) === 0 ? (
          <div className="py-8 text-center text-sm font-bold text-slate-300">
            Nenhum time cadastrado ainda.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {teamsData?.teams.map((row) => {
              const isMyTeam = row.id === teamsData.myTeamId;
              const full = row.memberCount >= row.maxMembers;
              return (
                <div
                  key={row.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border-2 px-3 py-2 ${
                    isMyTeam
                      ? 'border-emerald-300 bg-emerald-400/20'
                      : 'border-white/15 bg-slate-900/80'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-slate-950 font-black text-slate-950 ${
                        row.rank === 1
                          ? 'bg-yellow-400'
                          : row.rank === 2
                            ? 'bg-slate-200'
                            : row.rank === 3
                              ? 'bg-amber-500'
                              : 'bg-slate-400'
                      }`}
                    >
                      #{row.rank}
                    </div>
                    <TeamEmblem emblem={row.emblemConfig} className="h-9 w-9" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-white">
                        {row.name}{' '}
                        {isMyTeam && (
                          <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] xl:text-xs text-slate-950">
                            SEU TIME
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[11px] xl:text-sm font-bold text-slate-300">
                        <UiIcon name="users" className="mr-1 inline h-4 w-4 xl:h-6 xl:w-6" />
                        {row.memberCount}/{row.maxMembers} membros • {row.motto || 'Sem lema'}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="rounded-lg border border-violet-300/60 bg-violet-950/80 px-2.5 py-1 text-xs xl:text-sm font-extrabold text-violet-200">
                      {row.honor} Honra
                    </div>
                    {canAttack && !isMyTeam && (
                      <button
                        type="button"
                        disabled={attackTeam.isPending}
                        onClick={() =>
                          attackTeam.mutate(
                            { defenderTeamId: row.id, startsInMinutes: 5 },
                            {
                              onSuccess: () =>
                                setFeedback({
                                  ok: true,
                                  text: `Ataque contra ${row.name} marcado para daqui a 5 minutos. Avise o time!`,
                                }),
                              onError: (e) => setFeedback({ ok: false, text: e.message }),
                            },
                          )
                        }
                        className="hq-button flex cursor-pointer items-center gap-1 bg-rose-500 px-2.5 py-1 text-[10px] text-white disabled:opacity-60 xl:text-[13px]"
                      >
                        <UiIcon name="swords" />
                        Atacar
                      </button>
                    )}
                    {!teamsData.myTeamId && (
                      <button
                        type="button"
                        disabled={!row.isOpen || full || joinTeam.isPending}
                        onClick={() =>
                          joinTeam.mutate(row.id, {
                            onSuccess: () => setFeedback({ ok: true, text: `Você entrou no time ${row.name}!` }),
                            onError: (e) => setFeedback({ ok: false, text: e.message }),
                          })
                        }
                        className={`hq-button flex items-center gap-1 px-2.5 py-1 text-[10px] xl:text-[13px] ${
                          row.isOpen && !full
                            ? 'cursor-pointer bg-emerald-400 text-slate-950'
                            : 'cursor-not-allowed bg-slate-700 text-slate-400'
                        }`}
                      >
                        {!row.isOpen ? <UiIcon name="lock" /> : null}
                        {!row.isOpen ? 'Fechado' : full ? 'Lotado' : 'Entrar'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
