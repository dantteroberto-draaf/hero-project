import {
  EQUIPMENT_SLOT_LABELS_PT,
  ITEM_RARITY_LABELS_PT,
  SPECIAL_EFFECT_LABELS_PT,
  TEAM_ROLE_LABELS_PT,
  canManageTeam,
  type CombatLog,
  type EquipmentSlot,
  type HeroInventoryItem,
} from '@hero/shared';
import { UiIcon } from '../components/UiIcon';
import { useState } from 'react';
import { CombatViewer } from '../components/CombatViewer';
import { resolveVisualItems } from '../components/HeroCanvas';
import { HeroOnStage } from '../components/HeroOnStage';
import { HeroStatsPanel } from '../components/HeroStatsPanel';
import {
  ItemArtwork,
  ItemSlotIcon,
  RARITY_BADGE_CLASS,
  RARITY_BORDER_CLASS,
} from '../components/ItemGlyph';
import { ItemTooltip, type TooltipTarget } from '../components/ItemTooltip';
import { TeamEmblem } from '../components/TeamEmblem';
import { useAttackDuel, useHeroProfile, useInviteToTeam, useMyTeam } from '../hooks/useGameData';

const LEFT_SLOTS: readonly EquipmentSlot[] = ['cape', 'suit', 'belt'];
const RIGHT_SLOTS: readonly EquipmentSlot[] = ['head', 'weapon', 'boots'];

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
  const { data: myTeamData } = useMyTeam();
  const inviteToTeam = useInviteToTeam();
  const attackDuel = useAttackDuel();

  const [tooltip, setTooltip] = useState<TooltipTarget | null>(null);
  const [selectedItem, setSelectedItem] = useState<HeroInventoryItem | null>(null);
  const [viewerData, setViewerData] = useState<{
    combatLog: CombatLog;
    title: string;
    badges: string[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);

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
          <p className="text-xs xl:text-sm font-bold text-slate-300">{error?.message}</p>
          <button
            type="button"
            onClick={onBack}
            className="hq-button cursor-pointer bg-yellow-400 px-4 py-1.5 text-xs xl:text-sm text-slate-950"
          >
            Voltar
          </button>
        </div>
      </div>
    );
  }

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
        className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border-2 backdrop-blur-sm transition-all sm:h-16 sm:w-16 xl:h-[84px] xl:w-[84px] low:h-[52px] low:w-[52px] ${
          displayed?.template
            ? `${RARITY_BORDER_CLASS[displayed.template.rarity]} cursor-pointer`
            : 'border-white/25 bg-slate-900/45'
        } ${isSelected ? 'scale-105 ring-2 ring-yellow-300' : ''}`}
      >
        {displayed?.template ? (
          <ItemArtwork
            assetKey={displayed.template.assetKey}
            slot={slot}
            className="h-10 w-10 drop-shadow-[1px_1px_0_#0b0f19] low:h-8 low:w-8 xl:-mb-1 xl:h-16 xl:w-16"
          />
        ) : (
          <ItemSlotIcon slot={slot} className="h-8 w-8 text-white/35 xl:h-12 xl:w-12" />
        )}
        <span className="mt-0.5 max-w-full truncate px-1 text-[8px] xl:text-[11px] font-extrabold uppercase text-white/90">
          {EQUIPMENT_SLOT_LABELS_PT[slot].split(' ')[0]}
        </span>
        {transmog && <UiIcon name="sparkle" className="absolute right-1 top-1 h-4 w-4 xl:h-6 xl:w-6" />}
      </button>
    );
  };

  const inspectedEffect = selectedItem?.template?.specialEffectKey
    ? SPECIAL_EFFECT_LABELS_PT[selectedItem.template.specialEffectKey]
    : null;

  return (
    <div className="grid h-full w-full grid-cols-12 items-stretch gap-2 px-3 pb-[86px] xl:pb-[106px] low:pb-[74px] pt-14 xl:pt-[74px]">
      {/* LEFT COLUMN: ONLY attributes & summary (NO backpack!) */}
      <aside className="col-span-3 flex min-h-0 flex-col justify-center gap-2.5 low:justify-start low:gap-1.5 low:overflow-y-auto">
        <button
          type="button"
          onClick={onBack}
          className="hq-button flex w-fit cursor-pointer items-center gap-1.5 bg-slate-900 px-3 py-1.5 text-xs xl:text-sm text-yellow-300"
        >
          <UiIcon name="back" />
          Voltar
        </button>

        <HeroStatsPanel
          stats={data.effectiveStats.stats}
          combat={{
            level: data.hero.level,
            weaponDamage: data.effectiveStats.weaponDamage,
            specialEffects: data.effectiveStats.specialEffects,
          }}
          title={`Atributos de ${data.hero.name}`}
        />

        <div className="grid grid-cols-2 gap-2 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-2.5 text-center text-white backdrop-blur-sm">
          <div>
            <UiIcon name="trophy" className="mx-auto h-4 w-4 xl:h-6 xl:w-6 xl:h-8 xl:w-8" />
            <div className="hud-value my-1 text-lg text-yellow-300 xl:text-2xl">
              {data.rank ? `#${data.rank}` : '—'}
            </div>
            <div className="text-[9px] xl:text-xs font-bold text-slate-300">Ranking</div>
          </div>
          <div>
            <UiIcon name="medal" className="mx-auto h-4 w-4 xl:h-6 xl:w-6 xl:h-8 xl:w-8" />
            <div className="hud-value my-1 text-lg text-violet-200 xl:text-2xl">{data.hero.honor.toLocaleString('pt-BR')}</div>
            <div className="text-[9px] xl:text-xs font-bold text-slate-300">Honra</div>
          </div>
          <div>
            <UiIcon name="heart" className="mx-auto h-4 w-4 xl:h-6 xl:w-6 xl:h-8 xl:w-8" />
            <div className="hud-value my-1 text-lg text-rose-300 xl:text-2xl">{data.maxHp}</div>
            <div className="text-[9px] xl:text-xs font-bold text-slate-300">Vida Máx.</div>
          </div>
          <div>
            <UiIcon name="sword" className="mx-auto h-4 w-4 xl:h-6 xl:w-6 xl:h-8 xl:w-8" />
            <div className="hud-value my-1 text-lg text-amber-300 xl:text-2xl">
              +{data.effectiveStats.weaponDamage}
            </div>
            <div className="text-[9px] xl:text-xs font-bold text-slate-300">Dano Arma</div>
          </div>
        </div>
      </aside>

      {/* CENTER STAGE: Visited hero standing large & grounded flanked by 6 equipped slots */}
      <section className="relative col-span-5 flex h-full min-h-0 flex-col items-center justify-end">
        <div className="z-20 mb-auto mt-1 rounded-full border-2 border-slate-950 bg-slate-950/75 px-4 py-1 text-center backdrop-blur-sm low:mt-0 low:py-0.5 low:leading-tight">
          <span className="hq-title text-xl text-yellow-300 low:hidden">{data.hero.name}</span>
          <span className="ml-2 text-[10px] xl:text-[13px] font-bold text-sky-200 low:ml-0">
            Nv. {data.hero.level} • {data.hero.title}
          </span>
          {data.team && (
            <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[10px] xl:text-[13px] font-extrabold text-emerald-300">
              <TeamEmblem emblem={data.team.emblemConfig} className="h-4 w-4 border" />
              <span>
                {data.team.name} ({TEAM_ROLE_LABELS_PT[data.team.role]})
              </span>
            </div>
          )}
        </div>
        {!data.team &&
          !data.isOwnHero &&
          canManageTeam(myTeamData?.myRole) &&
          data.hero.id !== playerHeroId && (
            <button
              type="button"
              disabled={inviteToTeam.isPending}
              onClick={() => {
                setInviteMsg(null);
                setErrorMsg(null);
                inviteToTeam.mutate(
                  { heroId: data.hero.id },
                  {
                    onSuccess: () => setInviteMsg(`Convite enviado para ${data.hero.name}!`),
                    onError: (err) => setErrorMsg(err.message),
                  },
                );
              }}
              className="hq-button z-20 mb-1 flex cursor-pointer items-center gap-1.5 bg-sky-400 px-3 py-1 text-[10px] xl:text-[13px] text-slate-950"
            >
              <UiIcon name="userPlus" /> Convidar pro Time
            </button>
          )}
        {inviteMsg && (
          <div className="z-20 mb-1 rounded bg-emerald-400 px-2.5 py-0.5 text-[10px] xl:text-[13px] font-black text-slate-950">
            {inviteMsg}
          </div>
        )}

        <div className="relative flex min-h-0 w-full flex-1 items-end justify-center">
          <div className="absolute left-0 top-[42%] z-20 flex -translate-y-1/2 flex-col gap-2.5 low:top-1/2 low:gap-1">
            {LEFT_SLOTS.map(renderSlotTile)}
          </div>
          <div className="flex h-full min-h-0 flex-1 items-end justify-center">
            <HeroOnStage
              pet={data.equippedPet}
              poseId={data.hero.activePoseId}
              avatarConfig={data.hero.avatarConfig}
              visualItems={visualItems}
              className="h-full max-h-[600px] min-h-0"
            />
          </div>
          <div className="absolute right-0 top-[42%] z-20 flex -translate-y-1/2 flex-col gap-2.5 low:top-1/2 low:gap-1">
            {RIGHT_SLOTS.map(renderSlotTile)}
          </div>
        </div>
      </section>

      {/* RIGHT COLUMN: Challenge button + inspected equipped item */}
      <aside className="col-span-4 flex min-h-0 flex-col justify-center gap-2.5 low:justify-start low:gap-1.5 low:overflow-y-auto">
        <div className="rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-3 text-white backdrop-blur-sm">
          <div className="text-[10px] xl:text-[13px] font-extrabold uppercase text-amber-300">
            Visitando Perfil
          </div>
          <h2 className="hq-title text-2xl leading-tight text-yellow-300">{data.hero.name}</h2>
          <p className="text-xs xl:text-sm font-bold text-slate-300">{data.hero.title}</p>
          {data.hero.bio && (
            <p className="mt-1.5 rounded-lg border border-white/10 bg-slate-900/70 px-2.5 py-1.5 text-[11px] xl:text-sm italic text-slate-200">
              "{data.hero.bio}"
            </p>
          )}

          {errorMsg && (
            <div className="mt-2 rounded border border-red-400 bg-red-950/80 px-2 py-1 text-[10px] xl:text-[13px] font-bold text-red-100">
              {errorMsg}
            </div>
          )}

          {!data.isOwnHero && (
            <button
              type="button"
              disabled={attackDuel.isPending}
              onClick={handleChallenge}
              className="hq-button mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 bg-rose-500 py-2 text-xs xl:text-sm text-white disabled:opacity-60"
            >
              <UiIcon name="swords" />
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
                  <div className="truncate text-xs xl:text-sm font-extrabold text-yellow-300">
                    {selectedItem.template.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] xl:text-[13px] text-slate-300">
                    <span>{EQUIPMENT_SLOT_LABELS_PT[selectedItem.template.slot]}</span>
                    <span
                      className={`rounded px-1 text-[8px] xl:text-[11px] font-black uppercase ${
                        RARITY_BADGE_CLASS[selectedItem.template.rarity]
                      }`}
                    >
                      {ITEM_RARITY_LABELS_PT[selectedItem.template.rarity]}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-[10px] xl:text-[13px] italic text-slate-300">
                "{selectedItem.template.flavorText}"
              </p>
              {inspectedEffect && (
                <div className="rounded border border-purple-400/60 bg-purple-950/70 px-2 py-1 text-[9px] xl:text-xs text-purple-100">
                  <strong className="text-purple-200">{inspectedEffect.name}:</strong>{' '}
                  {inspectedEffect.description}
                </div>
              )}
            </div>
          ) : (
            <div className="py-3 text-center text-[11px] xl:text-sm font-bold text-slate-300">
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
