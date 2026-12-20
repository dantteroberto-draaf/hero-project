import {
  BOOSTER_LABELS_PT,
  BOOSTER_TYPES,
  EQUIPMENT_SLOT_LABELS_PT,
  ITEM_RARITY_LABELS_PT,
  compareItemStats,
  type HeroInventoryItem,
} from '@hero/shared';
import { Heart, Shield, Sparkles, Sword, Zap } from 'lucide-react';
import { useState } from 'react';
import { HeroCenterStage } from '../components/HeroCenterStage';
import { ItemSlotIcon, RARITY_BADGE_CLASS } from '../components/ItemGlyph';
import {
  useEquipItem,
  useInventory,
  useSetTransmog,
  useUnequipItem,
} from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';

interface HeroPageProps {
  heroData: FullHeroPayload;
}

const STAT_ROWS = [
  { key: 'forca', label: 'FOR', badgeClass: 'bg-rose-500/30 text-rose-200' },
  { key: 'resistencia', label: 'RES', badgeClass: 'bg-sky-500/30 text-sky-200' },
  { key: 'malandragem', label: 'MAL', badgeClass: 'bg-amber-500/30 text-amber-200' },
  { key: 'sorte', label: 'SOR', badgeClass: 'bg-emerald-500/30 text-emerald-200' },
  { key: 'weaponDamage', label: 'DANO', badgeClass: 'bg-yellow-400/30 text-yellow-200' },
] as const;

export function HeroPage({ heroData }: HeroPageProps) {
  const { data: invData } = useInventory();
  const equipItem = useEquipItem();
  const unequipItem = useUnequipItem();
  const setTransmog = useSetTransmog();

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const items = invData?.items ?? heroData.equippedItems;
  const selectedItem: HeroInventoryItem | null =
    items.find((i) => i.id === selectedItemId) ?? items[0] ?? null;

  const equippedSameSlot =
    selectedItem?.template && !selectedItem.isEquipped
      ? items.find(
          (i) => i.isEquipped && i.template?.slot === selectedItem.template?.slot,
        ) ?? null
      : null;

  const comparison =
    selectedItem?.template
      ? compareItemStats(
          { template: selectedItem.template, bonusStats: selectedItem.bonusStats },
          equippedSameSlot?.template
            ? {
                template: equippedSameSlot.template,
                bonusStats: equippedSameSlot.bonusStats,
              }
            : null,
        )
      : null;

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
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="grid grid-cols-3 gap-1.5 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 p-2 text-center text-white backdrop-blur-sm">
        <div>
          <Heart className="mx-auto h-4 w-4 fill-rose-400 text-rose-300" />
          <div className="hq-title text-lg leading-tight text-yellow-300">{heroData.maxHp}</div>
          <div className="text-[9px] font-bold text-slate-300">Vida Máx.</div>
        </div>
        <div>
          <Sword className="mx-auto h-4 w-4 text-amber-300" />
          <div className="hq-title text-lg leading-tight text-yellow-300">
            +{heroData.effectiveStats.weaponDamage}
          </div>
          <div className="text-[9px] font-bold text-slate-300">Dano Arma</div>
        </div>
        <div>
          <Shield className="mx-auto h-4 w-4 text-sky-300" />
          <div className="hq-title text-lg leading-tight text-yellow-300">
            {heroData.hero.honor}
          </div>
          <div className="text-[9px] font-bold text-slate-300">Honra</div>
        </div>
      </div>

      {/* Selected Item Inspector */}
      <div className="flex min-h-0 flex-1 flex-col justify-between rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 p-3 text-white backdrop-blur-sm">
        {selectedItem?.template && comparison ? (
          <>
            <div className="space-y-1.5 overflow-y-auto">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-white/40 bg-slate-800">
                  <ItemSlotIcon
                    slot={selectedItem.template.slot}
                    className="h-5 w-5 text-yellow-300"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-extrabold text-yellow-300">
                    {selectedItem.template.name}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-300">
                    <span>{EQUIPMENT_SLOT_LABELS_PT[selectedItem.template.slot]}</span>
                    <span
                      className={`rounded px-1.5 text-[9px] font-extrabold uppercase ${
                        RARITY_BADGE_CLASS[selectedItem.template.rarity]
                      }`}
                    >
                      {ITEM_RARITY_LABELS_PT[selectedItem.template.rarity]}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-[11px] italic text-slate-300">
                "{selectedItem.template.flavorText}"
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-extrabold">
                {STAT_ROWS.map(({ key, label, badgeClass }) => {
                  const raw = comparison.candidate[key];
                  const delta = comparison.delta[key];
                  const showComp = !selectedItem.isEquipped;
                  if (raw <= 0 && !(showComp && comparison.equipped[key] > 0)) return null;
                  return (
                    <span
                      key={key}
                      className={`flex items-center gap-1 rounded px-1.5 py-0.5 ${badgeClass}`}
                    >
                      {label} {raw}
                      {showComp && delta !== 0 && (
                        <span
                          className={`rounded px-1 text-[9px] font-black ${
                            delta > 0
                              ? 'bg-emerald-500/35 text-emerald-200'
                              : 'bg-rose-500/35 text-rose-200'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>

              <div className="pt-0.5 text-[9px] font-bold text-slate-400">
                {selectedItem.isEquipped
                  ? 'Dica: arraste este item do slot para a Mochila para desequipar.'
                  : 'Dica: arraste este item da Mochila para o slot correspondente.'}
              </div>
            </div>

            <div className="mt-2 space-y-1.5">
              {feedback && (
                <div
                  className={`rounded px-2 py-1 text-[10px] font-bold ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-500/25 text-emerald-200'
                      : 'bg-red-500/25 text-red-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}
              <div className="flex gap-2">
                {selectedItem.isEquipped ? (
                  <button
                    type="button"
                    disabled={unequipItem.isPending}
                    onClick={() => handleUnequip(selectedItem.id)}
                    className="hq-button flex-1 cursor-pointer bg-slate-700 py-1.5 text-xs text-white"
                  >
                    Desequipar
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={equipItem.isPending}
                    onClick={() => handleEquip(selectedItem.id)}
                    className="hq-button flex-1 cursor-pointer bg-blue-600 py-1.5 text-xs text-white"
                  >
                    Equipar
                  </button>
                )}
                <button
                  type="button"
                  disabled={setTransmog.isPending}
                  onClick={() => handleTransmog(selectedItem.id, !selectedItem.isTransmog)}
                  className={`hq-button flex cursor-pointer items-center justify-center gap-1 px-3 py-1.5 text-xs ${
                    selectedItem.isTransmog
                      ? 'bg-purple-600 text-white'
                      : 'bg-yellow-300 text-slate-950'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {selectedItem.isTransmog ? 'Visual ON' : 'Transmog'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-xs font-bold text-slate-300">
            Selecione um item na mochila ou ao lado do herói.
          </div>
        )}
      </div>

      {/* Active Boosters compact strip */}
      <div className="rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 p-2 text-white backdrop-blur-sm">
        <div className="mb-1 flex items-center gap-1 text-[10px] font-extrabold uppercase text-yellow-300">
          <Zap className="h-3.5 w-3.5 fill-yellow-300" />
          Energéticos Ativos
        </div>
        <div className="grid grid-cols-3 gap-1">
          {BOOSTER_TYPES.map((type) => {
            const active = heroData.activeBoosters.find((b) => b.boosterType === type);
            return (
              <div
                key={type}
                className={`rounded-md border px-1.5 py-1 text-center text-[9px] font-extrabold ${
                  active
                    ? 'border-emerald-400 bg-emerald-950/80 text-emerald-200'
                    : 'border-white/15 bg-slate-800/70 text-slate-400'
                }`}
              >
                <div className="truncate">
                  {BOOSTER_LABELS_PT[type].replace('Energético de ', '')}
                </div>
                <div>{active ? `+${active.bonusPercent}%` : 'Vazio'}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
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
  );
}
