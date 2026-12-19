import type { MoveClass, Score, Thresholds } from './types';

/**
 * Chances de gain (en %) pour les Blancs, à partir d'une évaluation en centièmes de pion.
 * Formule publique de Lichess : https://lichess.org/page/accuracy
 */
export function winPercentFromCp(cp: number): number {
  const c = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
}

/** Chances de gain des Blancs pour un score (mat compris). */
export function whiteWinPercent(s: Score): number {
  if (s.mate !== undefined) {
    if (s.mate === 0) return 50; // ne devrait pas arriver : position finale gérée à part
    return s.mate > 0 ? 100 : 0;
  }
  return winPercentFromCp(s.cp ?? 0);
}

/** Chances de gain du point de vue d'une couleur. */
export function winPercentFor(s: Score, white: boolean): number {
  const w = whiteWinPercent(s);
  return white ? w : 100 - w;
}

/**
 * Précision d'un coup (0-100) à partir de la baisse de chances de gain.
 * Formule publique de Lichess.
 */
export function moveAccuracy(winBefore: number, winAfter: number): number {
  const diff = Math.max(0, winBefore - winAfter);
  const a = 103.1668 * Math.exp(-0.04354 * diff) - 3.1669 + 1; // +1 : bonus d'incertitude de Lichess
  return Math.max(0, Math.min(100, a));
}

/** Précision d'une partie : moyenne harmonique des précisions des coups (pénalise les grosses erreurs). */
export function gameAccuracy(accs: number[]): number {
  if (accs.length === 0) return 0;
  const harmonic = accs.length / accs.reduce((s, a) => s + 1 / Math.max(a, 1), 0);
  const mean = accs.reduce((s, a) => s + a, 0) / accs.length;
  return Math.round((harmonic + mean) / 2);
}

export function classify(drop: number, t: Thresholds): MoveClass {
  if (drop >= t.gaffe) return 'gaffe';
  if (drop >= t.erreur) return 'erreur';
  if (drop >= t.imprecision) return 'imprecision';
  return 'bon';
}

export const CLASS_LABEL: Record<MoveClass, string> = {
  bon: 'Bon coup',
  imprecision: 'Imprécision',
  erreur: 'Erreur',
  gaffe: 'Gaffe'
};

/** Évaluation lisible, du point de vue des Blancs : +1,2 ou M3. */
export function formatScore(s: Score): string {
  if (s.mate !== undefined) return (s.mate > 0 ? '+M' : '−M') + Math.abs(s.mate);
  const v = (s.cp ?? 0) / 100;
  return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.', ',');
}
