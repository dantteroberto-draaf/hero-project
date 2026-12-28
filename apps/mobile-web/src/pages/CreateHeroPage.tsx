import type { AvatarConfig, HeroGender } from '@hero/shared';
import { UiIcon } from '../components/UiIcon';
import { useState, type FormEvent } from 'react';
import { AvatarCustomizerControls } from '../components/AvatarCustomizerControls';
import { HeroCanvas } from '../components/HeroCanvas';
import { useAuth } from '../hooks/useAuth';
import { useCreateHero } from '../hooks/useGameData';

export function CreateHeroPage() {
  const { signOut } = useAuth();
  const createHeroMutation = useCreateHero();

  const [name, setName] = useState('');
  const [title, setTitle] = useState('Terror do Boleto');
  const [activePoseId, setActivePoseId] = useState<'maos_na_cintura' | 'bracos_cruzados'>(
    'maos_na_cintura',
  );
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>({
    gender: 'masculino',
    skinTone: '#f1c27d',
    hairStyle: 'curto_classico',
    hairColor: '#1f2937',
    faceStyle: 'confiante',
    eyeStyle: 'classico',
    mouthStyle: 'sorriso',
    eyebrowStyle: 'normal',
    faceShape: 'oval',
    showWeapon: true,
    suitPrimaryColor: '#f8fafc',
    suitSecondaryColor: '#38bdf8',
  });

  const currentGender: HeroGender = avatarConfig.gender === 'feminino' ? 'feminino' : 'masculino';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createHeroMutation.mutate({
      name: name.trim(),
      title:
        title.trim() ||
        (currentGender === 'feminino'
          ? 'Heroína de Primeira Viagem'
          : 'Herói de Primeira Viagem'),
      activePoseId,
      avatarConfig,
    });
  };

  return (
    <div className="hq-halftone grid h-full w-full grid-cols-12 gap-4 p-4">
      {/* Left: Live Hero Preview */}
      <div className="hq-card col-span-5 flex min-h-0 flex-col items-center justify-between bg-gradient-to-b from-sky-200 via-sky-100 to-amber-100 p-3">
        <div className="flex w-full items-center justify-between">
          <span className="rounded border-2 border-slate-900 bg-yellow-400 px-2 py-0.5 text-[10px] xl:text-[13px] font-extrabold uppercase">
            {currentGender === 'feminino' ? 'Heroína ao Vivo' : 'Herói ao Vivo'}
          </span>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex cursor-pointer items-center gap-1 rounded border-2 border-slate-900 bg-white px-2 py-0.5 text-[10px] xl:text-[13px] font-extrabold"
          >
            <UiIcon name="logout" /> Sair
          </button>
        </div>

        <div className="flex min-h-0 flex-1 items-end justify-center py-1">
          <HeroCanvas
            poseId={activePoseId}
            avatarConfig={avatarConfig}
            visualItems={[]}
            className="h-full max-h-[430px] min-h-[240px] w-auto max-w-full"
          />
        </div>

        <div className="flex w-full gap-2">
          <button
            type="button"
            onClick={() => setActivePoseId('maos_na_cintura')}
            className={`hq-button flex-1 cursor-pointer py-1.5 text-[11px] xl:text-sm ${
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
            className={`hq-button flex-1 cursor-pointer py-1.5 text-[11px] xl:text-sm ${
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
        className="hq-card col-span-7 flex min-h-0 flex-col justify-between gap-2 overflow-y-auto bg-[#fffdf5] p-4"
      >
        <div>
          <h1 className="hq-title text-2xl leading-none text-slate-900">
            Crie {currentGender === 'feminino' ? 'sua Heroína!' : 'seu Super-Herói!'}
          </h1>
          <p className="mt-1 text-[10px] xl:text-[13px] font-bold text-slate-600">
            Você começa de <strong>pijama e descalço</strong>. Tudo pode ser alterado depois no
            Estúdio de Aparência!
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-0.5">
            <span className="text-[9px] xl:text-xs font-extrabold uppercase text-slate-700">
              {currentGender === 'feminino' ? 'Nome da Heroína' : 'Nome do Herói'}
            </span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                currentGender === 'feminino' ? 'Ex.: Capitã Boleto' : 'Ex.: Capitão Boleto'
              }
              className="w-full rounded border-2 border-slate-900 bg-white px-2.5 py-1 text-xs xl:text-sm font-bold"
            />
          </label>
          <label className="space-y-0.5">
            <span className="text-[9px] xl:text-xs font-extrabold uppercase text-slate-700">
              Título Cômico
            </span>
            <input
              type="text"
              maxLength={40}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Terror do Carnê"
              className="w-full rounded border-2 border-slate-900 bg-white px-2.5 py-1 text-xs xl:text-sm font-bold"
            />
          </label>
        </div>

        <div className="rounded border-2 border-slate-900/20 bg-amber-50/70 p-2.5">
          <AvatarCustomizerControls
            value={avatarConfig}
            onChange={setAvatarConfig}
            variant="light"
            showWeaponToggle={false}
          />
        </div>

        {createHeroMutation.isError && (
          <div className="rounded border-2 border-red-600 bg-red-100 px-3 py-1 text-xs xl:text-sm font-bold text-red-900">
            {createHeroMutation.error.message}
          </div>
        )}

        <button
          type="submit"
          disabled={createHeroMutation.isPending}
          className="hq-button flex w-full cursor-pointer items-center justify-center gap-2 bg-emerald-500 py-2 text-sm text-white disabled:opacity-60"
        >
          <UiIcon name="sparkle" />
          {createHeroMutation.isPending
            ? 'Criando...'
            : currentGender === 'feminino'
              ? 'Começar como Heroína!'
              : 'Começar a Aventura!'}
        </button>
      </form>
    </div>
  );
}
