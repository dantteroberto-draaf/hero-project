import {
  MAX_TRAINING_ENERGY,
  STAT_KEYS,
  STAT_LABELS_PT,
  TRAINING_ENERGY_COST,
  getTrainingDurationSeconds,
  type StatKey,
} from '@hero/shared';
import { UiIcon } from '../components/UiIcon';
import { useState } from 'react';
import { resolveVisualItems } from '../components/HeroCanvas';
import { HeroOnStage } from '../components/HeroOnStage';
import { StatPixelIcon } from '../components/StatPixelIcon';
import { useCountdown } from '../hooks/useCountdown';
import { useClaimTraining, useStartTraining } from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';

interface TrainingPageProps {
  heroData: FullHeroPayload;
}

export function TrainingPage({ heroData }: TrainingPageProps) {
  const startTraining = useStartTraining();
  const claimTraining = useClaimTraining();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const { hero, activeTraining, resources } = heroData;
  const countdown = useCountdown(activeTraining?.endsAt);
  const trainingEnergy = resources.trainingEnergy.current;
  const visualItems = resolveVisualItems([...heroData.equippedItems, ...heroData.transmogItems]);

  const handleStart = (statTarget: StatKey) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    startTraining.mutate(statTarget, {
      onError: (err) => setErrorMsg(err.message),
    });
  };

  const handleClaim = () => {
    setErrorMsg(null);
    claimTraining.mutate(undefined, {
      onSuccess: (res) => {
        setSuccessMsg(
          `Treino concluído! ${STAT_LABELS_PT[res.statTarget]} subiu para ${res.newStatValue}!`,
        );
      },
      onError: (err) => setErrorMsg(err.message),
    });
  };

  return (
    <div className="flex h-full flex-col gap-2.5 low:gap-1.5 px-3 pb-[86px] xl:pb-[106px] low:pb-[74px] pt-14 xl:pt-[74px]">
      <div className="flex items-center justify-between rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 px-4 py-2 text-white low:py-1 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <UiIcon name="dumbbell" className="h-8 w-8" />
          <div>
            <h1 className="hq-title text-xl leading-none text-sky-300">Academia do Bairro</h1>
            <p className="text-[10px] xl:text-[13px] font-bold text-slate-200">
              Treino consome apenas <span className="text-sky-300">Energia de Treino</span> (zero
              Pilas!) • Renova às 00h BRT
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border-2 border-slate-950 bg-sky-300 px-3 py-1 text-xs xl:text-sm font-black text-slate-950">
          <UiIcon name="dumbbell" />
          {trainingEnergy}/{MAX_TRAINING_ENERGY}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border-2 border-red-400 bg-red-950/90 px-3 py-1 text-xs xl:text-sm font-bold text-red-100">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="rounded-lg border-2 border-emerald-400 bg-emerald-950/90 px-3 py-1 text-xs xl:text-sm font-bold text-emerald-100">
          {successMsg}
        </div>
      )}

      {activeTraining && (
        <div className="flex items-center justify-between gap-3 rounded-xl border-[2.5px] border-slate-950 bg-yellow-300/95 px-4 py-2 text-slate-950">
          <div>
            <div className="text-[9px] xl:text-xs font-black uppercase text-amber-900">
              Treino em Andamento
            </div>
            <div className="hq-title text-lg leading-tight">
              +1 {STAT_LABELS_PT[activeTraining.statTarget]}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg border-2 border-slate-950 bg-white px-3 py-0.5 font-mono text-sm font-extrabold">
              {countdown.isFinished ? 'PRONTO!' : countdown.formatted}
            </div>
            <button
              type="button"
              disabled={!countdown.isFinished || claimTraining.isPending}
              onClick={handleClaim}
              className="hq-button flex cursor-pointer items-center gap-1 bg-emerald-500 px-3 py-1 text-xs xl:text-sm text-white disabled:opacity-50"
            >
              <UiIcon name="check" />
              Concluir (+1)
            </button>
          </div>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-12 items-center gap-3">
        {/* Left 2 stats */}
        <div className="col-span-4 flex flex-col gap-2.5 low:gap-1.5">
          {STAT_KEYS.slice(0, 2).map((key) => {
            const currentValue = hero.stats[key];
            const duration = getTrainingDurationSeconds(currentValue);
            return (
              <TrainingCard
                key={key}
                statKey={key}
                label={STAT_LABELS_PT[key]}
                value={currentValue}
                duration={duration}
                disabled={
                  Boolean(activeTraining) ||
                  trainingEnergy < TRAINING_ENERGY_COST ||
                  startTraining.isPending
                }
                buttonText={
                  activeTraining
                    ? 'Em andamento'
                    : trainingEnergy < TRAINING_ENERGY_COST
                      ? 'Sem Energia de Treino'
                      : `Treinar (${TRAINING_ENERGY_COST} Energia)`
                }
                onStart={() => handleStart(key)}
              />
            );
          })}
        </div>

        {/* Center Hero */}
        <div className="col-span-4 flex h-full min-h-0 items-end justify-center pb-0.5">
          <HeroOnStage
            pet={heroData.equippedPet}
            poseId={hero.activePoseId}
            avatarConfig={hero.avatarConfig}
            visualItems={visualItems}
            className="h-full max-h-[600px] min-h-0"
          />
        </div>

        {/* Right 2 stats */}
        <div className="col-span-4 flex flex-col gap-2.5 low:gap-1.5">
          {STAT_KEYS.slice(2, 4).map((key) => {
            const currentValue = hero.stats[key];
            const duration = getTrainingDurationSeconds(currentValue);
            return (
              <TrainingCard
                key={key}
                statKey={key}
                label={STAT_LABELS_PT[key]}
                value={currentValue}
                duration={duration}
                disabled={
                  Boolean(activeTraining) ||
                  trainingEnergy < TRAINING_ENERGY_COST ||
                  startTraining.isPending
                }
                buttonText={
                  activeTraining
                    ? 'Em andamento'
                    : trainingEnergy < TRAINING_ENERGY_COST
                      ? 'Sem Energia de Treino'
                      : `Treinar (${TRAINING_ENERGY_COST} Energia)`
                }
                onStart={() => handleStart(key)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TrainingCard({
  statKey,
  label,
  value,
  duration,
  disabled,
  buttonText,
  onStart,
}: {
  statKey: StatKey;
  label: string;
  value: number;
  duration: number;
  disabled: boolean;
  buttonText: string;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 low:gap-0.5 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-3 low:px-2 low:py-1 text-white backdrop-blur-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StatPixelIcon stat={statKey} className="h-9 w-9 shrink-0 low:h-7 low:w-7 xl:h-12 xl:w-12" />
          <h2 className="hq-title text-[10px] text-yellow-300 xl:text-2xl">{label}</h2>
        </div>
        <span className="rounded-lg border-2 border-slate-950 bg-sky-300 px-2.5 py-0.5 text-base low:py-0 low:text-sm font-extrabold tabular-nums xl:text-2xl text-slate-950">
          {value}
        </span>
      </div>
      <div className="flex items-center justify-between text-[11px] low:text-[10px] xl:text-sm font-bold text-slate-300">
        <span>Duração: {duration}s</span>
        <span className="text-sky-300">Custo: {TRAINING_ENERGY_COST} Energia</span>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onStart}
        className="hq-button w-full cursor-pointer bg-sky-500 py-1.5 low:py-0.5 text-xs xl:text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {buttonText}
      </button>
    </div>
  );
}
