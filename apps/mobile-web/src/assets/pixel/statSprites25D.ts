import type { StatKey } from '@hero/shared';
import {
  PIXEL_INK,
  PixelPainter,
  blitAsciiGrid,
  buildColorRamp5,
  type PixelRun,
} from './pixelPainter';

const R_SKIN = buildColorRamp5('#f1b984');
const R_RED = buildColorRamp5('#e11d48');

const STAT_PALETTE: Readonly<Record<string, string>> = {
  i: PIXEL_INK,
  w: '#ffffff',
  // aço
  s: '#e6eef7',
  S: '#b4c3d6',
  t: '#7c8cab',
  T: '#4b5675',
  // ouro
  y: '#fff3a6',
  Y: '#facc15',
  o: '#c5760f',
  // vermelho
  r: '#ff8674',
  R: '#dc2a35',
  d: '#8e1438',
  // palha do panamá
  W: '#fff6dc',
  c: '#e6d2a4',
  C: '#b39363',
  // pele e cabelo
  k: '#d99a62',
  K: '#a8653c',
  M: '#3a1c14',
  // trevo
  g: '#d3ff9a',
  G: '#6fdc55',
  e: '#2fa84a',
  E: '#17693f',
};

const HELMET_GRID: readonly string[] = [
  '...........rrRR.....',
  '........rrRRRRRRd...',
  '......rRRRRdRRRRRd..',
  '.....rRRdddddRRRRRd.',
  '.....RRdyYYo..dRRRd.',
  '....wsssyYoSSt.dRRd.',
  '...wssssyYoSSSt.RRd.',
  '..wssssSyYoSSSttdRd.',
  '..wsssSSyYoSSSttdd..',
  '.wsssSSSyYoSSStttd..',
  '.wssSSSSyYoSSStttT..',
  '.yyyyYYYYYYYYYooooo.',
  '.YiiiiiiiYYiiiiiioo.',
  '.YYYiiiiiYYiiiiioo..',
  '.wssSSSSsYoSSSttT...',
  '.wsSiSiSsYoSiStiT...',
  '.wsSSSSSsYoSSSttT...',
  '..wsSiSisYoiSitT....',
  '..wssSSSsYoSSttT....',
  '...ssSSSsYoSttT.....',
  '....yyYYYYYYoo......',
];

const MALANDRO_GRID: readonly string[] = [
  '........wwwwww........',
  '......wwWWcWWWcc......',
  '.....wWWWWccWWWcC.....',
  '.....wWWWWWcWWWcC.....',
  '....wWWWWWWWWWWccC....',
  '....rRRRRRRRRRRRdd....',
  '....RRRRRRRRRRRRdd....',
  '..wwwwwWWWWWWWWcccc...',
  'wwWWWWWWWWWWWWWWcccCC.',
  '.CcccWWWWWWWWWccccCC..',
  '...CCCCCCCCCCCCCCC....',
  '....MKKKKKKKKKKKKM....',
  '....MkMMMkkkkMMMKM....',
  '....kkwikkkkkkkkKK....',
  '....kkwikkkKkiiiKK....',
  '....kkkkkkkKkkkkKK....',
  '.....kMMMMMMMMMKK.....',
  '.....kMkwwwwwMkKK.....',
  '......kkkddkkkKK......',
  '....RRwkkkkkkKKwRR....',
  '...wwwRRwKKKKwRRwwww..',
];

const CLOVER_GRID: readonly string[] = [
  '......ggG..GGe........',
  '.....gGGGGGGGGe.......',
  '.....gGGGgGGGGe.......',
  '.....GGGGgGGGeE.......',
  '..gg..GGGgGGeE..GGe...',
  '.gGGGG.GGgGeE.GGGGGe..',
  'gGGGGGG.GgeE.GGGGGGGe.',
  'GGGGGGGGgGEGGGGGGGGGe.',
  'GGGGGGGGGgeGgGGGGGGeE.',
  '.GgggggggggggggggGGE..',
  'gGGGGGGGGgeGGGGGGGGe..',
  'GGGGGGGeGgEeGGGGGGGGe.',
  'GGGGGGe.GGeE.GGGGGGeE.',
  '.GGGGe.GGgGeE.eGGGeE..',
  '..eeE.GGGgGGeE.eeEE...',
  '.....GGGGgGGGeE.......',
  '.....GGGGgGGGeEe......',
  '.....eGGGGeGGeEee.....',
  '......eeE..eEE.Eee....',
  '................Eee...',
  '.................Eee..',
];

type Drawer = (p: PixelPainter) => void;

/**
 * Sprites 24×24 Hi-Bit 2.5D dos 4 atributos do herói (inspirados no Hero Zero!):
 * - forca: braço musculoso flexionado com bíceps saltado
 * - resistencia: elmo de cavaleiro com penacho vermelho
 * - malandragem: malandro de chapéu panamá dando uma piscadela
 * - sorte: trevo de quatro folhas
 */
const STAT_25D_DRAWERS: Readonly<Record<StatKey, Drawer>> = {
  forca: (p) => {
    // Ombro/braço inferior horizontal (base)
    p.shadedCapsule(4, 15.5, 16, 16, 3.0, 2.8, R_SKIN);
    // Bíceps saltado e bem definido no meio (com espaço livre acima p/ destacar o muque!)
    p.shadedSphere(9.5, 12.8, 3.8, 3.4, R_SKIN, true);
    // Antebraço subindo à direita (deixando o vão livre entre bíceps e punho!)
    p.shadedCapsule(17, 15.5, 18, 9.5, 2.8, 2.4, R_SKIN);
    // Punho cerrado curvado levemente para a esquerda no topo
    p.shadedSphere(16.5, 6.8, 3.2, 2.8, R_SKIN, true);
    // Vão nítido de fundo (separa o bíceps do antebraço/punho p/ leitura instantânea!)
    for (let y = 8; y <= 10; y += 1) {
      for (let x = 12; x <= 14; x += 1) p.px(x, y, null);
    }
    // Linha interna de flexão muscular do bíceps + nós dos dedos no punho
    p.line(7.5, 13.5, 10.5, 15, R_SKIN.dk, 0);
    p.line(14, 13, 15.5, 14.5, R_SKIN.dk, 0);
    p.hline(14.5, 16.5, 7.5, R_SKIN.sh);
    p.px(8.5, 10.5, '#fff7ed');
    // Munhequeira vermelha esportiva
    p.rect(15.5, 10, 4.5, 2, R_RED.base);
    p.hline(15.5, 18.5, 10, R_RED.hi);
  },

  // Elmo de cavaleiro: viseira com fenda, respiros, friso dourado e penacho
  resistencia: (p) => blitAsciiGrid(p.buffer, HELMET_GRID, STAT_PALETTE, 2, 1),

  // Malandro carioca: chapéu panamá de fita vermelha, piscadela e bigodinho
  malandragem: (p) => blitAsciiGrid(p.buffer, MALANDRO_GRID, STAT_PALETTE, 1, 1),

  // Trevo de quatro folhas em coração, com nervura clara e talo curvo
  sorte: (p) => blitAsciiGrid(p.buffer, CLOVER_GRID, STAT_PALETTE, 1, 1),
};

const STAT_CACHE = new Map<StatKey, PixelRun[]>();

export function getStat25DRuns(stat: StatKey): PixelRun[] {
  const cached = STAT_CACHE.get(stat);
  if (cached) return cached;

  const sprite = new PixelPainter(24, 24);
  STAT_25D_DRAWERS[stat](sprite);
  sprite.outline(PIXEL_INK);
  const runs = sprite.compileRuns();
  STAT_CACHE.set(stat, runs);
  return runs;
}
