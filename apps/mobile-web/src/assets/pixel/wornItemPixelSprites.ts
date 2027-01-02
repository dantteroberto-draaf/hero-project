import type { HeroSkeleton192 } from './heroPixelSprites';
import { PIXEL_INK, PixelPainter, buildColorRamp5, type ColorRamp5, type Point2D } from './pixelPainter';
import { PARODY_BOOTS, PARODY_CAPES, PARODY_CUFFS, PARODY_HEADS, PARODY_WEAPONS } from './parodyWorn';
import { relief } from './reliefKit';
import { HERO_KIT_BOOTS, HERO_KIT_CAPES, HERO_KIT_CUFFS, HERO_KIT_HEADS } from './heroKitSprites';
import { drawLimb } from './spriteShapes';

/**
 * Capas, itens de cabeça, armas e calçados (trajes e cintos têm arquivo próprio) em resolução Ultra-Hi-Bit 192×256 (2.5D volumétrico)
 * ancorados diretamente no esqueleto da pose ativa!
 */

const R_BLUE = buildColorRamp5('#2563eb');
const R_GOLD = buildColorRamp5('#facc15');
const R_RED = buildColorRamp5('#dc2626');
const R_CREAM = buildColorRamp5('#fffdf5');
const R_STEEL = buildColorRamp5('#cbd5e1');
const R_LEATHER = buildColorRamp5('#92400e');
const R_SKY = buildColorRamp5('#0284c7');
const R_PURPLE = buildColorRamp5('#7e22ce');
const R_WOOD = buildColorRamp5('#b45309');
const R_ORANGE = buildColorRamp5('#f97316');
const R_DARK = buildColorRamp5('#1e293b');

export function drawWornCape192(p: PixelPainter, sk: HeroSkeleton192, assetKey: string): void {
  const buf = new PixelPainter(p.width, p.height);
  const topY = sk.torsoTop.y + 2;
  const cx = sk.torsoTop.x;
  const botY = Math.min(228, sk.torsoBottom.y + 76);

  const generic = HERO_KIT_CAPES[assetKey];
  if (generic) {
    generic({ p: buf, cx, topY, botY, topHalf: 27, botHalf: 54, unit: 10 });
    buf.outline(PIXEL_INK, 2);
    buf.compositeOnto(p);
    return;
  }

  const parody = PARODY_CAPES[assetKey];
  if (parody) {
    parody({ p: buf, cx, topY, botY });
    buf.outline(PIXEL_INK, 2);
    buf.compositeOnto(p);
    return;
  }

  if (assetKey.includes('lona')) {
    buf.poly(
      [
        { x: cx - 28, y: topY },
        { x: cx + 28, y: topY },
        { x: cx + 56, y: botY },
        { x: cx, y: botY - 8 },
        { x: cx - 56, y: botY },
      ],
      R_BLUE.base,
    );
    // Pregas 3D sombreadas
    buf.poly(
      [
        { x: cx - 28, y: topY },
        { x: cx - 10, y: topY },
        { x: cx - 22, y: botY - 4 },
        { x: cx - 56, y: botY },
      ],
      R_BLUE.dk,
    );
    buf.poly(
      [
        { x: cx + 8, y: topY },
        { x: cx + 28, y: topY },
        { x: cx + 56, y: botY },
        { x: cx + 26, y: botY - 2 },
      ],
      R_BLUE.sh,
    );
    buf.line(cx - 4, topY + 8, cx - 10, botY - 12, R_BLUE.hi, 2);
    buf.line(cx + 16, topY + 12, cx + 36, botY - 12, R_BLUE.hi, 1);
    buf.line(cx - 24, topY + 18, cx - 44, botY - 14, R_BLUE.sh, 1);
    // Barra dourada dupla com costura e ilhós metálicos
    buf.poly(
      [
        { x: cx - 54, y: botY - 10 },
        { x: cx, y: botY - 18 },
        { x: cx + 54, y: botY - 10 },
        { x: cx + 56, y: botY },
        { x: cx, y: botY - 8 },
        { x: cx - 56, y: botY },
      ],
      R_GOLD.base,
    );
    buf.line(cx - 52, botY - 8, cx, botY - 16, R_GOLD.spec, 1);
    for (const ex of [-42, -16, 16, 42]) {
      const ey = botY - 4 - (Math.abs(ex) < 20 ? 3 : 0);
      buf.ellipse(cx + ex, ey, 3.2, 3.2, R_STEEL.sh);
      buf.ellipse(cx + ex, ey, 1.8, 1.8, R_DARK.base);
    }
    buf.outline(PIXEL_INK, 2);
    buf.compositeOnto(p);
    return;
  }

  // cape_toalha_mesa_xadrez
  buf.poly(
    [
      { x: cx - 26, y: topY },
      { x: cx + 26, y: topY },
      { x: cx + 52, y: botY - 4 },
      { x: cx - 52, y: botY - 4 },
    ],
    R_RED.base,
  );
  for (let y = topY; y < botY - 8; y += 12) {
    for (let x = cx - 48; x < cx + 48; x += 12) {
      if ((Math.floor(x / 12) + Math.floor(y / 12)) % 2 === 0 && buf.get(x + 4, y + 4)) {
        buf.rect(x, y, 8, 8, R_CREAM.base);
      }
    }
  }
  // Mancha de molho de tomate com brilho
  buf.ellipse(cx + 24, botY - 24, 10, 8, '#7f1d1d');
  buf.ellipse(cx + 32, botY - 16, 4, 4, '#991b1b');
  buf.ellipse(cx + 22, botY - 26, 2.5, 1.5, '#ef4444');
  // Franja fina inferior
  for (let x = cx - 48; x <= cx + 48; x += 6) {
    buf.rect(x, botY - 4, 2, 7, R_CREAM.sh);
  }
  buf.outline(PIXEL_INK, 2);
  buf.compositeOnto(p);
}

/** Boca do cano: elipse em volta da canela. A metade de trás fica atrás da perna. */
export interface BootCuff {
  /** Altura da boca em relação ao tornozelo (negativo = para cima). */
  top: number;
  /** Meia largura e achatamento da elipse. */
  rx: number;
  ry: number;
  tone: ColorRamp5;
  /** Espessura da borda da frente. */
  rim: number;
  /** Efeitos que saem de dentro do cano (fogo, fumaça), por trás da perna. */
  behind?: (p: PixelPainter, at: FootPoint) => void;
  /** Efeitos na borda da frente. */
  front?: (p: PixelPainter, at: FootPoint) => void;
}

const SNEAKER_CUFF: BootCuff = { top: -11, rx: 11, ry: 3, tone: R_DARK, rim: 4 };
const SOCK_CUFF: BootCuff = { top: -21, rx: 11, ry: 3, tone: R_CREAM, rim: 3 };

function bootCuff(assetKey: string): BootCuff {
  return HERO_KIT_CUFFS[assetKey] ?? PARODY_CUFFS[assetKey] ?? (assetKey.includes('luzinha') ? SNEAKER_CUFF : SOCK_CUFF);
}

/** O pé fica reto no chão, mas o cano acompanha a inclinação da canela. */
function footFrame(sk: HeroSkeleton192, side: -1 | 1): FootPoint {
  const ankle = side === -1 ? sk.lAnkle : sk.rAnkle;
  const knee = side === -1 ? sk.lKnee : sk.rKnee;
  const lean = (ankle.x - knee.x) / Math.max(12, ankle.y - knee.y);
  return (out, down) => ({
    x: ankle.x + out * side + (down < 0 ? Math.round(lean * down) : 0),
    y: ankle.y + down,
  });
}

/** Fundo do cano e tudo que sai dele: vai ANTES do corpo, para a perna entrar na bota. */
export function drawWornBootsBehind192(p: PixelPainter, sk: HeroSkeleton192, assetKey: string): void {
  for (const side of [-1, 1] as const) drawBootBehind(p, footFrame(sk, side), assetKey);
}

/** Calçados seguem a mesma forma do pé descalço (`drawBareFoot192`): de frente, abrindo p/ fora. */
export function drawWornBoots192(p: PixelPainter, sk: HeroSkeleton192, assetKey: string): void {
  for (const side of [-1, 1] as const) drawBootFront(p, footFrame(sk, side), assetKey);
}

export function drawBootBehind(p: PixelPainter, at: FootPoint, assetKey: string): void {
  const cuff = bootCuff(assetKey);
  const buf = new PixelPainter(p.width, p.height);
  cuff.behind?.(buf, at);
  const c = at(0, cuff.top);
  buf.ellipse(c.x, c.y, cuff.rx, cuff.ry + 1, cuff.tone.sh);
  buf.ellipse(c.x, c.y + 1, cuff.rx - 2, cuff.ry, cuff.tone.dk);
  buf.outline(PIXEL_INK, 2);
  buf.compositeOnto(p);
}

export function drawBootFront(p: PixelPainter, at: FootPoint, assetKey: string): void {
  const cuff = bootCuff(assetKey);
  const buf = new PixelPainter(p.width, p.height);
  const custom = HERO_KIT_BOOTS[assetKey] ?? PARODY_BOOTS[assetKey];
  if (custom) custom(buf, at);
  else if (assetKey.includes('luzinha')) drawLightSneaker(buf, at);
  else drawSockSandal(buf, at);
  // Recorta a boca em curva: a perna aparece por dentro e a borda passa na frente dela
  const c = at(0, cuff.top);
  for (let dx = -cuff.rx - 6; dx <= cuff.rx + 6; dx += 1) {
    const u = Math.min(1, Math.abs(dx) / cuff.rx);
    const lip = Math.round(c.y + cuff.ry * Math.sqrt(1 - u * u));
    for (let y = c.y - 24; y < lip; y += 1) buf.px(c.x + dx, y, null);
    if (Math.abs(dx) > cuff.rx) continue;
    for (let k = 0; k < cuff.rim; k += 1) {
      const lit = dx > cuff.rx * 0.5 ? cuff.tone.sh : cuff.tone.base;
      buf.px(c.x + dx, lip + k, k === 0 ? cuff.tone.spec : k === cuff.rim - 1 ? cuff.tone.sh : lit);
    }
  }
  cuff.front?.(buf, at);
  buf.outline(PIXEL_INK, 2);
  buf.compositeOnto(p);
}

export type FootPoint = (out: number, down: number) => Point2D;

/** Preenche uma faixa horizontal entre duas distâncias do tornozelo. */
function footBand(
  p: PixelPainter,
  at: FootPoint,
  fromOut: number,
  toOut: number,
  fromDown: number,
  toDown: number,
  color: string,
) {
  for (let down = fromDown; down <= toDown; down += 1) {
    p.hline(at(fromOut, down).x, at(toOut, down).x, at(0, down).y, color);
  }
}

function drawLightSneaker(p: PixelPainter, at: FootPoint) {
  // Cano, corpo do tênis e biqueira
  drawLimb(p, [at(0, -7), at(2, 3)], 10.6, 9.6, R_SKY, null);
  drawLimb(p, [at(-2, 4), at(9, 4.4)], 7.6, 6.6, R_SKY);
  drawLimb(p, [at(-3, 6.4), at(8, 6.6)], 5, 4.4, R_CREAM);
  // Língua e cadarços
  drawLimb(p, [at(0.4, -8), at(1.8, 1)], 3.4, 3.8, R_CREAM);
  for (const down of [-6, -3, 0]) {
    const a = at(-3.4, down);
    const b = at(5, down + 1);
    p.line(a.x, a.y, b.x, b.y, R_DARK.base, 0);
  }
  // Raio no lado de fora
  p.poly([at(9, -7), at(5.6, -1), at(8, -1), at(6.6, 4), at(11.4, -3), at(8.8, -3)], R_GOLD.base);
  // Sola grossa com luzinhas
  footBand(p, at, -9.4, 15, 9, 13, R_CREAM.base);
  footBand(p, at, -9.4, 15, 9, 9, '#ffffff');
  footBand(p, at, -9.4, 15, 13, 13, R_CREAM.sh);
  const lights = ['#fde047', '#fb7185', '#4ade80', '#38bdf8'];
  lights.forEach((color, i) => {
    footBand(p, at, -7.4 + i * 6, -5 + i * 6, 10, 12, color);
    p.px(at(-7 + i * 6, 0).x, at(0, 10).y, '#ffffff');
  });
}

function drawSockSandal(p: PixelPainter, at: FootPoint) {
  // Meia de algodão: cano, peito do pé e bico
  drawLimb(p, [at(0, -17), at(0.6, 0)], 10.4, 8.8, R_CREAM, null);
  drawLimb(p, [at(1, -2), at(2.6, 4)], 8.2, 8.6, R_CREAM, null);
  drawLimb(p, [at(-1.6, 5), at(8.8, 4.8)], 7, 6, R_CREAM, null);
  footBand(p, at, -9.4, 9.4, -13, -11, '#dc2626');
  footBand(p, at, -8.8, 8.8, -8, -7, '#2563eb');
  // Dobrinhas da meia
  for (const [out, down] of [[-5, -5], [3, -4]] as const) {
    p.hline(at(out, 0).x, at(out + 4, 0).x, at(0, down).y, R_CREAM.sh);
  }
  // Sola de couro
  footBand(p, at, -9.6, 15.6, 10, 13, R_LEATHER.sh);
  footBand(p, at, -9.6, 15.6, 10, 10, R_LEATHER.hi);
  // Tiras: uma no peito do pé e outra nos dedos, com fivela
  drawLimb(p, [at(-8, -0.6), at(1.4, -2.4), at(9.6, -0.4)], 1.9, 1.9, R_LEATHER);
  drawLimb(p, [at(-8.4, 6.2), at(4, 4.4), at(13.6, 6)], 2, 2, R_LEATHER);
  const buckle = at(5, -1.6);
  p.rect(buckle.x - 2, buckle.y - 2, 5, 5, R_GOLD.base);
  p.rect(buckle.x - 1, buckle.y - 1, 3, 3, R_LEATHER.dk);
  p.px(buckle.x - 2, buckle.y - 2, R_GOLD.spec);
}

export function drawWornHead192(p: PixelPainter, sk: HeroSkeleton192, assetKey: string): void {
  const buf = new PixelPainter(p.width, p.height);
  const cx = sk.head.x;
  const cy = sk.head.y;

  const mask = HERO_KIT_HEADS[assetKey];
  if (mask) {
    // Máscaras acompanham os olhos quando o rosto vira
    mask(buf, cx + (sk.faceTurn ?? 0), cy);
    buf.outline(PIXEL_INK, 2);
    buf.compositeOnto(p);
    return;
  }

  const parody = PARODY_HEADS[assetKey];
  if (parody) {
    parody(buf, cx, cy);
    buf.outline(PIXEL_INK, 2);
    buf.compositeOnto(p);
    return;
  }

  if (assetKey.includes('capacete')) {
    buf.shadedSphere(cx, cy - 6, 31, 28, R_RED, true);
    // Forro escuro na borda interna
    for (let y = cy - 6; y <= cy + 24; y += 1) {
      for (let x = cx - 20; x <= cx + 20; x += 1) {
        buf.px(x, y, null);
      }
    }
    // Chamas laterais laranja/amarelo
    buf.poly(
      [
        { x: cx - 30, y: cy - 6 },
        { x: cx - 22, y: cy - 26 },
        { x: cx - 14, y: cy - 12 },
      ],
      R_ORANGE.base,
    );
    buf.poly(
      [
        { x: cx + 30, y: cy - 6 },
        { x: cx + 22, y: cy - 26 },
        { x: cx + 14, y: cy - 12 },
      ],
      R_ORANGE.base,
    );
    buf.ellipse(cx - 22, cy - 17, 2.5, 4.0, R_GOLD.spec);
    buf.ellipse(cx + 22, cy - 17, 2.5, 4.0, R_GOLD.spec);
    // Pala preta com 3 rebites metálicos
    buf.rect(cx - 24, cy - 12, 48, 6, R_DARK.base);
    buf.hline(cx - 24, cx + 23, cy - 12, R_STEEL.sh);
    for (const rx of [-14, 0, 14]) {
      buf.ellipse(cx + rx, cy - 9, 2.0, 2.0, R_STEEL.spec);
    }
    // Alça com fecho vermelho sob o queixo
    buf.line(cx - 20, cy + 14, cx, cy + 26, R_DARK.base, 1);
    buf.line(cx + 20, cy + 14, cx, cy + 26, R_DARK.base, 1);
    buf.rect(cx - 3, cy + 24, 6, 4, R_RED.base);
    buf.hline(cx - 2, cx + 2, cy + 24, R_RED.spec);
    buf.outline(PIXEL_INK, 2);
    buf.compositeOnto(p);
    return;
  }

  if (assetKey.includes('juliet')) {
    drawJuliet(buf, cx + (sk.faceTurn ?? 0), cy);
    buf.compositeOnto(p);
    return;
  }

  // head_mascara_panela: tampa de panela de pressão 2.5D aço escovado + vapor
  buf.shadedCylinder25D(cx, cy - 30, 26, 6, 10, R_STEEL, R_STEEL.spec);
  buf.rect(cx - 30, cy - 22, 60, 6, R_DARK.base);
  buf.rect(cx + 26, cy - 30, 12, 6, R_DARK.base);
  buf.rect(cx - 6, cy - 40, 12, 8, R_RED.base);
  buf.hline(cx - 5, cx + 5, cy - 40, R_RED.spec);
  // Nuvens de vapor (sempre dentro de y >= 2)
  if (cy - 50 >= 2) {
    buf.ellipse(cx + 3, cy - 46, 3.0, 2.5, '#e2e8f0');
    buf.ellipse(cx + 7, cy - 50, 3.5, 2.8, '#f8fafc');
  }
  buf.outline(PIXEL_INK, 2);
  buf.compositeOnto(p);
}

/** Lente espelhada: do ciano no alto ao laranja embaixo, como óleo na água. */
const MIRROR = ['#d9fbff', '#7ee8fb', '#22b8ee', '#2f6fe4', '#7a4be0', '#d64fae', '#ff8a4a'] as const;

/** Juliet de papelão: armação curva que abraça o rosto, lentes oblíquas espelhadas e fita na ponte. */
function drawJuliet(buf: PixelPainter, cx: number, cy: number) {
  const card = buildColorRamp5('#c08a4e');
  const lensShape = (s: number, grow: number): Point2D[] =>
    (
      [
        [3.4 - grow, -4.6 - grow],
        [12, -7 - grow],
        [21.6 + grow, -6.4 - grow],
        [23.4 + grow, -1.6],
        [19.6 + grow * 0.7, 5.4 + grow],
        [11.6, 7.6 + grow],
        [5.4 - grow * 0.6, 4.4 + grow],
      ] as const
    ).map(([x, y]) => ({ x: cx + s * x, y: cy + y }));
  // Hastes que somem atrás das orelhas
  for (const s of [-1, 1]) {
    drawLimb(buf, [{ x: cx + s * 22, y: cy - 4 }, { x: cx + s * 26.4, y: cy - 2.4 }], 2.4, 2, card);
  }
  // Ponte em arco sobre o nariz
  drawLimb(buf, [{ x: cx - 5, y: cy - 3 }, { x: cx, y: cy - 4.6 }, { x: cx + 5, y: cy - 3 }], 2, 2, card);
  for (const s of [-1, 1]) {
    relief(buf, card, (m) => m.poly(lensShape(s, 2), '#fff'), { depth: 1 });
    const mask = new PixelPainter(buf.width, buf.height);
    mask.poly(lensShape(s, 0), '#fff');
    for (let y = cy - 8; y <= cy + 9; y += 1) {
      for (let x = Math.min(cx, cx + s * 26); x <= Math.max(cx, cx + s * 26); x += 1) {
        if (!mask.get(x, y)) continue;
        // Faixas em curva acompanham o abaulado da lente; dither de um pixel na passagem
        const t = (y - cy + 7) / 14 + ((x - cx - s * 12) / 26) ** 2 * 0.5 + ((x + y) % 2 ? 0.05 : -0.05);
        const i = Math.max(0, Math.min(MIRROR.length - 1, Math.floor(t * MIRROR.length)));
        const edge = !mask.get(x, y - 1) || !mask.get(x + 1, y);
        buf.px(x, y, edge ? '#1b3f8f' : MIRROR[i]!);
      }
    }
    // Reflexo diagonal, sempre vindo do alto-esquerda
    const gx = cx + s * 12.5;
    for (let k = 0; k < 7; k += 1) {
      for (const dx of [0, 1, 4]) {
        const x = Math.round(gx - 1 + dx - k * 0.8);
        const y = cy - 5 + k;
        if (mask.get(x, y) && mask.get(x, y - 1)) buf.px(x, y, '#ffffff');
      }
    }
    // Parafuso na dobradiça
    buf.px(cx + s * 23, cy - 4, '#ffffff');
  }
  // Fita crepe segurando a ponte
  buf.poly([{ x: cx - 3, y: cy - 7 }, { x: cx + 3, y: cy - 6 }, { x: cx + 2, y: cy }, { x: cx - 3, y: cy - 1 }], '#fff3d1');
  buf.line(cx - 2, cy - 4, cx + 2, cy - 3, '#d9c08c', 0);
  buf.outline(PIXEL_INK, 1);
}

export function drawWornWeapon192(p: PixelPainter, sk: HeroSkeleton192, assetKey: string): void {
  const grip = sk.weaponGrip;
  if (!grip) return;

  const buf = new PixelPainter(p.width, p.height);
  const { handleStart: s, handleEnd: e } = grip;
  const dx = e.x - s.x;
  const dy = e.y - s.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  const parody = PARODY_WEAPONS[assetKey];
  if (parody) {
    parody({
      p: buf,
      hand: grip.primaryHand,
      start: s,
      end: e,
      dir: { x: ux, y: uy },
      // Lado de fora do corpo, perpendicular ao cabo
      out: px * (grip.primaryHand.x - sk.torsoTop.x) >= 0 ? { x: px, y: py } : { x: -px, y: -py },
      pull: grip.stringHand,
    });
    buf.outline(PIXEL_INK, 2);
    buf.compositeOnto(p);
    return;
  }

  if (assetKey.includes('rodo')) {
    buf.shadedCapsule(s.x, s.y, e.x, e.y, 3.6, 3.6, R_STEEL);
    buf.shadedSphere(s.x, s.y, 6.0, 6.0, R_GOLD, true);
    buf.poly(
      [
        { x: e.x + px * 19, y: e.y + py * 19 },
        { x: e.x - px * 19, y: e.y - py * 19 },
        { x: e.x - px * 19 + ux * 10, y: e.y - py * 19 + uy * 10 },
        { x: e.x + px * 19 + ux * 10, y: e.y + py * 19 + uy * 10 },
      ],
      R_PURPLE.base,
    );
    buf.line(
      e.x + px * 19 + ux * 12,
      e.y + py * 19 + uy * 12,
      e.x - px * 19 + ux * 12,
      e.y - py * 19 + uy * 12,
      '#22d3ee',
      2,
    );
    buf.ellipse(e.x + px * 21, e.y + py * 21, 2.0, 2.0, '#fde047');
    buf.ellipse(e.x - px * 21 + ux * 8, e.y - py * 21 + uy * 8, 2.0, 2.0, '#22d3ee');
    buf.outline(PIXEL_INK, 2);
    buf.compositeOnto(p);
    return;
  }

  if (assetKey.includes('vassoura')) {
    buf.shadedCapsule(s.x, s.y, e.x, e.y, 3.8, 3.8, R_WOOD);
    // Grip esportivo no meio do cabo
    const mx = s.x + dx * 0.45;
    const my = s.y + dy * 0.45;
    buf.ellipse(mx, my, 5.0, 5.0, R_DARK.base);
    buf.ellipse(mx, my, 2.0, 2.0, R_RED.base);
    // Cerdas douradas com fios individuais
    buf.poly(
      [
        { x: e.x + px * 10, y: e.y + py * 10 },
        { x: e.x - px * 10, y: e.y - py * 10 },
        { x: e.x - px * 18 + ux * 22, y: e.y - py * 18 + uy * 22 },
        { x: e.x + px * 18 + ux * 22, y: e.y + py * 18 + uy * 22 },
      ],
      R_GOLD.base,
    );
    for (let f = -12; f <= 12; f += 6) {
      buf.line(
        e.x + px * f * 0.7 + ux * 4,
        e.y + py * f * 0.7 + uy * 4,
        e.x + px * f + ux * 21,
        e.y + py * f + uy * 21,
        R_ORANGE.base,
        0,
      );
    }
    buf.line(e.x + px * 12, e.y + py * 12, e.x - px * 12, e.y - py * 12, R_DARK.base, 2);
    buf.outline(PIXEL_INK, 2);
    buf.compositeOnto(p);
    return;
  }

  drawFlipFlop(buf, grip.primaryHand, { x: ux, y: uy });
  buf.outline(PIXEL_INK, 2);
  buf.compositeOnto(p);
}

/** Meia largura da sola, do calcanhar (t = 0) ao bico (t = 1): fina no arco, larga nos dedos. */
function soleHalfWidth(t: number): number {
  const heel = 8.2 * Math.sqrt(Math.max(0, 1 - ((0.2 - Math.min(t, 0.2)) / 0.2) ** 2));
  const arch = t < 0.2 ? 0 : Math.sin(Math.min(1, (t - 0.2) / 0.5) * Math.PI) * -1;
  const ball = t < 0.35 ? 0 : 3.2 * Math.sin(Math.min(1, (t - 0.35) / 0.35) * (Math.PI / 2));
  const toe = t < 0.76 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 0.76) / 0.24) ** 2));
  return (heel + arch + ball) * toe;
}

/** Chinelo de dedo visto de cima, seguro pelo calcanhar e apontado para o alvo. */
function drawFlipFlop(p: PixelPainter, hand: Point2D, dir: Point2D) {
  const length = 46;
  const at = (along: number, across: number): Point2D => ({
    x: hand.x + dir.x * (along - 8) - dir.y * across,
    y: hand.y + dir.y * (along - 8) + dir.x * across,
  });
  const reach = length + 14;
  for (let y = Math.floor(hand.y - reach); y <= hand.y + reach; y += 1) {
    for (let x = Math.floor(hand.x - reach); x <= hand.x + reach; x += 1) {
      const rx = x - hand.x;
      const ry = y - hand.y;
      const along = rx * dir.x + ry * dir.y + 8;
      const across = -rx * dir.y + ry * dir.x;
      const t = along / length;
      if (t < 0 || t > 1) continue;
      const half = soleHalfWidth(t);
      // Borracha branca na borda, palmilha azul com textura no miolo
      if (Math.abs(across) > half) continue;
      const inner = Math.abs(across) < half - 2.2 && t > 0.05 && t < 0.95;
      const dots = (Math.round(along) + 2 * Math.round(across)) % 5 === 0;
      const lit = x - y * 0.2 < hand.x + dir.x * 14 - hand.y * 0.2 - 2;
      p.px(x, y, inner ? (dots ? '#0ea5e9' : '#38bdf8') : lit ? '#ffffff' : R_CREAM.sh);
    }
  }
  // Tiras em Y saindo do pino entre os dedos
  const post = at(length * 0.76, 0);
  for (const s of [-1, 1]) {
    drawLimb(p, [post, at(length * 0.62, s * 5.6), at(length * 0.42, s * 7.6)], 2, 2.2, R_GOLD);
  }
  p.ellipse(post.x, post.y, 2, 2, R_GOLD.spec);
}
