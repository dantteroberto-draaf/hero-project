import type {
  AvatarConfig,
  BeardStyle,
  EarStyle,
  EyeStyle,
  EyebrowStyle,
  FaceShape,
  HeroGender,
  MouthStyle,
  NoseStyle,
} from '@hero/shared';
import {
  PIXEL_INK,
  PixelPainter,
  buildColorRamp5,
  type ColorRamp5,
  type Point2D,
} from './pixelPainter';
import { buildHairRamp } from './hairSprites';
import { drawFaceBeard192, drawEars192, drawNewEyes192, drawNewMouth192, drawNewNose192, isNewEyeStyle } from './faceSprites';
import { drawBareFoot192, drawHand192 } from './handSprites';

export const HERO_PIXEL_WIDTH = 192;
export const HERO_PIXEL_HEIGHT = 256;

export type HeroPoseId =
  | 'maos_na_cintura'
  | 'bracos_cruzados'
  | 'postura_lateral'
  | 'pouso_heroi'
  | 'postura_poder'
  | 'punho_erguido'
  | 'disparo_teia'
  | 'levitacao_heroica';

export type HandPose =
  | 'fist_up'
  | 'fist_down'
  | 'fist_side'
  | 'fist_ground'
  | 'open'
  | 'web'
  | 'hip'
  | 'relaxed';

export interface WeaponGrip {
  mode: 'one_hand' | 'two_hand';
  handleStart: Point2D;
  handleEnd: Point2D;
  primaryHand: Point2D;
  secondaryHand?: Point2D;
  /** Arco: ponto onde a outra mão puxa a corda. */
  stringHand?: Point2D;
  headAtEnd?: boolean;
}

export interface HeroSkeleton192 {
  id: HeroPoseId;
  label: string;
  head: Point2D;
  neckBase: Point2D;
  torsoTop: Point2D;
  torsoBottom: Point2D;
  lShoulder: Point2D;
  lElbow: Point2D;
  lHand: Point2D;
  rShoulder: Point2D;
  rElbow: Point2D;
  rHand: Point2D;
  lHip: Point2D;
  lKnee: Point2D;
  lAnkle: Point2D;
  rHip: Point2D;
  rKnee: Point2D;
  rAnkle: Point2D;
  shadowCx: number;
  shadowCy: number;
  shadowRx: number;
  shadowRy: number;
  leftHandPose: HandPose;
  rightHandPose: HandPose;
  crossedArms?: boolean;
  frontLeftHand?: boolean;
  frontRightHand?: boolean;
  weaponGrip?: WeaponGrip;
  /** Rosto girado: desloca as feições em pixels (positivo = direita da tela). */
  faceTurn?: number;
}

const UNARMED_SKELETONS_192: Readonly<Record<HeroPoseId, HeroSkeleton192>> = {
  maos_na_cintura: {
    id: 'maos_na_cintura',
    label: 'Mãos na Cintura Clássica',
    head: { x: 96, y: 62 },
    neckBase: { x: 96, y: 94 },
    torsoTop: { x: 96, y: 100 },
    torsoBottom: { x: 96, y: 148 },
    lShoulder: { x: 70, y: 104 },
    lElbow: { x: 48, y: 128 },
    lHand: { x: 72, y: 148 },
    rShoulder: { x: 122, y: 104 },
    rElbow: { x: 144, y: 128 },
    rHand: { x: 120, y: 148 },
    lHip: { x: 82, y: 156 },
    lKnee: { x: 78, y: 194 },
    lAnkle: { x: 76, y: 232 },
    rHip: { x: 110, y: 156 },
    rKnee: { x: 114, y: 194 },
    rAnkle: { x: 116, y: 232 },
    shadowCx: 96,
    shadowCy: 240,
    shadowRx: 42,
    shadowRy: 8,
    leftHandPose: 'hip',
    rightHandPose: 'hip',
    frontLeftHand: true,
    frontRightHand: true,
  },
  bracos_cruzados: {
    id: 'bracos_cruzados',
    label: 'Braços Cruzados',
    head: { x: 96, y: 62 },
    neckBase: { x: 96, y: 94 },
    torsoTop: { x: 96, y: 100 },
    torsoBottom: { x: 96, y: 148 },
    lShoulder: { x: 70, y: 104 },
    lElbow: { x: 58, y: 132 },
    lHand: { x: 108, y: 125 },
    rShoulder: { x: 122, y: 104 },
    rElbow: { x: 134, y: 134 },
    rHand: { x: 78, y: 137 },
    lHip: { x: 82, y: 156 },
    lKnee: { x: 76, y: 194 },
    lAnkle: { x: 74, y: 232 },
    rHip: { x: 110, y: 156 },
    rKnee: { x: 116, y: 194 },
    rAnkle: { x: 118, y: 232 },
    shadowCx: 96,
    shadowCy: 240,
    shadowRx: 44,
    shadowRy: 8,
    leftHandPose: 'fist_side',
    rightHandPose: 'fist_side',
    crossedArms: true,
  },
  postura_lateral: {
    id: 'postura_lateral',
    label: 'Postura Clássica 3/4',
    head: { x: 97, y: 62 },
    neckBase: { x: 96, y: 94 },
    torsoTop: { x: 96, y: 100 },
    torsoBottom: { x: 94, y: 148 },
    // Lado da frente (esquerda da tela) mais baixo e aberto; o de trás recua
    lShoulder: { x: 69, y: 106 },
    lElbow: { x: 58, y: 133 },
    lHand: { x: 57, y: 160 },
    rShoulder: { x: 120, y: 102 },
    rElbow: { x: 130, y: 128 },
    rHand: { x: 131, y: 152 },
    lHip: { x: 80, y: 157 },
    lKnee: { x: 74, y: 196 },
    lAnkle: { x: 70, y: 234 },
    rHip: { x: 107, y: 155 },
    rKnee: { x: 113, y: 191 },
    rAnkle: { x: 117, y: 227 },
    shadowCx: 94,
    shadowCy: 239,
    shadowRx: 46,
    shadowRy: 9,
    leftHandPose: 'relaxed',
    rightHandPose: 'relaxed',
    frontLeftHand: true,
    frontRightHand: false,
    faceTurn: 2,
  },
  pouso_heroi: {
    id: 'pouso_heroi',
    label: 'Pouso de Herói',
    head: { x: 96, y: 100 },
    neckBase: { x: 96, y: 132 },
    torsoTop: { x: 96, y: 138 },
    torsoBottom: { x: 96, y: 178 },
    lShoulder: { x: 70, y: 142 },
    lElbow: { x: 44, y: 176 },
    lHand: { x: 34, y: 221 },
    rShoulder: { x: 122, y: 142 },
    rElbow: { x: 150, y: 152 },
    rHand: { x: 160, y: 178 },
    lHip: { x: 78, y: 184 },
    lKnee: { x: 54, y: 192 },
    lAnkle: { x: 64, y: 232 },
    rHip: { x: 112, y: 184 },
    rKnee: { x: 138, y: 202 },
    rAnkle: { x: 130, y: 232 },
    shadowCx: 96,
    shadowCy: 240,
    shadowRx: 56,
    shadowRy: 10,
    leftHandPose: 'fist_ground',
    rightHandPose: 'open',
    frontLeftHand: true,
    frontRightHand: false,
  },
  postura_poder: {
    id: 'postura_poder',
    label: 'Postura de Poder',
    head: { x: 94, y: 62 },
    neckBase: { x: 94, y: 94 },
    torsoTop: { x: 94, y: 100 },
    torsoBottom: { x: 96, y: 148 },
    lShoulder: { x: 68, y: 104 },
    lElbow: { x: 56, y: 130 },
    lHand: { x: 46, y: 154 },
    rShoulder: { x: 120, y: 102 },
    rElbow: { x: 142, y: 122 },
    rHand: { x: 128, y: 148 },
    lHip: { x: 82, y: 156 },
    lKnee: { x: 74, y: 194 },
    lAnkle: { x: 68, y: 232 },
    rHip: { x: 110, y: 156 },
    rKnee: { x: 120, y: 194 },
    rAnkle: { x: 128, y: 232 },
    shadowCx: 98,
    shadowCy: 240,
    shadowRx: 48,
    shadowRy: 8,
    leftHandPose: 'fist_down',
    rightHandPose: 'fist_side',
    frontLeftHand: false,
    frontRightHand: true,
  },
  punho_erguido: {
    id: 'punho_erguido',
    label: 'Punho Erguido',
    head: { x: 96, y: 62 },
    neckBase: { x: 96, y: 94 },
    torsoTop: { x: 96, y: 100 },
    torsoBottom: { x: 96, y: 148 },
    lShoulder: { x: 70, y: 104 },
    lElbow: { x: 54, y: 126 },
    lHand: { x: 48, y: 82 },
    rShoulder: { x: 122, y: 104 },
    rElbow: { x: 132, y: 130 },
    rHand: { x: 140, y: 158 },
    lHip: { x: 82, y: 156 },
    lKnee: { x: 74, y: 194 },
    lAnkle: { x: 68, y: 232 },
    rHip: { x: 110, y: 156 },
    rKnee: { x: 122, y: 194 },
    rAnkle: { x: 132, y: 232 },
    shadowCx: 98,
    shadowCy: 240,
    shadowRx: 50,
    shadowRy: 8,
    leftHandPose: 'fist_up',
    rightHandPose: 'relaxed',
    frontLeftHand: false,
    frontRightHand: false,
  },
  disparo_teia: {
    id: 'disparo_teia',
    label: 'Lançador Urbano',
    head: { x: 94, y: 62 },
    neckBase: { x: 94, y: 94 },
    torsoTop: { x: 96, y: 100 },
    torsoBottom: { x: 94, y: 146 },
    lShoulder: { x: 70, y: 104 },
    lElbow: { x: 56, y: 126 },
    lHand: { x: 38, y: 118 },
    rShoulder: { x: 122, y: 102 },
    rElbow: { x: 144, y: 88 },
    rHand: { x: 164, y: 66 },
    lHip: { x: 80, y: 154 },
    lKnee: { x: 62, y: 188 },
    lAnkle: { x: 66, y: 230 },
    rHip: { x: 110, y: 154 },
    rKnee: { x: 128, y: 192 },
    rAnkle: { x: 142, y: 232 },
    shadowCx: 102,
    shadowCy: 240,
    shadowRx: 56,
    shadowRy: 9,
    leftHandPose: 'fist_side',
    rightHandPose: 'web',
    frontLeftHand: false,
    frontRightHand: false,
  },
  levitacao_heroica: {
    id: 'levitacao_heroica',
    label: 'Levitação Heroica',
    head: { x: 98, y: 62 },
    neckBase: { x: 98, y: 94 },
    torsoTop: { x: 98, y: 100 },
    torsoBottom: { x: 98, y: 144 },
    lShoulder: { x: 72, y: 104 },
    lElbow: { x: 48, y: 98 },
    lHand: { x: 29, y: 84 },
    rShoulder: { x: 122, y: 104 },
    rElbow: { x: 136, y: 126 },
    rHand: { x: 152, y: 108 },
    lHip: { x: 86, y: 152 },
    lKnee: { x: 86, y: 186 },
    lAnkle: { x: 90, y: 216 },
    rHip: { x: 108, y: 152 },
    rKnee: { x: 112, y: 176 },
    rAnkle: { x: 104, y: 202 },
    shadowCx: 98,
    shadowCy: 242,
    shadowRx: 30,
    shadowRy: 6,
    leftHandPose: 'open',
    rightHandPose: 'fist_up',
    frontLeftHand: false,
    frontRightHand: false,
  },
};

/** Cabo que passa pela mão: `back` pixels para o pé da arma e `front` para a ponta. */
function gripAt(hand: Point2D, tilt: Point2D, back: number, front: number): WeaponGrip {
  const len = Math.hypot(tilt.x, tilt.y) || 1;
  const d = { x: tilt.x / len, y: tilt.y / len };
  return {
    mode: 'one_hand',
    handleStart: { x: hand.x - d.x * back, y: hand.y - d.y * back },
    handleEnd: { x: hand.x + d.x * front, y: hand.y + d.y * front },
    primaryHand: hand,
    headAtEnd: true,
  };
}

/**
 * Poses com arma. O cabo cruza a palma: quando ele fica em pé, o antebraço vem quase deitado;
 * com o braço solto, a mão segura perto do pé do cabo e a arma pende para fora.
 */
const ARMED_SKELETONS_192: Readonly<Record<HeroPoseId, HeroSkeleton192>> = {
  maos_na_cintura: {
    ...UNARMED_SKELETONS_192.maos_na_cintura,
    rElbow: { x: 138, y: 131 },
    rHand: { x: 161, y: 119 },
    frontLeftHand: true,
    frontRightHand: false,
    weaponGrip: gripAt({ x: 161, y: 119 }, { x: 0.07, y: -1 }, 48, 58),
  },
  bracos_cruzados: {
    ...UNARMED_SKELETONS_192.bracos_cruzados,
    crossedArms: false,
    lElbow: { x: 56, y: 131 },
    lHand: { x: 100, y: 136 },
    leftHandPose: 'fist_side',
    rElbow: { x: 140, y: 131 },
    rHand: { x: 158, y: 111 },
    frontLeftHand: true,
    frontRightHand: false,
    weaponGrip: gripAt({ x: 158, y: 111 }, { x: 0.12, y: -1 }, 36, 54),
  },
  postura_lateral: {
    ...UNARMED_SKELETONS_192.postura_lateral,
    lElbow: { x: 50, y: 131 },
    lHand: { x: 52, y: 161 },
    frontLeftHand: false,
    weaponGrip: gripAt({ x: 52, y: 161 }, { x: -0.5, y: 0.866 }, 16, 42),
  },
  pouso_heroi: {
    ...UNARMED_SKELETONS_192.pouso_heroi,
    rElbow: { x: 142, y: 166 },
    rHand: { x: 161, y: 149 },
    frontLeftHand: true,
    frontRightHand: false,
    weaponGrip: gripAt({ x: 161, y: 149 }, { x: 0.07, y: -1 }, 42, 50),
  },
  postura_poder: {
    ...UNARMED_SKELETONS_192.postura_poder,
    rElbow: { x: 138, y: 128 },
    rHand: { x: 161, y: 126 },
    frontRightHand: false,
    weaponGrip: gripAt({ x: 161, y: 126 }, { x: 0.08, y: -1 }, 44, 58),
  },
  punho_erguido: {
    ...UNARMED_SKELETONS_192.punho_erguido,
    lElbow: { x: 48, y: 124 },
    lHand: { x: 31, y: 97 },
    frontLeftHand: false,
    weaponGrip: gripAt({ x: 31, y: 97 }, { x: 0.2, y: -1 }, 38, 54),
  },
  disparo_teia: {
    ...UNARMED_SKELETONS_192.disparo_teia,
    lElbow: { x: 50, y: 128 },
    lHand: { x: 76, y: 135 },
    rElbow: { x: 146, y: 124 },
    rHand: { x: 118, y: 114 },
    frontLeftHand: false,
    frontRightHand: false,
    weaponGrip: {
      ...gripAt({ x: 118, y: 114 }, { x: 2, y: -1 }, 76, 44),
      mode: 'two_hand',
      secondaryHand: { x: 76, y: 135 },
    },
  },
  levitacao_heroica: {
    ...UNARMED_SKELETONS_192.levitacao_heroica,
    rElbow: { x: 140, y: 128 },
    rHand: { x: 160, y: 112 },
    frontRightHand: false,
    weaponGrip: gripAt({ x: 160, y: 112 }, { x: 0.09, y: -1 }, 36, 54),
  },
};

export const HERO_SKELETONS_192 = UNARMED_SKELETONS_192;

export type GripStyle = 'handle' | 'pinch' | 'shield';

/** Cabo é abraçado; chinelo é pinçado entre polegar e dedos; calota vai presa no braço. */
export function getGripStyle(weaponKey: string): GripStyle {
  if (weaponKey.includes('calota')) return 'shield';
  return weaponKey.includes('chinelo') ? 'pinch' : 'handle';
}

/** O chinelo não tem cabo para duas mãos: no lançador, ele vai na mão erguida, pronto p/ arremesso. */
const FLAT_WEAPON_LAUNCHER: HeroSkeleton192 = {
  ...UNARMED_SKELETONS_192.disparo_teia,
  rElbow: { x: 146, y: 92 },
  rHand: { x: 156, y: 66 },
  weaponGrip: {
    mode: 'one_hand',
    handleStart: { x: 146, y: 96 },
    handleEnd: { x: 170, y: 30 },
    primaryHand: { x: 156, y: 66 },
    headAtEnd: true,
  },
};

/** Com o arco, o lançador vira pose de tiro: um braço segura, o outro puxa a corda. */
const ARCHER_LAUNCHER: HeroSkeleton192 = {
  ...UNARMED_SKELETONS_192.disparo_teia,
  lElbow: { x: 58, y: 124 },
  lHand: { x: 98, y: 112 },
  leftHandPose: 'fist_side',
  frontLeftHand: true,
  rElbow: { x: 140, y: 106 },
  rHand: { x: 154, y: 108 },
  weaponGrip: {
    mode: 'one_hand',
    handleStart: { x: 150, y: 152 },
    handleEnd: { x: 158, y: 64 },
    primaryHand: { x: 154, y: 108 },
    stringHand: { x: 106, y: 111 },
    headAtEnd: true,
  },
};

export function resolveHeroSkeleton192(
  poseId: string,
  heldWeaponKey: string | null = null,
): HeroSkeleton192 {
  const key: HeroPoseId =
    poseId in UNARMED_SKELETONS_192 ? (poseId as HeroPoseId) : 'maos_na_cintura';
  if (!heldWeaponKey) return UNARMED_SKELETONS_192[key];
  if (key === 'disparo_teia' && heldWeaponKey.includes('arco')) return ARCHER_LAUNCHER;
  if (key === 'disparo_teia' && getGripStyle(heldWeaponKey) !== 'handle') return FLAT_WEAPON_LAUNCHER;
  return ARMED_SKELETONS_192[key];
}

/** A mão deste lado (-1 esquerda da tela, 1 direita) está segurando a arma? */
export function isGripping(sk: HeroSkeleton192, side: -1 | 1): boolean {
  if (!sk.weaponGrip) return false;
  const wrist = side === -1 ? sk.lHand : sk.rHand;
  const { primaryHand, secondaryHand } = sk.weaponGrip;
  return [primaryHand, secondaryHand].some((h) => h && h.x === wrist.x && h.y === wrist.y);
}

export interface TorsoBounds {
  cx: number;
  topCx: number;
  botCx: number;
  topY: number;
  botY: number;
  chestW: number;
  waistW: number;
}

export interface TorsoSlice {
  cx: number;
  halfW: number;
  left: number;
  right: number;
}

export function getTorsoBounds(sk: HeroSkeleton192, gender: HeroGender): TorsoBounds {
  const isFemale = gender === 'feminino';
  return {
    cx: sk.torsoTop.x,
    topCx: sk.torsoTop.x,
    botCx: sk.torsoBottom.x,
    topY: sk.torsoTop.y,
    botY: sk.torsoBottom.y + 4,
    chestW: isFemale ? 20 : 23,
    waistW: isFemale ? 17 : 21,
  };
}

export function getTorsoSlice(tb: TorsoBounds, y: number): TorsoSlice {
  const h = Math.max(1, tb.botY - tb.topY);
  const t = Math.max(0, Math.min(1, (y - tb.topY) / h));
  const cx = tb.topCx + (tb.botCx - tb.topCx) * t;
  const halfW = tb.chestW + (tb.waistW - tb.chestW) * t;
  return {
    cx,
    halfW,
    left: Math.round(cx - halfW),
    right: Math.round(cx + halfW),
  };
}

export function resolveAvatarFaceStyles(avatar: AvatarConfig): {
  eyeStyle: EyeStyle;
  mouthStyle: MouthStyle;
  eyebrowStyle: EyebrowStyle;
  noseStyle: NoseStyle;
  faceShape: FaceShape;
  earStyle: EarStyle;
  beardStyle: BeardStyle;
} {
  const legacySerious = avatar.faceStyle === 'serio';
  return {
    eyeStyle: avatar.eyeStyle ?? (legacySerious ? 'determinado' : 'classico'),
    mouthStyle: avatar.mouthStyle ?? (legacySerious ? 'serio' : 'sorriso'),
    eyebrowStyle: avatar.eyebrowStyle ?? (legacySerious ? 'brava' : 'normal'),
    noseStyle: avatar.noseStyle ?? 'classico',
    faceShape: avatar.faceShape ?? 'oval',
    earStyle: avatar.earStyle ?? 'normal',
    beardStyle: avatar.beardStyle ?? 'nenhuma',
  };
}

// =============================================================================
// CORPO BASE, ROSTO (5 FORMATOS) E MÃOS ESCULPIDAS (192×256)
// =============================================================================
export function drawBaseBody192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  avatar: AvatarConfig,
  skinRamp: ColorRamp5,
  hideFeet: boolean,
  /** Capacete ou capuz cobre as orelhas: nada pode sobrar para fora do casco. */
  hideEars = false,
  handRamp: ColorRamp5 = skinRamp,
): void {
  const gender: HeroGender = avatar.gender === 'feminino' ? 'feminino' : 'masculino';
  const isFemale = gender === 'feminino';
  const { faceShape, earStyle, beardStyle } = resolveAvatarFaceStyles(avatar);
  const tb = getTorsoBounds(sk, gender);
  const thighR = 11.4;
  const kneeR = isFemale ? 9.4 : 10.0;
  const ankleR = isFemale ? 6.8 : 7.6;
  const { shoulder: upperArmR, elbow: elbowR, wrist: wristR, hand: handScale } = getArmRadii(gender);

  // Pernas contínuas volumétricas
  p.shadedCapsule(sk.lHip.x, sk.lHip.y, sk.lKnee.x, sk.lKnee.y, thighR, kneeR, skinRamp);
  p.shadedCapsule(sk.lKnee.x, sk.lKnee.y, sk.lAnkle.x, sk.lAnkle.y, kneeR, ankleR, skinRamp);
  p.shadedCapsule(sk.rHip.x, sk.rHip.y, sk.rKnee.x, sk.rKnee.y, thighR, kneeR, skinRamp);
  p.shadedCapsule(sk.rKnee.x, sk.rKnee.y, sk.rAnkle.x, sk.rAnkle.y, kneeR, ankleR, skinRamp);

  if (!hideFeet) {
    drawBareFoot192(p, sk.lAnkle, -1, skinRamp);
    drawBareFoot192(p, sk.rAnkle, 1, skinRamp);
  }

  // Tronco anatômico alinhado exatamente ao trapézio de `getTorsoBounds` / `getTorsoSlice`
  const neckR = isFemale ? 6.8 : 8.0;
  const shoulderY = sk.torsoTop.y;
  const hipY = tb.botY + 2;

  p.poly(
    [
      { x: tb.topCx - neckR - 2, y: shoulderY - 2 },
      { x: tb.topCx + neckR + 2, y: shoulderY - 2 },
      { x: tb.topCx + tb.chestW, y: tb.topY + 2 },
      { x: tb.botCx + tb.waistW, y: hipY },
      { x: tb.botCx - tb.waistW, y: hipY },
      { x: tb.topCx - tb.chestW, y: tb.topY + 2 },
    ],
    skinRamp.base,
  );
  for (let y = tb.topY; y <= hipY; y += 1) {
    const sl = getTorsoSlice(tb, y);
    p.hline(sl.left, Math.min(sl.right, sl.left + 5), y, skinRamp.hi);
    p.hline(Math.max(sl.left, sl.right - 5), sl.right, y, skinRamp.sh);
  }

  // Pescoço cilíndrico com sombra projetada do queixo
  p.shadedCapsule(sk.neckBase.x, shoulderY + 2, sk.head.x, sk.head.y + 20, neckR, neckR - 0.6, skinRamp);
  p.ellipse(sk.head.x, sk.head.y + 28, neckR + 1, 3.2, skinRamp.sh);
  // Clavículas sutis
  p.line(tb.topCx - 12, shoulderY + 6, tb.topCx - 4, shoulderY + 8, skinRamp.sh, 0);
  p.line(tb.topCx + 12, shoulderY + 6, tb.topCx + 4, shoulderY + 8, skinRamp.sh, 0);

  // Esferas dos ombros suaves + braços
  p.shadedSphere(sk.lShoulder.x, sk.lShoulder.y + 1, upperArmR - 0.6, upperArmR - 0.8, skinRamp, false);
  p.shadedSphere(sk.rShoulder.x, sk.rShoulder.y + 1, upperArmR - 0.6, upperArmR - 0.8, skinRamp, false);
  p.shadedCapsule(sk.lShoulder.x, sk.lShoulder.y, sk.lElbow.x, sk.lElbow.y, upperArmR, elbowR, skinRamp);
  p.shadedCapsule(sk.rShoulder.x, sk.rShoulder.y, sk.rElbow.x, sk.rElbow.y, upperArmR, elbowR, skinRamp);

  // Antebraços que ficam ao lado do corpo; os da frente são pintados depois da roupa
  if (!sk.crossedArms) {
    for (const side of [-1, 1] as const) {
      const isLeft = side === -1;
      if (isGripping(sk, side) || (isLeft ? sk.frontLeftHand : sk.frontRightHand)) continue;
      const elbow = isLeft ? sk.lElbow : sk.rElbow;
      const wrist = isLeft ? sk.lHand : sk.rHand;
      const pose = isLeft ? sk.leftHandPose : sk.rightHandPose;
      p.shadedCapsule(elbow.x, elbow.y, wrist.x, wrist.y, elbowR, wristR, skinRamp);
      drawHand192(p, elbow, wrist, pose, side, handRamp, handScale);
    }
  }

  // Cabeça ~48×54 com 5 formatos de rosto e orelhas detalhadas
  const hcx = sk.head.x;
  const hcy = sk.head.y;
  let headRx = isFemale ? 22.4 : 24.0;
  let headRy = isFemale ? 26.0 : 26.8;
  if (faceShape === 'redondo') {
    headRx += 2.4;
    headRy -= 0.8;
  } else if (faceShape === 'quadrado') {
    headRx += 1.2;
  } else if (faceShape === 'afilado') {
    headRx -= 1.2;
  }

  if (!hideEars) drawEars192(p, { x: hcx, y: hcy }, headRx, earStyle, skinRamp);

  // Crânio / formato de rosto
  p.ellipse(hcx, hcy, headRx, headRy, skinRamp.base);
  if (faceShape === 'quadrado') {
    p.rect(hcx - headRx + 2, hcy, (headRx - 2) * 2, 22, skinRamp.base);
    p.hline(hcx - headRx + 4, hcx + headRx - 4, hcy + 22, skinRamp.base);
  } else if (faceShape === 'redondo') {
    p.ellipse(hcx, hcy + 6, headRx + 1, 20, skinRamp.base);
  } else if (faceShape === 'afilado') {
    p.poly(
      [
        { x: hcx - headRx + 2, y: hcy + 4 },
        { x: hcx + headRx - 2, y: hcy + 4 },
        { x: hcx + 8, y: hcy + 24 },
        { x: hcx, y: hcy + 30 },
        { x: hcx - 8, y: hcy + 24 },
      ],
      skinRamp.base,
    );
  } else if (faceShape === 'coracao') {
    p.ellipse(hcx - 8, hcy - 4, 17, 17, skinRamp.base);
    p.ellipse(hcx + 8, hcy - 4, 17, 17, skinRamp.base);
    p.poly(
      [
        { x: hcx - 20, y: hcy + 6 },
        { x: hcx + 20, y: hcy + 6 },
        { x: hcx, y: hcy + 28 },
      ],
      skinRamp.base,
    );
  } else {
    p.poly(
      [
        { x: hcx - (isFemale ? 14 : 17), y: hcy + 14 },
        { x: hcx + (isFemale ? 14 : 17), y: hcy + 14 },
        { x: hcx + (isFemale ? 6 : 9), y: hcy + 26 },
        { x: hcx - (isFemale ? 6 : 9), y: hcy + 26 },
      ],
      skinRamp.base,
    );
  }

  // Iluminação volumétrica suave na testa/bochecha esquerda e sombra fina direita
  p.ellipse(hcx - 6, hcy - 6, headRx - 8, headRy - 10, skinRamp.hi);
  for (let y = Math.floor(hcy - headRy); y <= Math.ceil(hcy + headRy + 4); y += 1) {
    for (let x = hcx + Math.round(headRx * 0.45); x <= hcx + Math.ceil(headRx) + 1; x += 1) {
      if (p.get(x, y)) p.px(x, y, skinRamp.sh);
    }
  }
  p.hline(hcx - 8, hcx + 8, hcy + (faceShape === 'afilado' ? 28 : 26), skinRamp.sh);
  drawFaceBeard192(p, sk, beardStyle, buildHairRamp(avatar.hairColor || '#1f2937'), skinRamp);
}

// =============================================================================
// FEIÇÕES CARICATAS & AGRESSIVAS ESTILO HERO ZERO (192×256)
// 11 olhos × 6 sobrancelhas × 10 narizes × 11 bocas (as opções novas ficam em faceSprites)
// =============================================================================
export function drawFaceFeatures192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  avatar: AvatarConfig,
  skinRamp: ColorRamp5,
  hideEyes: boolean,
): void {
  const cx = sk.head.x + (sk.faceTurn ?? 0);
  const cy = sk.head.y;
  const isFemale = avatar.gender === 'feminino';
  const { eyeStyle, mouthStyle, eyebrowStyle, noseStyle } = resolveAvatarFaceStyles(avatar);
  const irisBase = '#1e293b';
  const irisLight = isFemale ? '#60a5fa' : '#38bdf8';

  if (!hideEyes) {
    for (const side of [-1, 1] as const) {
      const ex = cx + side * 10;
      const ey = cy;

      if (isNewEyeStyle(eyeStyle)) {
        drawNewEyes192(p, eyeStyle, side, ex, ey, skinRamp, irisLight);
      } else if (eyeStyle === 'fechado') {
        // Olhos fechados caricatos em risada/deboche com pés-de-galinha!
        p.line(ex - 6, ey + 2, ex - 2, ey - 2, PIXEL_INK, 1);
        p.line(ex - 2, ey - 2, ex + 2, ey - 2, PIXEL_INK, 1);
        p.line(ex + 2, ey - 2, ex + 6, ey + 2, PIXEL_INK, 1);
        p.px(ex + side * 7, ey + 1, skinRamp.sh);
        p.px(ex + side * 7, ey - 1, skinRamp.sh);
      } else if (eyeStyle === 'anime') {
        // Olhos de batalha bem angulados (\ /) estilo HQ/shonen agressivo!
        p.poly(
          [
            { x: ex - 6, y: ey + (side === -1 ? -4 : -1) },
            { x: ex + 6, y: ey + (side === -1 ? -1 : -4) },
            { x: ex + 5, y: ey + 4 },
            { x: ex - 5, y: ey + 4 },
          ],
          '#ffffff',
        );
        p.rect(ex - 3, ey - 2, 6, 6, '#0f172a');
        p.rect(ex - 2, ey - 1, 4, 4, '#1d4ed8');
        p.hline(ex - 2, ex + 2, ey + 3, irisLight);
        p.rect(ex - 1, ey, 2, 2, PIXEL_INK);
        p.rect(ex - 2, ey - 2, 2, 2, '#ffffff');
        // Delineado superior espesso inclinado para o nariz
        p.line(ex - 6, ey + (side === -1 ? -4 : -1), ex + 6, ey + (side === -1 ? -1 : -4), PIXEL_INK, 1);
        p.hline(ex - 5, ex + 5, ey + 5, PIXEL_INK);
      } else if (eyeStyle === 'fofo') {
        // Arregalados cômicos estilo Hero Zero (levemente assimétricos p/ energia caricata!)
        const rx = side === -1 ? 6.2 : 5.4;
        const ry = side === -1 ? 6.2 : 5.4;
        p.ellipse(ex, ey, rx, ry, '#ffffff');
        p.line(ex - 5, ey - 5, ex + 5, ey - 5, PIXEL_INK, 0);
        p.ellipse(ex + side * 0.5, ey + 0.5, 3.2, 3.4, '#0f172a');
        p.ellipse(ex + side * 0.5, ey + 1.5, 2.0, 1.8, '#2563eb');
        p.rect(ex - 2, ey - 2, 2, 2, '#ffffff');
        p.px(ex + 2, ey + 2, '#fde047');
        p.hline(ex - 4, ex + 4, ey + Math.round(ry), PIXEL_INK);
      } else if (eyeStyle === 'determinado') {
        // Olhos cerrados de brigão: pálpebra pesada reta + olhar feroz!
        p.rect(ex - 6, ey - 1, 12, 5, '#ffffff');
        const px0 = ex + (side === -1 ? -1 : -3);
        p.rect(px0, ey - 1, 5, 5, irisBase);
        p.hline(px0, px0 + 4, ey + 3, irisLight);
        p.rect(px0 + 1, ey, 3, 2, PIXEL_INK);
        p.px(px0, ey - 1, '#ffffff');
        p.rect(ex - 6, ey - 3, 12, 3, PIXEL_INK);
        p.hline(ex - 5, ex + 5, ey + 4, PIXEL_INK);
        p.hline(ex - 4, ex + 4, ey + 6, skinRamp.sh);
      } else if (eyeStyle === 'desconfiado') {
        // Olhos semicerrados malandros com pálpebra diagonal pesada e olheira!
        p.rect(ex - 6, ey, 12, 5, '#ffffff');
        p.rect(ex + 1, ey, 4, 5, irisBase);
        p.px(ex + 2, ey + 1, '#ffffff');
        p.line(ex - 6, ey - 2, ex + 6, ey - 1, PIXEL_INK, 1);
        p.hline(ex - 5, ex + 5, ey + 5, PIXEL_INK);
        p.hline(ex - 4, ex + 4, ey + 7, skinRamp.sh);
      } else {
        // classico: confiante caricato de HQ com pálpebra grossa e íris expressiva
        p.rect(ex - 6, ey - 3, 12, 8, '#ffffff');
        const px0 = ex + (side === -1 ? -1 : -4);
        p.rect(px0, ey - 3, 5, 8, irisBase);
        p.hline(px0 + 1, px0 + 3, ey + 3, irisLight);
        p.rect(px0 + 1, ey - 1, 3, 3, PIXEL_INK);
        p.rect(px0, ey - 2, 2, 2, '#ffffff');
        p.line(ex - 6, ey - 4, ex + 6, ey - 3, PIXEL_INK, 1);
        p.hline(ex - 5, ex + 5, ey + 5, PIXEL_INK);
        p.hline(ex - 4, ex + 4, ey + 7, skinRamp.sh);
      }

      // Cílios puxados femininos
      const winking = eyeStyle === 'piscadinha' && side === 1;
      if (isFemale && eyeStyle !== 'fechado' && !winking) {
        const lashX = ex + side * 6;
        p.line(lashX - side, ey - 4, lashX + side * 2, ey - 6, PIXEL_INK, 0);
        p.px(lashX + side, ey - 2, PIXEL_INK);
      }

      // 6 Sobrancelhas MUITO mais próximas dos olhos (browY = ey - 6!)
      const browY = ey - (eyeStyle === 'arregalado' ? 10 : 6);
      if (eyebrowStyle === 'grossa') {
        p.line(
          ex - 6,
          browY + (side === -1 ? -1 : 1),
          ex + 6,
          browY + (side === -1 ? 1 : -1),
          PIXEL_INK,
          2,
        );
      } else if (eyebrowStyle === 'brava') {
        // V furioso mergulhando forte no centro!
        p.line(
          ex - 6,
          browY + (side === -1 ? -2 : 3),
          ex + 6,
          browY + (side === -1 ? 3 : -2),
          PIXEL_INK,
          1,
        );
      } else if (eyebrowStyle === 'arqueada') {
        // Assimétrica de deboche (esquerda alta, direita pressionada baixa!)
        if (side === -1) {
          p.line(ex - 6, browY - 1, ex, browY - 4, PIXEL_INK, 1);
          p.line(ex, browY - 4, ex + 6, browY - 1, PIXEL_INK, 1);
        } else {
          p.line(ex - 6, browY + 2, ex + 6, browY - 1, PIXEL_INK, 1);
        }
      } else if (eyebrowStyle === 'fina') {
        p.line(
          ex - 5,
          browY + (side === -1 ? -1 : 1),
          ex + 5,
          browY + (side === -1 ? 1 : -1),
          PIXEL_INK,
          0,
        );
      } else if (eyebrowStyle === 'normal') {
        // Heroica firme e encostada sobre o olho
        p.line(
          ex - 6,
          browY + (side === -1 ? -1 : 1),
          ex + 6,
          browY + (side === -1 ? 1 : -1),
          PIXEL_INK,
          1,
        );
      }
    }
    if (eyebrowStyle === 'brava') {
      // Vincos de fúria entre os olhos
      p.vline(cx - 2, cy - 6, cy - 2, skinRamp.dk);
      p.vline(cx + 2, cy - 6, cy - 2, skinRamp.dk);
    }
    if (eyebrowStyle === 'unibrow') {
      // Monocelha agressiva fundida em V bem próxima aos olhos
      p.line(cx - 16, cy - 8, cx, cy - 4, PIXEL_INK, 2);
      p.line(cx, cy - 4, cx + 16, cy - 8, PIXEL_INK, 2);
    }
  }

  // 6 Narizes caricatos selecionáveis (estilo Hero Zero!)
  if (drawNewNose192(p, noseStyle, cx, cy, skinRamp)) {
    // desenhado em faceSprites
  } else if (noseStyle === 'batata') {
    p.ellipse(cx, cy + 8, 5.6, 4.4, skinRamp.base);
    p.ellipse(cx - 1.5, cy + 6.5, 2.2, 1.5, skinRamp.hi);
    p.hline(cx - 4, cx + 4, cy + 12, skinRamp.dk);
    p.px(cx - 5, cy + 10, skinRamp.dk);
    p.px(cx + 5, cy + 10, skinRamp.dk);
    p.px(cx - 3, cy + 11, PIXEL_INK);
    p.px(cx + 3, cy + 11, PIXEL_INK);
  } else if (noseStyle === 'pontudo') {
    p.poly(
      [
        { x: cx - 1, y: cy + 3 },
        { x: cx + 6, y: cy + 10 },
        { x: cx - 2, y: cy + 11 },
      ],
      skinRamp.base,
    );
    p.line(cx - 1, cy + 3, cx + 6, cy + 10, skinRamp.hi, 0);
    p.line(cx - 2, cy + 11, cx + 6, cy + 10, PIXEL_INK, 0);
    p.px(cx - 1, cy + 10, skinRamp.dk);
  } else if (noseStyle === 'arrebitado') {
    p.ellipse(cx, cy + 7, 3.8, 2.8, skinRamp.hi);
    p.hline(cx - 3, cx + 3, cy + 10, skinRamp.sh);
    p.rect(cx - 3, cy + 8, 2, 2, PIXEL_INK);
    p.rect(cx + 1, cy + 8, 2, 2, PIXEL_INK);
  } else if (noseStyle === 'largo') {
    p.poly(
      [
        { x: cx - 3, y: cy + 4 },
        { x: cx + 3, y: cy + 4 },
        { x: cx + 6, y: cy + 11 },
        { x: cx - 6, y: cy + 11 },
      ],
      skinRamp.base,
    );
    p.vline(cx - 2, cy + 5, cy + 9, skinRamp.hi);
    p.hline(cx - 6, cx + 6, cy + 11, PIXEL_INK);
    p.rect(cx - 4, cy + 9, 2, 2, skinRamp.dk);
    p.rect(cx + 2, cy + 9, 2, 2, skinRamp.dk);
  } else if (noseStyle === 'fino') {
    p.vline(cx, cy + 4, cy + 10, skinRamp.sh);
    p.px(cx - 1, cy + 9, skinRamp.hi);
    p.hline(cx - 1, cx + 2, cy + 11, skinRamp.dk);
  } else {
    // classico de HQ angulado
    p.vline(cx - 1, cy + 3, cy + 10, skinRamp.sh);
    p.line(cx - 1, cy + 3, cx + 3, cy + 9, skinRamp.base, 0);
    p.hline(cx - 2, cx + 3, cy + 10, PIXEL_INK);
    p.px(cx - 1, cy + 8, skinRamp.hi);
    p.px(cx + 2, cy + 9, skinRamp.dk);
  }

  // Blush suave feminino
  if (isFemale) {
    p.ellipse(cx - 14, cy + 9, 3.8, 2.0, '#f472b6');
    p.ellipse(cx + 14, cy + 9, 3.8, 2.0, '#f472b6');
    p.hline(cx - 15, cx - 13, cy + 9, '#fbcfe8');
    p.hline(cx + 13, cx + 15, cy + 9, '#fbcfe8');
  }

  // 6 Bocas caricatas e agressivas estilo Hero Zero!
  const mouthCol = isFemale ? '#be123c' : PIXEL_INK;
  if (drawNewMouth192(p, mouthStyle, cx, cy, mouthCol, skinRamp)) {
    // desenhada em faceSprites
  } else if (mouthStyle === 'serio') {
    // Carranca firme com cantos para baixo
    p.line(cx - 8, cy + 19, cx - 2, cy + 16, mouthCol, 1);
    p.hline(cx - 2, cx + 2, cy + 16, mouthCol);
    p.line(cx + 2, cy + 16, cx + 8, cy + 19, mouthCol, 1);
    p.hline(cx - 4, cx + 4, cy + 21, skinRamp.sh);
  } else if (mouthStyle === 'sorrisao') {
    // Gargalhada heroica escancarada com dentes e canino!
    p.poly(
      [
        { x: cx - 12, y: cy + 14 },
        { x: cx + 12, y: cy + 14 },
        { x: cx + 9, y: cy + 23 },
        { x: cx - 9, y: cy + 23 },
      ],
      mouthCol,
    );
    p.rect(cx - 10, cy + 15, 21, 3, '#ffffff');
    p.px(cx - 8, cy + 18, '#ffffff'); // canino esquerdo
    p.px(cx + 8, cy + 18, '#ffffff'); // canino direito
    p.ellipse(cx, cy + 20.5, 6.2, 2.2, '#fb7185');
    p.vline(cx - 13, cy + 13, cy + 16, skinRamp.sh);
    p.vline(cx + 13, cy + 13, cy + 16, skinRamp.sh);
  } else if (mouthStyle === 'malandro') {
    // Sorriso torto de deboche com canino branco no canto erguido!
    p.line(cx - 7, cy + 18, cx + 5, cy + 16, mouthCol, 1);
    p.line(cx + 5, cy + 16, cx + 11, cy + 12, mouthCol, 1);
    p.rect(cx + 6, cy + 14, 3, 2, '#ffffff');
    p.vline(cx + 12, cy + 11, cy + 14, skinRamp.sh);
    p.hline(cx - 3, cx + 3, cy + 21, skinRamp.sh);
  } else if (mouthStyle === 'surpreso') {
    // Grito de batalha aberto em "D" largo!
    p.rect(cx - 10, cy + 13, 21, 10, mouthCol);
    p.rect(cx - 9, cy + 14, 19, 2, '#ffffff');
    p.rect(cx - 8, cy + 21, 17, 2, '#ffffff');
    p.ellipse(cx, cy + 18.5, 6.0, 2.2, '#fb7185');
    p.vline(cx - 12, cy + 14, cy + 22, skinRamp.sh);
    p.vline(cx + 12, cy + 14, cy + 22, skinRamp.sh);
  } else if (mouthStyle === 'determinado') {
    // Dentes cerrados furiosos com cantos puxados p/ trás!
    p.poly(
      [
        { x: cx - 11, y: cy + 14 },
        { x: cx + 11, y: cy + 14 },
        { x: cx + 9, y: cy + 21 },
        { x: cx - 9, y: cy + 21 },
      ],
      '#ffffff',
    );
    p.line(cx - 11, cy + 14, cx + 11, cy + 14, mouthCol, 1);
    p.line(cx - 9, cy + 21, cx + 9, cy + 21, mouthCol, 1);
    p.line(cx - 11, cy + 14, cx - 9, cy + 21, mouthCol, 1);
    p.line(cx + 11, cy + 14, cx + 9, cy + 21, mouthCol, 1);
    p.hline(cx - 9, cx + 9, cy + 17, mouthCol);
    p.vline(cx - 5, cy + 15, cy + 20, '#94a3b8');
    p.vline(cx, cy + 15, cy + 20, '#94a3b8');
    p.vline(cx + 5, cy + 15, cy + 20, '#94a3b8');
  } else {
    // sorriso confiante caricato (levemente assimétrico!)
    p.line(cx - 8, cy + 17, cx, cy + 18, mouthCol, 1);
    p.line(cx, cy + 18, cx + 9, cy + 15, mouthCol, 1);
    p.px(cx + 10, cy + 14, mouthCol);
    if (isFemale) {
      p.hline(cx - 4, cx + 5, cy + 19, '#fb7185');
      p.hline(cx - 2, cx + 3, cy + 20, '#f43f5e');
    } else {
      p.hline(cx - 3, cx + 4, cy + 21, skinRamp.sh);
    }
  }
}

export function drawPajamaTank192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  gender: HeroGender,
  topRamp: ColorRamp5,
  shortRamp: ColorRamp5,
  _skinRamp: ColorRamp5,
): void {
  const tb = getTorsoBounds(sk, gender);
  const isFemale = gender === 'feminino';
  const buf = new PixelPainter(p.width, p.height);
  const neckHalfW = isFemale ? 8.4 : 9.2;
  const strapTopY = tb.topY - 2;
  const armholeBotY = tb.topY + 8;
  const neckBotY = tb.topY + 10;

  for (let y = armholeBotY; y <= tb.botY; y += 1) {
    const sl = getTorsoSlice(tb, y);
    const isHem = y >= tb.botY - 3;
    for (let x = sl.left; x <= sl.right; x += 1) {
      if (isHem) {
        buf.px(x, y, x <= sl.left + 4 ? shortRamp.hi : x >= sl.right - 4 ? shortRamp.sh : shortRamp.base);
        continue;
      }
      let col = topRamp.base;
      if (x <= sl.left + 4) col = topRamp.hi;
      else if (x >= sl.right - 4) col = topRamp.sh;
      else if (y >= armholeBotY + 4 && (x - Math.round(sl.cx)) % 7 === 0) col = topRamp.sh;
      buf.px(x, y, col);
    }
  }

  for (let y = strapTopY; y <= neckBotY; y += 1) {
    const sl = getTorsoSlice(tb, y);
    const cx = Math.round(sl.cx);
    const tNeck = (y - strapTopY) / Math.max(1, neckBotY - strapTopY);
    const neckR = y < neckBotY ? Math.round(neckHalfW * Math.sqrt(Math.max(0, 1 - tNeck * tNeck))) : -1;
    const armProgress = Math.max(0, Math.min(1, (y - strapTopY) / Math.max(1, armholeBotY - strapTopY)));
    const armInset = y < armholeBotY ? Math.round((1 - armProgress) * 4.4) : 0;
    const lOuter = sl.left + armInset;
    const rOuter = sl.right - armInset;

    if (y < armholeBotY) {
      const lInner = cx - neckR - 2;
      for (let x = lOuter; x <= lInner; x += 1) {
        const isTrim = x <= lOuter + 1 || x >= lInner - 1;
        buf.px(x, y, isTrim ? shortRamp.base : x <= lOuter + 3 ? topRamp.hi : topRamp.base);
      }
      const rInner = cx + neckR + 2;
      for (let x = rInner; x <= rOuter; x += 1) {
        const isTrim = x >= rOuter - 1 || x <= rInner + 1;
        buf.px(x, y, isTrim ? shortRamp.base : x >= rOuter - 3 ? topRamp.sh : topRamp.base);
      }
    } else if (neckR >= 0) {
      for (let x = cx - neckR - 2; x <= cx + neckR + 2; x += 1) buf.px(x, y, null);
      buf.rect(cx - neckR - 2, y, 2, 1, shortRamp.base);
      buf.rect(cx + neckR + 1, y, 2, 1, shortRamp.base);
    } else {
      buf.hline(cx - 4, cx + 4, y, shortRamp.base);
    }
  }

  buf.outline(PIXEL_INK, 2);
  buf.compositeOnto(p);
}

export function drawPajamaShort192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  gender: HeroGender,
  topRamp: ColorRamp5,
  shortRamp: ColorRamp5,
): void {
  const isFemale = gender === 'feminino';
  const y0 = sk.torsoBottom.y + 2;
  const cx = sk.torsoBottom.x;
  const hipW = isFemale ? 23 : 24;

  p.shadedCapsule(sk.lHip.x, y0 + 4, (sk.lHip.x + sk.lKnee.x) / 2, (sk.lHip.y + sk.lKnee.y) / 2, 12.4, 11.8, shortRamp);
  p.shadedCapsule(sk.rHip.x, y0 + 4, (sk.rHip.x + sk.rKnee.x) / 2, (sk.rHip.y + sk.rKnee.y) / 2, 12.4, 11.8, shortRamp);
  p.rect(cx - hipW, y0, hipW * 2, 18, shortRamp.base);
  p.rect(cx - hipW, y0, 8, 18, shortRamp.hi);
  p.rect(cx + hipW - 8, y0, 8, 18, shortRamp.sh);
  p.rect(cx - hipW, y0, hipW * 2, 6, topRamp.base);
  p.hline(cx - hipW, cx + hipW, y0, PIXEL_INK);
  p.hline(cx - hipW, cx + hipW, y0 + 6, shortRamp.dk);
  // Laço / cordão detalhado
  p.rect(cx - 2, y0 + 3, 4, 3, '#fffdf5');
  p.vline(cx - 2, y0 + 6, y0 + 13, '#fffdf5');
  p.vline(cx + 2, y0 + 6, y0 + 11, '#fffdf5');
}

/** Raios do braço por gênero, compartilhados entre o corpo e as camadas da frente. */
export function getArmRadii(gender: HeroGender) {
  return gender === 'feminino'
    ? { shoulder: 7.8, elbow: 6.8, wrist: 5.6, hand: 0.88 }
    : { shoulder: 9.4, elbow: 8.2, wrist: 6.6, hand: 1 };
}

/** Um dos antebraços some atrás do bíceps oposto; o outro passa na frente e pousa a mão nele. */
export function drawCrossedArmsFront192(
  p: PixelPainter,
  sk: HeroSkeleton192,
  gender: HeroGender,
  skinRamp: ColorRamp5,
  handRamp: ColorRamp5,
  /** Veste os braços, que são redesenhados por cima do traje. */
  dressArm: (arm: PixelPainter, which: 'under' | 'over') => void,
): void {
  const arm = getArmRadii(gender);
  const under = new PixelPainter(p.width, p.height);
  under.shadedCapsule(sk.rElbow.x, sk.rElbow.y, sk.rHand.x, sk.rHand.y, arm.elbow, arm.wrist, skinRamp);
  dressArm(under, 'under');
  under.outline(PIXEL_INK, 2);
  under.compositeOnto(p);

  const over = new PixelPainter(p.width, p.height);
  over.shadedCapsule(sk.lShoulder.x, sk.lShoulder.y, sk.lElbow.x, sk.lElbow.y, arm.shoulder, arm.elbow, skinRamp);
  over.shadedCapsule(sk.lElbow.x, sk.lElbow.y, sk.lHand.x, sk.lHand.y, arm.elbow, arm.wrist, skinRamp);
  drawHand192(over, sk.lElbow, sk.lHand, 'hip', -1, handRamp, arm.hand);
  dressArm(over, 'over');
  over.outline(PIXEL_INK, 2);
  // Ombro continua emendado no corpo: sem traço preto acima da linha da axila
  for (let y = sk.lShoulder.y - 14; y < sk.lShoulder.y + 6; y += 1) {
    for (let x = sk.lShoulder.x - 14; x <= sk.lShoulder.x + 14; x += 1) over.px(x, y, null);
  }
  over.compositeOnto(p);
}

export function buildAvatarRamps(avatar: AvatarConfig) {
  return {
    skin: buildColorRamp5(avatar.skinTone || '#f1c27d'),
    hair: buildHairRamp(avatar.hairColor || '#1f2937'),
    top: buildColorRamp5(avatar.suitPrimaryColor || '#f8fafc'),
    short: buildColorRamp5(avatar.suitSecondaryColor || '#38bdf8'),
  };
}
