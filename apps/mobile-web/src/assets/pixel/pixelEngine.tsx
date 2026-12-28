import { useMemo, type Ref } from 'react';
import {
  PIXEL_INK,
  PixelPainter,
  blitAsciiGrid,
  buildColorRamp,
  buildColorRamp5,
  compileBufferToRuns,
  createPixelBuffer,
  type ColorRamp5,
  type PixelBuffer,
  type PixelRun,
} from './pixelPainter';

export {
  PIXEL_INK,
  PixelPainter,
  blitAsciiGrid,
  buildColorRamp,
  buildColorRamp5,
  compileBufferToRuns,
  createPixelBuffer,
  type ColorRamp5,
  type PixelBuffer,
  type PixelRun,
};

export interface PixelSpriteSvgProps {
  width: number;
  height: number;
  runs: readonly PixelRun[];
  className?: string;
  svgRef?: Ref<SVGSVGElement>;
  ariaLabel?: string;
  /** Recorte opcional da grade (padrão: sprite inteiro). */
  viewBox?: string;
}

/**
 * Renderiza runs pixel-art agrupados por cor em `<path>` único por cor.
 * Reduz milhares de `<rect>` para poucas dezenas de `<path>` (muito mais rápido em 192×256!).
 */
export function PixelSpriteSvg({
  width,
  height,
  runs,
  className = '',
  svgRef,
  ariaLabel,
  viewBox = `0 0 ${width} ${height}`,
}: PixelSpriteSvgProps) {
  const paths = useMemo(() => {
    const byColor = new Map<string, string[]>();
    for (const run of runs) {
      let list = byColor.get(run.fill);
      if (!list) {
        list = [];
        byColor.set(run.fill, list);
      }
      list.push(`M${run.x} ${run.y}h${run.w}v1h-${run.w}Z`);
    }
    return [...byColor.entries()].map(([fill, segs]) => ({ fill, d: segs.join('') }));
  }, [runs]);

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      shapeRendering="crispEdges"
      className={`pixel-art select-none ${className}`}
      aria-label={ariaLabel}
    >
      {paths.map(({ fill, d }) => (
        <path key={fill} d={d} fill={fill} />
      ))}
    </svg>
  );
}
