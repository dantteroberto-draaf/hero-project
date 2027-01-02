import type { NavTab } from './BottomNavDock';

interface SceneBackdropProps {
  tab: NavTab;
}

const SCENE_IMAGE_BY_TAB: Readonly<Record<NavTab, string | null>> = {
  hero: '/scenes/base_heroi.png',
  shop: '/scenes/lojinha_dona_marcia.png',
  training: '/scenes/academia_bairro.png',
  duels: '/scenes/arena_duelos.png',
  boosters: '/scenes/balcao_energeticos.png',
  team: '/scenes/quartel_time.png',
  ranking: '/scenes/hall_ranking.png',
  missions: null, // MissionsPage renderiza o mapa PNG da região selecionada
};

export function SceneBackdrop({ tab }: SceneBackdropProps) {
  const imageSrc = SCENE_IMAGE_BY_TAB[tab];
  if (!imageSrc) {
    return <div className="pointer-events-none absolute inset-0 bg-slate-950" />;
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-slate-950">
      <img
        src={imageSrc}
        alt={`Cenário ${tab}`}
        className="pixel-art h-full w-full object-cover select-none"
        draggable={false}
      />
      {/* Subtle comic vignette so floating HUD & cards remain crisp and legible */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/25 via-transparent to-slate-950/30" />
    </div>
  );
}
