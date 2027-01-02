import { FABRIC, ramp } from './fabric';
import { PIXEL_INK, type ColorRamp5 } from './pixelPainter';
import { boxRelief, discRelief, polyRelief, stamp, starPoints, stitch, toPoints } from './reliefKit';
import type { ClothPoint } from './spriteShapes';
import type { SuitPattern } from './suitSprites';

/** Estampas dos trajes de paródia (migration 011). Mesmo molde dos demais trajes. */

export const ENAMEL = ramp('#f2fff6', '#c4f3dc', '#86d4b6', '#4f9a8b', '#2a5a5e');
export const COPPER = ramp('#ffe3c2', '#f2a468', '#cf7239', '#8f4326', '#52241d');
export const RUBBER = ramp('#a9a3c4', '#6d6788', '#474260', '#2f2b45', '#1d1a30');
export const PLUM = ramp('#e2bfe8', '#a566b8', '#77408c', '#4e2963', '#2f1841');
export const LED = ramp('#eaffe0', '#9dff8a', '#3df06a', '#17a552', '#0c5b3a');
export const NIGHT = ramp('#a9c4ff', '#4c74d8', '#2b4aa8', '#1d3078', '#131d4d');
export const SUNNY = ramp('#fff6bf', '#ffd84f', '#ffb01f', '#e3761a', '#8c3c12');

const mod = (n: number, m: number) => ((Math.round(n) % m) + m) % m;
const shade = (r: ColorRamp5, c: ClothPoint) => r[c.tone];

/** Tomada brasileira de três pinos. */
export const OUTLET_HOLES: readonly (readonly [number, number])[] = [[-4, 0], [4, 0], [0, 2]];

export const PARODY_SUITS: Readonly<Record<string, SuitPattern>> = {
  // Geladeira retrô desmontada: esmalte verde-água, cobre nas juntas e tomada no peito
  suit_reator_220v: {
    collar: 'round',
    seam: ENAMEL.dk,
    legLength: 0.95,
    legFlare: 1.4,
    sleeveLength: 0.8,
    longSleeve: true,
    gloves: COPPER,
    hem: false,
    color: (part, c) => {
      if (part === 'sleeve') return shade(c.v > 0.78 ? COPPER : c.v > 0.7 ? FABRIC.steel : ENAMEL, c);
      if (part === 'leg') {
        if (c.v > 0.44 && c.v < 0.58) return shade(COPPER, c);
        if (c.v > 0.86) return shade(FABRIC.steel, c);
        return shade(ENAMEL, c);
      }
      if (c.v > 0.8) return mod(c.y, 4) < 2 ? COPPER.sh : shade(COPPER, c);
      if (Math.abs(Math.abs(c.u) - 0.62) < 0.05) return ENAMEL.dk;
      return shade(Math.abs(c.u) > 0.66 ? COPPER : ENAMEL, c);
    },
    details: ({ p, chest, leg }) => {
      const { x, y } = chest(0, 0.42);
      discRelief(p, FABRIC.steel, x, y, 11, 11, { depth: 2, gloss: true });
      discRelief(p, FABRIC.white, x, y, 8.6, 8.6, { depth: 2 });
      p.ellipse(x, y, 6.6, 4.6, '#0891b2');
      p.ellipse(x, y, 5.6, 3.6, '#67e8f9');
      for (const [dx, dy] of OUTLET_HOLES) p.rect(x + dx - 0.5, y + dy - 1.5, 2, 2, PIXEL_INK);
      // Ímãs de geladeira
      const magnet = chest(0.44, 0.14);
      boxRelief(p, FABRIC.yellow, magnet.x - 2, magnet.y - 2, 5, 5, { depth: 1, gloss: true });
      const fruit = chest(-0.42, 0.7);
      p.ellipse(fruit.x, fruit.y, 2.4, 2.4, FABRIC.red.base);
      p.px(fruit.x, fruit.y - 3, FABRIC.green.base);
      for (const s of [-1, 1] as const) {
        const knee = leg(s, 0.51);
        for (const dx of [-4, 4]) p.ellipse(knee.x + dx, knee.y, 1.4, 1.4, FABRIC.steel.spec);
      }
    },
  },

  // Câmara de ar: gomos de borracha, sulcos de pneu e remendos
  suit_noturno_borracha: {
    collar: 'round',
    seam: RUBBER.dk,
    legLength: 0.96,
    legFlare: 0.4,
    sleeveLength: 0.82,
    longSleeve: true,
    gloves: FABRIC.purple,
    hem: false,
    color: (part, c) => {
      const groove = mod(c.y + Math.abs(mod(c.x, 12) - 6), 8) < 2;
      if (part === 'torso') {
        if (c.v > 0.56) return groove ? RUBBER.dk : shade(RUBBER, c);
        return Math.abs(c.u) > 0.78 && groove ? RUBBER.dk : shade(RUBBER, c);
      }
      if (part === 'leg' && c.v > 0.4 && c.v < 0.6) return groove ? RUBBER.dk : RUBBER.hi;
      if (part === 'sleeve' && c.v > 0.8) return shade(FABRIC.purple, c);
      return Math.abs(c.u + 0.4) < 0.1 ? RUBBER.spec : shade(RUBBER, c);
    },
    details: ({ p, chest, leg }) => {
      const { x, y } = chest(0, 0.34);
// Roda de fusca costurada no peito
      discRelief(p, RUBBER, x, y, 11, 11, { depth: 2, gloss: true });
      for (let i = 0; i < 14; i += 1) {
        const a = (i * Math.PI) / 7;
        p.ellipse(x + Math.cos(a) * 9.4, y + Math.sin(a) * 9.4, 1, 1, RUBBER.dk);
      }
      p.ellipse(x, y, 7, 7, FABRIC.white.base);
      p.ellipse(x, y, 5.8, 5.8, RUBBER.dk);
      discRelief(p, FABRIC.steel, x, y, 4.6, 4.6, { depth: 1, gloss: true });
      p.ellipse(x, y, 1.6, 1.6, FABRIC.purple.base);
      // Remendo de borracharia e bico de encher
      const a = leg(1, 0.28);
      boxRelief(p, FABRIC.red, a.x - 4, a.y - 3, 9, 7, { depth: 1 });
      const b = chest(0.6, 0.72);
      boxRelief(p, FABRIC.steel, b.x - 1, b.y - 2, 4, 5, { depth: 1, gloss: true });
    },
  },

  // Noite de festa de rua: céu estrelado e bandeirinhas na barra
  suit_estrelado_bairro: {
    collar: 'v',
    seam: NIGHT.dk,
    legLength: 0.94,
    legFlare: 0.8,
    sleeveLength: 0.68,
    longSleeve: true,
    gloves: FABRIC.red,
    hem: true,
    color: (part, c) => {
      const bunting = [FABRIC.yellow, FABRIC.red, FABRIC.green, FABRIC.white] as const;
      if (part === 'torso' && c.v > 0.66) {
        const flag = Math.floor((c.x + 200) / 8);
        const inFlag = Math.abs(mod(c.x, 8) - 4);
        if (c.v < 0.7) return FABRIC.cream.base;
        if (c.v < 0.92 && !(c.v > 0.84 && inFlag < 2)) return shade(bunting[mod(flag, 4)]!, c);
        return shade(NIGHT, c);
      }
      if (part === 'sleeve' && c.v > 0.3 && c.v < 0.44) return shade(c.v > 0.37 ? FABRIC.red : FABRIC.white, c);
      if (part === 'leg') {
        if (c.v > 0.86) return shade(bunting[mod(Math.floor((c.x + 200) / 4), 4)]!, c);
        if (Math.abs(c.u) > 0.66 && c.v > 0.12) return shade(FABRIC.yellow, c);
      }
      return mod(c.x * 7 + c.y * 11, 47) === 0 ? '#ffffff' : shade(NIGHT, c);
    },
    details: ({ p, chest }) => {
      const { x, y } = chest(0, 0.36);
      polyRelief(p, FABRIC.yellow, starPoints(x, y, 11, 0.5), { depth: 2, gloss: true });
// Remendo xadrez no centro e duas estrelinhas bordadas
      boxRelief(p, FABRIC.red, x - 3, y - 2, 7, 7, { depth: 1 });
      p.px(x - 1, y, FABRIC.white.spec);
      p.px(x + 1, y + 2, FABRIC.white.spec);
      for (const [u, v] of [[0.62, 0.5], [-0.62, 0.16]] as const) {
        const q = chest(u, v);
        stamp(p, ['..#..', '#####', '.###.', '#...#'], Math.round(q.x - 2), Math.round(q.y - 2), { '#': '#ffffff' });
      }
    },
  },

  // Verão: degradê de pôr do sol, sol de óculos no peito e sunga florida por cima
  suit_solar_sunga: {
    collar: 'round',
    seam: SUNNY.dk,
    legLength: 0.95,
    legFlare: 0.2,
    sleeveLength: 0.84,
    longSleeve: true,
    hem: false,
    color: (part, c) => {
      if (part === 'leg') {
        if (c.v < 0.2 - Math.abs(c.u) * 0.12) {
          if (c.v > 0.03 && mod(c.x * 5 + c.y * 9, 31) < 3) return FABRIC.pink.hi;
          return shade(FABRIC.green, c);
        }
        return shade(c.v > 0.7 && mod(c.x + c.y * 2, 4) < 2 * (c.v - 0.6) * 5 ? FABRIC.orange : SUNNY, c);
      }
      if (part === 'sleeve') return shade(c.v > 0.82 ? FABRIC.orange : SUNNY, c);
      const dusk = c.v * 1.2 - 0.3 + (mod(c.x, 2) + mod(c.y, 2) * 2) / 9;
      return shade(dusk > 0.62 ? FABRIC.orange : SUNNY, c);
    },
    details: ({ p, sk, chest }) => {
      const { x, y } = chest(0, 0.42);
      for (let i = 0; i < 12; i += 1) {
        const a = (i * Math.PI) / 6;
        p.capsule(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a) * 13.4, y + Math.sin(a) * 13.4, 1.6, 0.8, FABRIC.red.base);
      }
      discRelief(p, FABRIC.yellow, x, y, 8.6, 8.6, { depth: 2, gloss: true });
      // Óculos escuros e sorriso
      p.rect(x - 6, y - 3, 5, 4, PIXEL_INK);
      p.rect(x + 1, y - 3, 5, 4, PIXEL_INK);
      p.hline(x - 6, x + 5, y - 3, PIXEL_INK);
      p.px(x - 5, y - 2, '#ffffff');
      p.px(x + 2, y - 2, '#ffffff');
      p.line(x - 3, y + 3, x, y + 5, PIXEL_INK, 0);
      p.line(x, y + 5, x + 3, y + 3, PIXEL_INK, 0);
      // Cadarço da sunga
      const knot = { x: sk.torsoBottom.x, y: sk.torsoBottom.y + 4 };
      p.line(knot.x, knot.y, knot.x - 4, knot.y + 7, FABRIC.white.base, 0);
      p.line(knot.x + 1, knot.y, knot.x + 4, knot.y + 6, FABRIC.white.base, 0);
    },
  },

  // Crochê: barbante cru sobre malha ameixa, com novelo no peito
  suit_teia_barbante: {
    collar: 'round',
    seam: PLUM.dk,
    legLength: 0.9,
    legFlare: 0.4,
    sleeveLength: 0.76,
    longSleeve: true,
    gloves: PLUM,
    hem: true,
    color: (part, c) => {
      const yarn = c.tone === 'sh' ? FABRIC.cream.sh : c.tone === 'hi' ? FABRIC.cream.spec : FABRIC.cream.base;
      if (part === 'torso') {
        // Pontos de crochê em leque
        const scallop = mod(c.y + Math.round(Math.sin((c.x * Math.PI) / 6) * 2.4), 10);
        if (scallop < 2 || (mod(c.x, 12) === 0 && c.v > 0.1)) return yarn;
        return shade(PLUM, c);
      }
      if (c.v > 0.9) return mod(c.x, 3) === 0 ? FABRIC.cream.sh : yarn;
      const net = mod(c.x + c.y, 10) < 2 || mod(c.x - c.y, 10) < 2;
      return net ? yarn : shade(PLUM, c);
    },
    details: ({ p, chest }) => {
      const { x, y } = chest(0, 0.42);
      p.line(x + 6, y + 6, x + 14, y + 13, FABRIC.pink.hi, 0);
      p.line(x + 14, y + 13, x + 9, y + 18, FABRIC.pink.hi, 0);
      discRelief(p, FABRIC.pink, x, y, 9, 9, { depth: 2 });
      for (const d of [-5, -1, 3]) {
        p.line(x - 6, y + d, x + 5, y + d - 4, FABRIC.pink.spec, 0);
        p.line(x + d, y - 6, x + d + 3, y + 7, FABRIC.pink.sh, 0);
      }
      // Agulhas espetadas
      p.line(x - 12, y - 10, x + 2, y + 1, FABRIC.steel.spec, 1);
      p.line(x + 12, y - 10, x - 1, y + 1, FABRIC.steel.base, 1);
      p.ellipse(x - 12, y - 10, 2, 2, FABRIC.yellow.hi);
      p.ellipse(x + 12, y - 10, 2, 2, FABRIC.yellow.hi);
    },
  },

  // Fita de LED sobre malha preta, com lâmpada acesa no peito
  suit_esmeralda_led: {
    collar: 'v',
    seam: '#0a1420',
    legLength: 0.95,
    legFlare: 0.6,
    sleeveLength: 0.8,
    longSleeve: true,
    gloves: FABRIC.green,
    hem: false,
    color: (part, c) => {
      const cloth = ramp('#7c93a3', '#3d5263', '#253443', '#18232f', '#0e161f');
      const bead = mod(c.y, 5) < 3 ? LED.spec : LED.hi;
      if (part === 'torso') {
        const strip = Math.abs(Math.abs(c.u) - (0.8 - c.v * 0.42));
        if (strip < 0.05) return bead;
        if (strip < 0.13) return LED.sh;
        return shade(c.v < 0.22 ? FABRIC.green : cloth, c);
      }
      if (part === 'leg') {
        if (c.v < 0.06) return shade(cloth, c);
        const strip = Math.abs(Math.abs(c.u) - 0.42);
        if (strip < 0.09) return bead;
        if (strip < 0.2) return LED.sh;
        return shade(cloth, c);
      }
      if (c.v > 0.76) return shade(FABRIC.green, c);
      return Math.abs(c.u) < 0.13 ? bead : shade(cloth, c);
    },
    details: ({ p, sk, chest }) => {
      const { x, y } = chest(0, 0.44);
      p.ellipse(x, y, 11, 11, LED.sh);
      discRelief(p, LED, x, y - 1, 7.6, 7.6, { depth: 2, gloss: true });
      boxRelief(p, FABRIC.steel, x - 3, y + 6, 7, 6, { depth: 1, gloss: true });
      p.line(x - 3, y, x - 1, y - 3, FABRIC.white.spec, 0);
      p.line(x - 1, y - 3, x + 1, y, FABRIC.white.spec, 0);
      p.line(x + 1, y, x + 3, y - 3, FABRIC.white.spec, 0);
      // Controle remoto preso na cintura
      const r = { x: sk.torsoBottom.x + 14, y: sk.torsoBottom.y + 6 };
      boxRelief(p, FABRIC.white, r.x - 3, r.y, 7, 12, { depth: 1 });
      p.px(r.x, r.y + 2, FABRIC.red.base);
      stitch(p, [r.x - 1, r.y + 5], [r.x - 1, r.y + 9], FABRIC.navy.base, 1);
      stitch(p, [r.x + 2, r.y + 5], [r.x + 2, r.y + 9], FABRIC.navy.base, 1);
    },
  },
};
