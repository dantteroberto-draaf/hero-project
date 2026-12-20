import type { CombatLog } from '@hero/shared';
import { FastForward, Pause, Play, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface CombatViewerProps {
  combatLog: CombatLog;
  playerHeroId: string;
  title?: string;
  summaryBadges?: string[];
  onClose: () => void;
}

export function CombatViewer({
  combatLog,
  playerHeroId,
  title = 'Relatório de Combate HQ',
  summaryBadges = [],
  onClose,
}: CombatViewerProps) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2>(1);

  const totalTurns = combatLog.turns.length;
  const isFinished = visibleCount >= totalTurns;

  useEffect(() => {
    setVisibleCount(0);
    setIsPlaying(true);
  }, [combatLog]);

  useEffect(() => {
    if (!isPlaying || isFinished) return;
    const delay = speed === 2 ? 320 : 650;
    const timer = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(totalTurns, prev + 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isFinished, visibleCount, speed, totalTurns]);

  // Calcula HP atual de cada lado com base nos turnos exibidos
  let leftHp = combatLog.attacker.maxHp;
  let rightHp = combatLog.defender.maxHp;

  for (let i = 0; i < visibleCount; i += 1) {
    const turn = combatLog.turns[i];
    if (!turn) continue;
    if (turn.attackerId === combatLog.attacker.id) {
      leftHp = turn.attackerHpAfter;
      rightHp = turn.defenderHpAfter;
    } else {
      rightHp = turn.attackerHpAfter;
      leftHp = turn.defenderHpAfter;
    }
  }

  const latestTurn = visibleCount > 0 ? combatLog.turns[visibleCount - 1] : null;
  const playerWon = combatLog.winnerId === playerHeroId;

  const leftPct = Math.max(0, Math.min(100, (leftHp / combatLog.attacker.maxHp) * 100));
  const rightPct = Math.max(0, Math.min(100, (rightHp / combatLog.defender.maxHp) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3">
      <div className="hq-card flex max-h-[92%] w-full max-w-3xl flex-col overflow-hidden bg-[#fffdf5]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-[3px] border-slate-900 bg-rose-600 px-4 py-2 text-white">
          <h2 className="hq-title text-2xl tracking-wide">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="hq-button flex cursor-pointer items-center gap-1 bg-slate-900 px-2.5 py-1 text-xs text-white"
          >
            <X className="h-3.5 w-3.5" />
            Fechar
          </button>
        </div>

        {/* Fighters + HP Bars + Onomatopoeia burst */}
        <div className="grid grid-cols-12 items-center gap-2 border-b-[3px] border-slate-900 bg-amber-100 px-4 py-3">
          <div className="col-span-4 space-y-1">
            <div className="truncate text-sm font-extrabold text-slate-900">
              {combatLog.attacker.name}
            </div>
            <div className="text-[10px] font-bold text-slate-600">
              Nv. {combatLog.attacker.level} • {leftHp}/{combatLog.attacker.maxHp} HP
            </div>
            <div className="h-3.5 overflow-hidden rounded-full border-2 border-slate-900 bg-white">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${leftPct}%` }}
              />
            </div>
          </div>

          <div className="col-span-4 flex flex-col items-center justify-center">
            {latestTurn ? (
              <div className="hq-card-sm rotate-[-3deg] bg-yellow-300 px-3 py-1.5 text-center">
                <div className="hq-title text-2xl leading-none text-red-600">
                  {latestTurn.onomatopoeia}
                </div>
                <div className="mt-0.5 flex flex-wrap justify-center gap-1 text-[9px] font-extrabold uppercase">
                  {latestTurn.isDodge && <span className="text-sky-700">Esquivou!</span>}
                  {latestTurn.isCrit && <span className="text-red-700">Crítico!</span>}
                  {latestTurn.luckEffect && <span className="text-purple-700">Sorte!</span>}
                  {!latestTurn.isDodge && <span className="text-slate-900">-{latestTurn.damage} HP</span>}
                </div>
              </div>
            ) : (
              <div className="hq-title text-3xl text-slate-900">VS</div>
            )}
          </div>

          <div className="col-span-4 space-y-1 text-right">
            <div className="truncate text-sm font-extrabold text-slate-900">
              {combatLog.defender.name}
            </div>
            <div className="text-[10px] font-bold text-slate-600">
              Nv. {combatLog.defender.level} • {rightHp}/{combatLog.defender.maxHp} HP
            </div>
            <div className="h-3.5 overflow-hidden rounded-full border-2 border-slate-900 bg-white">
              <div
                className="ml-auto h-full bg-rose-500 transition-all duration-300"
                style={{ width: `${rightPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Result banner when finished */}
        {isFinished && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-slate-900 px-4 py-2 ${
              playerWon ? 'bg-emerald-300 text-slate-950' : 'bg-slate-800 text-white'
            }`}
          >
            <div className="hq-title text-2xl">
              {playerWon ? 'VITÓRIA HEROICA!' : 'DERROTA!'} ({totalTurns} turnos)
            </div>
            {summaryBadges.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {summaryBadges.map((badge) => (
                  <span
                    key={badge}
                    className="rounded-md border-2 border-slate-950 bg-yellow-300 px-2 py-0.5 text-[11px] font-extrabold text-slate-950"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Turn log */}
        <div className="flex-1 overflow-y-auto bg-white p-3">
          <div className="space-y-1.5">
            {combatLog.turns.slice(0, visibleCount).map((turn) => {
              const actorName =
                turn.attackerId === combatLog.attacker.id
                  ? combatLog.attacker.name
                  : combatLog.defender.name;
              const targetName =
                turn.defenderId === combatLog.attacker.id
                  ? combatLog.attacker.name
                  : combatLog.defender.name;

              return (
                <div
                  key={turn.turn}
                  className="flex items-center justify-between rounded-lg border-2 border-slate-900/20 bg-amber-50/70 px-2.5 py-1 text-xs font-bold"
                >
                  <span>
                    <span className="mr-1.5 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-yellow-300">
                      T{turn.turn}
                    </span>
                    <strong>{actorName}</strong> → {targetName}
                    {turn.isDodge
                      ? ' (ESQUIVOU!)'
                      : ` (${turn.damage} de dano${turn.isCrit ? ' • CRÍTICO' : ''}${
                          turn.luckEffect ? ` • ${turn.luckEffect}` : ''
                        })`}
                  </span>
                  <span className="hq-title text-base text-red-600">{turn.onomatopoeia}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center justify-between border-t-[3px] border-slate-900 bg-slate-100 px-4 py-2">
          <div className="text-[11px] font-extrabold text-slate-600">
            Turno {visibleCount} / {totalTurns}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isFinished}
              onClick={() => setIsPlaying((p) => !p)}
              className="hq-button flex cursor-pointer items-center gap-1 bg-blue-600 px-3 py-1 text-xs text-white disabled:opacity-50"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pausar' : 'Continuar'}
            </button>
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              className="hq-button cursor-pointer bg-yellow-300 px-3 py-1 text-xs text-slate-950"
            >
              {speed}x
            </button>
            <button
              type="button"
              disabled={isFinished}
              onClick={() => {
                setVisibleCount(totalTurns);
                setIsPlaying(false);
              }}
              className="hq-button flex cursor-pointer items-center gap-1 bg-emerald-500 px-3 py-1 text-xs text-white disabled:opacity-50"
            >
              <FastForward className="h-3.5 w-3.5" />
              Pular
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
