import type { CombatantVisualSnapshot } from '../types/duel.js';

const HAIRS = ['espetado', 'moicano', 'topete_elvis', 'anime_sasuke', 'curto_classico', 'black_power'] as const;
const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#f9d5b2'] as const;
const SUITS = ['suit_sindico_plantao', 'suit_gari_reluzente', 'suit_vaqueiro_cosmico', 'suit_junino_remendado'] as const;
const SUIT_COLORS = ['#7f1d1d', '#312e81', '#064e3b', '#581c87', '#1e293b'] as const;

/** Aparência do vilão de uma missão: a mesma na janela da missão e no combate. */
export function getMissionEnemyVisual(templateId: string): CombatantVisualSnapshot {
  const hash = [...templateId].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    poseId: hash % 2 === 0 ? 'punho_erguido' : 'disparo_teia',
    avatarConfig: {
      gender: hash % 5 === 0 ? 'feminino' : 'masculino',
      skinTone: SKINS[hash % SKINS.length]!,
      hairStyle: HAIRS[hash % HAIRS.length]!,
      hairColor: hash % 3 === 0 ? '#dc2626' : '#1f2937',
      faceStyle: 'serio',
      eyeStyle: 'determinado',
      eyebrowStyle: 'brava',
      mouthStyle: 'determinado',
      suitPrimaryColor: SUIT_COLORS[hash % SUIT_COLORS.length]!,
      suitSecondaryColor: '#facc15',
    },
    equippedAssetKeys: {
      suit: SUITS[hash % SUITS.length]!,
      belt: hash % 3 === 0 ? 'belt_campeao_bairro' : 'belt_fivela_rodeio',
      weapon: hash % 2 === 0 ? 'weapon_chinelo_arremesso' : 'weapon_vassoura_piacava_turbo',
    },
  };
}
