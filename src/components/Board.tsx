import { Chess } from 'chess.js';

const NAMES: Record<string, string> = { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' };

/** Échiquier statique : cases vertes et crème, dernier coup surligné, coordonnées dans les coins. */
export function Board({ fen, lastMove, flipped, bestMove }: { fen: string; lastMove?: string; flipped?: boolean; bestMove?: string }) {
  const c = new Chess(fen);
  const grid = c.board();
  const base = import.meta.env.BASE_URL;
  const files = 'abcdefgh';
  const from = lastMove?.slice(0, 2);
  const to = lastMove?.slice(2, 4);
  const bFrom = bestMove?.slice(0, 2);
  const bTo = bestMove?.slice(2, 4);
  const cells = [];
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const row = flipped ? 7 - r : r;
      const col = flipped ? 7 - f : f;
      const sq = files[col] + (8 - row);
      const p = grid[row][col];
      const light = (row + col) % 2 === 0;
      const hl = sq === from || sq === to;
      const best = sq === bFrom || sq === bTo;
      const bg = hl ? (light ? '#F5F682' : '#B9CA43') : light ? '#EBECD0' : '#739552';
      const coord = light ? '#739552' : '#EBECD0';
      cells.push(
        <div key={sq} className="sq" style={{ background: bg, boxShadow: best ? 'inset 0 0 0 3px #1D6B57' : undefined }}>
          {p && <img src={`${base}pieces/${p.color}${p.type.toUpperCase()}.svg`} alt={`${NAMES[p.type]} ${p.color === 'w' ? 'blanc' : 'noir'} en ${sq}`} draggable={false} />}
          {f === 0 && <span className="rk" style={{ color: coord }} aria-hidden="true">{8 - row}</span>}
          {r === 7 && <span className="fl" style={{ color: coord }} aria-hidden="true">{files[col]}</span>}
        </div>
      );
    }
  }
  return (
    <div className="board" role="img" aria-label="Échiquier">
      {cells}
    </div>
  );
}
