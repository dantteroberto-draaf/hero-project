import {
  BOOSTER_LABELS_PT,
  BOOSTER_TYPES,
  PET_UNLOCK_LEVEL,
  type HeroInventoryItem,
} from '@hero/shared';
import { UiIcon } from '../components/UiIcon';
import { useEffect, useState } from 'react';
import { BoosterArtwork } from '../assets/boosters/boosterSprites';
import { AppearanceStudioModal } from '../components/AppearanceStudioModal';
import { ComicCoverModal } from '../components/ComicCoverModal';
import { resolveVisualItems } from '../components/HeroCanvas';
import { HeroCenterStage } from '../components/HeroCenterStage';
import { ItemArtwork } from '../components/ItemGlyph';
import { PetsModal } from '../components/PetsModal';
import {
  useEquipItem,
  useInventory,
  useSetTransmog,
  useUnequipItem,
  useUpdateHeroAppearance,
} from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';

interface HeroPageProps {
  heroData: FullHeroPayload;
}

export function HeroPage({ heroData }: HeroPageProps) {
  const { data: invData } = useInventory();
  const equipItem = useEquipItem();
  const unequipItem = useUnequipItem();
  const setTransmog = useSetTransmog();
  const updateAppearance = useUpdateHeroAppearance();

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [bioDraft, setBioDraft] = useState(heroData.hero.bio ?? '');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const [petsOpen, setPetsOpen] = useState(false);

  useEffect(() => {
    setBioDraft(heroData.hero.bio ?? '');
  }, [heroData.hero.bio]);

  const items = invData?.items ?? heroData.equippedItems;
  const visualItems = resolveVisualItems(items);
  // Só exibe a barra rápida de item quando o jogador explicitamente clicar em algum item!
  const selectedItem: HeroInventoryItem | null = selectedItemId
    ? items.find((i) => i.id === selectedItemId) ?? null
    : null;

  const bioDirty = bioDraft.trim() !== (heroData.hero.bio ?? '').trim();

  const handleSaveBio = () => {
    setFeedback(null);
    updateAppearance.mutate(
      { bio: bioDraft.trim() },
      {
        onSuccess: () => setFeedback({ type: 'ok', text: 'Descrição salva!' }),
        onError: (err) => setFeedback({ type: 'err', text: err.message }),
      },
    );
  };

  const handleEquip = (id: string) => {
    setFeedback(null);
    equipItem.mutate(id, {
      onSuccess: () => setFeedback({ type: 'ok', text: 'Item equipado!' }),
      onError: (err) => setFeedback({ type: 'err', text: err.message }),
    });
  };

  const handleUnequip = (id: string) => {
    setFeedback(null);
    unequipItem.mutate(id, {
      onSuccess: () => setFeedback({ type: 'ok', text: 'Item movido para a Mochila!' }),
      onError: (err) => setFeedback({ type: 'err', text: err.message }),
    });
  };

  const handleTransmog = (id: string, enabled: boolean) => {
    setFeedback(null);
    setTransmog.mutate(
      { inventoryItemId: id, enabled },
      {
        onSuccess: () =>
          setFeedback({
            type: 'ok',
            text: enabled ? 'Visual (Transmog) ativado!' : 'Transmog removido.',
          }),
        onError: (err) => setFeedback({ type: 'err', text: err.message }),
      },
    );
  };

  const rightPanel = (
    <div className="flex h-full min-h-0 flex-col gap-2 low:gap-1.5 low:overflow-y-auto">
      {/* Phase 2 Identity & Viral Actions */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => setAppearanceOpen(true)}
          className="hq-button flex cursor-pointer items-center justify-center gap-1.5 bg-sky-400 py-1.5 text-[11px] low:gap-0.5 low:px-1 low:text-[9px] xl:text-sm text-slate-950"
        >
          <UiIcon name="palette" />
          Aparência
        </button>
        <button
          type="button"
          onClick={() => setCoverOpen(true)}
          className="hq-button flex cursor-pointer items-center justify-center gap-1.5 bg-yellow-400 py-1.5 text-[11px] low:gap-0.5 low:px-1 low:text-[9px] xl:text-sm text-slate-950"
        >
          <UiIcon name="comic" />
          Capa de HQ
        </button>
        <button
          type="button"
          onClick={() => setPetsOpen(true)}
          className="hq-button flex cursor-pointer items-center justify-center gap-1 bg-emerald-400 py-1.5 text-[11px] low:gap-0.5 low:px-1 low:text-[9px] xl:text-sm text-slate-950"
        >
          <UiIcon name={heroData.hero.level >= PET_UNLOCK_LEVEL ? 'heart' : 'lock'} />
          Bichos
        </button>
      </div>

      {/* Hero Summary Stats */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 p-2 text-center text-white backdrop-blur-sm">
        <div>
          <UiIcon name="heart" className="mx-auto h-4 w-4 xl:h-6 xl:w-6 xl:h-8 xl:w-8" />
          <div className="hud-value my-1 text-lg text-yellow-300 xl:text-2xl">{heroData.maxHp.toLocaleString('pt-BR')}</div>
          <div className="text-[9px] xl:text-xs font-bold text-slate-300">Vida Máx.</div>
        </div>
        <div>
          <UiIcon name="sword" className="mx-auto h-4 w-4 xl:h-6 xl:w-6 xl:h-8 xl:w-8" />
          <div className="hud-value my-1 text-lg text-yellow-300 xl:text-2xl">
            +{heroData.effectiveStats.weaponDamage}
          </div>
          <div className="text-[9px] xl:text-xs font-bold text-slate-300">Dano Arma</div>
        </div>
        <div>
          <UiIcon name="medal" className="mx-auto h-4 w-4 xl:h-6 xl:w-6 xl:h-8 xl:w-8" />
          <div className="hud-value my-1 text-lg text-yellow-300 xl:text-2xl">
            {heroData.hero.honor.toLocaleString('pt-BR')}
          </div>
          <div className="text-[9px] xl:text-xs font-bold text-slate-300">Honra</div>
        </div>
      </div>

      {/* Editable Hero Description (Bio) — estilo Hero Zero! */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 low:min-h-[190px] low:shrink-0 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-3 text-white backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <h3 className="hq-title text-sm tracking-wide text-yellow-300">Descrição do Herói</h3>
          <span className="font-mono text-[10px] xl:text-[13px] font-bold text-slate-400">
            {bioDraft.length}/160
          </span>
        </div>

        <textarea
          value={bioDraft}
          maxLength={160}
          onChange={(e) => setBioDraft(e.target.value)}
          placeholder="Escreva o que quiser sobre o seu herói... Quem visitar seu perfil vai ler isso!"
          className="min-h-0 w-full flex-1 resize-none rounded-lg border-2 border-white/15 bg-slate-900/90 p-2.5 text-xs xl:text-sm font-medium leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-yellow-300 focus:outline-none"
        />

        {feedback && (
          <div
            className={`rounded px-2 py-1 text-[10px] xl:text-[13px] font-bold ${
              feedback.type === 'ok'
                ? 'bg-emerald-500/25 text-emerald-200'
                : 'bg-red-500/25 text-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <span className="text-[9px] xl:text-xs font-bold text-slate-400">
            Passe o mouse ou toque num item p/ comparar atributos.
          </span>
          <button
            type="button"
            disabled={!bioDirty || updateAppearance.isPending}
            onClick={handleSaveBio}
            className="hq-button flex shrink-0 cursor-pointer items-center gap-1 bg-emerald-500 px-3 py-1 text-[11px] xl:text-sm text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            <UiIcon name="save" />
            {updateAppearance.isPending ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </div>

      {/* Compact 1-line Quick Item Action Bar (only shown when player clicks an item!) */}
      {selectedItem?.template && (
        <div className="flex items-center gap-1.5 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/85 px-2 py-1.5 text-white backdrop-blur-sm">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/30 bg-slate-800">
            <ItemArtwork
              assetKey={selectedItem.template.assetKey}
              slot={selectedItem.template.slot}
              className="h-6 w-6"
            />
          </div>
          <span className="min-w-0 flex-1 truncate text-[10px] xl:text-[13px] font-extrabold text-yellow-300">
            {selectedItem.template.name}
          </span>
          {selectedItem.isEquipped ? (
            <button
              type="button"
              disabled={unequipItem.isPending}
              onClick={() => handleUnequip(selectedItem.id)}
              className="hq-button shrink-0 cursor-pointer bg-slate-700 px-2 py-1 text-[10px] xl:text-[13px] text-white"
            >
              Desequipar
            </button>
          ) : (
            <button
              type="button"
              disabled={equipItem.isPending}
              onClick={() => handleEquip(selectedItem.id)}
              className="hq-button shrink-0 cursor-pointer bg-blue-600 px-2 py-1 text-[10px] xl:text-[13px] text-white"
            >
              Equipar
            </button>
          )}
          <button
            type="button"
            disabled={setTransmog.isPending}
            onClick={() => handleTransmog(selectedItem.id, !selectedItem.isTransmog)}
            className={`hq-button flex shrink-0 cursor-pointer items-center gap-0.5 px-2 py-1 text-[10px] xl:text-[13px] ${
              selectedItem.isTransmog ? 'bg-purple-600 text-white' : 'bg-yellow-300 text-slate-950'
            }`}
          >
            <UiIcon name="sparkle" />
            {selectedItem.isTransmog ? 'ON' : 'Visual'}
          </button>
          <button
            type="button"
            onClick={() => setSelectedItemId(null)}
            title="Fechar barra rápida"
            className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <UiIcon name="close" />
          </button>
        </div>
      )}

      {/* Active Boosters compact strip */}
      <div className="rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 p-2 text-white backdrop-blur-sm">
        <div className="mb-1 flex items-center gap-1 text-[10px] xl:text-[13px] font-extrabold uppercase text-yellow-300">
          <UiIcon name="zap" />
          Energéticos Ativos
        </div>
        <div className="grid grid-cols-3 gap-1">
          {BOOSTER_TYPES.map((type) => {
            const active = heroData.activeBoosters.find((b) => b.boosterType === type);
            return (
              <div
                key={type}
                className={`flex items-center gap-1 rounded-md border px-1.5 py-1 text-[9px] xl:text-xs font-extrabold ${
                  active
                    ? 'border-emerald-400 bg-emerald-950/80 text-emerald-200'
                    : 'border-white/15 bg-slate-800/70 text-slate-400'
                }`}
              >
                {active ? (
                  <BoosterArtwork
                    boosterType={type}
                    tier={active.tier}
                    className="h-7 w-7 shrink-0"
                  />
                ) : (
                  <UiIcon name="zap" className="h-4 w-4 xl:h-6 xl:w-6 shrink-0 opacity-30" />
                )}
                <div className="min-w-0 text-left leading-tight">
                  <div className="truncate">
                    {BOOSTER_LABELS_PT[type].replace('Energético de ', '')}
                  </div>
                  <div>{active ? `+${active.bonusPercent}%` : 'Vazio'}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <HeroCenterStage
        heroData={heroData}
        items={items}
        selectedItemId={selectedItem?.id ?? null}
        onSelectItem={(item) => {
          setSelectedItemId(item.id);
          setFeedback(null);
        }}
        onFeedback={(msg) => setFeedback(msg)}
        rightPanel={rightPanel}
      />

      {appearanceOpen && (
        <AppearanceStudioModal
          heroData={heroData}
          visualItems={visualItems}
          onClose={() => setAppearanceOpen(false)}
        />
      )}

      {petsOpen && <PetsModal onClose={() => setPetsOpen(false)} />}

      {coverOpen && (
        <ComicCoverModal
          heroData={heroData}
          visualItems={visualItems}
          onClose={() => setCoverOpen(false)}
        />
      )}
    </>
  );
}
