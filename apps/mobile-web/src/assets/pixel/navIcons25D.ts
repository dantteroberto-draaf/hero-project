import {
  PIXEL_INK,
  PixelPainter,
  type ColorRamp5,
  type PixelRun,
  type Point2D,
} from './pixelPainter';

export type NavTabId =
  | 'hero'
  | 'missions'
  | 'shop'
  | 'duels'
  | 'training'
  | 'boosters'
  | 'team'
  | 'ranking';

/** Grade dos ícones do dock: exiba em 36px ou 72px para manter o pixel inteiro. */
export const NAV_ICON_SIZE = 36;

// Rampas com desvio de matiz (luz puxa p/ amarelo, sombra p/ roxo) em vez de só clarear/escurecer
const GOLD: ColorRamp5 = ramp('#fff8c4', '#ffe14d', '#f8b71d', '#c5700f', '#74390f');
const BLUE: ColorRamp5 = ramp('#c4ecff', '#62b6ff', '#2f70ea', '#1f439f', '#16205e');
const RED: ColorRamp5 = ramp('#ffc2a8', '#ff6f58', '#df2d36', '#9b1639', '#570c30');
const STEEL: ColorRamp5 = ramp('#ffffff', '#dfeaf5', '#a9bad0', '#6a7b9b', '#394463');
const WOOD: ColorRamp5 = ramp('#f6c483', '#d08741', '#9c5525', '#683017', '#3b1810');
const CREAM: ColorRamp5 = ramp('#fffef2', '#fdeec8', '#edd198', '#c39a62', '#865e37');
const GREEN: ColorRamp5 = ramp('#dcffa4', '#8be35c', '#3ab64c', '#1d7b45', '#0f4938');
const TEAL: ColorRamp5 = ramp('#c5fff0', '#4fe0c4', '#17ab9c', '#0f7079', '#103f56');
const SKIN: ColorRamp5 = ramp('#ffe6c2', '#f9c896', '#e9a56d', '#bb6f4a', '#7a3d33');

function ramp(spec: string, hi: string, base: string, sh: string, dk: string): ColorRamp5 {
  return { spec, hi, base, sh, dk };
}

const pt = (x: number, y: number): Point2D => ({ x, y });

/** Tons de um cilindro iluminado pela esquerda, da borda esquerda (0) à direita (1). */
function cylinderTone(r: ColorRamp5, t: number): string {
  if (t < 0.1) return r.base;
  if (t < 0.2) return r.hi;
  if (t < 0.34) return r.spec;
  if (t < 0.5) return r.hi;
  if (t < 0.7) return r.base;
  if (t < 0.88) return r.sh;
  return r.dk;
}

/** Troca cores já pintadas dentro de uma região (sombras/luzes sem vazar da silhueta). */
function recolor(
  p: PixelPainter,
  inside: (x: number, y: number) => boolean,
  swap: ReadonlyMap<string, string>,
) {
  for (let y = 0; y < NAV_ICON_SIZE; y += 1) {
    for (let x = 0; x < NAV_ICON_SIZE; x += 1) {
      if (!inside(x, y)) continue;
      const next = swap.get(p.get(x, y) ?? '');
      if (next) p.px(x, y, next);
    }
  }
}

/** Desenha uma peça em camada própria, com contorno, por cima do que já existe. */
function layer(p: PixelPainter, draw: (l: PixelPainter) => void) {
  const l = new PixelPainter(NAV_ICON_SIZE, NAV_ICON_SIZE);
  draw(l);
  l.outline(PIXEL_INK);
  l.compositeOnto(p);
}

const STAR_5: readonly string[] = [
  '...#...',
  '...#...',
  '#######',
  '.#####.',
  '..###..',
  '.##.##.',
  '.#...#.',
];

function star(p: PixelPainter, x: number, y: number, light: string, dark: string) {
  STAR_5.forEach((row, dy) =>
    [...row].forEach((c, dx) => {
      if (c === '#') p.px(x + dx, y + dy, dx > 3 || dy > 4 ? dark : light);
    }),
  );
}

function sparkle(p: PixelPainter, x: number, y: number, core: string, arm: string) {
  p.px(x, y, core);
  p.px(x - 1, y, arm);
  p.px(x + 1, y, arm);
  p.px(x, y - 1, arm);
  p.px(x, y + 1, arm);
}

type Drawer = (p: PixelPainter) => void;

const NAV_ICON_DRAWERS: Readonly<Record<NavTabId, Drawer>> = {
  // Herói: busto mascarado com topete, capa e estrela no peito
  hero: (p) => {
    layer(p, (l) => {
      l.poly([pt(3, 34), pt(6, 25), pt(12, 21), pt(23, 21), pt(29, 25), pt(32, 34)], RED.base);
      l.poly([pt(25, 23), pt(29, 25), pt(32, 34), pt(26, 34)], RED.sh);
      l.line(6, 26, 4, 33, RED.hi, 0);
      l.line(29, 28, 30, 34, RED.dk, 0);
    });
    layer(p, (l) => {
      l.poly([pt(8, 34), pt(9, 27), pt(14, 23), pt(21, 23), pt(26, 27), pt(27, 34)], BLUE.base);
      l.poly([pt(21, 23), pt(26, 27), pt(27, 34), pt(22, 34)], BLUE.sh);
      l.line(10, 27, 14, 24, BLUE.hi, 0);
      l.rect(14, 21, 8, 3, SKIN.sh);
      l.hline(14, 21, 24, SKIN.dk);
      star(l, 14, 26, GOLD.hi, GOLD.base);
    });
    layer(p, (l) => {
      // Rosto
      l.rect(9, 9, 17, 8, SKIN.base);
      l.poly([pt(9, 15), pt(26, 15), pt(24, 20), pt(20, 23), pt(15, 23), pt(11, 20)], SKIN.base);
      l.rect(8, 13, 2, 4, SKIN.base);
      l.rect(26, 13, 2, 4, SKIN.sh);
      l.vline(10, 17, 19, SKIN.hi);
      l.hline(12, 14, 18, SKIN.hi);
      recolor(l, (x, y) => x + (y > 17 ? y - 17 : 0) > 23, new Map([[SKIN.base, SKIN.sh]]));
      // Sorriso confiante
      l.hline(15, 20, 20, SKIN.dk);
      l.px(21, 19, SKIN.dk);
      l.hline(16, 19, 19, '#ffffff');
      l.hline(17, 18, 17, SKIN.sh);
      // Máscara
      l.rect(9, 11, 17, 5, RED.base);
      l.hline(9, 22, 11, RED.hi);
      l.rect(23, 12, 3, 4, RED.sh);
      l.hline(9, 25, 15, RED.sh);
      l.hline(16, 18, 15, SKIN.base);
      l.rect(11, 12, 4, 3, '#ffffff');
      l.rect(19, 12, 4, 3, '#ffffff');
      l.px(11, 12, RED.base);
      l.px(22, 12, RED.base);
      l.rect(13, 13, 2, 2, PIXEL_INK);
      l.rect(19, 13, 2, 2, PIXEL_INK);
      // Cabelo com topete
      l.poly(
        [pt(8, 13), pt(8, 7), pt(12, 3), pt(20, 1), pt(25, 3), pt(27, 7), pt(27, 13), pt(25, 13), pt(24, 9), pt(17, 10), pt(11, 9), pt(9, 13)],
        WOOD.sh,
      );
      l.poly([pt(24, 4), pt(27, 7), pt(27, 12), pt(25, 12), pt(25, 8)], WOOD.dk);
      l.line(11, 6, 17, 3, WOOD.hi, 0);
      l.line(12, 7, 19, 4, WOOD.base, 0);
      l.line(16, 8, 23, 5, WOOD.base, 0);
      l.line(19, 9, 24, 7, WOOD.dk, 0);
      l.px(13, 5, WOOD.spec);
      l.px(14, 4, WOOD.spec);
    });
  },

  // Dona Márcia: lojinha com toldo ondulado, vitrine de produtos e moeda
  shop: (p) => {
    layer(p, (l) => {
      l.rect(6, 14, 24, 18, CREAM.hi);
      l.rect(26, 14, 4, 18, CREAM.base);
      l.rect(6, 29, 24, 3, WOOD.base);
      l.hline(6, 29, 29, WOOD.hi);
      l.hline(6, 29, 31, WOOD.sh);
      // Porta
      l.rect(8, 18, 8, 14, WOOD.sh);
      l.rect(9, 19, 6, 13, WOOD.base);
      l.rect(10, 20, 4, 5, BLUE.hi);
      l.line(10, 23, 12, 20, BLUE.spec, 0);
      l.rect(10, 27, 4, 3, WOOD.sh);
      l.px(14, 26, GOLD.hi);
      // Vitrine com prateleira
      l.rect(18, 18, 10, 10, WOOD.sh);
      l.rect(19, 19, 8, 8, BLUE.dk);
      l.hline(19, 26, 23, WOOD.hi);
      l.rect(20, 20, 2, 3, RED.hi);
      l.px(20, 20, GOLD.spec);
      l.rect(23, 21, 3, 2, GREEN.hi);
      l.rect(20, 25, 3, 2, GOLD.hi);
      l.rect(24, 24, 2, 3, TEAL.hi);
    });
    layer(p, (l) => {
      // Toldo: 7 gomos com barra ondulada e sombra própria
      for (let i = 0; i < 7; i += 1) {
        const r = i % 2 === 0 ? RED : CREAM;
        const top = 7 + i * 3;
        const low = 3 + i * 4 + (i > 3 ? 1 : 0);
        for (let y = 5; y <= 15; y += 1) {
          const t = (y - 5) / 10;
          const x0 = Math.round(top + (low - top) * t);
          const x1 = Math.round(top + 3 + (low + 4 - top - 3) * t);
          for (let x = x0; x < x1 + (i === 6 ? 1 : 0); x += 1) {
            l.px(x, y, y < 7 ? r.spec : y < 11 ? (r === RED ? r.base : r.hi) : r === RED ? r.sh : r.base);
          }
        }
        l.hline(low, low + 3, 16, r === RED ? r.base : r.hi);
        l.hline(low, low + 3, 17, r === RED ? r.base : r.hi);
        l.hline(low + 1, low + 2, 18, r === RED ? r.sh : r.sh);
      }
      l.hline(3, 32, 15, RED.dk);
      // Cumeeira
      l.rect(7, 3, 22, 2, WOOD.base);
      l.hline(7, 28, 3, WOOD.hi);
    });
    coin(p, 28, 27);
  },

  // Duelos: espadas cruzadas com sulco na lâmina, guarda curva e pomo de rubi
  duels: (p) => {
    layer(p, (l) => sword(l, true));
    layer(p, (l) => sword(l, false));
    sparkle(p, 17, 15, '#ffffff', GOLD.hi);
    p.px(18, 15, '#ffffff');
    p.px(17, 13, GOLD.spec);
    p.px(18, 13, GOLD.spec);
    p.px(15, 15, GOLD.spec);
    p.px(20, 15, GOLD.spec);
  },

  // Missões: mapa dobrado com rio, serra, trilha pontilhada e alfinete
  missions: (p) => {
    layer(p, (l) => {
      for (let x = 2; x <= 33; x += 1) {
        // Três dobras em sanfona
        const fold = x < 13 ? (12 - x) * 0.4 : x < 23 ? (x - 13) * 0.4 : (33 - x) * 0.4;
        const top = 9 + Math.round(fold);
        const dark = x >= 13 && x < 23;
        for (let v = 0; v <= 20; v += 1) {
          const edge = v === 0 || v === 20 || x === 2 || x === 33;
          const river = Math.abs(v - (15 - Math.sin(x / 3.4) * 2.2)) < 1.4;
          const forest = Math.hypot((x - 8) / 5, (v - 5) / 3.5) < 1 || Math.hypot((x - 28) / 4.5, (v - 15) / 3) < 1;
          let c = dark ? CREAM.base : CREAM.hi;
          if (forest) c = dark ? GREEN.base : GREEN.hi;
          if (river) c = dark ? BLUE.base : BLUE.hi;
          if (edge) c = dark ? CREAM.sh : CREAM.spec;
          if (v === 20) c = CREAM.sh;
          l.px(x, top + v, c);
        }
      }
      l.vline(13, 10, 28, CREAM.sh);
      l.vline(23, 14, 32, CREAM.dk);
      // Árvores
      for (const [x, y] of [[6, 16], [9, 14], [28, 26], [31, 25]] as const) {
        l.px(x, y - 1, GREEN.base);
        l.hline(x - 1, x + 1, y, GREEN.sh);
        l.px(x, y + 1, WOOD.sh);
      }
      // Serra
      l.poly([pt(14, 22), pt(16, 17), pt(19, 23)], CREAM.dk);
      l.px(16, 18, '#ffffff');
      // Trilha
      for (const [x, y] of [[4, 21], [6, 20], [8, 20], [10, 21], [12, 22], [19, 26], [21, 25]] as const) {
        l.px(x, y, RED.base);
        l.px(x + 1, y, RED.base);
      }
    });
    p.ellipse(24, 23, 3, 1.2, CREAM.dk);
    layer(p, (l) => {
      l.poly([pt(17.5, 11), pt(29.5, 11), pt(24, 22), pt(23, 22)], RED.sh);
      l.ellipse(23.5, 8.5, 6.4, 6.4, RED.base);
      recolor(l, (x, y) => x - 23.5 + (y - 8.5) * 0.6 > 4, new Map([[RED.base, RED.sh]]));
      l.line(18, 8, 21, 4, RED.hi, 0);
      l.line(19, 8, 21, 5, RED.spec, 0);
      l.line(20, 14, 23, 20, RED.base, 0);
      l.ellipse(23.5, 8.5, 2.6, 2.6, '#ffffff');
      l.hline(23, 25, 10, CREAM.base);
    });
  },

  // Treino: haltere de anilhas empilhadas com empunhadura recartilhada
  training: (p) => {
    // Anilha grossa perpendicular ao eixo: borda na sombra, face e fio de luz no alto
    const plate = (c: number, len: number, r: ColorRamp5) =>
      layer(p, (l) => {
        const cy = 35 - c;
        l.line(c - len, cy - len, c + len, cy + len, r.sh, 3);
        l.line(c - len - 1, cy - len, c + len - 1, cy + len, r.base, 2);
        l.line(c - len - 2, cy - len, c + len - 2, cy + len, r.hi, 0);
        l.line(c - len - 1, cy - len - 1, c + len - 2, cy + len - 2, r.hi, 0);
        l.line(c - len - 2, cy - len - 1, c - len + 1, cy - len + 2, r.spec, 0);
      });
    layer(p, (l) => {
      l.line(4, 31, 31, 4, STEEL.base, 1);
      l.line(3, 31, 30, 4, STEEL.spec, 0);
    });
    plate(28, 2, STEEL);
    plate(23, 5, BLUE);
    layer(p, (l) => {
      l.line(15, 20, 20, 15, STEEL.sh, 2);
      l.line(14, 20, 20, 14, STEEL.hi, 1);
      for (let i = 0; i < 3; i += 1) l.line(14 + i * 2, 18 - i * 2, 17 + i * 2, 21 - i * 2, STEEL.dk, 0);
    });
    plate(12, 5, BLUE);
    plate(7, 2, STEEL);
  },

  // Energéticos: latinha gelada com raio saltando do rótulo
  boosters: (p) => {
    layer(p, (l) => {
      const x0 = 8;
      const x1 = 26;
      for (let y = 5; y <= 32; y += 1) {
        const inset = y < 9 ? 9 - y : y > 30 ? y - 30 : 0;
        for (let x = x0 + inset; x <= x1 - inset; x += 1) {
          const t = (x - x0) / (x1 - x0);
          const metal = y < 9 || y > 30;
          const band = y === 11 || y === 28;
          l.px(x, y, cylinderTone(metal || band ? STEEL : BLUE, t));
        }
      }
      // Tampa com lacre
      l.ellipse(17, 5, 6.5, 1.8, STEEL.sh);
      l.ellipse(17, 4.6, 5.5, 1.2, STEEL.hi);
      l.hline(16, 19, 4, STEEL.dk);
      l.hline(15, 18, 3, STEEL.spec);
      // Gotas de gelo
      for (const [x, y] of [[10, 15], [11, 24], [24, 25], [23, 14]] as const) {
        l.px(x, y, '#ffffff');
        l.px(x, y + 1, BLUE.spec);
      }
    });
    layer(p, (l) => {
      l.poly([pt(22, 8), pt(9, 20), pt(16, 20), pt(12, 31), pt(27, 17), pt(19, 17)], GOLD.base);
      l.poly([pt(21, 9), pt(11, 19), pt(16, 19), pt(19, 13)], GOLD.hi);
      l.line(20, 10, 12, 18, GOLD.spec, 0);
      l.line(26, 17, 13, 30, GOLD.sh, 0);
      l.line(17, 20, 15, 25, GOLD.hi, 0);
    });
    sparkle(p, 31, 8, '#ffffff', GOLD.hi);
    sparkle(p, 4, 25, '#ffffff', TEAL.hi);
    p.px(30, 22, GOLD.spec);
    p.px(5, 10, GOLD.spec);
  },

  // Time: estandarte com brasão, franja dourada e tecido ondulado
  team: (p) => {
    layer(p, (l) => {
      l.poly([pt(7, 6), pt(28, 6), pt(28, 32), pt(17.5, 26), pt(7, 32)], TEAL.base);
      // Ondas verticais do tecido
      recolor(l, (x) => x === 9 || x === 10 || x === 18 || x === 19, new Map([[TEAL.base, TEAL.hi]]));
      recolor(l, (x) => x === 14 || x === 15 || (x >= 24 && x <= 26), new Map([[TEAL.base, TEAL.sh]]));
      recolor(l, (_x, y) => y < 9, new Map([[TEAL.base, TEAL.sh], [TEAL.hi, TEAL.base], [TEAL.sh, TEAL.dk]]));
      // Barra dourada nas laterais e nas pontas
      l.vline(7, 6, 31, GOLD.hi);
      l.vline(28, 6, 31, GOLD.sh);
      l.line(7, 32, 17, 26, GOLD.hi, 0);
      l.line(7, 31, 17, 25, GOLD.base, 0);
      l.line(28, 32, 18, 26, GOLD.sh, 0);
      l.line(28, 31, 18, 25, GOLD.base, 0);
    });
    layer(p, (l) => {
      l.rect(4, 3, 28, 3, GOLD.base);
      l.hline(4, 31, 3, GOLD.spec);
      l.hline(4, 31, 5, GOLD.sh);
      l.ellipse(3.5, 4, 2, 2, GOLD.hi);
      l.ellipse(31.5, 4, 2, 2, GOLD.base);
      l.px(3, 3, '#ffffff');
      l.px(31, 3, GOLD.spec);
    });
    layer(p, (l) => {
      l.poly([pt(11, 10), pt(24, 10), pt(24, 17), pt(17.5, 23), pt(11, 17)], CREAM.hi);
      l.poly([pt(12, 11), pt(17, 11), pt(17, 21), pt(12, 17)], RED.base);
      l.poly([pt(18, 11), pt(23, 11), pt(23, 17), pt(18, 21)], RED.sh);
      l.hline(12, 16, 11, RED.hi);
      star(l, 14, 12, GOLD.hi, GOLD.base);
    });
  },

  // Ranking: taça com estrela em relevo, alças vazadas e placa no pedestal
  ranking: (p) => {
    layer(p, (l) => {
      for (const s of [0, 1]) {
        const m = (x: number) => (s ? 35 - x : x);
        const c = s ? GOLD.sh : GOLD.hi;
        l.line(m(9), 6, m(4), 6, c, 0);
        l.line(m(9), 7, m(4), 7, s ? GOLD.dk : GOLD.base, 0);
        l.line(m(3), 7, m(3), 11, c, 0);
        l.line(m(4), 7, m(4), 12, s ? GOLD.dk : GOLD.base, 0);
        l.line(m(4), 12, m(8), 16, c, 0);
        l.line(m(5), 12, m(9), 16, s ? GOLD.dk : GOLD.base, 0);
        l.line(m(8), 17, m(11), 17, GOLD.sh, 0);
      }
    });
    layer(p, (l) => {
      for (let y = 4; y <= 19; y += 1) {
        const half = y < 13 ? 9 : 9 - ((y - 12) * (y - 12)) / 7;
        const x0 = Math.round(17.5 - half);
        const x1 = Math.round(17.5 + half);
        for (let x = x0; x <= x1; x += 1) l.px(x, y, cylinderTone(GOLD, (x - x0) / (x1 - x0)));
      }
      l.ellipse(17.5, 4, 9.5, 2, GOLD.hi);
      l.ellipse(17.5, 4.2, 7.5, 1.1, GOLD.dk);
      l.hline(8, 14, 3, GOLD.spec);
      // Haste e nó
      l.rect(16, 20, 4, 6, GOLD.base);
      l.vline(16, 20, 25, GOLD.hi);
      l.vline(19, 20, 25, GOLD.sh);
      l.rect(14, 21, 8, 2, GOLD.base);
      l.hline(14, 18, 21, GOLD.spec);
      l.hline(17, 21, 22, GOLD.sh);
      l.hline(12, 23, 25, GOLD.hi);
      l.hline(12, 23, 26, GOLD.sh);
    });
    layer(p, (l) => {
      l.rect(9, 27, 18, 6, WOOD.base);
      l.rect(22, 27, 5, 6, WOOD.sh);
      l.hline(9, 26, 27, WOOD.hi);
      l.hline(9, 26, 32, WOOD.dk);
      l.rect(14, 28, 8, 3, GOLD.hi);
      l.hline(15, 20, 29, GOLD.sh);
    });
    star(p, 14, 7, '#ffffff', GOLD.spec);
    recolor(p, (x, y) => y === 14 && x > 13 && x < 22, new Map([[GOLD.hi, GOLD.sh], [GOLD.base, GOLD.sh]]));
    sparkle(p, 30, 21, '#ffffff', GOLD.hi);
    sparkle(p, 5, 24, '#ffffff', GOLD.hi);
  },
};

function coin(p: PixelPainter, cx: number, cy: number) {
  layer(p, (l) => {
    l.ellipse(cx, cy, 5.4, 5.4, GOLD.sh);
    l.ellipse(cx - 0.4, cy - 0.4, 4.8, 4.8, GOLD.hi);
    l.ellipse(cx, cy, 3.6, 3.6, GOLD.base);
    l.rect(cx - 1, cy - 2, 3, 1, GOLD.dk);
    l.px(cx - 1, cy - 1, GOLD.dk);
    l.rect(cx - 1, cy, 3, 1, GOLD.dk);
    l.px(cx + 1, cy + 1, GOLD.dk);
    l.rect(cx - 1, cy + 2, 3, 1, GOLD.dk);
    l.line(cx - 4, cy - 1, cx - 2, cy - 4, '#ffffff', 0);
  });
}

function sword(l: PixelPainter, mirrored: boolean) {
  const m = (x: number) => (mirrored ? 35 - x : x);
  // Lâmina na diagonal: fio claro, sulco central e fio na sombra
  const [edgeA, edgeB] = mirrored ? [STEEL.sh, STEEL.hi] : [STEEL.hi, STEEL.sh];
  for (let t = 0; t <= 19; t += 1) {
    const x = 4 + t;
    const y = 3 + t;
    l.px(m(x), y, t < 2 ? STEEL.spec : t < 17 ? STEEL.base : STEEL.sh);
    if (t > 0) {
      l.px(m(x + 1), y, edgeA);
      l.px(m(x), y + 1, edgeB);
    }
    if (t > 1) {
      l.px(m(x + 2), y, mirrored ? STEEL.base : STEEL.spec);
      l.px(m(x), y + 2, mirrored ? STEEL.spec : STEEL.base);
    }
  }
  // Guarda
  l.line(m(20), 28, m(29), 19, GOLD.sh, 1);
  l.line(m(20), 27, m(28), 19, GOLD.hi, 0);
  l.px(m(20), 28, GOLD.spec);
  l.px(m(29), 19, GOLD.spec);
  // Punho com tiras de couro
  l.line(m(26), 25, m(30), 29, WOOD.base, 1);
  l.line(m(27), 26, m(28), 25, WOOD.hi, 0);
  l.line(m(28), 28, m(30), 27, WOOD.dk, 0);
  // Pomo de rubi
  l.ellipse(m(31), 30, 2.2, 2.2, GOLD.base);
  l.rect(m(31) - (mirrored ? 1 : 0), 30, 2, 2, RED.base);
  l.px(m(31), 30, RED.spec);
}

const NAV_CACHE = new Map<NavTabId, PixelRun[]>();

export function getNavIcon25DRuns(tab: NavTabId): PixelRun[] {
  const cached = NAV_CACHE.get(tab);
  if (cached) return cached;
  const p = new PixelPainter(NAV_ICON_SIZE, NAV_ICON_SIZE);
  NAV_ICON_DRAWERS[tab](p);
  const runs = p.compileRuns();
  NAV_CACHE.set(tab, runs);
  return runs;
}
