import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { UiIconName } from '../assets/pixel/uiIcons';
import { UiIcon } from './UiIcon';

interface ModalShellProps {
  title: string;
  icon: UiIconName;
  /** Cor da faixa do topo. */
  headerClass: string;
  widthClass?: string;
  headerExtra?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

/** Janela padrão da HUD: faixa colorida, título pixel e botão de fechar. */
export function ModalShell({
  title,
  icon,
  headerClass,
  widthClass = 'max-w-4xl',
  headerExtra,
  onClose,
  children,
}: ModalShellProps) {
  // Portal: as páginas ficam numa camada abaixo da HUD, que cobriria a janela
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`hq-card flex max-h-[94%] w-full flex-col overflow-hidden !bg-slate-950/95 text-white ${widthClass}`}
      >
        <header
          className={`flex items-center justify-between gap-3 border-b-[3px] border-slate-950 px-4 py-2.5 text-slate-950 ${headerClass}`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <UiIcon name={icon} className="-my-2 h-10 w-10" />
            <h2 className="hq-title truncate text-xl leading-none xl:text-2xl">{title}</h2>
            {headerExtra}
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Fechar"
            className="hud-sprite-button flex h-8 w-8 shrink-0 items-center justify-center"
          >
            <UiIcon name="close" className="h-8 w-8" />
          </button>
        </header>
        {children}
      </section>
    </div>,
    document.body,
  );
}
