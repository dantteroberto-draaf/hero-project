import type { NavTab } from './BottomNavDock';

interface SceneBackdropProps {
  tab: NavTab;
}

export function SceneBackdrop({ tab }: SceneBackdropProps) {
  if (tab === 'shop') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-slate-900">
        {/* Lojinha da Dona Márcia — inspired by Hero Zero thrift shop */}
        <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="shopWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
            <radialGradient id="floorSpotlight" cx="50%" cy="20%" r="70%">
              <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.95" />
              <stop offset="60%" stopColor="#0891b2" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.95" />
            </radialGradient>
            <pattern id="checkFloor" width="80" height="44" patternUnits="userSpaceOnUse">
              <rect width="40" height="22" fill="#22d3ee" fillOpacity="0.4" />
              <rect x="40" y="22" width="40" height="22" fill="#22d3ee" fillOpacity="0.4" />
              <rect x="40" width="40" height="22" fill="#0e7490" fillOpacity="0.55" />
              <rect y="22" width="40" height="22" fill="#0e7490" fillOpacity="0.55" />
            </pattern>
          </defs>

          {/* Back Wall */}
          <rect width="1280" height="470" fill="url(#shopWall)" />
          {/* Doorway light beam in center */}
          <rect x="570" y="90" width="140" height="380" fill="#bae6fd" fillOpacity="0.22" />
          <rect x="595" y="100" width="90" height="370" fill="#e0f2fe" fillOpacity="0.32" />

          {/* Left shelves: helmets & capes */}
          <rect x="40" y="70" width="490" height="220" rx="6" fill="#0f172a" stroke="#020617" strokeWidth="4" />
          <line x1="40" y1="145" x2="530" y2="145" stroke="#475569" strokeWidth="6" />
          <line x1="40" y1="215" x2="530" y2="215" stroke="#475569" strokeWidth="6" />
          {[100, 160, 220, 280, 340, 400, 460].map((x) => (
            <g key={x}>
              <path d={`M${x - 22} 140 Q${x} 98 ${x + 22} 140 Z`} fill="#e2e8f0" stroke="#0f172a" strokeWidth="3" />
              <path d={`M${x - 6} 102 L${x + 6} 102 L${x + 3} 138 L${x - 3} 138 Z`} fill="#dc2626" />
            </g>
          ))}
          {[95, 165, 235, 305, 375, 445].map((x, idx) => (
            <rect
              key={x}
              x={x - 24}
              y="165"
              width="48"
              height="44"
              rx="4"
              fill={idx % 2 === 0 ? '#b45309' : '#7c2d12'}
              stroke="#020617"
              strokeWidth="3"
            />
          ))}

          {/* Right clothing rack */}
          <rect x="810" y="85" width="430" height="310" rx="6" fill="#0f172a" stroke="#020617" strokeWidth="4" />
          <line x1="825" y1="150" x2="1225" y2="150" stroke="#94a3b8" strokeWidth="6" />
          {[860, 910, 960, 1010, 1060, 1110, 1160].map((x, idx) => (
            <path
              key={x}
              d={`M${x} 150 L${x - 18} 320 L${x + 18} 320 Z`}
              fill={['#7f1d1d', '#14532d', '#581c87', '#1e3a8a', '#92400e', '#374151', '#831843'][idx]}
              stroke="#020617"
              strokeWidth="2.5"
            />
          ))}

          {/* Counter & Dona Márcia */}
          <g>
            {/* Dona Márcia silhouette behind counter */}
            <circle cx="430" cy="285" r="34" fill="#94a3b8" stroke="#0f172a" strokeWidth="4" />
            {/* Hair bun */}
            <circle cx="430" cy="248" r="14" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
            {/* Glasses */}
            <circle cx="418" cy="283" r="8" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="442" cy="283" r="8" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2.5" />
            <line x1="426" y1="283" x2="434" y2="283" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M418 300 Q430 308 442 300" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
            {/* Body */}
            <path d="M368 380 Q375 312 430 312 Q485 312 492 380 Z" fill="#15803d" stroke="#0f172a" strokeWidth="4" />
            {/* Counter */}
            <rect x="290" y="370" width="275" height="105" rx="4" fill="#475569" stroke="#020617" strokeWidth="4" />
            <rect x="282" y="362" width="290" height="16" rx="4" fill="#64748b" stroke="#020617" strokeWidth="3" />
            {/* Sign on counter */}
            <rect x="445" y="395" width="98" height="44" rx="4" fill="#fef3c7" stroke="#0f172a" strokeWidth="3" transform="rotate(-4 494 417)" />
            <text x="494" y="415" textAnchor="middle" fill="#b91c1c" fontSize="11" fontWeight="900" transform="rotate(-4 494 417)">FIADO SÓ</text>
            <text x="494" y="430" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="900" transform="rotate(-4 494 417)">AMANHÃ!</text>
            {/* Shop Banner */}
            <rect x="330" y="210" width="205" height="32" rx="6" fill="#f97316" stroke="#020617" strokeWidth="3" />
            <text x="432" y="232" textAnchor="middle" fill="#fef08a" fontSize="15" fontWeight="900">
              LOJINHA DA DONA MÁRCIA
            </text>
          </g>

          {/* Checkered spotlight floor */}
          <rect y="468" width="1280" height="252" fill="url(#floorSpotlight)" />
          <rect y="468" width="1280" height="252" fill="url(#checkFloor)" />
          <ellipse cx="640" cy="590" rx="220" ry="42" fill="#e0f2fe" fillOpacity="0.45" />
          {/* Little price sign bottom right */}
          <g transform="translate(1060, 560) rotate(5)">
            <rect width="78" height="42" rx="4" fill="#1e293b" stroke="#020617" strokeWidth="3" />
            <text x="39" y="18" textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="900">OFERTA</text>
            <text x="39" y="34" textAnchor="middle" fill="#38bdf8" fontSize="13" fontWeight="900">DO DIA!</text>
          </g>
        </svg>
      </div>
    );
  }

  const theme = {
    hero: {
      top: '#0f172a',
      mid: '#1e3a8a',
      floor: '#0369a1',
      glow: '#38bdf8',
      label: 'BASE DO HERÓI',
    },
    missions: {
      top: '#1e1b4b',
      mid: '#065f46',
      floor: '#064e3b',
      glow: '#34d399',
      label: 'SUBÚRBIO TRANQUILO',
    },
    training: {
      top: '#0c4a6e',
      mid: '#1d4ed8',
      floor: '#0f172a',
      glow: '#60a5fa',
      label: 'ACADEMIA DO BAIRRO',
    },
    duels: {
      top: '#450a0a',
      mid: '#991b1b',
      floor: '#1e293b',
      glow: '#fb7185',
      label: 'ARENA PVP',
    },
    boosters: {
      top: '#431407',
      mid: '#b45309',
      floor: '#1f2937',
      glow: '#facc15',
      label: 'BALCÃO DE ENERGÉTICOS',
    },
    ranking: {
      top: '#2e1065',
      mid: '#5b21b6',
      floor: '#0f172a',
      glow: '#c084fc',
      label: 'HALL DOS HERÓIS',
    },
  }[tab];

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        background: `linear-gradient(180deg, ${theme.top} 0%, ${theme.mid} 62%, ${theme.floor} 100%)`,
      }}
    >
      <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        {/* Subtle halftone dots */}
        <defs>
          <pattern id="bgDots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="1.5" fill="white" fillOpacity="0.08" />
          </pattern>
        </defs>
        <rect width="1280" height="720" fill="url(#bgDots)" />

        {/* Stylized Brazilian city skyline silhouette */}
        <g fill="#020617" fillOpacity="0.45">
          <rect x="0" y="340" width="90" height="160" />
          <rect x="95" y="290" width="75" height="210" />
          <rect x="175" y="360" width="110" height="140" />
          <rect x="290" y="310" width="80" height="190" />
          <rect x="380" y="380" width="140" height="120" />
          <rect x="780" y="355" width="115" height="145" />
          <rect x="900" y="295" width="85" height="205" />
          <rect x="990" y="340" width="100" height="160" />
          <rect x="1095" y="275" width="90" height="225" />
          <rect x="1190" y="350" width="90" height="150" />
        </g>

        {/* Central comic spotlight */}
        <polygon
          points="510,0 770,0 910,720 370,720"
          fill={theme.glow}
          fillOpacity="0.16"
        />

        {/* Floor plane */}
        <rect y="485" width="1280" height="235" fill="#020617" fillOpacity="0.45" />
        <line x1="0" y1="485" x2="1280" y2="485" stroke={theme.glow} strokeOpacity="0.45" strokeWidth="3" />
        <ellipse cx="640" cy="575" rx="230" ry="42" fill={theme.glow} fillOpacity="0.28" />

        {/* Subtle scene label */}
        <text
          x="640"
          y="96"
          textAnchor="middle"
          fill="#ffffff"
          fillOpacity="0.14"
          fontSize="44"
          fontWeight="900"
          letterSpacing="6"
        >
          {theme.label}
        </text>
      </svg>
    </div>
  );
}
