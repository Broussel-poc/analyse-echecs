import type { GameRecord, Score } from './types';

/** Pendule restante (en secondes) après chaque demi-coup, lue dans les commentaires [%clk] du PGN. */
export function clocks(pgn: string): number[] {
  const out: number[] = [];
  for (const m of pgn.matchAll(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g)) out.push(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  return out;
}

/** Cadence "600+5" : temps de base et incrément en secondes (null pour les parties par correspondance). */
export function parseTimeControl(tc: string): { base: number; inc: number } | null {
  const m = /^(\d+)(?:\+(\d+))?$/.exec(tc);
  return m ? { base: Number(m[1]), inc: Number(m[2] ?? 0) } : null;
}

export function formatClock(s: number): string {
  const t = Math.max(0, s);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = Math.floor(t % 60);
  const mm = String(m).padStart(h ? 2 : 1, '0');
  return (h ? `${h}:` : '') + `${mm}:${String(sec).padStart(2, '0')}` + (t < 20 ? `,${Math.floor((t % 1) * 10)}` : '');
}

export function formatDuration(s: number): string {
  if (s < 60) return `${s < 10 ? s.toFixed(1).replace('.', ',') : Math.round(s)} s`;
  const m = Math.floor(s / 60);
  return `${m} min ${String(Math.round(s % 60)).padStart(2, '0')} s`;
}

/** Pendules des deux joueurs à la position idx (0 = départ) et temps pris pour le coup idx. */
export function clockAt(cl: number[], idx: number, tc: { base: number; inc: number } | null) {
  if (!cl.length || !tc) return null;
  const last = (parity: number) => {
    for (let k = idx - 1; k >= 0; k--) if (k % 2 === parity && cl[k] !== undefined) return cl[k];
    return tc.base;
  };
  let spent: number | null = null;
  if (idx > 0 && cl[idx - 1] !== undefined) {
    const k = idx - 1;
    const before = k >= 2 ? cl[k - 2] : tc.base;
    spent = Math.max(0, before - cl[k] + tc.inc);
  }
  return { white: last(0), black: last(1), spent };
}

/** Comment la partie s'est terminée, du point de vue de l'utilisateur. */
export function endingText(g: GameRecord, username: string): string {
  const term = /\[Termination "([^"]*)"\]/.exec(g.pgn)?.[1] ?? '';
  const won = username && term.toLowerCase().startsWith(username.toLowerCase() + ' won');
  const lost = !won && / won/.test(term);
  const r = (w: string, l: string) => (won ? `Victoire ${w}` : lost ? `Défaite ${l}` : w);
  if (/checkmate/.test(term)) return r('par mat', 'par mat');
  if (/resignation/.test(term)) return won ? 'Victoire : l’adversaire abandonne' : 'Défaite : vous avez abandonné';
  if (/on time/.test(term)) return r('au temps', 'au temps');
  if (/abandoned/.test(term)) return won ? 'Victoire : l’adversaire a quitté la partie' : 'Défaite : partie quittée';
  if (/stalemate/.test(term)) return 'Nulle par pat';
  if (/repetition/.test(term)) return 'Nulle par répétition';
  if (/agreement/.test(term)) return 'Nulle d’un commun accord';
  if (/timeout vs insufficient/.test(term)) return 'Nulle : temps écoulé, mais pas assez de matériel pour mater';
  if (/insufficient/.test(term)) return 'Nulle : pas assez de matériel pour mater';
  if (/50-move/.test(term)) return 'Nulle : règle des 50 coups';
  return { V: 'Victoire', N: 'Nulle', D: 'Défaite' }[g.result];
}

/** Évaluation en mots, pour les Blancs ou les Noirs : « net avantage aux Blancs (+2,1) ». */
export function evalWords(s: Score): string {
  if (s.mate !== undefined) {
    if (s.mate === 0) return 'mat';
    return `mat en ${Math.abs(s.mate)} pour les ${s.mate > 0 ? 'Blancs' : 'Noirs'}`;
  }
  const cp = s.cp ?? 0;
  const side = cp > 0 ? 'aux Blancs' : 'aux Noirs';
  const v = Math.abs(cp);
  const num = `${cp > 0 ? '+' : cp < 0 ? '−' : ''}${(v / 100).toFixed(1).replace('.', ',')}`;
  if (v < 50) return `égalité (${num})`;
  if (v < 150) return `léger avantage ${side} (${num})`;
  if (v < 300) return `net avantage ${side} (${num})`;
  return `avantage décisif ${side} (${num})`;
}

/** Explication sans la mention « chances de gain » (aussi pour les analyses déjà enregistrées). */
export function cleanExplanation(e: string): string {
  return e
    .replace(/ ?Chances de gain : .*$/, '')
    .replace(/^Ce coup fait baisser (?:vos|les) chances de gain de \d+ points\.?/, 'Ce coup affaiblit la position : le moteur proposait mieux.');
}
