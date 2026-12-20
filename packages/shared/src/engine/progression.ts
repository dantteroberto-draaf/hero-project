export interface LevelUpResult {
  level: number;
  xp: number;
  levelsGained: number;
  xpToNextLevel: number;
}

/**
 * Curva de XP para subir do nível L ao L+1:
 *   XP_proximo(L) = floor(100 * L^1.55)
 * Benchmarks: L1→100, L5→1211, L10→3548, L20→10389.
 */
export function getXpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor(100 * Math.pow(safeLevel, 1.55));
}

/**
 * Aplica ganho de XP ao herói, resolvendo múltiplos saltos de nível em cascata.
 */
export function applyXpGain(
  currentLevel: number,
  currentXp: number,
  xpGained: number,
): LevelUpResult {
  let level = Math.max(1, Math.floor(currentLevel));
  let xp = Math.max(0, Math.floor(currentXp)) + Math.max(0, Math.floor(xpGained));
  let levelsGained = 0;

  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    levelsGained += 1;
  }

  return {
    level,
    xp,
    levelsGained,
    xpToNextLevel: getXpForNextLevel(level),
  };
}
