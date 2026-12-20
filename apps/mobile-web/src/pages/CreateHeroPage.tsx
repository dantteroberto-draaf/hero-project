import type { AvatarConfig } from '@hero/shared';
import { LogOut, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { HeroCanvas } from '../components/HeroCanvas';
import { useAuth } from '../hooks/useAuth';
import { useCreateHero } from '../hooks/useGameData';

const SKIN_TONES = ['#f9d5b2', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'] as const;
const HAIR_COLORS = ['#1f2937', '#7c2d12', '#d97706', '#dc2626', '#2563eb'] as const;
const SUIT_COLORS = ['#2563eb', '#dc2626', '#16a34a', '#7c3aed', '#0f172a'] as const;
const ACCENT_COLORS = ['#facc15', '#38bdf8', '#fb7185', '#4ade80', '#ffffff'] as const;
const HAIR_STYLES = [
  { id: 'curto_classico', label: 'Clássico' },
  { id: 'espetado', label: 'Espetado' },
  { id: 'black_power', label: 'Black Power' },
] as const;

export function CreateHeroPage() {
  const { signOut } = useAuth();
  const createHeroMutation = useCreateHero();

  const [name, setName] = useState('');
  const [title, setTitle] = useState('Terror do Boleto');
  const [activePoseId, setActivePoseId] = useState<'maos_na_cintura' | 'bracos_cruzados'>(
    'maos_na_cintura',
  );
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>({
    skinTone: '#f1c27d',
    hairStyle: 'curto_classico',
    hairColor: '#1f2937',
    faceStyle: 'confiante',
    suitPrimaryColor: '#2563eb',
    suitSecondaryColor: '#facc15',
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createHeroMutation.mutate({
      name: name.trim(),
      title: title.trim() || 'Herói de Primeira Viagem',
      activePoseId,
      avatarConfig,
    });
  };

  return (
    <div className="hq-halftone grid h-full w-full grid-cols-12 gap-4 p-4">
      {/* Left: Live Hero Preview */}
      <div className="hq-card col-span-5 flex flex-col items-center justify-between bg-gradient-to-b from-sky-200 via-sky-100 to-amber-100 p-4">
        <div className="flex w-full items-center justify-between">
          <span className="rounded-md border-2 border-slate-900 bg-yellow-400 px-2 py-0.5 text-[10px] font-extrabold uppercase">
            Preview ao Vivo
          </span>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex cursor-pointer items-center gap-1 rounded-md border-2 border-slate-900 bg-white px-2 py-0.5 text-[10px] font-extrabold"
          >
            <LogOut className="h-3 w-3" /> Sair
          </button>
        </div>

        <HeroCanvas
          poseId={activePoseId}
          avatarConfig={avatarConfig}
          visualItems={[]}
          className="h-56 w-48"
        />

        <div className="flex w-full gap-2">
          <button
            type="button"
            onClick={() => setActivePoseId('maos_na_cintura')}
            className={`hq-button flex-1 cursor-pointer py-1.5 text-[11px] ${
              activePoseId === 'maos_na_cintura'
                ? 'bg-yellow-400 text-slate-950'
                : 'bg-white text-slate-700'
            }`}
          >
            Mãos na Cintura
          </button>
          <button
            type="button"
            onClick={() => setActivePoseId('bracos_cruzados')}
            className={`hq-button flex-1 cursor-pointer py-1.5 text-[11px] ${
              activePoseId === 'bracos_cruzados'
                ? 'bg-yellow-400 text-slate-950'
                : 'bg-white text-slate-700'
            }`}
          >
            Braços Cruzados
          </button>
        </div>
      </div>

      {/* Right: Creation Form */}
      <form
        onSubmit={handleSubmit}
        className="hq-card col-span-7 flex flex-col justify-between gap-2.5 overflow-y-auto bg-[#fffdf5] p-4"
      >
        <div>
          <h1 className="hq-title text-3xl leading-none text-slate-900">Crie seu Super-Herói!</h1>
          <p className="text-[11px] font-bold text-slate-600">
            Você já começa com 2 poses e 2 equipamentos iniciais (Regata Canelada + Chinelo).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase text-slate-700">
              Nome do Herói
            </span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Capitão Boleto"
              className="w-full rounded-lg border-2 border-slate-900 bg-white px-2.5 py-1.5 text-xs font-bold"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase text-slate-700">
              Título Cômico
            </span>
            <input
              type="text"
              maxLength={40}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Terror do Carnê"
              className="w-full rounded-lg border-2 border-slate-900 bg-white px-2.5 py-1.5 text-xs font-bold"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <ColorRow
            label="Tom de Pele"
            colors={SKIN_TONES}
            selected={avatarConfig.skinTone}
            onSelect={(skinTone) => setAvatarConfig((c) => ({ ...c, skinTone }))}
          />
          <ColorRow
            label="Cor do Cabelo"
            colors={HAIR_COLORS}
            selected={avatarConfig.hairColor}
            onSelect={(hairColor) => setAvatarConfig((c) => ({ ...c, hairColor }))}
          />
          <ColorRow
            label="Cor do Uniforme"
            colors={SUIT_COLORS}
            selected={avatarConfig.suitPrimaryColor}
            onSelect={(suitPrimaryColor) => setAvatarConfig((c) => ({ ...c, suitPrimaryColor }))}
          />
          <ColorRow
            label="Cor Secundária"
            colors={ACCENT_COLORS}
            selected={avatarConfig.suitSecondaryColor}
            onSelect={(suitSecondaryColor) =>
              setAvatarConfig((c) => ({ ...c, suitSecondaryColor }))
            }
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] font-extrabold uppercase text-slate-700">Cabelo:</span>
          {HAIR_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => setAvatarConfig((c) => ({ ...c, hairStyle: style.id }))}
              className={`cursor-pointer rounded-md border-2 border-slate-900 px-2.5 py-1 text-[10px] font-extrabold ${
                avatarConfig.hairStyle === style.id ? 'bg-yellow-300' : 'bg-white'
              }`}
            >
              {style.label}
            </button>
          ))}
        </div>

        {createHeroMutation.isError && (
          <div className="rounded-lg border-2 border-red-600 bg-red-100 px-3 py-1.5 text-xs font-bold text-red-900">
            {createHeroMutation.error.message}
          </div>
        )}

        <button
          type="submit"
          disabled={createHeroMutation.isPending}
          className="hq-button flex w-full cursor-pointer items-center justify-center gap-2 bg-emerald-500 py-2.5 text-sm text-white disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {createHeroMutation.isPending ? 'Criando Herói...' : 'Começar a Aventura!'}
        </button>
      </form>
    </div>
  );
}

function ColorRow({
  label,
  colors,
  selected,
  onSelect,
}: {
  label: string;
  colors: readonly string[];
  selected: string;
  onSelect: (color: string) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="text-[10px] font-extrabold uppercase text-slate-700">{label}</div>
      <div className="flex gap-1.5">
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onSelect(color)}
            aria-label={`${label} ${color}`}
            className={`h-6 w-6 cursor-pointer rounded-full border-2 ${
              selected === color
                ? 'scale-110 border-slate-950 ring-2 ring-yellow-400'
                : 'border-slate-700'
            }`}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </div>
  );
}
