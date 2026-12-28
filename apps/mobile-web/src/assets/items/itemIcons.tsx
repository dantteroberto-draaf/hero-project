import { getItem25DRuns, ITEM_25D_KEYS } from '../pixel/itemIcons25D';
import { PixelSpriteSvg, type PixelRun } from '../pixel/pixelEngine';

export const KNOWN_ASSET_KEYS: ReadonlySet<string> = ITEM_25D_KEYS;

/** Menor janela exibida: evita que itens baixinhos (chinelo, óculos) fiquem com pixel gigante. */
const MIN_CROP = 24;

interface CroppedItem {
  runs: PixelRun[];
  viewBox: string;
}

const CROP_CACHE = new Map<string, CroppedItem>();

/**
 * Remove a margem vazia e a sombra de chão da grade 32×32, para o desenho do item
 * ocupar o quadro inteiro em vez de sobrar espaço em volta.
 */
function getCroppedItem(assetKey: string): CroppedItem | null {
  const cached = CROP_CACHE.get(assetKey);
  if (cached) return cached;
  const runs = getItem25DRuns(assetKey)?.filter((run) => !run.fill.startsWith('rgba'));
  if (!runs?.length) return null;

  const left = Math.min(...runs.map((r) => r.x));
  const right = Math.max(...runs.map((r) => r.x + r.w));
  const top = Math.min(...runs.map((r) => r.y));
  const bottom = Math.max(...runs.map((r) => r.y + 1));
  const w = Math.max(MIN_CROP, right - left);
  const h = Math.max(MIN_CROP, bottom - top);
  const x = Math.floor((left + right - w) / 2);
  const y = Math.floor((top + bottom - h) / 2);

  const cropped = { runs, viewBox: `${x} ${y} ${w} ${h}` };
  CROP_CACHE.set(assetKey, cropped);
  return cropped;
}

export function BespokeItemSvg({
  assetKey,
  className = 'h-7 w-7',
}: {
  assetKey: string;
  className?: string;
}) {
  const item = getCroppedItem(assetKey);
  if (!item) return null;
  return (
    <PixelSpriteSvg
      width={32}
      height={32}
      runs={item.runs}
      viewBox={item.viewBox}
      className={className}
      ariaLabel={`Item 2.5D ${assetKey}`}
    />
  );
}
