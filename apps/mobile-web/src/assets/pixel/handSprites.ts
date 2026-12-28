import { PIXEL_INK, PixelPainter, type ColorRamp5, type Point2D } from './pixelPainter';
import { drawLimb } from './spriteShapes';
import type { HandPose, HeroSkeleton192, WeaponGrip } from './heroPixelSprites';

/**
 * Mãos e pés do herói (192×256), montados peça a peça: palma, quatro dedos e polegar.
 *
 * Coordenadas locais da mão: `a` avança do pulso para a ponta dos dedos; `c` positivo é o
 * lado do polegar. Tudo é medido em pixels da grade e escalado por `scale`.
 */

type Vec = readonly [a: number, c: number];

interface HandFrame {
  at: (a: number, c: number) => Point2D;
  scale: number;
}

function handFrame(elbow: Point2D, wrist: Point2D, thumbSide: 1 | -1, scale: number): HandFrame {
  const len = Math.hypot(wrist.x - elbow.x, wrist.y - elbow.y) || 1;
  const ux = (wrist.x - elbow.x) / len;
  const uy = (wrist.y - elbow.y) / len;
  const nx = -uy * thumbSide;
  const ny = ux * thumbSide;
  return {
    scale,
    at: (a, c) => ({
      x: wrist.x + (ux * a + nx * c) * scale,
      y: wrist.y + (uy * a + ny * c) * scale,
    }),
  };
}

function limb(
  p: PixelPainter,
  f: HandFrame,
  path: readonly Vec[],
  r0: number,
  r1: number,
  skin: ColorRamp5,
  merge = false,
) {
  drawLimb(
    p,
    path.map(([a, c]) => f.at(a, c)),
    r0 * f.scale,
    r1 * f.scale,
    skin,
    merge ? null : skin.dk,
  );
}

function fistFront(p: PixelPainter, f: HandFrame, skin: ColorRamp5) {
  limb(p, f, [[1, 0], [9, 0]], 7.2, 9, skin, true);
  // Quatro dedos dobrados, do mindinho ao indicador; o médio é o nó mais alto
  const knuckles = [12.6, 14.4, 15, 14];
  knuckles.forEach((top, i) => {
    const c = -6.9 + i * 4.6;
    limb(p, f, [[top, c], [7, c]], 2.8, 2.6, skin);
  });
  // Polegar travado por cima dos dedos
  limb(p, f, [[0.5, 7.4], [4.6, 6.4], [5.6, -1.6]], 3, 2.6, skin);
}

function fistSide(p: PixelPainter, f: HandFrame, skin: ColorRamp5) {
  limb(p, f, [[0, 0], [7.5, -0.8]], 6.8, 7.8, skin, true);
  limb(p, f, [[13.6, -5.4], [15, -1]], 2.8, 2.7, skin);
  // Indicador enrolado visto de lado
  limb(p, f, [[11.4, -5.6], [13, 1.6], [8.4, 5.4]], 3.2, 2.7, skin);
  // Polegar apoiado sobre o indicador
  limb(p, f, [[0.8, 4.2], [6, 3.6], [11, 0.4]], 2.9, 2.4, skin);
}

function flatFingers(p: PixelPainter, f: HandFrame, skin: ColorRamp5) {
  // Dorso da mão com os quatro dedos apoiados numa superfície
  limb(p, f, [[0, 0], [6.5, 0]], 6.6, 7.4, skin, true);
  const reach = [14.6, 17.4, 18, 16];
  reach.forEach((tip, i) => {
    const c = -5.9 + i * 3.95;
    limb(p, f, [[8, c], [tip - 4, c * 0.96], [tip, c * 0.86 - 1.4]], 2.5, 2.1, skin);
  });
}

function openPalm(p: PixelPainter, f: HandFrame, skin: ColorRamp5) {
  limb(p, f, [[1, 0], [7.4, 0]], 6.8, 7.8, skin, true);
  limb(p, f, [[9, -6.2], [13, -9], [16.4, -11.4]], 2.4, 1.8, skin, true);
  limb(p, f, [[11, -2.7], [16.6, -4.2], [21, -5.4]], 2.5, 1.9, skin, true);
  limb(p, f, [[11.6, 1.4], [18, 1.8], [23, 2]], 2.6, 1.9, skin, true);
  limb(p, f, [[10.4, 5.3], [16, 7.6], [20.6, 9.2]], 2.5, 1.9, skin, true);
  limb(p, f, [[1.6, 5.4], [6.4, 10.6], [10.6, 13.6]], 3, 2.2, skin, true);
  palmCreases(p, f, skin);
}

function webShot(p: PixelPainter, f: HandFrame, skin: ColorRamp5) {
  limb(p, f, [[1, 0], [7.4, 0]], 6.8, 7.8, skin, true);
  limb(p, f, [[9, -6.2], [14, -9.2], [18, -11.6]], 2.4, 1.8, skin, true);
  limb(p, f, [[10.4, 5.3], [16.6, 7.6], [21.6, 9.2]], 2.5, 1.9, skin, true);
  limb(p, f, [[1.6, 5.4], [6.4, 10.6], [10.6, 13.6]], 3, 2.2, skin, true);
  // Médio e anelar dobrados sobre a palma
  limb(p, f, [[12.4, -2.8], [7, -2.4]], 2.8, 2.5, skin);
  limb(p, f, [[13, 2], [7.2, 1.8]], 2.8, 2.5, skin);
}

function relaxedHand(p: PixelPainter, f: HandFrame, skin: ColorRamp5) {
  limb(p, f, [[0, 0], [7, 0]], 6.4, 7.2, skin, true);
  const reach = [15, 18.2, 19, 17];
  reach.forEach((tip, i) => {
    const c = -5.4 + i * 3.7;
    limb(p, f, [[8.4, c], [tip - 4.4, c * 0.98], [tip, c * 0.8 + 1.2]], 2.4, 2, skin);
  });
  limb(p, f, [[1, 5], [6.6, 7.4], [11.6, 6.8]], 2.7, 2.1, skin);
}

function palmCreases(p: PixelPainter, f: HandFrame, skin: ColorRamp5) {
  const crease = (from: Vec, to: Vec) => {
    const a = f.at(...from);
    const b = f.at(...to);
    p.line(a.x, a.y, b.x, b.y, skin.sh, 0);
  };
  crease([9.4, 4.4], [7.6, -4.6]);
  crease([7.4, 4], [1.6, 1.4]);
}

const HAND_DRAWERS: Readonly<
  Record<HandPose, (p: PixelPainter, f: HandFrame, skin: ColorRamp5) => void>
> = {
  fist_up: fistFront,
  fist_ground: fistFront,
  fist_down: fistSide,
  fist_side: fistFront,
  hip: flatFingers,
  open: openPalm,
  web: webShot,
  relaxed: relaxedHand,
};

/**
 * Pinta a mão na camada atual, SEM contorno preto: quem chama aplica `outline` na silhueta
 * inteira (braço + mão), para o traço ficar contínuo no pulso.
 * `side`: -1 = braço à esquerda da tela, 1 = à direita.
 */
export function drawHand192(
  p: PixelPainter,
  elbow: Point2D,
  wrist: Point2D,
  pose: HandPose,
  side: -1 | 1,
  skin: ColorRamp5,
  scale: number,
): void {
  // O polegar fica voltado para o corpo; braço para cima inverte o lado na base local
  const goesUp = wrist.y < elbow.y;
  const thumbSide = (goesUp ? -side : side) as 1 | -1;
  HAND_DRAWERS[pose](p, handFrame(elbow, wrist, thumbSide, scale), skin);
}

/**
 * Antebraço + mão numa camada própria, por cima da roupa. O contorno que cairia atravessado
 * no braço (na altura do cotovelo) é removido para emendar com o braço já desenhado.
 */
export function drawFrontForearm192(
  p: PixelPainter,
  elbow: Point2D,
  wrist: Point2D,
  /** `null` = só o antebraço (a mão será pintada pela empunhadura da arma). */
  pose: HandPose | null,
  side: -1 | 1,
  skin: ColorRamp5,
  radii: { elbow: number; wrist: number; hand: number },
): void {
  const buf = new PixelPainter(p.width, p.height);
  buf.shadedCapsule(elbow.x, elbow.y, wrist.x, wrist.y, radii.elbow, radii.wrist, skin);
  if (pose) drawHand192(buf, elbow, wrist, pose, side, skin, radii.hand);
  buf.outline(PIXEL_INK, 2);

  const len = Math.hypot(wrist.x - elbow.x, wrist.y - elbow.y) || 1;
  const ux = (wrist.x - elbow.x) / len;
  const uy = (wrist.y - elbow.y) / len;
  const reach = Math.ceil(radii.elbow) + 3;
  for (let y = Math.floor(elbow.y) - reach; y <= elbow.y + reach; y += 1) {
    for (let x = Math.floor(elbow.x) - reach; x <= elbow.x + reach; x += 1) {
      const along = (x - elbow.x) * ux + (y - elbow.y) * uy;
      if (along < 0 && buf.get(x, y) === PIXEL_INK) buf.px(x, y, null);
    }
  }
  buf.compositeOnto(p);
}

/* ===================== Empunhadura ===================== */

interface GripFrame {
  /** `h` percorre o cabo rumo à ponta da arma; `f` positivo é o lado oposto ao antebraço. */
  at: (h: number, f: number) => Point2D;
}

function gripFrame(grip: WeaponGrip, hand: Point2D, elbow: Point2D, scale: number): GripFrame {
  const dx = grip.handleEnd.x - grip.handleStart.x;
  const dy = grip.handleEnd.y - grip.handleStart.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const away = -uy * (hand.x - elbow.x) + ux * (hand.y - elbow.y) >= 0 ? 1 : -1;
  return {
    at: (h, f) => ({
      x: hand.x + (ux * h - uy * away * f) * scale,
      y: hand.y + (uy * h + ux * away * f) * scale,
    }),
  };
}

function gripHands(sk: HeroSkeleton192): { hand: Point2D; elbow: Point2D }[] {
  const grip = sk.weaponGrip;
  if (!grip) return [];
  // Cada mão da arma pertence ao braço cujo pulso está mais perto dela
  const elbowOf = (hand: Point2D) => {
    const left = Math.hypot(hand.x - sk.lHand.x, hand.y - sk.lHand.y);
    const right = Math.hypot(hand.x - sk.rHand.x, hand.y - sk.rHand.y);
    return left < right ? sk.lElbow : sk.rElbow;
  };
  const hands = [grip.primaryHand, ...(grip.secondaryHand ? [grip.secondaryHand] : [])];
  return hands.map((hand) => ({ hand, elbow: elbowOf(hand) }));
}

const FINGER_ROWS = [-6.6, -2.2, 2.2, 6.6] as const;

/** Parte da mão que fica ATRÁS da arma (palma e, no chinelo, as pontas dos dedos). */
export function drawGripBehindWeapon192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  skin: ColorRamp5,
  scale: number,
  flatWeapon: boolean,
): void {
  if (!sk.weaponGrip) return;
  for (const { hand, elbow } of gripHands(sk)) {
    const g = gripFrame(sk.weaponGrip, hand, elbow, scale);
    const buf = new PixelPainter(p.width, p.height);
    drawLimb(buf, [g.at(-3, -3), g.at(3.4, -3)], 7.6 * scale, 7.6 * scale, skin, null);
    if (flatWeapon) {
      for (const h of FINGER_ROWS) {
        drawLimb(buf, [g.at(h * 0.9, 0), g.at(h * 0.9, 12.6)], 2.6 * scale, 2.4 * scale, skin);
      }
    }
    buf.outline(PIXEL_INK, 2);
    // Abre a emenda com o pulso: sem traço preto dentro do próprio antebraço
    const len = Math.hypot(hand.x - elbow.x, hand.y - elbow.y) || 1;
    const vx = (hand.x - elbow.x) / len;
    const vy = (hand.y - elbow.y) / len;
    const reach = 16;
    for (let y = Math.floor(hand.y) - reach; y <= hand.y + reach; y += 1) {
      for (let x = Math.floor(hand.x) - reach; x <= hand.x + reach; x += 1) {
        if (buf.get(x, y) !== PIXEL_INK) continue;
        const along = Math.max(0, Math.min(len, (x - elbow.x) * vx + (y - elbow.y) * vy));
        const off = Math.hypot(x - elbow.x - vx * along, y - elbow.y - vy * along);
        const armRadius = (8.2 - (1.6 * along) / len) * scale;
        if (off < armRadius) buf.px(x, y, null);
      }
    }
    buf.compositeOnto(p);
  }
}

/** Dedos fechados sobre o cabo e polegar travando por cima (no chinelo, só o polegar). */
export function drawGripOverWeapon192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  skin: ColorRamp5,
  scale: number,
  flatWeapon: boolean,
): void {
  if (!sk.weaponGrip) return;
  for (const { hand, elbow } of gripHands(sk)) {
    const g = gripFrame(sk.weaponGrip, hand, elbow, scale);
    const buf = new PixelPainter(p.width, p.height);
    if (flatWeapon) {
      drawLimb(buf, [g.at(-3, -8), g.at(1, -4.4), g.at(6.4, -0.6)], 3.8 * scale, 2.8 * scale, skin);
    } else {
      for (const h of FINGER_ROWS) {
        drawLimb(buf, [g.at(h, 6.2), g.at(h, -3.4)], 2.9 * scale, 2.6 * scale, skin);
      }
      drawLimb(buf, [g.at(2.4, -8), g.at(6.4, -5), g.at(8.4, 1.6)], 3.1 * scale, 2.6 * scale, skin);
    }
    buf.outline(PIXEL_INK, 1);
    // Sem traço preto entre os dedos e a palma que já está atrás do cabo
    for (let y = Math.floor(hand.y) - 16; y <= hand.y + 16; y += 1) {
      for (let x = Math.floor(hand.x) - 16; x <= hand.x + 16; x += 1) {
        if (buf.get(x, y) !== PIXEL_INK) continue;
        const under = p.get(x, y);
        if (under === skin.base || under === skin.hi || under === skin.sh) buf.px(x, y, skin.dk);
      }
    }
    buf.compositeOnto(p);
  }
}

/* ===================== Pés ===================== */

/** Artelhos do dedão ao mindinho: [distância do tornozelo para fora, altura, raio]. */
const TOES: readonly (readonly [number, number, number])[] = [
  [-5.2, 8.2, 4],
  [1.2, 9, 2.9],
  [6, 8.6, 2.7],
  [10.4, 7.6, 2.5],
  [14.2, 6, 2.2],
];

/** Pé descalço de frente, levemente aberto para fora (`side`), com arco, dedos e unhas. */
export function drawBareFoot192(
  p: PixelPainter,
  ankle: Point2D,
  side: -1 | 1,
  skin: ColorRamp5,
): void {
  const at = (out: number, down: number): Point2D => ({ x: ankle.x + out * side, y: ankle.y + down });
  // Peito do pé e calcanhar
  drawLimb(p, [at(0, -4), at(2.6, 4)], 7.4, 8.6, skin, null);
  drawLimb(p, [at(-1.6, 5), at(8.4, 4.4)], 7, 5.8, skin, null);
  // Do mindinho para o dedão, que fica por cima
  for (const [out, down, r] of [...TOES].reverse()) {
    drawLimb(p, [at(out - 0.4, down - 2), at(out, down)], r, r, skin);
    p.hline(at(out, 0).x - r * 0.3, at(out, 0).x + r * 0.3, ankle.y + down + r * 0.35, skin.spec);
  }
  // Osso do tornozelo e tendões
  p.px(at(6, -4).x, ankle.y - 4, skin.hi);
  p.line(at(-1, -1).x, ankle.y - 1, at(-2.4, 4).x, ankle.y + 4, skin.hi, 0);
  p.line(at(4, 0).x, ankle.y, at(6, 4).x, ankle.y + 4, skin.sh, 0);
}
