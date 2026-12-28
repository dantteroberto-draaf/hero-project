import { STAT_LABELS_PT, type HeroStats, type StatKey } from '@hero/shared';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { StatPixelIcon } from './StatPixelIcon';
import { getStatDetails, type CombatContext } from './statDetails';

const STAT_TEXT_CLASS: Readonly<Record<StatKey, string>> = {
  forca: 'text-rose-300',
  resistencia: 'text-sky-300',
  malandragem: 'text-amber-300',
  sorte: 'text-emerald-300',
};

const SCREEN_MARGIN = 8;

interface StatTooltipProps {
  id: string;
  stat: StatKey;
  stats: HeroStats;
  combat: CombatContext;
  /** Ícone ao qual o cartão fica ancorado. */
  anchor: HTMLElement;
}

/** Cartão que explica um atributo e o que ele rende em combate para o herói exibido. */
export function StatTooltip({ id, stat, stats, combat, anchor }: StatTooltipProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  // Mede o cartão real antes de pintar, para nunca sair da tela (celular deitado é baixo)
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const icon = anchor.getBoundingClientRect();
    const { width, height } = card.getBoundingClientRect();
    setPosition({
      left: Math.max(
        SCREEN_MARGIN,
        Math.min(window.innerWidth - width - SCREEN_MARGIN, icon.right + 10),
      ),
      top: Math.max(
        SCREEN_MARGIN,
        Math.min(window.innerHeight - height - SCREEN_MARGIN, icon.top - 8),
      ),
    });
  }, [anchor, stat]);

  const { description, facts, versus, note } = getStatDetails(stat, stats, combat);
  const color = STAT_TEXT_CLASS[stat];

  return createPortal(
    <div
      ref={cardRef}
      id={id}
      role="tooltip"
      className="pointer-events-none fixed z-[100] w-[272px] rounded-xl border-[2.5px] border-slate-950 bg-slate-950 p-2.5 text-white shadow-[4px_4px_0_0_rgba(0,0,0,0.85)] xl:w-[348px] xl:p-3.5"
      style={{
        left: position?.left ?? 0,
        top: position?.top ?? 0,
        visibility: position ? 'visible' : 'hidden',
      }}
    >
      <div className="flex items-center gap-2.5">
        <StatPixelIcon stat={stat} className="h-9 w-9 shrink-0 xl:h-12 xl:w-12" />
        <span className={`flex-1 text-sm font-extrabold xl:text-lg ${color}`}>
          {STAT_LABELS_PT[stat]}
        </span>
        <span className="hud-value text-xl xl:text-3xl">
          {stats[stat].toLocaleString('pt-BR')}
        </span>
      </div>

      <p className="mt-1.5 text-[11px] font-semibold leading-snug text-slate-200 xl:text-sm">
        {description}
      </p>

      <div className="mt-2 space-y-1 border-t border-white/15 pt-2 text-[11px] font-bold xl:space-y-1.5 xl:text-sm">
        {facts.map((fact) => (
          <div key={fact.label} className="flex items-baseline justify-between gap-2">
            <span className="text-slate-300">{fact.label}</span>
            <span className={`text-sm font-extrabold tabular-nums xl:text-lg ${color}`}>
              {fact.value}
            </span>
          </div>
        ))}

        {versus && (
          <table className="w-full table-fixed text-right tabular-nums">
            <thead>
              <tr className="align-bottom text-[9px] leading-tight text-slate-400 xl:text-xs">
                <th scope="col" className="w-[24%] text-left font-bold">
                  Rival
                </th>
                {versus.rivals.map((rival) => (
                  <th key={rival.label} scope="col" className="font-bold">
                    {rival.label}
                    <span className="block text-slate-300">
                      {rival.value.toLocaleString('pt-BR')}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {versus.rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="text-left font-bold text-slate-300">
                    {row.label}
                  </th>
                  {row.chances.map((chance, i) => (
                    <td
                      key={versus.rivals[i]?.label}
                      className={`pt-1 text-xs font-extrabold xl:text-base ${color}`}
                    >
                      {chance}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="mt-2 text-[10px] font-semibold leading-snug text-slate-400 xl:text-xs">
        {note}
      </p>
    </div>,
    document.body,
  );
}
