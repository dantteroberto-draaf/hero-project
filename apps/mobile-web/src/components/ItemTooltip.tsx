import {
  EQUIPMENT_SLOT_LABELS_PT,
  ITEM_RARITY_LABELS_PT,
  SPECIAL_EFFECT_LABELS_PT,
  compareItemStats,
  type HeroInventoryItem,
  type ItemTemplate,
} from '@hero/shared';
import { createPortal } from 'react-dom';
import { ItemArtwork, RARITY_BADGE_CLASS } from './ItemGlyph';
import { UiIcon } from './UiIcon';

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

  // Espelha o breakpoint xl do Tailwind, onde textos e ícones do tooltip crescem
  const isLarge = window.innerWidth >= 1280;
  const tooltipWidth = isLarge ? 320 : 256;
  const tooltipHeight = isLarge
    ? 225 + visibleRows.length * 24 + (showComparison ? 60 : 0) + (effectInfo ? 74 : 0)
    : 165 + visibleRows.length * 16 + (showComparison ? 28 : 0) + (effectInfo ? 54 : 0);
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
      className="pointer-events-none fixed z-[100] w-[256px] xl:w-[320px] rounded-xl border-[2.5px] border-slate-950 bg-slate-950/95 p-2.5 text-white shadow-[4px_4px_0_0_rgba(0,0,0,0.85)] backdrop-blur-md"
      style={{ left, top }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 xl:h-16 xl:w-16 items-center justify-center rounded-lg border border-white/25 bg-slate-900">
            <ItemArtwork
              assetKey={template.assetKey}
              slot={template.slot}
              className="h-8 w-8 xl:h-16 xl:w-16"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs xl:text-sm font-extrabold leading-tight text-yellow-300">
              {template.name}
            </div>
            <div className="mt-0.5 text-[10px] xl:text-[13px] font-bold text-slate-300">
              {EQUIPMENT_SLOT_LABELS_PT[template.slot]}
            </div>
          </div>
        </div>
        <span
          className={`shrink-0 rounded px-1.5 py-0.5 text-[8px] xl:text-[11px] font-black uppercase ${
            RARITY_BADGE_CLASS[template.rarity]
          }`}
        >
          {ITEM_RARITY_LABELS_PT[template.rarity]}
        </span>
      </div>

      {template.flavorText && (
        <p className="mt-1.5 text-[10px] xl:text-[13px] italic leading-snug text-slate-300">
          "{template.flavorText}"
        </p>
      )}

      {/* Raw Attributes + Comparison Delta vs Equipped */}
      {visibleRows.length > 0 && (
        <div className="mt-2 space-y-1 border-t border-white/15 pt-1.5 text-[10px] xl:text-[13px] font-extrabold">
          {visibleRows.map(({ key, label, colorClass }) => {
            const value = comparison.candidate[key];
            const delta = comparison.delta[key];
            return (
              <div key={key} className="flex items-center justify-between gap-2">
                <span className={colorClass}>{label}</span>
                <span className="flex items-center gap-1.5 tabular-nums xl:text-base">
                  <span className="text-white">{value}</span>
                  {showComparison && (
                    <span
                      className={`rounded px-1 text-[9px] xl:text-xs font-black ${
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
            <>
              <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-white/15 pt-1.5 text-[10px] xl:text-[13px] font-extrabold">
                <span className="text-slate-100">Total Geral</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] xl:text-xs font-black ${
                    comparison.totalDelta > 0
                      ? 'bg-emerald-500/30 text-emerald-300'
                      : comparison.totalDelta < 0
                        ? 'bg-rose-500/30 text-rose-300'
                        : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {comparison.totalDelta > 0
                    ? `▲ +${comparison.totalDelta} pts`
                    : comparison.totalDelta < 0
                      ? `▼ ${comparison.totalDelta} pts`
                      : '= 0 pts'}
                </span>
              </div>
              <div className="pt-0.5 text-[8px] xl:text-[11px] font-bold text-slate-400">
                {comparedTo
                  ? `Comparado com: ${comparedTo.template.name}`
                  : 'Slot vazio atualmente'}
              </div>
            </>
          )}
        </div>
      )}

      {/* Special Effect */}
      {effectInfo && (
        <div className="mt-1.5 rounded-lg border border-purple-400/60 bg-purple-950/75 px-2 py-1">
          <div className="flex items-center gap-1 text-[9px] xl:text-xs font-black uppercase text-purple-200">
            <UiIcon name="sparkle" />
            {effectInfo.name}
          </div>
          <div className="text-[9px] xl:text-xs leading-snug text-purple-100">{effectInfo.description}</div>
        </div>
      )}

      {/* Buy / Sell Price */}
      {(buyPricePilas || buyPriceChurros || sellPricePilas) && (
        <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-1.5 text-[10px] xl:text-[13px] font-extrabold">
          {buyPriceChurros && buyPriceChurros > 0 ? (
            <>
              <span className="text-slate-300">Preço:</span>
              <span className="flex items-center gap-1 text-pink-300">
                <UiIcon name="churro" /> {buyPriceChurros.toLocaleString('pt-BR')} Churros
              </span>
            </>
          ) : buyPricePilas && buyPricePilas > 0 ? (
            <>
              <span className="text-slate-300">Preço:</span>
              <span className="flex items-center gap-1 text-yellow-300">
                <UiIcon name="coin" /> {buyPricePilas.toLocaleString('pt-BR')} Pilas
              </span>
            </>
          ) : (
            <>
              <span className="text-slate-300">Venda (D. Márcia):</span>
              <span className="flex items-center gap-1 text-amber-300">
                <UiIcon name="coin" /> {sellPricePilas?.toLocaleString('pt-BR')} Pilas
              </span>
            </>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
