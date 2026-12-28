import rawManifest from './generated-manifest.json';

export type HeroPartKey =
  | 'head_base'
  | 'hair_curto_classico'
  | 'hair_espetado'
  | 'hair_black_power'
  | 'neck'
  | 'torso'
  | 'pelvis'
  | 'upper_arm'
  | 'forearm'
  | 'hand'
  | 'thigh'
  | 'shin'
  | 'boot'
  | 'foot_left'
  | 'foot_right';

export interface SpriteAnchor {
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  flipX?: boolean;
}

export interface GeneratedAssetManifest {
  version: number;
  heroParts: Partial<Record<HeroPartKey, SpriteAnchor>>;
  wearables: Record<string, SpriteAnchor>;
  itemIcons: string[];
}

const manifest = rawManifest as GeneratedAssetManifest;

export const ITEM_ICON_SET: ReadonlySet<string> = new Set(manifest.itemIcons ?? []);

export function getHeroPartSprite(part: HeroPartKey): SpriteAnchor | null {
  return manifest.heroParts?.[part] ?? null;
}

export function getWearableSprite(assetKey: string): SpriteAnchor | null {
  return manifest.wearables?.[assetKey] ?? null;
}

export function getItemIconUrl(assetKey?: string | null): string | null {
  if (!assetKey || !ITEM_ICON_SET.has(assetKey)) {
    return null;
  }
  return `/items/${assetKey}.png`;
}

export function hasHeroPngRig(): boolean {
  return Boolean(getHeroPartSprite('torso') && getHeroPartSprite('head_base'));
}
