import {
  Dumbbell,
  Newspaper,
  Shield,
  ShoppingCart,
  Swords,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export type NavTab =
  | 'hero'
  | 'missions'
  | 'shop'
  | 'duels'
  | 'training'
  | 'boosters'
  | 'ranking';

interface DockItem {
  id: NavTab;
  label: string;
  icon: LucideIcon;
  bgClass: string;
}

const DOCK_ITEMS: readonly DockItem[] = [
  { id: 'hero', label: 'Herói', icon: Shield, bgClass: 'from-sky-400 to-blue-700' },
  { id: 'shop', label: 'Dona Márcia', icon: ShoppingCart, bgClass: 'from-amber-300 to-orange-600' },
  { id: 'duels', label: 'Duelos', icon: Swords, bgClass: 'from-rose-400 to-red-700' },
  { id: 'missions', label: 'Missões', icon: Newspaper, bgClass: 'from-emerald-300 to-emerald-700' },
  { id: 'training', label: 'Treino', icon: Dumbbell, bgClass: 'from-cyan-300 to-sky-700' },
  { id: 'boosters', label: 'Energéticos', icon: Zap, bgClass: 'from-yellow-300 to-amber-600' },
  { id: 'ranking', label: 'Ranking', icon: Trophy, bgClass: 'from-violet-300 to-purple-700' },
] as const;

interface BottomNavDockProps {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
}

export function BottomNavDock({ activeTab, onSelect }: BottomNavDockProps) {
  return (
    <nav
      aria-label="Navegação inferior"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-center pb-2"
    >
      <div className="pointer-events-auto flex items-end gap-1.5 rounded-full border-[3px] border-slate-950 bg-slate-950/75 px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.6)] backdrop-blur-sm sm:gap-2.5 sm:px-4">
        {DOCK_ITEMS.map(({ id, label, icon: Icon, bgClass }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              title={label}
              className={`group flex cursor-pointer flex-col items-center transition-all duration-150 ${
                isActive ? '-translate-y-2 scale-110' : 'hover:-translate-y-1'
              }`}
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full border-[3px] bg-gradient-to-b sm:h-11 sm:w-11 ${bgClass} ${
                  isActive
                    ? 'border-yellow-300 shadow-[0_0_16px_rgba(250,204,21,0.9),0_3px_0_0_#020617]'
                    : 'border-amber-600 shadow-[0_3px_0_0_#020617]'
                }`}
              >
                <Icon className="h-5 w-5 text-white drop-shadow-[1px_1px_0_#020617] stroke-[2.5]" />
              </span>
              <span
                className={`mt-0.5 whitespace-nowrap rounded px-1 text-[9px] font-extrabold leading-tight ${
                  isActive
                    ? 'bg-yellow-300 text-slate-950'
                    : 'text-slate-100 drop-shadow-[1px_1px_0_#020617]'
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
