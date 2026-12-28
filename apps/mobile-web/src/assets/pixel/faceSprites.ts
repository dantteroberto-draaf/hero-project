import type { AvatarConfig, BeardStyle, EarStyle, EyeStyle, MouthStyle, NoseStyle } from '@hero/shared';
import type { HeroSkeleton192 } from './heroPixelSprites';
import { PIXEL_INK, PixelPainter, type ColorRamp5, type Point2D } from './pixelPainter';
import { drawLimb, drawLock } from './spriteShapes';

/**
 * Orelhas, barbas e as feições mais caricatas do rosto (192×256).
 * Referência: centro da cabeça; olhos em x ±10, nariz em y +3..+12 e boca em y +12..+24.
 */

const GOLD = { light: '#ffe45c', base: '#fbc11d', dark: '#a85f0c' };

/* ===================== Orelhas ===================== */

export function drawEars192(
  p: PixelPainter,
  head: Point2D,
  headRx: number,
  style: EarStyle,
  skin: ColorRamp5,
): void {
  for (const side of [-1, 1] as const) {
    const x = head.x + side * (headRx - 1);
    const y = head.y + 2;
    const at = (out: number, down: number): Point2D => ({ x: x + out * side, y: y + down });

    if (style === 'abano') {
      // Orelhão aberto, com dobra e concha funda
      p.shadedSphere(at(6, 0).x, y - 1, 9.4, 11.6, skin, false);
      p.ellipse(at(6.6, 0).x, y - 1, 5.8, 8, skin.sh);
      p.ellipse(at(5, 0).x, y + 0.6, 3.4, 5.2, skin.dk);
      drawLimb(p, [at(3, -8), at(9.6, -7.4), at(12.4, 0)], 1.8, 1.4, skin, null);
      continue;
    }
    if (style === 'pontuda') {
      p.poly([at(-2, -7), at(7, -11), at(16, -19), at(11.4, -4), at(6, 6), at(-1, 8)], side < 0 ? skin.hi : skin.sh);
      p.poly([at(-1, -5), at(6.4, -8.4), at(12, -13.6), at(8.6, -3), at(4, 4), at(0, 5)], skin.base);
      p.poly([at(1, -3), at(6, -6), at(9, -9), at(6, -1), at(2, 3)], skin.dk);
      continue;
    }
    const [rx, ry] = style === 'pequena' ? [3.4, 4.6] : [5, 7.2];
    p.shadedSphere(x, y, rx, ry, skin, false);
    p.ellipse(x - side * 0.5, y, rx * 0.44, ry * 0.56, skin.sh);

    if (style === 'brinco_argola') {
      const c = at(2.4, 12);
      for (let deg = 0; deg < 360; deg += 8) {
        const a = (deg * Math.PI) / 180;
        const tone = deg > 170 && deg < 280 ? GOLD.light : deg < 90 ? GOLD.dark : GOLD.base;
        p.rect(c.x + Math.cos(a) * 4.6 - 0.5, c.y + Math.sin(a) * 5.2 - 0.5, 2, 2, tone);
      }
    } else if (style === 'alargador') {
      p.ellipse(at(1.6, 0).x, y + 7.4, 4.8, 5, skin.base);
      p.ellipse(at(1.6, 0).x, y + 7.6, 3.8, 4, '#0f766e');
      p.ellipse(at(1.6, 0).x, y + 7.6, 2.4, 2.6, PIXEL_INK);
      p.px(at(1.6, 0).x - 2, y + 5.4, '#5eead4');
    }
  }
}

/* ===================== Barbas ===================== */

/** Metade da largura do rosto (oval) em cada altura, para a barba abraçar o queixo. */
function jawHalf(dy: number): number {
  if (dy < 10) return 23.4;
  return 23.4 * Math.sqrt(Math.max(0, 1 - ((dy - 6) / 23) ** 2));
}

function beardMass(
  p: PixelPainter,
  cx: number,
  cy: number,
  hair: ColorRamp5,
  { top, bottom, grow, mouthGap }: { top: (off: number) => number; bottom: number; grow: number; mouthGap: boolean },
) {
  for (let dy = 0; dy <= bottom; dy += 1) {
    const half = Math.max(jawHalf(Math.min(dy, 22)), dy > 22 ? 14 : 0) + grow * Math.min(1, dy / 14);
    const taper = dy > 22 ? Math.sqrt(Math.max(0, 1 - ((dy - 22) / (bottom - 21)) ** 2)) : 1;
    const w = half * taper;
    for (let x = -Math.round(w); x <= w; x += 1) {
      if (dy < top(Math.abs(x))) continue;
      // Boca respira: a pele aparece em volta dos lábios
      if (mouthGap && (x / 13.6) ** 2 + ((dy - 18) / 6.4) ** 2 < 1) continue;
      const u = x / Math.max(1, w);
      const curl = Math.sin(x * 0.9 + dy * 0.55) + Math.sin(x * 0.35 - dy * 0.8);
      let tone = hair.base;
      if (u < -0.45 && curl > 0.2) tone = hair.hi;
      else if (u > 0.5 || dy > bottom - 4) tone = hair.sh;
      else if (curl < -1.1) tone = hair.sh;
      else if (curl > 1.35) tone = hair.hi;
      p.px(cx + x, cy + dy, tone);
    }
  }
}

/** Parte da barba que fica no rosto. A boca e o nariz são pintados depois, por cima. */
export function drawFaceBeard192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  style: BeardStyle,
  hair: ColorRamp5,
  skin: ColorRamp5,
): void {
  if (style === 'nenhuma') return;
  const turn = sk.faceTurn ?? 0;
  const cx = sk.head.x;
  const fx = cx + turn;
  const cy = sk.head.y;

  if (style === 'bigode_fino') {
    for (const s of [-1, 1]) {
      p.line(fx + s, cy + 12, fx + s * 7, cy + 12, hair.base, 1);
      p.line(fx + s * 7, cy + 12, fx + s * 13, cy + 9, hair.base, 0);
      p.line(fx + s * 7, cy + 11, fx + s * 12, cy + 8, hair.sh, 0);
    }
    return;
  }
  if (style === 'bigode_cheio') {
    drawMustache(p, fx, cy, hair, 1);
    return;
  }
  if (style === 'cavanhaque') {
for (const [from, to, len, w] of [[-7, -4, 34, 8], [7, 4, 34, 8], [0, 0, 38, 11]] as const) {
      drawLock(p, { x: fx + from, y: cy + 23 }, { x: fx + from, y: cy + 29 }, { x: fx + to, y: cy + len }, w, hair, {
        belly: 1,
        tip: 1.6,
      });
    }
    for (const s of [-1, 1]) p.line(fx + s * 2, cy + 12, fx + s * 9, cy + 13, hair.base, 1);
    return;
  }
  if (style === 'barba_por_fazer') {
    // Sombra de barba: pontilhado sobre a pele, sem volume
    for (let dy = 9; dy <= 28; dy += 1) {
      const half = jawHalf(Math.min(dy, 24)) - 1;
      for (let x = -Math.round(half); x <= half; x += 1) {
        const off = Math.abs(x);
        if (dy < 12 && off < 15) continue;
        if (!p.get(cx + x, cy + dy)) continue;
        const grain = (x * 3 + dy * 5) % 4;
        if ((x + dy) % 2 === 0) p.px(cx + x, cy + dy, grain === 0 ? hair.sh : skin.dk);
      }
    }
    return;
  }
  if (style === 'costeletas') {
    for (const s of [-1, 1]) {
      const at = (x: number, y: number): Point2D => ({ x: cx + s * x, y: cy + y });
      drawLock(p, at(22, -6), at(24, 8), at(12, 21), 11, hair, { belly: 1, tip: 3 });
      drawLock(p, at(20, 2), at(22, 12), at(13, 24), 7, hair, { belly: 1, tip: 2 });
    }
    return;
  }
  // Lenhador e barbona partem da mesma massa cheia
  beardMass(p, cx, cy, hair, {
    top: (off) => (off > 19 ? 0 : off > 14 ? 9 - (off - 14) * 1.4 : 12),
    bottom: style === 'barba_longa' ? 34 : 36,
    grow: 2.4,
    mouthGap: true,
  });
  drawMustache(p, fx, cy, hair, 0.86);
}

function drawMustache(p: PixelPainter, cx: number, cy: number, hair: ColorRamp5, scale: number) {
  for (const s of [-1, 1]) {
    const at = (x: number, y: number): Point2D => ({ x: cx + s * x * scale, y: cy + y });
    drawLock(p, at(0, 12), at(9, 9), at(16, 17), 8 * scale, hair, { belly: 1, tip: 1.6 });
    drawLock(p, at(1, 12), at(8, 12), at(12, 17), 5 * scale, hair, { belly: 1, tip: 1.4, merge: true });
  }
}

/** Barbona: a parte que cai do queixo e cobre a gola da roupa. */
export function drawHangingBeard192(
  canvas: PixelPainter,
  sk: HeroSkeleton192,
  avatar: AvatarConfig,
  hair: ColorRamp5,
): void {
  if (avatar.beardStyle !== 'barba_longa') return;
  const buf = new PixelPainter(canvas.width, canvas.height);
  const { x: cx, y: cy } = sk.head;
  const locks: readonly (readonly [number, number, number, number])[] = [
    [-15, -13, 46, 11],
    [15, 12, 45, 11],
    [-9, -8, 55, 12],
    [9, 8, 54, 12],
    [0, 1, 62, 15],
  ];
  for (const [from, to, len, w] of locks) {
    drawLock(buf, { x: cx + from, y: cy + 25 }, { x: cx + from * 1.25, y: cy + 38 }, { x: cx + to, y: cy + len }, w, hair, {
      belly: 0.9,
      tip: 1.4,
    });
  }
  // Prendedor de miçanga na ponta
  buf.rect(cx - 4, cy + 50, 10, 4, GOLD.base);
  buf.hline(cx - 4, cx + 5, cy + 50, GOLD.light);
  buf.hline(cx - 4, cx + 5, cy + 53, GOLD.dark);
  buf.outline(PIXEL_INK, 2);
  // Emenda com o queixo sem traço preto atravessado
  for (let y = 0; y < cy + 28; y += 1) for (let x = 0; x < buf.width; x += 1) buf.px(x, y, null);
  buf.compositeOnto(canvas);
}

/* ===================== Olhos ===================== */

const NEW_EYES = new Set<EyeStyle>(['vesgo', 'arregalado', 'sono', 'estrela', 'piscadinha']);

export function isNewEyeStyle(style: EyeStyle): boolean {
  return NEW_EYES.has(style);
}

export function drawNewEyes192(
  p: PixelPainter,
  style: EyeStyle,
  side: -1 | 1,
  ex: number,
  ey: number,
  skin: ColorRamp5,
  iris: string,
): void {
  const eyeball = (rx: number, ry: number) => {
    p.ellipse(ex, ey, rx + 1, ry + 1, PIXEL_INK);
    p.ellipse(ex, ey, rx, ry, '#ffffff');
    p.hline(ex - rx * 0.6, ex + rx * 0.6, ey + ry - 0.5, '#cbd5e1');
  };
  const pupil = (x: number, y: number, r: number) => {
    p.ellipse(x, y, r + 1, r + 1, iris);
    p.ellipse(x, y, r, r, PIXEL_INK);
    p.px(x - 1, y - 1, '#ffffff');
  };

  if (style === 'vesgo') {
    // Cada olho procura o nariz numa altura diferente
    eyeball(7, 6.6);
    pupil(ex - side * 3.6, ey + (side < 0 ? 2 : -1.6), 2);
  } else if (style === 'arregalado') {
    eyeball(8, side < 0 ? 8.6 : 7.4);
    p.ellipse(ex, ey + 0.4, 1.8, 1.8, PIXEL_INK);
    p.px(ex - 1, ey - 1, '#ffffff');
    // Veinhas de quem viu o boleto
    p.line(ex + side * 7, ey - 3, ex + side * 4, ey - 2, '#f87171', 0);
    p.line(ex + side * 7, ey + 3, ex + side * 5, ey + 3, '#f87171', 0);
  } else if (style === 'sono') {
    p.rect(ex - 6, ey, 13, 5, '#ffffff');
    pupil(ex, ey + 2, 1.6);
    // Pálpebra caída e olheira
    p.rect(ex - 7, ey - 4, 15, 5, skin.sh);
    p.hline(ex - 6, ex + 6, ey - 4, skin.base);
    p.line(ex - 7, ey + 1, ex + 7, ey + 1, PIXEL_INK, 0);
    p.hline(ex - 5, ex + 5, ey + 5, PIXEL_INK);
    p.line(ex - 5, ey + 7, ex, ey + 8, skin.dk, 0);
    p.line(ex, ey + 8, ex + 5, ey + 7, skin.dk, 0);
  } else if (style === 'estrela') {
    eyeball(7.4, 7);
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 2.6 : 6;
      return { x: ex + 0.5 + Math.cos(a) * r, y: ey + 0.5 + Math.sin(a) * r };
    });
    p.poly(pts, GOLD.base);
    p.rect(ex - 1, ey - 2, 2, 2, '#fff8c4');
  } else if (side < 0) {
    // Piscadinha: olho aberto e brilhando de um lado...
    eyeball(6.6, 6.2);
    pupil(ex + 1, ey + 0.4, 2.4);
    p.rect(ex - 1, ey - 2, 2, 2, '#ffffff');
  } else {
    // ...e fechado em arco do outro
    p.line(ex - 6, ey + 2, ex - 2, ey - 1, PIXEL_INK, 1);
    p.line(ex - 2, ey - 1, ex + 3, ey - 1, PIXEL_INK, 1);
    p.line(ex + 3, ey - 1, ex + 7, ey + 2, PIXEL_INK, 1);
    p.line(ex + 7, ey - 2, ex + 9, ey - 4, PIXEL_INK, 0);
    p.hline(ex - 3, ex + 4, ey + 5, skin.sh);
  }
}

/* ===================== Narizes ===================== */

export function drawNewNose192(
  p: PixelPainter,
  style: NoseStyle,
  cx: number,
  cy: number,
  skin: ColorRamp5,
): boolean {
  if (style === 'gancho') {
    p.poly(
      [
        { x: cx - 2, y: cy + 1 },
        { x: cx + 2, y: cy + 1 },
        { x: cx + 8, y: cy + 7 },
        { x: cx + 6, y: cy + 13 },
        { x: cx + 3, y: cy + 11 },
        { x: cx - 3, y: cy + 11 },
      ],
      skin.base,
    );
    p.line(cx + 1, cy + 1, cx + 7, cy + 6, skin.hi, 0);
    p.line(cx + 8, cy + 7, cx + 6, cy + 13, PIXEL_INK, 0);
    p.line(cx + 6, cy + 13, cx + 3, cy + 11, PIXEL_INK, 0);
    p.hline(cx - 3, cx + 2, cy + 11, PIXEL_INK);
    p.vline(cx - 3, cy + 3, cy + 10, skin.sh);
    return true;
  }
  if (style === 'porquinho') {
    p.ellipse(cx, cy + 7.5, 7, 5, skin.dk);
    p.ellipse(cx, cy + 7, 6, 4.2, skin.base);
    p.hline(cx - 3, cx + 3, cy + 4, skin.hi);
    p.ellipse(cx - 2.4, cy + 7.6, 1.2, 2, PIXEL_INK);
    p.ellipse(cx + 2.6, cy + 7.6, 1.2, 2, PIXEL_INK);
    return true;
  }
  if (style === 'comprido') {
    // Escorre até quase a boca
    p.poly(
      [
        { x: cx - 2, y: cy - 2 },
        { x: cx + 2, y: cy - 2 },
        { x: cx + 5, y: cy + 10 },
        { x: cx + 3, y: cy + 14 },
        { x: cx - 3, y: cy + 14 },
        { x: cx - 5, y: cy + 10 },
      ],
      skin.base,
    );
    p.line(cx - 1, cy - 2, cx - 3, cy + 10, skin.hi, 0);
    p.line(cx + 2, cy - 1, cx + 5, cy + 10, skin.sh, 0);
    p.line(cx - 5, cy + 11, cx - 3, cy + 14, skin.dk, 0);
    p.hline(cx - 3, cx + 3, cy + 14, PIXEL_INK);
    p.line(cx + 5, cy + 10, cx + 4, cy + 14, PIXEL_INK, 0);
    p.px(cx - 2, cy + 12, PIXEL_INK);
    p.px(cx + 2, cy + 12, PIXEL_INK);
    return true;
  }
  if (style === 'bolinha') {
    p.ellipse(cx + 0.5, cy + 8, 5.6, 5.6, skin.dk);
    p.ellipse(cx, cy + 7.5, 4.8, 4.8, '#e8685a');
    p.ellipse(cx - 1, cy + 6.4, 3, 2.8, '#ff9a86');
    p.rect(cx - 2, cy + 5, 2, 2, '#ffe1d6');
    return true;
  }
  return false;
}

/* ===================== Bocas ===================== */

export function drawNewMouth192(
  p: PixelPainter,
  style: MouthStyle,
  cx: number,
  cy: number,
  lip: string,
  skin: ColorRamp5,
): boolean {
  if (style === 'lingua_fora') {
    p.poly(
      [
        { x: cx - 10, y: cy + 14 },
        { x: cx + 11, y: cy + 14 },
        { x: cx + 7, y: cy + 21 },
        { x: cx - 6, y: cy + 21 },
      ],
      lip,
    );
    p.rect(cx - 8, cy + 15, 17, 2, '#ffffff');
    p.ellipse(cx + 3, cy + 23, 5.6, 5.4, lip);
    p.rect(cx - 1, cy + 18, 9, 5, '#fb7185');
    p.ellipse(cx + 3.4, cy + 23, 4.4, 4.2, '#fb7185');
    p.vline(cx + 3, cy + 19, cy + 24, '#e11d48');
    p.px(cx + 1, cy + 23, '#fecdd3');
    return true;
  }
  if (style === 'dente_faltando') {
    p.poly(
      [
        { x: cx - 12, y: cy + 13 },
        { x: cx + 12, y: cy + 13 },
        { x: cx + 8, y: cy + 23 },
        { x: cx - 8, y: cy + 23 },
      ],
      lip,
    );
    // Sobraram estes
    p.rect(cx - 9, cy + 14, 5, 4, '#ffffff');
    p.rect(cx + 2, cy + 14, 4, 4, '#fff4d6');
    p.rect(cx + 7, cy + 14, 3, 3, '#ffffff');
    p.rect(cx - 3, cy + 20, 4, 3, '#ffffff');
    p.ellipse(cx + 4, cy + 21, 3, 1.6, '#fb7185');
    return true;
  }
  if (style === 'grito') {
    p.ellipse(cx, cy + 19, 10, 8, lip);
    p.ellipse(cx, cy + 19, 8.6, 6.8, '#5b1025');
    p.rect(cx - 6, cy + 13, 13, 3, '#ffffff');
    p.ellipse(cx, cy + 23.6, 5.6, 2.6, '#fb7185');
    p.vline(cx, cy + 17, cy + 19, '#e11d48');
    p.vline(cx - 12, cy + 15, cy + 22, skin.sh);
    p.vline(cx + 12, cy + 15, cy + 22, skin.sh);
    return true;
  }
  if (style === 'biquinho') {
    p.ellipse(cx, cy + 16, 5, 2.8, '#be123c');
    p.ellipse(cx, cy + 19.6, 4.4, 2.8, '#e11d48');
    p.hline(cx - 5, cx + 5, cy + 18, lip);
    p.px(cx - 2, cy + 15, '#fda4af');
    p.px(cx - 1, cy + 20, '#fecdd3');
    p.px(cx - 8, cy + 17, skin.sh);
    p.px(cx + 8, cy + 17, skin.sh);
    return true;
  }
  if (style === 'palito') {
    p.line(cx - 8, cy + 16, cx, cy + 18, lip, 1);
    p.line(cx, cy + 18, cx + 8, cy + 16, lip, 1);
    p.hline(cx - 3, cx + 4, cy + 21, skin.sh);
    // Palito de dente no canto, com contorno próprio para ler em qualquer pele
    p.line(cx + 5, cy + 18, cx + 17, cy + 23, PIXEL_INK, 1);
    p.line(cx + 5, cy + 17, cx + 17, cy + 22, '#f1ddb0', 0);
    p.line(cx + 6, cy + 18, cx + 16, cy + 22, '#c9a873', 0);
    return true;
  }
  return false;
}
