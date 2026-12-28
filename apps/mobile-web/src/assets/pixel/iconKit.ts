import { PIXEL_INK, PixelPainter, type ColorRamp5, type Point2D } from './pixelPainter';
import { drawClothLimb, type ClothPoint } from './spriteShapes';
import { FABRIC, getSuitPattern } from './suitSprites';

/** Ferramentas comuns dos ícones de item (grade nativa 64×64, luz vinda do alto-esquerda). */

export const ICON_SIZE = 64;

export type Pt = readonly [x: number, y: number];

export const toPoints = (pts: readonly Pt[]): Point2D[] => pts.map(([x, y]) => ({ x, y }));

export interface ReliefOptions {
  /** Largura das faixas de luz e sombra, em pixels. */
  depth?: number;
  /** Fio claro na aresta iluminada (metal, plástico, verniz). */
  gloss?: boolean;
  /** Separa a peça do que já está pintado por baixo. */
  edge?: boolean;
}

/**
 * Pinta uma peça com volume: a silhueta ganha luz na borda do alto-esquerda e sombra na borda
 * oposta, seguindo o contorno real da forma.
 */
export function relief(
  p: PixelPainter,
  ramp: ColorRamp5,
  draw: (mask: PixelPainter) => void,
  { depth = 3, gloss = false, edge = true }: ReliefOptions = {},
): void {
  const mask = new PixelPainter(p.width, p.height);
  draw(mask);
  const inside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < p.width && y < p.height && mask.buffer[y]![x] !== null;
  const run = (x: number, y: number, step: 1 | -1) => {
    for (let i = 1; i <= depth; i += 1) if (!inside(x + step * i, y + step * i)) return i;
    return depth + 1;
  };
  for (let y = 0; y < p.height; y += 1) {
    for (let x = 0; x < p.width; x += 1) {
      if (!inside(x, y)) {
        const touches = inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1);
        if (edge && touches && p.buffer[y]![x]) p.px(x, y, ramp.dk);
        continue;
      }
      const lit = run(x, y, -1);
      const dark = run(x, y, 1);
      let tone = ramp.base;
      if (dark <= 1) tone = ramp.dk;
      else if (dark <= depth) tone = ramp.sh;
      if (lit <= 1) tone = gloss ? ramp.spec : ramp.hi;
      else if (lit <= depth && dark > depth) tone = ramp.hi;
      p.px(x, y, tone);
    }
  }
}

export function polyRelief(
  p: PixelPainter,
  ramp: ColorRamp5,
  pts: readonly Pt[],
  options?: ReliefOptions,
): void {
  relief(p, ramp, (m) => m.poly(toPoints(pts), '#fff'), options);
}

export function boxRelief(
  p: PixelPainter,
  ramp: ColorRamp5,
  x: number,
  y: number,
  w: number,
  h: number,
  options?: ReliefOptions,
): void {
  relief(
    p,
    ramp,
    (m) => {
      m.rect(x + 1, y, w - 2, h, '#fff');
      m.rect(x, y + 1, w, h - 2, '#fff');
    },
    options,
  );
}

export function discRelief(
  p: PixelPainter,
  ramp: ColorRamp5,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  options?: ReliefOptions,
): void {
  relief(p, ramp, (m) => m.ellipse(cx, cy, rx, ry, '#fff'), options);
}

/** Traço grosso e arredondado com volume (cabos, tiras, alças). */
export function strokeRelief(
  p: PixelPainter,
  ramp: ColorRamp5,
  pts: readonly Pt[],
  radius: number,
  options?: ReliefOptions,
): void {
  relief(
    p,
    ramp,
    (m) => {
      for (let i = 1; i < pts.length; i += 1) {
        const [ax, ay] = pts[i - 1]!;
        const [bx, by] = pts[i]!;
        m.capsule(ax, ay, bx, by, radius, radius, '#fff');
      }
    },
    { depth: Math.max(1, Math.round(radius * 0.8)), ...options },
  );
}

/** Repinta só os pixels já ocupados: estampas nunca vazam da peça. */
export function tint(
  p: PixelPainter,
  x: number,
  y: number,
  w: number,
  h: number,
  colorAt: (x: number, y: number, current: string) => string | null,
): void {
  for (let py = y; py < y + h; py += 1) {
    for (let px = x; px < x + w; px += 1) {
      const current = p.get(px, py);
      if (!current) continue;
      const next = colorAt(px, py, current);
      if (next) p.px(px, py, next);
    }
  }
}

/** Costura pespontada entre dois pontos. */
export function stitch(p: PixelPainter, [ax, ay]: Pt, [bx, by]: Pt, color: string, dash = 2): void {
  const n = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
  for (let i = 0; i <= n; i += 1) {
    if (i % (dash * 2) >= dash) continue;
    p.px(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, color);
  }
}

/** Carimba um desenho em texto; cada letra é uma cor da paleta. */
export function stamp(
  p: PixelPainter,
  rows: readonly string[],
  x: number,
  y: number,
  palette: Readonly<Record<string, string>>,
): void {
  rows.forEach((row, dy) =>
    [...row].forEach((ch, dx) => {
      const color = palette[ch];
      if (color) p.px(x + dx, y + dy, color);
    }),
  );
}

export function starPoints(cx: number, cy: number, r: number, inner = 0.44): Pt[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * inner : r;
    return [cx + Math.cos(a) * k, cy + Math.sin(a) * k] as const;
  });
}

export function gleam(p: PixelPainter, x: number, y: number, color = '#ffffff'): void {
  p.px(x, y, color);
  p.px(x - 1, y, color);
  p.px(x + 1, y, color);
  p.px(x, y - 1, color);
  p.px(x, y + 1, color);
}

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
      const cuff = { x: cx + side * (12 + 11.6 * reach), y: 13 + 14 * reach };
      drawClothLimb(p, [from, cuff], [6.4, 6], (c) => pattern.color('sleeve', c), pattern.seam);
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

export { FABRIC, PIXEL_INK };
