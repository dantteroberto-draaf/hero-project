import {
  EQUIPMENT_SLOT_LABELS_PT,
  ITEM_RARITY_LABELS_PT,
  type HeroInventoryItem,
  type ShopOffer,
} from '@hero/shared';
import { Coins, Cookie, RefreshCw, ShoppingBag, Store } from 'lucide-react';
import { useState } from 'react';
import { HeroCenterStage } from '../components/HeroCenterStage';
import {
  ItemSlotIcon,
  RARITY_BADGE_CLASS,
  RARITY_BORDER_CLASS,
} from '../components/ItemGlyph';
import { ItemTooltip, type TooltipTarget } from '../components/ItemTooltip';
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
    <div className="flex h-full min-h-0 flex-col gap-1.5 rounded-xl border-[2.5px] border-slate-950 bg-slate-950/78 p-2.5 text-white shadow-[0_6px_18px_rgba(0,0,0,0.55)] backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-white/15 pb-1">
        <span className="hq-title flex items-center gap-1.5 text-lg tracking-wide text-amber-300">
          <ShoppingBag className="h-4 w-4 text-orange-400" />
          Lojinha da Dona Márcia
        </span>
        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-300">
          3×3
        </span>
      </div>

      {/* 3x3 Random Offers Grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {isLoading && (
          <div className="col-span-3 py-8 text-center text-xs font-bold text-slate-300">
            Abrindo o balcão...
          </div>
        )}
        {offers.map((offer) => {
          const tpl = offer.template;
          if (!tpl) return null;
          const isSelected = selectedOffer?.id === offer.id && !selectedOwned;
          const isChurros = offer.priceChurros > 0;

          return (
            <button
              key={offer.id}
              type="button"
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
              className={`relative flex aspect-square cursor-pointer flex-col items-center justify-between rounded-lg border-2 p-1 text-center transition-all ${
                offer.isPurchased
                  ? 'cursor-not-allowed border-slate-700 bg-slate-900/60 opacity-40'
                  : RARITY_BORDER_CLASS[tpl.rarity]
              } ${isSelected && !offer.isPurchased ? 'scale-[1.03] ring-2 ring-yellow-300' : ''}`}
            >
              <ItemSlotIcon slot={tpl.slot} className="h-5 w-5 text-white" />
              <span className="line-clamp-2 text-[8px] font-extrabold leading-tight text-slate-100">
                {tpl.name}
              </span>
              {offer.isPurchased ? (
                <span className="rounded bg-slate-700 px-1 py-0.5 text-[7px] font-black uppercase text-slate-300">
                  Vendido
                </span>
              ) : (
                <span
                  className={`flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-black ${
                    isChurros ? 'bg-pink-400 text-slate-950' : 'bg-yellow-300 text-slate-950'
                  }`}
                >
                  {isChurros ? (
                    <>
                      <Cookie className="h-2.5 w-2.5" />
                      {offer.priceChurros}
                    </>
                  ) : (
                    <>
                      <Coins className="h-2.5 w-2.5" />
                      {offer.pricePilas}
                    </>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Contextual Buy OR Sell card */}
      {selectedOwned?.template ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/50 bg-amber-950/60 p-2">
          <div className="min-w-0">
            <div className="truncate text-[10px] font-extrabold text-amber-200">
              {selectedOwned.template.name}
            </div>
            <div className="text-[9px] font-bold text-slate-200">
              Revenda: <span className="text-yellow-300">{selectedOwned.sellPricePilas} Pilas</span>
            </div>
          </div>
          <button
            type="button"
            disabled={selectedOwned.isEquipped || sellItem.isPending}
            onClick={() => handleSell(selectedOwned)}
            className="hq-button shrink-0 cursor-pointer bg-amber-500 px-2.5 py-1 text-[10px] text-slate-950 disabled:opacity-50"
          >
            {selectedOwned.isEquipped ? 'Equipado' : 'Vender'}
          </button>
        </div>
      ) : (
        selectedOffer?.template &&
        !selectedOffer.isPurchased && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-white/20 bg-slate-900/85 p-2">
            <div className="min-w-0">
              <div className="truncate text-[11px] font-extrabold text-yellow-300">
                {selectedOffer.template.name}
              </div>
              <div className="flex items-center gap-1 text-[9px] font-bold text-slate-300">
                <span>{EQUIPMENT_SLOT_LABELS_PT[selectedOffer.template.slot].split(' ')[0]}</span>
                <span
                  className={`rounded px-1 text-[8px] font-extrabold uppercase ${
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
              className="hq-button shrink-0 cursor-pointer bg-emerald-500 px-3 py-1 text-[11px] text-white disabled:opacity-60"
            >
              Comprar
            </button>
          </div>
        )
      )}

      {/* Cash Register Drop Target to Sell */}
      <div
        data-drop-sell="true"
        className={`flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-2 py-1.5 text-center text-[10px] font-extrabold transition-all ${
          draggingItem
            ? 'animate-pulse border-yellow-300 bg-amber-500/35 text-yellow-200 ring-2 ring-yellow-300'
            : 'border-amber-400/50 bg-slate-900/70 text-amber-200'
        }`}
      >
        <Store className="h-4 w-4" />
        {draggingItem
          ? draggingItem.isEquipped
            ? 'Desequipe na Mochila antes de vender'
            : `Solte para vender (+${draggingItem.sellPricePilas} Pilas)`
          : 'Caixa: arraste um item da mochila para vender (60–80%)'}
      </div>

      {feedback && (
        <div
          className={`rounded-md px-2 py-1 text-[10px] font-bold ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/25 text-emerald-200'
              : 'bg-red-500/25 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <button
        type="button"
        disabled={refreshShop.isPending}
        onClick={handleRefresh}
        className="hq-button mt-auto flex w-full cursor-pointer items-center justify-center gap-1.5 bg-gradient-to-b from-amber-400 to-orange-600 py-1.5 text-xs text-white disabled:opacity-60"
      >
        <RefreshCw className={`h-4 w-4 ${refreshShop.isPending ? 'animate-spin' : ''}`} />
        {freeRefreshAvailable
          ? 'Novas Ofertas! (GRÁTIS 1x/dia)'
          : `Novas Ofertas! (${churrosCost} Churros)`}
      </button>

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
