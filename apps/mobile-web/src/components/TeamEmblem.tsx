import type { TeamEmblemConfig } from '@hero/shared';
import type { EmblemSymbol } from '../assets/pixel/uiIcons';
import { EmblemSymbolIcon } from './UiIcon';

const EMBLEM_SYMBOLS: ReadonlySet<string> = new Set<EmblemSymbol>([
  'zap',
  'trophy',
  'flame',
  'star',
  'shield',
]);

interface TeamEmblemProps {
  emblem: TeamEmblemConfig;
  className?: string;
}

export function TeamEmblem({ emblem, className = 'h-10 w-10' }: TeamEmblemProps) {
  const shapeClass =
    emblem.shape === 'circle'
      ? 'rounded-full'
      : emblem.shape === 'diamond'
        ? 'rotate-45 rounded-md'
        : 'rounded-xl';

  const iconClass = emblem.shape === 'diamond' ? '-rotate-45 h-3/5 w-3/5' : 'h-3/4 w-3/4';

  const symbol = EMBLEM_SYMBOLS.has(emblem.icon) ? (emblem.icon as EmblemSymbol) : 'shield';

  return (
    <div
      className={`flex shrink-0 items-center justify-center border-[2.5px] border-slate-950 shadow-[2px_2px_0_#020617] ${shapeClass} ${className}`}
      style={{ backgroundColor: emblem.primaryColor }}
    >
      <EmblemSymbolIcon symbol={symbol} color={emblem.secondaryColor} className={iconClass} />
    </div>
  );
}
