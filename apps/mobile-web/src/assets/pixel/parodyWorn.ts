import { FABRIC, ramp } from './fabric';
import { band, strapTone, type BeltFrame } from './beltSprites';
import { COPPER, NIGHT } from './parodySuits';
import { PIXEL_INK, buildColorRamp5, type PixelPainter, type Point2D } from './pixelPainter';
import { boxRelief, discRelief, polyRelief, relief, strokeRelief, tint, toPoints, type Pt } from './reliefKit';
import { drawLimb, drawLock } from './spriteShapes';
import type { BootCuff, FootPoint } from './wornItemPixelSprites';

/** Paródias heroicas vestidas (192×256): cabeças, capas, cintos, armas e botas da migration 011. */

export const TIN = ramp('#fff3a8', '#ffdf4d', '#f0b81c', '#b57a12', '#6b430f');
export const FUR = ramp('#e8c7a4', '#a97a5a', '#7a5240', '#54362f', '#352224');
export const IRON = ramp('#b9c2d3', '#7b869d', '#525c74', '#363e55', '#222839');
export const OLIVE = buildColorRamp5('#4f8a3a');
const STEEL = FABRIC.steel;
const GOLD = FABRIC.yellow;
const RED = FABRIC.red;
const WHITE = FABRIC.white;

const pt = (q: Point2D): Pt => [q.x, q.y];

function feather(p: PixelPainter, from: Pt, control: Pt, to: Pt, width: number, tone = WHITE) {
  drawLock(p, { x: from[0], y: from[1] }, { x: control[0], y: control[1] }, { x: to[0], y: to[1] }, width, tone, {
    belly: 0.9,
    tip: 1.6,
  });
}

/* ===================== Cabeça ===================== */

export const PARODY_HEADS: Readonly<Record<string, (p: PixelPainter, cx: number, cy: number) => void>> = {
  // Lata de azeite virada: bico em cima, rótulo e visor brilhando
  head_capacete_lata_repulsora: (p, cx, cy) => {
    boxRelief(p, RED, cx + 8, cy - 47, 10, 9, { depth: 2, gloss: true });
    p.shadedCylinder25D(cx, cy - 34, 28, 6, 42, TIN, STEEL.base);
    p.ellipse(cx - 1, cy - 34, 23, 4, STEEL.hi);
    p.ellipse(cx, cy - 33.5, 20, 3, STEEL.sh);
    boxRelief(p, RED, cx + 9, cy - 42, 8, 8, { depth: 2, gloss: true });
    // Rótulo com azeitona
    tint(p, cx - 28, cy - 24, 57, 14, (x, y, c) => {
      const curve = Math.round(5 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 28) ** 2)));
      if (y < cy - 25 + curve || y > cy - 15 + curve) return null;
      return c === TIN.dk || c === TIN.sh ? OLIVE.sh : c === TIN.hi || c === TIN.spec ? OLIVE.hi : OLIVE.base;
    });
    p.ellipse(cx - 7, cy - 15, 4, 3, '#a3d977');
    p.px(cx - 6, cy - 15, RED.base);
    p.hline(cx, cx + 12, cy - 16, WHITE.spec);
    p.hline(cx, cx + 8, cy - 13, WHITE.spec);
    // Visor repulsor
    relief(p, IRON, (m) => m.rect(cx - 21, cy - 7, 43, 14, '#fff'), { depth: 2, gloss: true });
    p.rect(cx - 18, cy - 4, 37, 8, '#b45309');
    for (const s of [-1, 1]) {
      p.rect(cx + s * 10 - 6, cy - 3, 13, 6, '#fb923c');
      p.rect(cx + s * 10 - 4, cy - 2, 9, 4, '#fff7c2');
    }
    for (const x of [-24, 24]) p.ellipse(cx + x, cy + 8, 1.6, 1.6, TIN.spec);
    // Boca da lata cortada em ziguezague
    for (let x = -26; x <= 26; x += 1) {
      const curve = Math.round(6 * Math.sqrt(Math.max(0, 1 - (x / 28) ** 2)));
      if (Math.abs((((x % 8) + 8) % 8) - 4) > 2) p.vline(cx + x, cy + 7 + curve, cy + 15, null);
    }
  },

  // Capuz felpudo com orelhões, focinho na testa e o rosto do herói à mostra
  head_capuz_morcego_beco: (p, cx, cy) => {
    for (const s of [-1, 1]) {
      const at = (x: number, y: number): Pt => [cx + s * x, cy + y];
      polyRelief(p, FUR, [at(7, -28), at(16, -52), at(27, -58), at(33, -44), at(29, -14)], { depth: 3 });
      polyRelief(p, FABRIC.pink, [at(14, -30), at(19, -47), at(26, -51), at(29, -42), at(26, -22)], { depth: 2 });
      p.line(...at(20, -28), ...at(24, -44), FABRIC.pink.sh, 0);
    }
    relief(
      p,
      FUR,
      (m) => {
        m.ellipse(cx, cy - 4, 30, 30, '#fff');
        m.rect(cx - 25, cy + 8, 51, 18, '#fff');
        m.ellipse(cx, cy + 9, 19.4, 19, null);
        m.rect(cx - 16, cy + 18, 33, 12, null);
      },
      { depth: 4 },
    );
    // Pelo arrepiado
    tint(p, cx - 32, cy - 34, 65, 62, (x, y, c) =>
      c === FUR.base && (x * 5 + y * 3) % 17 === 0 ? FUR.hi : c === FUR.base && (x * 3 + y * 7) % 19 === 0 ? FUR.sh : null,
    );
    // Carinha sonolenta na testa
    for (const s of [-1, 1]) {
      p.line(cx + s * 13, cy - 19, cx + s * 6, cy - 17, PIXEL_INK, 1);
      p.px(cx + s * 13, cy - 16, FUR.dk);
    }
    p.ellipse(cx, cy - 15, 4, 2.6, FABRIC.pink.sh);
    p.ellipse(cx, cy - 15.6, 3, 1.8, FABRIC.pink.hi);
    for (const x of [-3, 3]) p.vline(cx + x, cy - 12, cy - 10, '#ffffff');
  },

  // Casco azul-petróleo de entrega, viseira erguida e asas de pombo
  head_capacete_alado_motoboy: (p, cx, cy) => {
    const pigeon = ramp('#ffffff', '#f1f5fb', '#cfd8e6', '#97a4bb', '#5d6881');
    for (const s of [-1, 1]) {
      const at = (x: number, y: number): Pt => [cx + s * x, cy + y];
      feather(p, at(26, -8), at(42, -22), at(50, -42), 11, pigeon);
      feather(p, at(26, -4), at(44, -14), at(55, -28), 11, pigeon);
      feather(p, at(26, 1), at(42, -4), at(53, -13), 10, pigeon);
      feather(p, at(25, 5), at(36, 4), at(45, 0), 8, pigeon);
      for (const [x, y] of [[50, -40], [55, -27], [53, -12]] as const) p.ellipse(...at(x - 1, y + 1), 1.6, 1.6, pigeon.dk);
    }
    const shell = FABRIC.teal;
    relief(
      p,
      shell,
      (m) => {
        m.ellipse(cx, cy - 6, 31, 28, '#fff');
        m.rect(cx - 29, cy - 6, 59, 18, '#fff');
        m.ellipse(cx, cy + 6, 21, 20, null);
        m.rect(cx - 20, cy + 6, 41, 20, null);
      },
      { depth: 5, gloss: true },
    );
    // Listra refletiva e selo da entrega
    p.rect(cx - 4, cy - 34, 9, 14, WHITE.base);
    p.vline(cx - 4, cy - 34, cy - 21, WHITE.spec);
    p.vline(cx + 4, cy - 33, cy - 21, WHITE.sh);
    p.poly(toPoints([[cx + 1, cy - 33], [cx - 3, cy - 26], [cx, cy - 26], [cx - 1, cy - 21], [cx + 4, cy - 28], [cx + 1, cy - 28]]), RED.base);
    // Viseira erguida
    polyRelief(p, FABRIC.blue, [[cx - 25, cy - 17], [cx, cy - 22], [cx + 25, cy - 17], [cx + 23, cy - 9], [cx, cy - 13], [cx - 23, cy - 9]], { depth: 2, gloss: true });
    p.line(cx - 16, cy - 16, cx - 11, cy - 12, '#ffffff', 0);
    for (const s of [-1, 1]) discRelief(p, GOLD, cx + s * 27, cy - 5, 4.4, 4.4, { depth: 1, gloss: true });
    // Tira do queixo
    p.line(cx - 22, cy + 12, cx, cy + 27, IRON.sh, 1);
    p.line(cx + 22, cy + 12, cx, cy + 27, IRON.sh, 1);
    boxRelief(p, GOLD, cx - 4, cy + 24, 9, 6, { depth: 1, gloss: true });
  },
};

/* ===================== Capas ===================== */

interface CapeFrame {
  p: PixelPainter;
  cx: number;
  topY: number;
  botY: number;
}

export const PARODY_CAPES: Readonly<Record<string, (frame: CapeFrame) => void>> = {
  // Gomos de guarda-chuva com varetas, barra em arcos e ponteiras
  cape_guarda_chuva_recortado: ({ p, cx, topY, botY }) => {
    const top = [-27, -16, -5, 5, 16, 27];
    const bottom = [-58, -37, -12, 12, 37, 58];
    for (let i = 0; i < 5; i += 1) {
      const r = i % 2 ? FABRIC.purple : NIGHT;
      const [a, b] = [bottom[i]!, bottom[i + 1]!];
      const arc: Pt[] = Array.from({ length: 9 }, (_, k) => {
        const t = 1 - k / 8;
        return [cx + a + (b - a) * t, botY - Math.sin(t * Math.PI) * 13];
      });
      const tone = i === 0 ? r.sh : i > 3 ? r.dk : i === 1 ? r.base : r.sh;
      p.poly(toPoints([[cx + top[i]!, topY], [cx + top[i + 1]!, topY], ...arc]), tone);
      // Reflexo de náilon molhado
      const mid = (a + b) / 2;
      p.line(cx + (top[i]! + top[i + 1]!) / 2, topY + 26, cx + mid * 0.86, botY - 34, r.hi, 1);
    }
    top.forEach((x, i) => {
      p.line(cx + x, topY, cx + bottom[i]!, botY, STEEL.sh, 0);
      p.line(cx + x + 1, topY, cx + bottom[i]! + 1, botY, STEEL.hi, 0);
      p.ellipse(cx + bottom[i]!, botY, 2.6, 2.6, STEEL.base);
      p.px(cx + bottom[i]! - 1, botY - 1, '#ffffff');
    });
  },

  // Cortina de veludo com varão, argolas e franja dourada
  cape_cortina_sala: ({ p, cx, topY, botY }) => {
    for (let y = topY + 2; y <= botY - 6; y += 1) {
      const t = (y - topY) / (botY - topY);
      const half = 28 + 24 * t ** 0.8;
      for (let x = -Math.round(half); x <= half; x += 1) {
        const fold = Math.sin((x / half) * 15 + Math.sin(t * 3) * 0.6);
        const tone = fold > 0.72 ? RED.hi : fold > -0.1 ? RED.base : fold > -0.7 ? RED.sh : RED.dk;
        p.px(cx + x, y, tone);
      }
    }
    // Barrado e franja
    for (let x = -52; x <= 52; x += 1) {
      const y = botY - 7;
      if (!p.get(cx + x, y)) continue;
      p.vline(cx + x, y - 5, y, x % 6 === 0 ? GOLD.sh : GOLD.base);
      p.px(cx + x, y - 5, GOLD.spec);
      if ((x + 60) % 3 !== 0) p.vline(cx + x, y + 1, y + 6 + ((x + 60) % 2), x % 2 ? GOLD.hi : GOLD.sh);
    }
    // Varão atravessado nos ombros
    boxRelief(p, FABRIC.leather, cx - 42, topY - 2, 85, 5, { depth: 1, gloss: true });
    for (const s of [-1, 1]) discRelief(p, GOLD, cx + s * 43, topY, 4, 4, { depth: 1, gloss: true });
    for (const x of [-34, -27, 27, 34]) {
      discRelief(p, GOLD, cx + x, topY + 1, 3, 4, { depth: 1 });
      p.px(cx + x, topY + 1, FABRIC.leather.dk);
    }
  },
};

/* ===================== Cintos ===================== */

export const PARODY_BELTS: Readonly<Record<string, (frame: BeltFrame) => void>> = {
  // Bolsos de lona amarela, benjamim, lâmpada e fita isolante
  belt_utilidades_gambiarreiro: (f) => {
    band(f, 9, (_x, row, u) => strapTone(IRON, row, u, 9));
    const { p, cx, top } = f;
    for (const x of [-23, -13, 13, 22]) {
      const w = 9;
      boxRelief(p, GOLD, cx + x - 4, top - 1 + (Math.abs(x) < 20 ? 2 : 0), w, 14, { depth: 1 });
      const y = top + (Math.abs(x) < 20 ? 5 : 3);
      p.hline(cx + x - 4, cx + x + 4, y, GOLD.dk);
      p.rect(cx + x - 1, y - 1, 3, 3, IRON.sh);
    }
    // Remendo de fita isolante num dos bolsos
    p.line(cx - 26, top + 9, cx - 20, top + 6, PIXEL_INK, 0);
    // Benjamim de tomada no lugar da fivela
    boxRelief(p, WHITE, cx - 7, top + 1, 15, 13, { depth: 1, gloss: true });
    for (const [x, y] of [[-4, 4], [0, 5], [4, 4], [-4, 9], [0, 10], [4, 9]] as const) p.rect(cx + x, top + y, 2, 2, IRON.dk);
    // Lâmpada pendurada
    p.line(cx + 6, top + 13, cx + 9, top + 17, IRON.dk, 0);
    discRelief(p, GOLD, cx + 9, top + 20, 4, 4, { depth: 1, gloss: true });
  },

  // Cano PVC marrom a tiracolo na cintura com desentupidores para fora
  belt_aljava_pvc: (f) => {
    band(f, 8, (_x, row, u) => strapTone(FABRIC.leather, row, u, 8));
    const { p, cx, top } = f;
    const tubes: readonly (readonly [number, number])[] = [[15, -13], [21, -16], [27, -11]];
    for (const [x, y] of tubes) {
      strokeRelief(p, FABRIC.leather, [[cx + x - 3, top + 8], [cx + x, top + y + 5]], 1.5);
      polyRelief(p, RED, [[cx + x - 2, top + y], [cx + x + 2, top + y], [cx + x + 5, top + y + 6], [cx + x - 5, top + y + 6]], { depth: 1, gloss: true });
    }
    relief(p, COPPER, (m) => m.capsule(cx + 19, top, cx + 15, top + 21, 7, 6.4, '#fff'), { depth: 2, gloss: true });
    p.line(cx + 12, top + 3, cx + 25, top + 6, COPPER.dk, 1);
    p.line(cx + 10, top + 16, cx + 21, top + 18, COPPER.dk, 1);
    p.rect(cx + 15, top + 8, 5, 5, WHITE.base);
    p.hline(cx + 16, cx + 18, top + 10, IRON.base);
    // Fivela de registro hidráulico
    discRelief(p, RED, cx - 3, top + 4, 7, 7, { depth: 2, gloss: true });
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3;
      p.ellipse(cx - 3 + Math.cos(a) * 4.4, top + 4 + Math.sin(a) * 4.4, 1.4, 1.4, RED.dk);
    }
    p.ellipse(cx - 3, top + 4, 2, 2, STEEL.spec);
  },
};

/* ===================== Armas ===================== */

export interface WeaponFrame {
  p: PixelPainter;
  hand: Point2D;
  start: Point2D;
  end: Point2D;
  /** Direção do cabo, do pé para a ponta. */
  dir: Point2D;
  /** Perpendicular ao cabo, apontando para longe do corpo. */
  out: Point2D;
  /** Mão que puxa a corda do arco, quando a pose tem uma. */
  pull?: Point2D | undefined;
}

/** Desentupidor: a "ponta" da flecha e o enfeite da aljava. */
function plungerTip(p: PixelPainter, tip: Point2D, d: Point2D) {
  const n = { x: -d.y, y: d.x };
  const at = (along: number, side: number): Pt => [tip.x + d.x * along + n.x * side, tip.y + d.y * along + n.y * side];
  polyRelief(p, RED, [at(-9, -3), at(-9, 3), at(-3, 5.4), at(0, 8), at(0, -8), at(-3, -5.4)], { depth: 2, gloss: true });
}

export const PARODY_WEAPONS: Readonly<Record<string, (frame: WeaponFrame) => void>> = {
  // Calota cromada com raios, porcas e estrela de cubo
  weapon_calota_caminhao: ({ p, hand, dir }) => {
    // Escudo preso no antebraço: a mão fica escondida atrás dele
    const cx = hand.x + dir.x * 5;
    const cy = hand.y + dir.y * 5;
    discRelief(p, IRON, cx, cy, 25, 25, { depth: 2 });
    discRelief(p, STEEL, cx, cy, 23, 23, { depth: 4, gloss: true });
    p.ellipse(cx, cy, 17, 17, IRON.sh);
    for (let i = 0; i < 10; i += 1) {
      const a = (i * Math.PI) / 5;
      const lit = Math.cos(a + 2.4) > 0;
      p.capsule(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 2, 3, lit ? STEEL.spec : STEEL.base);
    }
    discRelief(p, STEEL, cx, cy, 10, 10, { depth: 2, gloss: true });
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      p.ellipse(cx + Math.cos(a) * 6.6, cy + Math.sin(a) * 6.6, 1.8, 1.8, IRON.sh);
    }
    discRelief(p, TIN, cx, cy, 3.6, 3.6, { depth: 1, gloss: true });
    // Amassado e adesivo de para-choque
    p.line(cx + 12, cy - 17, cx + 17, cy - 11, STEEL.dk, 0);
    p.line(cx - 17, cy - 11, cx - 10, cy - 18, '#ffffff', 1);
  },

  // Cabo de vassoura vergado, elástico de varal e flecha desentupidor
  weapon_arco_desentupidor: ({ p, hand, dir, out, pull }) => {
    const wood = buildColorRamp5('#b8702c');
    const at = (along: number, side: number): Point2D => ({
      x: hand.x + dir.x * along + out.x * side,
      y: hand.y + dir.y * along + out.y * side,
    });
    const limb: Pt[] = Array.from({ length: 13 }, (_, i) => {
      const t = i / 6 - 1;
      return pt(at(t * 42, 3 - 17 * t * t));
    });
    const [low, high] = [at(-42, -14), at(42, -14)];
    const nock = pull ?? at(0, -14);
    p.line(low.x, low.y, nock.x, nock.y, '#f8fafc', 0);
    p.line(nock.x, nock.y, high.x, high.y, '#f8fafc', 0);
    strokeRelief(p, wood, limb, 3);
    for (const t of [-34, -20, 20, 34]) {
      const q = at(t, 3 - 17 * (t / 42) ** 2);
      p.ellipse(q.x, q.y, 3.4, 3.4, t % 34 ? FABRIC.teal.base : IRON.base);
    }
    // Flecha saindo da corda para fora
    const tip = at(4, 25);
    const tail = { x: nock.x + (pull ? 0 : dir.x * 4), y: nock.y + (pull ? 0 : dir.y * 4) };
    const len = Math.hypot(tip.x - tail.x, tip.y - tail.y) || 1;
    const d = { x: (tip.x - tail.x) / len, y: (tip.y - tail.y) / len };
    strokeRelief(p, FABRIC.leather, [pt(tail), pt(tip)], 1.6);
    plungerTip(p, tip, d);
  },

  // Marreta de aço com fita zebrada e faíscas
  weapon_marreta_trovejante: ({ p, start, end, dir }) => {
    const wood = buildColorRamp5('#b8702c');
    strokeRelief(p, wood, [pt(start), pt(end)], 3.8);
    const n = { x: -dir.y, y: dir.x };
    const at = (along: number, side: number): Pt => [
      end.x + dir.x * along + n.x * side,
      end.y + dir.y * along + n.y * side,
    ];
    // Fita zebrada no cabo
    for (let k = 0; k < 5; k += 1) {
      const a = -20 - k * 4;
      p.line(...at(a, -4), ...at(a - 3, 4), k % 2 ? PIXEL_INK : GOLD.base, 1);
    }
    polyRelief(p, IRON, [at(-8, -19), at(10, -19), at(10, 19), at(-8, 19)], { depth: 4, gloss: true });
    for (const s of [-1, 1]) {
      polyRelief(p, STEEL, [at(-10, s * 17), at(12, s * 17), at(10, s * 22), at(-8, s * 22)], { depth: 1, gloss: true });
    }
    polyRelief(p, GOLD, [at(-6, -4), at(8, -4), at(8, 4), at(-6, 4)], { depth: 1 });
    p.poly(toPoints([at(7, 2), at(0, -3), at(1, 0), at(-5, 0), at(1, 3), at(1, 1)]), RED.base);
    // Faíscas elétricas
    const bolt = (a: Pt, b: Pt, c: Pt, d: Pt) => {
      p.line(...a, ...b, '#67e8f9', 1);
      p.line(...b, ...c, '#e0fbff', 1);
      p.line(...c, ...d, '#67e8f9', 0);
    };
    bolt(at(12, -12), at(18, -8), at(15, -4), at(22, 0));
    bolt(at(-12, 16), at(-17, 20), at(-14, 23), at(-21, 24));
  },
};

/* ===================== Botas ===================== */

function sole(p: PixelPainter, at: FootPoint, down: number, height: number, hi: string, base: string) {
  for (let i = 0; i < height; i += 1) p.hline(at(-10, 0).x, at(15.6, 0).x, at(0, down + i).y, i === 0 ? hi : base);
}

export const PARODY_BOOTS: Readonly<Record<string, (p: PixelPainter, at: FootPoint) => void>> = {
  // Ferro fundido com frestas em brasa, grelha na frente e labareda no cano
  boots_propulsoras_churrasqueira: (p, at) => {
    drawLimb(p, [at(0, -17), at(0.6, 1)], 12.6, 10, IRON, null);
    drawLimb(p, [at(-2, 4), at(9, 4.6)], 7.8, 6.8, IRON);
    // Frestas em brasa, curvadas em volta do cano
    for (const down of [-9, -4]) {
      for (let out = -7; out <= 7; out += 1) {
        const q = at(out, down);
        const y = q.y + Math.round(2 * Math.sqrt(1 - (out / 8) ** 2));
        p.px(q.x, y, '#7c1d12');
        p.px(q.x, y + 1, '#ff8a1f');
        if (Math.abs(out) < 5) p.px(q.x, y + 2, '#ffe45c');
      }
    }
    // Biqueira de grelha
    for (const out of [3, 6, 9, 12]) p.vline(at(out, 0).x, at(0, 1).y, at(0, 8).y, out % 2 ? '#ff8a1f' : IRON.dk);
    sole(p, at, 9, 5, STEEL.hi, IRON.sh);
  },

  // Galocha vermelha lustrosa de cano alto, com escapamento e listra de corrida
  boots_supersonicas_vermelhas: (p, at) => {
    // Escapamento cromado por fora
    strokeRelief(p, STEEL, [pt(at(13, -17)), pt(at(13, -4))], 2.6, { gloss: true });
    const pipe = at(13, -20);
    p.ellipse(pipe.x, pipe.y, 3, 2, PIXEL_INK);
    drawLimb(p, [at(0, -21), at(0.4, 1)], 12, 9.6, RED, null);
    drawLimb(p, [at(-2, 4), at(9.4, 4.4)], 8, 7, RED, null);
    // Listra branca e brilho de borracha
    p.poly([at(-11, -11), at(11, -15), at(10, -10), at(-10, -6)], WHITE.base);
    p.poly([at(-9, -4), at(9, -8), at(9, -6), at(-9, -2)], GOLD.base);
    p.line(at(-6, -17).x, at(0, -17).y, at(-6, -13).x, at(0, -13).y, RED.spec, 0);
    p.ellipse(at(8, 0).x, at(0, 1).y, 2.6, 1.4, RED.spec);
    sole(p, at, 9, 5, GOLD.spec, GOLD.sh);
    for (const out of [-7, -2, 3, 8, 13]) p.vline(at(out, 0).x, at(0, 11).y, at(0, 13).y, GOLD.dk);
  },
};

/* ===================== Bocas de cano ===================== */

type FlameTip = readonly [out: number, height: number, width: number];

/** Labaredas pontudas nascendo da boca do cano; `bow` curva a base para a frente ou para trás. */
function fireRing(p: PixelPainter, at: FootPoint, top: number, rx: number, bow: number, tips: readonly FlameTip[]) {
  for (let out = -rx; out <= rx; out += 1) {
    let h = 0;
    for (const [c, height, w] of tips) h = Math.max(h, height * (1 - Math.min(1, Math.abs(out - c) / w)) ** 0.8);
    if (h < 1) continue;
    const base = at(0, top).y + Math.round(bow * Math.sqrt(1 - (out / rx) ** 2));
    for (let k = 0; k <= h; k += 1) {
      const t = k / h;
      const tone = t < 0.34 ? GOLD.hi : t < 0.52 ? GOLD.base : t < 0.8 ? FABRIC.orange.base : RED.base;
      // A chama ondula conforme sobe e segue a inclinação da canela
      p.px(at(out, top - k).x + Math.round(Math.sin(k * 0.45 + out * 0.2) * 1.1), base - k, tone);
    }
  }
}

export const PARODY_CUFFS: Readonly<Record<string, BootCuff>> = {
  // O fogo sobe de dentro do cano e abraça a canela; na frente só escapam línguas baixas
  boots_propulsoras_churrasqueira: {
    top: -21,
    rx: 14,
    ry: 4,
    tone: STEEL,
    rim: 4,
    behind: (p, at) =>
      fireRing(p, at, -21, 15, -3, [[-13, 17, 5], [-7, 26, 6], [0, 20, 6], [7, 24, 6], [13, 18, 5]]),
    front: (p, at) => fireRing(p, at, -21, 14, 4, [[-11, 9, 4], [-4, 6, 4], [3, 8, 4], [10, 10, 4.5]]),
  },
  boots_supersonicas_vermelhas: { top: -25, rx: 13, ry: 4, tone: WHITE, rim: 5 },
};
