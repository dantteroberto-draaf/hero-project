import type { BoosterTier, BoosterType } from '@hero/shared';
import { getBooster25DRuns } from '../pixel/boosterSprites25D';
import { PixelSpriteSvg } from '../pixel/pixelEngine';

export function BoosterArtwork({
  boosterType,
  tier,
  className = 'h-12 w-12',
}: {
  boosterType: BoosterType;
  tier: BoosterTier;
  className?: string;
}) {
  const runs = getBooster25DRuns(boosterType, tier);
  return (
    <PixelSpriteSvg
      width={32}
      height={32}
      runs={runs}
      className={className}
      ariaLabel={`Energético 2.5D ${boosterType} tier ${tier}`}
    />
  );
}
