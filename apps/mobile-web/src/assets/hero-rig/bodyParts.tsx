import type { AvatarConfig, HeroGender } from '@hero/shared';

export const INK = '#0b0f19';
export const OUTLINE_WIDTH = 6.2;

export type RenderPass = 'outline' | 'fill' | 'shade';

/**
 * Helper de estilo para renderização Double-Pass sem emendas visíveis nos membros:
 * - 'outline': contorno externo grosso (INK) ao redor da união de formas.
 * - 'fill': preenchimento liso sem stroke interno, eliminando 100% das divisões de articulação.
 */
function passAttrs(pass: RenderPass, fillColor: string, strokeW = OUTLINE_WIDTH) {
  if (pass === 'outline') {
    return {
      fill: INK,
      stroke: INK,
      strokeWidth: strokeW,
      strokeLinejoin: 'round' as const,
      strokeLinecap: 'round' as const,
    };
  }
  return {
    fill: fillColor,
    stroke: 'none',
  };
}

/**
 * Sombra cel sutil com hachura paralela cartoonesca.
 */
export function HatchLines({
  x,
  y,
  count = 4,
  step = 3.5,
  len = 7,
  angle = -35,
  color = INK,
  opacity = 0.55,
}: {
  x: number;
  y: number;
  count?: number;
  step?: number;
  len?: number;
  angle?: number;
  color?: string;
  opacity?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} opacity={opacity}>
      {Array.from({ length: count }).map((_, i) => (
        <line
          key={i}
          x1={i * step}
          y1={0}
          x2={i * step}
          y2={len}
          stroke={color}
          strokeWidth="1"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

/**
 * Geometria orgânica de coxa + joelho contínuo (sem tampa horizontal!).
 */
export function ThighShape({
  pass,
  skin,
  gender = 'masculino',
}: {
  pass: RenderPass;
  skin: string;
  gender?: HeroGender;
}) {
  const w = gender === 'feminino' ? 10.6 : 11.4;
  const kneeW = gender === 'feminino' ? 8.6 : 9.4;
  const a = passAttrs(pass, skin);
  return (
    <g>
      {/* Articulação do quadril */}
      <circle cx={0} cy={-2} r={w - 0.5} {...a} />
      {/* Corpo da coxa */}
      <path
        d={`M-${w} -3 Q0 -11 ${w} -3 L${kneeW} 41 L-${kneeW} 41 Z`}
        {...a}
      />
      {/* Articulação do joelho para dobras suaves */}
      <circle cx={0} cy={41} r={kneeW} {...a} />
    </g>
  );
}

/**
 * Geometria orgânica de canela + tornozelo contínuo.
 */
export function ShinShape({
  pass,
  skin,
  gender = 'masculino',
}: {
  pass: RenderPass;
  skin: string;
  gender?: HeroGender;
}) {
  const topW = gender === 'feminino' ? 8.6 : 9.4;
  const ankleW = gender === 'feminino' ? 6.0 : 6.7;
  const a = passAttrs(pass, skin);
  return (
    <g>
      <circle cx={0} cy={0} r={topW - 0.3} {...a} />
      <path
        d={`M-${topW} 0 Q-${topW + 0.8} 16 -${ankleW} 43 L${ankleW} 43 Q${topW + 0.8} 16 ${topW} 0 Z`}
        {...a}
      />
      <circle cx={0} cy={43} r={ankleW} {...a} />
    </g>
  );
}

/**
 * Pé descalço orgânico que se funde perfeitamente à canela no modo Double-Pass.
 */
export function BareFootShape({ pass, skin }: { pass: RenderPass; skin: string }) {
  const a = passAttrs(pass, skin);
  return (
    <path
      d="M-6.4 -7 L6.4 -7 L8.2 3 Q13 7 15.8 11.4 Q17 15.8 11.2 16.5 L-9.6 16.5 Q-12.2 13.8 -9.8 8 L-6.8 1 Z"
      {...a}
    />
  );
}

/**
 * Dedinhos e leve sombra nos pés descalços (desenhados após o fill contínuo).
 */
export function BareFootDetails() {
  return (
    <g>
      <path
        d="M4.2 11.4 L4.2 16 M8 11.8 L8 16 M11.5 12.5 L11.5 15.8"
        stroke={INK}
        strokeWidth="1.45"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M-8.8 10 Q-5 12 -3 16 L-9.2 16 Q-10.6 13.5 -8.8 10 Z"
        fill={INK}
        opacity="0.14"
      />
    </g>
  );
}

/**
 * Tronco contínuo + ombros arredondados + pescoço orgânico (Double-Pass).
 */
export function TorsoAndNeckShape({
  pass,
  skin,
  gender = 'masculino',
}: {
  pass: RenderPass;
  skin: string;
  gender?: HeroGender;
}) {
  const isFemale = gender === 'feminino';
  const shoulderW = isFemale ? 31 : 35.5;
  const waistW = isFemale ? 20.5 : 24.5;
  const neckW = isFemale ? 6.9 : 8.2;
  const a = passAttrs(pass, skin);

  return (
    <g>
      {/* Pescoço subindo suavemente por trás do queixo */}
      <path
        d={`M-${neckW} -94 L${neckW} -94 L${neckW + 3.2} -71 L-${neckW + 3.2} -71 Z`}
        {...a}
      />
      {/* Trapézio / ombros arredondados e torso */}
      <path
        d={`M-${shoulderW} -68 Q-${shoulderW * 0.52} -82 -${neckW + 2.5} -75 Q0 -73 ${neckW + 2.5} -75 Q${shoulderW * 0.52} -82 ${shoulderW} -68 Q${shoulderW - 2.5} -44 ${waistW + 2.5} -16 Q${waistW} 2 ${waistW - 0.5} 16 L-${waistW - 0.5} 16 Q-${waistW} 2 -${waistW + 2.5} -16 Q-${shoulderW - 2.5} -44 -${shoulderW} -68 Z`}
        {...a}
      />
      {/* Bolinhas dos ombros para garantir continuidade total na rotação dos braços */}
      <circle cx={-32} cy={-67} r={isFemale ? 8.2 : 9.8} {...a} />
      <circle cx={32} cy={-67} r={isFemale ? 8.2 : 9.8} {...a} />
    </g>
  );
}

/**
 * Braço superior orgânico (Double-Pass).
 */
export function UpperArmShape({
  pass,
  skin,
  gender = 'masculino',
}: {
  pass: RenderPass;
  skin: string;
  gender?: HeroGender;
}) {
  const w = gender === 'feminino' ? 7.6 : 9.4;
  const elbowW = gender === 'feminino' ? 6.9 : 8.4;
  const a = passAttrs(pass, skin);
  return (
    <g>
      <circle cx={0} cy={0} r={w} {...a} />
      <path
        d={`M-${w} 0 L${w} 0 L${elbowW} 34 L-${elbowW} 34 Z`}
        {...a}
      />
      <circle cx={0} cy={34} r={elbowW} {...a} />
    </g>
  );
}

/**
 * Antebraço orgânico (Double-Pass).
 */
export function ForearmShape({
  pass,
  skin,
  gender = 'masculino',
}: {
  pass: RenderPass;
  skin: string;
  gender?: HeroGender;
}) {
  const topW = gender === 'feminino' ? 6.9 : 8.4;
  const wristW = gender === 'feminino' ? 5.2 : 6.1;
  const a = passAttrs(pass, skin);
  return (
    <g>
      <circle cx={0} cy={0} r={topW - 0.1} {...a} />
      <path
        d={`M-${topW} 0 L${topW} 0 L${wristW} 29 L-${wristW} 29 Z`}
        {...a}
      />
      <circle cx={0} cy={29} r={wristW} {...a} />
    </g>
  );
}

/**
 * Mão cartoonesca arredondada que se une ao pulso sem costura.
 */
export function HandShape({ pass, skin }: { pass: RenderPass; skin: string }) {
  const a = passAttrs(pass, skin);
  return (
    <path
      d="M-6 -2 Q0 -5 6 -2 L7.2 7.8 Q0 13 -7.2 7.8 Z"
      {...a}
    />
  );
}

export function HandDetails() {
  return (
    <path
      d="M-3 3 L3 3 M-2.2 6.2 L2.2 6.2"
      stroke={INK}
      strokeWidth="1.25"
      strokeLinecap="round"
      opacity="0.7"
    />
  );
}

/**
 * Sombra cel e clavícula sutis no tronco (sem bordas rígidas).
 */
export function TorsoSkinDetails({ gender = 'masculino' }: { gender?: HeroGender }) {
  const isFemale = gender === 'feminino';
  const neckW = isFemale ? 6.9 : 8.2;
  return (
    <g>
      {/* Sombra macia sob o queixo */}
      <path
        d={`M-${neckW + 1} -84 L${neckW + 1} -84 L${neckW + 0.5} -75 Q0 -71 -${neckW + 0.5} -75 Z`}
        fill={INK}
        opacity="0.26"
      />
      {/* Clavícula sutil */}
      <path
        d="M-19 -66 Q-7 -61 0 -63 Q7 -61 19 -66"
        fill="none"
        stroke={INK}
        strokeWidth="1.5"
        opacity="0.34"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Short de pijama — cós/quadril central (parte 1) e perninhas flexíveis (parte 2).
 * Combinados em Double-Pass para nunca cortar a coxa em nenhuma pose!
 */
export function PajamaShortBody({
  pass,
  primary,
  secondary,
  gender = 'masculino',
}: {
  pass: 'outline' | 'fill' | 'details';
  primary: string;
  secondary: string;
  gender?: HeroGender;
}) {
  const isFemale = gender === 'feminino';
  const topW = isFemale ? 22 : 24.5;
  const hipW = isFemale ? 27.5 : 26.5;

  if (pass === 'details') {
    return (
      <g>
        {/* Cós elástico */}
        <path
          d={`M-${topW} -8 L${topW} -8 L${topW + 0.5} -0.5 L-${topW + 0.5} -0.5 Z`}
          fill={primary}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {[-16, -8, 8, 16].map((x) => (
          <line
            key={x}
            x1={x}
            y1={-7}
            x2={x}
            y2={-1.5}
            stroke={INK}
            strokeWidth="1.1"
            opacity="0.35"
          />
        ))}
        {/* Cordão branco com lacinho */}
        <path
          d="M-3 -4 Q0 0 3 -4 M-2 -2 L-4.5 7 M2 -2 L4.5 6.5"
          fill="none"
          stroke="#fffdf5"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M-3 -4 Q0 0 3 -4 M-2 -2 L-4.5 7 M2 -2 L4.5 6.5"
          fill="none"
          stroke={INK}
          strokeWidth="1.05"
          strokeLinecap="round"
        />
        {/* Sombra cel e dobras */}
        <path
          d={`M-${topW} -0.5 L-10 -0.5 L-11 19 L-${hipW} 19 Q-${hipW + 1} 6 -${topW} -0.5 Z`}
          fill={INK}
          opacity="0.2"
        />
        <path
          d="M0 1 L0 11 M-14 5 Q-10 11 -12 18 M14 5 Q10 11 12 18"
          fill="none"
          stroke={INK}
          strokeWidth="1.35"
          opacity="0.36"
          strokeLinecap="round"
        />
        <HatchLines x={-19} y={6} count={3} len={6.5} opacity={0.32} />
      </g>
    );
  }

  const a = passAttrs(pass, secondary, 5.8);
  return (
    <path
      d={`M-${topW} -8 L${topW} -8 Q${hipW + 1.5} 4 ${hipW} 19 L6 19 L0 10 L-6 19 L-${hipW} 19 Q-${hipW + 1.5} 4 -${topW} -8 Z`}
      {...a}
    />
  );
}

export function PajamaShortLegCuff({
  pass,
  secondary,
  gender = 'masculino',
}: {
  pass: 'outline' | 'fill';
  secondary: string;
  gender?: HeroGender;
}) {
  const w = gender === 'feminino' ? 11.4 : 12.2;
  const a = passAttrs(pass, secondary, 5.6);
  return (
    <path
      d={`M-${w} -5 Q0 -11 ${w} -5 L${w + 1} 14 Q0 18 -${w + 1} 14 Z`}
      {...a}
    />
  );
}

/**
 * Regata de pijama detalhada, deixando ombros e braços 100% contínuos!
 */
export function PajamaTankTop({
  primary,
  secondary,
  gender = 'masculino',
}: {
  primary: string;
  secondary: string;
  gender?: HeroGender;
}) {
  const isFemale = gender === 'feminino';
  const waistW = isFemale ? 20.5 : 24.5;
  const strapOuter = isFemale ? 18 : 23.5;
  const strapInner = isFemale ? 11 : 12;
  const neckDip = isFemale ? -50 : -53;
  const armPitW = isFemale ? 25.5 : 30;

  return (
    <g>
      <path
        d={`M-${strapOuter} -75 L-${strapInner} -75 Q0 ${neckDip} ${strapInner} -75 L${strapOuter} -75 Q${strapOuter + 2} -56 ${armPitW} -45 Q${waistW + 2.5} -16 ${waistW + 1.2} 12 L-${waistW + 1.2} 12 Q-${waistW + 2.5} -16 -${armPitW} -45 Q-${strapOuter - 2} -56 -${strapOuter} -75 Z`}
        fill={primary}
        stroke={INK}
        strokeWidth="2.9"
        strokeLinejoin="round"
      />
      {/* Debrum / gola */}
      <path
        d={`M-${strapInner} -75 Q0 ${neckDip} ${strapInner} -75`}
        fill="none"
        stroke={secondary}
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <path
        d={`M-${strapInner} -75 Q0 ${neckDip} ${strapInner} -75`}
        fill="none"
        stroke={INK}
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      {/* Barra inferior */}
      <rect
        x={-(waistW + 0.8)}
        y="7.5"
        width={(waistW + 0.8) * 2}
        height="4.4"
        rx="1.5"
        fill={secondary}
        opacity="0.9"
        stroke={INK}
        strokeWidth="1.3"
      />
      {/* Sombra cel lateral esquerda */}
      <path
        d={`M-${strapOuter} -75 L-${strapInner + 1} -75 L-11 11 L-${waistW + 1} 11 Q-${waistW + 2.5} -16 -${armPitW} -45 Q-${strapOuter - 2} -56 -${strapOuter} -75 Z`}
        fill={INK}
        opacity="0.14"
      />
      {/* Textura canelada e dobras */}
      {isFemale ? (
        <path
          d="M-15 -38 Q0 -30 15 -38"
          fill="none"
          stroke={INK}
          strokeWidth="1.6"
          opacity="0.34"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M-16 -38 Q-7 -33 0 -36 Q7 -33 16 -38"
          fill="none"
          stroke={INK}
          strokeWidth="1.5"
          opacity="0.28"
          strokeLinecap="round"
        />
      )}
      {[-12, -4, 4, 12].map((rx) => (
        <line
          key={rx}
          x1={rx}
          y1={-46}
          x2={rx * 0.92}
          y2={6.5}
          stroke={INK}
          strokeWidth="0.95"
          opacity="0.12"
        />
      ))}
      <path
        d="M-15 -16 Q-5 -12 4 -15 M5 -4 Q13 -2 18 -5"
        fill="none"
        stroke={INK}
        strokeWidth="1.35"
        opacity="0.32"
        strokeLinecap="round"
      />
      <HatchLines x={-20} y={-26} count={3} len={7.5} opacity={0.3} />
    </g>
  );
}

/**
 * Antebraços cruzados frontais em Double-Pass contínuo (sem corte entre pulso e mão!).
 */
export function CrossedArmsOverlay({
  skin,
  gender = 'masculino',
}: {
  skin: string;
  gender?: HeroGender;
}) {
  const w = gender === 'feminino' ? 12.2 : 14.8;
  return (
    <g>
      {/* Passo 1: Contorno externo único */}
      <g stroke={INK} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M-31 -46 Q-33 -30 -16 -28 L24 -25" strokeWidth={w + 5.8} />
        <path d="M31 -46 Q33 -30 16 -28 L-24 -25" strokeWidth={w + 5.8} />
        <circle cx={24} cy={-25} r={w * 0.44 + 2.8} fill={INK} stroke="none" />
        <circle cx={-24} cy={-25} r={w * 0.44 + 2.8} fill={INK} stroke="none" />
      </g>
      {/* Passo 2: Preenchimento liso contínuo */}
      <g stroke={skin} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M-31 -46 Q-33 -30 -16 -28 L24 -25" strokeWidth={w} />
        <path d="M31 -46 Q33 -30 16 -28 L-24 -25" strokeWidth={w} />
        <circle cx={24} cy={-25} r={w * 0.44} fill={skin} stroke="none" />
        <circle cx={-24} cy={-25} r={w * 0.44} fill={skin} stroke="none" />
      </g>
      {/* Separação suave entre o antebraço da frente e o de trás + dedos */}
      <path
        d="M-6 -33 Q8 -24 22 -24"
        fill="none"
        stroke={INK}
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M-21 -28 L-25 -22 M21 -28 L25 -22"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.65"
      />
    </g>
  );
}

/**
 * Cabeça base cartoonesca proporcional ao corpo contínuo, adaptando todos os 5 penteados
 * e ocultando o topo do cabelo automaticamente quando usa capacete.
 */
export function HeroHead({
  avatarConfig,
  hideEyes = false,
  hideTopHair = false,
}: {
  avatarConfig: AvatarConfig;
  hideEyes?: boolean;
  hideTopHair?: boolean;
}) {
  const { skinTone, hairStyle, hairColor, faceStyle } = avatarConfig;
  const isFemale = avatarConfig.gender === 'feminino';

  return (
    <g transform="scale(0.88)">
      {/* CAMADA TRASEIRA DE CABELO (atrás da cabeça e do pescoço contínuo) */}
      {!hideTopHair && hairStyle === 'black_power' ? (
        <circle cx="0" cy="-26" r="28" fill={hairColor} stroke={INK} strokeWidth="3.2" />
      ) : hairStyle === 'longo_ondulado' ? (
        <path
          d="M-26 -24 Q-32 -45 -11 -52 Q0 -56 11 -52 Q32 -45 26 -24 Q33 -1 28 19 Q19 13 17 5 L-17 5 Q-19 13 -28 19 Q-33 -1 -26 -24 Z"
          fill={hairColor}
          stroke={INK}
          strokeWidth="3.1"
          strokeLinejoin="round"
        />
      ) : hairStyle === 'rabo_de_cavalo' ? (
        <g>
          <path
            d="M14 -41 Q34 -45 38 -25 Q41 -9 30 3 Q25 -9 20 -21 Q15 -29 10 -33 Z"
            fill={hairColor}
            stroke={INK}
            strokeWidth="2.9"
            strokeLinejoin="round"
          />
          <ellipse
            cx="15"
            cy="-37"
            rx="5"
            ry="3.5"
            transform="rotate(-25 15 -37)"
            fill={avatarConfig.suitSecondaryColor || '#38bdf8'}
            stroke={INK}
            strokeWidth="1.9"
          />
          {!hideTopHair && (
            <path
              d="M-23 -22 Q-27 -43 -4 -50 Q18 -53 23 -31 L21 -12 L-21 -12 Z"
              fill={hairColor}
              stroke={INK}
              strokeWidth="3.0"
              strokeLinejoin="round"
            />
          )}
        </g>
      ) : !hideTopHair && hairStyle === 'curto_classico' ? (
        <path
          d="M-23 -22 Q-30 -34 -23 -43 Q-15 -51 -3 -49 Q16 -53 26 -39 Q31 -27 23 -18 Q27 -13 22 -9 L-21 -10 Q-28 -14 -23 -22 Z"
          fill={hairColor}
          stroke={INK}
          strokeWidth="3.0"
          strokeLinejoin="round"
        />
      ) : null}

      {/* ROSTO */}
      {isFemale ? (
        <path
          d="M-19 -29 Q-20 -46 0 -47 Q20 -46 19 -29 L16 -9 Q9 5 0 8 Q-9 5 -16 -9 Z"
          fill={skinTone}
          stroke={INK}
          strokeWidth="3.0"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M-21 -29 Q-22 -47 0 -48 Q22 -47 21 -29 L18 -8 Q11 6 0 9 Q-11 6 -18 -8 Z"
          fill={skinTone}
          stroke={INK}
          strokeWidth="3.1"
          strokeLinejoin="round"
        />
      )}

      {/* Sombra cel lateral */}
      <path
        d={
          isFemale
            ? 'M-19 -29 L-10 -27 L-9 -5 L0 7 Q-9 5 -16 -9 Z'
            : 'M-21 -29 L-11 -27 L-10 -4 L0 8 Q-11 6 -18 -8 Z'
        }
        fill={INK}
        opacity="0.14"
      />

      {/* Orelhas (encaixadas sem linha interna cortando o rosto) */}
      <path
        d="M-20 -23 Q-26 -24 -25 -15 Q-24 -9 -18 -10"
        fill={skinTone}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M20 -23 Q26 -24 25 -15 Q24 -9 18 -10"
        fill={skinTone}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Olhos expressivos sem máscara */}
      {!hideEyes && (
        <g>
          <ellipse cx="-9.5" cy="-19.5" rx="5" ry={isFemale ? '4.4' : '3.8'} fill="#ffffff" stroke={INK} strokeWidth="1.9" />
          <circle cx="-9" cy="-19.3" r="2.2" fill="#1e293b" />
          <circle cx="-8.2" cy="-20.2" r="0.85" fill="#ffffff" />

          <ellipse cx="9.5" cy="-19.5" rx="5" ry={isFemale ? '4.4' : '3.8'} fill="#ffffff" stroke={INK} strokeWidth="1.9" />
          <circle cx="9" cy="-19.3" r="2.2" fill="#1e293b" />
          <circle cx="9.8" cy="-20.2" r="0.85" fill="#ffffff" />

          {isFemale ? (
            <>
              <path d="M-14 -21.5 L-17.5 -24 M14 -21.5 L17.5 -24" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
              <path d="M-15.5 -26.5 Q-9.5 -29.5 -4.5 -26 M4.5 -26 Q9.5 -29.5 15.5 -26.5" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            </>
          ) : (
            <path d="M-15.5 -25.5 L-4.5 -24 M15.5 -25.5 L4.5 -24" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          )}
        </g>
      )}

      {/* Nariz */}
      <path
        d={isFemale ? 'M0.5 -18 L2.5 -10.5 L-1.5 -9.5' : 'M1 -19 L4 -10 L-2 -9'}
        fill="none"
        stroke={INK}
        strokeWidth={isFemale ? '1.9' : '2.2'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {isFemale && (
        <g opacity="0.28">
          <ellipse cx="-12.5" cy="-11.5" rx="3.8" ry="2" fill="#f43f5e" />
          <ellipse cx="12.5" cy="-11.5" rx="3.8" ry="2" fill="#f43f5e" />
        </g>
      )}

      {/* Sorriso cartoonesco */}
      {faceStyle === 'serio' ? (
        <path d="M-7 -1 L7 -2" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      ) : (
        <path
          d="M-8 -1.5 Q1 4 9 -3"
          fill="none"
          stroke={isFemale ? '#9f1239' : INK}
          strokeWidth={isFemale ? '2.7' : '2.5'}
          strokeLinecap="round"
        />
      )}

      {/* CAMADA FRONTAL DE CABELO */}
      {!hideTopHair &&
        (hairStyle === 'espetado' ? (
          <path
            d="M-23 -27 L-27 -47 L-13 -39 L-5 -56 L4 -41 L17 -53 L17 -37 L27 -41 L23 -25 Q10 -37 0 -34 Q-10 -37 -23 -27 Z"
            fill={hairColor}
            stroke={INK}
            strokeWidth="2.9"
            strokeLinejoin="round"
          />
        ) : hairStyle === 'longo_ondulado' ? (
          <g>
            <path
              d="M-21 -29 Q-13 -50 10 -47 Q21 -42 22 -27 Q11 -39 -2 -35 Q-11 -31 -21 -23 Z"
              fill={hairColor}
              stroke={INK}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <HatchLines x={-8} y={-43} count={4} len={6} color="#94a3b8" opacity={0.38} angle={25} />
          </g>
        ) : hairStyle === 'rabo_de_cavalo' ? (
          <path
            d="M-21 -29 Q-11 -50 10 -48 Q20 -43 21 -29 Q10 -41 -4 -36 Q-12 -31 -21 -25 Z"
            fill={hairColor}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        ) : hairStyle === 'curto_classico' ? (
          <g>
            <path
              d="M-22 -31 Q-11 -51 10 -47 Q21 -43 23 -29 Q13 -41 2 -38 Q-7 -29 -15 -23 Q-14 -33 -22 -31 Z"
              fill={hairColor}
              stroke={INK}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M-4 -39 Q-9 -31 -5 -24"
              fill="none"
              stroke={hairColor}
              strokeWidth="3.3"
              strokeLinecap="round"
            />
            <path
              d="M-4 -39 Q-9 -31 -5 -24"
              fill="none"
              stroke={INK}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <HatchLines x={-9} y={-43} count={4} len={6} color="#94a3b8" opacity={0.42} angle={25} />
          </g>
        ) : null)}
    </g>
  );
}
