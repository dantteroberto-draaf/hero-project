import type { ColorRamp5 } from './pixelPainter';

/** Tecidos e metais dos trajes, cintos e ícones: 5 tons escolhidos à mão. */
export const ramp = (spec: string, hi: string, base: string, sh: string, dk: string): ColorRamp5 => ({
  spec,
  hi,
  base,
  sh,
  dk,
});

export const FABRIC = {
  white: ramp('#ffffff', '#ffffff', '#eef2f7', '#b9c3d6', '#7a86a3'),
  cream: ramp('#fffdf0', '#fff4d6', '#f1ddb0', '#c9a873', '#8a6a42'),
  yellow: ramp('#fff8c4', '#ffe45c', '#fbc11d', '#cf7f12', '#80430d'),
  orange: ramp('#ffdcae', '#ff9d4a', '#f2701a', '#b8450f', '#6d2410'),
  red: ramp('#ffc2a8', '#ff6f58', '#dd2c36', '#981a3b', '#560f31'),
  pink: ramp('#ffd9ec', '#ff86bd', '#ea3f92', '#a3236f', '#5c1650'),
  purple: ramp('#ecc9ff', '#b571f7', '#7d3bd0', '#50248f', '#2d1759'),
  blue: ramp('#c4ecff', '#5aa9ff', '#2a68e0', '#1d419c', '#16215d'),
  denim: ramp('#bcd4f2', '#6f97cc', '#456fa8', '#2d4b7c', '#1b2d52'),
  navy: ramp('#9fb0d6', '#54678f', '#33446b', '#212d4c', '#131a31'),
  teal: ramp('#c5fff0', '#45d6bd', '#149c90', '#0e6771', '#0f3d52'),
  green: ramp('#dcffa4', '#7fdc58', '#2fa84a', '#1a6f43', '#0f4437'),
  leather: ramp('#f3c48b', '#c98548', '#96552a', '#653419', '#3a1b11'),
  steel: ramp('#ffffff', '#e8eff7', '#c4d0e0', '#8595b0', '#4d5a78'),
} as const satisfies Record<string, ColorRamp5>;
