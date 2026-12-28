import { PixelPainter, type ColorRamp5, type Point2D } from './pixelPainter';
import { drawLock, type LockOptions } from './spriteShapes';
import type { HeroSkeleton192 } from './heroPixelSprites';

/**
 * Cabelos 192×256 montados por mechas. Cada estilo pinta duas camadas: a de trás (atrás da
 * cabeça) e a da frente (coroa e franja). Coordenadas em pixels a partir do centro da cabeça;
 * o crânio ocupa x ±24 e y -27..+27, com as sobrancelhas em y ≈ -9.
 */

type XY = readonly [x: number, y: number];

interface HairBrush {
  p: PixelPainter;
  ramp: ColorRamp5;
  accent: ColorRamp5;
  cx: number;
  cy: number;
}

interface HairStyle {
  back?: (b: HairBrush) => void;
  front?: (b: HairBrush) => void;
}

function lock(b: HairBrush, from: XY, control: XY, to: XY, width: number, options?: LockOptions) {
  const pt = ([x, y]: XY): Point2D => ({ x: b.cx + x, y: b.cy + y });
  drawLock(b.p, pt(from), pt(control), pt(to), width, b.ramp, options);
}

/** Massa do cabelo sobre o crânio, cortada na linha da testa (`hairline(x)` = y mais baixo). */
function cap(b: HairBrush, hairline: (x: number) => number, rx = 27, ry = 25, top = -5) {
  for (let y = top - ry; y <= top + ry; y += 1) {
    for (let x = -rx; x <= rx; x += 1) {
      const nx = x / rx;
      const ny = (y - top) / ry;
      if (nx * nx + ny * ny > 1 || y > hairline(x)) continue;
      const lit = -nx * 0.62 - ny * 0.6;
      b.p.px(b.cx + x, b.cy + y, lit > 0.62 ? b.ramp.hi : lit < -0.08 ? b.ramp.sh : b.ramp.base);
    }
  }
}

/** Faixa de brilho em dentes, acompanhando a curva da cabeça. Só pinta sobre cabelo. */
function shine(b: HairBrush, y: number, x0: number, x1: number, bend = 7) {
  const mid = (x0 + x1) / 2;
  const half = (x1 - x0) / 2 || 1;
  for (let x = x0; x <= x1; x += 1) {
    const curve = ((x - mid) / half) ** 2 * bend;
    const tooth = [2, 3, 4, 3, 2, 1][((x % 6) + 6) % 6]!;
    const fade = Math.abs(x - mid) / half;
    for (let i = 0; i < tooth; i += 1) {
      const px = b.cx + x;
      const py = Math.round(b.cy + y + curve + i);
      if (!b.p.get(px, py)) continue;
      b.p.px(px, py, i === 0 && fade < 0.55 ? b.ramp.spec : b.ramp.hi);
    }
  }
}

/** Fios finos riscados sobre a massa. */
function strand(b: HairBrush, from: XY, to: XY, tone: 'hi' | 'sh' | 'dk') {
  const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]));
  for (let i = 0; i <= steps; i += 1) {
    const x = b.cx + from[0] + ((to[0] - from[0]) * i) / steps;
    const y = b.cy + from[1] + ((to[1] - from[1]) * i) / steps;
    if (b.p.get(x, y)) b.p.px(x, y, b.ramp[tone]);
  }
}

/** Ruído estável (sem Math.random: o sprite precisa sair igual a cada render). */
function noise(i: number): number {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
}

function sideburns(b: HairBrush, bottom: number, width = 6) {
  lock(b, [-23, -12], [-25, -2], [-22, bottom], width, { belly: 1, tip: 1.4 });
  lock(b, [23, -12], [25, -2], [22, bottom], width, { belly: 1, tip: 1.4 });
}

function elastic(b: HairBrush, x: number, y: number) {
  b.p.ellipse(b.cx + x, b.cy + y, 5, 5, b.accent.sh);
  b.p.ellipse(b.cx + x - 0.6, b.cy + y - 0.6, 4, 4, b.accent.base);
  b.p.ellipse(b.cx + x - 1.4, b.cy + y - 1.6, 1.6, 1.4, b.accent.spec);
}

/** Dread: cordão torcido, com gomos na diagonal e ponta arredondada. */
function dread(b: HairBrush, from: XY, control: XY, to: XY, bead: boolean) {
  lock(b, from, control, to, 9.4, { belly: 1, tip: 3.2 });
  const steps = 11;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const k = 1 - t;
    const x = k * k * from[0] + 2 * k * t * control[0] + t * t * to[0];
    const y = k * k * from[1] + 2 * k * t * control[1] + t * t * to[1];
    if (bead && i === steps - 2) {
      b.p.rect(b.cx + x - 4, b.cy + y - 2, 9, 4, b.accent.base);
      b.p.hline(b.cx + x - 4, b.cx + x + 4, b.cy + y - 2, b.accent.hi);
      b.p.hline(b.cx + x - 4, b.cx + x + 4, b.cy + y + 1, b.accent.sh);
    } else {
      strand(b, [x - 4, y + 1.6], [x + 4, y - 1.6], 'dk');
    }
  }
}

const flatHairline = (y: number) => () => y;
/** Testa arredondada: mais alta no meio e descendo nas têmporas. */
const roundHairline = (mid: number, sides: number) => (x: number) =>
  mid + (sides - mid) * (Math.abs(x) / 26) ** 2.4;

const STYLES: Readonly<Record<string, HairStyle>> = {
  // Corte curto com risca de lado e franja penteada
  curto_classico: {
    back: (b) => cap(b, flatHairline(4), 27, 26),
    front: (b) => {
      cap(b, roundHairline(-15, -4), 27, 25);
      sideburns(b, 3);
      lock(b, [-12, -28], [-25, -26], [-26, -7], 12, { belly: 0.6 });
      lock(b, [-11, -28], [-19, -20], [-18, -9], 9, { belly: 0.4 });
      lock(b, [14, -27], [27, -24], [26, -6], 12, { belly: 0.6 });
      lock(b, [2, -29], [22, -28], [21, -8], 12, { belly: 0.5 });
      lock(b, [-6, -30], [13, -28], [13, -9], 12, { belly: 0.5 });
      lock(b, [-10, -30], [4, -25], [4, -11], 11, { belly: 0.5 });
      lock(b, [-12, -29], [-6, -23], [-6, -12], 8, { belly: 0.4 });
      shine(b, -26, -14, 12, 6);
    },
  },

  // Espetado para cima com gel, em duas fileiras
  espetado: {
    back: (b) => {
      cap(b, flatHairline(2), 27, 26);
      for (const [x, tx, ty] of [[-20, -34, -26], [-13, -25, -42], [-4, -9, -51], [6, 9, -50], [14, 25, -41], [20, 34, -25]] as const) {
        lock(b, [x, -14], [(x + tx) / 2 - 1, (ty - 14) / 2], [tx, ty], 14, { shaded: true });
      }
    },
    front: (b) => {
      cap(b, roundHairline(-16, -4), 27, 24);
      sideburns(b, 1, 5);
      for (const [x, y, tx, ty, w] of [
        [-23, -12, -35, -15, 10], [22, -12, 34, -14, 10],
        [-19, -18, -29, -34, 12], [18, -18, 29, -33, 12],
        [-11, -21, -16, -46, 13], [11, -21, 17, -45, 13],
        [0, -22, 1, -50, 14],
      ] as const) {
        lock(b, [x, y], [(x + tx) / 2 + (tx < 0 ? 2 : -2), (y + ty) / 2], [tx, ty], w);
      }
      for (const [x, tx, ty] of [[-18, -19, -8], [-9, -11, -10], [1, -1, -9], [10, 9, -10], [18, 19, -8]] as const) {
        lock(b, [x, -22], [x, -16], [tx, ty], 9);
      }
    },
  },

  // Black power redondo, com cachinhos na borda e na massa
  black_power: {
    back: (b) => afro(b, -9, 40, 36),
    front: (b) => {
      afro(b, -21, 33, 17, roundHairline(-13, -7));
      for (const s of [-1, 1]) {
        for (const y of [8, 1, -6]) curl(b, s * 28, y, 5.2, s < 0 ? 'mid' : 'dark');
      }
    },
  },

  // Longo ondulado repartido ao meio, com camadas até abaixo dos ombros
  longo_ondulado: {
    back: (b) => {
      cap(b, flatHairline(16), 29, 30, -4);
      for (const s of [-1, 1]) {
        lock(b, [s * 10, 0], [s * 14, 26], [s * 10, 48], 16, { belly: 1, shaded: true });
        lock(b, [s * 20, -6], [s * 40, 22], [s * 26, 54], 17, { belly: 1, shaded: s > 0 });
        lock(b, [s * 25, -8], [s * 28, 24], [s * 40, 44], 13, { belly: 1, shaded: s > 0 });
      }
    },
    front: (b) => {
      cap(b, (x) => -20 + Math.abs(x) * 0.72, 28, 25);
      for (const s of [-1, 1]) {
        lock(b, [s * 24, -10], [s * 36, 12], [s * 27, 38], 13, { belly: 1 });
        lock(b, [s * 22, -14], [s * 21, 12], [s * 30, 30], 10, { belly: 1 });
        lock(b, [s * 2, -29], [s * 27, -27], [s * 24, 14], 13, { belly: 0.8 });
        lock(b, [s * 1, -29], [s * 17, -22], [s * 21, -4], 8, { belly: 0.5 });
      }
      shine(b, -25, -21, -4, 4);
      shine(b, -25, 5, 19, 4);
    },
  },

  // Rabo alto e cheio, fios puxados e mechas soltas na têmpora
  rabo_de_cavalo: {
    back: (b) => {
      cap(b, flatHairline(0), 27, 26);
      lock(b, [20, -24], [52, -34], [44, 10], 17, { belly: 1, shaded: true });
      lock(b, [20, -24], [58, -24], [38, 36], 17, { belly: 1 });
      lock(b, [20, -23], [44, -18], [30, 24], 12, { belly: 1 });
      lock(b, [21, -25], [48, -30], [52, -2], 9, { belly: 1 });
      elastic(b, 25, -25);
    },
    front: (b) => {
      cap(b, roundHairline(-17, -5), 27, 25);
      for (const [x, y] of [[-24, -10], [-17, -16], [-8, -18], [2, -18], [12, -17]] as const) {
        strand(b, [x, y], [18, -27], 'sh');
        strand(b, [x + 1, y - 2], [16, -28], 'hi');
      }
      lock(b, [-4, -27], [-24, -26], [-23, -8], 11, { belly: 0.6 });
      lock(b, [-3, -27], [-13, -22], [-13, -11], 8, { belly: 0.4 });
      lock(b, [-23, -12], [-29, 0], [-24, 14], 6, { belly: 0.8 });
      lock(b, [22, -14], [28, -2], [23, 9], 5, { belly: 0.8 });
      shine(b, -26, -16, 6, 5);
    },
  },

  // Moicano: laterais raspadas e crista em leque
  moicano: {
    front: (b) => {
      // Sombra do cabelo raspado, pontilhada sobre a pele
      for (let y = -26; y <= -2; y += 1) {
        for (let x = -24; x <= 24; x += 1) {
          const inside = (x / 24.5) ** 2 + (y / 27) ** 2 < 1;
          const temple = Math.abs(x) > 9 && y < -14 + Math.max(0, Math.abs(x) - 16) * 1.6;
          if (inside && temple) b.p.px(b.cx + x, b.cy + y, (x + y) % 2 ? b.ramp.sh : b.ramp.base);
        }
      }
      for (const [x, tx, ty, w] of [
        [-7, -23, -38, 11], [8, 23, -37, 11],
        [-5, -14, -48, 12], [6, 15, -47, 12],
        [0, 0, -52, 13],
      ] as const) {
        lock(b, [x, -19], [(x + tx) / 2 - 2, (ty - 19) / 2], [tx, ty], w);
      }
      lock(b, [-6, -26], [-9, -20], [-5, -13], 8);
      lock(b, [6, -26], [8, -20], [6, -14], 8);
      lock(b, [0, -27], [-1, -19], [1, -10], 9);
    },
  },

  // Topete alto enrolado para trás, com costeletas
  topete_elvis: {
    back: (b) => cap(b, flatHairline(4), 27, 26),
    front: (b) => {
      cap(b, roundHairline(-17, -4), 27, 25);
      sideburns(b, 11, 8);
      lock(b, [-23, -12], [-29, -28], [-14, -38], 13, { belly: 1, tip: 2 });
      lock(b, [23, -12], [31, -30], [18, -40], 14, { belly: 1, tip: 2 });
      lock(b, [21, -18], [28, -44], [2, -44], 17, { belly: 1, tip: 3 });
      lock(b, [15, -18], [20, -51], [-14, -44], 18, { belly: 1, tip: 3 });
      lock(b, [9, -17], [6, -48], [-24, -36], 18, { belly: 1, tip: 3 });
      lock(b, [3, -16], [-6, -38], [-25, -25], 15, { belly: 1, tip: 2 });
      strand(b, [12, -20], [4, -42], 'dk');
      strand(b, [16, -22], [12, -42], 'hi');
      shine(b, -46, -14, 10, 3);
    },
  },

  // Franja comprida em camadas, caindo sobre um dos olhos
  franja_emo: {
    back: (b) => {
      cap(b, flatHairline(12), 28, 28);
      for (const [x, tx, ty] of [[-22, -30, 22], [-14, -19, 27], [14, 19, 27], [22, 30, 22]] as const) {
        lock(b, [x, 0], [x * 1.25, 14], [tx, ty], 12, { belly: 0.6, shaded: true });
      }
    },
    front: (b) => {
      cap(b, roundHairline(-15, -2), 28, 25);
      lock(b, [-16, -26], [-30, -18], [-29, 10], 11, { belly: 0.7 });
      lock(b, [-14, -28], [-22, -20], [-22, -3], 9, { belly: 0.5 });
      lock(b, [12, -28], [33, -22], [28, 16], 13, { belly: 0.8 });
      lock(b, [-2, -30], [27, -26], [23, 12], 13, { belly: 0.7 });
      lock(b, [-10, -30], [18, -26], [17, 5], 13, { belly: 0.7 });
      lock(b, [-15, -30], [6, -25], [9, -2], 12, { belly: 0.6 });
      lock(b, [-17, -29], [-6, -22], [-2, -8], 11, { belly: 0.5 });
      lock(b, [-4, -29], [-12, -36], [-20, -35], 7);
      lock(b, [4, -29], [10, -37], [18, -37], 7);
      shine(b, -25, -16, 14, 8);
    },
  },

  // Marias-chiquinhas onduladas, risca no meio e franjinha
  maria_chiquinha: {
    back: (b) => {
      cap(b, flatHairline(0), 27, 26);
      for (const s of [-1, 1]) {
        lock(b, [s * 26, -14], [s * 60, -10], [s * 40, 40], 18, { belly: 1, shaded: s > 0 });
        lock(b, [s * 26, -14], [s * 46, -8], [s * 50, 26], 14, { belly: 1 });
        lock(b, [s * 25, -13], [s * 38, 4], [s * 32, 32], 12, { belly: 1 });
        elastic(b, s * 31, -15);
      }
    },
    front: (b) => {
      cap(b, roundHairline(-16, -5), 27, 25);
      for (const s of [-1, 1]) {
        for (const x of [9, 16, 22]) strand(b, [s * 1, -29], [s * x, -14], s < 0 ? 'hi' : 'sh');
        lock(b, [s * 21, -18], [s * 27, -8], [s * 22, 8], 6, { belly: 0.8 });
        lock(b, [s * 6, -27], [s * 20, -22], [s * 19, -8], 10, { belly: 0.6 });
        lock(b, [s * 3, -27], [s * 10, -20], [s * 10, -9], 9, { belly: 0.6 });
      }
      lock(b, [0, -27], [-1, -18], [1, -9], 9, { belly: 0.6 });
      strand(b, [0, -30], [0, -25], 'dk');
      shine(b, -25, -19, -4, 4);
      shine(b, -25, 5, 17, 4);
    },
  },

  // Dreads torcidos até os ombros, alguns com miçangas
  dreads: {
    back: (b) => {
      cap(b, flatHairline(6), 28, 28);
      const rows = [[-12, 40], [12, 40], [-19, 46], [19, 46], [-26, 38], [26, 38]] as const;
      rows.forEach(([x, len], i) => dread(b, [x, -8], [x * 1.35, 12], [x * 1.3, len], i % 3 !== 1));
    },
    front: (b) => {
      cap(b, roundHairline(-16, -6), 28, 25);
      dread(b, [-16, -24], [-34, -14], [-31, 24], true);
      dread(b, [16, -24], [34, -14], [31, 26], false);
      dread(b, [-9, -27], [-27, -24], [-24, 6], false);
      dread(b, [9, -27], [27, -24], [25, 8], true);
      dread(b, [1, -29], [16, -27], [16, -9], false);
      dread(b, [-3, -29], [-15, -27], [-14, -9], false);
      dread(b, [-1, -29], [2, -22], [1, -12], false);
    },
  },

  // Calvo assumido: tufos nas laterais e três fios heroicos no topo
  calvo_lateral: {
    back: (b) => {
      for (const s of [-1, 1]) {
        for (const [x, y, r] of [[23, -6, 6], [25, 1, 6.4], [23, 8, 5.6]] as const) curl(b, s * x, y, r);
      }
    },
    front: (b) => {
      for (const s of [-1, 1]) {
        lock(b, [s * 22, -13], [s * 28, -7], [s * 23, 5], 7, { belly: 1, tip: 1.6 });
        lock(b, [s * 23, -9], [s * 30, -8], [s * 30, -15], 5);
      }
      for (const [x, tx, ty] of [[-2, -10, -37], [1, 2, -40], [4, 13, -36]] as const) {
        lock(b, [x, -25], [x, ty + 4], [tx, ty], 2.6, { tip: 0.8 });
      }
    },
  },

  // ===== Inspirados em anime: desenhos originais do jogo =====

  // Ventania: tudo soprado para um lado, como se o herói corresse contra o vento
  anime_goku: {
    back: (b) => {
      cap(b, flatHairline(4), 27, 26);
      for (const [y, tx, ty, w] of [[-20, 48, -30, 13], [-8, 53, -12, 14], [2, 46, 4, 12]] as const) {
        lock(b, [12, y], [32, y - 3], [tx, ty], w, { shaded: true });
      }
    },
    front: (b) => {
      cap(b, roundHairline(-15, -3), 27, 25);
      lock(b, [-23, -12], [-28, -4], [-20, 6], 7);
      lock(b, [20, -10], [30, 0], [36, 0], 9);
      lock(b, [14, -16], [32, -10], [46, -13], 13, { belly: 0.3 });
      lock(b, [6, -22], [28, -22], [47, -26], 14, { belly: 0.3 });
      lock(b, [-4, -26], [18, -36], [41, -39], 14, { belly: 0.3 });
      lock(b, [-14, -24], [2, -42], [27, -47], 13, { belly: 0.3 });
      lock(b, [-22, -16], [-20, -34], [6, -43], 12, { belly: 0.3 });
      lock(b, [-20, -22], [-14, -12], [2, -9], 10, { belly: 0.3 });
      lock(b, [-10, -26], [0, -15], [15, -10], 11, { belly: 0.3 });
      lock(b, [2, -26], [14, -17], [25, -8], 10, { belly: 0.3 });
      shine(b, -26, -16, 10, 5);
    },
  },

  // Ronin: coque alto amarrado, lateral batida e mechas soltas
  anime_sasuke: {
    back: (b) => {
      cap(b, flatHairline(2), 26, 26);
      b.p.ellipse(b.cx + 1, b.cy - 40, 11, 9, b.ramp.sh);
    },
    front: (b) => {
      cap(b, roundHairline(-18, -6), 26, 24);
      lock(b, [-8, -36], [-2, -51], [9, -43], 11, { belly: 1, tip: 2 });
      lock(b, [9, -36], [8, -47], [-5, -44], 9, { belly: 1, tip: 2 });
      b.p.rect(b.cx - 5, b.cy - 34, 13, 4, b.accent.base);
      b.p.hline(b.cx - 5, b.cx + 7, b.cy - 34, b.accent.hi);
      for (const x of [-22, -15, -7, 1, 9, 16, 22]) {
        strand(b, [x, -14 + Math.abs(x) * 0.3], [x * 0.2 + 1, -30], x < 2 ? 'hi' : 'sh');
        strand(b, [x + 2, -14 + Math.abs(x) * 0.3], [x * 0.2 + 2, -30], 'dk');
      }
      lock(b, [-8, -26], [-30, -20], [-25, 17], 8, { belly: 0.7 });
      lock(b, [-5, -26], [-17, -20], [-15, -2], 6, { belly: 0.5 });
      lock(b, [10, -26], [31, -18], [25, 12], 7, { belly: 0.7 });
    },
  },

  // Cometa: bagunçado e fofo, com um redemoinho no topo
  anime_naruto: {
    back: (b) => {
      cap(b, flatHairline(8), 29, 28);
      for (const [x, tx, ty] of [[-22, -34, 14], [-14, -22, 21], [14, 22, 21], [22, 34, 14]] as const) {
        lock(b, [x, -2], [x * 1.4, 8], [tx, ty], 12, { shaded: true });
      }
    },
    front: (b) => {
      cap(b, roundHairline(-15, -2), 29, 27, -6);
      for (const s of [-1, 1]) {
        lock(b, [s * 20, -14], [s * 34, -6], [s * 34, 8], 12, { belly: 0.4 });
        lock(b, [s * 18, -22], [s * 36, -22], [s * 37, -8], 13, { belly: 0.4 });
        lock(b, [s * 12, -28], [s * 30, -34], [s * 34, -22], 12, { belly: 0.4 });
        lock(b, [s * 22, -14], [s * 25, -4], [s * 21, 7], 8, { belly: 0.4 });
        lock(b, [s * 13, -26], [s * 19, -16], [s * 16, -6], 11, { belly: 0.4 });
      }
      lock(b, [6, -28], [9, -18], [6, -6], 11, { belly: 0.4 });
      lock(b, [-5, -28], [-7, -18], [-5, -9], 11, { belly: 0.4 });
      lock(b, [2, -31], [-10, -42], [-18, -37], 9);
      lock(b, [1, -31], [8, -45], [18, -40], 9);
      shine(b, -26, -18, 16, 8);
    },
  },

  // Boneca: bob reto com franja cheia e presilha
  anime_sakura: {
    back: (b) => {
      for (let y = -20; y <= 23; y += 1) {
        const half = Math.round(27 + Math.max(0, y + 8) * 0.14);
        b.p.hline(b.cx - half, b.cx + half, b.cy + y, y > 17 ? b.ramp.dk : b.ramp.sh);
      }
    },
    front: (b) => {
      cap(b, roundHairline(-10, -8), 28, 25);
      for (const s of [-1, 1]) {
        for (const [x, w] of [[29, 9], [24, 9]] as const) {
          lock(b, [s * (x - 11), -25], [s * (x + 6), -14], [s * (x - 1), 23], w, { belly: 1, tip: 3 });
        }
      }
      for (const x of [-17, 17, -10, 10, -3, 4]) {
        lock(b, [x * 0.7, -28], [x * 1.12, -20], [x * 1.05, -7], 8.6, { belly: 1, tip: 2.6 });
      }
      shine(b, -23, -21, 20, 8);
      // Presilha
      b.p.rect(b.cx + 17, b.cy - 15, 9, 4, b.accent.base);
      b.p.hline(b.cx + 17, b.cx + 25, b.cy - 15, b.accent.spec);
      b.p.hline(b.cx + 17, b.cx + 25, b.cy - 12, b.accent.dk);
    },
  },

  // Lobo: camadas repicadas até a nuca, com pontas viradas para fora
  anime_meliodas: {
    back: (b) => {
      cap(b, flatHairline(12), 28, 29);
      for (const s of [-1, 1]) {
        lock(b, [s * 8, 6], [s * 12, 24], [s * 6, 36], 13, { shaded: true });
        lock(b, [s * 16, 4], [s * 20, 26], [s * 26, 38], 14, { belly: 0.4, shaded: true });
        lock(b, [s * 22, -2], [s * 24, 20], [s * 39, 27], 13, { belly: 0.4 });
      }
    },
    front: (b) => {
      cap(b, (x) => -19 + Math.abs(x) * 0.66, 28, 26);
      for (const s of [-1, 1]) {
        lock(b, [s * 22, -8], [s * 25, 10], [s * 39, 13], 12, { belly: 0.5 });
        lock(b, [s * 20, -16], [s * 30, -4], [s * 41, -3], 12, { belly: 0.4 });
        lock(b, [s * 12, -26], [s * 30, -26], [s * 37, -17], 12, { belly: 0.4 });
        lock(b, [s * 5, -29], [s * 27, -26], [s * 23, 11], 11, { belly: 0.7 });
        lock(b, [s * 3, -29], [s * 15, -22], [s * 14, -5], 9, { belly: 0.6 });
      }
      lock(b, [1, -29], [6, -20], [3, -11], 7, { belly: 0.5 });
      shine(b, -25, -20, -4, 4);
      shine(b, -25, 6, 18, 4);
    },
  },
};

type CurlTone = 'lit' | 'mid' | 'dark';

/** Cacho: bolinha com uma voltinha clara em cima e sombra embaixo. */
function curl(b: HairBrush, x: number, y: number, r: number, tone: CurlTone = 'mid') {
  const { p, ramp, cx, cy } = b;
  const [arc, body, under] = {
    lit: [ramp.spec, ramp.hi, ramp.base],
    mid: [ramp.hi, ramp.base, ramp.sh],
    dark: [ramp.base, ramp.sh, ramp.dk],
  }[tone] as [string, string, string];
  p.ellipse(cx + x, cy + y, r, r, ramp.dk);
  p.ellipse(cx + x, cy + y, r - 0.9, r - 0.9, under);
  p.ellipse(cx + x - 0.5, cy + y - 0.7, r - 1.7, r - 1.9, body);
  for (let a = 190; a <= 320; a += 15) {
    const rad = (a * Math.PI) / 180;
    p.px(cx + x + Math.cos(rad) * (r - 2.2), cy + y + Math.sin(rad) * (r - 2.2), arc);
  }
}

/** Volume redondo coberto de cachos, mais claros no alto à esquerda. */
function afro(
  b: HairBrush,
  top: number,
  rx: number,
  ry: number,
  hairline: (x: number) => number = () => 99,
) {
  const inside = (x: number, y: number, pad: number) =>
    (x / (rx - pad)) ** 2 + ((y - top) / (ry - pad)) ** 2 <= 1;

  for (let y = top - ry; y <= top + ry; y += 1) {
    for (let x = -rx; x <= rx; x += 1) {
      if (inside(x, y, 3) && y <= hairline(x)) b.p.px(b.cx + x, b.cy + y, b.ramp.sh);
    }
  }
  let i = 0;
  for (let a = 0; a < 360; a += 15) {
    const rad = (a * Math.PI) / 180;
    const x = Math.cos(rad) * (rx - 4);
    const y = top + Math.sin(rad) * (ry - 4);
    if (y < hairline(x) - 3) curl(b, x, y, 5.4, a > 160 && a < 290 ? 'mid' : 'dark');
  }
  for (let y = top + ry - 4; y >= top - ry; y -= 6) {
    const offset = Math.round((y - top) / 6) % 2 ? 4 : 0;
    for (let x = -rx; x <= rx; x += 8) {
      i += 1;
      const px = x + offset + (noise(i) - 0.5) * 3;
      const py = y + (noise(i + 90) - 0.5) * 3;
      if (!inside(px, py, 4) || py > hairline(px) - 3) continue;
      const lit = (-px / rx) * 0.6 - ((py - top) / ry) * 0.7;
      curl(b, px, py, 4.6 + noise(i + 40), lit > 0.25 ? 'lit' : lit < -0.35 ? 'dark' : 'mid');
    }
  }
}

function styleOf(id: string): HairStyle | null {
  if (id === 'careca') return null;
  return STYLES[id] ?? STYLES.curto_classico!;
}

/** Centro da cabeça na camada em cache: folga para os cabelos altos e largos. */
const LAYER_HEAD = { x: 96, y: 72 };
const LAYER_SIZE = { width: 192, height: 144 };
const MAX_CACHED_LAYERS = 48;
const LAYER_CACHE = new Map<string, PixelPainter>();

/**
 * O cabelo não depende da pose, só da posição da cabeça. Cada camada é pintada uma vez por
 * estilo/cor e depois apenas copiada, o que mantém as trocas de pose nas lutas leves.
 */
function hairLayer(
  layer: 'back' | 'front',
  hairStyle: string,
  ramp: ColorRamp5,
  accent: ColorRamp5,
): PixelPainter | null {
  const paint = styleOf(hairStyle)?.[layer];
  if (!paint) return null;
  const key = [layer, hairStyle, ramp.base, accent.base].join('|');
  const cached = LAYER_CACHE.get(key);
  if (cached) return cached;

  const p = new PixelPainter(LAYER_SIZE.width, LAYER_SIZE.height);
  paint({ p, ramp, accent, cx: LAYER_HEAD.x, cy: LAYER_HEAD.y });
  if (LAYER_CACHE.size >= MAX_CACHED_LAYERS) LAYER_CACHE.clear();
  LAYER_CACHE.set(key, p);
  return p;
}

export function drawHairBack192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  hairStyle: string,
  ramp: ColorRamp5,
  accent: ColorRamp5,
): void {
  hairLayer('back', hairStyle, ramp, accent)?.compositeOnto(
    p,
    sk.head.x - LAYER_HEAD.x,
    sk.head.y - LAYER_HEAD.y,
  );
}

export function drawHairFront192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  hairStyle: string,
  ramp: ColorRamp5,
  accent: ColorRamp5,
): void {
  hairLayer('front', hairStyle, ramp, accent)?.compositeOnto(
    p,
    sk.head.x - LAYER_HEAD.x,
    sk.head.y - LAYER_HEAD.y,
  );
}

/** Brilho no couro cabeludo de quem não tem cabelo no topo (vai sem contorno, direto na pele). */
export function drawScalpShine192(p: PixelPainter, sk: HeroSkeleton192, hairStyle: string): void {
  if (hairStyle !== 'careca' && hairStyle !== 'calvo_lateral') return;
  p.ellipse(sk.head.x - 9, sk.head.y - 19, 5.4, 2.4, '#ffffff');
  p.ellipse(sk.head.x - 1, sk.head.y - 21, 1.6, 1.2, '#ffffff');
}

/** Rampa própria do cabelo: brilho frio nos escuros e quente nos claros, sem tom oliva. */
export function buildHairRamp(hex: string): ColorRamp5 {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  const luma = (rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11) / 255;
  const light = luma < 0.25 ? [160, 190, 245] : [255, 246, 214];
  const dark = [26, 12, 48];
  const mix = (to: readonly number[], amount: number) =>
    `#${rgb
      .map((v, i) => Math.round(v + (to[i]! - v) * amount).toString(16).padStart(2, '0'))
      .join('')}`;
  return {
    spec: mix(light, luma < 0.25 ? 0.72 : 0.68),
    hi: mix(light, luma < 0.25 ? 0.42 : 0.34),
    base: hex,
    sh: mix(dark, 0.36),
    dk: mix(dark, 0.68),
  };
}
