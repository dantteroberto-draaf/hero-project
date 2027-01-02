import {
  BOOSTER_LABELS_PT,
  BOOSTER_TYPES,
  type BoosterTier,
  type BoosterType,
} from '@hero/shared';
import { ResourcePixelIcon } from '../components/ResourcePixelIcon';
import { UiIcon } from '../components/UiIcon';
import { useState } from 'react';
import { BoosterArtwork } from '../assets/boosters/boosterSprites';
import { useActivateBooster, useBoosters } from '../hooks/useGameData';

const TIER_FRAME_CLASS: Readonly<Record<BoosterTier, string>> = {
  1: 'border-slate-400/80 bg-slate-800/85',
  2: 'border-sky-400 bg-sky-950/90',
  3: 'border-yellow-400 bg-amber-950/90 shadow-[0_0_10px_rgba(250,204,21,0.45)]',
};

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
    <div className="flex h-full flex-col gap-2.5 px-3 pb-[86px] xl:pb-[106px] low:pb-[74px] pt-14 xl:pt-[74px]">
      <div className="flex items-center justify-between rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 px-4 py-2 text-white backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <UiIcon name="zap" className="h-8 w-8" />
          <div>
            <h1 className="hq-title text-xl leading-none text-yellow-300">
              Energéticos (Boosters 7 Dias)
            </h1>
            <p className="text-[10px] xl:text-[13px] font-bold text-slate-200">
              1 ativo por categoria • Tier 1 e 2 em Pilas • Tier 3 em Churros (equilíbrio anti-P2W)
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border-2 px-3 py-1 text-xs xl:text-sm font-bold ${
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
              className="flex flex-col gap-1.5 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-2.5 text-white backdrop-blur-sm"
            >
              <div className="flex items-center justify-between border-b border-white/15 pb-1.5">
                <div className="flex w-full flex-wrap items-center justify-between gap-x-2">
                  <h2 className="hq-title text-xs text-amber-300 xl:text-base">{BOOSTER_LABELS_PT[type]}</h2>
                  <div className="text-[10px] xl:text-[13px] font-bold text-slate-300">
                    {active ? `Ativo: +${active.bonusPercent}% (Tier ${active.tier})` : 'Nenhum ativo'}
                  </div>
                </div>
                {active && (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border-2 border-emerald-400 bg-emerald-950/80">
                    <BoosterArtwork
                      boosterType={type}
                      tier={active.tier}
                      className="h-8 w-8"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-2">
                {entries.map((entry) => {
                  const isActiveTier = active?.tier === entry.tier;
                  const isChurros = entry.currency === 'churros';
                  return (
                    <div
                      key={`${entry.boosterType}-${entry.tier}`}
                      className={`flex flex-1 flex-col justify-center rounded-lg border-2 p-2 ${
                        isActiveTier
                          ? 'border-emerald-400 bg-emerald-950/75'
                          : 'border-white/20 bg-slate-900/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-14 w-14 shrink-0 xl:h-[72px] xl:w-[72px] items-center justify-center rounded border-2 ${TIER_FRAME_CLASS[entry.tier]}`}
                        >
                          <BoosterArtwork
                            boosterType={entry.boosterType}
                            tier={entry.tier}
                            className="h-12 w-12 xl:h-16 xl:w-16"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-xs xl:text-sm font-extrabold text-white">
                              {entry.label}
                            </span>
                            <span className="shrink-0 rounded bg-yellow-400 px-1.5 py-0.5 text-[9px] xl:text-xs font-black text-slate-950">
                              T{entry.tier}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[10px] xl:text-[13px] text-slate-300">
                            +{entry.bonusPercent}% por {entry.durationDays} dias
                          </div>
                          <button
                            type="button"
                            disabled={activateBooster.isPending}
                            onClick={() =>
                              handleActivate(entry.boosterType, entry.tier, entry.label)
                            }
                            className="hq-button mt-1.5 flex w-full cursor-pointer items-center justify-center gap-1.5 bg-emerald-700 py-1 text-[11px] text-white disabled:opacity-60 xl:text-sm"
                          >
                            {isActiveTier ? 'Renovar' : 'Ativar'}
                            <span className="flex items-center gap-0.5">
                              <ResourcePixelIcon
                                kind={isChurros ? 'churros' : 'pilas'}
                                className="h-5 w-5 xl:h-6 xl:w-6"
                              />
                              <span
                                className={`hud-value text-sm xl:text-lg ${
                                  isChurros ? 'text-pink-200' : 'text-yellow-300'
                                }`}
                              >
                                {entry.cost.toLocaleString('pt-BR')}
                              </span>
                            </span>
                          </button>
                        </div>
                      </div>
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
