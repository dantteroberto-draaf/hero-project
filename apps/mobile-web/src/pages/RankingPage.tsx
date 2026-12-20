import { Trophy, UserRound } from 'lucide-react';
import { useRef } from 'react';
import { useRankings } from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';

interface RankingPageProps {
  heroData: FullHeroPayload;
  onOpenProfile: (heroId: string) => void;
}

export function RankingPage({ heroData, onOpenProfile }: RankingPageProps) {
  const { data, isLoading } = useRankings();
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
    <div className="flex h-full flex-col gap-2.5 px-3 pb-16 pt-14">
      <div className="flex items-center justify-between rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 px-4 py-2 text-white backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-yellow-300 stroke-[2.5]" />
          <div>
            <h1 className="hq-title text-xl leading-none text-violet-300">
              Ranking Geral de Heróis
            </h1>
            <p className="text-[10px] font-bold text-slate-200">
              Clique em <strong>Perfil</strong> ou toque 2x no nome do herói para visitar a base dele.
            </p>
          </div>
        </div>
        {data?.myRank && (
          <div className="rounded-full border-2 border-slate-950 bg-yellow-400 px-3 py-0.5 text-xs font-black text-slate-950">
            Sua posição: #{data.myRank}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 p-3 text-white backdrop-blur-sm">
        {isLoading ? (
          <div className="py-8 text-center text-sm font-bold text-slate-300">
            Carregando ranking...
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {data?.players.map((row) => {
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
                          <span className="rounded bg-blue-500 px-1.5 py-0.5 text-[9px] text-white">
                            VOCÊ
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[11px] font-bold text-slate-300">
                        {row.title} • Nv. {row.level}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="rounded-lg border border-violet-300/60 bg-violet-950/80 px-2.5 py-1 text-xs font-extrabold text-violet-200">
                      {row.honor} Honra
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenProfile(row.id)}
                      className="hq-button flex cursor-pointer items-center gap-1 bg-sky-400 px-2.5 py-1 text-[10px] text-slate-950"
                    >
                      <UserRound className="h-3.5 w-3.5" />
                      Perfil
                    </button>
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
