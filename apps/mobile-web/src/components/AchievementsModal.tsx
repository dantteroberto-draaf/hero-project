import {
  ACHIEVEMENT_TIER_LABELS,
  STAT_KEYS,
  STAT_LABELS_PT,
  type AchievementCategoryId,
  type AchievementProgress,
  type AchievementReward,
} from '@hero/shared';
import { useState } from 'react';
import { PixelPainter, PixelSpriteSvg, type PixelRun } from '../assets/pixel/pixelEngine';
import { FABRIC, ramp } from '../assets/pixel/fabric';
import { PIXEL_INK } from '../assets/pixel/pixelPainter';
import { discRelief, polyRelief, starPoints } from '../assets/pixel/reliefKit';
import { useAchievements, useClaimAchievement } from '../hooks/useGameData';
import { ModalShell } from './ModalShell';
import { ResourcePixelIcon } from './ResourcePixelIcon';
import { StatPixelIcon } from './StatPixelIcon';
import { UiIcon } from './UiIcon';

const TIER_RAMPS = [
  ramp('#ffe0c0', '#e8a06a', '#b96a35', '#7c3f1e', '#472012'),
  FABRIC.steel,
  FABRIC.yellow,
  FABRIC.purple,
];
const EMPTY_RAMP = ramp('#4a5573', '#3a4460', '#2b344c', '#212839', '#171c2a');

const medalCache = new Map<string, PixelRun[]>();

function medalRuns(tier: number, earned: boolean): PixelRun[] {
  const key = `${tier}:${earned}`;
  const cached = medalCache.get(key);
  if (cached) return cached;
  const p = new PixelPainter(24, 24);
  const metal = earned ? TIER_RAMPS[tier]! : EMPTY_RAMP;
  discRelief(p, metal, 11.5, 11.5, 10, 10, { depth: 2, gloss: earned });
  if (earned) polyRelief(p, FABRIC.white, starPoints(11.5, 12, 6.6, 0.46), { depth: 1 });
  p.outline(PIXEL_INK);
  const runs = p.compileRuns();
  medalCache.set(key, runs);
  return runs;
}

export function AchievementsModal({ onClose }: { onClose: () => void }) {
  const { data, isError, refetch } = useAchievements();
  const claim = useClaimAchievement();
  const [category, setCategory] = useState<AchievementCategoryId>('heroi_treino');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const readyIn = (id: AchievementCategoryId) =>
    (data?.achievements ?? [])
      .filter((a) => a.category === id)
      .reduce((sum, a) => sum + Math.max(0, a.reachedTier - a.claimedTier), 0);

  const handleClaim = (achievement: AchievementProgress) => {
    setFeedback(null);
    claim.mutate(achievement.id, {
      onSuccess: (res) =>
        setFeedback({
          ok: true,
          text: `${achievement.name}, medalha de ${ACHIEVEMENT_TIER_LABELS[res.tier - 1]}: ${describeReward(res.reward)}.${
            res.levelsGained > 0 ? ` Subiu para o nível ${res.hero.level}!` : ''
          }`,
        }),
      onError: (e) => setFeedback({ ok: false, text: e.message }),
    });
  };

  return (
    <ModalShell title="Conquistas" icon="hudMedal" headerClass="bg-yellow-400" onClose={onClose}>
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Categorias" className="flex w-40 shrink-0 flex-col gap-1.5 border-r-2 border-white/10 p-2 xl:w-52 xl:p-3">
          {(data?.categories ?? []).map((c) => {
            const ready = readyIn(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
                className={`flex cursor-pointer items-center justify-between gap-1 rounded border-2 px-2 py-1.5 text-left text-xs font-extrabold leading-tight xl:text-sm ${
                  category === c.id
                    ? 'border-slate-950 bg-yellow-400 text-slate-950'
                    : 'border-white/15 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {c.label}
                {ready > 0 && (
                  <span className="rounded bg-red-600 px-1.5 text-xs font-black text-white" aria-label={`${ready} para resgatar`}>
                    {ready}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex min-h-0 flex-1 flex-col">
          {feedback && (
            <div
              role="status"
              className={`mx-3 mt-3 rounded border-2 px-3 py-1.5 text-xs font-bold xl:text-sm ${
                feedback.ok
                  ? 'border-emerald-400 bg-emerald-950 text-emerald-100'
                  : 'border-rose-400 bg-rose-950 text-rose-100'
              }`}
            >
              {feedback.text}
            </div>
          )}
          <div className="h-[430px] min-h-0 space-y-2 overflow-y-auto p-3 xl:h-[500px]">
            {isError ? (
              <div className="space-y-2 py-10 text-center text-sm font-bold text-slate-200">
                <p>Não deu para carregar as conquistas.</p>
                <button type="button" onClick={() => void refetch()} className="hq-button cursor-pointer bg-sky-400 px-3 py-1 text-slate-950">
                  Tentar de novo
                </button>
              </div>
            ) : !data ? (
              <p className="py-10 text-center text-sm font-bold text-slate-300">Polindo as medalhas...</p>
            ) : (
              data.achievements
                .filter((a) => a.category === category)
                .map((a) => (
                  <AchievementCard key={a.id} achievement={a} disabled={claim.isPending} onClaim={() => handleClaim(a)} />
                ))
            )}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

function AchievementCard({
  achievement: a,
  disabled,
  onClaim,
}: {
  achievement: AchievementProgress;
  disabled: boolean;
  onClaim: () => void;
}) {
  const target = a.nextTier?.target ?? a.progress;
  const pct = a.nextTier ? Math.min(100, (a.progress / Math.max(1, target)) * 100) : 100;
  return (
    <article
      className={`rounded-lg border-2 p-3 ${
        a.canClaim ? 'border-yellow-300 bg-slate-800' : a.nextTier ? 'border-white/15 bg-slate-900/80' : 'border-emerald-500/50 bg-emerald-950/40'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-extrabold text-yellow-300 xl:text-lg">{a.name}</h3>
          <p className="text-xs font-semibold text-slate-200 xl:text-sm">{a.description}</p>
        </div>
        <div className="flex shrink-0 gap-0.5" aria-label={`${a.claimedTier} de ${a.totalTiers} medalhas`}>
          {ACHIEVEMENT_TIER_LABELS.map((label, i) => (
            <span key={label} title={label}>
              <PixelSpriteSvg width={24} height={24} runs={medalRuns(i, i < a.claimedTier)} className="h-6 w-6 xl:h-9 xl:w-9" />
            </span>
          ))}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-3">
        <div className="hud-xp-track min-w-0 flex-1" style={{ height: 14 }}>
          <div className={a.canClaim || !a.nextTier ? 'mission-fill mission-fill-done' : 'hud-xp-fill'} style={{ width: `${pct}%` }} />
        </div>
        <span className="hud-value text-sm text-white xl:text-base">
          {a.nextTier
            ? `${a.progress.toLocaleString('pt-BR')} / ${target.toLocaleString('pt-BR')}`
            : 'Completa!'}
        </span>
      </div>

      {a.nextTier && (
        <div className="mt-2 flex items-center justify-between gap-3">
          <RewardList reward={a.nextTier.reward} />
          <button
            type="button"
            disabled={!a.canClaim || disabled}
            onClick={onClaim}
            className={`hq-button shrink-0 px-4 py-1.5 text-xs xl:text-sm ${
              a.canClaim ? 'cursor-pointer bg-emerald-500 text-white disabled:opacity-60' : 'cursor-not-allowed bg-slate-700 text-slate-300'
            }`}
          >
            {a.canClaim ? 'Resgatar' : ACHIEVEMENT_TIER_LABELS[a.nextTier.number - 1]}
          </button>
        </div>
      )}
    </article>
  );
}

function RewardList({ reward }: { reward: AchievementReward }) {
  const icon = 'h-6 w-6 xl:h-8 xl:w-8';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-extrabold text-[#fff3d1] xl:text-sm">
      {reward.pilas ? (
        <span className="flex items-center gap-1">
          <ResourcePixelIcon kind="pilas" className={icon} /> {reward.pilas.toLocaleString('pt-BR')}
        </span>
      ) : null}
      {reward.churros ? (
        <span className="flex items-center gap-1">
          <ResourcePixelIcon kind="churros" className={icon} /> {reward.churros}
        </span>
      ) : null}
      {reward.xp ? (
        <span className="flex items-center gap-1">
          <UiIcon name="xp" className={icon} /> {reward.xp} XP
        </span>
      ) : null}
      {STAT_KEYS.filter((key) => reward.stats?.[key]).map((key) => (
        <span key={key} className="flex items-center gap-1">
          <StatPixelIcon stat={key} className={icon} /> +{reward.stats?.[key]} {STAT_LABELS_PT[key]}
        </span>
      ))}
      {reward.title && (
        <span className="flex items-center gap-1 text-yellow-200">
          <UiIcon name="crown" className={icon} /> Título “{reward.title}”
        </span>
      )}
    </div>
  );
}

function describeReward(reward: AchievementReward): string {
  return [
    reward.pilas && `+${reward.pilas.toLocaleString('pt-BR')} Pilas`,
    reward.churros && `+${reward.churros} Churros`,
    reward.xp && `+${reward.xp} XP`,
    ...STAT_KEYS.map((key) => reward.stats?.[key] && `+${reward.stats[key]} ${STAT_LABELS_PT[key]}`),
    reward.title && `título “${reward.title}”`,
  ]
    .filter(Boolean)
    .join(', ');
}
