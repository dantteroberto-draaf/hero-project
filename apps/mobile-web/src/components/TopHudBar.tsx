import { MAX_COURAGE, MAX_ENERGY } from '@hero/shared';
import { Coins, Cookie, Dumbbell, LogOut, Shield, Star, Zap } from 'lucide-react';
import { useApiHealth } from '../hooks/useApiHealth';
import { useAuth } from '../hooks/useAuth';
import { formatSecondsMmSs } from '../hooks/useCountdown';
import type { FullHeroPayload } from '../services/api';

interface TopHudBarProps {
  heroData: FullHeroPayload;
}

export function TopHudBar({ heroData }: TopHudBarProps) {
  const { data: health, isError } = useApiHealth();
  const { mode, signOut } = useAuth();
  const { hero, xpToNextLevel, resources } = heroData;
  const xpPct = Math.min(100, Math.round((hero.xp / Math.max(1, xpToNextLevel)) * 100));

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-3 py-2">
      {/* Left: Hero Star Level Badge + XP Arrow Bar */}
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border-[2.5px] border-slate-950 bg-slate-950/75 py-1 pl-1.5 pr-3 text-white shadow-[0_3px_10px_rgba(0,0,0,0.45)] backdrop-blur-sm">
        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-slate-950 bg-yellow-400 text-slate-950">
          <Star className="h-7 w-7 fill-yellow-300 text-amber-600" />
          <span className="hq-title absolute text-sm leading-none text-slate-950">
            {hero.level}
          </span>
        </div>
        <div className="min-w-0 leading-tight">
          <div className="hq-title truncate text-base tracking-wide text-yellow-300">
            {hero.name}
          </div>
          <div className="flex items-center gap-1.5">
            <div
              className="h-2.5 w-24 overflow-hidden rounded-full border border-slate-950 bg-slate-800"
              title={`XP: ${hero.xp}/${xpToNextLevel}`}
            >
              <div
                className="h-full bg-gradient-to-r from-amber-300 to-yellow-400 transition-all"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <span className="text-[9px] font-extrabold text-slate-200">{xpPct}%</span>
          </div>
        </div>
      </div>

      {/* Right: Floating Resource Counters + Logout */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <ResourcePill
          icon={<Zap className="h-3.5 w-3.5 fill-yellow-300 text-slate-950" />}
          label="Energia"
          value={`${resources.energy.current}/${MAX_ENERGY}`}
          hint={
            resources.energy.current < MAX_ENERGY
              ? `+1 em ${formatSecondsMmSs(resources.energy.nextPointInSeconds)}`
              : 'Cheia'
          }
          bgClass="bg-amber-300 text-slate-950"
        />
        <ResourcePill
          icon={<Shield className="h-3.5 w-3.5 fill-rose-300 text-slate-950" />}
          label="Coragem"
          value={`${resources.courage.current}/${MAX_COURAGE}`}
          hint={
            resources.courage.current < MAX_COURAGE
              ? `+1 em ${formatSecondsMmSs(resources.courage.nextPointInSeconds)}`
              : 'Cheia'
          }
          bgClass="bg-rose-300 text-slate-950"
        />
        <ResourcePill
          icon={<Dumbbell className="h-3.5 w-3.5 text-sky-900" />}
          label="Energia de Treino"
          value={`${resources.trainingEnergy.current}/${resources.trainingEnergy.max}`}
          hint="Renova às 00h BRT"
          bgClass="bg-sky-300 text-slate-950"
        />
        <ResourcePill
          icon={<Coins className="h-3.5 w-3.5 text-amber-700" />}
          label="Pilas"
          value={String(hero.pilas)}
          bgClass="bg-yellow-100 text-slate-950"
        />
        <ResourcePill
          icon={<Cookie className="h-3.5 w-3.5 text-orange-700" />}
          label="Churros"
          value={String(hero.churros)}
          bgClass="bg-pink-100 text-slate-950"
        />

        <div className="hidden items-center gap-1 rounded-full border-2 border-slate-950 bg-slate-950/80 px-2 py-1 text-[9px] font-extrabold text-white lg:flex">
          <span
            className={`h-2 w-2 rounded-full ${isError ? 'bg-red-500' : 'bg-emerald-400'}`}
          />
          {isError
            ? 'OFF'
            : mode === 'dev' || health?.devAuthMode
              ? 'DEV'
              : 'SUPA'}
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          title="Sair"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-slate-950 bg-slate-900/90 text-white shadow-[2px_2px_0_0_#020617] hover:bg-red-600"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}

function ResourcePill({
  icon,
  label,
  value,
  hint,
  bgClass,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  bgClass: string;
}) {
  return (
    <div
      title={hint ? `${label} (${hint})` : label}
      className={`flex items-center gap-1 rounded-full border-2 border-slate-950 px-2 py-0.5 text-[11px] font-extrabold shadow-[2px_2px_0_0_#020617] ${bgClass}`}
    >
      {icon}
      <span>{value}</span>
    </div>
  );
}
