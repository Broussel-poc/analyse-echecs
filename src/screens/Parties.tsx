import { useState } from 'react';
import { GameList, Header, Pills, useAllGames, useQueue, useSettings, useSync } from '../components/ui';
import { TIME_CLASS_FR } from '../lib/stats';
import { runSync } from '../lib/runner';

export function Parties() {
  const settings = useSettings();
  const games = useAllGames();
  const sync = useSync();
  const q = useQueue();
  const [tc, setTc] = useState('toutes');
  const classes = ['toutes', ...Object.keys(TIME_CLASS_FR).filter((k) => games?.some((g) => g.timeClass === k))];
  const shown = (games ?? []).filter((g) => tc === 'toutes' || g.timeClass === tc);
  const analysed = (games ?? []).filter((g) => g.analysed).length;
  return (
    <>
      <Header title="Mes parties" sub={`${settings?.username ?? ''} · ${games?.length ?? 0} parties · ${analysed} analysées`} />
      <div className="main">
        {sync.running && (
          <div className="banner" role="status">
            <span>
              Import des parties Chess.com{sync.month ? ` (${sync.month})` : ''}… {sync.done}/{sync.total} mois
            </span>
            <div className="bar"><div style={{ width: `${sync.total ? (100 * sync.done) / sync.total : 5}%` }} /></div>
          </div>
        )}
        {!sync.running && q.running && q.currentId && (
          <div className="banner" role="status">
            <span>
              Analyse en cours : {q.plyTotal ? `coup ${Math.ceil(q.plyDone / 2)}/${Math.ceil(q.plyTotal / 2)}` : 'préparation'} · {q.pending} partie{q.pending > 1 ? 's' : ''} en attente
            </span>
            <div className="bar"><div style={{ width: `${q.plyTotal ? (100 * q.plyDone) / q.plyTotal : 2}%` }} /></div>
          </div>
        )}
        {sync.error && (
          <div className="banner" role="alert">
            <p className="err">{sync.error}</p>
            <button className="btn2" type="button" onClick={() => void runSync()}>Réessayer</button>
          </div>
        )}
        {q.error && <p className="err">Analyse interrompue : {q.error}</p>}
        {classes.length > 2 && <Pills label="Cadence" options={classes} value={tc} onChange={setTc} labels={{ toutes: 'Toutes', ...TIME_CLASS_FR }} />}
        {games && shown.length === 0 && !sync.running && <p className="empty">Aucune partie pour l’instant.</p>}
        <GameList games={shown} />
      </div>
    </>
  );
}
