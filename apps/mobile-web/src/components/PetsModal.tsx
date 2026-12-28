import { PET_NICKNAME_MAX, STAT_KEYS, STAT_LABELS_PT } from '@hero/shared';
import { useState } from 'react';
import { useAdoptPet, useEquipPet, usePets, useRenamePet } from '../hooks/useGameData';
import type { PetEntry } from '../services/api';
import { ModalShell } from './ModalShell';
import { PetSprite } from './PetSprite';
import { ResourcePixelIcon } from './ResourcePixelIcon';
import { StatPixelIcon } from './StatPixelIcon';
import { UiIcon } from './UiIcon';

export function PetsModal({ onClose }: { onClose: () => void }) {
  const { data, isError, refetch } = usePets();
  const adopt = useAdoptPet();
  const equip = useEquipPet();
  const rename = useRenamePet();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selected =
    data?.pets.find((p) => p.template.id === selectedId) ??
    data?.pets.find((p) => p.owned?.isEquipped) ??
    data?.pets[0];
  const busy = adopt.isPending || equip.isPending || rename.isPending;
  const onError = (e: Error) => setError(e.message);

  return (
    <ModalShell title="Acompanhantes" icon="heart" headerClass="bg-emerald-400" onClose={onClose}>
      {isError ? (
        <div className="space-y-2 p-10 text-center text-sm font-bold">
          <p>Os bichos se esconderam. Não deu para carregar.</p>
          <button type="button" onClick={() => void refetch()} className="hq-button cursor-pointer bg-sky-400 px-3 py-1 text-slate-950">
            Tentar de novo
          </button>
        </div>
      ) : !data || !selected ? (
        <p className="p-10 text-center text-sm font-bold text-slate-300">Chamando os bichos...</p>
      ) : (
        <div className="min-h-0 overflow-y-auto">
          {!data.unlocked && (
            <div className="flex items-center gap-3 border-b-2 border-slate-950 bg-amber-300 px-4 py-2 text-slate-950">
              <UiIcon name="lock" className="h-8 w-8" />
              <p className="text-sm font-extrabold xl:text-lg">
                Desbloqueia no Nível {data.unlockLevel}. Por enquanto, dá para ir escolhendo o favorito.
              </p>
            </div>
          )}

          <div className="grid grid-cols-12 gap-4 p-4">
            <div className="col-span-7 grid grid-cols-3 content-start gap-2" role="listbox" aria-label="Acompanhantes">
              {data.pets.map((pet) => (
                <button
                  key={pet.template.id}
                  type="button"
                  role="option"
                  aria-selected={pet === selected}
                  onClick={() => {
                    setSelectedId(pet.template.id);
                    setError(null);
                  }}
                  className={`relative flex cursor-pointer flex-col items-center rounded-lg border-2 px-1 pb-2 pt-1 text-center ${
                    pet === selected ? 'border-yellow-300 bg-slate-700' : 'border-white/15 bg-slate-800/80 hover:bg-slate-700/70'
                  }`}
                >
                  <PetSprite
                    assetKey={pet.template.assetKey}
                    name={pet.template.name}
                    className={`h-24 w-24 xl:h-32 xl:w-32 ${pet.owned ? '' : 'opacity-60 grayscale-[40%]'}`}
                  />
                  <span className="text-[11px] font-extrabold leading-tight xl:text-sm">
                    {pet.owned?.nickname ?? pet.template.name}
                  </span>
                  {pet.owned?.isEquipped && (
                    <span className="absolute right-1 top-1 rounded bg-emerald-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                      Com você
                    </span>
                  )}
                </button>
              ))}
            </div>

            <PetDetails
              key={selected.template.id + (selected.owned?.nickname ?? '')}
              pet={selected}
              unlocked={data.unlocked}
              pilas={data.pilas}
              busy={busy}
              error={error}
              onAdopt={() => {
                setError(null);
                adopt.mutate(selected.template.id, { onError });
              }}
              onEquip={(petId) => {
                setError(null);
                equip.mutate(petId, { onError });
              }}
              onRename={(petId, nickname) => {
                setError(null);
                rename.mutate({ petId, nickname }, { onError });
              }}
            />
          </div>
        </div>
      )}
    </ModalShell>
  );
}

interface PetDetailsProps {
  pet: PetEntry;
  unlocked: boolean;
  pilas: number;
  busy: boolean;
  error: string | null;
  onAdopt: () => void;
  onEquip: (petId: string | null) => void;
  onRename: (petId: string, nickname: string) => void;
}

function PetDetails({ pet, unlocked, pilas, busy, error, onAdopt, onEquip, onRename }: PetDetailsProps) {
  const { template, owned, effect, bonusStats } = pet;
  const [nickname, setNickname] = useState(owned?.nickname ?? '');
  const canPay = pilas >= template.costPilas;

  return (
    <section className="col-span-5 flex flex-col gap-3">
      <div>
        <h3 className="hq-title text-lg leading-tight text-yellow-300 xl:text-2xl">{template.name}</h3>
        <p className="mt-1 text-xs font-semibold text-slate-200 xl:text-base">{template.description}</p>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {STAT_KEYS.map((key) => (
          <div key={key} title={STAT_LABELS_PT[key]} className="flex items-center gap-2 rounded bg-slate-800 px-2 py-1">
            <StatPixelIcon stat={key} className="h-7 w-7 xl:h-9 xl:w-9" />
            <span className="hud-value text-base text-white xl:text-xl">+{bonusStats[key]}</span>
          </div>
        ))}
      </div>

      <div className="rounded border-2 border-purple-400/70 bg-purple-950/70 px-3 py-2">
        <div className="text-sm font-extrabold text-purple-200 xl:text-base">{effect.name}</div>
        <p className="text-xs font-semibold text-slate-200 xl:text-sm">{effect.description}</p>
      </div>

      {owned && unlocked && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onRename(owned.id, nickname.trim());
          }}
        >
          <input
            value={nickname}
            maxLength={PET_NICKNAME_MAX}
            onChange={(e) => setNickname(e.target.value)}
            aria-label="Apelido"
            placeholder="Dê um apelido"
            className="min-w-0 flex-1 rounded border-2 border-slate-600 bg-slate-900 px-2 py-1 text-sm font-bold text-white focus:border-yellow-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || nickname.trim() === (owned.nickname ?? '')}
            className="hq-button cursor-pointer bg-sky-400 px-3 py-1 text-xs text-slate-950 disabled:cursor-not-allowed disabled:opacity-45 xl:text-sm"
          >
            Salvar
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="rounded border-2 border-red-400 bg-red-950 px-2 py-1 text-xs font-bold text-red-100 xl:text-sm">
          {error}
        </p>
      )}

      <div className="mt-auto">
        {owned ? (
          <button
            type="button"
            disabled={busy || !unlocked}
            onClick={() => onEquip(owned.isEquipped ? null : owned.id)}
            className={`hq-button w-full cursor-pointer py-2 text-sm disabled:opacity-60 xl:text-lg ${
              owned.isEquipped ? 'bg-slate-600 text-white' : 'bg-emerald-500 text-white'
            }`}
          >
            {owned.isEquipped ? 'Deixar em casa' : 'Levar comigo'}
          </button>
        ) : (
          <button
            type="button"
            disabled={busy || !unlocked || !canPay}
            onClick={onAdopt}
            className="hq-button flex w-full cursor-pointer items-center justify-center gap-2 bg-yellow-400 py-1.5 text-sm text-slate-950 disabled:cursor-not-allowed disabled:opacity-60 xl:text-lg"
          >
            {unlocked ? 'Adotar por' : 'Adoção:'}
            <ResourcePixelIcon kind="pilas" className="h-8 w-8" />
            {template.costPilas.toLocaleString('pt-BR')}
          </button>
        )}
        {!owned && unlocked && !canPay && (
          <p className="mt-1 text-center text-xs font-bold text-amber-200 xl:text-sm">
            Faltam {(template.costPilas - pilas).toLocaleString('pt-BR')} Pilas.
          </p>
        )}
      </div>
    </section>
  );
}
