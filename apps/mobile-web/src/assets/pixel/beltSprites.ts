import type { HeroGender } from '@hero/shared';
import type { HeroSkeleton192 } from './heroPixelSprites';
import { PIXEL_INK, PixelPainter, type ColorRamp5 } from './pixelPainter';
import { FABRIC } from './fabric';
import { PARODY_BELTS } from './parodyWorn';

/**
 * CINTOS (slot `belt`): ocupam só a cintura e são pintados DEPOIS do traje e antes dos braços,
 * então nunca somem atrás da roupa e as mãos na cintura continuam por cima.
 */

export interface BeltFrame {
  p: PixelPainter;
  /** Centro da cintura e primeira linha da faixa. */
  cx: number;
  top: number;
  half: number;
}

const BELT_HEIGHT = 9;

/** Faixa que contorna a cintura: as pontas sobem um pouco, como um cinto visto de frente. */
export function band(
  { p, cx, top, half }: BeltFrame,
  height: number,
  colorAt: (x: number, row: number, u: number) => string,
) {
  for (let x = -Math.floor(half); x <= half; x += 1) {
    const u = x / half;
    const sag = Math.round(2.4 * (1 - u * u));
    for (let row = 0; row < height; row += 1) p.px(cx + x, top + sag + row, colorAt(x, row, u));
  }
}

export function strapTone(r: ColorRamp5, row: number, u: number, height: number): string {
  if (row === 0) return u > 0.6 ? r.base : r.hi;
  if (row === height - 1) return r.dk;
  return u > 0.62 || row >= height - 3 ? r.sh : r.base;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

const BELTS = {
  // Pochete neon de feirante, com zíper e chaveiro
  belt_pochete_feirante: (f: BeltFrame) => {
    band(f, 6, (_x, row, u) => strapTone(FABRIC.navy, row, u, 6));
    const { p, cx, top } = f;
    const x = cx - 13;
    const y = top;
    p.rect(x + 1, y, 25, 16, FABRIC.pink.base);
    p.rect(x, y + 2, 27, 11, FABRIC.pink.base);
    p.hline(x + 2, x + 24, y, FABRIC.pink.spec);
    p.vline(x, y + 3, y + 11, FABRIC.pink.hi);
    p.rect(x + 23, y + 3, 4, 10, FABRIC.pink.sh);
    p.rect(x + 2, y + 13, 23, 3, FABRIC.pink.sh);
    // Zigue-zague anos 90 e zíper
    for (let i = 0; i <= 22; i += 1) {
      const zig = Math.abs(mod(i, 8) - 4);
      p.px(x + 2 + i, y + 8 + zig, FABRIC.yellow.hi);
      p.px(x + 2 + i, y + 9 + zig, FABRIC.teal.hi);
    }
    for (let i = 3; i <= 23; i += 1) p.px(x + i, y + 4, i % 2 ? FABRIC.steel.spec : FABRIC.steel.sh);
    p.rect(x + 21, y + 4, 3, 5, FABRIC.yellow.base);
  },

  // Corda de varal torcida, pregadores e uma meia esquecida
  belt_corda_varal: (f: BeltFrame) => {
    band(f, 6, (x, row, u) => {
      const twist = mod(x + row * 2, 8);
      if (twist === 0) return FABRIC.cream.dk;
      return twist < 4 ? (u > 0.6 ? FABRIC.cream.base : FABRIC.cream.hi) : FABRIC.cream.sh;
    });
    const { p, cx, top } = f;
    const peg = (x: number, y: number, r: ColorRamp5) => {
      p.rect(x, y, 5, 11, r.base);
      p.vline(x, y, y + 10, r.hi);
      p.vline(x + 4, y, y + 10, r.sh);
      p.vline(x + 2, y + 6, y + 10, r.dk);
      p.hline(x, x + 4, y + 4, FABRIC.steel.base);
    };
    // Meia pendurada
    p.rect(cx + 9, top + 8, 7, 9, FABRIC.white.base);
    p.rect(cx + 9, top + 14, 11, 5, FABRIC.white.base);
    p.hline(cx + 9, cx + 15, top + 10, FABRIC.red.base);
    p.hline(cx + 9, cx + 15, top + 12, FABRIC.blue.base);
    p.hline(cx + 9, cx + 19, top + 18, FABRIC.white.sh);
    p.rect(cx + 17, top + 15, 3, 4, FABRIC.red.base);
    peg(cx + 10, top - 1, FABRIC.red);
    peg(cx - 19, top - 1, FABRIC.green);
    // Nó com as pontas soltas
    p.line(cx - 3, top + 6, cx - 7, top + 17, FABRIC.cream.sh, 1);
    p.line(cx, top + 6, cx + 2, top + 15, FABRIC.cream.base, 1);
    p.ellipse(cx - 1.5, top + 5, 5, 4.4, FABRIC.cream.sh);
    p.ellipse(cx - 2, top + 4.4, 3.8, 3.2, FABRIC.cream.hi);
    p.line(cx - 4, top + 6, cx + 1, top + 3, FABRIC.cream.dk, 0);
  },

  // Fivelão oval de rodeio com estrela e corda em volta
  belt_fivela_rodeio: (f: BeltFrame) => {
    band(f, BELT_HEIGHT, (x, row, u) => {
      if ((row === 2 || row === 6) && mod(x, 4) < 2) return FABRIC.cream.sh;
      return strapTone(FABRIC.leather, row, u, BELT_HEIGHT);
    });
    const { p, cx, top } = f;
    const y = top + 6;
    p.ellipse(cx, y, 14, 9.4, FABRIC.yellow.dk);
    for (let a = 0; a < 360; a += 12) {
      const rad = (a * Math.PI) / 180;
      p.ellipse(cx + Math.cos(rad) * 12.6, y + Math.sin(rad) * 8, 1.4, 1.4, a % 24 ? FABRIC.yellow.sh : FABRIC.yellow.hi);
    }
    p.ellipse(cx, y, 10.4, 6.4, FABRIC.yellow.base);
    p.ellipse(cx - 1, y - 1, 8.4, 4.6, FABRIC.yellow.hi);
    star(p, cx, y, FABRIC.red.base);
    p.line(cx - 8, y - 2, cx - 5, y - 5, '#ffffff', 0);
  },

  // Cinto de ferramentas: martelo, chave de fenda, fita isolante e trena
  belt_ferramentas_tio: (f: BeltFrame) => {
    const { p, cx, top } = f;
    band(f, BELT_HEIGHT, (_x, row, u) => strapTone(FABRIC.leather, row, u, BELT_HEIGHT));
    const pouch = (x: number, w: number) => {
      p.rect(x, top + 5, w, 13, FABRIC.leather.base);
      p.hline(x, x + w - 1, top + 5, FABRIC.leather.hi);
      p.vline(x + w - 1, top + 5, top + 17, FABRIC.leather.sh);
      p.hline(x, x + w - 1, top + 17, FABRIC.leather.dk);
      for (let i = x + 1; i < x + w - 1; i += 3) p.px(i, top + 8, FABRIC.cream.sh);
    };
    // Martelo
    p.rect(cx - 21, top - 3, 4, 12, FABRIC.leather.spec);
    p.rect(cx - 24, top - 7, 10, 5, FABRIC.steel.base);
    p.hline(cx - 24, cx - 15, top - 7, FABRIC.steel.spec);
    // Chave de fenda
    p.rect(cx + 14, top - 7, 4, 8, FABRIC.red.base);
    p.vline(cx + 14, top - 7, top, FABRIC.red.hi);
    p.rect(cx + 19, top - 4, 3, 7, FABRIC.blue.base);
    pouch(cx - 24, 11);
    pouch(cx + 12, 12);
    // Fita isolante pendurada
    p.ellipse(cx - 6, top + 12, 5, 5, FABRIC.yellow.sh);
    p.ellipse(cx - 6.4, top + 11.6, 4.2, 4.2, FABRIC.yellow.hi);
    p.ellipse(cx - 6, top + 12, 1.9, 1.9, PIXEL_INK);
    // Fivela simples
    p.rect(cx - 1, top + 1, 10, 10, FABRIC.steel.sh);
    p.rect(cx, top + 2, 8, 8, FABRIC.steel.spec);
    p.rect(cx + 2, top + 4, 4, 4, FABRIC.leather.sh);
  },

  // Cinturão de campeão: faixa larga, placas laterais e medalhão
  belt_campeao_bairro: (f: BeltFrame) => {
    const wide = 12;
    band({ ...f, top: f.top - 1 }, wide, (_x, row, u) => strapTone(FABRIC.navy, row, u, wide));
    const { p, cx, top } = f;
    for (const s of [-1, 1]) {
      const x = cx + s * 18;
      p.rect(x - 4, top + 1, 9, 9, FABRIC.yellow.sh);
      p.rect(x - 3, top + 2, 7, 7, FABRIC.yellow.base);
      p.rect(x - 1, top + 4, 3, 3, s < 0 ? FABRIC.green.base : FABRIC.blue.base);
      p.px(x - 3, top + 2, '#ffffff');
    }
    const y = top + 6;
    p.ellipse(cx, y, 13, 11, FABRIC.yellow.dk);
    p.ellipse(cx, y, 12, 10, FABRIC.yellow.base);
    p.ellipse(cx - 1, y - 1, 10, 8, FABRIC.yellow.hi);
    p.ellipse(cx, y, 8, 6.8, FABRIC.red.sh);
    p.ellipse(cx - 0.4, y - 0.4, 7, 5.8, FABRIC.red.base);
    star(p, cx, y, FABRIC.yellow.spec);
    // Coroa no alto do medalhão
    p.rect(cx - 5, top - 7, 11, 3, FABRIC.yellow.base);
    for (const x of [-5, 0, 5]) {
      p.vline(cx + x, top - 10, top - 7, FABRIC.yellow.hi);
      p.px(cx + x, top - 11, FABRIC.red.base);
    }
  },

  // Fitinhas coloridas amarradas lado a lado, com as pontas balançando
  belt_mil_fitinhas: (f: BeltFrame) => {
    const { p, cx, top, half } = f;
    const colors = [FABRIC.yellow, FABRIC.blue, FABRIC.pink, FABRIC.green, FABRIC.white, FABRIC.orange, FABRIC.purple, FABRIC.red, FABRIC.teal];
    const tails = [15, 11, 17, 12, 18, 13, 16, 11, 14];
    const width = 5;
    const count = Math.floor((half * 2 + 1) / width);
    const startX = cx - Math.floor((count * width) / 2);
    band(f, 8, (x, row, u) => {
      const r = colors[mod(Math.floor((x - row + 60) / 5), colors.length)]!;
      return strapTone(r, row, u, 8);
    });
    for (let i = 0; i < count; i += 1) {
      const r = colors[(i * 2) % colors.length]!;
      const x = startX + i * width;
      const y = top + 3;
      const end = y + tails[i % tails.length]!;
      p.rect(x + 1, y, 3, end - y, r.base);
      p.vline(x + 3, y + 2, end - 1, r.sh);
      // Ponta cortada em V e o nó do pedido
      p.px(x + 1, end, r.base);
      p.px(x + 3, end, r.sh);
      p.rect(x, y - 1, 5, 4, r.hi);
      p.hline(x, x + 4, y + 2, r.dk);
      p.vline(x + 4, y - 1, y + 2, r.sh);
    }
  },
} satisfies Record<string, (f: BeltFrame) => void>;

const STAR_ROWS = ['...#...', '..###..', '#######', '.#####.', '.##.##.'] as const;

function star(p: PixelPainter, cx: number, cy: number, fill: string) {
  STAR_ROWS.forEach((row, dy) =>
    [...row].forEach((ch, dx) => {
      if (ch === '#') p.px(cx - 3 + dx, cy - 2 + dy, fill);
    }),
  );
}

export function drawWornBelt192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  gender: HeroGender,
  assetKey: string,
): void {
  const buf = new PixelPainter(p.width, p.height);
  const draw = (BELTS as Record<string, (f: BeltFrame) => void>)[assetKey] ?? PARODY_BELTS[assetKey] ?? BELTS.belt_fivela_rodeio;
  draw({
    p: buf,
    cx: sk.torsoBottom.x,
    top: sk.torsoBottom.y - 1,
    half: gender === 'feminino' ? 24 : 25.5,
  });
  buf.outline(PIXEL_INK, 2);
  buf.compositeOnto(p);
}
