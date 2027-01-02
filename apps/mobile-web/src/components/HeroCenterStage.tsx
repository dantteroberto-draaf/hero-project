import {
  EQUIPMENT_SLOT_LABELS_PT,
  HERO_POSE_CATALOG,
  compareItemStats,
  type EquipmentSlot,
  type HeroInventoryItem,
} from '@hero/shared';
import { UiIcon } from './UiIcon';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  useEquipItem,
  useSelectPose,
  useUnequipItem,
  useUpdateHeroAppearance,
} from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';
import { resolveVisualItems } from './HeroCanvas';
import { HeroOnStage } from './HeroOnStage';
import { HeroStatsPanel } from './HeroStatsPanel';
import {
  ItemArtwork,
  ItemSlotIcon,
  RARITY_BORDER_CLASS,
  UpgradeArrowBadge,
} from './ItemGlyph';
import { ItemTooltip, type TooltipTarget } from './ItemTooltip';

const POSE_LABELS: Readonly<Record<string, string>> = Object.fromEntries(
  HERO_POSE_CATALOG.map((p) => [p.id, p.shortLabel]),
);

const LEFT_SLOTS: readonly EquipmentSlot[] = ['cape', 'suit', 'belt'];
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
  const updateAppearance = useUpdateHeroAppearance();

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

  // Fecha tooltip ao tocar/clicar fora em telas mobile
  useEffect(() => {
    if (!tooltip) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-item-tile="true"]')) {
        setTooltip(null);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [Boolean(tooltip)]);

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
        showItemTooltip(current.item, e.clientX, e.clientY, current.source === 'backpack');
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
        data-item-tile="true"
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
        className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border-2 backdrop-blur-sm transition-all sm:h-16 sm:w-16 xl:h-[84px] xl:w-[84px] low:h-[52px] low:w-[52px] ${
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
        {displayed?.template ? (
          <ItemArtwork
            assetKey={displayed.template.assetKey}
            slot={slot}
            className="h-10 w-10 drop-shadow-[1px_1px_0_#0b0f19] low:h-8 low:w-8 xl:-mb-1 xl:h-16 xl:w-16"
          />
        ) : (
          <ItemSlotIcon
            slot={slot}
            className={`h-8 w-8 xl:h-12 xl:w-12 ${
              isValidDropTarget ? 'text-yellow-200' : 'text-white/45'
            }`}
          />
        )}
        <span className="mt-0.5 max-w-full truncate px-1 text-[8px] xl:text-[11px] font-extrabold uppercase text-white/90">
          {isValidDropTarget ? 'Solte!' : EQUIPMENT_SLOT_LABELS_PT[slot].split(' ')[0]}
        </span>
        {transmog && !isValidDropTarget && (
          <UiIcon name="sparkle" className="absolute right-1 top-1 h-4 w-4 xl:h-6 xl:w-6" />
        )}
      </button>
    );
  };

  const isUnequipTargetActive = Boolean(dragState?.active && dragState.source === 'slot');

  return (
    <div className="grid h-full w-full grid-cols-12 items-stretch gap-2 px-3 pb-[86px] xl:pb-[106px] low:pb-[74px] pt-14 xl:pt-[74px]">
      {/* LEFT COLUMN: Stats panel + Unequipped Backpack (also drop zone to unequip!) */}
      <aside className="col-span-3 flex min-h-0 flex-col gap-2">
        <HeroStatsPanel
          stats={effectiveStats.stats}
          combat={{
            level: heroData.hero.level,
            weaponDamage: effectiveStats.weaponDamage,
            specialEffects: effectiveStats.specialEffects,
          }}
        />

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
            <span className="flex items-center gap-1 text-[10px] xl:text-[13px] font-extrabold uppercase text-amber-300">
              <UiIcon name="backpack" />
              Mochila ({backpackItems.length})
            </span>
            <span className="text-[8px] xl:text-[11px] font-bold text-slate-300">
              {isUnequipTargetActive ? 'Solte aqui!' : 'Arraste p/ equipar'}
            </span>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-3 content-start gap-1.5 overflow-y-auto pr-0.5">
            {backpackItems.map((item) => {
              const tpl = item.template;
              if (!tpl) return null;
              const isSelected = item.id === selectedItemId;
              const isBeingDragged = dragState?.active && dragState.item.id === item.id;
              const equippedInSlot = items.find(
                (i) => i.isEquipped && i.template?.slot === tpl.slot,
              );
              const isUpgrade =
                compareItemStats(
                  { template: tpl, bonusStats: item.bonusStats },
                  equippedInSlot?.template
                    ? { template: equippedInSlot.template, bonusStats: equippedInSlot.bonusStats }
                    : null,
                ).totalDelta > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-item-tile="true"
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
                  className={`relative flex aspect-square cursor-grab touch-none select-none items-center justify-center rounded-lg border-2 p-1 text-center transition-all active:cursor-grabbing ${
                    RARITY_BORDER_CLASS[tpl.rarity]
                  } ${isSelected ? 'ring-2 ring-yellow-300' : ''} ${
                    isBeingDragged ? 'opacity-35 scale-95' : 'hover:scale-[1.04]'
                  }`}
                >
                  {isUpgrade && (
                    <UpgradeArrowBadge className="absolute left-0.5 top-0.5 z-10 h-3.5 w-3.5 xl:h-5 xl:w-5" />
                  )}
                  <ItemArtwork
                    assetKey={tpl.assetKey}
                    slot={tpl.slot}
                    className="h-10 w-10 drop-shadow-[1px_1px_0_#0b0f19] sm:h-12 sm:w-12 xl:h-[72px] xl:w-[72px]"
                  />
                  {item.isTransmog && (
                    <UiIcon name="sparkle" className="absolute right-0.5 top-0.5 h-4 w-4 xl:h-6 xl:w-6" />
                  )}
                </button>
              );
            })}
            {backpackItems.length === 0 && (
              <div className="col-span-3 py-4 text-center text-[10px] xl:text-[13px] font-bold text-slate-400">
                {isUnequipTargetActive
                  ? 'Solte aqui para guardar o item!'
                  : 'Mochila vazia (arraste um item equipado para guardar)'}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* CENTER STAGE */}
      <section className="relative col-span-5 flex h-full min-h-0 flex-col items-center justify-end">
        {/* Seletor de pose discreto no topo para deixar os pés livres no chão da cena */}
        <div className="z-20 mb-auto mt-1 flex max-w-full flex-wrap justify-center gap-1 low:mt-0 low:flex-nowrap low:gap-0 low:p-0.5 rounded-full border-2 border-slate-950 bg-slate-950/72 p-1 backdrop-blur-sm">
          {unlockedPoseIds.map((poseId) => (
            <button
              key={poseId}
              type="button"
              disabled={selectPose.isPending}
              onClick={() => selectPose.mutate(poseId)}
              className={`cursor-pointer whitespace-nowrap rounded-full px-2.5 py-0.5 text-[9px] low:px-1.5 xl:text-xs font-extrabold transition-colors ${
                hero.activePoseId === poseId
                  ? 'bg-yellow-400 text-slate-950'
                  : 'text-slate-200 hover:bg-slate-800'
              }`}
            >
              {POSE_LABELS[poseId] ?? poseId}
            </button>
          ))}
          {visualItems.some((item) => item.template?.slot === 'weapon') && (
            <button
              type="button"
              disabled={updateAppearance.isPending}
              onClick={() =>
                updateAppearance.mutate({
                  avatarConfig: {
                    ...hero.avatarConfig,
                    showWeapon: hero.avatarConfig.showWeapon === false,
                  },
                })
              }
              title="Alternar pose com ou sem arma"
              className={`flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] low:px-1.5 xl:text-xs font-extrabold transition-colors ${
                hero.avatarConfig.showWeapon !== false
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-slate-700 text-slate-200'
              }`}
            >
              <UiIcon name="sword" />
              {hero.avatarConfig.showWeapon !== false ? 'Arma ON' : 'Arma OFF'}
            </button>
          )}
        </div>

        <div className="relative flex min-h-0 w-full flex-1 items-end justify-center">
          <div className="absolute left-0 top-[42%] z-20 flex -translate-y-1/2 flex-col gap-2.5 low:top-1/2 low:gap-1">
            {LEFT_SLOTS.map(renderSlotTile)}
          </div>

          <div className="flex h-full min-h-0 flex-1 items-end justify-center">
            <HeroOnStage
              pet={heroData.equippedPet}
              poseId={hero.activePoseId}
              avatarConfig={hero.avatarConfig}
              visualItems={visualItems}
              className="h-full max-h-[600px] min-h-0"
            />
          </div>

          <div className="absolute right-0 top-[42%] z-20 flex -translate-y-1/2 flex-col gap-2.5 low:top-1/2 low:gap-1">
            {RIGHT_SLOTS.map(renderSlotTile)}
          </div>
        </div>
      </section>

      {/* RIGHT COLUMN */}
      <aside className="col-span-4 flex min-h-0 flex-col">
        {hoveredSellZone && dragState?.active && dragState.source === 'backpack' && (
          <div className="mb-1 rounded-lg border-2 border-amber-300 bg-amber-950/90 px-2 py-1 text-center text-[10px] xl:text-[13px] font-extrabold text-amber-200">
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
            className={`pointer-events-none fixed z-[110] flex h-14 w-14 xl:h-20 xl:w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-xl border-2 shadow-2xl ${
              RARITY_BORDER_CLASS[dragState.item.template.rarity]
            }`}
            style={{ left: dragState.x, top: dragState.y }}
          >
            <ItemArtwork
              assetKey={dragState.item.template.assetKey}
              slot={dragState.item.template.slot}
              className="h-9 w-9 xl:h-16 xl:w-16 drop-shadow-[1px_1px_0_#0b0f19]"
            />
            <span className="max-w-full truncate px-1 text-[7px] xl:text-[10px] font-extrabold text-white">
              {EQUIPMENT_SLOT_LABELS_PT[dragState.item.template.slot].split(' ')[0]}
            </span>
          </div>,
          document.body,
        )}
    </div>
  );
}
