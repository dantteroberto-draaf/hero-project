import { NAV_ICON_SIZE, getNavIcon25DRuns, type NavTabId } from '../assets/pixel/navIcons25D';
import { PixelSpriteSvg } from '../assets/pixel/pixelEngine';

export function PixelNavIcon({
  tab,
  className = 'h-10 w-10',
}: {
  tab: NavTabId;
  className?: string;
}) {
  const runs = getNavIcon25DRuns(tab);
  return (
    <PixelSpriteSvg
      width={NAV_ICON_SIZE}
      height={NAV_ICON_SIZE}
      runs={runs}
      className={className}
      ariaLabel={`Ícone ${tab}`}
    />
  );
}
