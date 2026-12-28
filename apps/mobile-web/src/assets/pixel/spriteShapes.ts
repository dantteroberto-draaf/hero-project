import type { ColorRamp5, PixelPainter, Point2D } from './pixelPainter';

/**
 * Peças orgânicas (dedos, artelhos, mechas) desenhadas direto sobre um sprite existente.
 *
 * Cada peça recebe um fio de separação (`edge`) SÓ onde encosta em algo já pintado. Assim os
 * dedos e as mechas se separam por sombra, e o contorno preto fica só na silhueta final.
 */

interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function stamp(
  p: PixelPainter,
  bounds: Bounds,
  toneAt: (x: number, y: number) => string | null,
  edge: string | null,
): void {
  const x0 = Math.max(0, Math.floor(bounds.x0) - 1);
  const y0 = Math.max(0, Math.floor(bounds.y0) - 1);
  const x1 = Math.min(p.width - 1, Math.ceil(bounds.x1) + 1);
  const y1 = Math.min(p.height - 1, Math.ceil(bounds.y1) + 1);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  if (w <= 0 || h <= 0) return;

  const tones: (string | null)[] = [];
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) tones.push(toneAt(x, y));
  }
  const at = (ix: number, iy: number) =>
    ix < 0 || iy < 0 || ix >= w || iy >= h ? null : tones[iy * w + ix];

  for (let iy = 0; iy < h; iy += 1) {
    for (let ix = 0; ix < w; ix += 1) {
      const tone = at(ix, iy);
      if (tone) {
        p.px(x0 + ix, y0 + iy, tone);
      } else if (
        edge &&
        (at(ix - 1, iy) || at(ix + 1, iy) || at(ix, iy - 1) || at(ix, iy + 1)) &&
        p.get(x0 + ix, y0 + iy)
      ) {
        p.px(x0 + ix, y0 + iy, edge);
      }
    }
  }
}

function boundsOf(points: readonly Point2D[], pad: number): Bounds {
  const xs = points.map((q) => q.x);
  const ys = points.map((q) => q.y);
  return {
    x0: Math.min(...xs) - pad,
    y0: Math.min(...ys) - pad,
    x1: Math.max(...xs) + pad,
    y1: Math.max(...ys) + pad,
  };
}

// Luz vinda do alto-esquerda, igual ao resto do personagem
const LIGHT = { x: -0.64, y: -0.77 };

/** Membro arredondado que segue uma linha quebrada, afinando de `r0` a `r1`. */
export function drawLimb(
  p: PixelPainter,
  points: readonly Point2D[],
  r0: number,
  r1: number,
  ramp: ColorRamp5,
  edge: string | null = ramp.dk,
): void {
  const lengths = points.slice(1).map((q, i) => Math.hypot(q.x - points[i]!.x, q.y - points[i]!.y));
  const total = lengths.reduce((sum, l) => sum + l, 0) || 1;

  stamp(
    p,
    boundsOf(points, Math.max(r0, r1)),
    (x, y) => {
      let best = Infinity;
      let nx = 0;
      let ny = 0;
      let walked = 0;
      for (let i = 0; i < lengths.length; i += 1) {
        const a = points[i]!;
        const b = points[i + 1]!;
        const len = lengths[i]! || 1e-6;
        const vx = (b.x - a.x) / len;
        const vy = (b.y - a.y) / len;
        const along = Math.max(0, Math.min(len, (x - a.x) * vx + (y - a.y) * vy));
        const dx = x - (a.x + vx * along);
        const dy = y - (a.y + vy * along);
        const r = r0 + ((r1 - r0) * (walked + along)) / total;
        const d = Math.hypot(dx, dy) / r;
        if (d < best) {
          best = d;
          // Peça fundida à base: a ponta inicial não ganha luz própria (evita "bolinha" na junta)
          const cap = i === 0 && along === 0 && !edge ? dx * vx + dy * vy : 0;
          nx = (dx - cap * vx) / r;
          ny = (dy - cap * vy) / r;
        }
        walked += len;
      }
      if (best > 1) return null;
      const lit = nx * LIGHT.x + ny * LIGHT.y;
      if (lit > 0.42) return ramp.hi;
      if (lit < -0.46) return ramp.sh;
      return ramp.base;
    },
    edge,
  );
}

export type ClothTone = 'hi' | 'base' | 'sh';

export interface ClothPoint {
  x: number;
  y: number;
  /** Posição ao longo da peça: 0 no começo, 1 na barra. */
  v: number;
  /** Posição na largura: -1 na borda esquerda da tela, 1 na direita. */
  u: number;
  tone: ClothTone;
}

/** Manga ou perna de roupa: segue o membro com um raio por junta e deixa a cor a cargo da estampa. */
export function drawClothLimb(
  p: PixelPainter,
  points: readonly Point2D[],
  radii: readonly number[],
  colorAt: (point: ClothPoint) => string,
  edge: string | null,
): void {
  const lengths = points.slice(1).map((q, i) => Math.hypot(q.x - points[i]!.x, q.y - points[i]!.y));
  const total = lengths.reduce((sum, l) => sum + l, 0) || 1;
  stamp(
    p,
    boundsOf(points, Math.max(...radii)),
    (x, y) => {
      let best = Infinity;
      let nx = 0;
      let ny = 0;
      let v = 0;
      let walked = 0;
      for (let i = 0; i < lengths.length; i += 1) {
        const a = points[i]!;
        const b = points[i + 1]!;
        const len = lengths[i]! || 1e-6;
        const vx = (b.x - a.x) / len;
        const vy = (b.y - a.y) / len;
        const raw = (x - a.x) * vx + (y - a.y) * vy;
        // A barra da roupa é reta, não arredondada como a ponta de um membro
        if (i === lengths.length - 1 && raw > len) {
          walked += len;
          continue;
        }
        const along = Math.max(0, Math.min(len, raw));
        const r = radii[i]! + ((radii[i + 1]! - radii[i]!) * along) / len;
        const dx = (x - a.x - vx * along) / r;
        const dy = (y - a.y - vy * along) / r;
        const d = Math.hypot(dx, dy);
        if (d < best) {
          best = d;
          nx = dx;
          ny = dy;
          v = (walked + along) / total;
        }
        walked += len;
      }
      if (best > 1) return null;
      const lit = nx * LIGHT.x + ny * LIGHT.y;
      const tone = lit > 0.42 ? 'hi' : lit < -0.4 ? 'sh' : 'base';
      return colorAt({ x, y, v, u: Math.max(-1, Math.min(1, nx || ny)), tone });
    },
    edge,
  );
}

export interface LockOptions {
  /** 0 = ponta afiada desde a raiz (espeto); 1 = mecha cheia no meio (onda). */
  belly?: number;
  /** Largura mínima na ponta. */
  tip?: number;
  /** Desliga o fio de separação (peças que devem se fundir à base). */
  merge?: boolean;
  /** Tom geral: mechas de trás ficam na sombra. */
  shaded?: boolean;
}

const LOCK_STEPS = 44;

/** Mecha de cabelo: curva de Bézier que afina até a ponta, com lado claro e lado na sombra. */
export function drawLock(
  p: PixelPainter,
  from: Point2D,
  control: Point2D,
  to: Point2D,
  width: number,
  ramp: ColorRamp5,
  { belly = 0, tip = 1.05, merge = false, shaded = false }: LockOptions = {},
): void {
  const half = width / 2;
  const samples = Array.from({ length: LOCK_STEPS + 1 }, (_, i) => {
    const t = i / LOCK_STEPS;
    const k = 1 - t;
    const tx = 2 * k * (control.x - from.x) + 2 * t * (to.x - control.x);
    const ty = 2 * k * (control.y - from.y) + 2 * t * (to.y - control.y);
    const len = Math.hypot(tx, ty) || 1;
    const spike = 1 - t ** 1.5;
    const wave = (0.72 + 0.42 * Math.sin(Math.PI * t)) * (1 - t ** 4);
    return {
      x: k * k * from.x + 2 * k * t * control.x + t * t * to.x,
      y: k * k * from.y + 2 * k * t * control.y + t * t * to.y,
      nx: -ty / len,
      ny: tx / len,
      r: Math.max(tip, half * (spike + (wave - spike) * belly)),
      t,
    };
  });

  stamp(
    p,
    boundsOf(samples, half + 1),
    (x, y) => {
      let best = Infinity;
      let hit = samples[0]!;
      for (const s of samples) {
        const d = Math.hypot(x - s.x, y - s.y) / s.r;
        if (d < best) {
          best = d;
          hit = s;
        }
      }
      if (best > 1) return null;
      const across = ((x - hit.x) * hit.nx + (y - hit.y) * hit.ny) / hit.r;
      const lit = across * Math.sign(hit.nx * LIGHT.x + hit.ny * LIGHT.y || 1);
      if (shaded) return lit < -0.1 ? ramp.dk : ramp.sh;
      if (lit > 0.3 && hit.t > 0.1 && hit.t < 0.78) return ramp.hi;
      if (lit < -0.28) return ramp.sh;
      return ramp.base;
    },
    merge ? null : ramp.dk,
  );
}
