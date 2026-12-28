import { HeroCanvas, type HeroCanvasProps } from './HeroCanvas';
import { PetSprite } from './PetSprite';

export interface StagePet {
  assetKey: string;
  name: string;
}

interface HeroOnStageProps extends Omit<HeroCanvasProps, 'className'> {
  pet?: StagePet | null | undefined;
  /** Altura do palco do herói; a largura segue a proporção 3:4 do sprite. */
  className: string;
}

/**
 * Herói com o acompanhante ao lado dos pés. O bicho usa o mesmo tamanho de pixel do herói
 * (64 de 256 linhas da grade) e pisa na mesma linha de chão.
 */
export function HeroOnStage({ pet, className, ...hero }: HeroOnStageProps) {
  return (
    <div className={`relative aspect-[3/4] shrink-0 ${className}`}>
      <HeroCanvas {...hero} className={`absolute inset-0 h-full w-full ${pet ? '-translate-x-[9%]' : ''}`} />
      {pet && (
        <div title={pet.name} className="absolute bottom-[1.6%] left-[66%] h-[25%] w-[33.34%]">
          <span className="absolute inset-x-[6%] bottom-[1%] h-[14%] rounded-[50%] bg-[#141020]/45" />
          <PetSprite assetKey={pet.assetKey} name={pet.name} className="pet-idle relative h-full w-full" />
        </div>
      )}
    </div>
  );
}
