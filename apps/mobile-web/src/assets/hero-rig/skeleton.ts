export interface JointTransform {
  x: number;
  y: number;
  rotation: number;
  scaleX?: number;
  scaleY?: number;
}

export type HeroPoseId =
  | 'maos_na_cintura'
  | 'bracos_cruzados'
  | 'pouso_heroi'
  | 'samba_heroico'
  | 'pose_anime';

/**
 * Hierarquia explícita de articulações do esqueleto 2D contínuo do herói.
 * Estrutura pronta para migração futura transparente para Rive (Fase 4).
 */
export interface HeroPoseRig {
  id: HeroPoseId;
  label: string;
  pelvis: JointTransform;
  torso: JointTransform;
  neck: JointTransform;
  head: JointTransform;
  capeAnchor: JointTransform;
  leftShoulder: JointTransform;
  leftElbow: JointTransform;
  leftHand: JointTransform;
  rightShoulder: JointTransform;
  rightElbow: JointTransform;
  rightHand: JointTransform;
  leftHip: JointTransform;
  leftKnee: JointTransform;
  leftFoot: JointTransform;
  rightHip: JointTransform;
  rightKnee: JointTransform;
  rightFoot: JointTransform;
  weaponAnchor: JointTransform;
  /** Quando verdadeiro, antebraço/mão ficam à frente do tronco (ex.: mão na cintura / arma). */
  frontLeftArmOverlay?: boolean;
  frontRightArmOverlay?: boolean;
  /** Oculta braços normais da camada de baixo para desenhar braços cruzados à frente do tronco. */
  isCrossedArms?: boolean;
}

export function jointToSvgTransform(j: JointTransform): string {
  const sx = j.scaleX ?? 1;
  const sy = j.scaleY ?? 1;
  const scalePart = sx !== 1 || sy !== 1 ? ` scale(${sx} ${sy})` : '';
  return `translate(${j.x} ${j.y}) rotate(${j.rotation})${scalePart}`;
}
