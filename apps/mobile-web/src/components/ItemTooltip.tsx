import {
  EQUIPMENT_SLOT_LABELS_PT,
  ITEM_RARITY_LABELS_PT,
  SPECIAL_EFFECT_LABELS_PT,
  compareItemStats,
  type HeroInventoryItem,
  type ItemTemplate,
} from '@hero/shared';
import { Coins, Cookie, Sparkles } from 'lucide-react';
import { createPortal } from 'react-dom';
import { RARITY_BADGE_CLASS } from './ItemGlyph';

export interface TooltipTarget {
  template: ItemTemplate;
  bonusStats?: HeroInventoryItem['bonusStats'];
  itemLevel?: number;
  sellPricePilas?: number;
  buyPricePilas?: number;
  buyPriceChurros?: number;
  comparedTo?: {
    template: ItemTemplate;
    bonusStats?: HeroInventoryItem['bonusStats'];
  } | null;
  showComparison?: boolean;
  x: number;
  y: number;
}

const STAT_ROWS = [
  { key: 'forca', label: 'Força', colorClass: 'text-rose-300' },
  { key: 'resistencia', label: 'Resistência', colorClass: 'text-sky-300' },
  { key: 'malandragem', label: 'Malandragem', colorClass: 'text-amber-300' },
  { key: 'sorte', label: 'Sorte', colorClass: 'text-emerald-300' },
  { key: 'weaponDamage', label: 'Dano Arma', colorClass: 'text-yellow-200' },
] as const;

export function ItemTooltip({ target }: { target: TooltipTarget | null }) {
  if (!target || typeof document === 'undefined') return null;

  const {
    template,
    bonusStats = {},
    sellPricePilas,
    buyPricePilas,
    buyPriceChurros,
    comparedTo = null,
    showComparison = false,
  } = target;

  const comparison = compareItemStats({ template, bonusStats }, comparedTo);
  const effectInfo = template.specialEffectKey
    ? SPECIAL_EFFECT_LABELS_PT[template.specialEffectKey] ?? {
        name: template.specialEffectKey,
        description: 'Efeito especial ativado com Sorte em combate.',
      }
    : null;

  const visibleRows = STAT_ROWS.filter(
    ({ key }) =>
      comparison.candidate[key] > 0 || (showComparison && comparison.equipped[key] > 0),
  );

  const tooltipWidth = 256;
  const tooltipHeight = 165 + visibleRows.length * 16 + (effectInfo ? 54 : 0);
  const left = Math.max(
    8,
    Math.min(window.innerWidth - tooltipWidth - 8, target.x + 14),
  );
  const top = Math.max(
    8,
    Math.min(window.innerHeight - tooltipHeight - 8, target.y - 12),
  );

  return createPortal(
    <div
      className="pointer-events-none fixed z-[100] w-[256px] rounded-xl border-[2.5px] border-slate-950 bg-slate-950/95 p-2.5 text-white shadow-[4px_4px_0_0_rgba(0,0,0,0.85)] backdrop-blur-md"
      style={{ left, top }}
    >
      <div className="flex items-start justify-between gap-1.5">
        <div className="min-w-0">
          <div className="text-xs font-extrabold leading-tight text-yellow-300">
            {template.name}
          </div>
          <div className="mt-0.5 text-[10px] font-bold text-slate-300">
            {EQUIPMENT_SLOT_LABELS_PT[template.slot]}
          </div>
        </div>
        <span
          className={`shrink-0 rounded px-1.5 py-0.5 text-[8px] font-black uppercase ${
            RARITY_BADGE_CLASS[template.rarity]
          }`}
        >
          {ITEM_RARITY_LABELS_PT[template.rarity]}
        </span>
      </div>

      {template.flavorText && (
        <p className="mt-1.5 text-[10px] italic leading-snug text-slate-300">
          "{template.flavorText}"
        </p>
      )}

      {/* Raw Attributes + Comparison Delta vs Equipped */}
      {visibleRows.length > 0 && (
        <div className="mt-2 space-y-1 border-t border-white/15 pt-1.5 text-[10px] font-extrabold">
          {visibleRows.map(({ key, label, colorClass }) => {
            const value = comparison.candidate[key];
            const delta = comparison.delta[key];
            return (
              <div key={key} className="flex items-center justify-between gap-2">
                <span className={colorClass}>{label}</span>
                <span className="flex items-center gap-1.5 font-mono">
                  <span className="text-white">{value}</span>
                  {showComparison && (
                    <span
                      className={`rounded px-1 text-[9px] font-black ${
                        delta > 0
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : delta < 0
                            ? 'bg-rose-500/25 text-rose-300'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : '='}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
          {showComparison && (
            <div className="pt-0.5 text-[8px] font-bold text-slate-400">
              {comparedTo
                ? `Comparado com: ${comparedTo.template.name}`
                : 'Slot vazio atualmente'}
            </div>
          )}
        </div>
      )}

      {/* Special Effect */}
      {effectInfo && (
        <div className="mt-1.5 rounded-lg border border-purple-400/60 bg-purple-950/75 px-2 py-1">
          <div className="flex items-center gap-1 text-[9px] font-black uppercase text-purple-200">
            <Sparkles className="h-3 w-3 text-purple-300" />
            {effectInfo.name}
          </div>
          <div className="text-[9px] leading-snug text-purple-100">{effectInfo.description}</div>
        </div>
      )}

      {/* Buy / Sell Price */}
      {(buyPricePilas || buyPriceChurros || sellPricePilas) && (
        <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-1.5 text-[10px] font-extrabold">
          {buyPriceChurros && buyPriceChurros > 0 ? (
            <>
              <span className="text-slate-300">Preço:</span>
              <span className="flex items-center gap-1 text-pink-300">
                <Cookie className="h-3 w-3" /> {buyPriceChurros} Churros
              </span>
            </>
          ) : buyPricePilas && buyPricePilas > 0 ? (
            <>
              <span className="text-slate-300">Preço:</span>
              <span className="flex items-center gap-1 text-yellow-300">
                <Coins className="h-3 w-3" /> {buyPricePilas} Pilas
              </span>
            </>
          ) : (
            <>
              <span className="text-slate-300">Venda (D. Márcia):</span>
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="h-3 w-3" /> {sellPricePilas} Pilas
              </span>
            </>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
