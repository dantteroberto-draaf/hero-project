import {
  AVATAR_EYEBROW_STYLES,
  AVATAR_EYE_STYLES,
  AVATAR_FACE_SHAPES,
  AVATAR_HAIR_COLORS,
  AVATAR_HAIR_STYLES,
  AVATAR_MOUTH_STYLES,
  AVATAR_NOSE_STYLES,
  type AvatarConfig,
  type HeroGender,
} from '@hero/shared';
import { UiIcon } from './UiIcon';
import { useState } from 'react';

const SKIN_TONES = ['#f9d5b2', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'] as const;
const PAJAMA_TOP_COLORS = ['#f8fafc', '#fef08a', '#bae6fd', '#fecdd3', '#cbd5e1'] as const;
const PAJAMA_SHORT_COLORS = ['#38bdf8', '#fb7185', '#4ade80', '#a78bfa', '#1e293b'] as const;

type CustomizerTab = 'rosto' | 'cabelo' | 'pijama';

interface AvatarCustomizerControlsProps {
  value: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
  variant?: 'light' | 'dark';
  showWeaponToggle?: boolean;
}

export function AvatarCustomizerControls({
  value,
  onChange,
  variant = 'dark',
  showWeaponToggle = true,
}: AvatarCustomizerControlsProps) {
  const [tab, setTab] = useState<CustomizerTab>('rosto');
  const isLight = variant === 'light';
  const currentGender: HeroGender = value.gender === 'feminino' ? 'feminino' : 'masculino';

  const labelCls = isLight
    ? 'text-[9px] xl:text-xs font-extrabold uppercase text-slate-700'
    : 'text-[9px] xl:text-xs font-extrabold uppercase text-slate-300';

  const pillCls = (active: boolean) =>
    active
      ? 'border-yellow-400 bg-yellow-400 text-slate-950'
      : isLight
        ? 'border-slate-800 bg-white text-slate-800 hover:bg-amber-50'
        : 'border-white/20 bg-slate-800 text-slate-200 hover:bg-slate-700';

  const classicHairs = AVATAR_HAIR_STYLES.filter((h) => h.category === 'classic');
  const animeHairs = AVATAR_HAIR_STYLES.filter((h) => h.category === 'anime');

  const patch = (partial: Partial<AvatarConfig>) => {
    onChange({ ...value, ...partial });
  };

  return (
    <div className="space-y-2">
      {/* Sub-tabs */}
      <div className="grid grid-cols-3 gap-1">
        {(
          [
            { id: 'rosto', label: 'Corpo & Rosto' },
            { id: 'cabelo', label: `Cabelos (${AVATAR_HAIR_STYLES.length})` },
            { id: 'pijama', label: 'Pijama & Arma' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded border-2 px-1.5 py-1 text-[10px] xl:text-[13px] font-extrabold transition-colors ${
              tab === t.id
                ? 'border-slate-950 bg-sky-400 text-slate-950'
                : isLight
                  ? 'border-slate-800 bg-slate-100 text-slate-700'
                  : 'border-white/15 bg-slate-800/80 text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'rosto' && (
        <div className="space-y-2">
          {/* Gender + Skin */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <div className={labelCls}>Corpo Base</div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => patch({ gender: 'masculino' })}
                  className={`flex cursor-pointer items-center justify-center gap-1 rounded border-2 py-1 text-[10px] xl:text-[13px] font-extrabold ${
                    currentGender === 'masculino'
                      ? 'border-slate-950 bg-sky-500 text-white'
                      : pillCls(false)
                  }`}
                >
                  <UiIcon name="user" /> Herói
                </button>
                <button
                  type="button"
                  onClick={() => patch({ gender: 'feminino' })}
                  className={`flex cursor-pointer items-center justify-center gap-1 rounded border-2 py-1 text-[10px] xl:text-[13px] font-extrabold ${
                    currentGender === 'feminino'
                      ? 'border-slate-950 bg-pink-500 text-white'
                      : pillCls(false)
                  }`}
                >
                  <UiIcon name="userFem" /> Heroína
                </button>
              </div>
            </div>
            <ColorRow
              label="Tom de Pele"
              labelCls={labelCls}
              colors={SKIN_TONES}
              selected={value.skinTone}
              onSelect={(skinTone) => patch({ skinTone })}
              isLight={isLight}
            />
          </div>

          {/* Face Shape */}
          <OptionRow
            label="Formato do Rosto"
            labelCls={labelCls}
            options={AVATAR_FACE_SHAPES}
            selected={value.faceShape ?? 'oval'}
            onSelect={(faceShape) => patch({ faceShape })}
            pillCls={pillCls}
          />

          {/* Eyes */}
          <OptionRow
            label="Olhos"
            labelCls={labelCls}
            options={AVATAR_EYE_STYLES}
            selected={value.eyeStyle ?? 'classico'}
            onSelect={(eyeStyle) => patch({ eyeStyle })}
            pillCls={pillCls}
          />

          {/* Eyebrows */}
          <OptionRow
            label="Sobrancelhas"
            labelCls={labelCls}
            options={AVATAR_EYEBROW_STYLES}
            selected={value.eyebrowStyle ?? 'normal'}
            onSelect={(eyebrowStyle) => patch({ eyebrowStyle })}
            pillCls={pillCls}
          />

          {/* Nose */}
          <OptionRow
            label="Nariz"
            labelCls={labelCls}
            options={AVATAR_NOSE_STYLES}
            selected={value.noseStyle ?? 'classico'}
            onSelect={(noseStyle) => patch({ noseStyle })}
            pillCls={pillCls}
          />

          {/* Mouth */}
          <OptionRow
            label="Boca"
            labelCls={labelCls}
            options={AVATAR_MOUTH_STYLES}
            selected={value.mouthStyle ?? 'sorriso'}
            onSelect={(mouthStyle) => patch({ mouthStyle })}
            pillCls={pillCls}
          />
        </div>
      )}

      {tab === 'cabelo' && (
        <div className="space-y-2">
          <ColorRow
            label="Cor do Cabelo"
            labelCls={labelCls}
            colors={AVATAR_HAIR_COLORS}
            selected={value.hairColor}
            onSelect={(hairColor) => patch({ hairColor })}
            isLight={isLight}
          />

          <div className="space-y-1">
            <div className={labelCls}>Clássicos</div>
            <div className="flex flex-wrap gap-1">
              {classicHairs.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => patch({ hairStyle: h.id })}
                  className={`cursor-pointer rounded border-2 px-2 py-0.5 text-[10px] xl:text-[13px] font-extrabold ${pillCls(
                    value.hairStyle === h.id,
                  )}`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className={`${labelCls} flex items-center gap-1`}>
              <span className="rounded bg-rose-500 px-1 text-[8px] xl:text-[11px] font-black text-white">
                ANIME
              </span>
              Inspirados em Animes
            </div>
            <div className="flex flex-wrap gap-1">
              {animeHairs.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => patch({ hairStyle: h.id })}
                  className={`cursor-pointer rounded border-2 px-2 py-0.5 text-[10px] xl:text-[13px] font-extrabold ${pillCls(
                    value.hairStyle === h.id,
                  )}`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'pijama' && (
        <div className="space-y-2.5">
          <ColorRow
            label="Cor da Regata (Pijama)"
            labelCls={labelCls}
            colors={PAJAMA_TOP_COLORS}
            selected={value.suitPrimaryColor}
            onSelect={(suitPrimaryColor) => patch({ suitPrimaryColor })}
            isLight={isLight}
          />
          <ColorRow
            label="Cor do Short (Pijama)"
            labelCls={labelCls}
            colors={PAJAMA_SHORT_COLORS}
            selected={value.suitSecondaryColor}
            onSelect={(suitSecondaryColor) => patch({ suitSecondaryColor })}
            isLight={isLight}
          />
          {showWeaponToggle && (
            <div className="space-y-1">
              <div className={labelCls}>Exibição da Arma na Pose</div>
              <button
                type="button"
                onClick={() => patch({ showWeapon: value.showWeapon === false ? true : false })}
                className={`flex cursor-pointer items-center gap-1.5 rounded border-2 px-3 py-1.5 text-[10px] xl:text-[13px] font-extrabold ${
                  value.showWeapon !== false
                    ? 'border-slate-950 bg-emerald-400 text-slate-950'
                    : pillCls(false)
                }`}
              >
                <UiIcon name="sword" />
                {value.showWeapon !== false
                  ? 'Arma visível na pose (1 ou 2 mãos)'
                  : 'Arma oculta na pose (sem arma)'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function OptionRow<T extends string>({
  label,
  labelCls,
  options,
  selected,
  onSelect,
  pillCls,
}: {
  label: string;
  labelCls: string;
  options: readonly { id: T; label: string }[];
  selected: T;
  onSelect: (id: T) => void;
  pillCls: (active: boolean) => string;
}) {
  return (
    <div className="space-y-0.5">
      <div className={labelCls}>{label}</div>
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onSelect(opt.id)}
            className={`cursor-pointer rounded border-2 px-2 py-0.5 text-[9px] xl:text-xs font-extrabold ${pillCls(
              selected === opt.id,
            )}`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorRow({
  label,
  labelCls,
  colors,
  selected,
  onSelect,
  isLight,
}: {
  label: string;
  labelCls: string;
  colors: readonly string[];
  selected: string;
  onSelect: (color: string) => void;
  isLight: boolean;
}) {
  return (
    <div className="space-y-0.5">
      <div className={labelCls}>{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onSelect(c)}
            aria-label={`${label} ${c}`}
            className={`h-5 w-5 cursor-pointer rounded-full border-2 ${
              selected === c
                ? isLight
                  ? 'scale-110 border-slate-950 ring-2 ring-yellow-400'
                  : 'scale-110 border-white ring-2 ring-yellow-400'
                : 'border-slate-600'
            }`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  );
}
