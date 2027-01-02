export const PIXEL_INK = '#141020';

export type PixelBuffer = (string | null)[][];

export interface PixelRun {
  x: number;
  y: number;
  w: number;
  fill: string;
}

export interface ColorRamp5 {
  spec: string;
  hi: string;
  base: string;
  sh: string;
  dk: string;
}

export interface Point2D {
  x: number;
  y: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16);
    const g = parseInt(clean[1]! + clean[1]!, 16);
    const b = parseInt(clean[2]! + clean[2]!, 16);
    return [r, g, b];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [200, 200, 200];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Gera rampa volumétrica de 5 tons com hue-shifting 16-bit:
 * - spec: brilho especular quente
 * - hi: luz direta
 * - base: cor original
 * - sh: sombra média fria (leve viés azul/violeta)
 * - dk: sombra profunda de oclusão
 */
export function buildColorRamp5(hex: string): ColorRamp5 {
  const [r, g, b] = hexToRgb(hex);
  const spec = rgbToHex(
    r + (255 - r) * 0.56 + 10,
    g + (252 - g) * 0.52 + 8,
    b + (235 - b) * 0.42 + 4,
  );
  const hi = rgbToHex(
    r + (255 - r) * 0.28 + 6,
    g + (248 - g) * 0.24 + 3,
    b + (220 - b) * 0.14,
  );
  const sh = rgbToHex(r * 0.74, g * 0.7, b * 0.8 + 10);
  const dk = rgbToHex(r * 0.48, g * 0.44, b * 0.56 + 14);
  return { spec, hi, base: hex, sh, dk };
}

export function buildColorRamp(hex: string) {
  const r5 = buildColorRamp5(hex);
  return { hi: r5.hi, base: r5.base, sh: r5.sh, dk: r5.dk };
}

export function createPixelBuffer(width: number, height: number): PixelBuffer {
  return Array.from({ length: height }, () => Array<string | null>(width).fill(null));
}

export function compileBufferToRuns(buffer: PixelBuffer): PixelRun[] {
  const runs: PixelRun[] = [];
  for (let y = 0; y < buffer.length; y += 1) {
    const row = buffer[y]!;
    let x = 0;
    while (x < row.length) {
      const color = row[x];
      if (!color) {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === color) {
        end += 1;
      }
      runs.push({ x, y, w: end - x, fill: color });
      x = end;
    }
  }
  return runs;
}

/**
 * Rasterizador puro de Hi-Bit Pixel Art 2.5D com coordenadas inteiras (zero anti-aliasing).
 * Suporta formas volumétricas (cápsulas sombreadas, esferas 2.5D, cilindros 3/4, caixas em
 * perspectiva e polígonos scanline) + contorno automático 1px contínuo.
 */
export class PixelPainter {
  readonly buffer: PixelBuffer;

  constructor(
    public readonly width: number,
    public readonly height: number,
  ) {
    this.buffer = createPixelBuffer(width, height);
  }

  px(x: number, y: number, color: string | null): this {
    const iy = Math.round(y);
    const ix = Math.round(x);
    if (iy < 0 || iy >= this.height || ix < 0 || ix >= this.width) return this;
    this.buffer[iy]![ix] = color;
    return this;
  }

  get(x: number, y: number): string | null {
    const iy = Math.round(y);
    const ix = Math.round(x);
    if (iy < 0 || iy >= this.height || ix < 0 || ix >= this.width) return null;
    return this.buffer[iy]![ix] ?? null;
  }

  hline(x0: number, x1: number, y: number, color: string | null): this {
    const iy = Math.round(y);
    if (iy < 0 || iy >= this.height) return this;
    const minX = Math.max(0, Math.round(Math.min(x0, x1)));
    const maxX = Math.min(this.width - 1, Math.round(Math.max(x0, x1)));
    for (let x = minX; x <= maxX; x += 1) this.buffer[iy]![x] = color;
    return this;
  }

  vline(x: number, y0: number, y1: number, color: string | null): this {
    const ix = Math.round(x);
    if (ix < 0 || ix >= this.width) return this;
    const minY = Math.max(0, Math.round(Math.min(y0, y1)));
    const maxY = Math.min(this.height - 1, Math.round(Math.max(y0, y1)));
    for (let y = minY; y <= maxY; y += 1) this.buffer[y]![ix] = color;
    return this;
  }

  rect(x: number, y: number, w: number, h: number, color: string | null): this {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.width - 1, Math.round(x + w - 1));
    const y1 = Math.min(this.height - 1, Math.round(y + h - 1));
    for (let py = y0; py <= y1; py += 1) {
      for (let px = x0; px <= x1; px += 1) this.buffer[py]![px] = color;
    }
    return this;
  }

  ditherChecker(x: number, y: number, w: number, h: number, colorA: string, colorB?: string): this {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.width - 1, Math.round(x + w - 1));
    const y1 = Math.min(this.height - 1, Math.round(y + h - 1));
    for (let py = y0; py <= y1; py += 1) {
      for (let px = x0; px <= x1; px += 1) {
        if ((px + py) % 2 === 0) this.buffer[py]![px] = colorA;
        else if (colorB) this.buffer[py]![px] = colorB;
      }
    }
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, radius = 0): this {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (radius <= 0) this.px(ix0, iy0, color);
      else this.ellipse(ix0, iy0, radius, radius, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string | null): this {
    if (rx <= 0 || ry <= 0) return this.px(cx, cy, color);
    const minY = Math.max(0, Math.floor(cy - ry));
    const maxY = Math.min(this.height - 1, Math.ceil(cy + ry));
    const minX = Math.max(0, Math.floor(cx - rx));
    const maxX = Math.min(this.width - 1, Math.ceil(cx + rx));
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) {
          this.buffer[y]![x] = color;
        }
      }
    }
    return this;
  }

  /**
   * Scanline polygon fill inteiro (perfeito para capas, chamas, ângulos isométricos e silhuetas!).
   */
  poly(points: readonly Point2D[], color: string | null): this {
    if (points.length < 3) return this;
    let minY = this.height;
    let maxY = 0;
    for (const p of points) {
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.height - 1, Math.ceil(maxY));

    for (let y = yStart; y <= yEnd; y += 1) {
      const scanY = y + 0.5;
      const intersections: number[] = [];
      for (let i = 0; i < points.length; i += 1) {
        const p1 = points[i]!;
        const p2 = points[(i + 1) % points.length]!;
        if ((p1.y <= scanY && p2.y > scanY) || (p2.y <= scanY && p1.y > scanY)) {
          const t = (scanY - p1.y) / (p2.y - p1.y);
          intersections.push(p1.x + t * (p2.x - p1.x));
        }
      }
      intersections.sort((a, b) => a - b);
      for (let i = 0; i < intersections.length; i += 2) {
        const a = intersections[i];
        const b = intersections[i + 1];
        if (a === undefined || b === undefined) break;
        const x0 = Math.max(0, Math.floor(a + 0.1));
        const x1 = Math.min(this.width - 1, Math.ceil(b - 0.1));
        for (let x = x0; x <= x1; x += 1) this.buffer[y]![x] = color;
      }
    }
    return this;
  }

  /**
   * Cápsula cilíndrica afilada sólida entre dois pontos.
   */
  capsule(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, color: string): this {
    const minX = Math.max(0, Math.floor(Math.min(x0 - r0, x1 - r1) - 1));
    const maxX = Math.min(this.width - 1, Math.ceil(Math.max(x0 + r0, x1 + r1) + 1));
    const minY = Math.max(0, Math.floor(Math.min(y0 - r0, y1 - r1) - 1));
    const maxY = Math.min(this.height - 1, Math.ceil(Math.max(y0 + r0, y1 + r1) + 1));
    const vx = x1 - x0;
    const vy = y1 - y0;
    const len2 = vx * vx + vy * vy;

    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const t = len2 < 1e-6 ? 0 : clamp(((x - x0) * vx + (y - y0) * vy) / len2, 0, 1);
        const px = x0 + vx * t;
        const py = y0 + vy * t;
        const r = r0 + (r1 - r0) * t;
        const dist2 = (x - px) * (x - px) + (y - py) * (y - py);
        if (dist2 <= r * r) {
          this.buffer[y]![x] = color;
        }
      }
    }
    return this;
  }

  /**
   * Cápsula cilíndrica com sombreamento 2.5D direcional (luz vinda do topo-esquerda).
   * Dá volume imediato para braços, pernas, cabos, troncos e tubos!
   */
  shadedCapsule(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r0: number,
    r1: number,
    ramp: ColorRamp5,
    lightX = -0.72,
    lightY = -0.58,
  ): this {
    const minX = Math.max(0, Math.floor(Math.min(x0 - r0, x1 - r1) - 1));
    const maxX = Math.min(this.width - 1, Math.ceil(Math.max(x0 + r0, x1 + r1) + 1));
    const minY = Math.max(0, Math.floor(Math.min(y0 - r0, y1 - r1) - 1));
    const maxY = Math.min(this.height - 1, Math.ceil(Math.max(y0 + r0, y1 + r1) + 1));
    const vx = x1 - x0;
    const vy = y1 - y0;
    const len2 = vx * vx + vy * vy;

    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const t = len2 < 1e-6 ? 0 : clamp(((x - x0) * vx + (y - y0) * vy) / len2, 0, 1);
        const px = x0 + vx * t;
        const py = y0 + vy * t;
        const r = r0 + (r1 - r0) * t;
        const dx = x - px;
        const dy = y - py;
        const dist2 = dx * dx + dy * dy;
        if (dist2 <= r * r) {
          const invR = r > 0 ? 1 / r : 1;
          const nx = dx * invR;
          const ny = dy * invR;
          const dot = nx * lightX + ny * lightY;
          let col = ramp.base;
          if (dot > 0.56) col = ramp.hi;
          else if (dot < -0.58) col = ramp.dk;
          else if (dot < -0.18) col = ramp.sh;
          this.buffer[y]![x] = col;
        }
      }
    }
    return this;
  }

  /**
   * Esfera / Elipsoide 2.5D com iluminação cel de 4-5 bandas (luz topo-esquerda).
   */
  shadedSphere(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    ramp: ColorRamp5,
    withSpec = true,
  ): this {
    const minY = Math.max(0, Math.floor(cy - ry));
    const maxY = Math.min(this.height - 1, Math.ceil(cy + ry));
    const minX = Math.max(0, Math.floor(cx - rx));
    const maxX = Math.min(this.width - 1, Math.ceil(cx + rx));
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const d2 = nx * nx + ny * ny;
        if (d2 <= 1.0) {
          const nz = Math.sqrt(Math.max(0, 1 - d2));
          const dot = nx * -0.55 + ny * -0.55 + nz * 0.62;
          let col = ramp.base;
          if (withSpec && dot > 0.88) col = ramp.spec;
          else if (dot > 0.58) col = ramp.hi;
          else if (dot < 0.08) col = ramp.dk;
          else if (dot < 0.32) col = ramp.sh;
          this.buffer[y]![x] = col;
        }
      }
    }
    return this;
  }

  /**
   * Caixa em perspectiva 2.5D (frente + topo inclinado + lateral sombreada).
   */
  shadedBox25D(
    x: number,
    y: number,
    w: number,
    h: number,
    dx: number,
    dy: number,
    ramp: ColorRamp5,
  ): this {
    // Topo iluminado
    this.poly(
      [
        { x, y },
        { x: x + dx, y: y + dy },
        { x: x + w + dx, y: y + dy },
        { x: x + w, y },
      ],
      ramp.hi,
    );
    // Lateral direita sombreada
    this.poly(
      [
        { x: x + w, y },
        { x: x + w + dx, y: y + dy },
        { x: x + w + dx, y: y + h + dy },
        { x: x + w, y: y + h },
      ],
      ramp.sh,
    );
    // Face frontal
    this.rect(x, y, w, h, ramp.base);
    // Bevel sutil de luz no topo/esquerda da frente
    this.hline(x, x + w - 1, y, ramp.spec);
    this.vline(x, y, y + h - 1, ramp.hi);
    // Vincos sutis
    this.vline(x + w - 1, y, y + h - 1, ramp.dk);
    this.hline(x, x + w - 1, y + h - 1, ramp.dk);
    return this;
  }

  /**
   * Cilindro 2.5D em perspectiva 3/4 (elipse superior + parede curva sombreada + base curva).
   */
  shadedCylinder25D(
    cx: number,
    topY: number,
    rx: number,
    ry: number,
    bodyH: number,
    ramp: ColorRamp5,
    topColor?: string,
    stripeColor?: string,
    stripeY?: number,
    stripeH?: number,
  ): this {
    const minX = Math.max(0, Math.floor(cx - rx));
    const maxX = Math.min(this.width - 1, Math.ceil(cx + rx));
    const botY = topY + bodyH;

    // Parede curva sombreada
    for (let x = minX; x <= maxX; x += 1) {
      const nx = (x - cx) / rx;
      if (Math.abs(nx) > 1.0) continue;
      const curve = Math.round(ry * Math.sqrt(Math.max(0, 1 - nx * nx)));
      const col =
        nx < -0.62
          ? ramp.hi
          : nx < -0.35
            ? ramp.spec
            : nx > 0.62
              ? ramp.dk
              : nx > 0.25
                ? ramp.sh
                : ramp.base;
      const yEnd = Math.min(this.height - 1, Math.round(botY + curve));
      const yStart = Math.max(0, Math.round(topY));
      for (let y = yStart; y <= yEnd; y += 1) {
        if (
          stripeColor &&
          stripeY !== undefined &&
          stripeH !== undefined &&
          y >= topY + stripeY + curve &&
          y < topY + stripeY + stripeH + curve
        ) {
          this.buffer[y]![x] = stripeColor;
        } else {
          this.buffer[y]![x] = col;
        }
      }
    }

    // Face elíptica superior
    this.ellipse(cx, topY, rx, ry, topColor ?? ramp.hi);
    return this;
  }

  /**
   * Contorno externo contínuo (4-conexo por passada) ao redor de todos os pixels opacos.
   * Use `thickness = 1` para ícones 24×24/32×32 e `thickness = 2` para sprites 192×256.
   */
  outline(color = PIXEL_INK, thickness = 1): this {
    const passes = Math.max(1, Math.min(3, Math.round(thickness)));
    for (let pass = 0; pass < passes; pass += 1) {
      const toOutline: Array<[number, number]> = [];
      for (let y = 0; y < this.height; y += 1) {
        for (let x = 0; x < this.width; x += 1) {
          if (this.buffer[y]![x] !== null) continue;
          const n =
            (y > 0 && this.buffer[y - 1]![x] !== null) ||
            (y < this.height - 1 && this.buffer[y + 1]![x] !== null) ||
            (x > 0 && this.buffer[y]![x - 1] !== null) ||
            (x < this.width - 1 && this.buffer[y]![x + 1] !== null);
          if (n) toOutline.push([x, y]);
        }
      }
      for (const [x, y] of toOutline) this.buffer[y]![x] = color;
    }
    return this;
  }

  /**
   * Dobra apenas a sombra de contato sem sobrescrever fundo (sobre buffer existente).
   */
  blendEllipse(cx: number, cy: number, rx: number, ry: number, color: string): this {
    return this.ellipse(cx, cy, rx, ry, color);
  }

  compositeOnto(dest: PixelPainter, ox = 0, oy = 0): this {
    for (let y = 0; y < this.height; y += 1) {
      const dy = oy + y;
      if (dy < 0 || dy >= dest.height) continue;
      const srcRow = this.buffer[y]!;
      const dstRow = dest.buffer[dy]!;
      for (let x = 0; x < this.width; x += 1) {
        const c = srcRow[x];
        if (!c) continue;
        const dx = ox + x;
        if (dx < 0 || dx >= dest.width) continue;
        dstRow[dx] = c;
      }
    }
    return this;
  }

  compileRuns(): PixelRun[] {
    return compileBufferToRuns(this.buffer);
  }
}

export function blitAsciiGrid(
  buffer: PixelBuffer,
  grid: readonly string[],
  palette: Readonly<Record<string, string>>,
  offsetX = 0,
  offsetY = 0,
  flipX = false,
): void {
  const h = buffer.length;
  const w = buffer[0]?.length ?? 0;
  for (let row = 0; row < grid.length; row += 1) {
    const line = grid[row];
    if (!line) continue;
    const py = offsetY + row;
    if (py < 0 || py >= h) continue;
    const lineW = line.length;
    for (let col = 0; col < lineW; col += 1) {
      const ch = line[col];
      if (!ch || ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      const px = flipX ? offsetX + (lineW - 1 - col) : offsetX + col;
      if (px < 0 || px >= w) continue;
      buffer[py]![px] = color;
    }
  }
}
