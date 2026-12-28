import {
  PET_EFFECT_LABELS_PT,
  SPECIAL_EFFECT_LABELS_PT,
  type AvatarConfig,
  type CombatLog,
  type CombatantSnapshot,
  type EquipmentSlot,
  type HeroInventoryItem,
  type PetTurnEvent,
} from '@hero/shared';
import { UiIcon } from './UiIcon';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { HeroOnStage, type StagePet } from './HeroOnStage';

export interface CombatViewerProps {
  combatLog: CombatLog;
  playerHeroId: string;
  title?: string;
  summaryBadges?: string[];
  onClose: () => void;
}

const FALLBACK_HAIRS = [
  'curto_classico',
  'espetado',
  'moicano',
  'topete_elvis',
  'anime_goku',
  'anime_sasuke',
  'anime_naruto',
  'anime_meliodas',
] as const;

const FALLBACK_SKINS = ['#f1c27d', '#e0ac69', '#f9d5b2', '#c68642'] as const;
const FALLBACK_SUITS = ['#2563eb', '#dc2626', '#16a34a', '#7c3aed', '#f97316'] as const;

export function visualSnapshotToCanvasProps(
  fighter: Pick<CombatantSnapshot, 'id' | 'level' | 'visual' | 'pet'>,
): {
  poseId: string;
  avatarConfig: AvatarConfig;
  visualItems: HeroInventoryItem[];
  pet: StagePet | null;
} {
  if (fighter.visual) {
    const visualItems: HeroInventoryItem[] = [];
    const entries = Object.entries(fighter.visual.equippedAssetKeys) as Array<
      [EquipmentSlot, string | undefined]
    >;
    for (const [slot, assetKey] of entries) {
      if (!assetKey) continue;
      visualItems.push({
        id: `${fighter.id}:${slot}`,
        heroId: fighter.id,
        templateId: assetKey,
        itemLevel: fighter.level,
        bonusStats: {},
        isEquipped: true,
        isTransmog: false,
        sellPricePilas: 0,
        acquiredAt: '',
        template: {
          id: assetKey,
          name: assetKey,
          flavorText: '',
          slot,
          rarity: 'comum',
          minLevel: 1,
          assetKey,
          baseForca: 0,
          baseResistencia: 0,
          baseMalandragem: 0,
          baseSorte: 0,
          weaponDamage: 0,
          specialEffectKey: null,
        },
      });
    }
    return {
      poseId: fighter.visual.poseId || 'maos_na_cintura',
      avatarConfig: fighter.visual.avatarConfig,
      visualItems,
      pet: fighter.visual.petAssetKey
        ? { assetKey: fighter.visual.petAssetKey, name: fighter.pet?.name ?? 'Acompanhante' }
        : null,
    };
  }

  // Fallback determinístico para logs antigos que ainda não tinham `visual`
  const hash = [...fighter.id].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    poseId: hash % 2 === 0 ? 'maos_na_cintura' : 'bracos_cruzados',
    avatarConfig: {
      gender: hash % 4 === 0 ? 'feminino' : 'masculino',
      skinTone: FALLBACK_SKINS[hash % FALLBACK_SKINS.length]!,
      hairStyle: FALLBACK_HAIRS[hash % FALLBACK_HAIRS.length]!,
      hairColor: hash % 3 === 0 ? '#eab308' : '#1f2937',
      faceStyle: 'confiante',
      eyeStyle: 'determinado',
      eyebrowStyle: 'brava',
      mouthStyle: 'sorriso',
      suitPrimaryColor: '#f8fafc',
      suitSecondaryColor: FALLBACK_SUITS[hash % FALLBACK_SUITS.length]!,
    },
    visualItems: [],
    pet: null,
  };
}

function effectLabel(key: string): string {
  return SPECIAL_EFFECT_LABELS_PT[key]?.name ?? key;
}

function petCallout({ effectKey, petName, damage, heal }: PetTurnEvent): string {
  const extra = damage ? ` (-${damage})` : heal ? ` (+${heal} HP)` : '';
  return `${petName} ${PET_EFFECT_LABELS_PT[effectKey].callout}${extra}!`;
}

function ComicBurstStar({ color, innerColor }: { color: string; innerColor: string }) {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-[3px_3px_0_#141020]">
      <polygon
        points="60,2 74,34 108,16 90,48 118,62 88,76 104,108 72,90 60,118 48,90 16,108 32,76 2,62 30,48 12,16 46,34"
        fill={color}
        stroke="#141020"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <polygon
        points="60,22 70,44 92,34 80,54 98,62 78,72 88,92 68,80 60,98 52,80 32,92 42,72 22,62 40,54 28,34 50,44"
        fill={innerColor}
      />
    </svg>
  );
}

/**
 * Arena visual de duelo estilo Hero Zero:
 * os dois heróis ficam frente a frente, com animações de ataque, recuo, esquiva,
 * feixe de energia, explosão de onomatopeia e números flutuantes a cada turno!
 */
export function CombatViewer({
  combatLog,
  playerHeroId,
  title = 'Arena de Combate',
  summaryBadges = [],
  onClose,
}: CombatViewerProps) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [showLog, setShowLog] = useState(false);

  const totalTurns = combatLog.turns.length;
  const isFinished = visibleCount >= totalTurns;

  // Memoiza aparência dos dois heróis para zero recálculo de pixels durante a luta!
  const leftFighter = useMemo(
    () => visualSnapshotToCanvasProps(combatLog.attacker),
    [combatLog.attacker],
  );
  const rightFighter = useMemo(
    () => visualSnapshotToCanvasProps(combatLog.defender),
    [combatLog.defender],
  );

  useEffect(() => {
    setVisibleCount(0);
    setIsPlaying(true);
    setShowLog(false);
  }, [combatLog]);

  useEffect(() => {
    if (!isPlaying || isFinished) return;
    const delay = visibleCount === 0 ? 550 : speed === 2 ? 480 : 950;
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
  const leftIsAttacking = Boolean(latestTurn && latestTurn.attackerId === combatLog.attacker.id);
  const rightIsAttacking = Boolean(latestTurn && latestTurn.attackerId === combatLog.defender.id);
  const playerWon = combatLog.winnerId === playerHeroId;
  const leftLost = isFinished && combatLog.winnerId !== combatLog.attacker.id;
  const rightLost = isFinished && combatLog.winnerId !== combatLog.defender.id;

  const leftPct = Math.max(0, Math.min(100, (leftHp / combatLog.attacker.maxHp) * 100));
  const rightPct = Math.max(0, Math.min(100, (rightHp / combatLog.defender.maxHp) * 100));

  const leftAnimClass = latestTurn
    ? leftIsAttacking
      ? 'combat-lunge-right'
      : latestTurn.isDodge
        ? 'combat-dodge-left'
        : 'combat-hit-left'
    : '';
  const rightAnimClass = latestTurn
    ? rightIsAttacking
      ? 'combat-lunge-left'
      : latestTurn.isDodge
        ? 'combat-dodge-right'
        : 'combat-hit-right'
    : '';

  const strikeColor = latestTurn?.isCrit
    ? 'from-transparent via-red-400 to-yellow-300'
    : latestTurn?.luckEffect
      ? 'from-transparent via-purple-400 to-cyan-300'
      : 'from-transparent via-amber-300 to-yellow-100';

  const actorName = latestTurn
    ? latestTurn.attackerId === combatLog.attacker.id
      ? combatLog.attacker.name
      : combatLog.defender.name
    : '';
  const targetName = latestTurn
    ? latestTurn.defenderId === combatLog.attacker.id
      ? combatLog.attacker.name
      : combatLog.defender.name
    : '';

  // Portal: a página fica numa camada abaixo da HUD, que cobriria o modal
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-2 sm:p-4">
      <div className="hq-card flex max-h-[94%] w-full max-w-4xl flex-col overflow-hidden bg-slate-950 text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b-[3px] border-slate-950 bg-gradient-to-r from-rose-700 via-red-600 to-amber-600 px-4 py-2">
          <h2 className="hq-title text-xl tracking-wide text-yellow-200 drop-shadow-[2px_2px_0_#141020] sm:text-2xl">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="hq-button flex cursor-pointer items-center gap-1 bg-slate-950 px-2.5 py-1 text-xs xl:text-sm text-white"
          >
            <UiIcon name="close" />
            Fechar
          </button>
        </div>

        {/* Visual Duel Arena */}
        <div
          key={latestTurn?.isCrit ? `arena-${visibleCount}` : 'arena-static'}
          className={`relative flex min-h-[290px] flex-1 flex-col justify-between overflow-hidden sm:min-h-[340px] low:min-h-0 ${
            latestTurn?.isCrit ? 'combat-arena-shake' : ''
          }`}
        >
          {/* Arena background */}
          <img
            src="/scenes/arena_duelos.png"
            alt=""
            className="pixel-art pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/20 to-slate-950/85" />

          {/* HP Bars Header */}
          <div className="relative z-20 grid grid-cols-12 items-center gap-2 px-3 pt-2.5 sm:px-5">
            {/* Left Fighter HP */}
            <div className="col-span-5 space-y-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-xs xl:text-sm font-black text-white drop-shadow-[1px_1px_0_#020617] sm:text-sm">
                  {combatLog.attacker.name}{' '}
                  <span className="rounded bg-yellow-400 px-1 text-[9px] xl:text-xs text-slate-950">
                    Nv.{combatLog.attacker.level}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[10px] xl:text-[13px] font-black text-emerald-200 drop-shadow-[1px_1px_0_#020617] sm:text-xs">
                  {leftHp}/{combatLog.attacker.maxHp}
                </span>
              </div>
              <div className="relative h-5 overflow-hidden rounded border-[2.5px] border-slate-950 bg-slate-900/90 shadow-[inset_0_2px_4px_rgba(0,0,0,0.65)]">
                <div
                  className="relative h-full bg-gradient-to-b from-emerald-300 via-emerald-500 to-green-700 transition-all duration-300"
                  style={{ width: `${leftPct}%` }}
                >
                  <div className="absolute inset-x-0 top-0 h-1 bg-white/35" />
                </div>
              </div>
            </div>

            <div className="col-span-2 text-center">
              <span className="hq-title inline-block rounded border-2 border-slate-950 bg-yellow-300 px-2 py-0.5 text-base text-slate-950 shadow-[2px_2px_0_#020617] sm:text-lg">
                VS
              </span>
            </div>

            {/* Right Fighter HP */}
            <div className="col-span-5 space-y-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="shrink-0 font-mono text-[10px] xl:text-[13px] font-black text-rose-200 drop-shadow-[1px_1px_0_#020617] sm:text-xs">
                  {rightHp}/{combatLog.defender.maxHp}
                </span>
                <span className="truncate text-right text-xs xl:text-sm font-black text-white drop-shadow-[1px_1px_0_#020617] sm:text-sm">
                  <span className="mr-1 rounded bg-yellow-400 px-1 text-[9px] xl:text-xs text-slate-950">
                    Nv.{combatLog.defender.level}
                  </span>
                  {combatLog.defender.name}
                </span>
              </div>
              <div className="relative h-5 overflow-hidden rounded border-[2.5px] border-slate-950 bg-slate-900/90 shadow-[inset_0_2px_4px_rgba(0,0,0,0.65)]">
                <div
                  className="relative ml-auto h-full bg-gradient-to-b from-rose-300 via-rose-500 to-red-700 transition-all duration-300"
                  style={{ width: `${rightPct}%` }}
                >
                  <div className="absolute inset-x-0 top-0 h-1 bg-white/35" />
                </div>
              </div>
            </div>
          </div>

          {/* Fighters Stage */}
          <div className="relative z-10 flex flex-1 items-end justify-between px-4 pb-3 pt-4 low:pb-1 low:pt-1 sm:px-12">
            {/* Floor glow */}
            <div className="pointer-events-none absolute inset-x-10 bottom-2 h-8 rounded-full bg-slate-950/65 blur-md" />

            {/* Left Fighter */}
            <div className="relative flex flex-col items-center">
              {isFinished && !leftLost && (
                <div className="pointer-events-none absolute -inset-3 rounded-full bg-yellow-300/25 blur-xl" />
              )}
              <div
                key={`left-${visibleCount}`}
                className={`relative transition-opacity duration-300 ${leftAnimClass} ${
                  leftLost ? 'opacity-50 grayscale-[55%]' : ''
                }`}
              >
                <HeroOnStage
                  pet={leftFighter.pet}
                  poseId={leftFighter.poseId}
                  avatarConfig={leftFighter.avatarConfig}
                  visualItems={leftFighter.visualItems}
                  className="h-52 sm:h-64 xl:h-80 low:h-44"
                />
              </div>

              {/* Impact Burst & Floating Damage on Left when attacked */}
              {latestTurn && rightIsAttacking && (
                <div
                  key={`burst-left-${visibleCount}`}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  {latestTurn.isDodge ? (
                    <div className="combat-float-dmg rounded border-2 border-slate-950 bg-sky-300 px-2 py-0.5 text-center text-xs xl:text-sm font-black uppercase text-slate-950 shadow-[2px_2px_0_#020617]">
                      {latestTurn.onomatopoeia}
                      <div className="text-[9px] xl:text-xs">Esquivou!</div>
                    </div>
                  ) : (
                    <>
                      <div className="combat-impact-pop relative h-28 w-28 sm:h-32 sm:w-32">
                        <ComicBurstStar
                          color={latestTurn.isCrit ? '#ef4444' : latestTurn.luckEffect ? '#a855f7' : '#facc15'}
                          innerColor={latestTurn.isCrit ? '#fde047' : '#fffdf5'}
                        />
                        <span className="hq-title absolute inset-0 flex items-center justify-center text-base text-slate-950 drop-shadow-[1px_1px_0_#ffffff] sm:text-lg">
                          {latestTurn.onomatopoeia}
                        </span>
                      </div>
                      <div
                        className={`combat-float-dmg absolute -top-2 font-mono font-black drop-shadow-[2px_2px_0_#020617] ${
                          latestTurn.isCrit
                            ? 'text-2xl text-yellow-300'
                            : 'text-xl text-rose-300'
                        }`}
                      >
                        {latestTurn.isCrit ? 'CRÍT! ' : ''}-{latestTurn.damage}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Center Strike Beam */}
            {latestTurn && !latestTurn.isDodge && (
              <div
                key={`strike-${visibleCount}`}
                className={`pointer-events-none absolute left-1/2 top-1/2 h-4 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r sm:h-5 sm:w-52 ${strikeColor} ${
                  leftIsAttacking ? 'combat-strike-lr' : 'combat-strike-rl'
                }`}
              />
            )}

            {/* Right Fighter (mirrored to face Left Fighter!) */}
            <div className="relative flex flex-col items-center">
              {isFinished && !rightLost && (
                <div className="pointer-events-none absolute -inset-3 rounded-full bg-yellow-300/25 blur-xl" />
              )}
              <div
                key={`right-${visibleCount}`}
                className={`relative transition-opacity duration-300 ${rightAnimClass} ${
                  rightLost ? 'opacity-50 grayscale-[55%]' : ''
                }`}
              >
                <div className="-scale-x-100">
                  <HeroOnStage
                    pet={rightFighter.pet}
                    poseId={rightFighter.poseId}
                    avatarConfig={rightFighter.avatarConfig}
                    visualItems={rightFighter.visualItems}
                    className="h-52 sm:h-64 xl:h-80 low:h-44"
                  />
                </div>
              </div>

              {/* Impact Burst & Floating Damage on Right when attacked */}
              {latestTurn && leftIsAttacking && (
                <div
                  key={`burst-right-${visibleCount}`}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  {latestTurn.isDodge ? (
                    <div className="combat-float-dmg rounded border-2 border-slate-950 bg-sky-300 px-2 py-0.5 text-center text-xs xl:text-sm font-black uppercase text-slate-950 shadow-[2px_2px_0_#020617]">
                      {latestTurn.onomatopoeia}
                      <div className="text-[9px] xl:text-xs">Esquivou!</div>
                    </div>
                  ) : (
                    <>
                      <div className="combat-impact-pop relative h-28 w-28 sm:h-32 sm:w-32">
                        <ComicBurstStar
                          color={latestTurn.isCrit ? '#ef4444' : latestTurn.luckEffect ? '#a855f7' : '#facc15'}
                          innerColor={latestTurn.isCrit ? '#fde047' : '#fffdf5'}
                        />
                        <span className="hq-title absolute inset-0 flex items-center justify-center text-base text-slate-950 drop-shadow-[1px_1px_0_#ffffff] sm:text-lg">
                          {latestTurn.onomatopoeia}
                        </span>
                      </div>
                      <div
                        className={`combat-float-dmg absolute -top-2 font-mono font-black drop-shadow-[2px_2px_0_#020617] ${
                          latestTurn.isCrit
                            ? 'text-2xl text-yellow-300'
                            : 'text-xl text-rose-300'
                        }`}
                      >
                        {latestTurn.isCrit ? 'CRÍT! ' : ''}-{latestTurn.damage}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* O acompanhante agiu neste turno */}
            {latestTurn?.petEvent && (
              <div
                key={`pet-${visibleCount}`}
                className={`combat-float-dmg pointer-events-none absolute bottom-2 z-30 rounded border-2 border-slate-950 bg-emerald-300 px-2 py-0.5 text-xs font-black text-slate-950 shadow-[2px_2px_0_#020617] xl:text-base ${
                  leftIsAttacking ? 'left-[22%]' : 'right-[22%]'
                }`}
              >
                {PET_EFFECT_LABELS_PT[latestTurn.petEvent.effectKey].name}!
              </div>
            )}

            {/* Result Overlay Banner when Finished */}
            {isFinished && (
              <div className="absolute inset-x-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center justify-center gap-2 px-4">
                <div
                  className={`hq-card px-5 py-2 text-center ${
                    playerWon
                      ? 'bg-gradient-to-b from-yellow-300 to-amber-400 text-slate-950'
                      : 'bg-slate-900/95 text-rose-300'
                  }`}
                >
                  <div className="hq-title text-2xl sm:text-3xl">
                    {playerWon ? 'VITÓRIA HEROICA!' : 'DERROTA!'}
                  </div>
                  <div className="text-[11px] xl:text-sm font-extrabold opacity-85">
                    {totalTurns} turnos disputados
                  </div>
                  {summaryBadges.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap justify-center gap-1.5">
                      {summaryBadges.map((badge) => (
                        <span
                          key={badge}
                          className="rounded border-2 border-slate-950 bg-white px-2 py-0.5 text-[11px] xl:text-sm font-black text-slate-950"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Compact 1-line turn ticker */}
        <div className="flex items-center justify-between gap-2 border-t-[2.5px] border-slate-950 bg-slate-900 px-3 py-1.5 text-[11px] xl:text-sm font-bold">
          <div className="min-w-0 truncate text-slate-200">
            {latestTurn ? (
              <>
                <span className="mr-1.5 rounded bg-yellow-400 px-1.5 py-0.5 text-[9px] xl:text-xs font-black text-slate-950">
                  T{latestTurn.turn}
                </span>
                <strong className="text-white">{actorName}</strong> → {targetName}:{' '}
                {latestTurn.isDodge ? (
                  <span className="text-sky-300">ESQUIVOU!</span>
                ) : (
                  <span className={latestTurn.isCrit ? 'text-yellow-300' : 'text-rose-300'}>
                    -{latestTurn.damage} HP
                    {latestTurn.isCrit ? ' • CRÍTICO!' : ''}
                    {latestTurn.luckEffect ? ` • ${effectLabel(latestTurn.luckEffect)}` : ''}
                    {latestTurn.petEvent && (
                      <span className="text-emerald-300"> • {petCallout(latestTurn.petEvent)}</span>
                    )}
                  </span>
                )}
              </>
            ) : (
              <span className="text-slate-400">Preparando combatentes...</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowLog((v) => !v)}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded border border-white/25 bg-slate-800 px-2 py-0.5 text-[10px] xl:text-[13px] font-extrabold text-slate-200 hover:bg-slate-700"
          >
            <UiIcon name="scroll" />
            {showLog ? 'Ocultar Log' : 'Log'}
          </button>
        </div>

        {/* Optional collapsible log */}
        {showLog && (
          <div className="max-h-36 overflow-y-auto border-t border-white/10 bg-slate-950 px-3 py-2 text-[11px] xl:text-sm">
            <div className="space-y-1">
              {combatLog.turns.slice(0, visibleCount).map((turn) => {
                const aName =
                  turn.attackerId === combatLog.attacker.id
                    ? combatLog.attacker.name
                    : combatLog.defender.name;
                const dName =
                  turn.defenderId === combatLog.attacker.id
                    ? combatLog.attacker.name
                    : combatLog.defender.name;
                return (
                  <div
                    key={turn.turn}
                    className="flex items-center justify-between rounded bg-slate-900/90 px-2 py-1 font-bold text-slate-200"
                  >
                    <span>
                      <span className="mr-1.5 text-yellow-300">T{turn.turn}</span>
                      <strong>{aName}</strong> → {dName}
                      {turn.isDodge
                        ? ' (ESQUIVOU!)'
                        : ` (-${turn.damage} HP${turn.isCrit ? ' • CRÍTICO' : ''}${
                            turn.luckEffect ? ` • ${effectLabel(turn.luckEffect)}` : ''
                          })`}
                      {turn.petEvent && (
                        <span className="text-emerald-300"> {petCallout(turn.petEvent)}</span>
                      )}
                    </span>
                    <span className="hq-title text-xs xl:text-sm text-rose-400">{turn.onomatopoeia}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Playback Controls */}
        <div className="flex items-center justify-between border-t-[3px] border-slate-950 bg-slate-950 px-4 py-2">
          <div className="text-[11px] xl:text-sm font-extrabold text-slate-300">
            Turno {visibleCount} / {totalTurns}
          </div>
          <div className="flex items-center gap-2">
            {isFinished ? (
              <button
                type="button"
                onClick={() => {
                  setVisibleCount(0);
                  setIsPlaying(true);
                }}
                className="hq-button flex cursor-pointer items-center gap-1 bg-sky-400 px-3 py-1 text-xs xl:text-sm text-slate-950"
              >
                <UiIcon name="restart" />
                Rever
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="hq-button flex cursor-pointer items-center gap-1 bg-blue-600 px-3 py-1 text-xs xl:text-sm text-white"
              >
                {isPlaying ? <UiIcon name="pause" /> : <UiIcon name="play" />}
                {isPlaying ? 'Pausar' : 'Continuar'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              className="hq-button cursor-pointer bg-yellow-300 px-3 py-1 text-xs xl:text-sm text-slate-950"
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
              className="hq-button flex cursor-pointer items-center gap-1 bg-emerald-500 px-3 py-1 text-xs xl:text-sm text-white disabled:opacity-50"
            >
              <UiIcon name="forward" />
              Pular
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
