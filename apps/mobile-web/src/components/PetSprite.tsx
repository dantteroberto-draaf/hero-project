import { getPetRuns, PET_SIZE } from '../assets/pixel/petSprites25D';
import { PixelSpriteSvg } from '../assets/pixel/pixelEngine';

export function PetSprite({
  assetKey,
  name,
  className,
}: {
  assetKey: string;
  name?: string;
  className?: string;
}) {
  const runs = getPetRuns(assetKey);
  if (!runs) return null;
  return (
    <PixelSpriteSvg
      width={PET_SIZE}
      height={PET_SIZE}
      runs={runs}
      className={className ?? ''}
      ariaLabel={name ?? 'Acompanhante'}
    />
  );
}
