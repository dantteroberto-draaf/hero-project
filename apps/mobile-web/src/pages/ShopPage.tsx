import {
  EQUIPMENT_SLOT_LABELS_PT,
  ITEM_RARITY_LABELS_PT,
  compareItemStats,
  type HeroInventoryItem,
  type ShopOffer,
} from '@hero/shared';
import { UiIcon } from '../components/UiIcon';
import { useEffect, useState } from 'react';
import { HeroCenterStage } from '../components/HeroCenterStage';
import {
  ItemArtwork,
  RARITY_BADGE_CLASS,
  RARITY_BORDER_CLASS,
  UpgradeArrowBadge,
} from '../components/ItemGlyph';
import { ItemTooltip, type TooltipTarget } from '../components/ItemTooltip';
import { ResourcePixelIcon } from '../components/ResourcePixelIcon';
import {
  useBuyShopOffer,
  useInventory,
  useRefreshShop,
  useSellShopItem,
  useShop,
} from '../hooks/useGameData';
import type { FullHeroPayload } from '../services/api';

interface ShopPageProps {
  heroData: FullHeroPayload;
}

export function ShopPage({ heroData }: ShopPageProps) {
  const { data: invData } = useInventory();
  const { data: shopData, isLoading } = useShop();
  const refreshShop = useRefreshShop();
  const buyOffer = useBuyShopOffer();
  const sellItem = useSellShopItem();

  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [selectedOwnedId, setSelectedOwnedId] = useState<string | null>(null);
  const [draggingItem, setDraggingItem] = useState<HeroInventoryItem | null>(null);
  const [tooltip, setTooltip] = useState<TooltipTarget | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!tooltip) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-shop-offer="true"]')) {
        setTooltip(null);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [Boolean(tooltip)]);

  const items = invData?.items ?? heroData.equippedItems;
  const offers = shopData?.offers ?? [];
  const selectedOffer: ShopOffer | null =
    offers.find((o) => o.id === selectedOfferId) ?? offers.find((o) => !o.isPurchased) ?? null;
  const selectedOwned = items.find((i) => i.id === selectedOwnedId) ?? null;

  const handleRefresh = () => {
    setFeedback(null);
    refreshShop.mutate(undefined, {
      onSuccess: (res) => {
        setSelectedOfferId(null);
        setFeedback({
          type: 'ok',
          text: res.usedFreeRefresh
            ? 'Ofertas renovadas grátis (1x/dia)!'
            : `Novas ofertas! (-${res.churrosPaid} Churros)`,
        });
      },
      onError: (err) => setFeedback({ type: 'err', text: err.message }),
    });
  };

  const handleBuy = (offerId: string) => {
    setFeedback(null);
    buyOffer.mutate(offerId, {
      onSuccess: (res) => {
        setFeedback({
          type: 'ok',
          text: `Comprou ${res.purchasedItem.template?.name ?? 'item'}! (Revenda: ${res.purchasedItem.sellPricePilas} Pilas)`,
        });
      },
      onError: (err) => setFeedback({ type: 'err', text: err.message }),
    });
  };

  const handleSell = (item: HeroInventoryItem) => {
    setFeedback(null);
    if (item.isEquipped) {
      setFeedback({
        type: 'err',
        text: 'Desequipe o item antes de vendê-lo para a Dona Márcia.',
      });
      return;
    }
    sellItem.mutate(item.id, {
      onSuccess: (res) => {
        setSelectedOwnedId(null);
        setFeedback({
          type: 'ok',
          text: `Vendeu ${item.template?.name ?? 'item'} por +${res.pilasEarned} Pilas!`,
        });
      },
      onError: (err) => setFeedback({ type: 'err', text: err.message }),
    });
  };

  const freeRefreshAvailable = shopData?.freeRefreshAvailable ?? false;
  const churrosCost = shopData?.refreshChurrosCost ?? 2;

  const showOfferTooltip = (offer: ShopOffer, x: number, y: number) => {
    if (!offer.template) return;
    const equippedInSlot = items.find(
      (i) => i.isEquipped && i.template?.slot === offer.template?.slot,
    );
    setTooltip({
      template: offer.template,
      bonusStats: offer.bonusStats,
      buyPricePilas: offer.pricePilas > 0 ? offer.pricePilas : undefined,
      buyPriceChurros: offer.priceChurros > 0 ? offer.priceChurros : undefined,
      showComparison: true,
      comparedTo: equippedInSlot?.template
        ? { template: equippedInSlot.template, bonusStats: equippedInSlot.bonusStats }
        : null,
      x,
      y,
    });
  };

  const rightPanel = (
    <div className="flex h-full min-h-0 flex-col gap-1.5 overflow-y-auto rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-2.5 text-white shadow-[0_6px_18px_rgba(0,0,0,0.55)] backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-white/15 pb-1">
        <span className="hq-title flex items-center gap-1.5 text-[10px] text-amber-300 xl:whitespace-nowrap xl:text-base">
          <UiIcon name="bag" className="h-6 w-6 xl:h-8 xl:w-8" />
          Lojinha da Dona Márcia
        </span>
      </div>

      {/* 3x3 Random Offers Grid */}
      <div className="grid shrink-0 auto-rows-[64px] grid-cols-3 gap-1.5 xl:min-h-0 xl:flex-1 xl:shrink xl:auto-rows-fr">
        {isLoading && (
          <div className="col-span-3 py-8 text-center text-xs xl:text-sm font-bold text-slate-300">
            Abrindo o balcão...
          </div>
        )}
        {offers.map((offer) => {
          const tpl = offer.template;
          if (!tpl) return null;
          const isSelected = selectedOffer?.id === offer.id && !selectedOwned;
          const equippedInSlot = items.find(
            (i) => i.isEquipped && i.template?.slot === tpl.slot,
          );
          const isUpgrade =
            !offer.isPurchased &&
            compareItemStats(
              { template: tpl, bonusStats: offer.bonusStats },
              equippedInSlot?.template
                ? { template: equippedInSlot.template, bonusStats: equippedInSlot.bonusStats }
                : null,
            ).totalDelta > 0;

          return (
            <button
              key={offer.id}
              type="button"
              data-shop-offer="true"
              disabled={offer.isPurchased}
              onMouseEnter={(e) => !offer.isPurchased && showOfferTooltip(offer, e.clientX, e.clientY)}
              onMouseMove={(e) => !offer.isPurchased && showOfferTooltip(offer, e.clientX, e.clientY)}
              onMouseLeave={() => setTooltip(null)}
              onClick={(e) => {
                setSelectedOwnedId(null);
                setSelectedOfferId(offer.id);
                setFeedback(null);
                const rect = e.currentTarget.getBoundingClientRect();
                showOfferTooltip(offer, rect.left - 245, rect.top);
              }}
              className={`relative flex min-h-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border-2 text-center transition-all ${
                offer.isPurchased
                  ? 'cursor-not-allowed border-slate-700 bg-slate-900/60 opacity-40'
                  : RARITY_BORDER_CLASS[tpl.rarity]
              } ${isSelected && !offer.isPurchased ? 'scale-[1.04] ring-2 ring-yellow-300' : !offer.isPurchased ? 'hover:scale-[1.03]' : ''}`}
            >
              {isUpgrade && (
                <UpgradeArrowBadge className="absolute left-1 top-1 z-10 h-4 w-4 xl:h-6 xl:w-6" />
              )}
              <span className="flex min-h-0 w-full flex-1 items-center justify-center p-1">
                <ItemArtwork
                  assetKey={tpl.assetKey}
                  slot={tpl.slot}
                  className="h-full w-full max-w-24 drop-shadow-[1px_1px_0_#0b0f19]"
                />
              </span>
              {offer.isPurchased ? (
                <span className="w-full shrink-0 bg-slate-800 py-0.5 text-[10px] font-extrabold text-slate-200 xl:py-1 xl:text-sm">
                  Vendido
                </span>
              ) : (
                <OfferPrice offer={offer} />
              )}
            </button>
          );
        })}
      </div>

      {/* Contextual Buy OR Sell card */}
      {selectedOwned?.template ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/50 bg-amber-950/60 p-2">
          <div className="min-w-0">
            <div className="truncate text-[10px] xl:text-[13px] font-extrabold text-amber-200">
              {selectedOwned.template.name}
            </div>
            <div className="text-[9px] xl:text-xs font-bold text-slate-200">
              Revenda: <span className="text-yellow-300">{selectedOwned.sellPricePilas} Pilas</span>
            </div>
          </div>
          <button
            type="button"
            disabled={selectedOwned.isEquipped || sellItem.isPending}
            onClick={() => handleSell(selectedOwned)}
            className="hq-button shrink-0 cursor-pointer bg-amber-500 px-2.5 py-1 text-[10px] xl:text-[13px] text-slate-950 disabled:opacity-50"
          >
            {selectedOwned.isEquipped ? 'Equipado' : 'Vender'}
          </button>
        </div>
      ) : (
        selectedOffer?.template &&
        !selectedOffer.isPurchased && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-white/20 bg-slate-900/85 p-2">
            <div className="min-w-0">
              <div className="truncate text-[11px] xl:text-sm font-extrabold text-yellow-300">
                {selectedOffer.template.name}
              </div>
              <div className="flex items-center gap-1 text-[9px] xl:text-xs font-bold text-slate-300">
                <span>{EQUIPMENT_SLOT_LABELS_PT[selectedOffer.template.slot].split(' ')[0]}</span>
                <span
                  className={`rounded px-1 text-[8px] xl:text-[11px] font-extrabold uppercase ${
                    RARITY_BADGE_CLASS[selectedOffer.template.rarity]
                  }`}
                >
                  {ITEM_RARITY_LABELS_PT[selectedOffer.template.rarity]}
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={buyOffer.isPending}
              onClick={() => handleBuy(selectedOffer.id)}
              className="hq-button flex shrink-0 cursor-pointer items-center gap-1.5 bg-emerald-700 px-3 py-1 text-[11px] xl:text-sm text-white disabled:opacity-60"
            >
              Comprar
              <OfferPrice offer={selectedOffer} inline />
            </button>
          </div>
        )
      )}

      {feedback && (
        <div
          className={`rounded-md px-2 py-1 text-[10px] xl:text-[13px] font-bold ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/25 text-emerald-200'
              : 'bg-red-500/25 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-auto grid shrink-0 gap-1.5 xl:grid-cols-2">
        {/* Cash Register Drop Target to Sell */}
        <div
          data-drop-sell="true"
          className={`flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-1.5 py-1 text-center text-[10px] xl:text-[13px] font-extrabold transition-all ${
            draggingItem
              ? 'animate-pulse border-yellow-300 bg-amber-500/35 text-yellow-200 ring-2 ring-yellow-300'
              : 'border-amber-400/50 bg-slate-900/70 text-amber-200'
          }`}
        >
          <UiIcon name="store" />
          {draggingItem
            ? draggingItem.isEquipped
              ? 'Desequipe na Mochila antes de vender'
              : `Solte para vender (+${draggingItem.sellPricePilas} Pilas)`
            : 'Vender: arraste aqui (60–80%)'}
        </div>
        <button
          type="button"
          disabled={refreshShop.isPending}
          onClick={handleRefresh}
          className="hq-button flex w-full cursor-pointer items-center justify-center gap-1.5 text-balance bg-orange-700 px-2 py-1.5 text-xs xl:text-sm text-white disabled:opacity-60"
        >
          <UiIcon
            name="refresh"
            className={`h-4 w-4 ${refreshShop.isPending ? 'animate-spin' : ''}`}
          />
          {freeRefreshAvailable
            ? 'Novas ofertas (grátis 1x/dia)'
            : `Novas ofertas (${churrosCost} Churros)`}
        </button>
      </div>

      <ItemTooltip target={tooltip} />
    </div>
  );

  return (
    <HeroCenterStage
      heroData={heroData}
      items={items}
      selectedItemId={selectedOwnedId}
      onSelectItem={(item) => {
        setSelectedOwnedId(item.id);
        setFeedback(null);
      }}
      onSellDrop={handleSell}
      onFeedback={(msg) => setFeedback(msg)}
      onDraggingChange={setDraggingItem}
      rightPanel={rightPanel}
    />
  );
}

/** Preço da oferta com o ícone da moeda, legível sem abrir o tooltip. */
function OfferPrice({ offer, inline = false }: { offer: ShopOffer; inline?: boolean }) {
  const isChurros = offer.priceChurros > 0;
  const price = isChurros ? offer.priceChurros : offer.pricePilas;
  return (
    <span
      title={`Custa ${price} ${isChurros ? 'Churros' : 'Pilas'}`}
      className={`flex shrink-0 items-center justify-center gap-0.5 xl:gap-1 ${
        inline ? '' : 'w-full bg-slate-950/90'
      }`}
    >
      <ResourcePixelIcon
        kind={isChurros ? 'churros' : 'pilas'}
        className="h-4 w-4 xl:h-6 xl:w-6"
      />
      <span
        className={`hud-value text-xs xl:text-lg ${isChurros ? 'text-pink-200' : 'text-yellow-300'}`}
      >
        {price.toLocaleString('pt-BR')}
      </span>
    </span>
  );
}
