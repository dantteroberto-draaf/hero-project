import { UiIcon } from './UiIcon';
import { useState } from 'react';
import {
  useClaimPatrolBonus,
  useClaimPatrolTask,
  usePatrol,
} from '../hooks/useGameData';

interface DailyPatrolModalProps {
  onClose: () => void;
}

export function DailyPatrolModal({ onClose }: DailyPatrolModalProps) {
  const { data: patrol, isLoading } = usePatrol();
  const claimTask = useClaimPatrolTask();
  const claimBonus = useClaimPatrolBonus();
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="hq-card flex max-h-[94%] w-full max-w-2xl flex-col overflow-hidden !bg-slate-950/95 text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b-[3px] border-slate-950 bg-emerald-400 px-4 py-2.5 text-slate-950">
          <div className="flex items-center gap-2">
            <UiIcon name="hudCalendar" className="-my-2 h-10 w-10" />
            <h2 className="hq-title text-2xl leading-none">Patrulha do Dia</h2>
            {patrol && (
              <span className="rounded-full border-2 border-slate-950 bg-white/90 px-2 py-0.5 text-[10px] xl:text-[13px] font-black">
                {patrol.dateBrt}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="hud-sprite-button flex h-8 w-8 items-center justify-center"
          >
            <UiIcon name="close" className="h-8 w-8" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {isLoading || !patrol ? (
            <div className="py-10 text-center text-xs xl:text-sm font-bold text-slate-300">
              Conferindo prancheta da patrulha...
            </div>
          ) : (
            <>
              {/* Streak Banner */}
              <div className="flex items-center justify-between rounded-xl border-2 border-amber-400/70 bg-gradient-to-r from-amber-950/80 to-orange-950/80 px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                  <UiIcon name="flame" className="h-8 w-8" />
                  <div>
                    <div className="hq-title text-lg leading-tight text-yellow-300">
                      Ofensiva: {patrol.streak} dia(s) seguido(s)
                    </div>
                    <div className="text-[10px] xl:text-[13px] font-bold text-amber-200">
                      Recorde pessoal: {patrol.bestStreak} dia(s) • Cada dia aumenta o bônus de Pilas!
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border border-yellow-300/60 bg-slate-950/60 px-2.5 py-1 text-center">
                  <div className="text-[9px] xl:text-xs font-bold uppercase text-amber-200">Bônus Reset</div>
                  <div className="text-[11px] xl:text-sm font-black text-yellow-300">00h BRT</div>
                </div>
              </div>

              {feedback && (
                <div
                  className={`rounded-lg border px-3 py-1.5 text-xs xl:text-sm font-bold ${
                    feedback.type === 'ok'
                      ? 'border-emerald-400 bg-emerald-950/80 text-emerald-200'
                      : 'border-rose-400 bg-rose-950/80 text-rose-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* 3 Tasks */}
              <div className="space-y-2">
                {patrol.tasks.map((task) => {
                  const pct = Math.min(100, Math.round((task.current / task.target) * 100));
                  return (
                    <div
                      key={task.type}
                      className={`flex items-center justify-between gap-3 rounded-xl border-2 p-3 ${
                        task.claimed
                          ? 'border-emerald-500/40 bg-emerald-950/35'
                          : task.canClaim
                            ? 'border-yellow-300 bg-slate-800/95'
                            : 'border-white/15 bg-slate-900/80'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-white">{task.label}</span>
                          {task.claimed && (
                            <span className="flex items-center gap-0.5 rounded bg-emerald-500/25 px-1.5 py-0.5 text-[9px] xl:text-xs font-black text-emerald-300">
                              <UiIcon name="check" /> Resgatada
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-x-3">
                          <div className="text-[11px] xl:text-sm font-semibold text-slate-300">
                            {task.description}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] xl:text-[13px] font-extrabold text-slate-200">
                            <span className="flex items-center gap-0.5 text-yellow-300">
                              <UiIcon name="coin" /> +{task.rewardPilas} Pilas
                            </span>
                            <span className="flex items-center gap-0.5 text-sky-300">
                              <UiIcon name="xp" /> +{task.rewardXp} XP
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-0.5">
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-slate-950 bg-slate-800">
                            <div
                              className={`h-full transition-all ${
                                task.current >= task.target ? 'bg-emerald-400' : 'bg-sky-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] xl:text-sm font-extrabold text-yellow-300">
                            {task.current}/{task.target}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {task.claimed ? (
                          <div className="rounded-lg border border-emerald-500/50 bg-emerald-900/40 px-3 py-1.5 text-[10px] xl:text-[13px] font-black text-emerald-200">
                            OK!
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!task.canClaim || claimTask.isPending}
                            onClick={() => {
                              setFeedback(null);
                              claimTask.mutate(task.type, {
                                onSuccess: (res) =>
                                  setFeedback({
                                    type: 'ok',
                                    text: `Resgatado: +${res.pilasGained} Pilas e +${res.xpGained} XP!`,
                                  }),
                                onError: (err) =>
                                  setFeedback({ type: 'err', text: err.message }),
                              });
                            }}
                            className={`hq-button px-3 py-1.5 text-[11px] xl:text-sm ${
                              task.canClaim
                                ? 'cursor-pointer bg-yellow-400 text-slate-950'
                                : 'cursor-not-allowed bg-slate-700 text-slate-400 opacity-70'
                            }`}
                          >
                            Resgatar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bonus Pack */}
              <div
                className={`flex items-center justify-between gap-3 rounded-xl border-[2.5px] p-3.5 ${
                  patrol.bonusClaimed
                    ? 'border-emerald-500/50 bg-emerald-950/40'
                    : patrol.canClaimBonus
                      ? 'border-yellow-300 bg-gradient-to-r from-purple-900/90 to-pink-900/90'
                      : 'border-white/20 bg-slate-900/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <UiIcon name="hudGift" className="h-10 w-10" />
                  <div>
                    <div className="hq-title text-xl leading-none text-yellow-300">
                      Pacote Bônus da Patrulha
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] xl:text-sm font-extrabold">
                      <span className="flex items-center gap-0.5 text-yellow-200">
                        <UiIcon name="coin" /> +{patrol.bonusPilas} Pilas
                      </span>
                      <span className="flex items-center gap-0.5 text-pink-200">
                        <UiIcon name="churro" /> +{patrol.bonusChurros} Churros
                      </span>
                      <span className="flex items-center gap-0.5 text-sky-200">
                        <UiIcon name="xp" /> +{patrol.bonusXp} XP
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] xl:text-[13px] font-bold text-slate-300">
                      {patrol.allTasksCompleted
                        ? patrol.bonusClaimed
                          ? 'Bônus de hoje já garantido! Volte amanhã para manter a ofensiva.'
                          : 'Tudo pronto! Resgate seu pacote diário com Churros grátis!'
                        : 'Conclua as 3 tarefas acima para liberar o pacote bônus.'}
                    </div>
                  </div>
                </div>

                {patrol.bonusClaimed ? (
                  <span className="rounded-lg border border-emerald-400 bg-emerald-900/60 px-3 py-1.5 text-[10px] xl:text-[13px] font-black text-emerald-200">
                    Resgatado!
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!patrol.canClaimBonus || claimBonus.isPending}
                    onClick={() => {
                      setFeedback(null);
                      claimBonus.mutate(undefined, {
                        onSuccess: (res) =>
                          setFeedback({
                            type: 'ok',
                            text: `Pacote Bônus! +${res.pilasGained} Pilas, +${res.churrosGained} Churros, +${res.xpGained} XP! (Ofensiva: ${res.streak}d)`,
                          }),
                        onError: (err) => setFeedback({ type: 'err', text: err.message }),
                      });
                    }}
                    className={`hq-button shrink-0 px-4 py-2 text-xs xl:text-sm ${
                      patrol.canClaimBonus
                        ? 'cursor-pointer bg-yellow-400 text-slate-950 animate-pulse'
                        : 'cursor-not-allowed bg-slate-700 text-slate-400 opacity-70'
                    }`}
                  >
                    Resgatar Bônus
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
