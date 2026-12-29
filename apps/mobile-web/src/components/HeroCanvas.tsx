import type { AvatarConfig, EquipmentSlot, HeroGender, HeroInventoryItem } from '@hero/shared';
import { useMemo, type Ref } from 'react';
import { drawHairBack192, drawHairFront192, drawScalpShine192 } from '../assets/pixel/hairSprites';
import {
  drawFrontForearm192,
  drawGripBehindWeapon192,
  drawGripOverWeapon192,
} from '../assets/pixel/handSprites';
import { drawHangingBeard192 } from '../assets/pixel/faceSprites';
import {
  HERO_PIXEL_HEIGHT,
  HERO_PIXEL_WIDTH,
  buildAvatarRamps,
  drawBaseBody192,
  drawCrossedArmsFront192,
  drawFaceFeatures192,
  drawPajamaShort192,
  drawPajamaTank192,
  getArmRadii,
  getGripStyle,
  isGripping,
  resolveHeroSkeleton192,
} from '../assets/pixel/heroPixelSprites';
import { PIXEL_INK, PixelPainter, PixelSpriteSvg } from '../assets/pixel/pixelEngine';
import { drawSuitSleeve192, drawWornSuit192, getSuitPattern } from '../assets/pixel/suitSprites';
import { drawWornBelt192 } from '../assets/pixel/beltSprites';
import {
  drawWornBoots192,
  drawWornBootsBehind192,
  drawWornCape192,
  drawWornHead192,
  drawWornWeapon192,
} from '../assets/pixel/wornItemPixelSprites';

export interface HeroCanvasProps {
  poseId: string;
  avatarConfig: AvatarConfig;
  visualItems: readonly HeroInventoryItem[];
  className?: string;
  svgRef?: Ref<SVGSVGElement>;
  /** Recorte da grade 192×256 (ex.: só o rosto, para retratos). */
  viewBox?: string;
}

/**
 * Resolve o item visual exibido por slot:
 * se existir item com `isTransmog = true`, ele substitui o visual do item `isEquipped = true`.
 */
export function resolveVisualItems(items: readonly HeroInventoryItem[]): HeroInventoryItem[] {
  const bySlot = new Map<EquipmentSlot, HeroInventoryItem>();

  for (const item of items) {
    const slot = item.template?.slot;
    if (!slot || !item.isEquipped) continue;
    bySlot.set(slot, item);
  }

  for (const item of items) {
    const slot = item.template?.slot;
    if (!slot || !item.isTransmog) continue;
    bySlot.set(slot, item);
  }

  return [...bySlot.values()];
}

function getSlotAssetKey(
  visualItems: readonly HeroInventoryItem[],
  slot: EquipmentSlot,
): string | null {
  const found = visualItems.find((item) => item.template?.slot === slot);
  return found?.template?.assetKey ?? null;
}

function trimHairAbove(hair: PixelPainter, topY: number) {
  for (let y = 0; y < topY; y += 1) {
    for (let x = 0; x < hair.width; x += 1) hair.px(x, y, null);
  }
}

// Presos nas laterais ou atrás, saem inteiros por fora do capacete
const TIED_HAIR = new Set(['rabo_de_cavalo', 'maria_chiquinha']);

/** Só o comprimento aparece sob o capacete, caindo dos ombros do casco em vez de um corte reto. */
function tuckHairUnderHelmet(hair: PixelPainter, head: { x: number; y: number }, style: string) {
  if (TIED_HAIR.has(style)) return;
  for (let x = 0; x < hair.width; x += 1) {
    const slope = Math.max(0, Math.abs(x - head.x) - 26) * 1.3;
    for (let y = 0; y < head.y + 6 + slope; y += 1) hair.px(x, y, null);
  }
}

/**
 * Personagem Ultra-Hi-Bit Pixel Art 2.5D (192×256 — 2× mais resolução!):
 * - 5 formatos de rosto, 11 olhos, 11 bocas, 10 narizes, orelhas, barbas e 17 cabelos montados por mechas
 * - Mãos e pés montados dedo a dedo; com arma, a palma vai atrás do cabo e os dedos por cima
 */
export function HeroCanvas({
  poseId,
  avatarConfig,
  visualItems,
  className = 'h-48 w-40',
  svgRef,
  viewBox,
}: HeroCanvasProps) {
  const capeKey = getSlotAssetKey(visualItems, 'cape');
  const headKey = getSlotAssetKey(visualItems, 'head');
  const suitKey = getSlotAssetKey(visualItems, 'suit');
  const weaponKey = getSlotAssetKey(visualItems, 'weapon');
  const beltKey = getSlotAssetKey(visualItems, 'belt');
  const bootsKey = getSlotAssetKey(visualItems, 'boots');

  const gender: HeroGender = avatarConfig.gender === 'feminino' ? 'feminino' : 'masculino';
  const isHoldingWeapon = Boolean(weaponKey) && avatarConfig.showWeapon !== false;
  const heldWeaponKey = isHoldingWeapon ? weaponKey : null;
  const sk = resolveHeroSkeleton192(poseId, heldWeaponKey);

  const runs = useMemo(() => {
    const canvas = new PixelPainter(HERO_PIXEL_WIDTH, HERO_PIXEL_HEIGHT);
    const ramps = buildAvatarRamps(avatarConfig);
    const hideTopHair = Boolean(headKey && /capacete|capuz/.test(headKey));
    const armRadii = getArmRadii(gender);
    const handRamp = (suitKey && getSuitPattern(suitKey).gloves) || ramps.skin;
    // A tampa de panela assenta no topo da cabeça: nada de cabelo atravessando o metal
    const hairTopY = headKey?.includes('panela') ? sk.head.y - 20 : 0;
    const hideEyes = Boolean(headKey?.includes('juliet'));

    // 1. Sombra 2.5D no chão
    canvas.blendEllipse(sk.shadowCx, sk.shadowCy, sk.shadowRx, sk.shadowRy, 'rgba(20,16,32,0.44)');
    canvas.blendEllipse(
      sk.shadowCx,
      sk.shadowCy,
      sk.shadowRx - 10,
      Math.max(3, sk.shadowRy - 2),
      'rgba(20,16,32,0.34)',
    );

    // 2. Capa (atrás de tudo)
    if (capeKey) {
      drawWornCape192(canvas, sk, capeKey);
    }

    // Fundo do cano das botas: a perna entra nele
    if (bootsKey) {
      drawWornBootsBehind192(canvas, sk, bootsKey);
    }

    // 3. Cabelo traseiro
    const hairBackBuf = new PixelPainter(HERO_PIXEL_WIDTH, HERO_PIXEL_HEIGHT);
    drawHairBack192(hairBackBuf, sk, avatarConfig.hairStyle, ramps.hair, ramps.short);
    if (hideTopHair) tuckHairUnderHelmet(hairBackBuf, sk.head, avatarConfig.hairStyle);
    else trimHairAbove(hairBackBuf, hairTopY);
    hairBackBuf.outline(PIXEL_INK, 2);
    hairBackBuf.compositeOnto(canvas);

    // 4. Corpo contínuo volumétrico + cabeça + formato de rosto + feições 192×256
    const bodyBuf = new PixelPainter(HERO_PIXEL_WIDTH, HERO_PIXEL_HEIGHT);
    drawBaseBody192(bodyBuf, sk, avatarConfig, ramps.skin, Boolean(bootsKey), hideTopHair, handRamp);
    bodyBuf.outline(PIXEL_INK, 2);
    drawFaceFeatures192(bodyBuf, sk, avatarConfig, ramps.skin, hideEyes);
    if (!headKey || hideEyes) drawScalpShine192(bodyBuf, sk, avatarConfig.hairStyle);
    bodyBuf.compositeOnto(canvas);

    // 5. Cabelo frontal (franja + coroa unificada)
    if (!hideTopHair) {
      const hairFrontBuf = new PixelPainter(HERO_PIXEL_WIDTH, HERO_PIXEL_HEIGHT);
      drawHairFront192(hairFrontBuf, sk, avatarConfig.hairStyle, ramps.hair, ramps.short);
      trimHairAbove(hairFrontBuf, hairTopY);
      hairFrontBuf.outline(PIXEL_INK, 2);
      hairFrontBuf.compositeOnto(canvas);
    }

    // 6. Traje (peça única: tronco + pernas) ou o pijama de sempre
    if (suitKey) {
      drawWornSuit192(canvas, sk, gender, suitKey);
    } else {
      const shortBuf = new PixelPainter(HERO_PIXEL_WIDTH, HERO_PIXEL_HEIGHT);
      drawPajamaShort192(shortBuf, sk, gender, ramps.top, ramps.short);
      shortBuf.outline(PIXEL_INK, 2);
      shortBuf.compositeOnto(canvas);
      drawPajamaTank192(canvas, sk, gender, ramps.top, ramps.short, ramps.skin);
    }

    // 7. Cinto: sempre por cima da roupa e por baixo dos braços
    if (beltKey) {
      drawWornBelt192(canvas, sk, gender, beltKey);
    }

    // Barba comprida cai por cima da roupa, mas os braços continuam na frente dela
    drawHangingBeard192(canvas, sk, avatarConfig, ramps.hair);

    // 8. Braços que passam na frente da roupa
    if (sk.crossedArms) {
      drawCrossedArmsFront192(canvas, sk, gender, ramps.skin, handRamp, (arm, which) => {
        if (!suitKey) return;
        const joints =
          which === 'over'
            ? { shoulder: sk.lShoulder, elbow: sk.lElbow, wrist: sk.lHand }
            : { shoulder: sk.rShoulder, elbow: sk.rElbow, wrist: sk.rHand };
        drawSuitSleeve192(arm, joints, gender, suitKey, which === 'over' ? 'full' : 'forearm');
      });
    } else {
      for (const side of [-1, 1] as const) {
        const isLeft = side === -1;
        const gripping = isGripping(sk, side);
        if (!gripping && !(isLeft ? sk.frontLeftHand : sk.frontRightHand)) continue;
        drawFrontForearm192(
          canvas,
          isLeft ? sk.lElbow : sk.rElbow,
          isLeft ? sk.lHand : sk.rHand,
          gripping ? null : isLeft ? sk.leftHandPose : sk.rightHandPose,
          side,
          ramps.skin,
          armRadii,
          handRamp,
          (buf, wrist) => {
            if (!suitKey) return;
            const shoulder = isLeft ? sk.lShoulder : sk.rShoulder;
            const elbow = isLeft ? sk.lElbow : sk.rElbow;
            drawSuitSleeve192(buf, { shoulder, elbow, wrist }, gender, suitKey, 'forearm');
          },
        );
      }
    }

    // 9. Frente das botas / sandálias
    if (bootsKey) {
      drawWornBoots192(canvas, sk, bootsKey);
    }

    // 10. Item de cabeça
    if (headKey) {
      drawWornHead192(canvas, sk, headKey);
    }

    // 11. Palma atrás do cabo, arma no meio, dedos e polegar por cima
    if (heldWeaponKey) {
      const style = getGripStyle(heldWeaponKey);
      drawGripBehindWeapon192(canvas, sk, handRamp, armRadii.hand, style);
      drawWornWeapon192(canvas, sk, heldWeaponKey);
      drawGripOverWeapon192(canvas, sk, handRamp, armRadii.hand, style);
    }

    return canvas.compileRuns();
  }, [
    avatarConfig,
    capeKey,
    headKey,
    suitKey,
    heldWeaponKey,
    beltKey,
    bootsKey,
    gender,
    sk,
  ]);

  return (
    <PixelSpriteSvg
      svgRef={svgRef}
      width={HERO_PIXEL_WIDTH}
      height={HERO_PIXEL_HEIGHT}
      runs={runs}
      {...(viewBox ? { viewBox } : {})}
      className={`${viewBox ? '' : 'hero-pixel-idle'} ${className}`}
      ariaLabel={`Herói Ultra-Hi-Bit 2.5D na pose ${sk.label}${isHoldingWeapon ? ' com arma' : ''}`}
    />
  );
}
