import { STAT_KEYS, STAT_LABELS_PT, type HeroStats, type StatKey } from '@hero/shared';
import { useEffect, useId, useRef, useState } from 'react';
import { StatPixelIcon } from './StatPixelIcon';
import { StatTooltip } from './StatTooltip';
import type { CombatContext } from './statDetails';

const STAT_BAR_GRADIENTS: Readonly<Record<StatKey, string>> = {
  forca: 'bg-gradient-to-b from-rose-400 via-rose-500 to-red-700',
  resistencia: 'bg-gradient-to-b from-sky-300 via-sky-500 to-blue-700',
  malandragem: 'bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-600',
  sorte: 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-green-700',
};

interface HeroStatsPanelProps {
  stats: HeroStats;
  combat: CombatContext;
  title?: string;
  className?: string;
}

/**
 * Painel de atributos: sprite ao lado da barra colorida, que mostra só o valor
 * (o nome fica no cartão explicativo e no leitor de tela).
 *
 * O cartão abre ao passar o mouse ou focar o ícone; no toque, abre e fecha a cada toque
 * e também fecha ao tocar em qualquer outro lugar.
 */
export function HeroStatsPanel({ stats, combat, title, className = '' }: HeroStatsPanelProps) {
  const tooltipId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const lastPointerType = useRef('');
  const [open, setOpen] = useState<{ stat: StatKey; anchor: HTMLElement } | null>(null);

  const isOpen = open !== null;
  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      const target = event.target as Element;
      // Os próprios ícones tratam o toque no onClick; fechar aqui reabriria o cartão
      if (listRef.current?.contains(target) && target.closest('button')) return;
      setOpen(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const maxStatValue = Math.max(20, ...STAT_KEYS.map((k) => stats[k]));

  return (
    <div
      className={`rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-2.5 text-white shadow-[0_4px_14px_rgba(0,0,0,0.45)] backdrop-blur-sm ${className}`}
    >
      {title && (
        <div className="mb-2 border-b border-white/15 pb-1 text-[10px] font-extrabold uppercase text-sky-300">
          {title}
        </div>
      )}
      <div ref={listRef} className="space-y-1 xl:space-y-2">
        {STAT_KEYS.map((key) => {
          const total = stats[key];
          const pct = Math.max(10, Math.min(100, Math.round((total / maxStatValue) * 100)));
          return (
            <div key={key} className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`${STAT_LABELS_PT[key]}: o que faz`}
                aria-describedby={open?.stat === key ? tooltipId : undefined}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setOpen({ stat: key, anchor: e.currentTarget });
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setOpen(null);
                }}
                onPointerDown={(e) => {
                  lastPointerType.current = e.pointerType;
                }}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) {
                    setOpen({ stat: key, anchor: e.currentTarget });
                  }
                }}
                onBlur={() => setOpen(null)}
                onClick={(e) => {
                  // Com mouse o cartão já está aberto pelo hover; clicar não deve escondê-lo
                  if (lastPointerType.current === 'mouse') return;
                  const anchor = e.currentTarget;
                  setOpen((prev) => (prev?.stat === key ? null : { stat: key, anchor }));
                }}
                className="relative shrink-0 cursor-help rounded transition-transform before:absolute before:-inset-x-2 before:-inset-y-0.5 hover:scale-110 focus-visible:outline-2 focus-visible:outline-yellow-300"
              >
                <StatPixelIcon
                  stat={key}
                  className="h-8 w-8 drop-shadow-[2px_2px_0_#020617] xl:h-12 xl:w-12"
                />
              </button>
              <div className="relative h-6 flex-1 overflow-hidden rounded-md border-[2.5px] border-slate-950 bg-slate-900/90 shadow-[inset_0_2px_4px_rgba(0,0,0,0.65)] xl:h-9">
                <div
                  className={`relative h-full transition-all ${STAT_BAR_GRADIENTS[key]}`}
                  style={{ width: `${pct}%` }}
                >
                  <div className="absolute inset-x-0 top-0 h-1 bg-white/30" />
                </div>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-end px-2">
                  <span className="sr-only">{STAT_LABELS_PT[key]}</span>
                  <span className="hud-value text-base text-white xl:text-[22px]">
                    {total.toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {open && (
        <StatTooltip
          id={tooltipId}
          stat={open.stat}
          stats={stats}
          combat={combat}
          anchor={open.anchor}
        />
      )}
    </div>
  );
}
