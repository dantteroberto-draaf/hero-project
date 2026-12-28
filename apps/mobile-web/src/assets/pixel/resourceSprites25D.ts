import { PIXEL_INK, PixelPainter, buildColorRamp5, type PixelRun } from './pixelPainter';

export type ResourceSpriteKind =
  | 'pilas'
  | 'churros'
  | 'honor'
  | 'energy'
  | 'courage'
  | 'training';

const R_GOLD = buildColorRamp5('#facc15');
const R_AMBER = buildColorRamp5('#d97706');
const R_CHOCO = buildColorRamp5('#78350f');
const R_CARAMEL = buildColorRamp5('#b45309');
const R_RED = buildColorRamp5('#dc2626');
const R_BLUE = buildColorRamp5('#2563eb');
const R_SKY = buildColorRamp5('#0ea5e9');
const R_STEEL = buildColorRamp5('#cbd5e1');
const R_DARK = buildColorRamp5('#334155');
const R_PINK = buildColorRamp5('#ec4899');

type Drawer = (p: PixelPainter) => void;

const RESOURCE_25D_DRAWERS: Readonly<Record<ResourceSpriteKind, Drawer>> = {
  // Pilas: Moeda dourada 2.5D espessa em perspectiva (borda chanfrada + brilho + emblema '$')
  pilas: (p) => {
    // Espessura traseira sombreada da moeda
    p.ellipse(13, 12.5, 8.2, 8.2, R_GOLD.dk);
    // Face frontal luminosa
    p.shadedSphere(11, 12, 8.0, 8.0, R_GOLD, true);
    // Aro interno gravado
    p.ellipse(11, 12, 5.8, 5.8, R_GOLD.sh);
    p.ellipse(11, 12, 4.9, 4.9, R_GOLD.base);
    // Símbolo $ em pixel art
    p.vline(11, 8, 16, R_AMBER.dk);
    p.hline(9, 13, 9, R_GOLD.spec);
    p.hline(9, 13, 12, R_AMBER.dk);
    p.hline(9, 13, 15, R_AMBER.dk);
    p.vline(9, 9, 12, R_AMBER.dk);
    p.vline(13, 12, 15, R_AMBER.dk);
    // Brilho especular
    p.px(7, 7, '#ffffff');
    p.outline(PIXEL_INK);
  },

  // Churros: Churro dourado crocante 2.5D com estrias e cobertura de doce de leite/chocolate!
  churros: (p) => {
    // Tubo diagonal crocante 2.5D
    p.shadedCapsule(6, 18, 17, 7, 4.2, 4.2, R_CARAMEL);
    // Estrias características de churro
    p.line(5, 16, 15, 6, R_GOLD.base, 0);
    p.line(8, 19, 18, 9, R_GOLD.dk, 0);
    // Açúcar / brilho crocante
    p.px(9, 14, '#fef3c7');
    p.px(12, 11, '#fef3c7');
    // Cobertura brilhante de doce de leite/chocolate na ponta superior!
    p.shadedSphere(17, 7, 4.4, 4.2, R_CHOCO, true);
    p.px(14, 11, R_CHOCO.base);
    p.px(19, 10, R_CHOCO.base);
    // Granulado rosa/amarelo
    p.px(16, 5, R_PINK.hi);
    p.px(18, 6, '#fde047');
    p.outline(PIXEL_INK);
  },

  // Honra: Medalha heroica 2.5D com fita azul/vermelha e estrela dourada!
  honor: (p) => {
    // Fitas em V
    p.poly(
      [
        { x: 5, y: 3 },
        { x: 10, y: 3 },
        { x: 12, y: 12 },
        { x: 8, y: 12 },
      ],
      R_BLUE.base,
    );
    p.poly(
      [
        { x: 14, y: 3 },
        { x: 19, y: 3 },
        { x: 16, y: 12 },
        { x: 12, y: 12 },
      ],
      R_RED.base,
    );
    // Medalhão 2.5D dourado
    p.ellipse(13, 15.5, 6.8, 6.2, R_GOLD.dk);
    p.shadedSphere(12, 15, 6.5, 6.0, R_GOLD, true);
    // Estrela brilhante central
    p.rect(11, 12, 3, 6, '#ffffff');
    p.rect(9, 14, 7, 2, '#fef08a');
    p.px(12, 15, '#ffffff');
    p.outline(PIXEL_INK);
  },

  // Energia: Raio elétrico 2.5D dourado/ciano vibrante
  energy: (p) => {
    p.poly(
      [
        { x: 14, y: 3 },
        { x: 6, y: 13 },
        { x: 11, y: 13 },
        { x: 9, y: 21 },
        { x: 18, y: 10 },
        { x: 13, y: 10 },
      ],
      R_GOLD.base,
    );
    p.poly(
      [
        { x: 14, y: 3 },
        { x: 7, y: 12 },
        { x: 11, y: 12 },
        { x: 13, y: 6 },
      ],
      R_GOLD.spec,
    );
    p.line(17, 10, 10, 20, R_AMBER.sh, 0);
    p.outline(PIXEL_INK);
    p.px(5, 8, '#22d3ee');
    p.px(19, 16, '#fde047');
  },

  // Coragem: Escudo/Coração heroico rubi & ouro 2.5D
  courage: (p) => {
    // Borda dourada externa
    p.poly(
      [
        { x: 4, y: 5 },
        { x: 19, y: 5 },
        { x: 19, y: 12 },
        { x: 11.5, y: 21 },
        { x: 4, y: 12 },
      ],
      R_GOLD.base,
    );
    // Miolo rubi 2.5D
    p.poly(
      [
        { x: 6, y: 7 },
        { x: 17, y: 7 },
        { x: 17, y: 11.5 },
        { x: 11.5, y: 18 },
        { x: 6, y: 11.5 },
      ],
      R_RED.base,
    );
    // Coração luminoso no centro
    p.ellipse(9.5, 10.5, 2.2, 2.2, R_PINK.hi);
    p.ellipse(13.5, 10.5, 2.2, 2.2, R_PINK.hi);
    p.poly(
      [
        { x: 7.5, y: 11.5 },
        { x: 15.5, y: 11.5 },
        { x: 11.5, y: 15.5 },
      ],
      R_PINK.base,
    );
    p.px(8.5, 9.5, '#ffffff');
    p.outline(PIXEL_INK);
  },

  // Energia de Treino: Haltere metálico/azul 2.5D
  training: (p) => {
    p.shadedCapsule(6, 16, 17, 7, 1.5, 1.5, R_STEEL);
    p.shadedSphere(6, 16, 3.8, 4.6, R_DARK, true);
    p.shadedSphere(8, 14.5, 3, 3.6, R_SKY, true);
    p.shadedSphere(17, 7, 3.8, 4.6, R_DARK, true);
    p.shadedSphere(15, 8.5, 3, 3.6, R_SKY, true);
    p.outline(PIXEL_INK);
  },
};

const RESOURCE_CACHE = new Map<ResourceSpriteKind, PixelRun[]>();

export function getResource25DRuns(kind: ResourceSpriteKind): PixelRun[] {
  const cached = RESOURCE_CACHE.get(kind);
  if (cached) return cached;
  const p = new PixelPainter(24, 24);
  RESOURCE_25D_DRAWERS[kind](p);
  const runs = p.compileRuns();
  RESOURCE_CACHE.set(kind, runs);
  return runs;
}
