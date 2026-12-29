import { FABRIC, ramp } from './fabric';
import { PIXEL_INK, PixelPainter, type ColorRamp5 } from './pixelPainter';
import { boxRelief, discRelief, polyRelief, relief, starPoints, strokeRelief, tint, toPoints, type Pt } from './reliefKit';
import { drawLimb, drawLock, type ClothPoint } from './spriteShapes';
import type { SuitPattern } from './suitSprites';
import type { BootCuff, FootPoint } from './wornItemPixelSprites';

/**
 * Linha genérica de herói (migration 016): máscaras, trajes, botas e capas que combinam entre si.
 * Máscaras e botas são desenhadas do mesmo jeito no corpo e no ícone; as capas recebem o molde.
 */

export const TANGERINE = ramp('#ffe0b8', '#ffa75a', '#f47b20', '#b94c17', '#6b2612');
export const LAGOON = ramp('#c9fff4', '#4fd8cb', '#1c9fa3', '#13697b', '#103f55');
export const CHARCOAL = ramp('#9aa5bd', '#59637d', '#3a4259', '#262c40', '#161a2a');
export const CRIMSON = ramp('#ffb3a6', '#f0545a', '#bf2440', '#7f173a', '#470e2a');
export const LUNAR = ramp('#ffffff', '#f6f9ff', '#dbe4f2', '#9fb0cc', '#5d6d90');
export const VIOLET = ramp('#e3c9ff', '#a273f2', '#6d3fcb', '#46278c', '#281656');
export const LIME = ramp('#fbffc9', '#e3ff5c', '#b6ea1f', '#74a80f', '#3d5e0c');
export const BRONZE = ramp('#fff0b5', '#f0bd5a', '#c98a2b', '#8a5520', '#4d2c17');
export const WINE = ramp('#f5b5c8', '#c04a72', '#8c2450', '#5b163c', '#330c28');
const STEEL = FABRIC.steel;
const WHITE = FABRIC.white;
const GOLD = FABRIC.yellow;

const mod = (n: number, m: number) => ((Math.round(n) % m) + m) % m;
const shade = (r: ColorRamp5, c: ClothPoint) => r[c.tone];

function boltPoints(x: number, y: number, k: number): Pt[] {
  return ([[2, -8], [-5, 1], [-1, 1], [-3, 8], [5, -2], [1, -2]] as const).map(([dx, dy]) => [x + dx * k, y + dy * k]);
}

/* ===================== Máscaras ===================== */

const EYE_X = 10;

function cutEyes(m: PixelPainter, cx: number, cy: number, rx = 8.6, ry = 7.4) {
  for (const s of [-1, 1]) m.ellipse(cx + s * EYE_X, cy, rx, ry, null);
}

export type MaskDrawer = (p: PixelPainter, cx: number, cy: number) => void;

export const HERO_KIT_HEADS: Readonly<Record<string, MaskDrawer>> = {
  // Máscara de baile preta com friso dourado
  head_mascara_anonimo: (p, cx, cy) => {
    relief(
      p,
      CHARCOAL,
      (m) => {
        for (const s of [-1, 1]) {
          m.poly(
            toPoints([
              [cx, cy - 6], [cx + s * 9, cy - 11], [cx + s * 21, cy - 11], [cx + s * 28, cy - 15],
              [cx + s * 24.6, cy + 2], [cx + s * 18, cy + 10], [cx + s * 8, cy + 10], [cx, cy + 5],
            ]),
            '#fff',
          );
        }
        cutEyes(m, cx, cy);
      },
      { depth: 2, gloss: true },
    );
    for (const s of [-1, 1]) {
      p.line(cx + s * 3, cy - 7, cx + s * 9, cy - 10, GOLD.base, 0);
      p.line(cx + s * 9, cy - 10, cx + s * 21, cy - 10, GOLD.hi, 0);
      p.line(cx + s * 21, cy - 10, cx + s * 26, cy - 13, GOLD.base, 0);
    }
    polyRelief(p, GOLD, [[cx, cy - 8], [cx + 3, cy - 4], [cx, cy], [cx - 3, cy - 4]], { depth: 1, gloss: true });
  },

  // Bandana com furos nos olhos e pontas voando para trás
  head_bandana_vigilante: (p, cx, cy) => {
    drawLock(p, { x: cx + 22, y: cy - 2 }, { x: cx + 36, y: cy - 8 }, { x: cx + 40, y: cy + 8 }, 8, CRIMSON, { belly: 0.8, tip: 2 });
    drawLock(p, { x: cx + 22, y: cy }, { x: cx + 32, y: cy + 4 }, { x: cx + 31, y: cy + 20 }, 8, CRIMSON, { belly: 0.8, tip: 2 });
    relief(
      p,
      CRIMSON,
      (m) => {
        m.poly(toPoints([[cx - 26, cy - 9], [cx, cy - 12], [cx + 26, cy - 9], [cx + 26, cy + 8], [cx, cy + 9], [cx - 26, cy + 8]]), '#fff');
        cutEyes(m, cx, cy);
      },
      { depth: 2 },
    );
    // Dobras do pano e nó na lateral
    p.line(cx - 24, cy + 5, cx - 19, cy + 6, CRIMSON.dk, 0);
    p.line(cx - 23, cy - 5, cx - 19, cy - 7, CRIMSON.spec, 0);
    discRelief(p, CRIMSON, cx + 25, cy - 1, 4, 5, { depth: 1 });
  },

  // Máscara de luta livre: rosto inteiro, chamas em volta dos olhos e boca aberta
  head_capuz_luta_livre: (p, cx, cy) => {
    relief(
      p,
      LAGOON,
      (m) => {
        m.ellipse(cx, cy - 2, 28, 30, '#fff');
        m.ellipse(cx, cy + 10, 25, 22, '#fff');
      },
      { depth: 5, gloss: true },
    );
    for (const s of [-1, 1]) {
      const at = (x: number, y: number): Pt => [cx + s * x, cy + y];
      polyRelief(
        p,
        TANGERINE,
        [at(1, -3), at(3, -14), at(8, -10), at(12, -21), at(16, -11), at(23, -17), at(21, -4), at(25, 3), at(18, 5), at(17, 13), at(11, 9), at(6, 13), at(4, 4)],
        { depth: 2 },
      );
    }
    // Faixa central com estrela
    p.poly(toPoints([[cx - 3, cy - 31], [cx + 3, cy - 31], [cx + 2, cy - 12], [cx - 2, cy - 12]]), WHITE.base);
    polyRelief(p, GOLD, starPoints(cx, cy - 22, 7, 0.48), { depth: 1, gloss: true });
    // Boca com debrum branco
    p.ellipse(cx, cy + 16, 12, 7, WHITE.base);
    p.ellipse(cx, cy + 15.4, 11, 6, WHITE.spec);
    p.ellipse(cx, cy + 16, 9, 4.6, null);
    for (const s of [-1, 1]) p.ellipse(cx + s * EYE_X, cy, 8.4, 7.2, null);
  },

  // Capuz de moletom de lona com máscara de sombra e olhos acesos
  head_capuz_justiceiro: (p, cx, cy) => {
    relief(
      p,
      VIOLET,
      (m) => {
        m.poly(toPoints([[cx, cy - 40], [cx + 16, cy - 31], [cx + 30, cy - 10], [cx + 31, cy + 14], [cx + 23, cy + 32], [cx - 23, cy + 32], [cx - 31, cy + 14], [cx - 30, cy - 10], [cx - 16, cy - 31]]), '#fff');
        m.ellipse(cx, cy + 6, 21, 24, null);
        m.rect(cx - 14, cy + 22, 29, 12, null);
      },
      { depth: 4 },
    );
    // Vinco no alto e barra costurada
    p.line(cx, cy - 37, cx - 2, cy - 21, VIOLET.dk, 0);
    p.line(cx + 1, cy - 36, cx + 7, cy - 24, VIOLET.sh, 0);
    for (let a = 200; a <= 340; a += 9) {
      const t = (a * Math.PI) / 180;
      p.px(cx + Math.cos(t) * 24, cy + 6 + Math.sin(t) * 27, LIME.base);
    }
    // Sombra que o capuz joga no rosto, com olhos brilhando
    p.ellipse(cx, cy - 1, 21, 13, CHARCOAL.dk);
    p.ellipse(cx, cy + 8, 17, 6, null);
    p.ellipse(cx, cy + 2, 20, 7, CHARCOAL.dk);
    for (const s of [-1, 1]) {
      p.poly(toPoints([[cx + s * 3, cy + 1], [cx + s * 16, cy - 5], [cx + s * 15, cy + 2], [cx + s * 7, cy + 5]]), LIME.base);
      p.poly(toPoints([[cx + s * 5, cy + 1], [cx + s * 14, cy - 3], [cx + s * 13, cy + 1], [cx + s * 8, cy + 3]]), LIME.spec);
    }
    for (const s of [-1, 1]) strokeRelief(p, LIME, [[cx + s * 15, cy + 27], [cx + s * 13, cy + 39]], 1.6);
  },

  // Capacete lunar com visor dourado e antena
  head_capacete_astronauta: (p, cx, cy) => {
    strokeRelief(p, STEEL, [[cx + 24, cy - 14], [cx + 30, cy - 32]], 1.6);
    discRelief(p, CRIMSON, cx + 30, cy - 34, 3.4, 3.4, { depth: 1, gloss: true });
    for (const s of [-1, 1]) discRelief(p, LAGOON, cx + s * 29, cy + 2, 5, 8, { depth: 2, gloss: true });
    relief(
      p,
      LUNAR,
      (m) => {
        m.ellipse(cx, cy - 2, 31, 31, '#fff');
        m.rect(cx - 24, cy + 16, 49, 14, '#fff');
      },
      { depth: 5, gloss: true },
    );
    relief(p, LAGOON, (m) => m.rect(cx - 25, cy + 25, 51, 6, '#fff'), { depth: 1, gloss: true });
    relief(p, STEEL, (m) => m.ellipse(cx, cy + 1, 24, 19, '#fff'), { depth: 2 });
    // Visor espelhado: horizonte refletido
    const visor = { rx: 21.4, ry: 16.4 };
    p.ellipse(cx, cy + 1, visor.rx, visor.ry, GOLD.base);
    tint(p, cx - 22, cy - 16, 45, 35, (x, y, c) => {
      if (c !== GOLD.base) return null;
      const v = (y - cy + 16) / 34 + ((x + y) % 2 ? 0.03 : -0.03);
      const hill = cy + 8 + Math.sin((x - cx) / 5) * 1.6;
      if (y > hill) return BRONZE.dk;
      return v < 0.24 ? GOLD.spec : v < 0.45 ? GOLD.hi : v < 0.68 ? GOLD.base : TANGERINE.base;
    });
    p.line(cx - 15, cy + 1, cx - 7, cy - 11, '#ffffff', 1);
    p.line(cx - 10, cy + 3, cx - 4, cy - 7, '#ffffff', 0);
    p.rect(cx - 4, cy - 31, 9, 5, CRIMSON.base);
    p.hline(cx - 4, cx + 4, cy - 31, CRIMSON.hi);
  },
};

/* ===================== Trajes ===================== */

export type EmblemDrawer = (p: PixelPainter, x: number, y: number, size: number) => void;

/** Emblema do peito: mesmo desenho no traje vestido (`size` 1) e no ícone (menor). */
export const HERO_KIT_EMBLEMS: Readonly<Record<string, EmblemDrawer>> = {
  // H de "herói, mas ainda em período de experiência"
  suit_heroi_iniciante: (p, x, y, k) => {
    discRelief(p, GOLD, x, y, 10 * k, 10 * k, { depth: 2, gloss: true });
    const [w, h] = [Math.round(3 * k), Math.round(11 * k)];
    const [left, top] = [Math.round(x - 5 * k), Math.round(y - 5 * k)];
    const right = Math.round(x + 5 * k) - w + 1;
    p.rect(left, top, w, h, LAGOON.dk);
    p.rect(right, top, w, h, LAGOON.dk);
    p.rect(left, Math.round(y - k), right - left + 1, w, LAGOON.dk);
  },
  suit_vigilante_beco: (p, x, y, k) => {
    // Chave de fenda e chave inglesa cruzadas
    strokeRelief(p, CRIMSON, [[x - 7 * k, y - 7 * k], [x + 6 * k, y + 6 * k]], 1.8 * k, { gloss: true });
    strokeRelief(p, STEEL, [[x + 7 * k, y - 7 * k], [x - 6 * k, y + 6 * k]], 1.8 * k, { gloss: true });
    discRelief(p, STEEL, x + 7 * k, y - 7 * k, 3.6 * k, 3.6 * k, { depth: 1 });
    p.px(x + 8 * k, y - 8 * k, CHARCOAL.dk);
    p.px(x + 9 * k, y - 9 * k, CHARCOAL.dk);
  },
  suit_astronauta_laje: (p, x, y, k) => {
    // Painel de controle com botões
    boxRelief(p, STEEL, x - 11 * k, y - 6 * k, 23 * k, 14 * k, { depth: 1, gloss: true });
    p.rect(x - 8 * k, y - 3 * k, 9 * k, 6 * k, LAGOON.dk);
    p.hline(x - 7 * k, x - 2 * k, y - 1 * k, LAGOON.hi);
    p.hline(x - 7 * k, x - 4 * k, y + 1 * k, LAGOON.spec);
    for (const [dx, dy, r] of [[5, -2, CRIMSON], [9, -2, GOLD], [5, 3, LIME], [9, 3, TANGERINE]] as const) {
      p.ellipse(x + dx * k, y + dy * k, 1.5 * k, 1.5 * k, r.base);
    }
  },
  suit_raio_de_vila: (p, x, y, k) => polyRelief(p, LIME, boltPoints(x, y, 1.4 * k), { depth: 1, gloss: true }),
  suit_gladiador_bronze: (p, x, y, k) => {
    // Tampinha de garrafa como brasão
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI) / 6;
      p.ellipse(x + Math.cos(a) * 8 * k, y + Math.sin(a) * 8 * k, 2 * k, 2 * k, i > 2 && i < 8 ? WINE.sh : WINE.base);
    }
    discRelief(p, WINE, x, y, 7.6 * k, 7.6 * k, { depth: 2, gloss: true });
    polyRelief(p, BRONZE, starPoints(x, y, 5.4 * k, 0.48), { depth: 1 });
  },
};

function emblem(key: string, v = 0.36): NonNullable<SuitPattern['details']> {
  return ({ p, chest }) => {
    const c = chest(0, v);
    HERO_KIT_EMBLEMS[key]!(p, c.x, c.y, 1);
  };
}

export const HERO_KIT_SUITS: Readonly<Record<string, SuitPattern>> = {
  // Collant de duas cores com calção por cima
  suit_heroi_iniciante: {
    collar: 'round',
    seam: LAGOON.dk,
    legLength: 0.95,
    legFlare: 0,
    sleeveLength: 1,
    longSleeve: true,
    gloves: TANGERINE,
    hem: false,
    color: (part, c) => {
      if (part === 'leg') return shade(c.v < 0.19 - Math.abs(c.u) * 0.1 ? TANGERINE : LAGOON, c);
      if (part === 'torso' && c.v < 0.16) return shade(TANGERINE, c);
      if (part === 'torso' && Math.abs(c.u) > 0.8) return shade(LAGOON, { ...c, tone: c.u < 0 ? 'hi' : 'sh' });
      return shade(LAGOON, c);
    },
    details: emblem('suit_heroi_iniciante'),
  },

  // Placas grafite com friso carmim
  suit_vigilante_beco: {
    collar: 'round',
    seam: CHARCOAL.dk,
    legLength: 0.95,
    legFlare: 0.6,
    sleeveLength: 1,
    longSleeve: true,
    gloves: CRIMSON,
    hem: false,
    color: (part, c) => {
      if (part === 'torso') {
        // Abdômen em gomos e contorno do peitoral
        const chestLine = 0.56 + Math.abs(c.u) * -0.14;
        if (Math.abs(c.v - chestLine) < 0.025) return CRIMSON.base;
        if (c.v > chestLine && (Math.abs(c.u) < 0.04 || (Math.abs(c.u) < 0.44 && mod(c.y, 8) === 0))) return CHARCOAL.dk;
        if (c.v > chestLine && Math.abs(c.u) > 0.62) return shade(CRIMSON, c);
        return shade(CHARCOAL, c);
      }
      if (part === 'leg') {
        if (c.v > 0.44 && c.v < 0.57) return shade(CRIMSON, c);
        if (Math.abs(c.u) > 0.7 && c.v > 0.1) return CHARCOAL.dk;
        return shade(CHARCOAL, c);
      }
      if (c.v < 0.17) return shade(CRIMSON, c);
      return c.v > 0.44 && c.v < 0.56 ? CHARCOAL.dk : shade(CHARCOAL, c);
    },
    details: emblem('suit_vigilante_beco', 0.28),
  },

  // Traje pressurizado de papel-alumínio e nylon, em gomos acolchoados
  suit_astronauta_laje: {
    collar: 'round',
    seam: LUNAR.dk,
    legLength: 0.95,
    legFlare: 2.6,
    sleeveLength: 1,
    longSleeve: true,
    gloves: LAGOON,
    hem: false,
    color: (part, c) => {
      if (part === 'torso') {
        if (c.v < 0.1) return shade(LAGOON, c);
        if (c.v > 0.84) return shade(LAGOON, c);
        if (Math.abs(Math.abs(c.u) - 0.62) < 0.07) return shade(CRIMSON, c);
        return shade(LUNAR, c);
      }
      if (part === 'leg' && c.v > 0.44 && c.v < 0.56) return shade(LAGOON, c);
      const ring = mod(c.v * (part === 'leg' ? 78 : 60), 9);
      if (ring === 0) return LUNAR.dk;
      if (ring === 1) return LUNAR.spec;
      return shade(LUNAR, c);
    },
    details: (ctx) => {
      emblem('suit_astronauta_laje', 0.46)(ctx);
      const patch = ctx.chest(-0.36, 0.16);
      discRelief(ctx.p, CRIMSON, patch.x, patch.y, 3, 3, { depth: 1 });
    },
  },

  // Malha violeta com raios descendo pelos lados
  suit_raio_de_vila: {
    collar: 'v',
    seam: VIOLET.dk,
    legLength: 0.95,
    legFlare: 0,
    sleeveLength: 1,
    longSleeve: true,
    gloves: LIME,
    hem: false,
    color: (part, c) => {
      if (part === 'leg' && c.v < 0.09) return shade(VIOLET, c);
      const zig = Math.abs(mod(c.y, 16) - 8) / 8;
      if (part === 'torso') {
        const edge = 0.62 + zig * 0.2;
        if (Math.abs(c.u) > edge) return VIOLET.dk;
        if (Math.abs(c.u) > edge - 0.12) return shade(LIME, c);
        return shade(VIOLET, c);
      }
      const along = Math.abs(mod(c.v * 60, 14) - 7) / 7;
      const off = c.u - (along - 0.5) * 0.7;
      if (Math.abs(off) < 0.15) return shade(LIME, c);
      return shade(VIOLET, c);
    },
    details: emblem('suit_raio_de_vila', 0.42),
  },

  // Couraça de bronze, túnica vinho e saiote de tiras de couro
  suit_gladiador_bronze: {
    collar: 'round',
    seam: BRONZE.dk,
    legLength: 0.44,
    legFlare: 2,
    sleeveLength: 0.6,
    hem: false,
    color: (part, c) => {
      if (part === 'leg') {
        if (c.v < 0.08) return shade(BRONZE, c);
        const strip = mod(c.x, 7);
        if (strip === 0) return FABRIC.leather.dk;
        if (c.v > 0.86) return shade(BRONZE, c);
        return strip === 3 && mod(c.y, 7) < 2 ? BRONZE.spec : shade(FABRIC.leather, c);
      }
      if (part === 'sleeve') {
        // Ombreira em lâminas sobre a túnica
        if (c.v > 0.62) return shade(WINE, c);
        return mod(c.v * 22, 5) === 0 ? BRONZE.dk : shade(BRONZE, c);
      }
      // Músculos esculpidos no metal
      const pec = 0.5 - ((Math.abs(c.u) - 0.4) / 0.62) ** 2 * 0.16;
      if (Math.abs(c.v - pec) < 0.03 && Math.abs(c.u) < 0.84) return BRONZE.dk;
      if (c.v > 0.54 && Math.abs(c.u) < 0.36 && (Math.abs(c.u) < 0.05 || mod(c.y, 9) === 0)) return BRONZE.sh;
      return shade(BRONZE, c);
    },
    details: emblem('suit_gladiador_bronze', 0.24),
  },
};

/* ===================== Botas ===================== */

function sole(p: PixelPainter, at: FootPoint, down: number, height: number, r: ColorRamp5) {
  for (let i = 0; i < height; i += 1) p.hline(at(-10, 0).x, at(15.6, 0).x, at(0, down + i).y, i === 0 ? r.hi : r.sh);
}

/** Cano alto + pé: a silhueta comum das botas de herói. */
function bootBody(p: PixelPainter, at: FootPoint, r: ColorRamp5, top: number, width: number) {
  drawLimb(p, [at(0, top), at(0.5, 1)], width, 9.6, r, null);
  drawLimb(p, [at(-2, 4), at(9.2, 4.4)], 7.8, 6.8, r, null);
  // Vinco do peito do pé
  p.line(at(-4, 1).x, at(0, 1).y, at(4, 2).x, at(0, 2).y, r.sh, 0);
}

export const HERO_KIT_BOOTS: Readonly<Record<string, (p: PixelPainter, at: FootPoint) => void>> = {
  boots_heroi_iniciante: (p, at) => {
    bootBody(p, at, TANGERINE, -22, 11.6);
    p.line(at(-6, -16).x, at(0, -16).y, at(-6, -8).x, at(0, -8).y, TANGERINE.spec, 0);
    sole(p, at, 10, 4, LAGOON);
  },
  boots_vigilante_beco: (p, at) => {
    bootBody(p, at, CHARCOAL, -22, 12);
    // Tiras com fivela em volta do cano e biqueira de aço
    for (const down of [-13, -5]) {
      for (let out = -11; out <= 11; out += 1) {
        const q = at(out, down);
        const y = q.y + Math.round(2.4 * Math.sqrt(1 - (out / 12) ** 2));
        if (!p.get(q.x, y)) continue;
        p.px(q.x, y - 1, CRIMSON.hi);
        p.px(q.x, y, CRIMSON.base);
        p.px(q.x, y + 1, CRIMSON.sh);
      }
      const b = at(3, down);
      boxRelief(p, STEEL, b.x - 2, b.y, 5, 5, { depth: 1, gloss: true });
    }
    drawLimb(p, [at(9, 5), at(12, 5.4)], 4, 4, STEEL);
    sole(p, at, 9, 5, CHARCOAL);
    for (const out of [-7, -2, 3, 8, 13]) p.vline(at(out, 0).x, at(0, 11).y, at(0, 13).y, PIXEL_INK);
  },
  boots_astronauta_laje: (p, at) => {
    // Gomos acolchoados cada vez mais largos
    for (const [down, w] of [[-20, 11], [-12, 11.6], [-4, 11.6]] as const) {
      drawLimb(p, [at(-2.6, down), at(2.6, down)], w * 0.74, w * 0.74, LUNAR);
    }
    drawLimb(p, [at(-2, 4), at(9.6, 4)], 8.4, 7.4, LUNAR);
    for (let out = -8; out <= 8; out += 1) {
      const q = at(out, -1);
      p.px(q.x, q.y + 2, LAGOON.base);
      p.px(q.x, q.y + 3, LAGOON.sh);
    }
    sole(p, at, 8, 6, LAGOON);
    for (const out of [-8, -4, 0, 4, 8, 12]) p.vline(at(out, 0).x, at(0, 10).y, at(0, 13).y, LAGOON.dk);
  },
  boots_raio_de_vila: (p, at) => {
    // Asinha em forma de raio, para fora do tornozelo
    polyRelief(
      p,
      LIME,
      ([[9, -4], [16, -15], [14, -8], [18, -8], [10, 2]] as const).map(([o, d]): Pt => [at(o, 0).x, at(0, d).y]),
      { depth: 1, gloss: true },
    );
    bootBody(p, at, VIOLET, -20, 11.4);
    p.poly([at(2, -16), at(-5, -7), at(-1, -7), at(-3, 1), at(5, -9), at(1, -9)], LIME.base);
    p.line(at(1, -14).x, at(0, -14).y, at(-3, -8).x, at(0, -8).y, LIME.spec, 0);
    sole(p, at, 10, 4, LIME);
  },
  boots_gladiador_bronze: (p, at) => {
    // Caneleira de bronze sobre sandália de tiras
    drawLimb(p, [at(-2, 4), at(9.2, 4.6)], 7.6, 6.4, FABRIC.leather, null);
    drawLimb(p, [at(0, -20), at(0.4, -1)], 11.4, 9.4, BRONZE);
    for (const out of [1, 6, 11]) p.line(at(out, 0).x, at(0, 0).y, at(out + 2, 0).x, at(0, 8).y, FABRIC.leather.dk, 0);
    p.line(at(1, -18).x, at(0, -18).y, at(1, 0).x, at(0, 0).y, BRONZE.spec, 0);
    p.line(at(2, -18).x, at(0, -18).y, at(2, 0).x, at(0, 0).y, BRONZE.sh, 0);
    const g = at(1, -13);
    discRelief(p, WINE, g.x, g.y, 3.6, 3.6, { depth: 1, gloss: true });
    sole(p, at, 10, 4, FABRIC.leather);
  },
};

export const HERO_KIT_CUFFS: Readonly<Record<string, BootCuff>> = {
  boots_heroi_iniciante: { top: -25, rx: 13, ry: 4, tone: GOLD, rim: 5 },
  boots_vigilante_beco: { top: -24, rx: 13, ry: 4, tone: CRIMSON, rim: 3 },
  boots_astronauta_laje: { top: -25, rx: 13, ry: 4, tone: LAGOON, rim: 5 },
  boots_raio_de_vila: { top: -23, rx: 13, ry: 4, tone: LIME, rim: 3 },
  boots_gladiador_bronze: { top: -24, rx: 13, ry: 4, tone: BRONZE, rim: 4 },
};

/* ===================== Capas ===================== */

/** Molde da capa: serve para o corpo (110×130) e para o ícone (52×46). */
export interface CapeShape {
  p: PixelPainter;
  cx: number;
  topY: number;
  botY: number;
  /** Meia largura no ombro e na barra. */
  topHalf: number;
  botHalf: number;
  /** Largura de uma prega; detalhes acompanham a escala. */
  unit: number;
}

type CapePaint = (at: { u: number; t: number; x: number; y: number; fold: number }) => string | null;

/** Pano com pregas que abrem para baixo e barra ondulada. */
function drape({ p, cx, topY, botY, topHalf, botHalf }: CapeShape, wave: number, paint: CapePaint) {
  for (let x = Math.floor(cx - botHalf); x <= cx + botHalf; x += 1) {
    for (let y = topY; y <= botY; y += 1) {
      const t = (y - topY) / (botY - topY);
      const half = topHalf + (botHalf - topHalf) * t ** 0.85;
      const u = (x - cx) / half;
      if (Math.abs(u) > 1) continue;
      const fold = Math.sin(u * 11 + Math.sin(t * 2.6) * 0.5);
      if (y > botY - wave * (0.5 - fold * 0.5)) continue;
      const color = paint({ u, t, x, y, fold });
      if (color) p.px(x, y, color);
    }
  }
}

const foldTone = (r: ColorRamp5, fold: number, u: number) =>
  fold > 0.72 ? r.hi : fold > -0.25 ? (u > 0.7 ? r.sh : r.base) : fold > -0.78 ? r.sh : r.dk;

export const HERO_KIT_CAPES: Readonly<Record<string, (shape: CapeShape) => void>> = {
  // Clássica de duas cores: barra larga em contraste
  cape_heroi_iniciante: (s) =>
    drape(s, s.unit, ({ u, t, fold }) => foldTone(t > 0.86 ? GOLD : TANGERINE, fold, u)),

  // Rasgada, com forro carmim aparecendo nas pregas fundas
  cape_vigilante_beco: (s) => {
    const { p, cx, botY, botHalf, unit } = s;
    drape(s, 0, ({ u, x, y, fold }) => {
      const tooth = Math.abs(mod(x - cx, unit * 2.4) - unit * 1.2) / (unit * 1.2);
      const cut = botY - tooth * unit * (1.8 + Math.sin((x - cx) * 0.37) * 0.8);
      if (y > cut) return null;
      return fold < -0.45 ? (fold < -0.85 ? CRIMSON.dk : CRIMSON.sh) : foldTone(CHARCOAL, fold, u);
    });
    // Furos de tanta fuga por cima de muro
    for (const [dx, dy, r] of [[-0.42, 0.3, 0.34], [0.5, 0.42, 0.42], [0.1, 0.24, 0.26]] as const) {
      p.ellipse(cx + dx * botHalf, botY - dy * (botY - s.topY), r * unit, r * unit * 1.4, null);
    }
  },

  // Noite estrelada com barra prateada
  cape_astronauta_laje: (s) =>
    drape(s, s.unit * 0.8, ({ u, t, x, y, fold }) => {
      if (t > 0.9) return foldTone(STEEL, fold, u);
      const star = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      if (star < 0.012) return star < 0.004 ? GOLD.hi : '#ffffff';
      const night = t + (mod(x, 2) + mod(y, 2) * 2) / 22;
      return foldTone(night < 0.36 ? FABRIC.navy : night < 0.68 ? FABRIC.blue : VIOLET, fold - 0.3, u);
    }),

  // Barra em zigue-zague, como descarga elétrica
  cape_raio_de_vila: (s) => {
    const { cx, botY, topY, unit } = s;
    drape(s, 0, ({ u, x, y, fold }) => {
      const zig = Math.abs(mod(x - cx, unit * 2.4) - unit * 1.2);
      const edge = botY - zig;
      if (y > edge) return null;
      if (y > edge - unit * 0.7) return foldTone(LIME, fold, u);
      const inner = topY + (botY - topY) * 0.62 - zig;
      if (y > inner && y < inner + unit * 0.45) return LIME.base;
      return foldTone(VIOLET, fold, u);
    });
  },

  // Veludo vinho com gola e barra de pelo branco pintado
  cape_gladiador_bronze: (s) => {
    const { p, cx, topY, topHalf, unit } = s;
    drape(s, unit * 0.6, ({ u, t, x, y, fold }) => {
      if (t > 0.86 || Math.abs(u) > 0.93) {
        const spot = mod(x + mod(Math.floor(y / 6), 2) * 5, 10) < 2 && mod(y, 6) < 3;
        return spot ? PIXEL_INK : foldTone(WHITE, fold, u);
      }
      return foldTone(WINE, fold, u);
    });
    strokeRelief(p, WHITE, [[cx - topHalf - unit * 0.3, topY + unit * 0.4], [cx + topHalf + unit * 0.3, topY + unit * 0.4]], unit * 0.55);
    for (const side of [-1, 1]) {
      discRelief(p, BRONZE, cx + side * (topHalf + unit * 0.2), topY + unit * 0.4, unit * 0.55, unit * 0.55, { depth: 1, gloss: true });
    }
  },
};

/** Máscaras maiores que a grade do ícone encolhem antes do contorno. */
const MASK_ICON_SCALE: Readonly<Record<string, number>> = {
  head_capuz_justiceiro: 0.8,
  head_capacete_astronauta: 0.82,
  head_bandana_vigilante: 0.84,
  head_capuz_luta_livre: 0.94,
};

/** Ícone de máscara: o mesmo desenho do corpo, com o interior escuro no lugar do rosto. */
export function heroKitMaskIcon(key: string): (p: PixelPainter) => void {
  return (p) => {
    const big = new PixelPainter(120, 120);
    const [cx, cy] = [60, 60];
    const hollow = '#1d1630';
    if (key === 'head_capuz_justiceiro') big.ellipse(cx, cy + 7, 19, 22, hollow);
    if (key === 'head_capuz_luta_livre') big.rect(cx - 20, cy - 9, 41, 32, hollow);
    HERO_KIT_HEADS[key]!(big, cx, cy);
    const scale = MASK_ICON_SCALE[key] ?? 1;
    // Centraliza pelo que foi pintado
    let [x0, y0, x1, y1] = [120, 120, 0, 0];
    big.buffer.forEach((row, y) =>
      row.forEach((c, x) => {
        if (!c) return;
        [x0, x1] = [Math.min(x0, x), Math.max(x1, x)];
        [y0, y1] = [Math.min(y0, y), Math.max(y1, y)];
      }),
    );
    const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
    for (let y = 2; y < p.height - 2; y += 1) {
      for (let x = 2; x < p.width - 2; x += 1) {
        const color = big.get(Math.round(mx + (x - 31.5) / scale), Math.round(my + (y - 31.5) / scale));
        if (color) p.px(x, y, color);
      }
    }
    p.outline(PIXEL_INK, 2);
  };
}
