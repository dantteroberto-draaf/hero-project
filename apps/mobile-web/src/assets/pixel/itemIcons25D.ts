import {
  FABRIC,
  ICON_SIZE,
  PIXEL_INK,
  beltIcon,
  boxRelief,
  discRelief,
  gleam,
  polyRelief,
  relief,
  stamp,
  starPoints,
  stitch,
  strokeRelief,
  suitIcon,
  tint,
  toPoints,
  type Pt,
} from './iconKit';
import { HERO_KIT_ICONS } from './heroKitIcons';
import { PARODY_ICONS } from './parodyIcons';
import { PixelPainter, buildColorRamp5, type PixelRun } from './pixelPainter';

const STEEL = FABRIC.steel;
const RED = FABRIC.red;
const GOLD = FABRIC.yellow;
const CREAM = FABRIC.cream;
const WHITE = FABRIC.white;
const LEATHER = FABRIC.leather;
const ORANGE = FABRIC.orange;
const BLUE = FABRIC.blue;
const NAVY = FABRIC.navy;
const PURPLE = FABRIC.purple;
const GREEN = FABRIC.green;
const PINK = FABRIC.pink;
const DARK = buildColorRamp5('#39435c');
const SKY = buildColorRamp5('#1f9be0');
const WOOD = buildColorRamp5('#b8702c');
const CYAN = buildColorRamp5('#12b5cf');

type Drawer = (p: PixelPainter) => void;

const mod = (n: number, m: number) => ((Math.round(n) % m) + m) % m;

const DIGIT_10 = ['.##..####.', '###.##..##', '.##.##..##', '.##.##..##', '.##.##..##', '.##.##..##', '####.####.'];

/** Capa solta ao vento: silhueta ondulada com pregas que nascem no colarinho. */
function drapedCape(p: PixelPainter, ramp: typeof RED) {
  const hem: Pt[] = [[59, 48], [52, 55], [45, 50], [37, 57], [29, 51], [20, 57], [13, 51], [5, 54]];
  polyRelief(p, ramp, [[19, 9], [44, 9], [50, 24], ...hem, [13, 26]], { depth: 4 });
  const pleat = (top: Pt, left: Pt, right: Pt, color: string) =>
    p.poly(toPoints([top, right, left]), color);
  pleat([23, 14], [8, 52], [15, 50], ramp.sh);
  pleat([29, 14], [24, 53], [30, 50], ramp.sh);
  pleat([36, 14], [40, 53], [46, 49], ramp.sh);
  pleat([41, 14], [53, 53], [58, 47], ramp.dk);
  pleat([26, 14], [17, 54], [21, 55], ramp.hi);
  pleat([33, 14], [33, 53], [37, 55], ramp.hi);
}

const BASE_DRAWERS: Readonly<Record<string, Drawer>> = {
  // ===================== CABEÇA =====================
  head_mascara_panela: (p) => {
    // Cabo lateral
    boxRelief(p, DARK, 47, 33, 14, 7, { gloss: true });
    p.rect(56, 35, 3, 2, DARK.dk);
    // Corpo da tampa em aço escovado
    relief(p, STEEL, (m) => {
      m.ellipse(29, 36, 24, 18, '#fff');
      m.rect(0, 40, 64, 24, null);
    }, { depth: 5, gloss: true });
    for (let i = 0; i < 4; i += 1) {
      tint(p, 6, 22 + i * 4, 46, 1, (x, _y, c) => (c === STEEL.base && x % 3 ? STEEL.hi : null));
    }
    p.line(15, 27, 24, 21, '#ffffff', 1);
    // Aro de borracha
    boxRelief(p, DARK, 3, 39, 53, 8, { depth: 2 });
    p.hline(6, 40, 41, DARK.spec);
    boxRelief(p, STEEL, 6, 46, 47, 5, { depth: 1 });
    // Válvula vermelha com pino
    boxRelief(p, STEEL, 24, 14, 10, 6, { depth: 2 });
    boxRelief(p, RED, 21, 7, 16, 8, { depth: 2, gloss: true });
    p.hline(24, 33, 11, RED.dk);
    // Trava lateral
    boxRelief(p, RED, 9, 37, 7, 11, { depth: 2, gloss: true });
    p.outline(PIXEL_INK, 2);
    for (const [x, y, r] of [[42, 12, 2.4], [46, 7, 3], [51, 4, 2]] as const) {
      p.ellipse(x, y, r, r, '#dbe7f5');
      p.px(x - 1, y - 1, '#ffffff');
    }
  },

  head_oculos_juliet_papelao: (p) => {
    // Hastes recuando em perspectiva
    strokeRelief(p, LEATHER, [[10, 27], [18, 14]], 2.2);
    strokeRelief(p, LEATHER, [[56, 25], [60, 14]], 2);
    const lens = (pts: readonly Pt[], inner: readonly Pt[], shine: readonly Pt[]) => {
      polyRelief(p, CREAM, pts, { depth: 2 });
      polyRelief(p, CYAN, inner, { depth: 3 });
      p.poly(toPoints(shine), CYAN.spec);
    };
    lens(
      [[4, 26], [29, 23], [32, 30], [27, 44], [13, 47], [6, 41]],
      [[8, 29], [27, 26], [28, 31], [24, 41], [14, 43], [10, 38]],
      [[14, 28], [19, 27], [14, 41], [11, 38]],
    );
    lens(
      [[36, 22], [57, 21], [60, 26], [57, 38], [44, 41], [37, 33]],
      [[40, 25], [55, 24], [56, 28], [53, 35], [45, 37], [41, 32]],
      [[44, 25], [49, 25], [45, 36], [42, 33]],
    );
    p.line(22, 27, 17, 41, '#ffffff', 0);
    p.line(52, 25, 48, 35, '#ffffff', 0);
    // Papelão: ondulação aparecendo no corte
    tint(p, 4, 22, 58, 28, (x, y, c) => (c === CREAM.sh && (x + y) % 3 === 0 ? CREAM.dk : null));
    // Fita crepe segurando a ponte
    polyRelief(p, WHITE, [[27, 24], [40, 21], [41, 29], [28, 32]], { depth: 1 });
    p.line(30, 27, 38, 25, WHITE.sh, 0);
    p.outline(PIXEL_INK, 2);
  },

  head_capacete_moto_heroi: (p) => {
    // Casco
    relief(p, RED, (m) => {
      m.ellipse(31, 29, 25, 23, '#fff');
      m.rect(6, 29, 50, 16, '#fff');
      m.ellipse(31, 45, 25, 9, '#fff');
    }, { depth: 5, gloss: true });
    // Abertura do rosto com forro
    relief(p, DARK, (m) => {
      m.ellipse(38, 38, 17, 13, '#fff');
      m.rect(38, 30, 19, 20, '#fff');
    }, { depth: 3 });
    p.ellipse(41, 40, 12, 8.6, '#141a2c');
    tint(p, 26, 28, 32, 4, (x, _y, c) => (c === DARK.hi && x % 4 === 0 ? DARK.base : null));
    // Chamas pintadas à mão
    polyRelief(p, ORANGE, [[7, 44], [9, 27], [14, 33], [17, 17], [22, 29], [27, 21], [25, 37], [20, 46]], { depth: 2 });
    p.poly(toPoints([[11, 43], [13, 35], [16, 38], [18, 27], [21, 36], [20, 43]]), GOLD.hi);
    p.poly(toPoints([[14, 43], [16, 40], [18, 35], [18, 43]]), GOLD.spec);
    // Pala
    polyRelief(p, DARK, [[23, 24], [50, 20], [61, 27], [59, 31], [27, 30]], { depth: 2, gloss: true });
    for (const x of [30, 39, 48]) p.ellipse(x, 26, 1.6, 1.6, STEEL.spec);
    p.line(19, 12, 28, 8, '#ffffff', 1);
    // Tira do queixo
    strokeRelief(p, DARK, [[22, 51], [33, 57], [48, 55]], 2);
    boxRelief(p, GOLD, 34, 53, 8, 6, { depth: 1, gloss: true });
    p.outline(PIXEL_INK, 2);
  },

  // ===================== CAPAS =====================
  cape_toalha_mesa_xadrez: (p) => {
    drapedCape(p, RED);
    tint(p, 0, 12, 64, 50, (x, y, c) => {
      const col = Math.floor((x - (32 - x) * -0.12 + 60) / 6);
      const row = Math.floor((y + Math.sin(x / 7) * 1.6) / 6);
      const both = col % 2 === 0 && row % 2 === 0;
      const none = col % 2 !== 0 && row % 2 !== 0;
      const shade = c === RED.dk || c === RED.sh;
      if (none) return shade ? CREAM.sh : c === RED.hi ? '#ffffff' : CREAM.spec;
      if (both) return null;
      return shade ? '#c26a68' : '#f39a8c';
    });
    // Mancha de molho
    p.ellipse(41, 40, 5.6, 4.2, '#8c1420');
    p.ellipse(46, 45, 2.4, 2, '#8c1420');
    p.ellipse(40, 39, 2.4, 1.4, '#d23a34');
    // Nó
    polyRelief(p, RED, [[31, 9], [23, 20], [28, 21], [33, 12]], { depth: 1 });
    polyRelief(p, RED, [[31, 9], [38, 21], [42, 18], [35, 10]], { depth: 1 });
    discRelief(p, RED, 31.5, 9, 6, 4.4, { depth: 2, gloss: true });
    p.outline(PIXEL_INK, 2);
  },

  cape_lona_circo_azul: (p) => {
    drapedCape(p, BLUE);
    // Estrelinhas de picadeiro
    for (const [x, y] of [[19, 30], [33, 24], [44, 34], [30, 40], [13, 43]] as const) {
      p.poly(toPoints(starPoints(x, y, 3.6)), GOLD.hi);
    }
    // Barra dourada acompanhando a ondulação, com ilhoses
    const hem: Pt[] = [[59, 48], [52, 55], [45, 50], [37, 57], [29, 51], [20, 57], [13, 51], [5, 54]];
    strokeRelief(p, GOLD, hem, 2.4, { gloss: true });
    for (const [x, y] of [[52, 54], [37, 56], [20, 56], [6, 53]] as const) {
      p.ellipse(x, y, 1.8, 1.8, STEEL.spec);
      p.px(x, y, PIXEL_INK);
    }
    // Colarinho com corda
    strokeRelief(p, GOLD, [[19, 9], [31, 13], [44, 9]], 2.6, { gloss: true });
    for (let x = 20; x < 44; x += 3) p.line(x, 9 + Math.sin((x - 19) / 8) * 3, x + 1, 13, GOLD.dk, 0);
    discRelief(p, RED, 31.5, 12, 3.6, 3.6, { depth: 1, gloss: true });
    p.outline(PIXEL_INK, 2);
  },

  // ===================== TRAJES =====================
  suit_uniforme_pelada: suitIcon('suit_uniforme_pelada', ({ p, chest }) => {
    const [x, y] = chest(0, 0.56);
    boxRelief(p, WHITE, x - 7, y - 6, 15, 12, { depth: 1 });
    stamp(p, DIGIT_10, Math.round(x - 4.5), Math.round(y - 3), { '#': NAVY.sh });
    const [ex, ey] = chest(0.58, 0.2);
    p.poly(toPoints([[ex - 2, ey - 2], [ex + 3, ey - 2], [ex + 3, ey + 1], [ex, ey + 4], [ex - 2, ey + 1]]), GOLD.base);
  }),

  suit_junino_remendado: suitIcon('suit_junino_remendado', ({ p, chest, leg }) => {
    polyRelief(p, GOLD, [chest(-0.5, 0.02), chest(0.5, 0.02), chest(0, 0.42)], { depth: 2 });
    discRelief(p, GOLD, 31.5, 15, 2.4, 2.2, { depth: 1, gloss: true });
    for (const [side, v, r] of [[-1, 0.4, PINK], [1, 0.28, GREEN], [1, 0.74, ORANGE], [-1, 0.82, GOLD]] as const) {
      const [x, y] = leg(side, v);
      boxRelief(p, r, x - 4, y - 3, 8, 7, { depth: 1 });
      for (const dx of [-3, 0, 3]) {
        p.px(x + dx, y - 4, WHITE.spec);
        p.px(x + dx, y + 4, WHITE.spec);
      }
    }
  }),

  suit_sindico_plantao: suitIcon('suit_sindico_plantao', ({ p, chest }) => {
    for (const s of [-1, 1] as const) {
      polyRelief(p, WHITE, [chest(s * 0.46, 0), chest(s * 0.06, 0.2), chest(s * 0.4, 0.3)], { depth: 1 });
    }
    polyRelief(p, RED, [[29, 13], [34, 13], [36, 30], [31.5, 35], [27, 30]], { depth: 2 });
    tint(p, 27, 17, 10, 18, (x, y, c) => (Object.values(RED).includes(c) && mod(y + x * 0.5, 5) < 2 ? GOLD.base : null));
    polyRelief(p, RED, [[28, 11], [35, 11], [33, 16], [30, 16]], { depth: 1, gloss: true });
    const [bx, by] = chest(-0.58, 0.52);
    boxRelief(p, WHITE, bx - 3, by - 4, 8, 10, { depth: 1 });
    p.rect(bx - 2, by - 3, 6, 2, GREEN.base);
    p.rect(bx, by, 2, 3, LEATHER.hi);
    const [cx, cy] = chest(0.6, 0.36);
    p.vline(cx - 2, cy - 4, cy, BLUE.base);
    p.vline(cx + 1, cy - 3, cy, PIXEL_INK);
    boxRelief(p, WHITE, cx - 4, cy, 8, 6, { depth: 1 });
  }),

  suit_gari_reluzente: suitIcon('suit_gari_reluzente', ({ p, chest, leg }) => {
    for (const s of [-1, 1] as const) {
      polyRelief(p, GREEN, [chest(s * 0.5, 0), chest(s * 0.06, 0.3), chest(s * 0.5, 0.36)], { depth: 1 });
      const [x, y] = leg(s, 0.46);
      discRelief(p, ORANGE, x, y, 4, 3.4, { depth: 1 });
    }
    p.vline(31, 17, 40, ORANGE.dk);
    p.vline(32, 17, 40, ORANGE.hi);
    boxRelief(p, GOLD, 30, 16, 4, 5, { depth: 1, gloss: true });
  }),

  suit_frevo_turbinado: suitIcon('suit_frevo_turbinado', ({ p }) => {
    discRelief(p, GOLD, 31.5, 20, 6, 6, { depth: 2, gloss: true });
    p.poly(toPoints(starPoints(31.5, 20.4, 4.6)), '#ffffff');
    for (const [x, y] of [[21, 14], [42, 14], [22, 30], [41, 30], [24, 44], [39, 44]] as const) gleam(p, x, y);
  }),

  suit_vaqueiro_cosmico: suitIcon('suit_vaqueiro_cosmico', ({ p, chest, leg }) => {
    for (const v of [0.36, 0.58, 0.8]) {
      const [ax, ay] = chest(-0.34, v);
      const [bx, by] = chest(0.34, v + 0.1);
      p.line(ax, ay, bx, by, CREAM.hi, 0);
      p.line(ax, by, bx, ay, CREAM.sh, 0);
    }
    for (const s of [-1, 1] as const) {
      const [x, y] = chest(s * 0.72, 0.42);
      p.poly(toPoints(starPoints(x, y, 4)), GOLD.hi);
      for (let v = 0.2; v < 0.96; v += 0.24) {
        const [lx, ly] = leg(s, v);
        p.line(lx + s * 5, ly, lx + s * 8, ly + 3, CREAM.base, 1);
      }
    }
  }),

  // ===================== ARMAS =====================
  weapon_chinelo_arremesso: (p) => {
    // Sola em perspectiva: borracha branca espessa e palmilha azul
    const sole = (dy: number, inset: number) => (m: PixelPainter) => {
      m.capsule(17, 42 + dy, 26, 35 + dy, 10.6 - inset, 10 - inset, '#fff');
      m.capsule(26, 35 + dy, 44, 23 + dy, 10 - inset, 14 - inset, '#fff');
    };
    relief(p, WHITE, sole(5, 0), { depth: 3 });
    tint(p, 0, 40, 64, 24, (x, y, c) => (c === WHITE.sh && (x + y) % 4 === 0 ? WHITE.dk : null));
    relief(p, WHITE, sole(0, 0), { depth: 1, edge: false });
    relief(p, SKY, sole(0, 2.4), { depth: 3 });
    tint(p, 4, 6, 56, 48, (x, y, c) => (c === SKY.base && mod(x + 2 * y, 5) === 0 ? SKY.hi : null));
    // Marca do calcanhar de tanto uso
    p.ellipse(17, 42, 5, 4.4, SKY.sh);
    // Tiras em Y
    strokeRelief(p, GOLD, [[46, 20], [36, 20], [25, 27]], 2.6, { gloss: true });
    strokeRelief(p, GOLD, [[46, 20], [43, 31], [33, 42]], 2.6, { gloss: true });
    discRelief(p, GOLD, 47, 19.5, 3.4, 3.2, { depth: 1, gloss: true });
    p.outline(PIXEL_INK, 2);
  },

  weapon_vassoura_piacava_turbo: (p) => {
    strokeRelief(p, WOOD, [[57, 6], [27, 36]], 2.8);
    for (const t of [0.2, 0.5, 0.8]) p.line(57 - 30 * t, 5 + 30 * t, 53 - 30 * t, 9 + 30 * t, WOOD.sh, 0);
    // Empunhadura de fita esportiva
    strokeRelief(p, DARK, [[47, 16], [38, 25]], 3.4);
    for (let i = 0; i < 4; i += 1) p.line(48 - i * 3, 15 + i * 3, 44 - i * 3, 13 + i * 3 + 4, RED.hi, 0);
    // Cerdas de piaçava
    polyRelief(p, GOLD, [[15, 32], [32, 49], [22, 61], [15, 59], [9, 55], [5, 48], [3, 41]], { depth: 4 });
    for (let i = 0; i <= 7; i += 1) {
      p.line(17 + i * 2, 34 + i * 2, 4 + i * 2.5, 43 + i * 2.4, i % 2 ? WOOD.sh : GOLD.dk, 0);
    }
    // Pontas em brasa
    for (const [x, y] of [[5, 45], [8, 52], [14, 58], [21, 59]] as const) {
      p.ellipse(x, y, 2.6, 2.2, ORANGE.base);
      p.px(x, y, GOLD.spec);
    }
    // Cabeçote
    polyRelief(p, RED, [[20, 26], [38, 44], [33, 50], [14, 31]], { depth: 2, gloss: true });
    p.ellipse(24, 34, 1.4, 1.4, STEEL.spec);
    p.ellipse(30, 40, 1.4, 1.4, STEEL.spec);
    p.outline(PIXEL_INK, 2);
  },

  weapon_rodo_justica_cosmica: (p) => {
    strokeRelief(p, STEEL, [[48, 14], [27, 41]], 2.8, { gloss: true });
    strokeRelief(p, PURPLE, [[42, 22], [36, 30]], 3.4);
    // Orbe cósmico
    discRelief(p, GOLD, 51, 11, 7.6, 7.6, { depth: 3, gloss: true });
    p.ellipse(51, 11, 4.4, 4.4, PURPLE.base);
    p.ellipse(50, 10, 2.6, 2.6, PINK.hi);
    p.px(49, 9, '#ffffff');
    // Cabeçote em perspectiva
    polyRelief(p, PURPLE, [[5, 36], [44, 50], [47, 45], [10, 31]], { depth: 1, edge: false });
    polyRelief(p, PURPLE, [[4, 36], [44, 50], [44, 57], [4, 43]], { depth: 2, gloss: true });
    for (const t of [0.2, 0.5, 0.8]) p.ellipse(4 + 40 * t, 39.5 + 14 * t, 1.5, 1.5, GOLD.hi);
    // Lâmina luminosa
    p.poly(toPoints([[4, 43], [44, 57], [44, 61], [4, 47]]), CYAN.hi);
    p.line(5, 44, 43, 57, '#ffffff', 0);
    p.outline(PIXEL_INK, 2);
    gleam(p, 16, 20, CYAN.spec);
    gleam(p, 57, 30, GOLD.spec);
    p.px(24, 12, PINK.hi);
    p.px(9, 25, '#ffffff');
  },

  // ===================== CINTOS =====================
  belt_pochete_feirante: beltIcon(7, NAVY, ({ p }) => {
    relief(p, PINK, (m) => {
      m.rect(13, 27, 38, 24, '#fff');
      m.rect(10, 31, 44, 16, '#fff');
      m.rect(15, 25, 34, 28, '#fff');
    }, { depth: 3, gloss: true });
    // Zíper
    for (let x = 14; x <= 48; x += 1) {
      p.px(x, 32, x % 2 ? STEEL.spec : STEEL.sh);
      p.px(x, 33, x % 2 ? STEEL.sh : STEEL.spec);
    }
    boxRelief(p, GOLD, 45, 31, 5, 9, { depth: 1, gloss: true });
    p.rect(47, 36, 1, 2, GOLD.dk);
    // Zigue-zague dos anos 90
    for (let x = 14; x <= 43; x += 1) {
      const z = Math.abs(mod(x, 10) - 5);
      p.vline(x, 38 + z, 39 + z, GOLD.hi);
      p.vline(x, 41 + z, 42 + z, FABRIC.teal.hi);
    }
    stitch(p, [16, 50], [48, 50], PINK.spec);
  }),

  belt_corda_varal: beltIcon(
    8,
    CREAM,
    ({ p, frontY }) => {
      strokeRelief(p, CREAM, [[29, 38], [23, 55]], 2.4);
      strokeRelief(p, CREAM, [[33, 38], [37, 53]], 2.4);
      p.line(22, 55, 20, 59, CREAM.sh, 0);
      p.line(24, 55, 24, 59, CREAM.hi, 0);
      p.line(37, 53, 39, 57, CREAM.sh, 0);
      discRelief(p, CREAM, 31.5, 37, 7, 6, { depth: 2 });
      for (const d of [-3, 0, 3]) p.line(27 + d, 41, 33 + d, 33, CREAM.dk, 0);
      const peg = (x: number, r: typeof GREEN) => {
        const y = frontY(x) - 4;
        boxRelief(p, r, x - 3, y, 7, 19, { depth: 1, gloss: true });
        p.vline(x, y + 9, y + 18, r.dk);
        p.hline(x - 3, x + 3, y + 7, STEEL.spec);
      };
      // Meia esquecida
      polyRelief(p, WHITE, [[44, 38], [53, 36], [53, 50], [58, 54], [55, 59], [45, 55]], { depth: 2 });
      p.line(44, 42, 52, 40, RED.base, 1);
      p.line(44, 46, 52, 44, BLUE.base, 0);
      peg(48, RED);
      peg(12, GREEN);
    },
    (x, row, _u, tone) => (mod(x + row, 6) === 0 ? CREAM.dk : tone),
  ),

  belt_fivela_rodeio: beltIcon(
    10,
    LEATHER,
    ({ p }) => {
      discRelief(p, GOLD, 31.5, 37, 19, 14.6, { depth: 3, gloss: true });
      for (let a = 0; a < 360; a += 20) {
        const r = (a * Math.PI) / 180;
        p.ellipse(31.5 + Math.cos(r) * 16.4, 37 + Math.sin(r) * 12, 1.6, 1.6, a % 40 ? GOLD.dk : GOLD.spec);
      }
      discRelief(p, LEATHER, 31.5, 37, 13, 9.4, { depth: 2 });
      polyRelief(p, RED, starPoints(31.5, 38, 9.6), { depth: 2, gloss: true });
      p.line(18, 30, 22, 27, '#ffffff', 1);
    },
    (x, row, _u, tone) => ((row === 3 || row === 7) && mod(x, 4) < 2 ? CREAM.sh : tone),
  ),

  belt_ferramentas_tio: beltIcon(9, LEATHER, ({ p }) => {
    // Martelo
    boxRelief(p, WOOD, 13, 17, 6, 22, { depth: 1 });
    polyRelief(p, STEEL, [[6, 12], [22, 10], [26, 14], [25, 20], [10, 20], [5, 17]], { depth: 2, gloss: true });
    // Chaves de fenda e trena
    boxRelief(p, RED, 41, 16, 6, 18, { depth: 1, gloss: true });
    p.vline(43, 18, 28, RED.spec);
    boxRelief(p, BLUE, 50, 20, 5, 15, { depth: 1, gloss: true });
    const pouch = (x: number, y: number) => {
      boxRelief(p, LEATHER, x, y, 20, 24, { depth: 2 });
      polyRelief(p, LEATHER, [[x, y], [x + 20, y], [x + 18, y + 9], [x + 2, y + 9]], { depth: 1 });
      stitch(p, [x + 3, y + 21], [x + 17, y + 21], CREAM.base);
      p.ellipse(x + 10, y + 7, 1.8, 1.8, GOLD.hi);
    };
    pouch(4, 33);
    pouch(39, 33);
    // Fivela e fita isolante
    boxRelief(p, STEEL, 25, 32, 13, 12, { depth: 2, gloss: true });
    p.rect(28, 35, 7, 6, LEATHER.dk);
    p.vline(31, 35, 40, STEEL.spec);
    discRelief(p, GOLD, 31.5, 52, 7, 7, { depth: 2, gloss: true });
    p.ellipse(31.5, 52, 3, 3, PIXEL_INK);
  }),

  belt_campeao_bairro: beltIcon(12, NAVY, ({ p, frontY }) => {
    for (const [x, gem] of [[9, GREEN], [54, BLUE]] as const) {
      const y = frontY(x) - 1;
      boxRelief(p, GOLD, x - 5, y, 11, 14, { depth: 2, gloss: true });
      discRelief(p, gem, x + 0.5, y + 6.5, 3, 3.6, { depth: 1, gloss: true });
    }
    // Coroa
    polyRelief(p, GOLD, [[20, 24], [18, 12], [25, 18], [31.5, 8], [38, 18], [45, 12], [43, 24]], { depth: 2, gloss: true });
    for (const [x, y] of [[18, 12], [31.5, 8], [45, 12]] as const) p.ellipse(x, y, 2, 2, RED.hi);
    discRelief(p, GOLD, 31.5, 38, 18, 18, { depth: 3, gloss: true });
    discRelief(p, RED, 31.5, 38, 12.6, 12.6, { depth: 3 });
    polyRelief(p, GOLD, starPoints(31.5, 39, 10), { depth: 2, gloss: true });
    p.line(18, 32, 22, 26, '#ffffff', 1);
  }),

  belt_mil_fitinhas: beltIcon(8, WHITE, ({ p, frontY }) => {
    const ribbons = [GOLD, PINK, BLUE, GREEN, ORANGE, PURPLE, RED, FABRIC.teal, GOLD];
    ribbons.forEach((r, i) => {
      const x = 5 + i * 6;
      const y = frontY(x + 3);
      const end = y + 17 + ((i * 7) % 9);
      const sway = (i % 3) - 1;
      polyRelief(p, r, [[x, y + 4], [x + 6, y + 4], [x + 6 + sway, end], [x + 3 + sway, end - 4], [x + sway, end]], { depth: 1 });
      for (let k = y + 11; k < end - 5; k += 3) p.hline(x + 2, x + 3, k, r.spec);
      boxRelief(p, r, x - 1, y - 1, 8, 6, { depth: 1, gloss: true });
      p.hline(x + 1, x + 4, y + 3, r.dk);
    });
  }),

  // ===================== BOTAS =====================
  boots_sandalia_meia_tatica: (p) => {
    // Cano da meia com punho canelado
    relief(p, WHITE, (m) => {
      m.rect(15, 8, 21, 34, '#fff');
      m.capsule(26, 40, 46, 46, 10, 7.4, '#fff');
    }, { depth: 4 });
    tint(p, 15, 8, 21, 6, (x, _y, c) => (x % 3 === 0 ? WHITE.sh : c));
    p.hline(15, 35, 14, WHITE.dk);
    tint(p, 15, 18, 21, 4, (_x, _y, c) => (c === WHITE.sh || c === WHITE.dk ? RED.sh : RED.base));
    tint(p, 15, 25, 21, 3, (_x, _y, c) => (c === WHITE.sh || c === WHITE.dk ? BLUE.sh : BLUE.base));
    p.line(17, 34, 24, 37, WHITE.sh, 0);
    p.line(26, 33, 33, 35, WHITE.sh, 0);
    // Sola
    polyRelief(p, LEATHER, [[12, 48], [54, 48], [58, 52], [56, 58], [12, 58]], { depth: 2 });
    p.hline(13, 55, 55, LEATHER.dk);
    for (let x = 14; x < 56; x += 5) p.vline(x, 56, 57, LEATHER.dk);
    // Tiras com fivela
    strokeRelief(p, LEATHER, [[15, 47], [24, 36], [37, 36]], 3.2);
    strokeRelief(p, LEATHER, [[35, 48], [41, 41], [51, 42]], 3.2);
    strokeRelief(p, LEATHER, [[15, 40], [14, 48]], 2.6);
    boxRelief(p, GOLD, 26, 32, 8, 8, { depth: 1, gloss: true });
    p.rect(29, 35, 3, 2, LEATHER.dk);
    boxRelief(p, GOLD, 43, 38, 7, 7, { depth: 1, gloss: true });
    p.rect(45, 41, 3, 1, LEATHER.dk);
    p.outline(PIXEL_INK, 2);
  },

  boots_tenis_luzinha_turbinado: (p) => {
    // Cabedal
    relief(p, SKY, (m) => {
      m.poly(toPoints([[9, 17], [29, 15], [34, 27], [48, 32], [57, 39], [57, 47], [8, 47]]), '#fff');
    }, { depth: 4, gloss: true });
    // Biqueira e calcanhar
    relief(p, WHITE, (m) => {
      m.ellipse(51, 45, 9, 9, '#fff');
      m.rect(38, 48, 26, 10, null);
      m.rect(38, 30, 8, 20, null);
    }, { depth: 2 });
    boxRelief(p, NAVY, 7, 30, 7, 17, { depth: 2 });
    // Gola acolchoada e língua
    strokeRelief(p, NAVY, [[10, 17], [28, 15]], 3.6);
    polyRelief(p, WHITE, [[26, 9], [34, 10], [38, 26], [31, 26]], { depth: 2 });
    // Cadarço
    for (const [x, y] of [[31, 22], [35, 26], [40, 29]] as const) {
      p.line(x - 3, y + 4, x + 5, y, '#ffffff', 1);
      p.line(x - 3, y + 6, x + 5, y + 2, NAVY.base, 0);
    }
    // Raio
    polyRelief(p, GOLD, [[24, 25], [15, 37], [21, 37], [17, 46], [31, 33], [24, 33], [29, 26]], { depth: 1, gloss: true });
    // Sola translúcida com LEDs
    polyRelief(p, WHITE, [[6, 47], [58, 47], [60, 51], [57, 58], [8, 58], [5, 53]], { depth: 2 });
    for (const [i, c] of [GOLD, PINK, GREEN, CYAN].entries()) {
      const x = 11 + i * 12;
      boxRelief(p, c, x, 50, 8, 5, { depth: 1, gloss: true });
      p.rect(x + 2, 51, 3, 2, '#ffffff');
    }
    p.outline(PIXEL_INK, 2);
  },
};

const ITEM_25D_DRAWERS: Readonly<Record<string, Drawer>> = { ...BASE_DRAWERS, ...PARODY_ICONS, ...HERO_KIT_ICONS };

const ICON_CACHE = new Map<string, PixelRun[]>();

export const ITEM_25D_KEYS: ReadonlySet<string> = new Set(Object.keys(ITEM_25D_DRAWERS));

/** Desenho do ícone sem a sombra de chão (também usado na conferência de bordas). */
export function drawItem25D(assetKey: string): PixelPainter | null {
  const drawer = ITEM_25D_DRAWERS[assetKey];
  if (!drawer) return null;
  const spr = new PixelPainter(ICON_SIZE, ICON_SIZE);
  drawer(spr);
  if (/^(suit|belt)_/.test(assetKey)) spr.outline(PIXEL_INK, 2);
  return spr;
}

export function getItem25DRuns(assetKey: string): PixelRun[] | null {
  const cached = ICON_CACHE.get(assetKey);
  if (cached) return cached;
  const spr = drawItem25D(assetKey);
  if (!spr) return null;
  const runs = spr.compileRuns();
  ICON_CACHE.set(assetKey, runs);
  return runs;
}
