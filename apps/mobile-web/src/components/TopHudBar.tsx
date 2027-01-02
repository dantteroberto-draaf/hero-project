import { MAX_COURAGE, MAX_ENERGY } from '@hero/shared';
import { useApiHealth } from '../hooks/useApiHealth';
import { useAuth } from '../hooks/useAuth';
import { formatSecondsMmSs } from '../hooks/useCountdown';
import type { FullHeroPayload } from '../services/api';
import type { NavTab } from './BottomNavDock';
import { ResourcePixelIcon } from './ResourcePixelIcon';
import { UiIcon } from './UiIcon';

interface TopHudBarProps {
  heroData: FullHeroPayload;
  activeTab: NavTab;
  onOpenInbox: () => void;
  onOpenPatrol: () => void;
  onOpenAchievements: () => void;
}

export function TopHudBar({
  heroData,
  activeTab,
  onOpenInbox,
  onOpenPatrol,
  onOpenAchievements,
}: TopHudBarProps) {
  const { data: health, isError } = useApiHealth();
  const { mode, signOut } = useAuth();
  const { hero, xpToNextLevel, resources, unreadMessagesCount, patrolSummary, achievementsSummary } =
    heroData;
  const xpPct = Math.min(100, Math.round((hero.xp / Math.max(1, xpToNextLevel)) * 100));

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-3 py-1.5">
      {/* Esquerda: nível + XP, correio e login diário */}
      <div className="pointer-events-auto flex min-w-0 items-center gap-2 xl:gap-4">
        <div className="hud-plate flex h-10 min-w-0 items-center gap-1.5 pl-0.5 pr-2 text-white xl:h-13 xl:gap-2.5 xl:pr-3">
          <div className="relative -my-1 flex h-10 w-10 shrink-0 xl:h-15 xl:w-15 items-center justify-center">
            <UiIcon name="hudStar" className="absolute inset-0 h-10 w-10 xl:h-15 xl:w-15" />
            <span className="relative pt-1 text-sm font-extrabold leading-none tabular-nums text-[#4a2205] xl:pt-1.5 xl:text-xl">
              {hero.level}
            </span>
          </div>
          <div className="min-w-0">
            <div className="hq-title max-w-24 truncate text-[10px] leading-none text-yellow-300 xl:max-w-52 xl:text-base">
              {hero.name}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              <div className="hud-xp-track w-16 xl:w-28" title={`XP: ${hero.xp}/${xpToNextLevel}`}>
                <div className="hud-xp-fill" style={{ width: `${xpPct}%` }} />
              </div>
              <span className="hud-value hidden text-sm text-white xl:inline">{xpPct}%</span>
            </div>
          </div>
        </div>

        {/* Correio do Herói: o envelope abre quando chega carta nova */}
        <button
          type="button"
          onClick={onOpenInbox}
          title="Correio do Herói"
          aria-label={
            unreadMessagesCount > 0
              ? `Correio do Herói, ${unreadMessagesCount} não lida(s)`
              : 'Correio do Herói'
          }
          className="hud-sprite-button relative h-10 w-10 shrink-0 xl:h-15 xl:w-15"
        >
          <UiIcon
            name={unreadMessagesCount > 0 ? 'hudMailNew' : 'hudMail'}
            className="h-10 w-10 xl:h-15 xl:w-15"
          />
          {unreadMessagesCount > 0 && (
            <span className="hud-count bg-red-600 text-white">
              {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
            </span>
          )}
        </button>

        {/* Patrulha do Dia: folhinha do login diário + ofensiva */}
        <button
          type="button"
          onClick={onOpenPatrol}
          title={`Patrulha do Dia (Ofensiva: ${patrolSummary.streak}d)`}
          aria-label={`Patrulha do Dia, ofensiva de ${patrolSummary.streak} dia(s), ${patrolSummary.claimableCount} recompensa(s) para resgatar`}
          className="hud-sprite-button flex h-10 shrink-0 items-center gap-2 xl:h-15 xl:gap-3"
        >
          <span className="relative h-10 w-10 xl:h-15 xl:w-15">
            <UiIcon name="hudCalendar" className="h-10 w-10 xl:h-15 xl:w-15" />
            {patrolSummary.claimableCount > 0 && (
              <span className="hud-count hud-count-blink bg-yellow-400 text-slate-950">
                {patrolSummary.claimableCount}
              </span>
            )}
          </span>
          {patrolSummary.streak > 0 && (
            <span className="hud-plate flex h-7 items-center gap-0.5 pl-0.5 pr-1.5 xl:h-10 xl:gap-1 xl:pl-1 xl:pr-2.5">
              <UiIcon name="flame" className="h-5 w-5 xl:h-8 xl:w-8" />
              <span className="hud-value text-sm text-orange-300 xl:text-xl">
                {patrolSummary.streak}
              </span>
            </span>
          )}
        </button>

        {/* Conquistas heroicas */}
        <button
          type="button"
          onClick={onOpenAchievements}
          title="Conquistas"
          aria-label={
            achievementsSummary.claimableCount > 0
              ? `Conquistas, ${achievementsSummary.claimableCount} prêmio(s) para resgatar`
              : 'Conquistas'
          }
          className="hud-sprite-button relative h-10 w-10 shrink-0 xl:h-15 xl:w-15"
        >
          <UiIcon name="hudMedal" className="h-10 w-10 xl:h-15 xl:w-15" />
          {achievementsSummary.claimableCount > 0 && (
            <span className="hud-count hud-count-blink bg-yellow-400 text-slate-950">
              {achievementsSummary.claimableCount > 9 ? '9+' : achievementsSummary.claimableCount}
            </span>
          )}
        </button>
      </div>

      {/* Right: Contextual Pixel Art 2.5D Resource Counters (estilo Hero Zero!) + Logout */}
      <div className="pointer-events-auto flex shrink-0 items-center gap-2 xl:gap-4">
        {activeTab === 'missions' && (
          <ResourceBadge
            kind="energy"
            label="Energia"
            value={`${resources.energy.current}/${MAX_ENERGY}`}
            hint={
              resources.energy.current < MAX_ENERGY
                ? `+1 em ${formatSecondsMmSs(resources.energy.nextPointInSeconds)}`
                : 'Cheia'
            }
          />
        )}
        {activeTab === 'duels' && (
          <>
            <ResourceBadge
              kind="courage"
              label="Coragem"
              value={`${resources.courage.current}/${MAX_COURAGE}`}
              hint={
                resources.courage.current < MAX_COURAGE
                  ? `+1 em ${formatSecondsMmSs(resources.courage.nextPointInSeconds)}`
                  : 'Cheia'
              }
            />
            <ResourceBadge
              kind="honor"
              label="Honra"
              value={hero.honor.toLocaleString('pt-BR')}
            />
          </>
        )}
        {activeTab === 'training' && (
          <ResourceBadge
            kind="training"
            label="Energia de Treino"
            value={`${resources.trainingEnergy.current}/${resources.trainingEnergy.max}`}
            hint="Renova às 00h BRT"
          />
        )}
        <ResourceBadge
          kind="pilas"
          label="Pilas"
          value={hero.pilas.toLocaleString('pt-BR')}
        />
        <ResourceBadge
          kind="churros"
          label="Churros"
          value={hero.churros.toLocaleString('pt-BR')}
        />

        <div className="hud-plate hidden h-7 items-center gap-1.5 px-2 text-xs font-extrabold text-white xl:flex">
          <span
            className={`h-2 w-2 ${isError ? 'bg-red-500' : 'bg-emerald-400'}`}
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
          aria-label="Sair"
          className="hud-sprite-button flex h-8 w-8 items-center justify-center xl:h-12 xl:w-12"
        >
          <UiIcon name="logout" className="h-8 w-8 xl:h-12 xl:w-12" />
        </button>
      </div>
    </header>
  );
}

function ResourceBadge({
  kind,
  label,
  value,
  hint,
}: {
  kind: 'pilas' | 'churros' | 'honor' | 'energy' | 'courage' | 'training';
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div
      title={hint ? `${label} (${hint})` : label}
      className="hud-plate flex h-8 items-center gap-0.5 pr-1.5 xl:h-10 xl:gap-1 xl:pr-3"
    >
      <ResourcePixelIcon kind={kind} className="h-7 w-7 shrink-0 xl:-my-1 xl:h-12 xl:w-12" />
      <span className="hud-value text-sm text-[#fff3d1] xl:text-xl">{value}</span>
    </div>
  );
}
