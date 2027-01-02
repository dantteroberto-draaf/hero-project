import { PIXEL_INK, PixelPainter, type ColorRamp5 } from './pixelPainter';
import type { Pt } from './reliefKit';
import { drawClothLimb, drawLimb, type ClothPoint } from './spriteShapes';
import { FABRIC, getSuitPattern } from './suitSprites';

/** Moldes dos ícones de item (grade nativa 64×64, luz vinda do alto-esquerda). */

export const ICON_SIZE = 64;

/* ===================== Moldes por tipo de item ===================== */

export interface SuitIconFrame {
  p: PixelPainter;
  /** Ponto na frente do tronco: `u` de -1 a 1, `v` de 0 (gola) a 1 (cintura). */
  chest: (u: number, v: number) => Pt;
  leg: (side: -1 | 1, v: number) => Pt;
}

const TORSO = { cx: 31.5, top: 7, bottom: 35, shoulder: 14.5, waist: 12.5 };

/** Traje aberto no cabide: usa a mesma estampa e o mesmo corte do sprite vestido. */
export function suitIcon(
  assetKey: string,
  details?: (frame: SuitIconFrame) => void,
): (p: PixelPainter) => void {
  return (p) => {
    const pattern = getSuitPattern(assetKey);
    const { cx, top, bottom, shoulder, waist } = TORSO;
    const long = pattern.legLength > 0.5;
    const hemY = long ? 60 : 50;
    const flare = (pattern.legFlare ?? 0) * 0.35;

    for (const side of [-1, 1] as const) {
      const from = { x: cx + side * 12, y: 13 };
      const reach = 0.72 + pattern.sleeveLength * 0.5;
      const cuff = pattern.longSleeve
        ? { x: cx + side * 23, y: 38 }
        : { x: cx + side * (12 + 11.6 * reach), y: 13 + 14 * reach };
      const { gloves } = pattern;
      if (gloves) {
        // Luva pendurada no fim da manga
        const tip = { x: cx + side * 23.4, y: 44.6 };
        drawLimb(p, [{ x: cx + side * 20.6, y: 41 }, { x: cx + side * 19.4, y: 43.6 }], 1.5, 1.3, gloves);
        drawLimb(p, [cuff, tip], 3.8, 3.4, gloves);
        // Separação dos dedos
        for (const dx of [-1.4, 1.2]) p.vline(tip.x + dx, 45, 48, gloves.dk);
      }
      drawClothLimb(p, [from, cuff], [6.4, 6], (c) => pattern.color('sleeve', c), pattern.seam);
      if (gloves) {
        drawClothLimb(p, [{ x: cx + side * 22.2, y: 35 }, { x: cx + side * 23, y: 40 }], [6, 4.4], (c) => (c.v < 0.3 ? gloves.hi : gloves[c.tone]), gloves.dk);
      }
    }

    // Forro escuro aparecendo por dentro da gola e das mangas
    const leg = (side: -1 | 1, v: number): Pt => [cx + side * (6.6 + v * 1.6), 36 + (hemY - 36) * v];
    for (const side of [-1, 1] as const) {
      const [ax, ay] = leg(side, 0);
      const [bx, by] = leg(side, 1);
      const color = (c: ClothPoint) => pattern.color('leg', { ...c, v: c.v * pattern.legLength });
      const scaled = long ? color : (c: ClothPoint) => pattern.color('leg', c);
      drawClothLimb(p, [{ x: ax, y: ay }, { x: bx, y: by }], [6.8 + flare, 6.4 + flare], scaled, pattern.seam);
    }
    for (let y = bottom - 1; y <= bottom + 5; y += 1) {
      for (let x = Math.ceil(cx - waist - 0.5); x <= cx + waist + 0.5; x += 1) {
        const u = (x - cx) / waist;
        const tone = u < -0.8 ? 'hi' : u > 0.78 ? 'sh' : 'base';
        p.px(x, y, pattern.color('leg', { x, y, u: u * 0.5, v: 0.05, tone }));
      }
    }
    p.vline(cx, bottom + 4, bottom + 7, pattern.seam);
    p.vline(cx + 1, bottom + 4, bottom + 7, pattern.seam);

    const chest = (u: number, v: number): Pt => [
      cx + (shoulder + (waist - shoulder) * v) * u,
      top + (bottom - top) * v,
    ];
    const neckDepth = pattern.collar === 'v' ? 9 : 5.5;
    for (let y = top; y <= bottom; y += 1) {
      const v = (y - top) / (bottom - top);
      const half = shoulder + (waist - shoulder) * v - Math.max(0, 3 - (y - top)) * 1.3;
      const t = (y - top) / neckDepth;
      const opening = t >= 1 ? -1 : pattern.collar === 'v' ? 6 * (1 - t) : 6 * Math.sqrt(1 - t * t);
      for (let x = Math.ceil(cx - half); x <= cx + half; x += 1) {
        const off = Math.abs(x - cx);
        if (off < opening) {
          if (y - top < neckDepth - 2 && y > top + 1) p.px(x, y, pattern.seam);
          continue;
        }
        const u = (x - cx) / half;
        const tone = u < -0.74 ? 'hi' : u > 0.7 ? 'sh' : 'base';
        const armSeam = y > top + 3 && y < top + 13 && off > half - 1;
        const hem = pattern.hem && y === bottom;
        p.px(x, y, armSeam || hem ? pattern.seam : pattern.color('torso', { x, y, u, v, tone }));
      }
    }
    details?.({ p, chest, leg });
  };
}

export interface BeltIconFrame {
  p: PixelPainter;
  /** Altura da faixa da frente (linha de cima) em cada coluna. */
  frontY: (x: number) => number;
}

const LOOP = { cx: 31.5, cy: 24, rx: 27, ry: 10 };

/** Cinto fechado, visto um pouco de cima: atrás aparece o avesso, na frente a faixa larga. */
export function beltIcon(
  height: number,
  ramp: ColorRamp5,
  details?: (frame: BeltIconFrame) => void,
  colorAt?: (x: number, row: number, u: number, tone: string) => string,
): (p: PixelPainter) => void {
  return (p) => {
    const { cx, cy, rx, ry } = LOOP;
    const bend = (x: number) => ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
    const frontY = (x: number) => Math.round(cy + bend(x));
    const backH = Math.max(4, height - 3);
    for (let x = Math.ceil(cx - rx); x <= cx + rx; x += 1) {
      const y = Math.round(cy - bend(x));
      p.vline(x, y, y + backH, ramp.dk);
      p.px(x, y, ramp.base);
      p.px(x, y + 1, ramp.sh);
    }
    for (let x = Math.ceil(cx - rx); x <= cx + rx; x += 1) {
      const u = (x - cx) / rx;
      const y = frontY(x);
      for (let row = 0; row < height; row += 1) {
        let tone = u < -0.55 ? ramp.hi : u > 0.6 ? ramp.sh : ramp.base;
        if (row === 0) tone = u > 0.6 ? ramp.base : ramp.spec;
        else if (row === 1) tone = u > 0.6 ? ramp.base : ramp.hi;
        else if (row >= height - 1) tone = ramp.dk;
        else if (row >= height - 3) tone = ramp.sh;
        p.px(x, y + row, colorAt?.(x, row, u, tone) ?? tone);
      }
    }
    details?.({ p, frontY });
  };
}

export * from './reliefKit';
export { FABRIC, PIXEL_INK };
