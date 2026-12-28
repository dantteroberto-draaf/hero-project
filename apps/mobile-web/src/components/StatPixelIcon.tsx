import type { StatKey } from '@hero/shared';
import { PixelSpriteSvg } from '../assets/pixel/pixelEngine';
import { getStat25DRuns } from '../assets/pixel/statSprites25D';

export function StatPixelIcon({
  stat,
  className = 'h-7 w-7',
}: {
  stat: StatKey;
  className?: string;
}) {
  const runs = getStat25DRuns(stat);
  return (
    <PixelSpriteSvg
      width={24}
      height={24}
      runs={runs}
      className={className}
      ariaLabel={`Atributo ${stat}`}
    />
  );
}
