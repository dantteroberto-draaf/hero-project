import { PixelPainter, type ColorRamp5, type Point2D } from './pixelPainter';

/** Peças com volume, usadas nos ícones 64×64 e nos sprites 192×256. */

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
  // Varre só a área ocupada (com 1px de folga para o fio de separação)
  let [x0, y0, x1, y1] = [p.width, p.height, -1, -1];
  mask.buffer.forEach((row, y) =>
    row.forEach((c, x) => {
      if (c === null) return;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }),
  );
  for (let y = Math.max(0, y0 - 1); y <= Math.min(p.height - 1, y1 + 1); y += 1) {
    for (let x = Math.max(0, x0 - 1); x <= Math.min(p.width - 1, x1 + 1); x += 1) {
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
