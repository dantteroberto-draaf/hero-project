import { FABRIC, PIXEL_INK, beltIcon, boxRelief, discRelief, gleam, polyRelief, relief, stitch, starPoints, strokeRelief, suitIcon, tint, toPoints, type Pt } from './iconKit';
import { COPPER, LED, NIGHT, OUTLET_HOLES, RUBBER } from './parodySuits';
import { FUR, IRON, OLIVE, TIN } from './parodyWorn';
import { buildColorRamp5, type PixelPainter } from './pixelPainter';
import { drawLock } from './spriteShapes';

/** Ícones 64×64 das paródias heroicas (migration 011). */

const STEEL = FABRIC.steel;
const GOLD = FABRIC.yellow;
const RED = FABRIC.red;
const WHITE = FABRIC.white;
const ORANGE = FABRIC.orange;
const WOOD = buildColorRamp5('#b8702c');

function lock(p: PixelPainter, a: Pt, b: Pt, c: Pt, w: number, r = ORANGE, belly = 0.9) {
  drawLock(p, { x: a[0], y: a[1] }, { x: b[0], y: b[1] }, { x: c[0], y: c[1] }, w, r, { belly, tip: 1 });
}

function plunger(p: PixelPainter, [x, y]: Pt, [dx, dy]: Pt, size = 1) {
  const at = (a: number, s: number): Pt => [x + dx * a * size - dy * s * size, y + dy * a * size + dx * s * size];
  polyRelief(p, RED, [at(-9, -3), at(-9, 3), at(-3, 6), at(0, 9), at(0, -9), at(-3, -6)], { depth: 2, gloss: true });
}

export const PARODY_ICONS: Readonly<Record<string, (p: PixelPainter) => void>> = {
  head_capacete_lata_repulsora: (p) => {
    boxRelief(p, RED, 41, 4, 10, 10, { depth: 2, gloss: true });
    p.shadedCylinder25D(31.5, 15, 23, 6, 37, TIN, STEEL.base);
    p.ellipse(31, 15, 19, 4, STEEL.hi);
    p.ellipse(31.5, 15.6, 16, 3, STEEL.sh);
    boxRelief(p, RED, 42, 7, 8, 9, { depth: 2, gloss: true });
    tint(p, 8, 20, 48, 20, (x, y, c) => {
      const curve = Math.round(6 * Math.sqrt(Math.max(0, 1 - ((x - 31.5) / 23) ** 2)));
      if (y < 19 + curve || y > 29 + curve) return null;
      return c === TIN.dk || c === TIN.sh ? OLIVE.sh : c === TIN.hi || c === TIN.spec ? OLIVE.hi : OLIVE.base;
    });
    p.ellipse(23, 30, 4, 3, '#a3d977');
    p.px(24, 30, RED.base);
    p.hline(31, 43, 29, WHITE.spec);
    p.hline(31, 39, 32, WHITE.spec);
    boxRelief(p, IRON, 11, 39, 42, 13, { depth: 2, gloss: true });
    p.rect(14, 42, 36, 7, '#b45309');
    for (const x of [16, 34]) {
      p.rect(x, 43, 14, 5, '#fb923c');
      p.rect(x + 2, 44, 10, 3, '#fff7c2');
    }
    p.outline(PIXEL_INK, 2);
  },

  head_capuz_morcego_beco: (p) => {
    for (const s of [-1, 1]) {
      const at = (x: number, y: number): Pt => [31.5 + s * x, y];
      polyRelief(p, FUR, [at(5, 24), at(15, 6), at(24, 3), at(28, 14), at(25, 34)], { depth: 3 });
      polyRelief(p, FABRIC.pink, [at(12, 24), at(17, 11), at(22, 8), at(24, 16), at(21, 28)], { depth: 2 });
    }
    relief(p, FUR, (m) => {
      m.ellipse(31.5, 38, 25, 21, '#fff');
      m.rect(8, 40, 48, 18, '#fff');
      m.ellipse(31.5, 51, 16, 14, null);
    }, { depth: 4 });
    p.ellipse(31.5, 51, 14, 10, '#1d1420');
    p.rect(18, 51, 28, 8, '#1d1420');
    tint(p, 4, 16, 56, 46, (x, y, c) => (c === FUR.base && (x * 5 + y * 3) % 13 === 0 ? FUR.hi : c === FUR.base && (x * 3 + y * 7) % 17 === 0 ? FUR.sh : null));
    for (const s of [-1, 1]) {
      p.line(31.5 + s * 14, 27, 31.5 + s * 6, 29, PIXEL_INK, 1);
      p.px(31.5 + s * 14, 30, FUR.dk);
    }
    p.ellipse(31.5, 31.5, 4.4, 2.8, FABRIC.pink.sh);
    p.ellipse(31.5, 31, 3.4, 2, FABRIC.pink.hi);
    p.rect(28, 35, 2, 4, '#ffffff');
    p.rect(34, 35, 2, 4, '#ffffff');
    // Olhos no escuro
    p.rect(23, 48, 6, 3, '#fff7c2');
    p.rect(35, 48, 6, 3, '#fff7c2');
    p.outline(PIXEL_INK, 2);
  },

  head_capacete_alado_motoboy: (p) => {
    for (const s of [-1, 1]) {
      const at = (x: number, y: number): Pt => [31.5 + s * x, y];
      lock(p, at(17, 30), at(26, 18), at(27, 5), 9, WHITE);
      lock(p, at(17, 34), at(28, 26), at(28.6, 15), 9, WHITE);
      lock(p, at(17, 38), at(27, 34), at(28.4, 25), 8, WHITE);
    }
    relief(p, FABRIC.teal, (m) => {
      m.ellipse(31.5, 34, 21, 21, '#fff');
      m.rect(11, 34, 42, 14, '#fff');
      m.ellipse(31.5, 46, 14, 13, null);
      m.rect(18, 46, 28, 14, null);
    }, { depth: 4, gloss: true });
    p.ellipse(31.5, 45, 13, 10, '#0f1f2c');
    boxRelief(p, WHITE, 28, 13, 8, 12, { depth: 1 });
    p.poly(toPoints([[33, 13], [28, 19], [31, 19], [30, 24], [35, 17], [32, 17]]), RED.base);
    polyRelief(p, FABRIC.blue, [[13, 29], [31.5, 24], [50, 29], [49, 37], [31.5, 32], [14, 37]], { depth: 2, gloss: true });
    p.line(18, 29, 23, 34, '#ffffff', 0);
    for (const x of [12, 51]) discRelief(p, GOLD, x, 39, 4, 4, { depth: 1, gloss: true });
    strokeRelief(p, IRON, [[15, 48], [31.5, 58], [48, 48]], 1.8);
    boxRelief(p, GOLD, 27, 54, 9, 7, { depth: 1, gloss: true });
    p.outline(PIXEL_INK, 2);
  },

  cape_guarda_chuva_recortado: (p) => {
    const top = [19, 24, 29, 34, 39, 44];
    const hem = [4, 13, 25, 38, 50, 59];
    for (let i = 0; i < 5; i += 1) {
      const r = i % 2 ? FABRIC.purple : NIGHT;
      const [a, b] = [hem[i]!, hem[i + 1]!];
      const arc: Pt[] = Array.from({ length: 7 }, (_, k) => {
        const t = 1 - k / 6;
        return [a + (b - a) * t, 55 - Math.sin(t * Math.PI) * 8];
      });
      p.poly(toPoints([[top[i]!, 12], [top[i + 1]!, 12], ...arc]), [r.hi, r.base, r.base, r.sh, r.dk][i]!);
      p.line((top[i]! + top[i + 1]!) / 2, 20, (a + b) / 2, 42, i > 2 ? r.base : r.spec, 0);
    }
    top.forEach((x, i) => {
      p.line(x, 12, hem[i]!, 55, STEEL.base, 0);
      p.ellipse(hem[i]!, 55, 1.8, 1.8, STEEL.spec);
    });
    strokeRelief(p, NIGHT, [[18, 12], [45, 12]], 3);
    // Cabo de guarda-chuva como fecho
    strokeRelief(p, WOOD, [[31.5, 5], [31.5, 20], [34, 24], [38, 23], [39, 19]], 2, { gloss: true });
    p.outline(PIXEL_INK, 2);
  },

  cape_cortina_sala: (p) => {
    for (let y = 12; y <= 50; y += 1) {
      const t = (y - 12) / 38;
      const half = 17 + 9 * t;
      for (let x = -Math.round(half); x <= half; x += 1) {
        const fold = Math.sin((x / half) * 13 + 0.6);
        p.px(31.5 + x, y, fold > 0.66 ? RED.hi : fold > -0.1 ? RED.base : fold > -0.7 ? RED.sh : RED.dk);
      }
    }
    // Laço que prende a cortina
    strokeRelief(p, GOLD, [[13, 30], [24, 35], [38, 35], [51, 30]], 2, { gloss: true });
    discRelief(p, GOLD, 31.5, 36, 4, 4, { depth: 1, gloss: true });
    for (const x of [28, 31, 34]) p.vline(x, 40, 46, x === 31 ? GOLD.hi : GOLD.sh);
    for (let x = 4; x <= 59; x += 1) {
      if (!p.get(x, 50)) continue;
      p.vline(x, 47, 51, x % 5 === 0 ? GOLD.sh : GOLD.base);
      p.px(x, 47, GOLD.spec);
      if (x % 3) p.vline(x, 52, 57 + (x % 2), x % 2 ? GOLD.hi : GOLD.sh);
    }
    boxRelief(p, WOOD, 6, 8, 52, 5, { depth: 1, gloss: true });
    for (const x of [5, 58]) discRelief(p, GOLD, x, 10, 3.4, 3.8, { depth: 1, gloss: true });
    for (let x = 16; x <= 48; x += 8) {
      discRelief(p, GOLD, x, 11, 2.6, 4, { depth: 1 });
      p.px(x, 11, WOOD.dk);
    }
    p.outline(PIXEL_INK, 2);
  },

  suit_reator_220v: suitIcon('suit_reator_220v', ({ p, leg }) => {
    p.ellipse(31.5, 20, 9.4, 9.4, '#0e7490');
    discRelief(p, STEEL, 31.5, 20, 8.4, 8.4, { depth: 2, gloss: true });
    p.ellipse(31.5, 20, 5.6, 4.2, '#67e8f9');
    p.ellipse(31, 19.4, 3.6, 2.4, '#cffafe');
    for (const [dx, dy] of OUTLET_HOLES) p.rect(31 + dx * 0.8, 19 + dy, 2, 2, PIXEL_INK);
    for (const s of [-1, 1] as const) {
      const [x, y] = leg(s, 0.54);
      for (const dx of [-3, 3]) p.px(x + dx, y, STEEL.spec);
    }
  }),

  suit_noturno_borracha: suitIcon('suit_noturno_borracha', ({ p, leg }) => {
    discRelief(p, RUBBER, 31.5, 19, 8.6, 8.6, { depth: 2, gloss: true });
    p.ellipse(31.5, 19, 5.6, 5.6, WHITE.base);
    p.ellipse(31.5, 19, 4.6, 4.6, RUBBER.dk);
    discRelief(p, STEEL, 31.5, 19, 3.4, 3.4, { depth: 1, gloss: true });
    const [x, y] = leg(1, 0.24);
    boxRelief(p, RED, x - 3, y - 2, 7, 6, { depth: 1 });
  }),

  suit_estrelado_bairro: suitIcon('suit_estrelado_bairro', ({ p }) => {
    polyRelief(p, GOLD, starPoints(31.5, 19.5, 9, 0.5), { depth: 2, gloss: true });
    p.rect(30, 18, 4, 4, RED.base);
    gleam(p, 21, 15);
    gleam(p, 42, 22);
  }),

  suit_solar_sunga: suitIcon('suit_solar_sunga', ({ p }) => {
    for (let i = 0; i < 10; i += 1) {
      const a = (i * Math.PI) / 5;
      p.capsule(31.5 + Math.cos(a) * 7, 21 + Math.sin(a) * 7, 31.5 + Math.cos(a) * 10, 21 + Math.sin(a) * 10, 1.2, 0.8, RED.base);
    }
    discRelief(p, GOLD, 31.5, 21, 6.6, 6.6, { depth: 2, gloss: true });
    p.rect(27, 19, 4, 3, PIXEL_INK);
    p.rect(33, 19, 4, 3, PIXEL_INK);
    p.hline(27, 36, 19, PIXEL_INK);
    p.hline(30, 33, 24, PIXEL_INK);
    // Sunga florida por cima
    polyRelief(p, FABRIC.green, [[18, 34], [45, 34], [45, 41], [36, 44], [31.5, 47], [27, 44], [18, 41]], { depth: 2 });
    for (const [x, y] of [[22, 38], [29, 41], [36, 38], [41, 39]] as const) {
      p.px(x, y, GOLD.hi);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.px(x + dx, y + dy, FABRIC.pink.hi);
    }
  }),

  suit_teia_barbante: suitIcon('suit_teia_barbante', ({ p }) => {
    p.line(20, 11, 32, 21, STEEL.spec, 1);
    p.line(43, 11, 31, 21, STEEL.base, 1);
    p.ellipse(20, 11, 2, 2, GOLD.hi);
    p.ellipse(43, 11, 2, 2, GOLD.hi);
    discRelief(p, FABRIC.pink, 31.5, 22, 7.4, 7.4, { depth: 2 });
    for (const d of [-4, 0, 4]) {
      p.line(27, 22 + d, 36, 19 + d, FABRIC.pink.spec, 0);
      p.line(31 + d, 17, 33 + d, 27, FABRIC.pink.sh, 0);
    }
    p.line(37, 27, 42, 31, FABRIC.pink.hi, 0);
  }),

  suit_esmeralda_led: suitIcon('suit_esmeralda_led', ({ p }) => {
    p.ellipse(31.5, 20, 9, 9, LED.sh);
    discRelief(p, LED, 31.5, 19, 6.4, 6.4, { depth: 2, gloss: true });
    p.line(29, 20, 31, 17, '#ffffff', 0);
    p.line(31, 17, 33, 20, '#ffffff', 0);
    p.line(33, 20, 35, 17, '#ffffff', 0);
    boxRelief(p, STEEL, 29, 25, 6, 5, { depth: 1, gloss: true });
  }),

  belt_utilidades_gambiarreiro: beltIcon(10, IRON, ({ p, frontY }) => {
    for (const x of [9, 20, 43, 54]) {
      const y = frontY(x) - 1;
      boxRelief(p, GOLD, x - 5, y, 11, 17, { depth: 2, gloss: true });
      p.hline(x - 5, x + 5, y + 6, GOLD.dk);
      p.rect(x - 1, y + 5, 3, 4, IRON.sh);
    }
    p.line(5, 47, 13, 41, PIXEL_INK, 1);
    boxRelief(p, WHITE, 23, 31, 18, 17, { depth: 2, gloss: true });
    for (const [x, y] of [[26, 35], [31, 37], [36, 35], [26, 42], [31, 44], [36, 42]] as const) p.rect(x, y, 2, 2, IRON.dk);
    // Lâmpada pendurada pelo fio
    p.line(38, 47, 43, 52, IRON.dk, 1);
    boxRelief(p, STEEL, 41, 50, 6, 4, { depth: 1, gloss: true });
    discRelief(p, GOLD, 44, 57, 4.4, 4, { depth: 1, gloss: true });
  }),

  belt_aljava_pvc: beltIcon(9, FABRIC.leather, ({ p }) => {
    for (const [x, y] of [[38, 14], [47, 9], [56, 15]] as const) {
      strokeRelief(p, WOOD, [[x - 4, y + 22], [x, y]], 1.6);
      plunger(p, [x + 1, y - 5], [0.18, -0.98], 0.62);
    }
    relief(p, COPPER, (m) => m.capsule(47, 31, 38, 54, 10, 8, '#fff'), { depth: 3, gloss: true });
    p.line(38, 33, 56, 38, COPPER.dk, 1);
    p.line(32, 49, 47, 54, COPPER.dk, 1);
    boxRelief(p, WHITE, 40, 39, 7, 8, { depth: 1 });
    p.hline(42, 44, 42, IRON.base);
    discRelief(p, RED, 20, 37, 10, 10, { depth: 2, gloss: true });
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3;
      p.ellipse(20 + Math.cos(a) * 6.4, 37 + Math.sin(a) * 6.4, 1.8, 1.8, RED.dk);
    }
    p.ellipse(20, 37, 2.6, 2.6, STEEL.spec);
  }),

  weapon_calota_caminhao: (p) => {
    discRelief(p, IRON, 31.5, 31.5, 28, 28, { depth: 3 });
    discRelief(p, STEEL, 31.5, 31.5, 25.6, 25.6, { depth: 4, gloss: true });
    p.ellipse(31.5, 31.5, 19, 19, IRON.sh);
    for (let i = 0; i < 10; i += 1) {
      const a = (i * Math.PI) / 5;
      const r = Math.cos(a + 2.4) > 0 ? STEEL.spec : STEEL.base;
      p.capsule(31.5 + Math.cos(a) * 9, 31.5 + Math.sin(a) * 9, 31.5 + Math.cos(a) * 18, 31.5 + Math.sin(a) * 18, 2, 3.4, r);
    }
    discRelief(p, STEEL, 31.5, 31.5, 11.4, 11.4, { depth: 2, gloss: true });
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      discRelief(p, IRON, 31.5 + Math.cos(a) * 7.6, 31.5 + Math.sin(a) * 7.6, 2, 2, { depth: 1, gloss: true });
    }
    discRelief(p, TIN, 31.5, 31.5, 4, 4, { depth: 1, gloss: true });
    p.line(47, 13, 52, 21, STEEL.dk, 1);
    p.line(12, 20, 20, 12, '#ffffff', 1);
    p.outline(PIXEL_INK, 2);
  },

  weapon_arco_desentupidor: (p) => {
    p.line(17, 6, 57, 46, '#f8fafc', 0);
    p.line(18, 6, 58, 46, '#cbd5e1', 0);
    // Arco vergado em volta do canto de baixo
    const limb: Pt[] = Array.from({ length: 11 }, (_, i) => {
      const t = i / 5 - 1;
      const bend = 21 * (1 - t * t);
      return [37 + t * 20 - bend * 0.71, 26 + t * 20 + bend * 0.71];
    });
    strokeRelief(p, WOOD, limb, 2.8);
    for (const i of [2, 8]) p.ellipse(limb[i]![0], limb[i]![1], 3.6, 3.6, FABRIC.teal.base);
    p.ellipse(limb[5]![0], limb[5]![1], 4, 4, IRON.base);
    // Flecha
    strokeRelief(p, FABRIC.leather, [[48, 15], [16, 47]], 1.8);
    for (const d of [0, 4]) {
      p.line(50 - d, 13 + d, 55 - d, 13 + d, FABRIC.green.hi, 1);
      p.line(50 - d, 13 + d, 50 - d, 8 + d, FABRIC.green.base, 1);
    }
    plunger(p, [10, 53], [-0.71, 0.71], 0.9);
    p.outline(PIXEL_INK, 2);
  },

  weapon_marreta_trovejante: (p) => {
    strokeRelief(p, WOOD, [[9, 56], [40, 25]], 3.2);
    for (let i = 0; i < 4; i += 1) p.line(13 + i * 4, 47 - i * 4, 18 + i * 4, 52 - i * 4, i % 2 ? PIXEL_INK : GOLD.base, 1);
    const at = (a: number, s: number): Pt => [39 + a * 0.66 + s * 0.66, 24 - a * 0.66 + s * 0.66];
    polyRelief(p, IRON, [at(-10, -17), at(10, -17), at(10, 17), at(-10, 17)], { depth: 4, gloss: true });
    for (const s of [-1, 1]) {
      polyRelief(p, STEEL, [at(-12, s * 15), at(12, s * 15), at(10, s * 21), at(-10, s * 21)], { depth: 2, gloss: true });
    }
    polyRelief(p, GOLD, [at(-8, -5), at(8, -5), at(8, 5), at(-8, 5)], { depth: 1 });
    p.poly(toPoints([[42, 18], [34, 24], [39, 24], [35, 30], [44, 23], [39, 23]]), RED.base);
    p.outline(PIXEL_INK, 2);
    const bolt = (pts: readonly Pt[]) => {
      for (let i = 1; i < pts.length; i += 1) p.line(...pts[i - 1]!, ...pts[i]!, '#67e8f9', 1);
      for (let i = 1; i < pts.length; i += 1) p.line(...pts[i - 1]!, ...pts[i]!, '#f0fdff', 0);
    };
    bolt([[13, 6], [10, 13], [15, 13], [11, 21]]);
    bolt([[58, 42], [52, 47], [57, 49], [51, 57]]);
  },

  boots_propulsoras_churrasqueira: (p) => {
    lock(p, [15, 20], [11, 12], [15, 3], 11);
    lock(p, [23, 20], [27, 10], [23, 1.6], 12);
    lock(p, [31, 20], [35, 13], [32, 5], 10);
    lock(p, [18, 20], [16, 14], [19, 9], 7, GOLD);
    lock(p, [28, 20], [30, 14], [27, 9], 7, GOLD);
    relief(p, IRON, (m) => {
      m.rect(11, 18, 25, 32, '#fff');
      m.capsule(26, 43, 48, 46, 10, 7.4, '#fff');
    }, { depth: 4, gloss: true });
    for (const y of [25, 31, 37]) {
      p.rect(15, y, 16, 4, '#7c1d12');
      p.rect(16, y + 1, 14, 2, '#ff8a1f');
      p.rect(18, y + 1, 8, 1, '#ffe45c');
    }
    boxRelief(p, STEEL, 8, 17, 31, 6, { depth: 2, gloss: true });
    for (const x of [38, 43, 48]) {
      p.vline(x, 39, 48, '#ff8a1f');
      p.vline(x + 1, 39, 48, IRON.dk);
    }
    polyRelief(p, STEEL, [[8, 50], [54, 50], [58, 54], [56, 60], [8, 60]], { depth: 2, gloss: true });
    for (const x of [14, 26, 38, 50]) p.ellipse(x, 55, 1.6, 1.6, IRON.sh);
    p.outline(PIXEL_INK, 2);
  },

  boots_supersonicas_vermelhas: (p) => {
    strokeRelief(p, STEEL, [[9, 20], [9, 44]], 3.6, { gloss: true });
    p.ellipse(9, 17, 3.4, 2, PIXEL_INK);
    relief(p, RED, (m) => {
      m.rect(14, 8, 24, 42, '#fff');
      m.capsule(28, 43, 48, 45, 11, 9, '#fff');
    }, { depth: 5, gloss: true });
    boxRelief(p, WHITE, 11, 5, 30, 7, { depth: 2 });
    tint(p, 14, 18, 24, 18, (x, y, c) => {
      const d = y + x * 0.35;
      const dark = c === RED.sh || c === RED.dk;
      if (d > 31 && d < 36) return dark ? WHITE.sh : WHITE.base;
      if (d > 38 && d < 41) return dark ? GOLD.sh : GOLD.base;
      return null;
    });
    p.line(18, 15, 18, 22, RED.spec, 1);
    p.ellipse(45, 41, 4, 1.8, RED.spec);
    polyRelief(p, GOLD, [[12, 51], [56, 51], [59, 55], [57, 60], [12, 60]], { depth: 2, gloss: true });
    for (let x = 16; x < 56; x += 6) p.vline(x, 57, 59, GOLD.dk);
    stitch(p, [15, 53], [54, 53], GOLD.spec);
    p.outline(PIXEL_INK, 2);
    // Riscos de velocidade
    for (const [x0, x1, y] of [[1, 4, 33], [1, 3, 39], [1, 6, 52]] as const) p.hline(x0, x1, y, '#ffffff');
  },
};
