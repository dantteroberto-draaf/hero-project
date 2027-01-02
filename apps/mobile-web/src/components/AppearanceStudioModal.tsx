import {
  HERO_COMIC_TITLES,
  type AvatarConfig,
  type HeroInventoryItem,
} from '@hero/shared';
import { UiIcon } from './UiIcon';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  useAchievements,
  useHeroPoses,
  useSelectPose,
  useUnlockHeroPose,
  useUpdateHeroAppearance,
} from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';
import { AvatarCustomizerControls } from './AvatarCustomizerControls';
import { HeroCanvas } from './HeroCanvas';

interface AppearanceStudioModalProps {
  heroData: FullHeroPayload;
  visualItems: readonly HeroInventoryItem[];
  onClose: () => void;
}

export function AppearanceStudioModal({
  heroData,
  visualItems,
  onClose,
}: AppearanceStudioModalProps) {
  const { data: posesData } = useHeroPoses();
  const unlockedTitles = useAchievements().data?.unlockedTitles ?? [];
  const updateAppearance = useUpdateHeroAppearance();
  const unlockPose = useUnlockHeroPose();
  const selectPose = useSelectPose();

  const [tab, setTab] = useState<'visual' | 'poses'>('visual');
  const [title, setTitle] = useState(heroData.hero.title);
  const [bio, setBio] = useState(heroData.hero.bio);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>({
    ...heroData.hero.avatarConfig,
    gender: heroData.hero.avatarConfig.gender === 'feminino' ? 'feminino' : 'masculino',
    showWeapon: heroData.hero.avatarConfig.showWeapon !== false,
  });
  const [previewPoseId, setPreviewPoseId] = useState(heroData.hero.activePoseId);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSaveAppearance = () => {
    setFeedback(null);
    updateAppearance.mutate(
      {
        title: title.trim() || heroData.hero.title,
        bio: bio.trim(),
        avatarConfig,
      },
      {
        onSuccess: () =>
          setFeedback({ type: 'ok', text: 'Aparência e bio atualizadas com sucesso!' }),
        onError: (err) => setFeedback({ type: 'err', text: err.message }),
      },
    );
  };

  // Portal: a página fica numa camada abaixo da HUD, que cobriria o modal
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="hq-card flex h-[88%] max-h-[620px] w-full max-w-4xl flex-col overflow-hidden !bg-slate-950/95 text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b-[3px] border-slate-950 bg-sky-400 px-4 py-2.5 text-slate-950">
          <div className="flex items-center gap-2">
            <UiIcon name="palette" className="h-8 w-8" />
            <h2 className="hq-title text-2xl leading-none">Estúdio de Aparência & Poses</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="hud-sprite-button flex h-8 w-8 items-center justify-center"
          >
            <UiIcon name="close" className="h-8 w-8" />
          </button>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-12 gap-0 overflow-hidden">
          {/* Live Preview */}
          <div className="col-span-5 flex min-h-0 flex-col items-center justify-between border-r-2 border-white/10 bg-gradient-to-b from-sky-900/50 via-slate-900/80 to-slate-950 p-3">
            <div className="text-center">
              <div className="hq-title text-2xl leading-none text-yellow-300">
                {heroData.hero.name}
              </div>
              <div className="mt-0.5 text-[11px] xl:text-sm font-bold text-sky-200">{title || heroData.hero.title}</div>
            </div>

            <div className="flex min-h-0 flex-1 items-end justify-center py-1">
              <HeroCanvas
                poseId={previewPoseId}
                avatarConfig={avatarConfig}
                visualItems={visualItems}
                className="h-full max-h-[380px] min-h-[220px] w-auto max-w-full"
              />
            </div>

            <div className="w-full rounded-lg border border-white/15 bg-slate-950/75 px-3 py-1.5 text-center text-[10px] xl:text-[13px] italic text-slate-300">
              {bio.trim() ? `"${bio.trim()}"` : 'Sem descrição ainda — escreva sua bio ao lado!'}
            </div>
          </div>

          {/* Controls */}
          <div className="col-span-7 flex min-h-0 flex-col">
            <div className="flex gap-1.5 border-b border-white/10 bg-slate-900/80 px-4 py-2">
              <button
                type="button"
                onClick={() => {
                  setTab('visual');
                  setFeedback(null);
                }}
                className={`hq-button cursor-pointer px-4 py-1 text-xs xl:text-sm ${
                  tab === 'visual' ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-white'
                }`}
              >
                Visual & Bio
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('poses');
                  setFeedback(null);
                }}
                className={`hq-button flex cursor-pointer items-center gap-1 px-4 py-1 text-xs xl:text-sm ${
                  tab === 'poses' ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-white'
                }`}
              >
                <UiIcon name="sparkle" />
                Poses ({heroData.unlockedPoseIds.length}/{posesData?.poses.length ?? 5})
              </button>
            </div>

            {feedback && (
              <div
                className={`mx-4 mt-2 rounded-lg border px-3 py-1.5 text-xs xl:text-sm font-bold ${
                  feedback.type === 'ok'
                    ? 'border-emerald-400 bg-emerald-950/80 text-emerald-200'
                    : 'border-rose-400 bg-rose-950/80 text-rose-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {tab === 'visual' ? (
                <div className="space-y-3">
                  <AvatarCustomizerControls
                    value={avatarConfig}
                    onChange={setAvatarConfig}
                    variant="dark"
                    showWeaponToggle
                  />

                  {/* Title */}
                  <div className="space-y-1 border-t border-white/10 pt-2">
                    <span className="text-[10px] xl:text-[13px] font-extrabold uppercase text-slate-300">
                      Título Cômico
                    </span>
                    <input
                      type="text"
                      maxLength={40}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full rounded border-2 border-slate-700 bg-slate-900 px-3 py-1.5 text-xs xl:text-sm font-bold text-white focus:border-yellow-400 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {unlockedTitles.map((exclusive) => (
                        <button
                          key={exclusive}
                          type="button"
                          title="Título de conquista"
                          onClick={() => setTitle(exclusive)}
                          className="flex cursor-pointer items-center gap-1 rounded border border-yellow-400 bg-yellow-400/20 px-1.5 py-0.5 text-[9px] font-bold text-yellow-200 hover:bg-yellow-400/35 xl:text-xs"
                        >
                          <UiIcon name="medal" className="h-4 w-4" />
                          {exclusive}
                        </button>
                      ))}
                      {HERO_COMIC_TITLES.slice(0, 6).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setTitle(preset)}
                          className="cursor-pointer rounded border border-white/15 bg-slate-800/80 px-1.5 py-0.5 text-[9px] xl:text-xs font-bold text-slate-300 hover:bg-slate-700"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bio */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] xl:text-[13px] font-extrabold uppercase text-slate-300">
                        Descrição / Bio do Herói
                      </span>
                      <span className="text-[9px] xl:text-xs font-bold text-slate-400">
                        {bio.length}/160
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      maxLength={160}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Conte sua história heroica para quem visitar sua base..."
                      className="w-full resize-none rounded border-2 border-slate-700 bg-slate-900 px-3 py-1.5 text-xs xl:text-sm font-semibold text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={updateAppearance.isPending}
                    onClick={handleSaveAppearance}
                    className="hq-button flex w-full cursor-pointer items-center justify-center gap-2 bg-emerald-500 py-2 text-xs xl:text-sm text-slate-950"
                  >
                    <UiIcon name="save" />
                    {updateAppearance.isPending ? 'Salvando...' : 'Salvar Aparência'}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Variation Toggle: Armed vs Unarmed */}
                  <div className="flex items-center justify-between rounded border border-white/15 bg-slate-900/90 px-3 py-2">
                    <span className="text-[10px] xl:text-[13px] font-extrabold uppercase text-sky-300">
                      Variação da Pose
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextShow = avatarConfig.showWeapon === false;
                        const nextCfg = { ...avatarConfig, showWeapon: nextShow };
                        setAvatarConfig(nextCfg);
                        updateAppearance.mutate({ avatarConfig: nextCfg });
                      }}
                      className={`hq-button flex cursor-pointer items-center gap-1.5 px-3 py-1 text-[10px] xl:text-[13px] ${
                        avatarConfig.showWeapon !== false
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-700 text-white'
                      }`}
                    >
                      <UiIcon name="sword" />
                      {avatarConfig.showWeapon !== false ? 'Com Arma' : 'Sem Arma'}
                    </button>
                  </div>

                  {(posesData?.poses ?? []).map((pose) => {
                    const isPreview = previewPoseId === pose.id;
                    return (
                      <div
                        key={pose.id}
                        onClick={() => setPreviewPoseId(pose.id)}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 p-3 transition-colors ${
                          isPreview
                            ? 'border-yellow-300 bg-slate-800'
                            : 'border-white/15 bg-slate-900/80 hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs xl:text-sm font-extrabold text-yellow-300">
                              {pose.name}
                            </span>
                            {pose.isActive && (
                              <span className="flex items-center gap-0.5 rounded bg-emerald-500/25 px-1.5 py-0.5 text-[9px] xl:text-xs font-black text-emerald-300">
                                <UiIcon name="check" /> Equipada
                              </span>
                            )}
                            {!pose.unlocked && (
                              <UiIcon name="lock" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[10px] xl:text-[13px] font-semibold text-slate-300">
                            {pose.description}
                          </p>
                        </div>

                        <div className="shrink-0">
                          {pose.unlocked ? (
                            pose.isActive ? (
                              <span className="rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-3 py-1 text-[10px] xl:text-[13px] font-black text-emerald-300">
                                Ativa
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={selectPose.isPending}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFeedback(null);
                                  selectPose.mutate(pose.id, {
                                    onSuccess: () =>
                                      setFeedback({
                                        type: 'ok',
                                        text: `Pose "${pose.name}" equipada!`,
                                      }),
                                    onError: (err) =>
                                      setFeedback({ type: 'err', text: err.message }),
                                  });
                                }}
                                className="hq-button cursor-pointer bg-sky-500 px-3 py-1 text-[10px] xl:text-[13px] text-white"
                              >
                                Equipar
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              disabled={unlockPose.isPending}
                              onClick={(e) => {
                                e.stopPropagation();
                                setFeedback(null);
                                unlockPose.mutate(
                                  { poseId: pose.id, autoEquip: true },
                                  {
                                    onSuccess: () => {
                                      setPreviewPoseId(pose.id);
                                      setFeedback({
                                        type: 'ok',
                                        text: `Pose "${pose.name}" desbloqueada e equipada!`,
                                      });
                                    },
                                    onError: (err) =>
                                      setFeedback({ type: 'err', text: err.message }),
                                  },
                                );
                              }}
                              className="hq-button flex cursor-pointer items-center gap-1 bg-yellow-400 px-3 py-1 text-[10px] xl:text-[13px] text-slate-950"
                            >
                              {pose.costPilas > 0 ? (
                                <>
                                  <UiIcon name="coin" /> {pose.costPilas}
                                </>
                              ) : (
                                <>
                                  <UiIcon name="churro" /> {pose.costChurros}
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
