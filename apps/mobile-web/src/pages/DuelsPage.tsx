import {
  MAX_DAILY_COURAGE_REFILLS,
  getDailyRefillCost,
  type CombatLog,
} from '@hero/shared';
import { UiIcon } from '../components/UiIcon';
import { useRef, useState } from 'react';
import { CombatViewer } from '../components/CombatViewer';
import { resolveVisualItems } from '../components/HeroCanvas';
import { HeroOnStage } from '../components/HeroOnStage';
import {
  useAttackDuel,
  useDuelsOpponents,
  useRefillResource,
} from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';

interface DuelsPageProps {
  heroData: FullHeroPayload;
  onOpenProfile: (heroId: string) => void;
}

export function DuelsPage({ heroData, onOpenProfile }: DuelsPageProps) {
  const { data, isLoading } = useDuelsOpponents();
  const attackDuel = useAttackDuel();
  const refillResource = useRefillResource();

  const [viewerData, setViewerData] = useState<{
    combatLog: CombatLog;
    title: string;
    badges: string[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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

  const refillCost = getDailyRefillCost(
    heroData.hero.level,
    heroData.hero.dailyCourageRefills,
  );
  const remainingRefills = Math.max(
    0,
    MAX_DAILY_COURAGE_REFILLS - heroData.hero.dailyCourageRefills,
  );

  const courage = data?.courage ?? heroData.resources.courage.current;
  const courageCost = data?.courageCost ?? 20;
  const visualItems = resolveVisualItems([...heroData.equippedItems, ...heroData.transmogItems]);

  const handleAttack = (defenderId: string, isRevenge = false) => {
    setErrorMsg(null);
    attackDuel.mutate(
      { defenderId, isRevenge },
      {
        onSuccess: (res) => {
          setViewerData({
            combatLog: res.combatLog,
            title: isRevenge ? 'Duelo de Revanche (+25%)!' : 'Arena PvP!',
            badges: [
              `Honra ${res.rewards.attackerHonorDelta >= 0 ? '+' : ''}${res.rewards.attackerHonorDelta}`,
              ...(res.rewards.pilasReward > 0 ? [`+${res.rewards.pilasReward} Pilas`] : []),
            ],
          });
        },
        onError: (err) => setErrorMsg(err.message),
      },
    );
  };

  return (
    <div className="flex h-full flex-col gap-2 px-3 pb-[86px] xl:pb-[106px] low:pb-[74px] pt-14 xl:pt-[74px]">
      <div className="flex flex-wrap items-center justify-between gap-2 low:flex-nowrap rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 px-3 py-2 low:py-1 text-white backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <UiIcon name="swords" className="h-8 w-8" />
          <div>
            <h1 className="hq-title text-xl leading-none text-rose-300">Arena de Duelos PvP</h1>
            <p className="text-[10px] xl:text-[13px] font-bold text-slate-200">
              Coragem: {courage}/{data?.maxCourage ?? 100} • Custo: {courageCost} • Recargas:{' '}
              {remainingRefills}/2 • Toque 2x no nome ou em <strong>Perfil</strong>.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={refillResource.isPending || remainingRefills <= 0}
          onClick={() => {
            setErrorMsg(null);
            refillResource.mutate('courage', { onError: (e) => setErrorMsg(e.message) });
          }}
          className="hq-button flex shrink-0 cursor-pointer items-center gap-1 bg-yellow-400 px-3 py-1 text-[11px] xl:text-sm text-slate-950 disabled:opacity-50"
        >
          <UiIcon name="shield" />
          Recarregar Coragem ({refillCost} Pilas)
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-lg border-2 border-red-400 bg-red-950/90 px-3 py-1 text-xs xl:text-sm font-bold text-red-100">
          {errorMsg}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-12 items-stretch gap-2.5">
        <section className="col-span-4 flex min-h-0 flex-col rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-2.5 text-white backdrop-blur-sm">
          <h2 className="hq-title mb-2 text-lg text-yellow-300 low:mb-1 low:text-sm">Oponentes</h2>
          <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
            {isLoading && (
              <div className="py-4 text-center text-xs xl:text-sm font-bold text-slate-300">
                Buscando rivais...
              </div>
            )}
            {data?.opponents.map((opp) => (
              <div
                key={opp.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-slate-900/85 px-2.5 py-2"
              >
                <div className="min-w-0">
                  <div
                    onDoubleClick={() => onOpenProfile(opp.id)}
                    onPointerUp={(e) => handleNamePointerUp(opp.id, e.pointerType)}
                    title="Toque 2x para visitar a base do herói"
                    className="cursor-pointer truncate text-xs xl:text-sm font-extrabold text-white hover:text-yellow-300 hover:underline"
                  >
                    {opp.name}{' '}
                    <span className="rounded bg-yellow-400 px-1 text-[9px] xl:text-xs text-slate-950">
                      Nv.{opp.level}
                    </span>
                  </div>
                  <div className="truncate text-[10px] xl:text-[13px] text-slate-300">{opp.honor} Honra</div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(opp.id)}
                    title="Ver perfil"
                    className="hq-button cursor-pointer bg-sky-400 p-1 text-slate-950"
                  >
                    <UiIcon name="user" />
                  </button>
                  <button
                    type="button"
                    disabled={courage < courageCost || attackDuel.isPending}
                    onClick={() => handleAttack(opp.id, false)}
                    className="hq-button cursor-pointer bg-rose-500 px-2 py-1 text-[10px] xl:text-[13px] text-white disabled:opacity-50"
                  >
                    Desafiar!
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="col-span-4 flex h-full min-h-0 items-end justify-center pb-0.5">
          <HeroOnStage
            pet={heroData.equippedPet}
            poseId={heroData.hero.activePoseId}
            avatarConfig={heroData.hero.avatarConfig}
            visualItems={visualItems}
            className="h-full max-h-[600px] min-h-0"
          />
        </div>

        <section className="col-span-4 flex min-h-0 flex-col rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-2.5 text-white backdrop-blur-sm">
          <h2 className="hq-title mb-2 text-lg text-yellow-300 low:mb-1 low:text-sm">Histórico Recente</h2>
          <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
            {data?.recentDuels.map((duel) => {
              const iWon = duel.winnerId === heroData.hero.id;
              const isDefenderLoss =
                duel.defenderId === heroData.hero.id &&
                !iWon &&
                duel.revengeExpiresAt !== null &&
                new Date(duel.revengeExpiresAt).getTime() > Date.now();
              const rivalId =
                duel.attackerId === heroData.hero.id ? duel.defenderId : duel.attackerId;
              const rivalName =
                duel.attackerId === heroData.hero.id
                  ? duel.combatLog.defender.name
                  : duel.combatLog.attacker.name;

              return (
                <div
                  key={duel.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 low:flex-col low:items-stretch low:gap-1 ${
                    iWon
                      ? 'border-emerald-400/50 bg-emerald-950/70'
                      : 'border-rose-400/50 bg-rose-950/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      onDoubleClick={() => onOpenProfile(rivalId)}
                      onPointerUp={(e) => handleNamePointerUp(rivalId, e.pointerType)}
                      title="Toque 2x para visitar a base do herói"
                      className="cursor-pointer truncate text-[11px] xl:text-sm font-extrabold hover:text-yellow-300 hover:underline"
                    >
                      {iWon ? 'Vitória' : 'Derrota'} vs {rivalName}
                    </div>
                    <div className="text-[9px] xl:text-xs text-slate-300">
                      {duel.combatLog.totalTurns} turnos
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(rivalId)}
                      title="Ver perfil"
                      className="hq-button cursor-pointer bg-sky-400 p-1 text-slate-950"
                    >
                      <UiIcon name="user" />
                    </button>
                    {isDefenderLoss && (
                      <button
                        type="button"
                        disabled={courage < courageCost || attackDuel.isPending}
                        onClick={() => handleAttack(duel.attackerId, true)}
                        className="hq-button cursor-pointer bg-purple-600 px-2 py-0.5 text-[9px] xl:text-xs text-white disabled:opacity-50"
                      >
                        Revanche
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setViewerData({
                          combatLog: duel.combatLog,
                          title: `Replay vs ${rivalName}`,
                          badges: [],
                        })
                      }
                      className="hq-button flex cursor-pointer items-center gap-0.5 bg-white px-2 py-0.5 text-[9px] xl:text-xs text-slate-900"
                    >
                      <UiIcon name="eye" /> Rever
                    </button>
                  </div>
                </div>
              );
            })}
            {!isLoading && (data?.recentDuels.length ?? 0) === 0 && (
              <div className="py-6 text-center text-xs xl:text-sm font-bold text-slate-400">
                Nenhum duelo ainda.
              </div>
            )}
          </div>
        </section>
      </div>

      {viewerData && (
        <CombatViewer
          combatLog={viewerData.combatLog}
          playerHeroId={heroData.hero.id}
          title={viewerData.title}
          summaryBadges={viewerData.badges}
          onClose={() => setViewerData(null)}
        />
      )}
    </div>
  );
}
