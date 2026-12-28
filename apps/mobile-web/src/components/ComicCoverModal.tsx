import type { HeroInventoryItem } from '@hero/shared';
import { UiIcon } from './UiIcon';
import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { FullHeroPayload } from '../services/api';
import { HeroCanvas } from './HeroCanvas';

interface CoverTheme {
  id: string;
  label: string;
  bgTop: string;
  bgBottom: string;
  rays: string;
  bannerBg: string;
  bannerText: string;
  accent: string;
}

const COVER_THEMES: readonly CoverTheme[] = [
  {
    id: 'pop',
    label: 'Clássico Pop',
    bgTop: '#0284c7',
    bgBottom: '#1e3a8a',
    rays: '#38bdf8',
    bannerBg: '#facc15',
    bannerText: '#0b0f19',
    accent: '#ef4444',
  },
  {
    id: 'acao',
    label: 'Vermelho Ação',
    bgTop: '#dc2626',
    bgBottom: '#7f1d1d',
    rays: '#fb923c',
    bannerBg: '#fef08a',
    bannerText: '#0b0f19',
    accent: '#2563eb',
  },
  {
    id: 'suburbio',
    label: 'Cyber Subúrbio',
    bgTop: '#0f766e',
    bgBottom: '#042f2e',
    rays: '#2dd4bf',
    bannerBg: '#f472b6',
    bannerText: '#0b0f19',
    accent: '#facc15',
  },
  {
    id: 'cosmico',
    label: 'Roxo Cósmico',
    bgTop: '#7e22ce',
    bgBottom: '#2e1065',
    rays: '#c084fc',
    bannerBg: '#fde047',
    bannerText: '#0b0f19',
    accent: '#22d3ee',
  },
] as const;

interface ComicCoverModalProps {
  heroData: FullHeroPayload;
  visualItems: readonly HeroInventoryItem[];
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function ComicCoverModal({
  heroData,
  visualItems,
  onClose,
}: ComicCoverModalProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [themeId, setThemeId] = useState(COVER_THEMES[0]!.id);
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [customHeadline, setCustomHeadline] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const theme = COVER_THEMES.find((t) => t.id === themeId) ?? COVER_THEMES[0]!;
  const issueNumber = Math.max(1, heroData.hero.level * 3 + Math.floor(heroData.hero.honor / 100));

  const autoHeadlines = useMemo(() => {
    const n = heroData.hero.name;
    const teamText = heroData.team ? `e a tropa ${heroData.team.name}` : 'sozinho na laje';
    return [
      `Edição #${issueNumber}: ${n} salvou o churrasco de domingo do Saci do Apagão!`,
      `${n} venceu a fila da lotérica ${teamText} sem perder a pose!`,
      `URGENTE: ${heroData.hero.title} derrota o juro composto no soco!`,
      `A verdade revelada: ${n} enfrentou o Wi-Fi caído e saiu lendário!`,
      `Especial de Nível ${heroData.hero.level}: a saga do Chinelo Teleguiado!`,
      `${n} em: A Vingança do Boleto Vencido!`,
    ];
  }, [heroData.hero.level, heroData.hero.name, heroData.hero.title, heroData.team, issueNumber]);

  const activeHeadline =
    customHeadline.trim() || autoHeadlines[headlineIndex % autoHeadlines.length]!;

  const renderCoverBlob = async (): Promise<Blob> => {
    const svgEl = svgRef.current;
    if (!svgEl) {
      throw new Error('SVG do herói não encontrado.');
    }

    // Múltiplo exato da grade 192×256: cada pixel do sprite sai do mesmo tamanho
    const sheet = svgEl.cloneNode(true) as SVGSVGElement;
    sheet.setAttribute('width', '1536');
    sheet.setAttribute('height', '2048');
    const serializer = new XMLSerializer();
    let svgString = serializer.serializeToString(sheet);
    if (!svgString.includes('xmlns=')) {
      svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Falha ao renderizar o herói na capa.'));
        image.src = svgUrl;
      });

      const width = 900;
      const height = 1200;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D indisponível.');

      // Fundo em gradiente
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Raios de ação HQ
      ctx.save();
      ctx.translate(width / 2, height * 0.56);
      ctx.fillStyle = theme.rays;
      ctx.globalAlpha = 0.28;
      for (let i = 0; i < 16; i += 1) {
        const a0 = (i * Math.PI * 2) / 16;
        const a1 = a0 + Math.PI / 28;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a0) * 900, Math.sin(a0) * 900);
        ctx.lineTo(Math.cos(a1) * 900, Math.sin(a1) * 900);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Pontos halftone sutis
      ctx.save();
      ctx.fillStyle = '#0b0f19';
      ctx.globalAlpha = 0.14;
      for (let y = 24; y < height; y += 30) {
        for (let x = 24; x < width; x += 30) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Moldura preta grossa de gibi
      ctx.strokeStyle = '#0b0f19';
      ctx.lineWidth = 28;
      ctx.strokeRect(14, 14, width - 28, height - 28);

      // Cabeçalho HQ
      drawRoundedRect(ctx, 48, 48, width - 96, 152, 16);
      ctx.fillStyle = theme.bannerBg;
      ctx.fill();
      ctx.strokeStyle = '#0b0f19';
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.fillStyle = theme.bannerText;
      ctx.font = '900 72px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HERÓI EM AÇÃO!', width / 2, 134);
      ctx.font = '800 26px "Arial Black", sans-serif';
      ctx.fillStyle = theme.accent;
      ctx.fillText(
        `EDIÇÃO #${issueNumber}  •  R$ 1,99 EM PILAS  •  NÍVEL ${heroData.hero.level}`,
        width / 2,
        178,
      );

      // Selo Dona Márcia
      ctx.save();
      ctx.translate(width - 135, 290);
      ctx.rotate(0.14);
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf5';
      ctx.fill();
      ctx.strokeStyle = '#0b0f19';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 18px "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('APROVADO', 0, -10);
      ctx.fillStyle = '#0b0f19';
      ctx.font = '900 16px "Arial Black", sans-serif';
      ctx.fillText('DONA', 0, 14);
      ctx.fillText('MÁRCIA', 0, 34);
      ctx.restore();

      // Herói inteiro entre o cabeçalho e a caixa de nome (sem borrão)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 204, 206, 492, 656);
      ctx.imageSmoothingEnabled = true;

      // Caixa de nome + título
      drawRoundedRect(ctx, 56, 868, width - 112, 74, 12);
      ctx.fillStyle = '#0b0f19';
      ctx.fill();
      ctx.font = '900 44px Impact, "Arial Black", sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText(heroData.hero.name.toUpperCase(), width / 2, 920);

      // Caixa de manchete satírica
      drawRoundedRect(ctx, 56, 956, width - 112, 132, 14);
      ctx.fillStyle = '#fffdf5';
      ctx.fill();
      ctx.strokeStyle = '#0b0f19';
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.fillStyle = '#0b0f19';
      ctx.font = '800 30px "Arial Black", sans-serif';
      const lines = wrapText(ctx, activeHeadline, width - 160).slice(0, 2);
      lines.forEach((line, idx) => {
        ctx.fillText(line, width / 2, 1012 + idx * 42);
      });

      // Rodapé
      ctx.font = '800 22px "Arial Black", sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'left';
      const teamLabel = heroData.team ? `TIME: ${heroData.team.name}` : heroData.hero.title;
      ctx.fillText(`${teamLabel}  •  HONRA: ${heroData.hero.honor}`, 56, 1140);

      // Código de barras cômico
      ctx.fillStyle = '#fffdf5';
      ctx.fillRect(width - 180, 1106, 124, 48);
      ctx.fillStyle = '#0b0f19';
      for (let i = 0; i < 18; i += 1) {
        const bw = i % 3 === 0 ? 4 : 2;
        ctx.fillRect(width - 170 + i * 6, 1112, bw, 36);
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      );
      if (!blob) throw new Error('Falha ao gerar arquivo PNG.');
      return blob;
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  };

  const handleDownload = async () => {
    setExporting(true);
    setStatusMsg(null);
    try {
      const blob = await renderCoverBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `capa-hq-${heroData.hero.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMsg('Capa de HQ baixada em PNG!');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Erro ao exportar PNG.');
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    setExporting(true);
    setStatusMsg(null);
    try {
      const blob = await renderCoverBlob();
      const file = new File([blob], `capa-hq-${heroData.hero.name}.png`, {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Capa de HQ — ${heroData.hero.name}`,
          text: activeHeadline,
          files: [file],
        });
        setStatusMsg('Capa compartilhada!');
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setStatusMsg('Compartilhamento direto indisponível — baixamos o PNG para você!');
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Cancelado ou indisponível.');
    } finally {
      setExporting(false);
    }
  };

  // Portal: a página fica numa camada abaixo da HUD, que cobriria o modal
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="hq-card flex h-[90%] max-h-[650px] w-full max-w-4xl flex-col overflow-hidden !bg-slate-950/95 text-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b-[3px] border-slate-950 bg-yellow-400 px-4 py-2.5 text-slate-950">
          <div className="flex items-center gap-2">
            <UiIcon name="comic" className="h-8 w-8" />
            <h2 className="hq-title text-2xl leading-none">Gerador de Capa de HQ</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="hud-sprite-button flex h-8 w-8 items-center justify-center"
          >
            <UiIcon name="close" className="h-8 w-8" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-12 gap-4 p-4">
          {/* Live Comic Cover Preview (3:4) */}
          <div className="col-span-6 flex min-h-0 items-center justify-center">
            <div
              className="relative flex aspect-[3/4] h-full max-h-[540px] flex-col items-center justify-between overflow-hidden rounded-lg border-[5px] border-slate-950 p-3 shadow-[6px_6px_0_0_#020617]"
              style={{
                background: `linear-gradient(180deg, ${theme.bgTop}, ${theme.bgBottom})`,
              }}
            >
              {/* Banner */}
              <div
                className="z-10 w-full rounded border-[3px] border-slate-950 px-2 py-1 text-center"
                style={{ backgroundColor: theme.bannerBg, color: theme.bannerText }}
              >
                <div className="hq-title text-2xl leading-none tracking-wide">HERÓI EM AÇÃO!</div>
                <div
                  className="text-[9px] font-black uppercase"
                  style={{ color: theme.accent }}
                >
                  Edição #{issueNumber} • R$ 1,99 em Pilas • Nv. {heroData.hero.level}
                </div>
              </div>

              {/* Seal */}
              <div className="absolute right-3 top-16 z-20 flex h-14 w-14 rotate-12 flex-col items-center justify-center rounded-full border-[3px] border-slate-950 bg-[#fffdf5] text-center leading-none shadow">
                <span className="text-[7px] font-black text-red-600">APROVADO</span>
                <span className="text-[7px] font-black text-slate-950">DONA</span>
                <span className="text-[7px] font-black text-slate-950">MÁRCIA</span>
              </div>

              {/* Hero SVG */}
              <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center">
                <HeroCanvas
                  svgRef={svgRef}
                  poseId={heroData.hero.activePoseId}
                  avatarConfig={heroData.hero.avatarConfig}
                  visualItems={visualItems}
                  className="h-full max-h-[340px] w-auto"
                />
              </div>

              {/* Bottom Title + Headline */}
              <div className="z-10 w-full space-y-1">
                <div className="rounded bg-slate-950 py-0.5 text-center">
                  <span className="hq-title text-lg uppercase text-yellow-300">
                    {heroData.hero.name}
                  </span>
                </div>
                <div className="rounded border-[3px] border-slate-950 bg-[#fffdf5] px-2 py-1.5 text-center text-[10px] font-black leading-tight text-slate-950">
                  {activeHeadline}
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="col-span-6 flex min-h-0 flex-col justify-between gap-3">
            <div className="space-y-3 overflow-y-auto">
              <div>
                <div className="mb-1.5 text-[10px] font-extrabold uppercase text-yellow-300">
                  Tema de Cores HQ
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {COVER_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeId(t.id)}
                      className={`hq-button cursor-pointer px-2.5 py-2 text-xs ${
                        t.id === themeId
                          ? 'ring-2 ring-yellow-300'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${t.bgTop}, ${t.bgBottom})`,
                        color: '#fff',
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase text-yellow-300">
                    Manchete da Capa
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomHeadline('');
                      setHeadlineIndex((i) => i + 1);
                    }}
                    className="flex cursor-pointer items-center gap-1 rounded border border-yellow-300/60 bg-slate-800 px-2 py-0.5 text-[10px] font-extrabold text-yellow-300 hover:bg-slate-700"
                  >
                    <UiIcon name="refresh" /> Nova Manchete
                  </button>
                </div>
                <textarea
                  rows={3}
                  maxLength={100}
                  value={customHeadline}
                  onChange={(e) => setCustomHeadline(e.target.value)}
                  placeholder={activeHeadline}
                  className="w-full resize-none rounded-lg border-2 border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white focus:border-yellow-400 focus:outline-none"
                />
                <p className="text-[10px] font-semibold text-slate-400">
                  Deixe em branco para usar a manchete satírica automática acima, ou escreva a sua!
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {statusMsg && (
                <div className="rounded-lg border border-sky-400 bg-sky-950/70 px-3 py-1.5 text-xs font-bold text-sky-200">
                  {statusMsg}
                </div>
              )}
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleDownload()}
                className="hq-button flex w-full cursor-pointer items-center justify-center gap-2 bg-emerald-500 py-2.5 text-sm text-slate-950 disabled:opacity-60"
              >
                <UiIcon name="download" />
                {exporting ? 'Gerando PNG...' : 'Baixar Capa (PNG 900×1200)'}
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleShare()}
                className="hq-button flex w-full cursor-pointer items-center justify-center gap-2 bg-sky-500 py-2 text-xs text-white disabled:opacity-60"
              >
                <UiIcon name="share" />
                Compartilhar Capa
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
