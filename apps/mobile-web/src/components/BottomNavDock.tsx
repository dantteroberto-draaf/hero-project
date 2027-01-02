import { PixelNavIcon } from './PixelNavIcon';
import { UiIcon } from './UiIcon';

export type NavTab =
  | 'hero'
  | 'missions'
  | 'shop'
  | 'duels'
  | 'training'
  | 'boosters'
  | 'team'
  | 'ranking';

interface DockItem {
  id: NavTab;
  label: string;
  bgClass: string;
}

const DOCK_ITEMS: readonly DockItem[] = [
  { id: 'hero', label: 'Herói', bgClass: 'from-sky-500/90 to-blue-800/95' },
  { id: 'shop', label: 'Dona Márcia', bgClass: 'from-amber-400/90 to-orange-700/95' },
  { id: 'duels', label: 'Duelos', bgClass: 'from-rose-500/90 to-red-800/95' },
  { id: 'missions', label: 'Missões', bgClass: 'from-emerald-400/90 to-emerald-800/95' },
  { id: 'training', label: 'Treino', bgClass: 'from-cyan-400/90 to-sky-800/95' },
  { id: 'boosters', label: 'Energéticos', bgClass: 'from-yellow-400/90 to-amber-700/95' },
  { id: 'team', label: 'Time', bgClass: 'from-teal-400/90 to-indigo-800/95' },
  { id: 'ranking', label: 'Ranking', bgClass: 'from-violet-400/90 to-purple-800/95' },
] as const;

interface BottomNavDockProps {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
  /** Missão em andamento: `ready` quando já dá para resgatar. */
  missionStatus?: 'running' | 'ready' | null;
}

export function BottomNavDock({ activeTab, onSelect, missionStatus = null }: BottomNavDockProps) {
  return (
    <nav
      aria-label="Navegação inferior"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-2 pb-1.5"
    >
      <div className="pointer-events-auto grid w-full grid-cols-8 items-end justify-items-center gap-1 rounded-full border-[2.5px] border-slate-950/90 bg-slate-950/70 px-2 py-1 shadow-[0_6px_18px_rgba(0,0,0,0.65)] backdrop-blur-sm sm:gap-2 sm:px-4">
        {DOCK_ITEMS.map(({ id, label, bgClass }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              title={label}
              className={`group relative flex cursor-pointer flex-col items-center justify-end transition-transform duration-100 ${
                isActive ? '-translate-y-1.5 scale-105' : 'hover:-translate-y-1'
              }`}
            >
              <span
                className={`relative flex h-12 w-12 items-center justify-center rounded-full border-[3px] bg-gradient-to-b transition-all duration-100 sm:h-14 sm:w-14 low:h-12 low:w-12 xl:h-[76px] xl:w-[76px] ${bgClass} ${
                  isActive
                    ? 'border-yellow-300 ring-2 ring-amber-400/80 shadow-[0_0_16px_rgba(250,204,21,0.85),0_4px_0_0_#020617]'
                    : 'border-amber-500/85 ring-2 ring-slate-950 shadow-[0_3px_0_0_#020617] group-hover:border-yellow-300'
                }`}
              >
                {id === 'missions' && missionStatus && (
                  <span
                    title={missionStatus === 'ready' ? 'Recompensa pronta' : 'Missão em andamento'}
                    className={`hud-count z-20 ${
                      missionStatus === 'ready'
                        ? 'hud-count-blink bg-yellow-400 text-slate-950'
                        : 'bg-sky-500 text-white'
                    }`}
                  >
                    {missionStatus === 'ready' ? '!' : <UiIcon name="clock" className="h-4 w-4" />}
                  </span>
                )}
                <span className="pointer-events-none absolute inset-x-2.5 top-1 h-1.5 rounded-full bg-white/30" />
                <PixelNavIcon
                  tab={id}
                  className={`relative z-10 transition-transform duration-100 ${
                    isActive
                      ? 'h-11 w-11 sm:h-13 sm:w-13 low:h-11 low:w-11 xl:h-[72px] xl:w-[72px]'
                      : 'h-10 w-10 group-hover:scale-105 sm:h-12 sm:w-12 low:h-10 low:w-10 xl:h-[72px] xl:w-[72px]'
                  }`}
                />
              </span>
              <span
                className={`relative z-20 -mt-2 max-w-[78px] truncate xl:max-w-[130px] xl:px-2.5 xl:py-1 xl:text-sm rounded-full border border-slate-950 px-1.5 py-0.5 text-center text-[9px] font-extrabold leading-none shadow-[0_1px_0_#020617] sm:max-w-[92px] sm:text-[10px] ${
                  isActive
                    ? 'bg-yellow-300 text-slate-950'
                    : 'bg-slate-950/90 text-white'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
