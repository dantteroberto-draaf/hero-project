import { RotateCcw } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

interface LandscapeGameFrameProps {
  children: ReactNode;
}

function useIsSmallPortrait(): boolean {
  const getMatch = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768 && window.innerHeight > window.innerWidth;
  };

  const [isSmallPortrait, setIsSmallPortrait] = useState<boolean>(getMatch);

  useEffect(() => {
    const onResize = () => setIsSmallPortrait(getMatch());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  return isSmallPortrait;
}

export function LandscapeGameFrame({ children }: LandscapeGameFrameProps) {
  const isSmallPortrait = useIsSmallPortrait();
  const [bypassPortraitPrompt, setBypassPortraitPrompt] = useState(false);

  const showPortraitOverlay = isSmallPortrait && !bypassPortraitPrompt;

  return (
    <div className="hq-stage-backdrop relative flex h-full w-full items-center justify-center p-1 sm:p-2 md:p-3">
      <div
        className="relative flex overflow-hidden rounded-xl border-[3px] border-slate-950 bg-[#fef3c7] shadow-[0_12px_40px_rgba(0,0,0,0.65)]"
        style={{
          width: 'min(100vw - 8px, calc((100dvh - 8px) * 16 / 9))',
          height: 'min(100dvh - 8px, calc((100vw - 8px) * 9 / 16))',
          maxWidth: '1440px',
          maxHeight: '810px',
        }}
      >
        {children}
      </div>

      {showPortraitOverlay && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center text-white">
          <div className="hq-card max-w-xs bg-[#fef3c7] p-6 text-slate-900">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-slate-900 bg-yellow-400">
              <RotateCcw className="h-7 w-7 stroke-[2.5]" />
            </div>
            <h2 className="hq-title mb-2 text-3xl text-slate-900">
              Gire o celular para a horizontal!
            </h2>
            <p className="mb-4 text-sm font-semibold text-slate-700">
              Este jogo é jogado no formato paisagem (16:9), estilo <em>Hero Zero</em>.
            </p>
            <button
              type="button"
              onClick={() => setBypassPortraitPrompt(true)}
              className="hq-button w-full cursor-pointer bg-blue-600 px-4 py-2 text-xs text-white"
            >
              Visualizar mesmo assim (dev)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
