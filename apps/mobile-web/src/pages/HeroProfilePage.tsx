import {
  EQUIPMENT_SLOT_LABELS_PT,
  ITEM_RARITY_LABELS_PT,
  SPECIAL_EFFECT_LABELS_PT,
  STAT_KEYS,
  STAT_LABELS_PT,
  type CombatLog,
  type EquipmentSlot,
  type HeroInventoryItem,
  type StatKey,
} from '@hero/shared';
import {
  ArrowLeft,
  Heart,
  Shield,
  Sparkles,
  Sword,
  Swords,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { CombatViewer } from '../components/CombatViewer';
import { HeroCanvas, resolveVisualItems } from '../components/HeroCanvas';
import {
  ItemSlotIcon,
  RARITY_BADGE_CLASS,
  RARITY_BORDER_CLASS,
} from '../components/ItemGlyph';
import { ItemTooltip, type TooltipTarget } from '../components/ItemTooltip';
import { useAttackDuel, useHeroProfile } from '../hooks/useGameData';

const LEFT_SLOTS: readonly EquipmentSlot[] = ['cape', 'chest', 'legs'];
const RIGHT_SLOTS: readonly EquipmentSlot[] = ['head', 'weapon', 'boots'];

const STAT_BAR_COLORS: Readonly<Record<StatKey, string>> = {
  forca: 'bg-rose-500',
  resistencia: 'bg-sky-500',
  malandragem: 'bg-amber-400',
  sorte: 'bg-emerald-400',
};

interface HeroProfilePageProps {
  heroId: string;
  playerHeroId: string;
  onBack: () => void;
}

/**
 * Visualização de Base de outro herói (sem mochila — apenas atributos, herói central e 6 slots).
 */
export function HeroProfilePage({ heroId, playerHeroId, onBack }: HeroProfilePageProps) {
  const { data, isLoading, isError, error } = useHeroProfile(heroId);
  const attackDuel = useAttackDuel();

  const [tooltip, setTooltip] = useState<TooltipTarget | null>(null);
  const [selectedItem, setSelectedItem] = useState<HeroInventoryItem | null>(null);
  const [viewerData, setViewerData] = useState<{
    combatLog: CombatLog;
    title: string;
    badges: string[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="hq-card bg-slate-950/85 px-6 py-4 text-white">
          <div className="hq-title text-2xl text-yellow-300">Visitando base do herói...</div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <div className="hq-card max-w-md space-y-3 bg-slate-950/90 p-5 text-center text-white">
          <h2 className="hq-title text-2xl text-rose-400">Não foi possível abrir o perfil</h2>
          <p className="text-xs font-bold text-slate-300">{error?.message}</p>
          <button
            type="button"
            onClick={onBack}
            className="hq-button cursor-pointer bg-yellow-400 px-4 py-1.5 text-xs text-slate-950"
          >
            Voltar
          </button>
        </div>
      </div>
    );
  }

  const maxStatValue = Math.max(20, ...STAT_KEYS.map((k) => data.effectiveStats.stats[k]));
  const visualItems = resolveVisualItems([...data.equippedItems, ...data.transmogItems]);

  const handleChallenge = () => {
    setErrorMsg(null);
    attackDuel.mutate(
      { defenderId: data.hero.id, isRevenge: false },
      {
        onSuccess: (res) => {
          setViewerData({
            combatLog: res.combatLog,
            title: `Duelo vs ${data.hero.name}!`,
            badges: [
              `Honra ${res.rewards.attackerHonorDelta >= 0 ? '+' : ''}${res.rewards.attackerHonorDelta}`,
              ...(res.rewards.pilasReward > 0 ? [`+${res.rewards.pilasReward} Pilas`] : []),
            ],
          });
        },
        onError: (err) => setErrorMsg(err.message),
      },
    );
  };

  const renderSlotTile = (slot: EquipmentSlot) => {
    const equipped = data.equippedItems.find((i) => i.template?.slot === slot);
    const transmog = data.transmogItems.find((i) => i.template?.slot === slot);
    const displayed = transmog ?? equipped;
    const isSelected = Boolean(displayed && displayed.id === selectedItem?.id);

    const showTip = (x: number, y: number) => {
      if (!displayed?.template) return;
      setTooltip({
        template: displayed.template,
        bonusStats: displayed.bonusStats,
        x,
        y,
      });
    };

    return (
      <button
        key={slot}
        type="button"
        onMouseEnter={(e) => showTip(e.clientX, e.clientY)}
        onMouseMove={(e) => showTip(e.clientX, e.clientY)}
        onMouseLeave={() => setTooltip(null)}
        onClick={(e) => {
          if (!displayed?.template) return;
          setSelectedItem(displayed);
          const rect = e.currentTarget.getBoundingClientRect();
          showTip(rect.right, rect.top);
        }}
        className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border-2 backdrop-blur-sm transition-all sm:h-16 sm:w-16 ${
          displayed?.template
            ? `${RARITY_BORDER_CLASS[displayed.template.rarity]} cursor-pointer`
            : 'border-white/25 bg-slate-900/45'
        } ${isSelected ? 'scale-105 ring-2 ring-yellow-300' : ''}`}
      >
        <ItemSlotIcon
          slot={slot}
          className={`h-6 w-6 ${displayed ? 'text-yellow-200' : 'text-white/35'}`}
        />
        <span className="mt-0.5 max-w-full truncate px-1 text-[8px] font-extrabold uppercase text-white/90">
          {EQUIPMENT_SLOT_LABELS_PT[slot].split(' ')[0]}
        </span>
        {transmog && <Sparkles className="absolute right-1 top-1 h-3 w-3 text-purple-300" />}
      </button>
    );
  };

  const inspectedEffect = selectedItem?.template?.specialEffectKey
    ? SPECIAL_EFFECT_LABELS_PT[selectedItem.template.specialEffectKey]
    : null;

  return (
    <div className="grid h-full w-full grid-cols-12 items-stretch gap-2 px-3 pb-16 pt-14">
      {/* LEFT COLUMN: ONLY attributes & summary (NO backpack!) */}
      <aside className="col-span-3 flex min-h-0 flex-col justify-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="hq-button flex w-fit cursor-pointer items-center gap-1.5 bg-slate-900 px-3 py-1.5 text-xs text-yellow-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </button>

        <div className="rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-3 text-white shadow-[0_4px_14px_rgba(0,0,0,0.45)] backdrop-blur-sm">
          <div className="mb-2 border-b border-white/15 pb-1 text-[10px] font-extrabold uppercase text-sky-300">
            Atributos de {data.hero.name}
          </div>
          <div className="space-y-2">
            {STAT_KEYS.map((key) => {
              const total = data.effectiveStats.stats[key];
              const pct = Math.min(100, Math.round((total / maxStatValue) * 100));
              return (
                <div key={key} className="space-y-0.5">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-slate-200">{STAT_LABELS_PT[key]}</span>
                    <span className="font-mono text-yellow-300">{total}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full border border-slate-950 bg-slate-800">
                    <div
                      className={`h-full ${STAT_BAR_COLORS[key]} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-2.5 text-center text-white backdrop-blur-sm">
          <div>
            <Trophy className="mx-auto h-4 w-4 text-yellow-300" />
            <div className="hq-title text-lg leading-tight text-yellow-300">
              {data.rank ? `#${data.rank}` : '—'}
            </div>
            <div className="text-[9px] font-bold text-slate-300">Ranking</div>
          </div>
          <div>
            <Shield className="mx-auto h-4 w-4 text-violet-300" />
            <div className="hq-title text-lg leading-tight text-violet-200">{data.hero.honor}</div>
            <div className="text-[9px] font-bold text-slate-300">Honra</div>
          </div>
          <div>
            <Heart className="mx-auto h-4 w-4 fill-rose-400 text-rose-400" />
            <div className="hq-title text-lg leading-tight text-rose-300">{data.maxHp}</div>
            <div className="text-[9px] font-bold text-slate-300">Vida Máx.</div>
          </div>
          <div>
            <Sword className="mx-auto h-4 w-4 text-amber-300" />
            <div className="hq-title text-lg leading-tight text-amber-300">
              +{data.effectiveStats.weaponDamage}
            </div>
            <div className="text-[9px] font-bold text-slate-300">Dano Arma</div>
          </div>
        </div>
      </aside>

      {/* CENTER STAGE: Visited hero standing flanked by 6 equipped slots */}
      <section className="col-span-5 flex flex-col items-center justify-center">
        <div className="mb-2 rounded-full border-2 border-slate-950 bg-slate-950/75 px-4 py-1 text-center backdrop-blur-sm">
          <span className="hq-title text-xl text-yellow-300">{data.hero.name}</span>
          <span className="ml-2 text-[10px] font-bold text-sky-200">
            Nv. {data.hero.level} • {data.hero.title}
          </span>
        </div>

        <div className="flex w-full items-center justify-center gap-2 sm:gap-4">
          <div className="flex flex-col gap-2.5">{LEFT_SLOTS.map(renderSlotTile)}</div>
          <HeroCanvas
            poseId={data.hero.activePoseId}
            avatarConfig={data.hero.avatarConfig}
            visualItems={visualItems}
            className="h-60 w-48 sm:h-72 sm:w-56"
          />
          <div className="flex flex-col gap-2.5">{RIGHT_SLOTS.map(renderSlotTile)}</div>
        </div>
      </section>

      {/* RIGHT COLUMN: Challenge button + inspected equipped item */}
      <aside className="col-span-4 flex min-h-0 flex-col justify-center gap-2.5">
        <div className="rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-3 text-white backdrop-blur-sm">
          <div className="text-[10px] font-extrabold uppercase text-amber-300">
            Visitando Perfil
          </div>
          <h2 className="hq-title text-2xl leading-tight text-yellow-300">{data.hero.name}</h2>
          <p className="text-xs font-bold text-slate-300">{data.hero.title}</p>

          {errorMsg && (
            <div className="mt-2 rounded border border-red-400 bg-red-950/80 px-2 py-1 text-[10px] font-bold text-red-100">
              {errorMsg}
            </div>
          )}

          {!data.isOwnHero && (
            <button
              type="button"
              disabled={attackDuel.isPending}
              onClick={handleChallenge}
              className="hq-button mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 bg-rose-500 py-2 text-xs text-white disabled:opacity-60"
            >
              <Swords className="h-4 w-4" />
              {attackDuel.isPending ? 'Iniciando duelo...' : 'Desafiar em Duelo!'}
            </button>
          )}
        </div>

        {/* Equipped item preview (read-only) */}
        <div className="rounded-xl border-[2.5px] border-slate-950 bg-slate-950/75 p-3 text-white backdrop-blur-sm">
          {selectedItem?.template ? (
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-yellow-300">
                    {selectedItem.template.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                    <span>{EQUIPMENT_SLOT_LABELS_PT[selectedItem.template.slot]}</span>
                    <span
                      className={`rounded px-1 text-[8px] font-black uppercase ${
                        RARITY_BADGE_CLASS[selectedItem.template.rarity]
                      }`}
                    >
                      {ITEM_RARITY_LABELS_PT[selectedItem.template.rarity]}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-[10px] italic text-slate-300">
                "{selectedItem.template.flavorText}"
              </p>
              {inspectedEffect && (
                <div className="rounded border border-purple-400/60 bg-purple-950/70 px-2 py-1 text-[9px] text-purple-100">
                  <strong className="text-purple-200">{inspectedEffect.name}:</strong>{' '}
                  {inspectedEffect.description}
                </div>
              )}
            </div>
          ) : (
            <div className="py-3 text-center text-[11px] font-bold text-slate-300">
              Passe o mouse ou toque em um item equipado ao lado do herói para ver detalhes.
            </div>
          )}
        </div>
      </aside>

      <ItemTooltip target={tooltip} />

      {viewerData && (
        <CombatViewer
          combatLog={viewerData.combatLog}
          playerHeroId={playerHeroId}
          title={viewerData.title}
          summaryBadges={viewerData.badges}
          onClose={() => setViewerData(null)}
        />
      )}
    </div>
  );
}
