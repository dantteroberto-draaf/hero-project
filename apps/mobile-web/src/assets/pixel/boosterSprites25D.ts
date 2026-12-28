import type { BoosterTier, BoosterType } from '@hero/shared';
import { PIXEL_INK, PixelPainter, buildColorRamp5, type PixelRun } from './pixelPainter';

const R_CREAM = buildColorRamp5('#f8fafc');
const R_COFFEE = buildColorRamp5('#451a03');
const R_GREEN = buildColorRamp5('#16a34a');
const R_LIME = buildColorRamp5('#84cc16');
const R_RED = buildColorRamp5('#dc2626');
const R_GOLD = buildColorRamp5('#facc15');
const R_PURPLE = buildColorRamp5('#7e22ce');
const R_AMBER = buildColorRamp5('#d97706');
const R_SKY = buildColorRamp5('#0284c7');
const R_STEEL = buildColorRamp5('#cbd5e1');
const R_ORANGE = buildColorRamp5('#f97316');

type Drawer = (p: PixelPainter) => void;

const BOOSTER_25D_DRAWERS: Readonly<Record<`${BoosterType}_${BoosterTier}`, Drawer>> = {
  // === HABILIDADES ===
  // T1: Café Coado (xícara + pires 3/4 com café escuro e vapor)
  skills_1: (p) => {
    p.shadedCylinder25D(15, 22, 11, 3.2, 2, R_CREAM, R_CREAM.spec);
    // Asa 3D
    p.line(23, 14, 27, 15, R_CREAM.base, 1);
    p.line(27, 15, 26, 19, R_CREAM.sh, 1);
    p.line(26, 19, 22, 20, R_CREAM.sh, 1);
    // Xícara 2.5D
    p.shadedCylinder25D(15, 11, 8, 3, 11, R_CREAM, R_COFFEE.base);
    p.ellipse(15, 11, 6.5, 2.2, R_COFFEE.dk);
    p.hline(12, 15, 10, R_COFFEE.hi);
    p.outline(PIXEL_INK);
    // Vapor flutuante
    p.px(12, 7, '#e2e8f0');
    p.px(13, 5, '#f8fafc');
    p.px(17, 6, '#e2e8f0');
    p.px(18, 4, '#f8fafc');
  },

  // T2: Guaraná Duplo (garrafa verde cilíndrica 3/4 + rótulo vermelho/amarelo)
  skills_2: (p) => {
    p.shadedCylinder25D(16, 12, 7, 2.6, 13, R_GREEN, R_GREEN.hi, R_RED.base, 5, 5);
    // Gargalo e tampa dourada
    p.shadedCylinder25D(16, 6, 3.4, 1.4, 6, R_GREEN, R_GREEN.spec);
    p.shadedCylinder25D(16, 4, 3.8, 1.4, 2, R_GOLD, R_GOLD.spec);
    // Emblema amarelo no rótulo
    p.ellipse(16, 20, 3.2, 1.6, R_GOLD.base);
    p.px(15, 19, '#ef4444');
    // Reflexo vertical de vidro
    p.vline(11, 14, 23, '#dcfce7');
    p.outline(PIXEL_INK);
  },

  // T3: Açaí Turbo (copão 3/4 com açaí roxo + banana + colher + faíscas!)
  skills_3: (p) => {
    p.shadedCylinder25D(15, 11, 8.5, 3, 14, R_PURPLE, R_PURPLE.hi);
    // Creme de açaí volumoso no topo
    p.shadedSphere(15, 10, 8, 3.5, R_PURPLE, true);
    // Rodelas de banana 2.5D
    p.ellipse(11, 9, 2.6, 1.6, '#fef08a');
    p.ellipse(19, 10, 2.6, 1.6, '#fef08a');
    p.ellipse(15, 8, 2.4, 1.5, '#b45309'); // granola
    // Colher inclinada prateada
    p.line(18, 8, 24, 3, R_STEEL.spec, 1);
    p.outline(PIXEL_INK);
    // Faíscas elétricas douradas
    p.px(5, 12, '#fde047');
    p.px(26, 14, '#fde047');
    p.px(7, 6, '#22d3ee');
    p.px(25, 8, '#facc15');
  },

  // === CORAGEM ===
  // T1: Água de Coco (coco verde esférico 2.5D + topo branco + canudo listrado)
  courage_1: (p) => {
    p.shadedSphere(15, 17, 10, 8.5, R_GREEN, true);
    // Topo cortado em elipse branca com água
    p.ellipse(15, 11, 5.5, 2.4, R_CREAM.base);
    p.ellipse(15, 11, 3.2, 1.2, '#bae6fd');
    // Canudo listrado vermelho/branco
    p.line(15, 11, 22, 3, R_RED.base, 1);
    p.px(17, 9, '#ffffff');
    p.px(19, 7, '#ffffff');
    p.px(21, 5, '#ffffff');
    p.outline(PIXEL_INK);
  },

  // T2: Caldo de Cana (copo alto 3/4 com espuma + gelo + rodela de limão)
  courage_2: (p) => {
    p.shadedCylinder25D(15, 9, 7.2, 2.6, 16, R_LIME, R_CREAM.spec);
    // Limão na borda direita
    p.ellipse(23, 9, 3.4, 3.4, R_GREEN.base);
    p.ellipse(23, 9, 2.2, 2.2, '#bef264');
    // Cubos de gelo 2.5D
    p.rect(12, 12, 3, 3, '#e0f2fe');
    p.rect(16, 14, 3, 3, '#bae6fd');
    // Reflexo do copo
    p.vline(10, 12, 23, '#f8fafc');
    p.outline(PIXEL_INK);
  },

  // T3: Catuaba Heroica (garrafa rubi 3/4 + estrela dourada + aura!)
  courage_3: (p) => {
    p.shadedCylinder25D(16, 13, 7.5, 2.8, 12, R_RED, R_RED.hi);
    p.shadedSphere(16, 13, 7.2, 3.5, R_RED, true);
    p.shadedCylinder25D(16, 6, 3.2, 1.4, 6, R_RED, R_RED.spec);
    p.shadedCylinder25D(16, 4, 3.6, 1.4, 2, R_GOLD, R_GOLD.spec);
    // Emblema estrela dourada
    p.shadedSphere(16, 19, 3.2, 3.2, R_GOLD, true);
    p.px(16, 19, '#ffffff');
    p.outline(PIXEL_INK);
    // Aura flamejante
    p.px(6, 14, R_ORANGE.base);
    p.px(5, 12, R_GOLD.spec);
    p.px(26, 13, R_ORANGE.base);
    p.px(27, 10, R_GOLD.spec);
  },

  // === ENERGIA ===
  // T1: Mate Gelado (copo âmbar 3/4 com gelo e canudo laranja)
  energy_1: (p) => {
    p.shadedCylinder25D(15, 10, 7.5, 2.6, 15, R_AMBER, R_AMBER.spec);
    // Gelo flutuando
    p.rect(11, 9, 3, 2, '#e0f2fe');
    p.rect(16, 10, 3, 2, '#bae6fd');
    // Canudo listrado laranja/branco
    p.line(16, 10, 22, 3, R_ORANGE.base, 1);
    p.px(18, 8, '#ffffff');
    p.px(20, 6, '#ffffff');
    // Reflexo gelado
    p.vline(10, 13, 23, '#fef3c7');
    p.outline(PIXEL_INK);
  },

  // T2: Energia de Padaria (copo americano de pingado 3/4!)
  energy_2: (p) => {
    p.shadedCylinder25D(15, 10, 7.2, 2.5, 15, R_AMBER, R_CREAM.spec, R_COFFEE.base, 9, 6);
    // Espuma cremosa espessa no topo
    p.shadedCylinder25D(15, 9, 7.4, 2.5, 3, R_CREAM, R_CREAM.spec);
    // Frisos característicos de copo americano
    for (let x = 10; x <= 20; x += 3) {
      p.vline(x, 14, 23, R_AMBER.dk);
    }
    p.outline(PIXEL_INK);
    // Brilho energético
    p.px(12, 4, '#fde047');
    p.px(18, 5, '#fef08a');
  },

  // T3: Expresso do Bairro (lata metálica azul-elétrico 3/4 com raio!)
  energy_3: (p) => {
    p.shadedCylinder25D(16, 8, 7.5, 2.8, 17, R_SKY, R_STEEL.spec);
    // Aro metálico superior e inferior
    p.shadedCylinder25D(16, 7, 7.4, 2.6, 2, R_STEEL, R_STEEL.spec);
    p.ellipse(16, 7, 5, 1.6, R_STEEL.sh);
    p.px(16, 7, R_STEEL.dk); // anel/lacre
    p.shadedCylinder25D(16, 24, 7.2, 2.2, 1, R_STEEL, R_STEEL.base);
    // Raio dourado brilhante na frente da lata!
    p.poly(
      [
        { x: 17, y: 11 },
        { x: 12, y: 17 },
        { x: 16, y: 17 },
        { x: 14, y: 22 },
        { x: 20, y: 15 },
        { x: 16, y: 15 },
      ],
      R_GOLD.spec,
    );
    p.outline(PIXEL_INK);
    // Faíscas ciano/ouro
    p.px(6, 15, '#22d3ee');
    p.px(26, 13, '#fde047');
  },
};

const BOOSTER_CACHE = new Map<string, PixelRun[]>();

export function getBooster25DRuns(boosterType: BoosterType, tier: BoosterTier): PixelRun[] {
  const key = `${boosterType}_${tier}` as const;
  const cached = BOOSTER_CACHE.get(key);
  if (cached) return cached;

  const out = new PixelPainter(32, 32);
  out.blendEllipse(16, 27, 9.5, 2.5, 'rgba(20,16,32,0.40)');
  const spr = new PixelPainter(32, 32);
  BOOSTER_25D_DRAWERS[key](spr);
  spr.compositeOnto(out);
  const runs = out.compileRuns();
  BOOSTER_CACHE.set(key, runs);
  return runs;
}
