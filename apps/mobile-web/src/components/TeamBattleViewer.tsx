import {
  PET_EFFECT_LABELS_PT,
  SPECIAL_EFFECT_LABELS_PT,
  type TeamBattle,
  type TeamBattleFighter,
  type TeamBattleLog,
  type TeamBattleRoundLog,
  type TeamBattleTurn,
} from '@hero/shared';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTeamBattle } from '../hooks/useGameData';
import { visualSnapshotToCanvasProps } from './CombatViewer';
import { HeroCanvas } from './HeroCanvas';
import { HeroOnStage } from './HeroOnStage';
import { UiIcon } from './UiIcon';

interface TeamBattleViewerProps {
  battleId: string;
  myTeamId: string;
  onClose: () => void;
}

export function TeamBattleViewer({ battleId, myTeamId, onClose }: TeamBattleViewerProps) {
  const { data, isError } = useTeamBattle(battleId);
  const battle = data?.battle;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/85 p-2 sm:p-4"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Combate de times"
        className="hq-card flex max-h-[96%] w-full max-w-5xl flex-col overflow-hidden !bg-slate-950 text-white"
      >
        <header className="flex items-center justify-between border-b-[3px] border-slate-950 bg-rose-600 px-4 py-2 low:py-0.5">
          <h2 className="hq-title text-xl text-yellow-200 xl:text-2xl">Combate de Times</h2>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="hq-button flex cursor-pointer items-center gap-1 bg-slate-950 px-2.5 py-1 text-xs text-white xl:text-sm"
          >
            <UiIcon name="close" /> Fechar
          </button>
        </header>
        {isError ? (
          <p className="p-12 text-center text-sm font-bold">Não deu para carregar este combate. Feche e tente de novo.</p>
        ) : !battle ? (
          <p className="p-12 text-center text-sm font-bold text-slate-300">Rebobinando a fita...</p>
        ) : battle.battleLog?.fighters && battle.battleLog.rounds.some((r) => r.turns) ? (
          <Playback battle={battle} log={battle.battleLog} fighters={battle.battleLog.fighters} myTeamId={myTeamId} />
        ) : (
          <p className="p-12 text-center text-sm font-bold text-slate-300">
            Este combate não tem replay (foi decidido por W.O. ou é de uma versão antiga).
          </p>
        )}
      </section>
    </div>,
    document.body,
  );
}

interface Frame {
  round: TeamBattleRoundLog;
  roundIndex: number;
  /** `null` = os dois lutadores entrando na arena. */
  turn: TeamBattleTurn | null;
  isLast: boolean;
}

function buildFrames(rounds: readonly TeamBattleRoundLog[]): Frame[] {
  return rounds.flatMap((round, roundIndex) => {
    const turns = round.turns ?? [];
    return [
      { round, roundIndex, turn: null, isLast: turns.length === 0 },
      ...turns.map((turn, i) => ({ round, roundIndex, turn, isLast: i === turns.length - 1 })),
    ];
  });
}

function Playback({
  battle,
  log,
  fighters,
  myTeamId,
}: {
  battle: TeamBattle;
  log: TeamBattleLog;
  fighters: readonly TeamBattleFighter[];
  myTeamId: string;
}) {
  const frames = useMemo(() => buildFrames(log.rounds), [log]);
  const canvasOf = useMemo(
    () =>
      new Map(
        fighters.map((f) => {
          const props = visualSnapshotToCanvasProps({
            id: f.heroId,
            level: f.level,
            ...(f.visual ? { visual: f.visual } : {}),
          });
          return [f.heroId, { ...props, pet: props.pet && { ...props.pet, name: f.petName ?? props.pet.name } }];
        }),
      ),
    [fighters],
  );
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const finished = index >= frames.length;

  useEffect(() => {
    if (!playing || finished) return;
    const frame = frames[index];
    const base = !frame?.turn ? 900 : frame.isLast ? 1300 : 750;
    const timer = window.setTimeout(() => setIndex((i) => i + 1), base / speed);
    return () => window.clearTimeout(timer);
  }, [playing, finished, index, speed, frames]);

  const frame = frames[Math.min(index, frames.length - 1)]!;
  const { round, turn } = frame;
  const roundOver = finished || frame.isLast;
  const attacker = fighters.find((f) => f.heroId === round.attackerHeroId)!;
  const defender = fighters.find((f) => f.heroId === round.defenderHeroId)!;
  const attackerHp = turn?.attackerHp ?? round.attackerHpBefore;
  const defenderHp = turn?.defenderHp ?? round.defenderHpBefore;

  const done = log.rounds.slice(0, frame.roundIndex + (roundOver ? 1 : 0));
  const out = new Set(done.map((r) => r.loserHeroId));
  const kos = {
    attacker: done.filter((r) => r.winnerHeroId === r.attackerHeroId).length,
    defender: done.filter((r) => r.winnerHeroId === r.defenderHeroId).length,
  };
  const won = log.winnerTeamId === myTeamId;
  const honorDelta = battle.attackerTeamId === myTeamId ? battle.attackerHonorDelta : battle.defenderHonorDelta;

  const renderSide = (side: 'attacker' | 'defender') => {
    const fighter = side === 'attacker' ? attacker : defender;
    const canvas = canvasOf.get(fighter.heroId)!;
    const acting = turn?.by === side;
    const left = side === 'attacker';
    const motion = !turn
      ? left ? 'team-enter-left' : 'team-enter-right'
      : acting
        ? left ? 'combat-lunge-right' : 'combat-lunge-left'
        : turn.dodge
          ? left ? 'combat-dodge-left' : 'combat-dodge-right'
          : left ? 'combat-hit-left' : 'combat-hit-right';
    const fallen = roundOver && round.loserHeroId === fighter.heroId;
    return (
      <div className="relative">
        <div key={`${side}-${index}`} className={`${finished ? '' : motion} ${fallen ? 'opacity-45 grayscale' : ''}`}>
          <div className={left ? '' : '-scale-x-100'}>
            <HeroOnStage {...canvas} className="h-52 sm:h-60 xl:h-80 low:h-[124px]" />
          </div>
        </div>
        {turn && !acting && !finished && (
          <div
            key={`hit-${index}`}
            className={`combat-float-dmg hud-value pointer-events-none absolute inset-x-0 top-14 z-10 low:top-6 text-center ${
              turn.dodge ? 'text-xl text-sky-300' : turn.crit ? 'text-4xl text-yellow-300' : 'text-3xl text-rose-300'
            }`}
          >
            {turn.dodge ? 'Esquivou!' : `-${turn.damage}`}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 bg-slate-900 px-4 py-2 low:py-1">
        <Queue name={battle.attackerTeamName} fighters={fighters} side="attacker" out={out} current={attacker.heroId} canvasOf={canvasOf} />
        <div className="text-center">
          <div className="text-xs font-extrabold text-slate-300 xl:text-sm">Nocautes</div>
          <div className="hud-value text-3xl text-yellow-300 xl:text-5xl">
            {kos.attacker} x {kos.defender}
          </div>
        </div>
        <Queue name={battle.defenderTeamName} fighters={fighters} side="defender" out={out} current={defender.heroId} canvasOf={canvasOf} />
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <img src="/scenes/arena_duelos.png" alt="" className="pixel-art absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-slate-950/25" />
        <div className="relative grid grid-cols-2 gap-10 px-5 pt-3">
          <HpBar name={attacker.name} level={attacker.level} hp={attackerHp} maxHp={attacker.maxHp} tone="bg-emerald-500" />
          <HpBar name={defender.name} level={defender.level} hp={defenderHp} maxHp={defender.maxHp} tone="bg-rose-500" alignRight />
        </div>
        <div className="relative flex items-end justify-around px-6 pb-2">
          {renderSide('attacker')}
          {renderSide('defender')}
        </div>

        {finished && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45">
            <div className={`hq-card max-w-md px-6 py-3 text-center ${won ? '!bg-yellow-300 text-slate-950' : '!bg-slate-900 text-white'}`}>
              <div className="hq-title text-2xl xl:text-4xl">{won ? 'Vitória do time!' : 'Derrota do time'}</div>
              <div className="mt-1 text-sm font-extrabold xl:text-lg">
                {honorDelta >= 0 ? '+' : ''}
                {honorDelta} de Honra
              </div>
              {log.mvp && (
                <p className="mt-1 text-sm font-bold xl:text-base">
                  Destaque: {log.mvp.name}, {log.mvp.knockouts} nocaute(s) e{' '}
                  {log.mvp.damage.toLocaleString('pt-BR')} de dano.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t-[3px] border-slate-950 bg-slate-900 px-4 py-2 low:py-1">
        <p className="min-w-0 flex-1 truncate text-xs font-bold text-slate-200 xl:text-base">
          <span className="mr-2 rounded bg-yellow-400 px-1.5 text-slate-950">
            Luta {frame.roundIndex + 1}/{log.rounds.length}
          </span>
          {narrate(frame, roundOver)}
        </p>
        <div className="flex items-center gap-2 text-xs xl:text-sm">
          {finished ? (
            <button type="button" onClick={() => { setIndex(0); setPlaying(true); }} className="hq-button flex cursor-pointer items-center gap-1 bg-sky-400 px-3 py-1 text-slate-950">
              <UiIcon name="restart" /> Rever
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setPlaying((v) => !v)} className="hq-button flex cursor-pointer items-center gap-1 bg-blue-600 px-3 py-1 text-white">
                <UiIcon name={playing ? 'pause' : 'play'} /> {playing ? 'Pausar' : 'Continuar'}
              </button>
              <button
                type="button"
                aria-label={`Velocidade ${speed}x`}
                onClick={() => setSpeed((v) => (v === 1 ? 2 : v === 2 ? 4 : 1))}
                className="hq-button cursor-pointer bg-yellow-300 px-3 py-1 text-slate-950"
              >
                {speed}x
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = frames.findIndex((f) => f.roundIndex === frame.roundIndex + 1);
                  setIndex(next === -1 ? frames.length : next);
                }}
                className="hq-button cursor-pointer bg-white px-3 py-1 text-slate-950"
              >
                Próxima luta
              </button>
              <button type="button" onClick={() => setIndex(frames.length)} className="hq-button flex cursor-pointer items-center gap-1 bg-emerald-500 px-3 py-1 text-white">
                <UiIcon name="forward" /> Resultado
              </button>
            </>
          )}
        </div>
      </footer>
    </>
  );
}

function narrate({ round, turn }: Frame, roundOver: boolean): string {
  if (!turn) return `${round.attackerHeroName} encara ${round.defenderHeroName}.`;
  if (roundOver) {
    const loser = round.loserHeroId === round.attackerHeroId ? round.attackerHeroName : round.defenderHeroName;
    return round.finish === 'knockout'
      ? `${round.winnerName} derruba ${loser} e fica na arena com ${round.winnerRemainingHp} de vida!`
      : `Tempo esgotado: ${round.winnerName} vence ${loser} nos pontos.`;
  }
  const actor = turn.by === 'attacker' ? round.attackerHeroName : round.defenderHeroName;
  const target = turn.by === 'attacker' ? round.defenderHeroName : round.attackerHeroName;
  if (turn.dodge) return `${target} esquiva de ${actor}!`;
  const extras = [
    turn.crit && 'crítico',
    turn.luck && SPECIAL_EFFECT_LABELS_PT[turn.luck]?.name,
    turn.pet && PET_EFFECT_LABELS_PT[turn.pet].name,
  ].filter(Boolean);
  return `${actor} acerta ${target}: -${turn.damage}${extras.length ? ` (${extras.join(', ')})` : ''}`;
}

type CanvasProps = ReturnType<typeof visualSnapshotToCanvasProps>;

function Queue({
  name,
  fighters,
  side,
  out,
  current,
  canvasOf,
}: {
  name: string;
  fighters: readonly TeamBattleFighter[];
  side: 'attacker' | 'defender';
  out: ReadonlySet<string>;
  current: string;
  canvasOf: ReadonlyMap<string, CanvasProps>;
}) {
  const right = side === 'defender';
  return (
    <div className={`min-w-0 ${right ? 'text-right' : ''}`}>
      <div className="truncate text-sm font-extrabold text-white xl:text-lg">{name}</div>
      <ul className={`mt-1 flex flex-wrap gap-1 ${right ? 'flex-row-reverse' : ''}`}>
        {fighters
          .filter((f) => f.side === side)
          .map((f) => {
            const { pet: _pet, ...canvas } = canvasOf.get(f.heroId)!;
            return (
              <li
                key={f.heroId}
                title={`${f.name}, nível ${f.level}${out.has(f.heroId) ? ' (fora)' : ''}`}
                className={`h-9 w-9 overflow-hidden rounded border-2 bg-slate-700 xl:h-12 xl:w-12 ${
                  out.has(f.heroId) ? 'border-slate-700 opacity-40 grayscale' : f.heroId === current ? 'border-yellow-300' : 'border-slate-500'
                }`}
              >
                <HeroCanvas {...canvas} poseId="maos_na_cintura" viewBox="56 22 80 80" className="h-full w-full" />
              </li>
            );
          })}
      </ul>
    </div>
  );
}

function HpBar({
  name,
  level,
  hp,
  maxHp,
  tone,
  alignRight = false,
}: {
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  tone: string;
  alignRight?: boolean;
}) {
  return (
    <div>
      <div className={`flex items-baseline justify-between gap-2 ${alignRight ? 'flex-row-reverse' : ''}`}>
        <span className="hud-value truncate text-sm text-white xl:text-lg">
          {name} <span className="text-yellow-300">Nv. {level}</span>
        </span>
        <span className="hud-value shrink-0 text-xs text-white xl:text-base">
          {hp}/{maxHp}
        </span>
      </div>
      <div className={`mt-1 flex h-4 border-2 border-slate-950 bg-slate-800 xl:h-5 ${alignRight ? 'justify-end' : ''}`}>
        <div className={`h-full transition-[width] duration-300 ${tone}`} style={{ width: `${Math.max(0, (hp / maxHp) * 100)}%` }} />
      </div>
    </div>
  );
}
