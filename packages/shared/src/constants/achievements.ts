import type {
  AchievementCategoryId,
  AchievementDefinition,
  AchievementReward,
} from '../types/achievement.js';

export const ACHIEVEMENT_CATEGORIES: readonly { id: AchievementCategoryId; label: string }[] = [
  { id: 'heroi_treino', label: 'Herói & Treino' },
  { id: 'missoes', label: 'Missões' },
  { id: 'duelos_honra', label: 'Duelos & Honra' },
  { id: 'economia_loja', label: 'Economia & Loja' },
  { id: 'times_social', label: 'Times & Social' },
  { id: 'acompanhantes', label: 'Acompanhantes' },
] as const;

export const ACHIEVEMENT_TIER_LABELS = ['Bronze', 'Prata', 'Ouro', 'Lendário'] as const;

/** Quatro metas crescentes com as recompensas na mesma ordem. */
function tiers(targets: readonly number[], rewards: readonly AchievementReward[]) {
  return targets.map((target, i) => ({ target, reward: rewards[i] ?? {} }));
}

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  // ----- Herói & Treino -----
  {
    id: 'subindo_na_vida',
    category: 'heroi_treino',
    metric: 'level',
    name: 'Subindo na Vida',
    description: 'Alcance o nível {n}. Sem elevador, que está quebrado desde 2009.',
    tiers: tiers([5, 15, 30, 60], [
      { pilas: 200 },
      { pilas: 800, churros: 2 },
      { pilas: 2500, churros: 4, stats: { resistencia: 2 } },
      { pilas: 8000, churros: 10, title: 'Síndico do Universo' },
    ]),
  },
  {
    id: 'rato_de_academia',
    category: 'heroi_treino',
    metric: 'trainings_completed',
    name: 'Rato de Academia',
    description: 'Conclua {n} treinos sem usar o espelho como desculpa.',
    tiers: tiers([5, 25, 100, 300], [
      { pilas: 150, xp: 40 },
      { pilas: 600, stats: { forca: 1 } },
      { pilas: 2000, stats: { forca: 2 } },
      { pilas: 6000, stats: { forca: 4 }, title: 'Monstro da Laje' },
    ]),
  },
  {
    id: 'ficha_completa',
    category: 'heroi_treino',
    metric: 'stats_total',
    name: 'Ficha Completa',
    description: 'Some {n} pontos nos quatro atributos base.',
    tiers: tiers([60, 120, 300, 800], [
      { pilas: 200, xp: 50 },
      { pilas: 700, churros: 1 },
      { pilas: 2200, churros: 3 },
      { pilas: 7000, stats: { sorte: 3 }, title: 'Completo Igual Prato Feito' },
    ]),
  },
  {
    id: 'modelo_de_laje',
    category: 'heroi_treino',
    metric: 'poses_unlocked',
    name: 'Modelo de Laje',
    description: 'Tenha {n} poses desbloqueadas para a foto do churrasco.',
    tiers: tiers([3, 5, 7, 8], [
      { pilas: 100 },
      { pilas: 500, xp: 80 },
      { pilas: 1200, churros: 2 },
      { pilas: 2500, churros: 5, title: 'Capa de Revista de Condomínio' },
    ]),
  },

  // ----- Missões -----
  {
    id: 'faz_tudo_do_bairro',
    category: 'missoes',
    metric: 'missions_completed',
    name: 'Faz-Tudo do Bairro',
    description: 'Conclua {n} missões. Hora extra não remunerada.',
    tiers: tiers([5, 30, 120, 400], [
      { pilas: 200, xp: 60 },
      { pilas: 900, churros: 2 },
      { pilas: 3000, stats: { malandragem: 2 } },
      { pilas: 9000, churros: 8, title: 'CLT da Justiça' },
    ]),
  },
  {
    id: 'exterminador_de_lendas',
    category: 'missoes',
    metric: 'combat_missions_won',
    name: 'Terror do Folclore',
    description: 'Vença {n} missões de combate contra lendas mal-humoradas.',
    tiers: tiers([3, 20, 80, 250], [
      { pilas: 200, xp: 80 },
      { pilas: 1000, stats: { forca: 1 } },
      { pilas: 3200, stats: { resistencia: 2 } },
      { pilas: 9000, stats: { forca: 3 }, title: 'Pesadelo do Saci' },
    ]),
  },
  {
    id: 'achado_nao_e_roubado',
    category: 'missoes',
    metric: 'items_dropped',
    name: 'Achado Não É Roubado',
    description: 'Encontre {n} itens largados pelo caminho das missões.',
    tiers: tiers([2, 10, 40, 120], [
      { pilas: 150 },
      { pilas: 700, stats: { sorte: 1 } },
      { pilas: 2400, stats: { sorte: 2 } },
      { pilas: 7000, churros: 6, title: 'Fiscal de Caçamba' },
    ]),
  },
  {
    id: 'ponto_batido',
    category: 'missoes',
    metric: 'patrol_bonuses',
    name: 'Ponto Batido',
    description: 'Receba {n} pacotes bônus da Patrulha do Dia.',
    tiers: tiers([1, 7, 30, 100], [
      { pilas: 200 },
      { pilas: 800, churros: 3 },
      { pilas: 3000, churros: 6 },
      { pilas: 9000, churros: 12, title: 'Funcionário do Século' },
    ]),
  },

  // ----- Duelos & Honra -----
  {
    id: 'dono_da_rua',
    category: 'duelos_honra',
    metric: 'duels_fought',
    name: 'Chama para o X1',
    description: 'Dispute {n} duelos na arena.',
    tiers: tiers([5, 25, 100, 300], [
      { pilas: 150, xp: 40 },
      { pilas: 700, churros: 1 },
      { pilas: 2200, stats: { malandragem: 1 } },
      { pilas: 6500, churros: 6, title: 'Encrenca Registrada em Cartório' },
    ]),
  },
  {
    id: 'colecionador_de_vitorias',
    category: 'duelos_honra',
    metric: 'duels_won',
    name: 'Colecionador de Vitórias',
    description: 'Vença {n} duelos. Fotos com o derrotado são opcionais.',
    tiers: tiers([3, 15, 60, 200], [
      { pilas: 250, xp: 60 },
      { pilas: 1000, stats: { malandragem: 1 } },
      { pilas: 3200, stats: { forca: 2 } },
      { pilas: 9500, stats: { malandragem: 3 }, title: 'Rei do Portão da Escola' },
    ]),
  },
  {
    id: 'honra_ate_no_nome',
    category: 'duelos_honra',
    metric: 'honor',
    name: 'Honra Até no Nome',
    description: 'Chegue a {n} pontos de Honra.',
    tiers: tiers([1050, 1200, 1500, 2000], [
      { pilas: 200 },
      { pilas: 1200, churros: 2 },
      { pilas: 4000, churros: 5 },
      { pilas: 10000, churros: 10, title: 'Vossa Heroicência' },
    ]),
  },
  {
    id: 'prato_frio',
    category: 'duelos_honra',
    metric: 'revenges_won',
    name: 'Prato Que Se Come Frio',
    description: 'Vença {n} revanches. Igual pizza, fica melhor no dia seguinte.',
    tiers: tiers([1, 5, 20, 60], [
      { pilas: 250 },
      { pilas: 900, xp: 200 },
      { pilas: 2800, stats: { sorte: 1 } },
      { pilas: 8000, stats: { sorte: 3 }, title: 'Rancoroso Profissional' },
    ]),
  },

  // ----- Economia & Loja -----
  {
    id: 'freguesia_vip',
    category: 'economia_loja',
    metric: 'items_bought',
    name: 'Freguesia VIP',
    description: 'Compre {n} itens da Dona Márcia.',
    tiers: tiers([3, 15, 60, 200], [
      { pilas: 150 },
      { pilas: 600, churros: 2 },
      { pilas: 2000, churros: 4 },
      { pilas: 6000, churros: 8, title: 'Sobrinho da Dona Márcia' },
    ]),
  },
  {
    id: 'desapega',
    category: 'economia_loja',
    metric: 'items_sold',
    name: 'Desapega, Desapega!',
    description: 'Venda {n} itens que só estavam juntando poeira.',
    tiers: tiers([3, 20, 80, 250], [
      { pilas: 150 },
      { pilas: 650, xp: 120 },
      { pilas: 2100, churros: 3 },
      { pilas: 6500, stats: { malandragem: 2 }, title: 'Barão do Bazar' },
    ]),
  },
  {
    id: 'mao_aberta',
    category: 'economia_loja',
    metric: 'pilas_spent',
    name: 'Mão Aberta',
    description: 'Gaste {n} Pilas na lojinha. O extrato chora, a vitrine agradece.',
    tiers: tiers([1000, 10000, 50000, 250000], [
      { churros: 1 },
      { churros: 3 },
      { churros: 6, stats: { sorte: 1 } },
      { churros: 15, title: 'Pix Humano' },
    ]),
  },

  // ----- Times & Social -----
  {
    id: 'uniao_faz_o_acucar',
    category: 'times_social',
    metric: 'team_battles_fought',
    name: 'A União Faz o Açúcar',
    description: 'Apresente-se em {n} combates de time.',
    tiers: tiers([1, 5, 20, 60], [
      { pilas: 250, xp: 60 },
      { pilas: 900, churros: 2 },
      { pilas: 2800, stats: { resistencia: 1 } },
      { pilas: 8000, churros: 8, title: 'Titular Absoluto' },
    ]),
  },
  {
    id: 'taca_na_estante',
    category: 'times_social',
    metric: 'team_battles_won',
    name: 'Taça na Estante',
    description: 'Vença {n} combates de time.',
    tiers: tiers([1, 4, 15, 40], [
      { pilas: 300, xp: 80 },
      { pilas: 1100, stats: { resistencia: 1 } },
      { pilas: 3500, stats: { forca: 1, resistencia: 1 } },
      { pilas: 10000, stats: { resistencia: 3 }, title: 'Capitão da Pelada Cósmica' },
    ]),
  },
  {
    id: 'vaquinha_solidaria',
    category: 'times_social',
    metric: 'pilas_donated',
    name: 'Vaquinha Solidária',
    description: 'Doe {n} Pilas para o banco do seu time.',
    tiers: tiers([200, 2000, 10000, 50000], [
      { xp: 80 },
      { xp: 300, churros: 2 },
      { xp: 900, churros: 5 },
      { churros: 12, stats: { sorte: 2 }, title: 'Padrinho do Quartel' },
    ]),
  },

  // ----- Acompanhantes -----
  {
    id: 'coracao_de_mae',
    category: 'acompanhantes',
    metric: 'pets_adopted',
    name: 'Coração de Mãe',
    description: 'Adote {n} acompanhante(s). Sempre cabe mais um.',
    tiers: tiers([1, 2, 4, 6], [
      { pilas: 1500 },
      { pilas: 3000, churros: 3 },
      { pilas: 8000, stats: { sorte: 2 } },
      { pilas: 20000, churros: 15, title: 'Zoológico Ambulante' },
    ]),
  },
  {
    id: 'dupla_dinamitada',
    category: 'acompanhantes',
    metric: 'battles_with_pet',
    name: 'Dupla Dinamitada',
    description: 'Lute {n} vezes com um acompanhante ao seu lado.',
    tiers: tiers([5, 25, 100, 300], [
      { pilas: 1500, xp: 300 },
      { pilas: 4000, stats: { malandragem: 1 } },
      { pilas: 9000, stats: { malandragem: 2 } },
      { pilas: 25000, stats: { forca: 2, sorte: 2 }, title: 'Tutor do Ano' },
    ]),
  },
] as const;

/** Títulos que só podem ser usados por quem resgatou a conquista correspondente. */
export const ACHIEVEMENT_TITLES: readonly string[] = ACHIEVEMENTS.flatMap((achievement) =>
  achievement.tiers.flatMap((tier) => (tier.reward.title ? [tier.reward.title] : [])),
);

export function getAchievementById(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((achievement) => achievement.id === id);
}
