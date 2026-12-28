import { PIXEL_INK, PixelPainter, buildColorRamp5, type ColorRamp5, type PixelRun } from './pixelPainter';
import { FABRIC } from './suitSprites';

const R_STEEL = buildColorRamp5('#cbd5e1');
const R_DARK = buildColorRamp5('#334155');
const R_RED = buildColorRamp5('#dc2626');
const R_ORANGE = buildColorRamp5('#f97316');
const R_GOLD = buildColorRamp5('#facc15');
const R_CREAM = buildColorRamp5('#fffdf5');
const R_BLUE = buildColorRamp5('#2563eb');
const R_SKY = buildColorRamp5('#0ea5e9');
const R_CYAN = buildColorRamp5('#06b6d4');
const R_LEATHER = buildColorRamp5('#92400e');
const R_WOOD = buildColorRamp5('#b45309');
const R_PURPLE = buildColorRamp5('#7e22ce');

type Drawer = (p: PixelPainter) => void;

interface MiniSuitCut {
  torso: ColorRamp5;
  sleeve: ColorRamp5;
  leg: ColorRamp5;
  /** Última linha da perna: 22 = bermuda, 28 = calça comprida. */
  legBottom: number;
}

/** Molde comum dos ícones de traje: camisa com mangas e as duas pernas. */
function miniSuit(p: PixelPainter, { torso, sleeve, leg, legBottom }: MiniSuitCut) {
  p.poly([{ x: 9, y: 4 }, { x: 9, y: 11 }, { x: 6, y: 13 }, { x: 2, y: 10 }, { x: 5, y: 5 }], sleeve.base);
  p.line(4, 6, 2, 10, sleeve.hi, 0);
  p.poly([{ x: 22, y: 4 }, { x: 26, y: 5 }, { x: 29, y: 10 }, { x: 25, y: 13 }, { x: 22, y: 11 }], sleeve.sh);
  p.rect(8, 16, 16, 4, leg.base);
  p.rect(8, 18, 6, legBottom - 17, leg.base);
  p.rect(18, 18, 6, legBottom - 17, leg.base);
  p.vline(8, 17, legBottom, leg.hi);
  p.vline(23, 17, legBottom, leg.sh);
  p.vline(13, 20, legBottom, leg.sh);
  p.rect(8, 4, 16, 13, torso.base);
  p.vline(8, 4, 16, torso.hi);
  p.rect(22, 4, 2, 13, torso.sh);
  p.hline(8, 23, 16, torso.dk);
  // Decote
  for (let x = 13; x <= 18; x += 1) p.px(x, 4, null);
  for (let x = 14; x <= 17; x += 1) p.px(x, 5, null);
}

function miniStar(p: PixelPainter, cx: number, top: number, fill: string) {
  p.vline(cx, top, top + 1, fill);
  p.hline(cx - 3, cx + 3, top + 2, fill);
  p.hline(cx - 2, cx + 2, top + 3, fill);
  p.hline(cx - 2, cx + 2, top + 4, fill);
  p.hline(cx - 3, cx - 2, top + 5, fill);
  p.hline(cx + 2, cx + 3, top + 5, fill);
}

/** Molde dos ícones de cinto: a volta completa vista de cima, com a frente mais larga. */
function beltLoop(p: PixelPainter, r: ColorRamp5) {
  for (let deg = 0; deg < 360; deg += 1) {
    const rad = (deg * Math.PI) / 180;
    const x = 15.5 + Math.cos(rad) * 12.6;
    const y = 13 + Math.sin(rad) * 5.4;
    const front = Math.sin(rad) > -0.15;
    if (front) {
      p.vline(x, y - 1, y + 3, x > 22 ? r.sh : r.base);
      p.px(x, y - 1, r.hi);
      p.px(x, y + 3, r.dk);
    } else {
      p.vline(x, y - 1, y + 1, r.dk);
    }
  }
}

const ITEM_25D_DRAWERS: Readonly<Record<string, Drawer>> = {
  // === HEAD (3) ===
  head_mascara_panela: (p) => {
    // Tampa de panela de pressão 2.5D em perspectiva 3/4 + vapor
    p.shadedCylinder25D(15, 16, 11, 4, 4, R_STEEL, R_STEEL.spec);
    p.shadedSphere(15, 15, 10, 5, R_STEEL, true);
    p.shadedCylinder25D(15, 18, 12, 4, 2, R_DARK, R_DARK.hi);
    // Cabo lateral em perspectiva
    p.shadedBox25D(24, 15, 5, 3, 2, -2, R_DARK);
    // Válvula vermelha no topo
    p.shadedCylinder25D(15, 8, 3, 1.5, 4, R_RED, R_RED.spec);
    p.shadedCylinder25D(15, 11, 1.8, 1, 2, R_STEEL, R_STEEL.spec);
    p.outline(PIXEL_INK);
    // Vapor suave (sem outline preto)
    p.px(16, 5, '#e2e8f0');
    p.px(17, 3, '#f8fafc');
    p.px(19, 2, '#f8fafc');
  },

  head_oculos_juliet_papelao: (p) => {
    // Hastes laterais indo para trás (perspectiva 3/4!)
    p.line(4, 14, 10, 9, R_LEATHER.dk, 1);
    p.line(23, 12, 28, 10, R_LEATHER.sh, 1);
    // Lente esquerda (mais próxima / maior)
    p.shadedBox25D(4, 13, 10, 8, 2, -2, R_GOLD);
    p.rect(5, 14, 8, 6, R_CYAN.base);
    p.line(6, 14, 11, 19, '#ffffff', 0);
    p.line(8, 14, 12, 18, R_CYAN.spec, 0);
    // Lente direita (perspectiva recuada)
    p.shadedBox25D(17, 12, 9, 7, 2, -2, R_GOLD);
    p.rect(18, 13, 7, 5, R_CYAN.base);
    p.line(19, 13, 23, 17, '#ffffff', 0);
    // Fita crepe bege na ponte
    p.rect(13, 14, 5, 3, '#fef3c7');
    p.hline(13, 17, 14, '#fde68a');
    p.outline(PIXEL_INK);
  },

  head_capacete_moto_heroi: (p) => {
    // Capacete aberto esférico 2.5D girado em 3/4
    p.shadedSphere(16, 15, 11, 10, R_RED, true);
    // Recorte escuro interno mostrando profundidade 3D do capacete
    p.ellipse(19, 18, 6.5, 5.5, '#1e1b2e');
    p.ellipse(20, 18, 4.5, 4, '#2d2642');
    // Chamas laterais 3D
    p.poly(
      [
        { x: 6, y: 17 },
        { x: 10, y: 7 },
        { x: 13, y: 14 },
        { x: 16, y: 8 },
        { x: 15, y: 16 },
      ],
      R_ORANGE.base,
    );
    p.poly(
      [
        { x: 8, y: 16 },
        { x: 11, y: 10 },
        { x: 13, y: 15 },
      ],
      R_GOLD.spec,
    );
    // Pala preta curva em perspectiva
    p.poly(
      [
        { x: 10, y: 12 },
        { x: 26, y: 11 },
        { x: 29, y: 15 },
        { x: 12, y: 16 },
      ],
      R_DARK.base,
    );
    p.hline(12, 26, 12, R_DARK.hi);
    p.px(15, 14, R_STEEL.spec);
    p.px(21, 13, R_STEEL.spec);
    // Alça de queixo
    p.line(13, 23, 21, 26, R_DARK.base, 0);
    p.rect(19, 25, 3, 2, R_RED.base);
    p.outline(PIXEL_INK);
  },

  // === CAPE (2) ===
  cape_toalha_mesa_xadrez: (p) => {
    // Capa esvoaçante em ondas 3D
    p.poly(
      [
        { x: 9, y: 5 },
        { x: 21, y: 4 },
        { x: 27, y: 23 },
        { x: 20, y: 26 },
        { x: 12, y: 23 },
        { x: 5, y: 25 },
      ],
      R_RED.base,
    );
    // Sombra profunda de dobra lateral esquerda
    p.poly(
      [
        { x: 9, y: 5 },
        { x: 13, y: 5 },
        { x: 12, y: 23 },
        { x: 5, y: 25 },
      ],
      R_RED.dk,
    );
    // Xadrez seguindo a perspectiva
    for (let y = 7; y < 23; y += 5) {
      for (let x = 7; x < 26; x += 5) {
        if ((Math.floor(x / 5) + Math.floor(y / 5)) % 2 === 0 && p.get(x + 1, y + 1)) {
          p.rect(x, y, 3, 3, R_CREAM.base);
        }
      }
    }
    // Mancha de molho de tomate
    p.ellipse(19, 19, 3.5, 2.5, '#7f1d1d');
    p.px(22, 22, '#991b1b');
    // Nó no colarinho
    p.shadedSphere(15, 5, 3, 2.2, R_RED, true);
    p.outline(PIXEL_INK);
  },

  cape_lona_circo_azul: (p) => {
    p.poly(
      [
        { x: 9, y: 4 },
        { x: 21, y: 4 },
        { x: 28, y: 23 },
        { x: 19, y: 25 },
        { x: 11, y: 22 },
        { x: 4, y: 24 },
      ],
      R_BLUE.base,
    );
    // Dobra escura 3D esquerda + vinco central
    p.poly(
      [
        { x: 9, y: 4 },
        { x: 14, y: 4 },
        { x: 11, y: 22 },
        { x: 4, y: 24 },
      ],
      R_BLUE.dk,
    );
    p.line(18, 5, 22, 23, R_BLUE.hi, 1);
    p.line(14, 6, 15, 21, R_BLUE.sh, 0);
    // Barra dourada curva dupla
    p.poly(
      [
        { x: 4, y: 21 },
        { x: 11, y: 19 },
        { x: 19, y: 22 },
        { x: 28, y: 20 },
        { x: 28, y: 23 },
        { x: 19, y: 25 },
        { x: 11, y: 22 },
        { x: 4, y: 24 },
      ],
      R_GOLD.base,
    );
    p.line(5, 21, 11, 19, R_GOLD.spec, 0);
    p.line(19, 22, 27, 20, R_GOLD.spec, 0);
    p.px(7, 22, R_DARK.base);
    p.px(25, 21, R_DARK.base);
    p.outline(PIXEL_INK);
  },

  // === TRAJES (6): peça inteira, do ombro à barra ===
  suit_uniforme_pelada: (p) => {
    miniSuit(p, { torso: FABRIC.teal, sleeve: FABRIC.teal, leg: FABRIC.white, legBottom: 22 });
    for (const x of [12, 16, 20]) p.vline(x, 8, 16, FABRIC.orange.base);
    p.hline(3, 6, 12, FABRIC.white.base);
    p.hline(25, 28, 12, FABRIC.white.base);
    p.rect(13, 10, 7, 5, FABRIC.white.spec);
    p.vline(14, 11, 13, FABRIC.navy.base);
    p.rect(16, 11, 3, 3, FABRIC.navy.base);
    p.px(17, 12, FABRIC.white.spec);
    p.vline(8, 18, 22, FABRIC.teal.base);
    p.vline(23, 18, 22, FABRIC.teal.sh);
    p.outline(PIXEL_INK);
  },

  suit_junino_remendado: (p) => {
    miniSuit(p, { torso: FABRIC.white, sleeve: FABRIC.white, leg: FABRIC.denim, legBottom: 28 });
    // Xadrez só onde há camisa
    for (let y = 4; y <= 16; y += 1) {
      for (let x = 2; x <= 29; x += 1) {
        if (!p.get(x, y)) continue;
        const warp = x % 4 < 2;
        const weft = y % 4 < 2;
        if (warp && weft) p.px(x, y, FABRIC.navy.base);
        else if (warp || weft) p.px(x, y, x > 21 ? FABRIC.red.sh : FABRIC.red.base);
      }
    }
    p.poly([{ x: 12, y: 4 }, { x: 20, y: 4 }, { x: 16, y: 10 }], FABRIC.yellow.base);
    p.rect(9, 20, 4, 4, FABRIC.pink.base);
    p.rect(19, 23, 4, 4, FABRIC.green.base);
    p.hline(9, 12, 20, FABRIC.pink.hi);
    p.hline(19, 22, 23, FABRIC.green.hi);
    p.outline(PIXEL_INK);
  },

  suit_sindico_plantao: (p) => {
    miniSuit(p, { torso: FABRIC.white, sleeve: FABRIC.white, leg: FABRIC.navy, legBottom: 28 });
    for (const x of [9, 12, 20, 22]) p.vline(x, 6, 16, FABRIC.blue.spec);
    p.poly([{ x: 14, y: 5 }, { x: 18, y: 5 }, { x: 18, y: 13 }, { x: 16, y: 16 }, { x: 14, y: 13 }], FABRIC.red.base);
    p.hline(14, 17, 8, FABRIC.yellow.base);
    p.hline(14, 17, 11, FABRIC.yellow.base);
    p.rect(9, 9, 4, 5, FABRIC.white.spec);
    p.hline(9, 12, 9, FABRIC.green.base);
    p.vline(20, 7, 10, FABRIC.blue.base);
    p.vline(22, 7, 10, PIXEL_INK);
    p.outline(PIXEL_INK);
  },

  suit_gari_reluzente: (p) => {
    miniSuit(p, { torso: FABRIC.orange, sleeve: FABRIC.orange, leg: FABRIC.orange, legBottom: 28 });
    p.rect(8, 10, 16, 2, FABRIC.steel.spec);
    p.rect(8, 14, 16, 2, FABRIC.steel.hi);
    for (const x of [8, 18]) p.rect(x, 23, 6, 2, FABRIC.steel.spec);
    p.poly([{ x: 11, y: 4 }, { x: 16, y: 8 }, { x: 21, y: 4 }], FABRIC.green.base);
    p.vline(16, 8, 18, FABRIC.orange.dk);
    p.px(16, 9, FABRIC.yellow.hi);
    p.outline(PIXEL_INK);
  },

  suit_frevo_turbinado: (p) => {
    miniSuit(p, { torso: FABRIC.yellow, sleeve: FABRIC.red, leg: FABRIC.blue, legBottom: 23 });
    const satin = [FABRIC.yellow, FABRIC.red, FABRIC.blue, FABRIC.green];
    for (let y = 4; y <= 23; y += 1) {
      for (let x = 8; x <= 23; x += 1) {
        if (!p.get(x, y)) continue;
        const ray = Math.floor(((Math.atan2(y - 11, x - 15.5) + Math.PI) / (Math.PI * 2)) * 8);
        const r = satin[(y > 16 ? Math.floor(x / 2) : ray) % 4]!;
        p.px(x, y, x > 21 ? r.sh : r.base);
      }
    }
    p.ellipse(15.5, 11, 2.4, 2.4, FABRIC.yellow.hi);
    p.px(15, 10, '#ffffff');
    p.hline(8, 13, 23, FABRIC.yellow.hi);
    p.hline(18, 23, 23, FABRIC.yellow.hi);
    p.outline(PIXEL_INK);
  },

  suit_vaqueiro_cosmico: (p) => {
    miniSuit(p, { torso: FABRIC.leather, sleeve: FABRIC.leather, leg: FABRIC.leather, legBottom: 28 });
    p.rect(14, 5, 4, 12, FABRIC.purple.sh);
    p.vline(13, 5, 16, FABRIC.yellow.base);
    p.vline(18, 5, 16, FABRIC.yellow.sh);
    for (const y of [8, 11, 14]) p.line(14, y, 17, y + 1, FABRIC.cream.hi, 0);
    for (const x of [10, 21]) {
      p.px(x, 9, FABRIC.yellow.spec);
      p.hline(x - 1, x + 1, 10, FABRIC.yellow.hi);
      p.px(x, 11, FABRIC.yellow.base);
    }
    p.vline(10, 19, 27, FABRIC.purple.base);
    p.vline(21, 19, 27, FABRIC.purple.base);
    p.px(10, 21, '#ffffff');
    p.px(21, 25, '#ffffff');
    p.outline(PIXEL_INK);
  },

  // === WEAPON (3) ===
  weapon_chinelo_arremesso: (p) => {
    // Havaiana 2.5D arredondada em perspectiva isométrica!
    p.ellipse(16, 17, 10, 5.5, R_CREAM.sh);
    p.ellipse(15.5, 14.5, 10, 5.5, R_CREAM.base);
    p.ellipse(15.5, 14.5, 8.2, 4.1, R_SKY.hi);
    // Pontinhos da palmilha
    p.px(11, 14, R_SKY.base);
    p.px(14, 16, R_SKY.base);
    p.px(20, 14, R_SKY.base);
    // Tira amarela em arco 3D
    p.line(10, 16, 18, 11, R_GOLD.base, 1);
    p.line(16, 18, 18, 11, R_GOLD.hi, 1);
    p.px(18, 11, R_GOLD.spec);
    p.outline(PIXEL_INK);
  },

  weapon_vassoura_piacava_turbo: (p) => {
    // Cabo cilíndrico diagonal 2.5D
    p.shadedCapsule(25, 4, 11, 18, 1.8, 1.8, R_WOOD);
    // Fita esportiva
    p.rect(19, 8, 3, 3, R_DARK.base);
    p.px(20, 9, R_RED.base);
    // Cabeçote em perspectiva 3D
    p.shadedBox25D(7, 17, 7, 4, 2, -2, R_DARK);
    // Cerdas volumosas douradas com chamas
    p.poly(
      [
        { x: 6, y: 20 },
        { x: 14, y: 19 },
        { x: 18, y: 26 },
        { x: 4, y: 27 },
      ],
      R_GOLD.base,
    );
    p.line(6, 21, 5, 26, R_ORANGE.base, 1);
    p.line(10, 21, 10, 26, R_WOOD.base, 0);
    p.line(13, 21, 16, 26, R_WOOD.base, 0);
    p.outline(PIXEL_INK);
  },

  weapon_rodo_justica_cosmica: (p) => {
    // Haste cilíndrica inclinada 2.5D
    p.shadedCapsule(22, 6, 12, 20, 1.8, 1.8, R_STEEL);
    // Orbe dourado cósmico 3D no topo
    p.shadedSphere(23, 5, 3.2, 3.2, R_GOLD, true);
    // Cabeçote roxo chanfrado em perspectiva 2.5D
    p.shadedBox25D(4, 18, 17, 5, 4, -3, R_PURPLE);
    // Lâmina ciano luminosa
    p.line(4, 23, 21, 23, '#22d3ee', 0);
    p.line(21, 23, 25, 20, '#67e8f9', 0);
    p.line(4, 24, 21, 24, '#0891b2', 0);
    p.outline(PIXEL_INK);
    // Partículas flutuando
    p.px(7, 9, '#22d3ee');
    p.px(27, 13, '#fde047');
    p.px(26, 4, '#a5f3fc');
  },

  // === CINTOS (6) ===
  belt_pochete_feirante: (p) => {
    beltLoop(p, FABRIC.navy);
    p.rect(6, 14, 20, 12, FABRIC.pink.base);
    p.rect(5, 16, 22, 8, FABRIC.pink.base);
    p.hline(7, 24, 14, FABRIC.pink.spec);
    p.rect(24, 16, 3, 8, FABRIC.pink.sh);
    p.rect(7, 24, 18, 2, FABRIC.pink.sh);
    p.hline(8, 23, 17, FABRIC.steel.spec);
    for (let i = 0; i < 16; i += 1) {
      const zig = Math.abs((i % 6) - 3);
      p.px(8 + i, 19 + zig, FABRIC.yellow.hi);
      p.px(8 + i, 20 + zig, FABRIC.teal.hi);
    }
    p.rect(22, 17, 2, 4, FABRIC.yellow.base);
    p.outline(PIXEL_INK);
  },

  belt_corda_varal: (p) => {
    beltLoop(p, FABRIC.cream);
    for (let x = 4; x <= 27; x += 3) {
      const y = p.get(x, 19) ? 19 : 17;
      p.line(x, y, x + 1, y - 2, FABRIC.cream.dk, 0);
    }
    p.line(15, 20, 12, 27, FABRIC.cream.sh, 1);
    p.line(17, 20, 19, 26, FABRIC.cream.base, 1);
    p.ellipse(16, 19, 3.6, 3.2, FABRIC.cream.hi);
    p.line(14, 20, 18, 18, FABRIC.cream.dk, 0);
    p.rect(7, 14, 3, 9, FABRIC.green.base);
    p.vline(7, 14, 22, FABRIC.green.hi);
    p.rect(23, 14, 3, 9, FABRIC.red.base);
    p.vline(23, 14, 22, FABRIC.red.hi);
    p.outline(PIXEL_INK);
  },

  belt_fivela_rodeio: (p) => {
    beltLoop(p, FABRIC.leather);
    p.ellipse(16, 19, 9.4, 7.4, FABRIC.yellow.sh);
    p.ellipse(16, 19, 7.6, 5.6, FABRIC.yellow.base);
    p.ellipse(15, 18, 6, 4, FABRIC.yellow.hi);
    miniStar(p, 16, 16, FABRIC.red.base);
    p.px(11, 16, '#ffffff');
    p.outline(PIXEL_INK);
  },

  belt_ferramentas_tio: (p) => {
    beltLoop(p, FABRIC.leather);
    // Martelo e chaves saindo dos bolsos
    p.rect(7, 8, 3, 10, FABRIC.leather.spec);
    p.rect(4, 6, 8, 4, FABRIC.steel.base);
    p.hline(4, 11, 6, FABRIC.steel.spec);
    p.rect(21, 8, 3, 9, FABRIC.red.base);
    p.rect(25, 10, 3, 7, FABRIC.blue.base);
    p.rect(4, 17, 9, 9, FABRIC.leather.base);
    p.rect(19, 17, 9, 9, FABRIC.leather.sh);
    p.hline(4, 12, 17, FABRIC.leather.hi);
    p.hline(19, 27, 17, FABRIC.leather.hi);
    p.rect(13, 17, 6, 6, FABRIC.steel.hi);
    p.rect(15, 19, 2, 2, FABRIC.leather.dk);
    p.outline(PIXEL_INK);
  },

  belt_campeao_bairro: (p) => {
    beltLoop(p, FABRIC.navy);
    p.rect(3, 15, 5, 7, FABRIC.yellow.base);
    p.rect(24, 15, 5, 7, FABRIC.yellow.sh);
    p.rect(5, 17, 2, 3, FABRIC.green.base);
    p.rect(26, 17, 2, 3, FABRIC.blue.base);
    p.rect(12, 8, 9, 3, FABRIC.yellow.base);
    for (const x of [12, 16, 20]) p.vline(x, 6, 9, FABRIC.yellow.hi);
    p.ellipse(16, 18, 8.4, 8.4, FABRIC.yellow.sh);
    p.ellipse(15.6, 17.6, 7.4, 7.4, FABRIC.yellow.hi);
    p.ellipse(16, 18, 5.4, 5.4, FABRIC.red.base);
    miniStar(p, 16, 15, FABRIC.yellow.spec);
    p.outline(PIXEL_INK);
  },

  belt_mil_fitinhas: (p) => {
    beltLoop(p, FABRIC.white);
    const ribbons = [FABRIC.yellow, FABRIC.pink, FABRIC.blue, FABRIC.green, FABRIC.orange, FABRIC.purple, FABRIC.red, FABRIC.teal];
    ribbons.forEach((r, i) => {
      const x = 4 + i * 3;
      const top = 15 + (i > 1 && i < 6 ? 2 : i === 0 || i === 7 ? 0 : 1);
      const end = 24 + ((i * 3) % 5);
      p.rect(x, top, 3, end - top, r.base);
      p.vline(x + 2, top, end - 1, r.sh);
      p.rect(x, top, 3, 3, r.hi);
      p.hline(x, x + 2, top + 3, r.dk);
      p.px(x + 1, end - 1, null);
    });
    p.outline(PIXEL_INK);
  },

  // === BOOTS (2) ===
  boots_sandalia_meia_tatica: (p) => {
    // Meia cilíndrica branca 2.5D listrada
    p.shadedCylinder25D(12, 6, 4.5, 2, 14, R_CREAM, R_CREAM.sh, '#dc2626', 2, 2);
    p.hline(8, 16, 12, '#2563eb');
    p.hline(8, 16, 13, '#1d4ed8');
    // Sandália marrom 2.5D com solado curvo
    p.shadedBox25D(8, 18, 16, 4, 3, -2, R_LEATHER);
    p.rect(8, 22, 16, 2, R_LEATHER.dk);
    // Tiras + fivelas prateadas
    p.line(10, 19, 15, 14, R_LEATHER.base, 1);
    p.line(16, 19, 21, 15, R_LEATHER.base, 1);
    p.px(12, 16, R_STEEL.spec);
    p.px(18, 17, R_STEEL.spec);
    p.outline(PIXEL_INK);
  },

  boots_tenis_luzinha_turbinado: (p) => {
    // Tênis esportivo 2.5D em perfil 3/4 com bico arredondado e solado LED!
    p.poly(
      [
        { x: 6, y: 10 },
        { x: 15, y: 9 },
        { x: 18, y: 14 },
        { x: 26, y: 16 },
        { x: 26, y: 19 },
        { x: 6, y: 19 },
      ],
      R_SKY.base,
    );
    p.rect(6, 10, 8, 9, R_SKY.hi);
    p.ellipse(10.5, 9.5, 4, 1.5, R_DARK.dk); // abertura tornozelo
    p.hline(15, 22, 13, '#ffffff'); // cadarço
    // Solado branco espesso 2.5D
    p.shadedBox25D(5, 19, 21, 4, 2, -1, R_CREAM);
    // Raio amarelo brilhante na lateral
    p.line(9, 13, 14, 16, R_GOLD.spec, 0);
    p.line(12, 14, 17, 15, R_GOLD.base, 0);
    // 3 LEDs vibrantes na sola 3D
    p.rect(8, 20, 3, 2, '#fde047');
    p.rect(14, 20, 3, 2, '#fb7185');
    p.rect(20, 20, 3, 2, '#4ade80');
    p.px(9, 20, '#fef08a');
    p.px(15, 20, '#fda4af');
    p.px(21, 20, '#86efac');
    p.outline(PIXEL_INK);
  },
};

const ICON_CACHE = new Map<string, PixelRun[]>();

export const ITEM_25D_KEYS: ReadonlySet<string> = new Set(Object.keys(ITEM_25D_DRAWERS));

export function getItem25DRuns(assetKey: string): PixelRun[] | null {
  const cached = ICON_CACHE.get(assetKey);
  if (cached) return cached;
  const drawer = ITEM_25D_DRAWERS[assetKey];
  if (!drawer) return null;

  const out = new PixelPainter(32, 32);
  // Sombra suave SEM outline preto ao redor!
  out.blendEllipse(16, 27, 10, 2.6, 'rgba(20,16,32,0.40)');
  const spr = new PixelPainter(32, 32);
  drawer(spr);
  spr.compositeOnto(out);
  const runs = out.compileRuns();
  ICON_CACHE.set(assetKey, runs);
  return runs;
}
