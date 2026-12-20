import type { AvatarConfig, EquipmentSlot, HeroInventoryItem } from '@hero/shared';

export interface HeroCanvasProps {
  poseId: string;
  avatarConfig: AvatarConfig;
  visualItems: readonly HeroInventoryItem[];
  className?: string;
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

export function HeroCanvas({
  poseId,
  avatarConfig,
  visualItems,
  className = 'h-48 w-40',
}: HeroCanvasProps) {
  const capeKey = getSlotAssetKey(visualItems, 'cape');
  const headKey = getSlotAssetKey(visualItems, 'head');
  const chestKey = getSlotAssetKey(visualItems, 'chest');
  const weaponKey = getSlotAssetKey(visualItems, 'weapon');
  const legsKey = getSlotAssetKey(visualItems, 'legs');
  const bootsKey = getSlotAssetKey(visualItems, 'boots');

  const isCrossedArms = poseId === 'bracos_cruzados';
  const primary = avatarConfig.suitPrimaryColor || '#2563eb';
  const secondary = avatarConfig.suitSecondaryColor || '#facc15';
  const skin = avatarConfig.skinTone || '#f1c27d';
  const hair = avatarConfig.hairColor || '#1f2937';

  return (
    <svg
      viewBox="0 0 200 230"
      className={`select-none drop-shadow-[4px_4px_0_rgba(17,24,39,0.9)] ${className}`}
      aria-label={`Herói na pose ${isCrossedArms ? 'Braços Cruzados' : 'Mãos na Cintura'}`}
    >
      {/* Ground comic shadow */}
      <ellipse cx="100" cy="214" rx="46" ry="8" fill="rgba(17,24,39,0.22)" />

      {/* 1. CAPE LAYER */}
      {capeKey && (
        <g>
          <path
            d={
              isCrossedArms
                ? 'M68 78 L30 182 L100 162 L170 182 L132 78 Z'
                : 'M64 78 L24 176 L100 158 L176 176 L136 78 Z'
            }
            fill={capeKey.includes('lona') ? '#1d4ed8' : '#dc2626'}
            stroke="#111827"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {capeKey.includes('xadrez') && (
            <g opacity="0.35">
              <line x1="65" y1="90" x2="48" y2="168" stroke="#fff" strokeWidth="6" />
              <line x1="100" y1="88" x2="100" y2="158" stroke="#fff" strokeWidth="6" />
              <line x1="135" y1="90" x2="152" y2="168" stroke="#fff" strokeWidth="6" />
            </g>
          )}
        </g>
      )}

      {/* 2. LEGS LAYER */}
      <g>
        <rect
          x="74"
          y="132"
          width="22"
          height="54"
          rx="6"
          fill={legsKey?.includes('tactel') ? '#0f766e' : primary}
          stroke="#111827"
          strokeWidth="4"
        />
        <rect
          x="104"
          y="132"
          width="22"
          height="54"
          rx="6"
          fill={legsKey?.includes('tactel') ? '#0f766e' : primary}
          stroke="#111827"
          strokeWidth="4"
        />
        {legsKey?.includes('tactel') && (
          <>
            <rect x="70" y="146" width="9" height="14" rx="2" fill="#14b8a6" stroke="#111827" strokeWidth="2.5" />
            <rect x="121" y="146" width="9" height="14" rx="2" fill="#14b8a6" stroke="#111827" strokeWidth="2.5" />
          </>
        )}
      </g>

      {/* 3. BOOTS LAYER */}
      <g>
        {bootsKey?.includes('sandalia') ? (
          <>
            <rect x="73" y="176" width="24" height="26" rx="5" fill="#f8fafc" stroke="#111827" strokeWidth="3.5" />
            <rect x="103" y="176" width="24" height="26" rx="5" fill="#f8fafc" stroke="#111827" strokeWidth="3.5" />
            <rect x="70" y="196" width="30" height="10" rx="4" fill="#92400e" stroke="#111827" strokeWidth="3" />
            <rect x="100" y="196" width="30" height="10" rx="4" fill="#92400e" stroke="#111827" strokeWidth="3" />
          </>
        ) : bootsKey?.includes('luzinha') ? (
          <>
            <rect x="71" y="176" width="26" height="28" rx="6" fill="#0ea5e9" stroke="#111827" strokeWidth="3.5" />
            <rect x="103" y="176" width="26" height="28" rx="6" fill="#0ea5e9" stroke="#111827" strokeWidth="3.5" />
            <circle cx="84" cy="197" r="4" fill="#facc15" stroke="#111827" strokeWidth="2" />
            <circle cx="116" cy="197" r="4" fill="#f43f5e" stroke="#111827" strokeWidth="2" />
          </>
        ) : (
          <>
            <rect x="72" y="178" width="24" height="26" rx="6" fill={secondary} stroke="#111827" strokeWidth="4" />
            <rect x="104" y="178" width="24" height="26" rx="6" fill={secondary} stroke="#111827" strokeWidth="4" />
          </>
        )}
      </g>

      {/* 4. CHEST / TORSO LAYER */}
      <g>
        <path
          d="M66 78 Q100 66 134 78 L126 136 L74 136 Z"
          fill={
            chestKey?.includes('colete')
              ? '#a3e635'
              : chestKey?.includes('pote_sorvete')
                ? '#f8fafc'
                : chestKey?.includes('regata')
                  ? '#ffffff'
                  : primary
          }
          stroke="#111827"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {chestKey?.includes('colete') && (
          <>
            <rect x="70" y="102" width="60" height="8" fill="#e2e8f0" stroke="#111827" strokeWidth="2" />
            <rect x="72" y="116" width="56" height="8" fill="#e2e8f0" stroke="#111827" strokeWidth="2" />
          </>
        )}
        {/* Hero emblem */}
        {!chestKey?.includes('colete') && (
          <polygon
            points="100,84 111,100 100,116 89,100"
            fill={chestKey?.includes('regata') ? primary : secondary}
            stroke="#111827"
            strokeWidth="3"
          />
        )}
        {/* Belt */}
        <rect
          x="72"
          y="124"
          width="56"
          height="12"
          rx="4"
          fill={legsKey?.includes('fivela') ? '#eab308' : secondary}
          stroke="#111827"
          strokeWidth="3.5"
        />
        {legsKey?.includes('fivela') && (
          <rect x="92" y="122" width="16" height="16" rx="3" fill="#fef08a" stroke="#111827" strokeWidth="3" />
        )}
      </g>

      {/* 5. ARMS (pose-specific) */}
      {isCrossedArms ? (
        <g>
          {/* Crossed arms across chest */}
          <path d="M68 82 L60 112 L124 112" fill="none" stroke="#111827" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M68 82 L60 112 L124 112" fill="none" stroke={primary} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M132 82 L140 108 L76 108" fill="none" stroke="#111827" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M132 82 L140 108 L76 108" fill="none" stroke={primary} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          {/* Hands */}
          <circle cx="76" cy="108" r="6" fill={skin} stroke="#111827" strokeWidth="3" />
          <circle cx="124" cy="112" r="6" fill={skin} stroke="#111827" strokeWidth="3" />
        </g>
      ) : (
        <g>
          {/* Hands on hips */}
          <path d="M66 82 L42 108 L74 128" fill="none" stroke="#111827" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M66 82 L42 108 L74 128" fill="none" stroke={primary} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M134 82 L158 108 L126 128" fill="none" stroke="#111827" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M134 82 L158 108 L126 128" fill="none" stroke={primary} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="74" cy="128" r="6" fill={skin} stroke="#111827" strokeWidth="3" />
          <circle cx="126" cy="128" r="6" fill={skin} stroke="#111827" strokeWidth="3" />
        </g>
      )}

      {/* 6. WEAPON / HAND ACCESSORY */}
      {weaponKey && (
        <g transform={isCrossedArms ? 'translate(148, 86) rotate(22)' : 'translate(162, 100) rotate(28)'}>
          {weaponKey.includes('chinelo') ? (
            <>
              <rect x="-8" y="-22" width="16" height="36" rx="8" fill="#38bdf8" stroke="#111827" strokeWidth="3" />
              <path d="M-6 -6 Q0 -16 6 -6" fill="none" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : weaponKey.includes('vassoura') ? (
            <>
              <rect x="-3" y="-44" width="6" height="66" rx="3" fill="#b45309" stroke="#111827" strokeWidth="2.5" />
              <polygon points="-11,20 11,20 15,38 -15,38" fill="#facc15" stroke="#111827" strokeWidth="3" />
            </>
          ) : (
            <>
              <rect x="-3" y="-42" width="6" height="58" rx="3" fill="#94a3b8" stroke="#111827" strokeWidth="2.5" />
              <rect x="-18" y="14" width="36" height="10" rx="4" fill="#a855f7" stroke="#111827" strokeWidth="3" />
            </>
          )}
        </g>
      )}

      {/* 7. HEAD & HAIR */}
      <g>
        <circle cx="100" cy="48" r="26" fill={skin} stroke="#111827" strokeWidth="4" />

        {/* Hair styles */}
        {avatarConfig.hairStyle === 'black_power' ? (
          <circle cx="100" cy="30" r="22" fill={hair} stroke="#111827" strokeWidth="3.5" />
        ) : avatarConfig.hairStyle === 'espetado' ? (
          <path
            d="M74 42 L78 20 L90 30 L100 14 L110 30 L122 20 L126 42 Z"
            fill={hair}
            stroke="#111827"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M74 44 Q78 18 100 18 Q122 18 126 44 Q112 32 100 34 Q88 32 74 44 Z"
            fill={hair}
            stroke="#111827"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}

        {/* Headgear / Mask */}
        {headKey?.includes('capacete') ? (
          <path
            d="M72 48 Q72 16 100 16 Q128 16 128 48 L120 48 Q112 36 100 36 Q88 36 80 48 Z"
            fill="#ef4444"
            stroke="#111827"
            strokeWidth="3.5"
          />
        ) : headKey?.includes('juliet') ? (
          <g>
            <rect x="78" y="40" width="19" height="11" rx="3" fill="#06b6d4" stroke="#111827" strokeWidth="2.5" />
            <rect x="103" y="40" width="19" height="11" rx="3" fill="#06b6d4" stroke="#111827" strokeWidth="2.5" />
            <line x1="97" y1="45" x2="103" y2="45" stroke="#111827" strokeWidth="3" />
          </g>
        ) : headKey?.includes('panela') ? (
          <g>
            <path d="M72 34 L128 34 L125 18 L75 18 Z" fill="#94a3b8" stroke="#111827" strokeWidth="3.5" />
            <rect x="94" y="10" width="12" height="8" rx="3" fill="#475569" stroke="#111827" strokeWidth="2.5" />
            <path d="M75 44 Q100 36 125 44 L122 55 Q100 49 78 55 Z" fill="#dc2626" stroke="#111827" strokeWidth="2.5" />
          </g>
        ) : (
          <path
            d="M76 44 Q100 36 124 44 L121 55 Q100 49 79 55 Z"
            fill={secondary}
            stroke="#111827"
            strokeWidth="2.5"
          />
        )}

        {/* Eyes (hidden only behind juliet) */}
        {!headKey?.includes('juliet') && (
          <>
            <circle cx="90" cy="47" r="3.2" fill="#fff" stroke="#111827" strokeWidth="1.6" />
            <circle cx="110" cy="47" r="3.2" fill="#fff" stroke="#111827" strokeWidth="1.6" />
          </>
        )}

        {/* Expression */}
        {avatarConfig.faceStyle === 'serio' ? (
          <line x1="92" y1="62" x2="108" y2="62" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
        ) : (
          <path
            d="M90 60 Q100 67 110 60"
            fill="none"
            stroke="#111827"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
      </g>
    </svg>
  );
}
