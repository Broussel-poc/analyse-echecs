import { Chess } from 'chess.js';
import type { Engine } from './engine';
import type { Color, GameAnalysis, MoveClass, PlyAnalysis, Score, Thresholds } from './types';
import { classify, moveAccuracy, winPercentFor, gameAccuracy } from './winchance';

const PIECE_FR: Record<string, [string, string]> = {
  p: ['le', 'pion'],
  n: ['le', 'cavalier'],
  b: ['le', 'fou'],
  r: ['la', 'tour'],
  q: ['la', 'dame'],
  k: ['le', 'roi']
};

/** Notation française : R, D, T, F, C. */
export function frSan(san: string): string {
  return san.replace(/[KQRBN]/g, (c) => ({ K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' })[c] as string);
}

function pieceName(p: string): string {
  const [art, name] = PIECE_FR[p];
  return `${art} ${name}`;
}

/** Évaluation de la position finale sans moteur (mat ou pat). */
function terminalScore(c: Chess): Score | null {
  if (c.isCheckmate()) return { mate: c.turn() === 'w' ? -1 : 1 };
  if (c.isStalemate() || c.isInsufficientMaterial() || c.isThreefoldRepetition()) return { cp: 0 };
  return null;
}

function toWhite(s: Score, turn: 'w' | 'b'): Score {
  if (turn === 'w') return s;
  return s.mate !== undefined ? { mate: -s.mate } : { cp: -(s.cp ?? 0) };
}

function uciToMove(c: Chess, uci: string) {
  if (!uci || uci === '(none)') return null;
  try {
    return c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

export interface AnalyseOptions {
  movetimeMs: number;
  thresholds: Thresholds;
  onProgress?: (done: number, total: number) => void;
}

/** Positions successives (FEN) et coups d'une partie au format PGN. */
export function replay(pgn: string) {
  const c = new Chess();
  c.loadPgn(pgn);
  const history = c.history({ verbose: true });
  const fens = [history.length ? history[0].before : c.fen(), ...history.map((m) => m.after)];
  return { history, fens };
}

export async function analyseGame(gameId: string, pgn: string, engine: Engine, opt: AnalyseOptions): Promise<GameAnalysis> {
  const { history, fens } = replay(pgn);
  const evals: Score[] = [];
  const best: string[] = [];
  for (let i = 0; i < fens.length; i++) {
    const c = new Chess(fens[i]);
    const term = terminalScore(c);
    if (term) {
      evals.push(term);
      best.push('');
    } else {
      const r = await engine.evaluate(fens[i], opt.movetimeMs);
      evals.push(toWhite(r.score, c.turn()));
      best.push(r.bestUci);
    }
    opt.onProgress?.(i + 1, fens.length);
  }
  const plies = history.map((m, i) => buildPly(i, m.san, m.lan, fens[i], fens[i + 1], evals[i], evals[i + 1], best[i], best[i + 1], opt.thresholds));
  return { gameId, plies, movetimeMs: opt.movetimeMs, analysedAt: Date.now() };
}

export function buildPly(
  i: number,
  san: string,
  uci: string,
  fenBefore: string,
  fenAfter: string,
  evalBefore: Score,
  evalAfter: Score,
  bestUci: string,
  replyUci: string,
  t: Thresholds
): PlyAnalysis {
  const mover: Color = new Chess(fenBefore).turn() === 'w' ? 'white' : 'black';
  const white = mover === 'white';
  const winBefore = winPercentFor(evalBefore, white);
  const winAfter = winPercentFor(evalAfter, white);
  const isBest = bestUci !== '' && uci.slice(0, 4) === bestUci.slice(0, 4);
  const drop = isBest ? 0 : Math.max(0, winBefore - winAfter);
  const bestMove = uciToMove(new Chess(fenBefore), bestUci);
  const p: PlyAnalysis = {
    ply: i + 1,
    san,
    uci,
    fenBefore,
    fenAfter,
    mover,
    evalBefore,
    evalAfter,
    bestUci,
    bestSan: bestMove?.san ?? '',
    winBefore: Math.round(winBefore),
    winAfter: Math.round(winAfter),
    drop: Math.round(drop * 10) / 10,
    accuracy: Math.round(moveAccuracy(winBefore, isBest ? winBefore : winAfter)),
    cls: classify(drop, t),
    explanation: ''
  };
  p.explanation = explain(p, replyUci);
  return p;
}

/** Une phrase simple qui dit pourquoi le coup est faible. */
export function explain(p: PlyAnalysis, replyUci: string): string {
  if (p.cls === 'bon') return p.bestUci && p.uci.slice(0, 4) === p.bestUci.slice(0, 4) ? 'Meilleur coup selon le moteur.' : 'Bon coup.';
  const chances = ` Chances de gain : ${p.winBefore} % puis ${p.winAfter} %.`;
  const white = p.mover === 'white';
  const mateFor = (s: Score) => (s.mate !== undefined ? (white ? s.mate > 0 : s.mate < 0) : false);
  if (mateFor(p.evalBefore) && !mateFor(p.evalAfter)) {
    return `Mat manqué : il y avait un mat en ${Math.abs(p.evalBefore.mate as number)} avec ${frSan(p.bestSan)}.` + chances;
  }
  const after = p.evalAfter;
  if (after.mate !== undefined && !mateFor(after)) {
    return `Ce coup permet à l\u2019adversaire de mater en ${Math.abs(after.mate)}.` + chances;
  }
  // Réponse adverse qui gagne du matériel ?
  const reply = uciToMove(new Chess(p.fenAfter), replyUci);
  if (reply?.captured) {
    const moved = p.uci.slice(2, 4) === reply.to;
    const what = pieceName(reply.captured);
    return (moved ? `La pièce jouée peut être prise : l\u2019adversaire prend ${what} en ${reply.to}.` : `Laisse ${what} en ${reply.to} sans protection suffisante.`) + chances;
  }
  // Gain de matériel manqué ?
  const bm = uciToMove(new Chess(p.fenBefore), p.bestUci);
  if (bm?.captured && !p.san.includes('x')) {
    return `Gain de matériel manqué : ${frSan(bm.san)} prenait ${pieceName(bm.captured)}.` + chances;
  }
  return `Ce coup fait baisser les chances de gain de ${Math.round(p.drop)} points.` + chances;
}

/** Précision des deux joueurs pour une partie analysée. */
export function accuracies(a: GameAnalysis): { white: number; black: number } {
  const w = a.plies.filter((p) => p.mover === 'white').map((p) => p.accuracy);
  const b = a.plies.filter((p) => p.mover === 'black').map((p) => p.accuracy);
  return { white: gameAccuracy(w), black: gameAccuracy(b) };
}

/** Reclasse une analyse existante avec d'autres seuils, sans relancer le moteur. */
export function reclassify(a: GameAnalysis, t: Thresholds): GameAnalysis {
  const plies = a.plies.map((p) => {
    const cls: MoveClass = classify(p.drop, t);
    const q = { ...p, cls };
    if (cls !== p.cls) {
      const idx = a.plies.indexOf(p);
      q.explanation = explain(q, a.plies[idx + 1]?.bestUci ?? '');
    }
    return q;
  });
  return { ...a, plies };
}
