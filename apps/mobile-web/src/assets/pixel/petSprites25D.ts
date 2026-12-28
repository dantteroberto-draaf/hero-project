import { FABRIC, ramp } from './fabric';
import { PIXEL_INK, PixelPainter, type ColorRamp5, type PixelRun } from './pixelPainter';
import { boxRelief, discRelief, polyRelief, relief, strokeRelief, tint, type Pt } from './reliefKit';
import { drawLock } from './spriteShapes';

/**
 * Acompanhantes em 64×64, virados para a direita e com as patas em y = 60. Aparecem nos cartões
 * e no chão ao lado do herói, sempre no mesmo tamanho de pixel do sprite do personagem.
 */

export const PET_SIZE = 64;

const CARAMEL = ramp('#ffe2ad', '#f2b566', '#d98c36', '#a3601f', '#663613');
const CREAMY = ramp('#ffffff', '#fff3da', '#f0d8ae', '#c9a677', '#8c6a45');
const BLACK_FUR = ramp('#8c8fb0', '#545776', '#33354e', '#212236', '#141423');
const MUSTY = ramp('#fffdf3', '#efe9d8', '#d3cab4', '#a69a84', '#6f6557');
const CAPY = ramp('#e9bd8c', '#bd8450', '#935f36', '#6a4126', '#432818');
const PARROT = ramp('#d8ffa0', '#7be04f', '#35b04a', '#1c7a45', '#0f4d3a');
const PIGEON = ramp('#eef3fb', '#b9c6da', '#8a9ab5', '#606f8e', '#3b4762');
const PINK = FABRIC.pink;

type Drawer = (p: PixelPainter) => void;

function lock(p: PixelPainter, a: Pt, b: Pt, c: Pt, w: number, r: ColorRamp5, tip = 1.2) {
  drawLock(p, { x: a[0], y: a[1] }, { x: b[0], y: b[1] }, { x: c[0], y: c[1] }, w, r, { belly: 0.9, tip });
}

function leg(p: PixelPainter, r: ColorRamp5, x: number, top: number, w = 7, paw = 9) {
  boxRelief(p, r, x, top, w, 60 - top, { depth: 2 });
  boxRelief(p, r, x, 55, paw, 6, { depth: 1 });
  for (const d of [3, 6]) p.vline(x + d, 58, 60, r.dk);
}

/** Olho redondo com brilho. */
function eye(p: PixelPainter, x: number, y: number, r = 2.6, iris = PIXEL_INK) {
  p.ellipse(x, y, r + 0.6, r + 0.6, PIXEL_INK);
  p.ellipse(x, y, r, r, iris);
  p.ellipse(x + 0.4, y + 0.4, r * 0.55, r * 0.7, PIXEL_INK);
  p.rect(x - 1, y - 2, 2, 2, '#ffffff');
}

const PETS: Readonly<Record<string, Drawer>> = {
  // De pé, rabo em gancho e língua para fora
  pet_vira_lata_caramelo: (p) => {
    lock(p, [12, 34], [1, 28], [9, 14], 8, CARAMEL, 2);
    leg(p, CARAMEL, 16, 42, 7, 8);
    leg(p, CARAMEL, 37, 42, 7, 8);
    relief(p, CARAMEL, (m) => m.capsule(17, 38, 41, 36, 9.4, 10.4, '#fff'), { depth: 4 });
    leg(p, CARAMEL, 10, 42);
    leg(p, CARAMEL, 43, 42);
    // Peito claro
    relief(p, CREAMY, (m) => m.ellipse(47, 40, 5, 7, '#fff'), { depth: 2, edge: false });
    // Coleira com plaquinha
    strokeRelief(p, FABRIC.red, [[37, 29], [44, 33], [51, 32]], 2.4, { gloss: true });
    discRelief(p, FABRIC.yellow, 47, 37, 2.8, 2.8, { depth: 1, gloss: true });
    // Cabeça, focinho preto e orelhas caídas
    relief(p, CARAMEL, (m) => m.ellipse(43, 19, 12, 11.4, '#fff'), { depth: 3 });
    relief(p, BLACK_FUR, (m) => m.capsule(50, 23, 56, 24, 5.4, 4.6, '#fff'), { depth: 2 });
    p.ellipse(59, 21.6, 2.4, 2, PIXEL_INK);
    p.px(58, 21, '#ffffff');
    p.line(51, 28, 57, 27, PIXEL_INK, 0);
    relief(p, PINK, (m) => m.capsule(54, 29, 54, 32, 2, 2, '#fff'), { depth: 1 });
    lock(p, [35, 10], [27, 14], [31, 28], 10, CARAMEL, 3);
    lock(p, [48, 9], [54, 7], [55, 14], 6, CARAMEL, 2);
    eye(p, 45, 18);
    p.line(42, 12, 46, 12, CARAMEL.dk, 0);
  },

  // Sentado, rabo de interrogação e meia-lua no olhar
  pet_gato_preto: (p) => {
    lock(p, [18, 56], [2, 54], [6, 36], 7, BLACK_FUR, 2.4);
    lock(p, [6, 38], [7, 28], [14, 30], 5, BLACK_FUR, 2);
    relief(p, BLACK_FUR, (m) => {
      m.ellipse(30, 47, 14, 14, '#fff');
      m.capsule(33, 34, 34, 46, 9, 11, '#fff');
    }, { depth: 4 });
    boxRelief(p, BLACK_FUR, 32, 44, 6, 17, { depth: 2 });
    boxRelief(p, BLACK_FUR, 39, 44, 6, 17, { depth: 2 });
    for (const x of [34, 41]) p.vline(x, 58, 60, BLACK_FUR.hi);
    // Orelhas
    for (const s of [-1, 1]) {
      polyRelief(p, BLACK_FUR, [[36 + s * 4, 12], [36 + s * 13, 2], [36 + s * 14, 18]], { depth: 2 });
      polyRelief(p, PINK, [[36 + s * 7, 12], [36 + s * 11.6, 6], [36 + s * 12, 15]], { depth: 1, edge: false });
    }
    relief(p, BLACK_FUR, (m) => m.ellipse(36, 21, 15, 12.4, '#fff'), { depth: 3 });
    // Olhos verdes de quem sabe de tudo
    for (const x of [30, 43]) {
      p.ellipse(x, 20, 4.4, 3.8, PIXEL_INK);
      p.ellipse(x, 20.4, 3.6, 3, '#b8f34a');
      p.ellipse(x, 20.4, 1.2, 2.8, PIXEL_INK);
      p.hline(x - 4, x + 4, 17, PIXEL_INK);
      p.px(x - 2, 19, '#ffffff');
    }
    p.rect(35, 25, 3, 2, PINK.hi);
    p.line(36, 27, 33, 29, BLACK_FUR.spec, 0);
    p.line(36, 27, 40, 29, BLACK_FUR.spec, 0);
    for (const s of [-1, 1]) {
      p.line(36 + s * 8, 25, 36 + s * 17, 23, BLACK_FUR.spec, 0);
      p.line(36 + s * 8, 27, 36 + s * 17, 28, BLACK_FUR.spec, 0);
    }
    // Coleira com ferradura da sorte
    strokeRelief(p, FABRIC.purple, [[25, 32], [36, 36], [46, 32]], 2.2, { gloss: true });
    for (const [x, y] of [[33, 38], [33, 40], [34, 42], [36, 43], [38, 42], [39, 40], [39, 38]] as const) p.rect(x, y, 2, 2, FABRIC.yellow.base);
  },

  // Bolota de pelo encardido com laço torto e olhos remelentos
  pet_cachorro_mofadinho: (p) => {
    lock(p, [14, 40], [6, 34], [8, 25], 9, MUSTY, 2.6);
    for (const x of [15, 24, 36, 44]) boxRelief(p, MUSTY, x, 48, 8, 13, { depth: 2 });
    relief(p, MUSTY, (m) => {
      m.ellipse(29, 44, 19, 13, '#fff');
      for (let i = 0; i < 9; i += 1) m.ellipse(13 + i * 4, 54 + (i % 2) * 2, 3.4, 4, '#fff');
    }, { depth: 4 });
    for (const [x, y] of [[16, 42], [24, 38], [22, 48], [32, 46], [13, 49]] as const) {
      p.line(x, y, x + 3, y + 3, MUSTY.sh, 0);
      p.line(x + 3, y + 3, x + 6, y + 2, MUSTY.sh, 0);
    }
    // Cabeça com pelo caindo dos lados
    relief(p, MUSTY, (m) => m.ellipse(41, 25, 16, 14.6, '#fff'), { depth: 4 });
    lock(p, [28, 16], [20, 26], [25, 42], 11, MUSTY, 3);
    lock(p, [52, 16], [58, 26], [54, 42], 11, MUSTY, 3);
    for (const x of [33, 38, 44, 49]) lock(p, [41, 11], [x, 10], [x + (x > 41 ? 2 : -2), 20], 6, MUSTY, 1.4);
    // Olhos pidões e lacrimejando
    for (const x of [35, 48]) {
      eye(p, x, 24, 3.8, '#4a2b1a');
      p.rect(x + 1, 25, 1, 1, '#ffffff');
      p.line(x - 1, 29, x - 1, 33, CAPY.hi, 0);
      p.px(x, 30, CAPY.hi);
    }
    relief(p, WHITE_MUZZLE, (m) => m.ellipse(41.5, 32, 7, 5, '#fff'), { depth: 2 });
    p.ellipse(41.5, 30, 2.8, 2, PIXEL_INK);
    p.px(40, 29, '#ffffff');
    p.line(41, 33, 38, 35, PIXEL_INK, 0);
    p.line(42, 33, 45, 35, PIXEL_INK, 0);
    // Laço
    polyRelief(p, FABRIC.pink, [[41, 10], [31, 4], [31, 15]], { depth: 2, gloss: true });
    polyRelief(p, FABRIC.pink, [[42, 10], [52, 4], [53, 14]], { depth: 2, gloss: true });
    discRelief(p, FABRIC.pink, 41.5, 10, 2.8, 2.8, { depth: 1, gloss: true });
  },

  // Olhos fechados, mexerica na cabeça e nenhuma preocupação
  pet_capivara_zen: (p) => {
    leg(p, CAPY, 13, 46, 7, 8);
    leg(p, CAPY, 35, 46, 7, 8);
    relief(p, CAPY, (m) => {
      m.capsule(17, 40, 38, 38, 14, 14, '#fff');
    }, { depth: 5 });
    leg(p, CAPY, 7, 47);
    leg(p, CAPY, 41, 47);
    for (let i = 0; i < 22; i += 1) {
      const x = 8 + ((i * 17) % 38);
      const y = 30 + ((i * 11) % 18);
      if (p.get(x, y) === CAPY.base) p.line(x, y, x - 2, y + 2, CAPY.sh, 0);
    }
    // Cabeça comprida de focinho reto
    relief(p, CAPY, (m) => {
      m.capsule(42, 25, 52, 28, 11, 9, '#fff');
      m.rect(50, 20, 10, 17, '#fff');
    }, { depth: 4 });
    boxRelief(p, CAPY, 54, 21, 7, 9, { depth: 2 });
    p.ellipse(58.6, 23, 1.4, 1.2, PIXEL_INK);
    p.ellipse(55, 23, 1.2, 1.2, PIXEL_INK);
    p.line(52, 34, 58, 33, PIXEL_INK, 0);
    p.px(51, 33, PIXEL_INK);
    lock(p, [36, 15], [31, 10], [38, 9], 6, CAPY, 2.4);
    // Olho fechadinho em paz
    p.line(44, 23, 46, 25, PIXEL_INK, 0);
    p.line(46, 25, 49, 23, PIXEL_INK, 0);
    p.line(44, 24, 46, 26, PIXEL_INK, 0);
    p.line(46, 26, 49, 24, PIXEL_INK, 0);
    p.ellipse(47, 30, 2.6, 1.4, '#e88f72');
    // Mexerica com folha
    discRelief(p, FABRIC.orange, 45, 9, 6, 5.4, { depth: 2, gloss: true });
    p.px(43, 11, FABRIC.orange.sh);
    p.px(47, 10, FABRIC.orange.sh);
    lock(p, [45, 5], [49, 2.4], [53, 5], 4, FABRIC.green, 1);
    // Toalhinha de sauna
    polyRelief(p, FABRIC.white, [[21, 24], [32, 24], [34, 38], [20, 38]], { depth: 2 });
    p.hline(21, 33, 34, FABRIC.blue.base);
    p.hline(21, 33, 36, FABRIC.blue.base);
  },

  // Peito cheio, bico aberto e dedo (pena) em riste
  pet_papagaio_sincerao: (p) => {
    // Cauda
    lock(p, [20, 44], [10, 52], [6, 61], 8, FABRIC.blue, 1.6);
    lock(p, [23, 46], [15, 54], [13, 61], 7, FABRIC.red, 1.6);
    relief(p, PARROT, (m) => m.ellipse(31, 38, 14, 17, '#fff'), { depth: 4 });
    relief(p, FABRIC.yellow, (m) => m.ellipse(37, 41, 7, 11, '#fff'), { depth: 3 });
    for (const [x, y] of [[35, 36], [39, 39], [35, 42], [39, 45], [36, 48]] as const) p.line(x - 1, y, x + 1, y + 1, FABRIC.yellow.sh, 0);
    // Pés
    for (const x of [28, 37]) {
      p.vline(x, 53, 57, FABRIC.orange.sh);
      strokeRelief(p, FABRIC.orange, [[x - 3, 59], [x + 4, 59]], 1.4);
    }
    // Asa de trás apontando a verdade
    lock(p, [43, 33], [54, 34], [60, 24], 8, PARROT, 1.6);
    lock(p, [44, 36], [54, 38], [61, 31], 6, FABRIC.blue, 1.4);
    // Asa da frente
    relief(p, PARROT, (m) => m.ellipse(21, 38, 7, 13, '#fff'), { depth: 3 });
    for (const y of [42, 46, 50]) lock(p, [20, y - 4], [17, y], [18, y + 3], 5, y > 44 ? FABRIC.blue : PARROT, 1.4);
    // Cabeça
    relief(p, PARROT, (m) => m.ellipse(35, 17, 13, 12.4, '#fff'), { depth: 4 });
    for (const [x, t] of [[29, 24], [33, 31], [37, 38]] as const) lock(p, [x, 8], [x - 3, 3], [t, 1.6], 5, FABRIC.yellow, 1);
    p.ellipse(39, 18, 7, 6.4, '#f8fafc');
    eye(p, 38, 16, 2.8, '#f59e0b');
    p.line(33, 10, 42, 11, PIXEL_INK, 1);
    // Bico escancarado
    polyRelief(p, FABRIC.steel, [[44, 12], [53, 13], [58, 19], [56, 23], [51, 19], [44, 20]], { depth: 2, gloss: true });
    p.poly([{ x: 44, y: 20 }, { x: 52, y: 20 }, { x: 51, y: 26 }, { x: 44, y: 25 }], '#7f1d1d');
    p.ellipse(48, 23.4, 2.4, 1.4, '#fb7185');
    polyRelief(p, FABRIC.steel, [[43, 24], [52, 25], [47, 29], [42, 28]], { depth: 1 });
  },

  // Pombo marombeiro: peitoral gigante, regata e faixa na cabeça
  pet_pombo_bombado: (p) => {
    lock(p, [16, 40], [8, 46], [6, 54], 9, PIGEON, 2);
    // Pernas finas (nunca treina perna)
    for (const x of [25, 36]) {
      p.vline(x, 50, 57, FABRIC.pink.base);
      p.vline(x + 1, 50, 57, FABRIC.pink.sh);
      strokeRelief(p, FABRIC.pink, [[x - 3, 59], [x + 5, 59]], 1.4);
    }
    relief(p, PIGEON, (m) => {
      m.ellipse(30, 38, 18, 14, '#fff');
      m.ellipse(36, 34, 15, 13, '#fff');
    }, { depth: 5 });
    // Regata justa marcando o peitoral
    relief(p, FABRIC.red, (m) => {
      m.ellipse(37, 37, 13, 11, '#fff');
      m.rect(20, 20, 34, 9, null);
    }, { depth: 3 });
    p.vline(38, 32, 46, FABRIC.red.dk);
    p.line(27, 40, 37, 41, FABRIC.red.dk, 0);
    p.line(39, 41, 49, 39, FABRIC.red.dk, 0);
    // Braços-asa flexionados
    for (const [a, b, c, d] of [
      [[17, 32], [9, 34], [10, 23], [15, 18]],
      [[49, 32], [55, 33], [55, 23], [50, 18]],
    ] as const) {
      relief(p, PIGEON, (m) => {
        m.capsule(a[0], a[1], b[0], b[1], 5, 4.6, '#fff');
        m.capsule(b[0], b[1], c[0], c[1], 4.6, 5.2, '#fff');
      }, { depth: 3 });
      lock(p, c, [(c[0] + d[0]) / 2, 14], d, 6, PIGEON, 2);
    }
    // Pescoço furta-cor e cabeça
    relief(p, FABRIC.purple, (m) => m.capsule(35, 27, 36, 20, 8, 7, '#fff'), { depth: 2 });
    tint(p, 26, 16, 22, 16, (x, y, c) => (c === FABRIC.purple.base && (x + y) % 5 < 2 ? FABRIC.teal.base : null));
    relief(p, PIGEON, (m) => m.ellipse(37, 13, 10, 9.4, '#fff'), { depth: 3 });
    boxRelief(p, FABRIC.yellow, 27, 6, 20, 4, { depth: 1 });
    lock(p, [28, 8], [22, 8], [19, 13], 4, FABRIC.yellow, 1);
    eye(p, 40, 13.6, 2.6, '#f97316');
    p.line(36, 10, 43, 12, PIXEL_INK, 1);
    p.ellipse(46, 14, 2.4, 1.8, '#ffffff');
    polyRelief(p, FABRIC.orange, [[46, 14], [53, 17], [46, 19]], { depth: 1, gloss: true });
  },
};

const WHITE_MUZZLE = FABRIC.white;

const CACHE = new Map<string, PixelRun[]>();

export const PET_KEYS: readonly string[] = Object.keys(PETS);

export function drawPet25D(assetKey: string): PixelPainter | null {
  const draw = PETS[assetKey];
  if (!draw) return null;
  const p = new PixelPainter(PET_SIZE, PET_SIZE);
  draw(p);
  p.outline(PIXEL_INK, 2);
  return p;
}

export function getPetRuns(assetKey: string): PixelRun[] | null {
  const cached = CACHE.get(assetKey);
  if (cached) return cached;
  const runs = drawPet25D(assetKey)?.compileRuns() ?? null;
  if (runs) CACHE.set(assetKey, runs);
  return runs;
}
