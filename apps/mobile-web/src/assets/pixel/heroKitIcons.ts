import { PIXEL_INK, suitIcon } from './iconKit';
import {
  HERO_KIT_BOOTS,
  HERO_KIT_CAPES,
  HERO_KIT_EMBLEMS,
  HERO_KIT_HEADS,
  HERO_KIT_SUITS,
  heroKitMaskIcon,
} from './heroKitSprites';
import type { PixelPainter } from './pixelPainter';
import { drawBootBehind, drawBootFront } from './wornItemPixelSprites';

type Drawer = (p: PixelPainter) => void;

const each = (table: object, make: (key: string) => Drawer): [string, Drawer][] =>
  Object.keys(table).map((key) => [key, make(key)]);

/** Ícones 64×64 da linha genérica: reaproveitam o desenho vestido, então nunca divergem dele. */
export const HERO_KIT_ICONS: Readonly<Record<string, Drawer>> = Object.fromEntries([
  ...each(HERO_KIT_HEADS, heroKitMaskIcon),
  ...each(HERO_KIT_SUITS, (key) =>
    suitIcon(key, ({ p, chest }) => {
      const [x, y] = chest(0, 0.42);
      HERO_KIT_EMBLEMS[key]!(p, x, y, 0.72);
    }),
  ),
  ...each(HERO_KIT_BOOTS, (key) => (p) => {
    for (const [side, x, y] of [[1, 43, 38], [-1, 20, 45]] as const) {
      const at = (out: number, down: number) => ({ x: x + out * side, y: y + down });
      drawBootBehind(p, at, key);
      drawBootFront(p, at, key);
    }
  }),
  ...each(HERO_KIT_CAPES, (key) => (p) => {
    HERO_KIT_CAPES[key]!({ p, cx: 31, topY: 7, botY: 57, topHalf: 14, botHalf: 27, unit: 6 });
    p.outline(PIXEL_INK, 2);
  }),
]);
