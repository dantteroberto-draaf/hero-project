import type { EquipmentSlot, ItemRarity } from '@hero/shared';
import { Crown, Footprints, Shirt, Shield, Sword, Wind } from 'lucide-react';

export const RARITY_BORDER_CLASS: Readonly<Record<ItemRarity, string>> = {
  comum: 'border-slate-300/70 bg-slate-800/70',
  raro: 'border-sky-400 bg-sky-950/75 shadow-[0_0_10px_rgba(56,189,248,0.45)]',
  epico: 'border-purple-400 bg-purple-950/75 shadow-[0_0_12px_rgba(192,132,252,0.55)]',
  lendario: 'border-yellow-400 bg-amber-950/80 shadow-[0_0_14px_rgba(250,204,21,0.65)]',
};

export const RARITY_BADGE_CLASS: Readonly<Record<ItemRarity, string>> = {
  comum: 'bg-slate-600 text-white',
  raro: 'bg-sky-500 text-slate-950',
  epico: 'bg-purple-500 text-white',
  lendario: 'bg-yellow-400 text-slate-950',
};

export function ItemSlotIcon({
  slot,
  className = 'h-5 w-5',
}: {
  slot: EquipmentSlot;
  className?: string;
}) {
  switch (slot) {
    case 'head':
      return <Crown className={className} />;
    case 'cape':
      return <Wind className={className} />;
    case 'chest':
      return <Shirt className={className} />;
    case 'weapon':
      return <Sword className={className} />;
    case 'legs':
      return <Shield className={className} />;
    case 'boots':
      return <Footprints className={className} />;
  }
}
