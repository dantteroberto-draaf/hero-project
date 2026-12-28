import { useState } from 'react';
import type { EquipmentSlot, ItemRarity } from '@hero/shared';
import { getItemIconUrl } from '../assets/assetManifest';
import { BespokeItemSvg, KNOWN_ASSET_KEYS } from '../assets/items/itemIcons';
import { SlotSilhouetteIcon } from './UiIcon';

export const RARITY_BORDER_CLASS: Readonly<Record<ItemRarity, string>> = {
  comum: 'border-slate-300/75 bg-slate-900/78',
  raro: 'border-sky-400 bg-sky-950/82 shadow-[0_0_12px_rgba(56,189,248,0.48)]',
  epico: 'border-purple-400 bg-purple-950/82 shadow-[0_0_14px_rgba(192,132,252,0.58)]',
  lendario: 'border-yellow-400 bg-amber-950/85 shadow-[0_0_16px_rgba(250,204,21,0.68)]',
};

export const RARITY_BADGE_CLASS: Readonly<Record<ItemRarity, string>> = {
  comum: 'bg-slate-600 text-white',
  raro: 'bg-sky-500 text-slate-950',
  epico: 'bg-purple-500 text-white',
  lendario: 'bg-yellow-400 text-slate-950',
};

export function ItemSlotIcon({
  slot,
  className = 'h-5 w-5',
}: {
  slot: EquipmentSlot;
  className?: string;
}) {
  return <SlotSilhouetteIcon slot={slot} className={className} />;
}

function FallbackItemArtwork({
  assetKey,
  slot,
  className,
}: {
  assetKey?: string | null;
  slot: EquipmentSlot;
  className: string;
}) {
  if (assetKey && KNOWN_ASSET_KEYS.has(assetKey)) {
    return <BespokeItemSvg assetKey={assetKey} className={className} />;
  }
  return <ItemSlotIcon slot={slot} className={className} />;
}

function PngItemArtwork({
  src,
  assetKey,
  slot,
  className,
}: {
  src: string;
  assetKey: string;
  slot: EquipmentSlot;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <FallbackItemArtwork assetKey={assetKey} slot={slot} className={className} />;
  }

  return (
    <img
      src={src}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
      className={`object-contain select-none pointer-events-none ${className}`}
    />
  );
}

export function ItemArtwork({
  assetKey,
  slot,
  className = 'h-7 w-7',
}: {
  assetKey?: string | null;
  slot: EquipmentSlot;
  className?: string;
}) {
  const pngUrl = getItemIconUrl(assetKey);
  if (pngUrl && assetKey) {
    return (
      <PngItemArtwork
        key={pngUrl}
        src={pngUrl}
        assetKey={assetKey}
        slot={slot}
        className={className}
      />
    );
  }
  return <FallbackItemArtwork assetKey={assetKey} slot={slot} className={className} />;
}

/**
 * Setinha verde pixel-art apontando para cima indicando melhoria no comparativo geral.
 */
export function UpgradeArrowBadge({
  className = 'h-4 w-4',
}: {
  className?: string;
}) {
  return (
    <span
      title="Melhora seus atributos gerais"
      className={`pointer-events-none inline-flex items-center justify-center drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)] ${className}`}
    >
      <svg
        viewBox="0 0 12 12"
        className="h-full w-full"
        shapeRendering="crispEdges"
        aria-label="Upgrade de atributos"
      >
        {/* Contorno escuro */}
        <path
          d="M5 0h2v1h1v1h1v1h1v1h1v3H8v4H4V7H1V4h1V3h1V2h1V1h1V0z"
          fill="#141020"
        />
        {/* Corpo verde */}
        <path
          d="M5 1h2v1h1v1h1v1h1v2H7v4H5V6H2V4h1V3h1V2h1V1z"
          fill="#22c55e"
        />
        {/* Brilho esquerdo */}
        <path d="M5 2h1v1H5v1H4v1H3V4h1V3h1V2z" fill="#86efac" />
        {/* Sombra direita/base */}
        <path d="M6 6h1v4H6V6zm2-2h1v1H8V4z" fill="#15803d" />
      </svg>
    </span>
  );
}
