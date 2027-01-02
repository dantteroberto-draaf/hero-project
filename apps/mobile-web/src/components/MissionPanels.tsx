import { getMissionEnemyVisual } from '@hero/shared';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { formatSecondsMmSs, useServerCountdown } from '../hooks/useCountdown';
import type {
  ActiveMissionWithTimer,
  FullHeroPayload,
  MissionClaimResponse,
  MissionTemplateDto,
} from '../services/api';
import { visualSnapshotToCanvasProps } from './CombatViewer';
import { HeroCanvas, resolveVisualItems } from './HeroCanvas';
import { ItemArtwork, RARITY_BORDER_CLASS } from './ItemGlyph';
import { ResourcePixelIcon } from './ResourcePixelIcon';
import { UiIcon } from './UiIcon';

interface MissionWindowProps {
  label: string;
  heroData: FullHeroPayload;
  template: MissionTemplateDto | null;
  status: string;
  /** Frase que apresenta o vilão, antes do nome dele. */
  enemyLead: string;
  xp: number;
  pilas: number;
  errorMsg: string | null;
  onClose?: () => void;
  children: ReactNode;
}

/**
 * Janela grande de missão: herói de um lado, descrição no meio e, no combate, o vilão do outro.
 * É a mesma antes de iniciar e durante a missão, para a tela não pular.
 */
function MissionWindow({
  label,
  heroData,
  template,
  status,
  enemyLead,
  xp,
  pilas,
  errorMsg,
  onClose,
  children,
}: MissionWindowProps) {
  const isCombat = template?.type === 'combat';
  const enemy = template?.enemyConfig ?? null;
  const enemyVisual = useMemo(
    () =>
      enemy && template
        ? visualSnapshotToCanvasProps({
            id: `enemy:${template.id}`,
            level: enemy.level,
            visual: getMissionEnemyVisual(template.id),
          })
        : null,
    [enemy, template],
  );

  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="absolute inset-0 z-25 flex items-center justify-center bg-slate-950/45 px-4 pb-20 pt-14 low:pb-[74px] low:pt-[52px] xl:pb-28 xl:pt-20"
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <section
        role={onClose ? 'dialog' : undefined}
        aria-label={label}
        className={`hq-card relative flex max-h-full w-full overflow-hidden !bg-slate-950/95 text-white ${
          enemy ? 'max-w-[760px] xl:max-w-[1040px]' : 'max-w-[640px] xl:max-w-[860px]'
        }`}
      >
        <div
          className={`flex shrink-0 items-end justify-center overflow-hidden border-r-[3px] border-slate-950 bg-gradient-to-b from-sky-500/40 via-indigo-900/60 to-slate-900 px-1 pb-2 ${
            enemy ? 'w-[23%] low:w-[19%]' : 'w-[27%]'
          }`}
        >
          <HeroCanvas
            poseId={heroData.hero.activePoseId}
            avatarConfig={heroData.hero.avatarConfig}
            visualItems={resolveVisualItems([...heroData.equippedItems, ...heroData.transmogItems])}
            className="h-auto max-h-full w-full"
          />
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto p-3 low:gap-1 low:px-2.5 low:py-1.5 xl:gap-3 xl:p-5">
          <div className={`flex items-center gap-2 ${onClose && !enemy ? 'pr-9' : ''}`}>
            <span className="rounded bg-yellow-400 px-2 py-0.5 text-[10px] font-black uppercase text-slate-950 xl:text-sm">
              {status}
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
            <p className="mt-1 text-xs font-semibold leading-snug low:mt-0 low:text-[11px] text-slate-200 xl:text-lg">
              {template?.description}
            </p>
            {enemy && (
              <p className="mt-1 text-xs font-extrabold text-rose-300 low:mt-0 low:text-[11px] low:leading-snug xl:text-base">
                {enemyLead} {enemy.name}, {enemy.title}.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Reward icon={<UiIcon name="xp" className="h-6 w-6 xl:h-9 xl:w-9" />} text={`${xp} XP`} />
            <Reward
              icon={<ResourcePixelIcon kind="pilas" className="h-6 w-6 xl:h-9 xl:w-9" />}
              text={`${pilas} Pilas`}
            />
            {template && (
              <Reward
                icon={<UiIcon name="gift" className="h-6 w-6 xl:h-9 xl:w-9" />}
                text={`${Math.round(template.dropChance * 100)}%+ de item`}
              />
            )}
          </div>

          {errorMsg && (
            <div role="alert" className="rounded border-2 border-red-400 bg-red-950 px-2 py-1 text-xs font-bold text-red-100 xl:text-base">
              {errorMsg}
            </div>
          )}

          {children}
        </div>

        {enemy && enemyVisual && (
          <div className="flex w-[23%] shrink-0 flex-col low:w-[19%] items-center justify-end overflow-hidden border-l-[3px] border-slate-950 bg-gradient-to-b from-rose-500/45 via-rose-950/70 to-slate-900 px-1 pb-2">
            {/* Espelhado: encara o herói */}
            <div className="flex min-h-0 w-full flex-1 -scale-x-100 items-end justify-center">
              <HeroCanvas
                poseId={enemyVisual.poseId}
                avatarConfig={enemyVisual.avatarConfig}
                visualItems={enemyVisual.visualItems}
                className="h-auto max-h-full w-full"
              />
            </div>
            <span className="mt-1 rounded bg-slate-950/85 px-2 py-0.5 text-center text-[10px] font-black text-rose-200 xl:text-sm">
              Nv. {enemy.level}
            </span>
          </div>
        )}

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="hud-sprite-button absolute right-2 top-2 flex h-8 w-8 items-center justify-center"
          >
            <UiIcon name="close" className="h-8 w-8" />
          </button>
        )}
      </section>
    </div>
  );
}

/** Missão escolhida no mapa, antes de começar. */
export function MissionBriefingPanel({
  heroData,
  template,
  energy,
  errorMsg,
  isStarting,
  onStart,
  onClose,
}: {
  heroData: FullHeroPayload;
  template: MissionTemplateDto;
  energy: number;
  errorMsg: string | null;
  isStarting: boolean;
  onStart: () => void;
  onClose: () => void;
}) {
  return (
    <MissionWindow
      label={template.title}
      heroData={heroData}
      template={template}
      status="Nova missão"
      enemyLead="No fim do caminho espera"
      xp={template.baseXp}
      pilas={template.basePilas}
      errorMsg={errorMsg}
      onClose={onClose}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded bg-slate-900 px-2 py-1">
        <Reward
          icon={<UiIcon name="zap" className="h-6 w-6 xl:h-9 xl:w-9" />}
          text={`Custa ${template.energyCost} de Energia`}
        />
        <Reward
          icon={<UiIcon name="clock" className="h-6 w-6 xl:h-9 xl:w-9" />}
          text={formatSecondsMmSs(template.durationSeconds)}
        />
        <span className="ml-auto text-[10px] font-bold text-slate-300 xl:text-sm">Você tem {energy}</span>
      </div>
      <button
        type="button"
        autoFocus
        disabled={!template.unlocked || isStarting}
        onClick={onStart}
        className="hq-button mt-auto flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 bg-emerald-500 py-2 text-sm text-white low:py-1 disabled:cursor-not-allowed disabled:opacity-60 xl:py-3 xl:text-xl"
      >
        <UiIcon name={template.type === 'combat' ? 'swords' : 'clock'} className="h-6 w-6 xl:h-9 xl:w-9" />
        {!template.unlocked ? 'Região bloqueada' : isStarting ? 'Iniciando...' : 'Iniciar missão!'}
      </button>
    </MissionWindow>
  );
}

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

/** Missão em andamento: ocupa a aba até o resgate, como no fluxo clássico. */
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

  return (
    <MissionWindow
      label="Missão em andamento"
      heroData={heroData}
      template={template}
      status={!isFinished ? 'Missão em andamento' : isCombat ? 'Hora do combate' : 'Missão cumprida'}
      enemyLead={isFinished ? 'Chegou a hora de encarar' : 'No fim do caminho espera'}
      xp={mission.rewardPreview.xp}
      pilas={mission.rewardPreview.pilas}
      errorMsg={errorMsg}
    >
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
        <div className="mt-1.5 flex items-center justify-between text-xs low:mt-0.5 low:text-[11px] font-extrabold xl:text-base">
          <span className="text-slate-300">
            {isFinished ? 'Só falta receber a recompensa.' : 'Você pode usar as outras abas enquanto isso.'}
          </span>
          <span className="hud-value text-base text-yellow-300 xl:text-2xl">
            {isFinished ? 'Pronta!' : formatSecondsMmSs(remainingSeconds)}
          </span>
        </div>
      </div>

      {isFinished ? (
        <button
          type="button"
          disabled={isClaiming}
          onClick={onClaim}
          className="hq-button mt-auto flex w-full cursor-pointer items-center justify-center gap-2 bg-emerald-500 py-2 text-sm text-white low:py-1 disabled:opacity-60 xl:py-3 xl:text-xl"
        >
          <UiIcon name={isCombat ? 'swords' : 'gift'} className="h-6 w-6 xl:h-9 xl:w-9" />
          {isClaiming ? 'Concluindo...' : isCombat ? 'Enfrentar e concluir!' : 'Concluir missão!'}
        </button>
      ) : confirmingCancel ? (
        <div className="mt-auto flex flex-wrap items-center justify-end gap-2 text-xs font-bold low:flex-nowrap low:text-[10px] low:leading-tight xl:text-base">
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
    </MissionWindow>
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
