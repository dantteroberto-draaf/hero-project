import { HatchLines } from './bodyParts';

const INK = '#0b0f19';

/**
 * Camadas de equipamentos cartoonescas detalhadas adaptadas ao corpo contínuo (sem divisões de membros).
 */
export function CapeLayer({ assetKey }: { assetKey: string }) {
  if (assetKey.includes('lona')) {
    return (
      <g className="hero-cape-sway">
        <path
          d="M-34 0 L-78 162 Q-38 146 0 156 Q38 146 78 162 L34 0 Z"
          fill="#1d4ed8"
          stroke={INK}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <path d="M-34 0 L-78 162 L-44 150 L-16 0 Z" fill={INK} opacity="0.42" />
        <path d="M-20 12 L-46 148 M0 16 L0 153 M20 12 L46 148" stroke={INK} strokeWidth="2.1" opacity="0.45" />
        <path d="M28 24 L52 144" stroke="#60a5fa" strokeWidth="2.4" opacity="0.45" strokeLinecap="round" />
        <path
          d="M-76 153 Q-38 138 0 148 Q38 138 76 153 L78 162 Q38 146 0 156 Q-38 146 -78 162 Z"
          fill="#facc15"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="-62" cy="151" r="2.2" fill="#334155" stroke="#fff" strokeWidth="0.9" />
        <circle cx="62" cy="151" r="2.2" fill="#334155" stroke="#fff" strokeWidth="0.9" />
        <HatchLines x={20} y={84} count={5} len={17} color={INK} opacity={0.38} angle={15} />
      </g>
    );
  }

  // cape_toalha_mesa_xadrez
  return (
    <g className="hero-cape-sway">
      <path
        d="M-33 0 L-74 152 Q-55 160 -36 150 Q-18 158 0 150 Q18 158 36 150 Q55 160 74 152 L33 0 Z"
        fill="#dc2626"
        stroke={INK}
        strokeWidth="3.3"
        strokeLinejoin="round"
      />
      <g opacity="0.46">
        <line x1="-22" y1="6" x2="-52" y2="146" stroke="#fffdf5" strokeWidth="8.5" />
        <line x1="0" y1="4" x2="0" y2="148" stroke="#fffdf5" strokeWidth="8.5" />
        <line x1="22" y1="6" x2="52" y2="146" stroke="#fffdf5" strokeWidth="8.5" />
        <line x1="-44" y1="36" x2="44" y2="36" stroke="#fffdf5" strokeWidth="7" />
        <line x1="-54" y1="74" x2="54" y2="74" stroke="#fffdf5" strokeWidth="7" />
        <line x1="-64" y1="112" x2="64" y2="112" stroke="#fffdf5" strokeWidth="7" />
      </g>
      <path d="M-33 0 L-74 152 L-40 142 L-14 0 Z" fill={INK} opacity="0.28" />
      <circle cx="34" cy="120" r="8.2" fill="#991b1b" />
      <circle cx="43" cy="128" r="3.6" fill="#991b1b" />
      <circle cx="25" cy="129" r="2.1" fill="#991b1b" />
      <circle cx="0" cy="4" r="5" fill="#ef4444" stroke={INK} strokeWidth="2.3" />
    </g>
  );
}

export function HeadOverlayLayer({ assetKey }: { assetKey: string }) {
  if (assetKey.includes('capacete')) {
    return (
      <g transform="scale(0.88)">
        <path
          d="M-18 -6 Q0 15 18 -6"
          fill="none"
          stroke="#1e293b"
          strokeWidth="3.3"
          strokeLinecap="round"
        />
        <rect x="-3.5" y="4" width="7" height="5" rx="1.2" fill="#ef4444" stroke={INK} strokeWidth="1.7" />
        <path
          d="M-26 -24 Q-28 -58 0 -60 Q28 -58 26 -24 L24 -10 L19 -12 L19 -28 Q10 -34 0 -34 Q-10 -34 -19 -28 L-19 -12 L-24 -10 Z"
          fill="#ef4444"
          stroke={INK}
          strokeWidth="3.1"
          strokeLinejoin="round"
        />
        <path
          d="M-24 -28 L-16 -46 L-17 -35 L-8 -48 L-10 -34 Z"
          fill="#f97316"
          stroke={INK}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M-22 -30 L-16.5 -42 L-16.5 -34 L-11 -42 L-12 -33 Z" fill="#fde047" />
        <path
          d="M24 -28 L16 -46 L17 -35 L8 -48 L10 -34 Z"
          fill="#f97316"
          stroke={INK}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M22 -30 L16.5 -42 L16.5 -34 L11 -42 L12 -33 Z" fill="#fde047" />
        <ellipse cx="-8" cy="-50" rx="7" ry="2.8" transform="rotate(-14 -8 -50)" fill="#fecaca" opacity="0.85" />
        <path
          d="M-22 -30 Q0 -39 22 -30 L19 -25 Q0 -33 -19 -25 Z"
          fill="#1e293b"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="-13" cy="-31" r="1.4" fill="#cbd5e1" />
        <circle cx="0" cy="-34" r="1.4" fill="#cbd5e1" />
        <circle cx="13" cy="-31" r="1.4" fill="#cbd5e1" />
      </g>
    );
  }

  if (assetKey.includes('juliet')) {
    return (
      <g transform="scale(0.88)">
        <path
          d="M-24 -23 L-16 -26 L-3 -23 L3 -23 L16 -26 L24 -23 L22 -14 L5 -11 L-5 -11 L-22 -14 Z"
          fill="#b45309"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <polygon points="-21,-23 -3,-21 -5,-12 -19,-14" fill="#06b6d4" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="21,-23 3,-21 5,-12 19,-14" fill="#06b6d4" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <line x1="-16" y1="-22" x2="-9" y2="-13" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" opacity="0.9" />
        <line x1="9" y1="-22" x2="16" y2="-13" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" opacity="0.9" />
        <rect x="-3" y="-25" width="6" height="8" rx="0.8" transform="rotate(-10 0 -21)" fill="#fef3c7" stroke={INK} strokeWidth="1.5" />
      </g>
    );
  }

  // head_mascara_panela
  return (
    <g transform="scale(0.88)">
      <path d="M5 -58 Q8 -63 6 -67" fill="none" stroke="#e2e8f0" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
      <rect x="24" y="-44" width="11" height="5.5" rx="2" fill="#1e293b" stroke={INK} strokeWidth="2.1" />
      <path
        d="M-28 -33 L28 -33 L24 -51 Q0 -55 -24 -51 Z"
        fill="#cbd5e1"
        stroke={INK}
        strokeWidth="2.9"
        strokeLinejoin="round"
      />
      <path d="M-22 -50 L-13 -51 L-16 -34 L-25 -34 Z" fill="#f8fafc" opacity="0.85" />
      <path d="M10 -52 L24 -51 L28 -33 L12 -33 Z" fill="#475569" opacity="0.4" />
      <rect x="-29" y="-35" width="58" height="4.5" rx="2" fill="#334155" stroke={INK} strokeWidth="2.1" />
      <rect x="-5" y="-56" width="10" height="4.5" rx="1.2" fill="#64748b" stroke={INK} strokeWidth="2" />
      <path d="M-6 -62 L6 -62 L4.5 -55 L-4.5 -55 Z" fill="#ef4444" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
    </g>
  );
}

export function BootOverlayLayer({ assetKey }: { assetKey: string }) {
  if (assetKey.includes('luzinha')) {
    return (
      <g>
        <ellipse cx="3" cy="17" rx="16" ry="2.8" fill="#facc15" opacity="0.38" />
        <path
          d="M-11 -9 L10 -9 L12 4 L19 10 L19 16 L-12 16 L-12 4 Z"
          fill="#0284c7"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M-3 5 L3 3 L1 7 L8 6 L-1 11 L1 8 Z" fill="#facc15" stroke={INK} strokeWidth="1.2" />
        <path d="M6 -4 L12 -2 M7 0 L13 2" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <rect x="-12" y="10" width="31" height="6.5" rx="2.6" fill="#f8fafc" stroke={INK} strokeWidth="2.2" />
        <circle cx="-5" cy="13.2" r="2.6" fill="#fde047" stroke={INK} strokeWidth="1.2" />
        <circle cx="3.5" cy="13.2" r="2.6" fill="#fb7185" stroke={INK} strokeWidth="1.2" />
        <circle cx="12" cy="13.2" r="2.6" fill="#4ade80" stroke={INK} strokeWidth="1.2" />
      </g>
    );
  }

  // boots_sandalia_meia_tatica
  return (
    <g>
      <path
        d="M-8 -12 L8 -12 L8 8 L17 11 L17 15 L-11 15 L-11 8 Z"
        fill="#f8fafc"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <line x1="-8" y1="-7" x2="8" y2="-7" stroke="#dc2626" strokeWidth="2.3" />
      <line x1="-8" y1="-3" x2="8" y2="-3" stroke="#2563eb" strokeWidth="2.3" />
      <rect x="-12" y="10" width="30" height="3.8" rx="1.4" fill="#d97706" stroke={INK} strokeWidth="1.9" />
      <rect x="-12" y="13.2" width="30" height="3.8" rx="1.5" fill="#451a03" stroke={INK} strokeWidth="1.9" />
      <path d="M-7 10 L-2 0 L4 2 L0 10 Z" fill="#92400e" stroke={INK} strokeWidth="1.8" />
      <path d="M3 10 L7 2 L13 4 L9 10 Z" fill="#92400e" stroke={INK} strokeWidth="1.8" />
      <rect x="-4" y="3" width="4" height="3.5" rx="0.8" fill="#cbd5e1" stroke={INK} strokeWidth="1.1" />
      <rect x="6" y="4.5" width="4" height="3.5" rx="0.8" fill="#cbd5e1" stroke={INK} strokeWidth="1.1" />
    </g>
  );
}

export function WeaponLayer({ assetKey }: { assetKey: string }) {
  if (assetKey.includes('rodo')) {
    return (
      <g transform="translate(8, -12) rotate(24)">
        <circle cx="-11" cy="-54" r="2" fill="#22d3ee" />
        <circle cx="10" cy="-42" r="1.6" fill="#facc15" />
        <rect x="-3.4" y="-58" width="6.8" height="86" rx="3" fill="#cbd5e1" stroke={INK} strokeWidth="2.4" />
        <line x1="-1.1" y1="-55" x2="-1.1" y2="25" stroke="#fff" strokeWidth="1.5" opacity="0.85" />
        <rect x="-5" y="-32" width="10" height="4.5" rx="2" fill="#38bdf8" stroke={INK} strokeWidth="1.6" />
        <circle cx="0" cy="-60" r="5.4" fill="#facc15" stroke={INK} strokeWidth="2.2" />
        <circle cx="-1.6" cy="-61.6" r="1.6" fill="#fffdf5" />
        <rect x="-24" y="24" width="48" height="12" rx="4" fill="#7e22ce" stroke={INK} strokeWidth="2.7" />
        <circle cx="-12" cy="29.5" r="1.4" fill="#fde047" />
        <circle cx="3" cy="28" r="1.2" fill="#67e8f9" />
        <circle cx="14" cy="30" r="1.5" fill="#f472b6" />
        <rect x="-24" y="34" width="48" height="5.5" rx="2" fill="#22d3ee" stroke={INK} strokeWidth="2.1" />
      </g>
    );
  }

  if (assetKey.includes('vassoura')) {
    return (
      <g transform="translate(8, -12) rotate(24)">
        <rect x="-3.5" y="-58" width="7" height="80" rx="3" fill="#b45309" stroke={INK} strokeWidth="2.4" />
        <rect x="-4.4" y="-44" width="8.8" height="14" rx="1.5" fill="#1e293b" stroke={INK} strokeWidth="1.7" />
        <line x1="-4" y1="-39" x2="4" y2="-41" stroke="#ef4444" strokeWidth="1.6" />
        <line x1="-4" y1="-34" x2="4" y2="-36" stroke="#ef4444" strokeWidth="1.6" />
        <polygon points="-14,20 14,20 20,46 -20,46" fill="#facc15" stroke={INK} strokeWidth="2.7" strokeLinejoin="round" />
        <path d="M-11 22 L-15 44 M-5 22 L-7 44 M0 22 L0 44 M5 22 L7 44 M11 22 L15 44" stroke="#b45309" strokeWidth="1.8" />
        <path d="M-11 11 Q0 7 11 11 L14 21 L-14 21 Z" fill="#1e293b" stroke={INK} strokeWidth="2.3" />
        <path d="M-9 20 L-6 13 L-3 17 L0 11 L3 17 L6 13 L9 20 Z" fill="#f97316" />
        <path d="M-6 20 L-4 15 L0 18 L4 15 L6 20 Z" fill="#fde047" />
      </g>
    );
  }

  // weapon_chinelo_arremesso
  return (
    <g transform="translate(10, -2) rotate(30)">
      <path d="M-11 -24 Q0 -31 11 -24 L12 18 Q0 25 -12 18 Z" fill="#f8fafc" stroke={INK} strokeWidth="2.9" strokeLinejoin="round" />
      <path d="M-9.5 -22 Q0 -28 9.5 -22 L10.5 15 Q0 21 -10.5 15 Z" fill="#38bdf8" stroke={INK} strokeWidth="1.7" />
      {[-4, 0, 4].map((x) =>
        [-12, -4, 4].map((y) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill="#0284c7" opacity="0.55" />
        )),
      )}
      <path d="M-8 9 L0 -12 L8 9" fill="none" stroke={INK} strokeWidth="6.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-8 9 L0 -12 L8 9" fill="none" stroke="#facc15" strokeWidth="4.1" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="0" cy="-12" r="2" fill="#f59e0b" stroke={INK} strokeWidth="1.2" />
    </g>
  );
}
