import { useState, type ReactNode } from 'react';
import { formatSecondsMmSs, useServerCountdown } from '../hooks/useCountdown';
import type {
  ActiveMissionWithTimer,
  FullHeroPayload,
  MissionClaimResponse,
  MissionTemplateDto,
} from '../services/api';
import { HeroCanvas, resolveVisualItems } from './HeroCanvas';
import { ItemArtwork, RARITY_BORDER_CLASS } from './ItemGlyph';
import { ResourcePixelIcon } from './ResourcePixelIcon';
import { UiIcon } from './UiIcon';

interface ActiveMissionPanelProps {
  heroData: FullHeroPayload;
  mission: ActiveMissionWithTimer;
  template: MissionTemplateDto | null;
  /** Momento em que `remainingSeconds` chegou da API. */
  fetchedAt: number;
  errorMsg: string | null;
  isClaiming: boolean;
  isCancelling: boolean;
  onClaim: () => void;
  onCancel: () => void;
}

/** Janela central da missão em andamento: ocupa a aba até o resgate, como no fluxo clássico. */
export function ActiveMissionPanel({
  heroData,
  mission,
  template,
  fetchedAt,
  errorMsg,
  isClaiming,
  isCancelling,
  onClaim,
  onCancel,
}: ActiveMissionPanelProps) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const { isFinished, remainingSeconds, progress } = useServerCountdown(mission, fetchedAt, 250);
  const pct = Math.floor(progress * 100);
  const isCombat = template?.type === 'combat';
  const enemy = template?.enemyConfig ?? null;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/45 px-4 pb-20 pt-14 xl:pb-28 xl:pt-20">
      <section
        aria-label="Missão em andamento"
        className="hq-card flex max-h-full w-full max-w-[640px] overflow-hidden !bg-slate-950/95 text-white xl:max-w-[860px]"
      >
        <div className="flex w-[27%] shrink-0 items-end justify-center overflow-hidden border-r-[3px] border-slate-950 bg-gradient-to-b from-sky-500/40 via-indigo-900/60 to-slate-900 px-1 pb-2">
          <HeroCanvas
            poseId={heroData.hero.activePoseId}
            avatarConfig={heroData.hero.avatarConfig}
            visualItems={resolveVisualItems([...heroData.equippedItems, ...heroData.transmogItems])}
            className="h-auto max-h-full w-full"
          />
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto p-3 xl:gap-3 xl:p-5">
          <div className="flex items-center gap-2">
            <span className="rounded bg-yellow-400 px-2 py-0.5 text-[10px] font-black uppercase text-slate-950 xl:text-sm">
              {!isFinished ? 'Missão em andamento' : isCombat ? 'Hora do combate' : 'Missão cumprida'}
            </span>
            <span
              className={`flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-black uppercase xl:text-sm ${
                isCombat ? 'bg-rose-500 text-white' : 'bg-emerald-400 text-slate-950'
              }`}
            >
              <UiIcon name={isCombat ? 'swords' : 'clock'} />
              {isCombat ? 'Combate' : 'Tempo'}
            </span>
          </div>

          <div>
            <h2 className="hq-title text-lg leading-tight text-yellow-300 xl:text-3xl">
              {template?.title ?? 'Missão secreta'}
            </h2>
            <p className="mt-1 text-xs font-semibold leading-snug text-slate-200 xl:text-lg">
              {template?.description}
            </p>
            {enemy && (
              <p className="mt-1 text-xs font-extrabold text-rose-300 xl:text-base">
                {isFinished ? 'Chegou a hora de encarar' : 'No fim do caminho espera'} {enemy.name},{' '}
                {enemy.title}.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Reward icon={<UiIcon name="xp" className="h-6 w-6 xl:h-9 xl:w-9" />} text={`${mission.rewardPreview.xp} XP`} />
            <Reward
              icon={<ResourcePixelIcon kind="pilas" className="h-6 w-6 xl:h-9 xl:w-9" />}
              text={`${mission.rewardPreview.pilas} Pilas`}
            />
            {template && (
              <Reward
                icon={<UiIcon name="gift" className="h-6 w-6 xl:h-9 xl:w-9" />}
                text={`${Math.round(template.dropChance * 100)}%+ de item`}
              />
            )}
          </div>

          <div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label="Progresso da missão"
              className="mission-track"
            >
              <div
                className={`mission-fill ${isFinished ? 'mission-fill-done' : ''}`}
                style={{ width: `${progress * 100}%` }}
              />
              <span className="hud-value absolute inset-0 flex items-center justify-center text-sm text-white xl:text-xl">
                {pct}%
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs font-extrabold xl:text-base">
              <span className="text-slate-300">
                {isFinished ? 'Só falta receber a recompensa.' : 'Você pode usar as outras abas enquanto isso.'}
              </span>
              <span className="hud-value text-base text-yellow-300 xl:text-2xl">
                {isFinished ? 'Pronta!' : formatSecondsMmSs(remainingSeconds)}
              </span>
            </div>
          </div>

          {errorMsg && (
            <div role="alert" className="rounded border-2 border-red-400 bg-red-950 px-2 py-1 text-xs font-bold text-red-100 xl:text-base">
              {errorMsg}
            </div>
          )}

          {isFinished ? (
            <button
              type="button"
              disabled={isClaiming}
              onClick={onClaim}
              className="hq-button mt-auto flex w-full cursor-pointer items-center justify-center gap-2 bg-emerald-500 py-2 text-sm text-white disabled:opacity-60 xl:py-3 xl:text-xl"
            >
              <UiIcon name={isCombat ? 'swords' : 'gift'} className="h-6 w-6 xl:h-9 xl:w-9" />
              {isClaiming ? 'Concluindo...' : isCombat ? 'Enfrentar e concluir!' : 'Concluir missão!'}
            </button>
          ) : confirmingCancel ? (
            <div className="mt-auto flex flex-wrap items-center justify-end gap-2 text-xs font-bold xl:text-base">
              <span className="mr-auto text-slate-200">A Energia gasta não volta. Desistir mesmo?</span>
              <button
                type="button"
                onClick={() => setConfirmingCancel(false)}
                className="hq-button cursor-pointer bg-white px-3 py-1 text-slate-950"
              >
                Continuar
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={onCancel}
                className="hq-button cursor-pointer bg-rose-600 px-3 py-1 text-white disabled:opacity-60"
              >
                {isCancelling ? 'Desistindo...' : 'Desistir'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingCancel(true)}
              className="mt-auto cursor-pointer self-end text-xs font-bold text-slate-400 underline underline-offset-2 hover:text-white xl:text-sm"
            >
              Cancelar missão
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function Reward({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <span className="flex items-center gap-1 text-xs font-extrabold text-[#fff3d1] xl:text-lg">
      {icon}
      {text}
    </span>
  );
}

/** Resultado de missão de tempo (a de combate abre direto a luta). */
export function MissionResultPanel({
  result,
  title,
  onClose,
}: {
  result: MissionClaimResponse;
  title: string;
  onClose: () => void;
}) {
  const drop = result.droppedItem?.template ?? null;
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/55 px-4 pb-20 pt-14 xl:pb-28 xl:pt-20">
      <section
        role="dialog"
        aria-label="Missão concluída"
        className="hq-card flex w-full max-w-sm flex-col items-center gap-3 !bg-slate-950/95 p-4 text-center text-white xl:max-w-lg xl:p-6"
      >
        <UiIcon name="trophy" className="h-12 w-12 xl:h-16 xl:w-16" />
        <div>
          <h2 className="hq-title text-xl text-yellow-300 xl:text-3xl">Missão concluída!</h2>
          <p className="mt-1 text-xs font-bold text-slate-300 xl:text-base">{title}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-4">
          <Reward icon={<UiIcon name="xp" className="h-7 w-7 xl:h-9 xl:w-9" />} text={`+${result.xpGained} XP`} />
          <Reward
            icon={<ResourcePixelIcon kind="pilas" className="h-7 w-7 xl:h-9 xl:w-9" />}
            text={`+${result.pilasGained} Pilas`}
          />
        </div>
        {result.levelsGained > 0 && (
          <div className="rounded bg-yellow-400 px-3 py-1 text-sm font-black text-slate-950 xl:text-lg">
            Subiu para o nível {result.hero.level}!
          </div>
        )}
        {drop && (
          <div className="flex items-center gap-3 text-left">
            <span className={`flex h-14 w-14 items-center justify-center rounded-lg border-2 xl:h-20 xl:w-20 ${RARITY_BORDER_CLASS[drop.rarity]}`}>
              <ItemArtwork assetKey={drop.assetKey} slot={drop.slot} className="h-12 w-12 xl:h-16 xl:w-16" />
            </span>
            <span className="text-xs font-bold text-slate-200 xl:text-base">
              Item encontrado:
              <strong className="block text-sm text-white xl:text-lg">{drop.name}</strong>
            </span>
          </div>
        )}
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="hq-button w-full cursor-pointer bg-emerald-500 py-2 text-sm text-white xl:text-lg"
        >
          Voltar ao mapa
        </button>
      </section>
    </div>
  );
}
