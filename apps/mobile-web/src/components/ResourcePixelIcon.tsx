import {
  getResource25DRuns,
  type ResourceSpriteKind,
} from '../assets/pixel/resourceSprites25D';
import { PixelSpriteSvg } from '../assets/pixel/pixelEngine';

export function ResourcePixelIcon({
  kind,
  className = 'h-6 w-6',
}: {
  kind: ResourceSpriteKind;
  className?: string;
}) {
  const runs = getResource25DRuns(kind);
  return (
    <PixelSpriteSvg
      width={24}
      height={24}
      runs={runs}
      className={className}
      ariaLabel={`Recurso ${kind}`}
    />
  );
}
