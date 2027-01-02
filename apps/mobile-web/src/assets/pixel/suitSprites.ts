import type { HeroGender } from '@hero/shared';
import {
  getArmRadii,
  getTorsoBounds,
  getTorsoSlice,
  isGripping,
  type HeroSkeleton192,
} from './heroPixelSprites';
import { PIXEL_INK, PixelPainter, type ColorRamp5, type Point2D } from './pixelPainter';
import { FABRIC, ramp } from './fabric';
import { HERO_KIT_SUITS } from './heroKitSprites';
import { PARODY_SUITS } from './parodySuits';
import { drawClothLimb, type ClothPoint } from './spriteShapes';

export { FABRIC };

/**
 * TRAJES (slot `suit`): uma peça só, do ombro à perna. Cada traje é uma estampa aplicada sobre
 * o mesmo molde (mangas, tronco, quadril e pernas), então acompanha qualquer pose e corpo.
 */

export type SuitPart = 'sleeve' | 'torso' | 'leg';

export interface TailorContext {
  p: PixelPainter;
  sk: HeroSkeleton192;
  /** Ponto na frente do tronco: `u` de -1 a 1 na largura, `v` de 0 (gola) a 1 (cintura). */
  chest: (u: number, v: number) => Point2D;
  /** Ponto no eixo de uma perna: `v` de 0 (quadril) a 1 (tornozelo). */
  leg: (side: -1 | 1, v: number) => Point2D;
}

export interface SuitPattern {
  color: (part: SuitPart, c: ClothPoint) => string;
  /** Cor da costura entre as peças. */
  seam: string;
  collar: 'round' | 'v';
  /** Fração da perna coberta: 0.42 = bermuda, 0.94 = calça comprida. */
  legLength: number;
  /** Folga extra na perna (bombacha, calção bufante). */
  legFlare?: number;
  /** Fração do braço coberta. Na manga curta, 1 = cotovelo; na longa (`longSleeve`) vai sempre ao pulso. */
  sleeveLength: number;
  /** Manga até o pulso: na estampa, `v` vai de 0 (ombro) a 1 (pulso). */
  longSleeve?: boolean;
  /** Luvas com punho por cima da manga. */
  gloves?: ColorRamp5;
  /** Blusa solta por cima: desenha a barra na cintura. Macacões não têm. */
  hem: boolean;
  details?: (ctx: TailorContext) => void;
}

function shade(r: ColorRamp5, c: ClothPoint): string {
  return r[c.tone];
}

const mod = (n: number, m: number) => ((Math.round(n) % m) + m) % m;

function dot(p: PixelPainter, { x, y }: Point2D, r: number, fill: string, light: string) {
  p.ellipse(x, y, r, r, fill);
  p.px(x - r * 0.4, y - r * 0.5, light);
}

const DIGIT_10: readonly string[] = [
  '.##...####.',
  '###..##..##',
  '.##..##..##',
  '.##..##..##',
  '.##..##..##',
  '.##..##..##',
  '.##..##..##',
  '####..####.',
];

function stencil(p: PixelPainter, rows: readonly string[], at: Point2D, fill: string) {
  const w = rows[0]?.length ?? 0;
  rows.forEach((row, dy) =>
    [...row].forEach((ch, dx) => {
      if (ch === '#') p.px(at.x - w / 2 + dx, at.y - rows.length / 2 + dy, fill);
    }),
  );
}

const STAR: readonly string[] = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'];

const PATTERNS = {
  // Uniforme de time de várzea: camisa 10 listrada e calção branco
  suit_uniforme_pelada: {
    collar: 'round',
    seam: FABRIC.teal.dk,
    legLength: 0.4,
    legFlare: 1.2,
    sleeveLength: 0.62,
    hem: true,
    color: (part, c) => {
      if (part === 'leg') {
        if (c.v > 0.92) return shade(FABRIC.teal, c);
        return shade(Math.abs(c.u) > 0.72 && c.v > 0.12 ? FABRIC.teal : FABRIC.white, c);
      }
      if (part === 'sleeve') return shade(c.v > 0.8 ? FABRIC.white : FABRIC.teal, c);
      return shade(mod((c.u + 1) * 23, 12) < 6 ? FABRIC.teal : FABRIC.orange, c);
    },
    details: ({ p, chest }) => {
      const center = chest(0, 0.55);
      p.rect(center.x - 8, center.y - 6, 17, 13, FABRIC.white.base);
      p.hline(center.x - 8, center.x + 8, center.y - 6, FABRIC.white.spec);
      stencil(p, DIGIT_10, center, FABRIC.navy.base);
      // Escudo do time bordado no peito
      const crest = chest(0.56, 0.24);
      p.poly(
        [
          { x: crest.x - 3, y: crest.y - 3 },
          { x: crest.x + 3, y: crest.y - 3 },
          { x: crest.x + 3, y: crest.y + 1 },
          { x: crest.x, y: crest.y + 4 },
          { x: crest.x - 3, y: crest.y + 1 },
        ],
        FABRIC.yellow.base,
      );
      p.px(crest.x, crest.y, FABRIC.red.base);
    },
  },

  // Festa junina: camisa xadrez, lenço no pescoço e jeans todo remendado
  suit_junino_remendado: {
    collar: 'v',
    seam: FABRIC.red.dk,
    legLength: 0.92,
    legFlare: 0.6,
    sleeveLength: 0.7,
    longSleeve: true,
    hem: true,
    color: (part, c) => {
      if (part === 'leg') {
        if (c.v > 0.93) return shade(FABRIC.cream, c);
        // Costura lateral amarela
        if (Math.abs(c.u) > 0.56 && Math.abs(c.u) < 0.68 && mod(c.y, 4) < 2) return FABRIC.yellow.sh;
        return shade(FABRIC.denim, c);
      }
      const warp = mod(c.x, 10) < 4;
      const weft = mod(c.y, 10) < 4;
      if (warp && weft) return shade(FABRIC.navy, c);
      if (warp || weft) return shade(FABRIC.red, c);
      return shade(mod(c.x, 10) === 7 || mod(c.y, 10) === 7 ? FABRIC.yellow : FABRIC.white, c);
    },
    details: ({ p, chest, leg }) => {
      // Lenço amarrado
      const knot = chest(0, 0.13);
      p.poly([chest(-0.44, -0.02), chest(0.44, -0.02), { x: knot.x, y: knot.y + 5 }], FABRIC.yellow.base);
      p.line(chest(-0.4, 0).x, chest(-0.4, 0).y, knot.x, knot.y + 4, FABRIC.yellow.hi, 0);
      dot(p, knot, 2.6, FABRIC.yellow.sh, FABRIC.yellow.spec);
      p.poly([{ x: knot.x, y: knot.y + 1 }, { x: knot.x - 6, y: knot.y + 10 }, { x: knot.x - 1, y: knot.y + 8 }], FABRIC.yellow.base);
      p.poly([{ x: knot.x, y: knot.y + 1 }, { x: knot.x + 6, y: knot.y + 9 }, { x: knot.x + 1, y: knot.y + 8 }], FABRIC.yellow.sh);
      // Remendos coloridos com pontos de linha
      const patches: [-1 | 1, number, ColorRamp5][] = [
        [-1, 0.42, FABRIC.pink],
        [1, 0.3, FABRIC.green],
        [1, 0.68, FABRIC.orange],
        [-1, 0.76, FABRIC.yellow],
      ];
      for (const [side, v, fabric] of patches) {
        const c = leg(side, v);
        p.rect(c.x - 5, c.y - 4, 10, 9, fabric.base);
        p.hline(c.x - 5, c.x + 4, c.y - 4, fabric.hi);
        p.hline(c.x - 5, c.x + 4, c.y + 4, fabric.sh);
        for (let i = -4; i <= 4; i += 3) {
          p.vline(c.x + i, c.y - 6, c.y - 5, FABRIC.white.base);
          p.vline(c.x + i, c.y + 5, c.y + 6, FABRIC.white.base);
        }
      }
    },
  },

  // Síndico: camisa social de manga dobrada, gravata, crachá e calça com vinco
  suit_sindico_plantao: {
    collar: 'v',
    seam: FABRIC.steel.dk,
    legLength: 0.95,
    legFlare: 0.4,
    sleeveLength: 0.66,
    hem: true,
    color: (part, c) => {
      if (part === 'leg') {
        if (Math.abs(c.u) < 0.09) return FABRIC.navy.hi;
        return shade(FABRIC.navy, c);
      }
      if (part === 'sleeve' && c.v > 0.78) return shade(FABRIC.white, c);
      const stripe = mod(c.x, 5) === 0;
      return stripe ? FABRIC.blue.hi : shade(ramp('#ffffff', '#e4f1ff', '#c3ddf7', '#8fb0d8', '#5c7ba8'), c);
    },
    details: ({ p, chest }) => {
      const top = chest(0, 0.06);
      const tip = chest(0, 0.86);
      // Colarinho
      for (const s of [-1, 1] as const) {
        p.poly([chest(s * 0.42, -0.05), chest(s * 0.06, 0.1), chest(s * 0.36, 0.2)], FABRIC.white.base);
        p.line(chest(s * 0.06, 0.1).x, chest(s * 0.06, 0.1).y, chest(s * 0.36, 0.2).x, chest(s * 0.36, 0.2).y, FABRIC.white.dk, 0);
      }
      // Gravata listrada
      p.poly([{ x: top.x - 3, y: top.y + 1 }, { x: top.x + 3, y: top.y + 1 }, { x: top.x + 2, y: top.y + 6 }, { x: top.x - 2, y: top.y + 6 }], FABRIC.red.sh);
      for (let y = top.y + 6; y <= tip.y; y += 1) {
        const t = (y - top.y - 6) / Math.max(1, tip.y - top.y - 6);
        const half = t < 0.84 ? 1.6 + t * 3.6 : (1 - t) * 26;
        const x = top.x + (tip.x - top.x) * t;
        p.hline(x - half, x + half, y, mod(y, 7) < 2 ? FABRIC.yellow.base : FABRIC.red.base);
        p.px(x + half, y, FABRIC.red.sh);
      }
      // Crachá e bolso com canetas
      const badge = chest(-0.52, 0.46);
      p.rect(badge.x - 4, badge.y - 5, 9, 11, FABRIC.white.base);
      p.rect(badge.x - 4, badge.y - 5, 9, 3, FABRIC.green.base);
      p.rect(badge.x - 1, badge.y - 1, 3, 3, FABRIC.leather.hi);
      p.hline(badge.x - 2, badge.x + 2, badge.y + 4, FABRIC.navy.hi);
      const pocket = chest(0.54, 0.36);
      p.rect(pocket.x - 4, pocket.y, 9, 9, FABRIC.white.sh);
      p.rect(pocket.x - 3, pocket.y + 1, 7, 7, '#c3ddf7');
      p.vline(pocket.x - 2, pocket.y - 4, pocket.y, FABRIC.blue.base);
      p.vline(pocket.x, pocket.y - 3, pocket.y, FABRIC.red.base);
      p.vline(pocket.x + 2, pocket.y - 4, pocket.y, PIXEL_INK);
    },
  },

  // Gari: macacão laranja com faixas refletivas e zíper
  suit_gari_reluzente: {
    collar: 'v',
    seam: FABRIC.orange.dk,
    legLength: 0.94,
    legFlare: 1,
    sleeveLength: 0.7,
    longSleeve: true,
    gloves: FABRIC.green,
    hem: false,
    color: (part, c) => {
      const band =
        part === 'torso'
          ? (c.v > 0.42 && c.v < 0.56) || (c.v > 0.74 && c.v < 0.86)
          : part === 'leg'
            ? (c.v > 0.62 && c.v < 0.69) || (c.v > 0.76 && c.v < 0.83)
            : (c.v > 0.26 && c.v < 0.38) || (c.v > 0.6 && c.v < 0.7);
      if (band) return mod(c.x + c.y, 6) === 0 ? FABRIC.steel.spec : shade(FABRIC.steel, c);
      return shade(FABRIC.orange, c);
    },
    details: ({ p, sk, chest, leg }) => {
      for (const s of [-1, 1] as const) {
        p.poly([chest(s * 0.46, -0.05), chest(s * 0.05, 0.16), chest(s * 0.44, 0.24)], FABRIC.green.base);
        p.line(chest(s * 0.05, 0.16).x, chest(s * 0.05, 0.16).y, chest(s * 0.44, 0.24).x, chest(s * 0.44, 0.24).y, FABRIC.green.dk, 0);
      }
      const zipTop = chest(0, 0.18);
      const zipEnd = { x: sk.torsoBottom.x, y: sk.torsoBottom.y + 14 };
      p.line(zipTop.x, zipTop.y, zipEnd.x, zipEnd.y, FABRIC.orange.dk, 0);
      p.rect(zipTop.x - 1, zipTop.y, 3, 4, FABRIC.yellow.base);
      // Bolso com flanela e joelheiras
      const pocket = chest(0.54, 0.28);
      p.rect(pocket.x - 5, pocket.y - 2, 10, 7, FABRIC.orange.sh);
      p.hline(pocket.x - 5, pocket.x + 4, pocket.y - 2, FABRIC.orange.dk);
      p.rect(pocket.x - 2, pocket.y - 5, 5, 4, FABRIC.yellow.hi);
      for (const s of [-1, 1] as const) {
        const knee = leg(s, 0.5);
        p.ellipse(knee.x, knee.y, 6, 5, FABRIC.orange.sh);
        p.ellipse(knee.x - 0.6, knee.y - 0.6, 4.6, 3.8, FABRIC.orange.hi);
      }
    },
  },

  // Frevo: cetim em gomos coloridos, babado na manga e calção bufante
  suit_frevo_turbinado: {
    collar: 'round',
    seam: FABRIC.purple.dk,
    legLength: 0.46,
    legFlare: 3.4,
    sleeveLength: 0.5,
    hem: true,
    color: (part, c) => {
      const satin = [FABRIC.yellow, FABRIC.red, FABRIC.blue, FABRIC.green] as const;
      if (part === 'sleeve') return shade(satin[mod(c.v * 5, 4)]!, c);
      if (part === 'leg') {
        if (c.v > 0.88) return mod(c.x, 4) < 2 ? FABRIC.yellow.hi : FABRIC.yellow.sh;
        return shade(satin[mod((c.u + 1) * 3.4, 4)]!, c);
      }
      // Raios saindo do centro do peito, como a sombrinha
      const ray = Math.floor(((Math.atan2(c.v - 0.45, c.u * 0.9) + Math.PI) / (Math.PI * 2)) * 12);
      return shade(satin[mod(ray, 4)]!, c);
    },
    details: ({ p, chest }) => {
      const c = chest(0, 0.45);
      dot(p, c, 5, FABRIC.yellow.sh, FABRIC.yellow.sh);
      dot(p, { x: c.x - 0.4, y: c.y - 0.4 }, 4, FABRIC.yellow.base, FABRIC.yellow.spec);
      stencil(p, STAR, c, FABRIC.white.spec);
      // Lantejoulas
      for (const [u, v] of [[-0.7, 0.2], [0.7, 0.2], [-0.6, 0.72], [0.62, 0.72], [-0.2, 0.86], [0.24, 0.86]] as const) {
        const q = chest(u, v);
        p.px(q.x, q.y, '#ffffff');
        p.px(q.x + 1, q.y + 1, FABRIC.yellow.spec);
      }
    },
  },

  // Vaqueiro: gibão de couro aberto, perneiras e estrelas da caatinga cósmica
  suit_vaqueiro_cosmico: {
    collar: 'v',
    seam: FABRIC.leather.dk,
    legLength: 0.96,
    legFlare: 1.4,
    sleeveLength: 0.74,
    longSleeve: true,
    gloves: FABRIC.cream,
    hem: true,
    color: (part, c) => {
      const night = c.tone === 'sh' ? FABRIC.purple.dk : FABRIC.purple.sh;
      if (part === 'torso') {
        const opening = 0.2 + c.v * 0.1;
        if (Math.abs(c.u) < opening) {
          return mod(c.x * 7 + c.y * 3, 23) === 0 ? '#ffffff' : night;
        }
        if (Math.abs(c.u) < opening + 0.1) return shade(FABRIC.yellow, c);
        return shade(FABRIC.leather, c);
      }
      if (part === 'leg') {
        // Perneira aberta por dentro mostrando a noite estrelada
        if (Math.abs(c.u) < 0.2 && c.v > 0.2) {
          return mod(c.x * 5 + c.y * 3, 19) === 0 ? '#ffffff' : night;
        }
        return shade(FABRIC.leather, c);
      }
      if (c.v > 0.84) return shade(FABRIC.yellow, c);
      return shade(FABRIC.leather, c);
    },
    details: ({ p, chest, leg }) => {
      // Laços de couro cru cruzando a abertura
      for (const v of [0.34, 0.54, 0.74]) {
        const a = chest(-0.3, v);
        const b = chest(0.3, v + 0.08);
        p.line(a.x, a.y, b.x, b.y, FABRIC.cream.base, 0);
        p.line(a.x, b.y, b.x, a.y, FABRIC.cream.sh, 0);
      }
      for (const s of [-1, 1] as const) {
        stencil(p, STAR, chest(s * 0.66, 0.4), FABRIC.yellow.hi);
        // Pespontos e franja na lateral da perna
        for (let v = 0.24; v < 0.94; v += 0.07) {
          const c = leg(s, v);
          p.line(c.x + s * 7, c.y, c.x + s * 11, c.y + 3, FABRIC.cream.sh, 0);
        }
      }
    },
  },
} satisfies Record<string, SuitPattern>;

const DEFAULT_SUIT = 'suit_uniforme_pelada' satisfies keyof typeof PATTERNS;

/** Estampa e corte de um traje, para o ícone 64×64 vestir o mesmo tecido do sprite grande. */
export function getSuitPattern(assetKey: string): SuitPattern {
  return (PATTERNS as Record<string, SuitPattern>)[assetKey] ?? PARODY_SUITS[assetKey] ?? HERO_KIT_SUITS[assetKey] ?? PATTERNS[DEFAULT_SUIT];
}

/** Do pulso para trás, quanto do antebraço o punho da luva cobre. */
const GAUNTLET = 0.36;

/**
 * Manga (e punho da luva) de um braço. O antebraço que passa na frente do corpo é redesenhado
 * por cima do tronco, então cada trecho pode ser vestido à parte sem a estampa sair do lugar.
 */
export function drawSuitSleeve192(
  p: PixelPainter,
  arm: { shoulder: Point2D; elbow: Point2D; wrist: Point2D },
  gender: HeroGender,
  assetKey: string,
  stretch: 'upper' | 'forearm' | 'full',
): void {
  const pattern = getSuitPattern(assetKey);
  const { shoulder, elbow, wrist } = arm;
  const radii = getArmRadii(gender);
  const r = radii.shoulder + 1.2;
  if (!pattern.longSleeve) {
    if (stretch === 'forearm') return;
    const cuff = {
      x: shoulder.x + (elbow.x - shoulder.x) * pattern.sleeveLength,
      y: shoulder.y + (elbow.y - shoulder.y) * pattern.sleeveLength,
    };
    drawClothLimb(p, [shoulder, cuff], [r, r + 0.4], (c) => pattern.color('sleeve', c), pattern.seam);
    return;
  }

  const upper = Math.hypot(elbow.x - shoulder.x, elbow.y - shoulder.y);
  const fore = Math.hypot(wrist.x - elbow.x, wrist.y - elbow.y);
  const bend = upper / (upper + fore);
  const [from, span] = stretch === 'upper' ? [0, bend] : stretch === 'forearm' ? [bend, 1 - bend] : [0, 1];
  const color = (c: ClothPoint) => pattern.color('sleeve', { ...c, v: from + c.v * span });
  const re = radii.elbow + 1.3;
  const rw = radii.wrist + 1.2;
  // O trecho que emenda em outro não leva fio de costura
  if (stretch === 'upper') drawClothLimb(p, [shoulder, elbow], [r, re], color, pattern.seam);
  else if (stretch === 'forearm') drawClothLimb(p, [elbow, wrist], [re, rw], color, null);
  else drawClothLimb(p, [shoulder, elbow, wrist], [r, re, rw], color, pattern.seam);

  const { gloves } = pattern;
  if (!gloves || stretch === 'upper') return;
  // Punho alargado, com vira clara na boca
  const mouth = {
    x: wrist.x + (elbow.x - wrist.x) * GAUNTLET,
    y: wrist.y + (elbow.y - wrist.y) * GAUNTLET,
  };
  drawClothLimb(p, [wrist, mouth], [rw + 0.2, rw + 2.6], (c) => (c.v > 0.74 ? gloves.hi : gloves[c.tone]), gloves.dk);
}

export function drawWornSuit192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  gender: HeroGender,
  assetKey: string,
): void {
  const pattern = getSuitPattern(assetKey);
  const buf = new PixelPainter(p.width, p.height);
  const flare = pattern.legFlare ?? 0;

  for (const side of [-1, 1] as const) {
    const isLeft = side === -1;
    const arm = isLeft
      ? { shoulder: sk.lShoulder, elbow: sk.lElbow, wrist: sk.lHand }
      : { shoulder: sk.rShoulder, elbow: sk.rElbow, wrist: sk.rHand };
    const inFront = sk.crossedArms || isGripping(sk, side) || (isLeft ? sk.frontLeftHand : sk.frontRightHand);
    drawSuitSleeve192(buf, arm, gender, assetKey, inFront ? 'upper' : 'full');
  }

  // Pernas: do quadril até a barra, dobrando no joelho quando a calça passa dele
  const joints = (side: -1 | 1) =>
    side === -1 ? [sk.lHip, sk.lKnee, sk.lAnkle] : [sk.rHip, sk.rKnee, sk.rAnkle];
  const alongLeg = (side: -1 | 1, v: number): Point2D => {
    const [hip, knee, ankle] = joints(side) as [Point2D, Point2D, Point2D];
    const [a, b, t] = v < 0.5 ? [hip, knee, v * 2] : [knee, ankle, v * 2 - 1];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };
  for (const side of [-1, 1] as const) {
    const [hip, knee] = joints(side) as [Point2D, Point2D, Point2D];
    const hemPoint = alongLeg(side, pattern.legLength);
    const color = (c: ClothPoint) => pattern.color('leg', c);
    if (pattern.legLength > 0.5) {
      drawClothLimb(buf, [hip, knee, hemPoint], [12.6 + flare * 0.4, 11.4 + flare, 9.4 + flare], color, pattern.seam);
    } else {
      drawClothLimb(buf, [hip, hemPoint], [12.6 + flare * 0.5, 12.4 + flare], color, pattern.seam);
    }
  }

  // Quadril: une as pernas e sustenta o cinto
  const hips = { x: sk.torsoBottom.x, y: sk.torsoBottom.y + 2, half: gender === 'feminino' ? 23 : 24.4 };
  const hipBottom = Math.min(sk.lHip.y, sk.rHip.y) + 9;
  for (let y = hips.y; y <= hipBottom; y += 1) {
    for (let x = Math.ceil(hips.x - hips.half); x <= hips.x + hips.half; x += 1) {
      const u = (x - hips.x) / hips.half;
      const tone = u < -0.88 ? 'hi' : u > 0.84 ? 'sh' : 'base';
      buf.px(x, y, pattern.color('leg', { x, y, u: u * 0.5, v: 0.05, tone }));
    }
  }
  // Costura do gancho
  buf.vline(hips.x, hips.y + 12, hipBottom, pattern.seam);

  // Tronco
  const tb = getTorsoBounds(sk, gender);
  const top = tb.topY - 2;
  const bottom = pattern.hem ? tb.botY + 1 : tb.botY - 1;
  const armhole = tb.topY + 9;
  const neck = gender === 'feminino' ? 8.4 : 9.4;
  const neckDepth = pattern.collar === 'v' ? 15 : 9;
  const chest = (u: number, v: number): Point2D => {
    const y = tb.topY + (tb.botY - tb.topY) * v;
    const slice = getTorsoSlice(tb, y);
    return { x: slice.cx + slice.halfW * u, y };
  };
  for (let y = top; y <= bottom; y += 1) {
    const slice = getTorsoSlice(tb, y);
    const inset = y < armhole ? Math.round((1 - (y - top) / (armhole - top)) * 2.6) : -1;
    const left = slice.left + inset;
    const right = slice.right - inset;
    const t = (y - top) / neckDepth;
    const opening =
      t >= 1 ? -1 : pattern.collar === 'v' ? neck * (1 - t) : neck * Math.sqrt(1 - t * t);
    for (let x = left; x <= right; x += 1) {
      if (Math.abs(x - slice.cx) < opening) continue;
      const u = (x - slice.cx) / (slice.halfW + 1);
      const tone = u < -0.72 ? 'hi' : u > 0.7 ? 'sh' : 'base';
      const isArmSeam = y < tb.topY + 24 && (x === left || x === right) && buf.get(x, y);
      const isHem = pattern.hem && y === bottom;
      const v = (y - tb.topY) / Math.max(1, tb.botY - tb.topY);
      buf.px(x, y, isArmSeam || isHem ? pattern.seam : pattern.color('torso', { x, y, u, v, tone }));
    }
  }
  pattern.details?.({ p: buf, sk, chest, leg: alongLeg });

  buf.outline(PIXEL_INK, 2);
  buf.compositeOnto(p);
}
