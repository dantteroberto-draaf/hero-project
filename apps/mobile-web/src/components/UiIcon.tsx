import { PixelSpriteSvg } from '../assets/pixel/pixelEngine';
import {
  getEmblemRuns,
  getSlotSilhouetteRuns,
  getUiIcon,
  type EmblemSymbol,
  type SlotSilhouette,
  type UiIconName,
} from '../assets/pixel/uiIcons';

/**
 * Ícone de interface em pixel art. Prefira h-4/h-8 (grade 16) e h-5/h-10 (ícones `hud*`,
 * grade 20) para o pixel sair inteiro na tela.
 */
export function UiIcon({
  name,
  className = 'h-4 w-4 xl:h-6 xl:w-6',
}: {
  name: UiIconName;
  className?: string;
}) {
  const { size, runs } = getUiIcon(name);
  return (
    <PixelSpriteSvg width={size} height={size} runs={runs} className={`shrink-0 ${className}`} />
  );
}

export function SlotSilhouetteIcon({
  slot,
  className = 'h-8 w-8',
}: {
  slot: SlotSilhouette;
  className?: string;
}) {
  return (
    <PixelSpriteSvg
      width={16}
      height={16}
      runs={getSlotSilhouetteRuns(slot)}
      className={className}
    />
  );
}

export function EmblemSymbolIcon({
  symbol,
  color,
  className,
}: {
  symbol: EmblemSymbol;
  color: string;
  className?: string;
}) {
  return (
    <PixelSpriteSvg
      width={16}
      height={16}
      runs={getEmblemRuns(symbol, color)}
      className={className}
    />
  );
}
