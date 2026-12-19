import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { replay, frSan, reclassify } from '../lib/analyse';
import { CLASS_LABEL } from '../lib/winchance';
import { TIME_CLASS_FR } from '../lib/stats';
import { queue } from '../lib/queue';
import { Board } from '../components/Board';
import { Header, Seg, useQueue, useSettings } from '../components/ui';
import { clocks, clockAt, parseTimeControl, formatClock, formatDuration, endingText, evalWords, cleanExplanation } from '../lib/game';
import { whiteWinPercent } from '../lib/winchance';
import type { MoveClass, PlyAnalysis } from '../lib/types';

const KEY_STYLE: Record<MoveClass, React.CSSProperties> = {
  bon: {},
  imprecision: { background: '#FDF3D7', color: '#7A5500' },
  erreur: { background: '#FCE8D9', color: '#8F3A06' },
  gaffe: { background: '#FBE4E2', color: '#8E1B12' }
};

const moveLabel = (ply: number, san: string) => `${Math.ceil(ply / 2)}.${ply % 2 === 0 ? '..' : ''} ${frSan(san)}`;

function Icon({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function Partie({ id, back }: { id: string; back: string }) {
  const game = useLiveQuery(() => db.games.get(id), [id]);
  const stored = useLiveQuery(() => db.analyses.get(id), [id]);
  const settings = useSettings();
  const q = useQueue();
  const [idx, setIdx] = useState(0);
  const [who, setWho] = useState<'moi' | 'adv'>('moi');

  const analysis = useMemo(() => (stored && settings ? reclassify(stored, settings.thresholds) : undefined), [stored, settings]);
  const moves = useMemo(() => {
    if (!game) return null;
    try {
      return replay(game.pgn);
    } catch {
      return null;
    }
  }, [game]);

  useEffect(() => {
    if (game && !game.analysed) queue.prioritize(game.id);
  }, [game?.id, game?.analysed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!moves) return;
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(moves.history.length, i + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moves]);

  if (game === undefined) return <Header title="Chargement…" back={back} backLabel="Retour" />;
  if (!game || !moves) {
    return (
      <>
        <Header title="Partie introuvable" back={back} backLabel="Retour" />
        <div className="main"><p className="empty">Cette partie n’est pas dans l’appli.</p></div>
      </>
    );
  }

  const n = moves.history.length;
  const plies: PlyAnalysis[] | undefined = analysis?.plies;
  const cur = idx > 0 ? plies?.[idx - 1] : undefined;
  const last = idx > 0 ? moves.history[idx - 1] : undefined;
  const mine = game.color;
  const keyMoments = (plies ?? []).filter((p) => p.cls !== 'bon' && (who === 'moi' ? p.mover === mine : p.mover !== mine));
  const analysing = !analysis && q.currentId === game.id;
  const rows = [];
  for (let i = 0; i < n; i += 2) rows.push(i);

  const cl = clocks(game.pgn);
  const tc = parseTimeControl(game.timeControl);
  const clk = clockAt(cl, idx, tc);
  const ending = endingText(game, settings?.username ?? '');
  const evalNow = plies?.length ? (idx === 0 ? plies[0].evalBefore : plies[idx - 1].evalAfter) : undefined;
  const whitePct = evalNow ? whiteWinPercent(evalNow) : 50;
  const toMove = idx % 2 === 0 ? 'white' : 'black';
  const opp = mine === 'white' ? 'black' : 'white';
  const d = new Date(game.endTime * 1000);
  const shortDate = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }) + ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
  const strip = (color: 'white' | 'black', name: string, elo: number) => (
    <div className="pstrip">
      <span className={`pdot ${color}`} aria-hidden="true" />
      <span className="pname">{name} <span className="small">({elo})</span></span>
      {clk && <span className={`clock ${toMove === color && idx < n ? 'on' : ''}`} aria-label={`Pendule ${color === 'white' ? 'des Blancs' : 'des Noirs'}`}>{formatClock(clk[color])}</span>}
    </div>
  );

  return (
    <>
      <header className="topbar">
        <a className="back" href={back} aria-label="Retour à la liste">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </a>
        <div className="grow">
          <span className="t1">{shortDate} · {game.opening}</span>
          <span className="t2">{TIME_CLASS_FR[game.timeClass] ?? game.timeClass} · {ending}</span>
        </div>
        <span className={`res res-${game.result}`}>{game.result}</span>
      </header>
      <div className="main partie">
        {strip(opp, game.oppName, game.oppRating)}
        <div className="boardrow">
          <div className={`evalbar ${mine === 'black' ? 'flip' : ''}`} role="img" aria-label={evalNow ? `Avantage : ${idx === n && moves.history[n - 1]?.san.endsWith('#') ? 'échec et mat' : evalWords(evalNow)}` : 'Avantage : pas encore analysé'}>
            <div className="evw" style={{ height: `${whitePct}%` }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Board fen={moves.fens[idx]} lastMove={last ? last.from + last.to : undefined} flipped={mine === 'black'} bestMove={cur && cur.cls !== 'bon' ? cur.bestUci : undefined} />
          </div>
        </div>
        {strip(mine, settings?.username || 'Moi', game.myRating)}

        <div className="ctrls">
          <button type="button" aria-label="Début" onClick={() => setIdx(0)}><Icon d="M6 6v12M18 6l-8 6 8 6" /></button>
          <button type="button" aria-label="Coup précédent" onClick={() => setIdx(Math.max(0, idx - 1))}><Icon d="M15 6l-6 6 6 6" /></button>
          <button type="button" className="main-btn" style={{ color: '#fff' }} aria-label="Coup suivant" onClick={() => setIdx(Math.min(n, idx + 1))}><Icon d="M9 6l6 6-6 6" /></button>
          <button type="button" aria-label="Fin" onClick={() => setIdx(n)}><Icon d="M18 6v12M6 6l8 6-8 6" /></button>
        </div>

        <div className="card comment" aria-live="polite">
          {idx === 0 && <p className="small" style={{ fontSize: 14 }}>Position de départ. Avancez coup par coup ou touchez un moment clé.</p>}
          {idx > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="t1">{moveLabel(idx, moves.history[idx - 1].san)}</span>
              {cur && <span className={`chip c-${cur.cls}`}>{CLASS_LABEL[cur.cls]}</span>}
              <span className="small">{moves.history[idx - 1].color === (mine === 'white' ? 'w' : 'b') ? 'votre coup' : 'coup adverse'}{clk?.spent != null ? ` · joué en ${formatDuration(clk.spent)}` : ''}</span>
            </div>
          )}
          {cur && (
            <>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45 }}>{cleanExplanation(cur.explanation)}</p>
              {cur.cls !== 'bon' ? (
                <p className="small" style={{ fontSize: 13 }}>Position : {evalWords(cur.evalBefore)} → {evalWords(cur.evalAfter)}</p>
              ) : (
                <p className="small" style={{ fontSize: 13 }}>Position : {cur.san.endsWith('#') ? 'échec et mat' : evalWords(cur.evalAfter)}</p>
              )}
              {cur.cls !== 'bon' && cur.bestSan && <p style={{ margin: 0, fontSize: 14 }}>Meilleur coup : <b>{frSan(cur.bestSan)}</b> (encadré sur l’échiquier)</p>}
            </>
          )}
          {idx > 0 && !cur && (
            <p className="small">
              {analysing ? `Analyse de cette partie en cours… ${q.plyTotal ? Math.round((100 * q.plyDone) / q.plyTotal) : 0} %` : 'Pas encore analysée : l’analyse va démarrer.'}
            </p>
          )}
          {idx === n && <p className="ending">Fin de partie : {ending}</p>}
        </div>

        {analysis && (
          <div className="card">
            <h2>Moments clés</h2>
            {game.myAccuracy !== undefined && <p className="small" style={{ fontSize: 13 }}>Précision : vous {Math.round(game.myAccuracy)} · adversaire {Math.round(game.oppAccuracy ?? 0)}</p>}
            <Seg<'moi' | 'adv'> label="Joueur" options={['moi', 'adv']} value={who} onChange={setWho} labels={{ moi: 'Mes coups', adv: 'Adversaire' }} />
            {keyMoments.length === 0 ? (
              <p className="small">Aucune imprécision, erreur ou gaffe.</p>
            ) : (
              <div className="keys">
                {keyMoments.map((p) => (
                  <button key={p.ply} type="button" style={KEY_STYLE[p.cls]} onClick={() => { setIdx(p.ply); document.querySelector('.main')?.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label={`${CLASS_LABEL[p.cls]} au coup ${moveLabel(p.ply, p.san)}`}>
                    {moveLabel(p.ply, p.san)}
                  </button>
                ))}
              </div>
            )}
            <p className="small">Évaluation en pions : +1 = environ un pion d’avance pour les Blancs, −1 pour les Noirs.</p>
          </div>
        )}

        <div className="card">
          <h2>Coups</h2>
          <div className="moves">
            {rows.map((i) => (
              <MoveRow key={i} i={i} history={moves.history} plies={plies} idx={idx} setIdx={setIdx} />
            ))}
          </div>
          <p className="ending">{ending}</p>
          <a className="link-row" href={game.id} target="_blank" rel="noreferrer">Voir sur Chess.com</a>
        </div>
      </div>
    </>
  );
}

function MoveRow({ i, history, plies, idx, setIdx }: { i: number; history: { san: string }[]; plies?: PlyAnalysis[]; idx: number; setIdx: (n: number) => void }) {
  const cell = (k: number) =>
    k < history.length ? (
      <button type="button" className={`${idx === k + 1 ? 'on' : ''} ${plies?.[k] && plies[k].cls !== 'bon' ? 'm-' + plies[k].cls : ''}`} onClick={() => setIdx(k + 1)}>
        {frSan(history[k].san)}
      </button>
    ) : (
      <span />
    );
  return (
    <>
      <span className="n">{i / 2 + 1}.</span>
      {cell(i)}
      {cell(i + 1)}
    </>
  );
}
