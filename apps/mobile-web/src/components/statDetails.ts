import {
  COMBAT_CRIT_MULTIPLIER,
  SPECIAL_EFFECT_LABELS_PT,
  calculateBaseDamage,
  calculateCritChance,
  calculateDamageMitigation,
  calculateDodgeChance,
  calculateLuckChance,
  calculateMaxHp,
  calculatePveDropBonus,
  type HeroStats,
  type StatKey,
} from '@hero/shared';

/** Dados do herói que entram nas contas de combate, além dos atributos. */
export interface CombatContext {
  level: number;
  weaponDamage: number;
  specialEffects: readonly string[];
}

export interface StatDetails {
  description: string;
  /** Efeitos com valor fixo para este herói. */
  facts: { label: string; value: string }[];
  /** Chances que dependem do mesmo atributo no rival. */
  versus?: {
    rivals: { label: string; value: number }[];
    rows: { label: string; chances: string[] }[];
  };
  note: string;
}

// Mesma variação de dano por golpe usada em `simulateCombat` (0,9 a 1,1)
const DAMAGE_VARIANCE = [0.9, 1.1] as const;

const integer = (n: number) => Math.round(n).toLocaleString('pt-BR');
const percent = (ratio: number) =>
  `${(ratio * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

const damageRange = (base: number) =>
  DAMAGE_VARIANCE.map((variance) => integer(base * variance)).join('–');

function rivalsFor(value: number) {
  return [
    { label: 'Mais fraco', value: Math.floor(value / 2) },
    { label: 'Igual', value },
    { label: 'Mais forte', value: value * 2 },
  ];
}

/**
 * Explica um atributo com os números deste herói. As contas vêm do motor de combate
 * (`@hero/shared`), então o texto acompanha qualquer rebalanceamento das fórmulas.
 */
export function getStatDetails(
  stat: StatKey,
  stats: HeroStats,
  { level, weaponDamage, specialEffects }: CombatContext,
): StatDetails {
  const value = stats[stat];

  switch (stat) {
    case 'forca': {
      const base = calculateBaseDamage(value, weaponDamage);
      const perPoint = calculateBaseDamage(1, 0) - calculateBaseDamage(0, 0);
      return {
        description: 'O peso da mão. Quanto mais Força, mais dano cada golpe causa.',
        facts: [
          { label: 'Dano por golpe', value: damageRange(base) },
          { label: 'Dano no crítico', value: damageRange(base * COMBAT_CRIT_MULTIPLIER) },
        ],
        note: `Já soma +${integer(weaponDamage)} da arma. A Resistência do rival reduz esse dano. Cada ponto: +${perPoint.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de dano.`,
      };
    }
    case 'resistencia': {
      const perPoint = calculateMaxHp(1, level) - calculateMaxHp(0, level);
      return {
        description: 'O quanto o herói aguenta apanhar. Aumenta a vida e reduz o dano recebido.',
        facts: [
          { label: 'Vida máxima', value: integer(calculateMaxHp(value, level)) },
          { label: 'Dano bloqueado', value: percent(calculateDamageMitigation(value, level)) },
        ],
        note: `Bloqueio contra rivais de nível ${level}; cai contra níveis maiores. Cada ponto: +${integer(perPoint)} de vida.`,
      };
    }
    case 'malandragem': {
      const rivals = rivalsFor(value);
      return {
        description: 'O jogo de cintura. Aumenta a chance de acertar críticos e de esquivar.',
        facts: [],
        versus: {
          rivals,
          rows: [
            {
              label: 'Crítico',
              chances: rivals.map((r) => percent(calculateCritChance(value, r.value))),
            },
            {
              label: 'Esquiva',
              chances: rivals.map((r) => percent(calculateDodgeChance(r.value, value))),
            },
          ],
        },
        note: `As chances dependem da Malandragem do rival. O crítico multiplica o dano por ${COMBAT_CRIT_MULTIPLIER.toLocaleString('pt-BR')}.`,
      };
    }
    case 'sorte': {
      const rivals = rivalsFor(value);
      // Sem equipamento especial, o motor de combate usa o golpe padrão de +25% de dano
      const effects = specialEffects.length > 0 ? specialEffects : ['bonus_damage_25pct'];
      const names = effects.map((key) => SPECIAL_EFFECT_LABELS_PT[key]?.name ?? key).join(', ');
      return {
        description: 'O santo forte. Ativa efeitos especiais na luta e ajuda a achar itens.',
        facts: [
          {
            label: `Item extra em missão nv. ${level}`,
            value: `+${percent(calculatePveDropBonus(value, level))}`,
          },
        ],
        versus: {
          rivals,
          rows: [
            {
              label: 'Efeito',
              chances: rivals.map((r) => percent(calculateLuckChance(value, r.value))),
            },
          ],
        },
        note: `As chances dependem da Sorte do rival. Pode ativar: ${names}.`,
      };
    }
  }
}
