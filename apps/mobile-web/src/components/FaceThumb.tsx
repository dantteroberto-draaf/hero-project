import type { AvatarConfig } from '@hero/shared';
import { memo, useMemo } from 'react';
import {
  buildAvatarRamps,
  drawBaseBody192,
  drawFaceFeatures192,
  resolveHeroSkeleton192,
  type HeroSkeleton192,
} from '../assets/pixel/heroPixelSprites';
import { PIXEL_INK, PixelPainter, PixelSpriteSvg, type PixelRun } from '../assets/pixel/pixelEngine';

export type FaceThumbPart = 'shape' | 'eyes' | 'nose' | 'mouth' | 'ears' | 'beard';

export interface FaceThumbProps {
  part: FaceThumbPart;
  avatar: AvatarConfig;
}

const SIZE = 88;
const CENTER = { x: 44, y: 42 };

/** Recorte de cada parte: aproxima a feição que está sendo escolhida. */
const CROPS: Readonly<Record<FaceThumbPart, string>> = {
  shape: '8 8 72 66',
  eyes: '20 24 48 30',
  nose: '24 34 40 26',
  mouth: '20 44 48 30',
  ears: '2 14 84 56',
  beard: '12 26 64 56',
};

const HEAD_SKELETON: HeroSkeleton192 = (() => {
  const base = resolveHeroSkeleton192('maos_na_cintura');
  const dx = CENTER.x - base.head.x;
  const dy = CENTER.y - base.head.y;
  const moved = Object.fromEntries(
    Object.entries(base).map(([key, value]) => {
      const isPoint = value && typeof value === 'object' && 'x' in value && 'y' in value;
      return [key, isPoint ? { x: value.x + dx, y: value.y + dy } : value];
    }),
  );
  return moved as unknown as HeroSkeleton192;
})();

const CACHE = new Map<string, PixelRun[]>();
const CACHE_LIMIT = 400;

function faceRuns(avatar: AvatarConfig): PixelRun[] {
  const key = [
    avatar.gender, avatar.skinTone, avatar.hairColor, avatar.faceStyle, avatar.faceShape, avatar.eyeStyle,
    avatar.eyebrowStyle, avatar.noseStyle, avatar.mouthStyle, avatar.earStyle, avatar.beardStyle,
  ].join('|');
  const cached = CACHE.get(key);
  if (cached) return cached;
  const p = new PixelPainter(SIZE, SIZE);
  const { skin } = buildAvatarRamps(avatar);
  drawBaseBody192(p, HEAD_SKELETON, avatar, skin, true);
  p.outline(PIXEL_INK, 2);
  drawFaceFeatures192(p, HEAD_SKELETON, avatar, skin, false);
  const runs = p.compileRuns();
  if (CACHE.size >= CACHE_LIMIT) CACHE.clear();
  CACHE.set(key, runs);
  return runs;
}

/** Miniatura do rosto do próprio herói com uma opção aplicada. */
export const FaceThumb = memo(function FaceThumb({ part, avatar }: FaceThumbProps) {
  const runs = useMemo(() => faceRuns(avatar), [avatar]);
  return (
    <PixelSpriteSvg
      width={SIZE}
      height={SIZE}
      runs={runs}
      viewBox={CROPS[part]}
      className="h-8 w-full xl:h-10"
    />
  );
});
