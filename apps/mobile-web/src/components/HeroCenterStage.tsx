import {
  EQUIPMENT_SLOT_LABELS_PT,
  STAT_KEYS,
  STAT_LABELS_PT,
  type EquipmentSlot,
  type HeroInventoryItem,
  type StatKey,
} from '@hero/shared';
import { Backpack, GripVertical, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useEquipItem, useSelectPose, useUnequipItem } from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';
import { HeroCanvas, resolveVisualItems } from './HeroCanvas';
import { ItemSlotIcon, RARITY_BORDER_CLASS } from './ItemGlyph';
import { ItemTooltip, type TooltipTarget } from './ItemTooltip';

const STAT_BAR_COLORS: Readonly<Record<StatKey, string>> = {
  forca: 'bg-rose-500',
  resistencia: 'bg-sky-500',
  malandragem: 'bg-amber-400',
  sorte: 'bg-emerald-400',
};

const POSE_LABELS: Readonly<Record<string, string>> = {
  maos_na_cintura: 'Cintura',
  bracos_cruzados: 'Cruzados',
};

const LEFT_SLOTS: readonly EquipmentSlot[] = ['cape', 'chest', 'legs'];
const RIGHT_SLOTS: readonly EquipmentSlot[] = ['head', 'weapon', 'boots'];

interface DragState {
  item: HeroInventoryItem;
  source: 'backpack' | 'slot';
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
}

interface HeroCenterStageProps {
  heroData: FullHeroPayload;
  items: readonly HeroInventoryItem[];
  selectedItemId?: string | null;
  onSelectItem?: (item: HeroInventoryItem) => void;
  onSellDrop?: (item: HeroInventoryItem) => void;
  onFeedback?: (msg: { type: 'ok' | 'err'; text: string }) => void;
  onDraggingChange?: (dragging: HeroInventoryItem | null) => void;
  rightPanel: ReactNode;
}

export function HeroCenterStage({
  heroData,
  items,
  selectedItemId = null,
  onSelectItem,
  onSellDrop,
  onFeedback,
  onDraggingChange,
  rightPanel,
}: HeroCenterStageProps) {
  const selectPose = useSelectPose();
  const equipItem = useEquipItem();
  const unequipItem = useUnequipItem();

  const [tooltip, setTooltip] = useState<TooltipTarget | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoveredSellZone, setHoveredSellZone] = useState(false);
  const [hoveredBackpackZone, setHoveredBackpackZone] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = dragState;

  const { hero, effectiveStats, unlockedPoseIds } = heroData;
  const visualItems = resolveVisualItems(items);
  // Itens equipados ficam APENAS nos slots ao redor do herói, nunca na mochila!
  const backpackItems = items.filter((item) => !item.isEquipped);
  const maxStatValue = Math.max(20, ...STAT_KEYS.map((k) => effectiveStats.stats[k]));

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;
      const dist = Math.hypot(e.clientX - current.startX, e.clientY - current.startY);
      const isNowActive = current.active || dist >= 6;
      if (isNowActive && !current.active) {
        setTooltip(null);
        onDraggingChange?.(current.item);
      }
      setDragState({
        ...current,
        x: e.clientX,
        y: e.clientY,
        active: isNowActive,
      });

      if (isNowActive) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (onSellDrop && current.source === 'backpack') {
          setHoveredSellZone(Boolean(el?.closest('[data-drop-sell="true"]')));
        }
        if (current.source === 'slot') {
          setHoveredBackpackZone(Boolean(el?.closest('[data-drop-backpack="true"]')));
        }
      }
    };

    const handleUp = (e: PointerEvent) => {
      const current = dragRef.current;
      setDragState(null);
      setHoveredSellZone(false);
      setHoveredBackpackZone(false);
      onDraggingChange?.(null);

      if (!current) return;

      if (!current.active) {
        onSelectItem?.(current.item);
        return;
      }

      const targetEl = document.elementFromPoint(e.clientX, e.clientY);

      // Arrastar de um slot equipado de volta para a mochila → desequipar!
      if (current.source === 'slot') {
        if (targetEl?.closest('[data-drop-backpack="true"]')) {
          unequipItem.mutate(current.item.id, {
            onSuccess: () =>
              onFeedback?.({
                type: 'ok',
                text: `${current.item.template?.name ?? 'Item'} voltou para a mochila!`,
              }),
            onError: (err) => onFeedback?.({ type: 'err', text: err.message }),
          });
          return;
        }
        if (targetEl?.closest('[data-drop-sell="true"]')) {
          onFeedback?.({
            type: 'err',
            text: 'Desequipe o item na Mochila antes de vendê-lo para a Dona Márcia.',
          });
          return;
        }
        return;
      }

      // Arrastar da mochila para o Caixa da Dona Márcia → vender
      const sellZone = targetEl?.closest('[data-drop-sell="true"]');
      if (sellZone && onSellDrop) {
        onSellDrop(current.item);
        return;
      }

      // Arrastar da mochila para o slot correspondente → equipar
      const slotZone = targetEl?.closest('[data-drop-slot]');
      if (slotZone) {
        const droppedSlot = slotZone.getAttribute('data-drop-slot') as EquipmentSlot;
        const itemSlot = current.item.template?.slot;
        if (itemSlot && droppedSlot === itemSlot) {
          equipItem.mutate(current.item.id, {
            onSuccess: () =>
              onFeedback?.({
                type: 'ok',
                text: `${current.item.template?.name ?? 'Item'} equipado!`,
              }),
            onError: (err) => onFeedback?.({ type: 'err', text: err.message }),
          });
        } else if (itemSlot) {
          onFeedback?.({
            type: 'err',
            text: `Este item pertence ao slot ${EQUIPMENT_SLOT_LABELS_PT[itemSlot]}!`,
          });
        }
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [Boolean(dragState), equipItem, unequipItem, onDraggingChange, onFeedback, onSelectItem, onSellDrop]);

  const showItemTooltip = (
    item: HeroInventoryItem,
    x: number,
    y: number,
    compareWithEquipped: boolean,
  ) => {
    if (dragRef.current?.active || !item.template) return;
    const equippedInSlot = compareWithEquipped
      ? items.find((i) => i.isEquipped && i.template?.slot === item.template?.slot) ?? null
      : null;

    setTooltip({
      template: item.template,
      bonusStats: item.bonusStats,
      sellPricePilas: item.sellPricePilas,
      showComparison: compareWithEquipped,
      comparedTo: equippedInSlot?.template
        ? { template: equippedInSlot.template, bonusStats: equippedInSlot.bonusStats }
        : null,
      x,
      y,
    });
  };

  const renderSlotTile = (slot: EquipmentSlot) => {
    const equipped = items.find((i) => i.isEquipped && i.template?.slot === slot);
    const transmog = items.find((i) => i.isTransmog && i.template?.slot === slot);
    const displayed = transmog ?? equipped;
    const isSelected = Boolean(displayed && displayed.id === selectedItemId);
    const isValidDropTarget = Boolean(
      dragState?.active &&
        dragState.source === 'backpack' &&
        dragState.item.template?.slot === slot,
    );
    const isBeingDraggedOut = Boolean(
      dragState?.active && dragState.source === 'slot' && equipped?.id === dragState.item.id,
    );

    return (
      <button
        key={slot}
        type="button"
        data-drop-slot={slot}
        onPointerDown={(e) => {
          if (!equipped || (e.button !== 0 && e.pointerType === 'mouse')) return;
          setDragState({
            item: equipped,
            source: 'slot',
            startX: e.clientX,
            startY: e.clientY,
            x: e.clientX,
            y: e.clientY,
            active: false,
          });
        }}
        onMouseEnter={(e) =>
          displayed && showItemTooltip(displayed, e.clientX, e.clientY, false)
        }
        onMouseMove={(e) =>
          displayed && showItemTooltip(displayed, e.clientX, e.clientY, false)
        }
        onMouseLeave={() => setTooltip(null)}
        onClick={(e) => {
          if (!displayed) return;
          onSelectItem?.(displayed);
          const rect = e.currentTarget.getBoundingClientRect();
          showItemTooltip(displayed, rect.right, rect.top, false);
        }}
        className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border-2 backdrop-blur-sm transition-all sm:h-16 sm:w-16 ${
          displayed?.template
            ? `${RARITY_BORDER_CLASS[displayed.template.rarity]} cursor-grab touch-none select-none active:cursor-grabbing`
            : 'border-white/30 bg-slate-900/45 hover:bg-slate-800/55'
        } ${isSelected ? 'scale-105 ring-2 ring-yellow-300' : ''} ${
          isBeingDraggedOut ? 'opacity-35 scale-95' : ''
        } ${
          isValidDropTarget
            ? 'scale-110 border-yellow-300 bg-yellow-400/35 ring-4 ring-yellow-300 animate-pulse'
            : ''
        }`}
      >
        <ItemSlotIcon
          slot={slot}
          className={`h-6 w-6 ${
            isValidDropTarget ? 'text-yellow-200' : displayed ? 'text-yellow-200' : 'text-white/45'
          }`}
        />
        <span className="mt-0.5 max-w-full truncate px-1 text-[8px] font-extrabold uppercase text-white/90">
          {isValidDropTarget ? 'Solte!' : EQUIPMENT_SLOT_LABELS_PT[slot].split(' ')[0]}
        </span>
        {transmog && !isValidDropTarget && (
          <Sparkles className="absolute right-1 top-1 h-3 w-3 text-purple-300" />
        )}
      </button>
    );
  };

  const isUnequipTargetActive = Boolean(dragState?.active && dragState.source === 'slot');

  return (
    <div className="grid h-full w-full grid-cols-12 items-stretch gap-2 px-3 pb-16 pt-14">
      {/* LEFT COLUMN: Stats panel + Unequipped Backpack (also drop zone to unequip!) */}
      <aside className="col-span-3 flex min-h-0 flex-col gap-2">
        <div className="rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 p-2.5 text-white shadow-[0_4px_14px_rgba(0,0,0,0.45)] backdrop-blur-sm">
          <div className="space-y-1.5">
            {STAT_KEYS.map((key) => {
              const total = effectiveStats.stats[key];
              const pct = Math.min(100, Math.round((total / maxStatValue) * 100));
              return (
                <div key={key} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[10px] font-extrabold">
                    <span className="text-slate-200">{STAT_LABELS_PT[key]}</span>
                    <span className="font-mono text-yellow-300">{total}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full border border-slate-950 bg-slate-800">
                    <div
                      className={`h-full ${STAT_BAR_COLORS[key]} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Backpack Grid (ONLY unequipped items + drop zone to unequip!) */}
        <div
          data-drop-backpack="true"
          className={`flex min-h-0 flex-1 flex-col rounded-xl border-[2.5px] p-2 text-white shadow-[0_4px_14px_rgba(0,0,0,0.45)] backdrop-blur-sm transition-all ${
            isUnequipTargetActive
              ? hoveredBackpackZone
                ? 'border-sky-300 bg-sky-900/80 ring-4 ring-sky-300'
                : 'animate-pulse border-sky-400 bg-slate-950/85 ring-2 ring-sky-400'
              : 'border-slate-950 bg-slate-950/72'
          }`}
        >
          <div className="mb-1 flex items-center justify-between px-0.5">
            <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-amber-300">
              <Backpack className="h-3.5 w-3.5" />
              Mochila ({backpackItems.length})
            </span>
            <span className="text-[8px] font-bold text-slate-300">
              {isUnequipTargetActive ? 'Solte aqui!' : 'Arraste p/ equipar'}
            </span>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-1.5 overflow-y-auto pr-0.5">
            {backpackItems.map((item) => {
              const tpl = item.template;
              if (!tpl) return null;
              const isSelected = item.id === selectedItemId;
              const isBeingDragged = dragState?.active && dragState.item.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onPointerDown={(e) => {
                    if (e.button !== 0 && e.pointerType === 'mouse') return;
                    setDragState({
                      item,
                      source: 'backpack',
                      startX: e.clientX,
                      startY: e.clientY,
                      x: e.clientX,
                      y: e.clientY,
                      active: false,
                    });
                  }}
                  onMouseEnter={(e) => showItemTooltip(item, e.clientX, e.clientY, true)}
                  onMouseMove={(e) => showItemTooltip(item, e.clientX, e.clientY, true)}
                  onMouseLeave={() => setTooltip(null)}
                  className={`relative flex aspect-square cursor-grab touch-none select-none flex-col items-center justify-center rounded-lg border-2 p-1 text-center transition-all active:cursor-grabbing ${
                    RARITY_BORDER_CLASS[tpl.rarity]
                  } ${isSelected ? 'ring-2 ring-yellow-300' : ''} ${
                    isBeingDragged ? 'opacity-35 scale-95' : 'hover:scale-[1.03]'
                  }`}
                >
                  <GripVertical className="absolute bottom-0.5 right-0.5 h-3 w-3 text-white/35" />
                  <ItemSlotIcon slot={tpl.slot} className="h-5 w-5 text-white" />
                  <span className="mt-0.5 line-clamp-2 text-[8px] font-bold leading-tight text-slate-100">
                    {tpl.name}
                  </span>
                  {item.isTransmog && (
                    <Sparkles className="absolute right-0.5 top-0.5 h-3 w-3 text-purple-300" />
                  )}
                </button>
              );
            })}
            {backpackItems.length === 0 && (
              <div className="col-span-2 py-4 text-center text-[10px] font-bold text-slate-400">
                {isUnequipTargetActive
                  ? 'Solte aqui para guardar o item!'
                  : 'Mochila vazia (arraste um item equipado para guardar)'}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* CENTER STAGE */}
      <section className="col-span-5 flex flex-col items-center justify-center">
        <div className="flex w-full items-center justify-center gap-2 sm:gap-4">
          <div className="flex flex-col gap-2.5">{LEFT_SLOTS.map(renderSlotTile)}</div>

          <div className="flex flex-col items-center">
            <HeroCanvas
              poseId={hero.activePoseId}
              avatarConfig={hero.avatarConfig}
              visualItems={visualItems}
              className="h-60 w-48 sm:h-72 sm:w-56"
            />
            <div className="mt-1 flex gap-1.5 rounded-full border-2 border-slate-950 bg-slate-950/70 p-1 backdrop-blur-sm">
              {unlockedPoseIds.map((poseId) => (
                <button
                  key={poseId}
                  type="button"
                  disabled={selectPose.isPending}
                  onClick={() => selectPose.mutate(poseId)}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[9px] font-extrabold transition-colors ${
                    hero.activePoseId === poseId
                      ? 'bg-yellow-400 text-slate-950'
                      : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {POSE_LABELS[poseId] ?? poseId}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">{RIGHT_SLOTS.map(renderSlotTile)}</div>
        </div>
      </section>

      {/* RIGHT COLUMN */}
      <aside className="col-span-4 flex min-h-0 flex-col">
        {hoveredSellZone && dragState?.active && dragState.source === 'backpack' && (
          <div className="mb-1 rounded-lg border-2 border-amber-300 bg-amber-950/90 px-2 py-1 text-center text-[10px] font-extrabold text-amber-200">
            Solte no Caixa para vender por {dragState.item.sellPricePilas} Pilas!
          </div>
        )}
        {rightPanel}
      </aside>

      <ItemTooltip target={tooltip} />

      {dragState?.active &&
        dragState.item.template &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`pointer-events-none fixed z-[110] flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-xl border-2 shadow-2xl ${
              RARITY_BORDER_CLASS[dragState.item.template.rarity]
            }`}
            style={{ left: dragState.x, top: dragState.y }}
          >
            <ItemSlotIcon slot={dragState.item.template.slot} className="h-6 w-6 text-yellow-200" />
            <span className="max-w-full truncate px-1 text-[7px] font-extrabold text-white">
              {EQUIPMENT_SLOT_LABELS_PT[dragState.item.template.slot].split(' ')[0]}
            </span>
          </div>,
          document.body,
        )}
    </div>
  );
}
