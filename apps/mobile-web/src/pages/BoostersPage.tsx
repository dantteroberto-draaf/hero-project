import {
  BOOSTER_LABELS_PT,
  BOOSTER_TYPES,
  type BoosterTier,
  type BoosterType,
} from '@hero/shared';
import { Coins, Cookie, Zap } from 'lucide-react';
import { useState } from 'react';
import { useActivateBooster, useBoosters } from '../hooks/useGameData';

export function BoostersPage() {
  const { data: boostersData } = useBoosters();
  const activateBooster = useActivateBooster();
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleActivate = (boosterType: BoosterType, tier: BoosterTier, label: string) => {
    setFeedback(null);
    activateBooster.mutate(
      { boosterType, tier },
      {
        onSuccess: () => setFeedback({ type: 'ok', text: `${label} ativado por 7 dias!` }),
        onError: (err) => setFeedback({ type: 'err', text: err.message }),
      },
    );
  };

  return (
    <div className="flex h-full flex-col gap-2.5 px-3 pb-16 pt-14">
      <div className="flex items-center justify-between rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 px-4 py-2 text-white backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 fill-yellow-300 text-yellow-300" />
          <div>
            <h1 className="hq-title text-xl leading-none text-yellow-300">
              Energéticos (Boosters 7 Dias)
            </h1>
            <p className="text-[10px] font-bold text-slate-200">
              1 ativo por categoria • Tier 1 e 2 em Pilas • Tier 3 em Churros (equilíbrio anti-P2W)
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border-2 px-3 py-1 text-xs font-bold ${
            feedback.type === 'ok'
              ? 'border-emerald-400 bg-emerald-950/90 text-emerald-100'
              : 'border-red-400 bg-red-950/90 text-red-100'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-3 gap-3 overflow-y-auto pr-0.5">
        {BOOSTER_TYPES.map((type) => {
          const entries = (boostersData?.catalog ?? []).filter((e) => e.boosterType === type);
          const active = boostersData?.active.find((b) => b.boosterType === type);
          return (
            <section
              key={type}
              className="flex flex-col gap-2 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-3 text-white backdrop-blur-sm"
            >
              <div className="border-b border-white/15 pb-1.5">
                <h2 className="hq-title text-xl text-amber-300">{BOOSTER_LABELS_PT[type]}</h2>
                <div className="text-[10px] font-bold text-slate-300">
                  {active ? `Ativo: +${active.bonusPercent}% (Tier ${active.tier})` : 'Nenhum ativo'}
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2">
                {entries.map((entry) => {
                  const isActiveTier = active?.tier === entry.tier;
                  const isChurros = entry.currency === 'churros';
                  return (
                    <div
                      key={`${entry.boosterType}-${entry.tier}`}
                      className={`flex flex-1 flex-col justify-between rounded-lg border-2 p-2.5 ${
                        isActiveTier
                          ? 'border-emerald-400 bg-emerald-950/75'
                          : 'border-white/20 bg-slate-900/80'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-white">{entry.label}</span>
                          <span className="rounded bg-yellow-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                            T{entry.tier}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-300">
                          +{entry.bonusPercent}% por {entry.durationDays} dias
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={activateBooster.isPending}
                        onClick={() => handleActivate(entry.boosterType, entry.tier, entry.label)}
                        className={`hq-button mt-2 flex w-full cursor-pointer items-center justify-center gap-1 py-1.5 text-[11px] text-slate-950 disabled:opacity-60 ${
                          isChurros ? 'bg-pink-400' : 'bg-yellow-300'
                        }`}
                      >
                        {isChurros ? <Cookie className="h-3.5 w-3.5" /> : <Coins className="h-3.5 w-3.5" />}
                        {isActiveTier ? 'Renovar' : 'Ativar'} ({entry.cost})
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
