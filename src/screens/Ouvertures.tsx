import { useMemo, useState } from 'react';
import { Chevron, GameList, Header, Pills, Seg, useAllGames, useAnalysesFor } from '../components/ui';
import { openingStats } from '../lib/stats';
import type { Color, Result } from '../lib/types';

const COLOR_FR: Record<Color, string> = { white: 'Blancs', black: 'Noirs' };

export function Ouvertures({ color, setColor }: { color: Color; setColor: (c: Color) => void }) {
  const games = useAllGames();
  const ids = useMemo(() => games?.filter((g) => g.analysed).map((g) => g.id), [games]);
  const analyses = useAnalysesFor(ids);
  const stats = useMemo(() => (games && analyses ? openingStats(games, analyses, color) : []), [games, analyses, color]);
  return (
    <>
      <Header title="Mes ouvertures" sub="Résultats et erreurs fréquentes par ouverture" />
      <div className="main">
        <Seg<Color> label="Couleur" options={['white', 'black']} value={color} onChange={setColor} labels={{ white: 'Avec les Blancs', black: 'Avec les Noirs' }} />
        {games && stats.length === 0 && <p className="empty">Aucune partie avec les {COLOR_FR[color]}.</p>}
        {stats.map((o) => (
          <div className="card" key={o.name}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ flex: 1 }}>{o.name}</h2>
              {o.weak && <span className="weak">À travailler</span>}
            </div>
            <div className="stack" aria-hidden="true">
              {o.wins > 0 && <div className="w" style={{ flex: o.wins }} />}
              {o.draws > 0 && <div className="d" style={{ flex: o.draws }} />}
              {o.losses > 0 && <div className="l" style={{ flex: o.losses }} />}
            </div>
            <div className="legend">
              <span><i style={{ background: 'var(--acc)' }} />{o.win} % victoires</span>
              <span><i style={{ background: '#C9C6BD' }} />{o.draw} % nulles</span>
              <span><i style={{ background: '#D98B4A' }} />{o.loss} % défaites</span>
            </div>
            <p className="small" style={{ fontSize: 13 }}>{o.note}</p>
            <a className="link-row" href={`#/ouverture/${color}/${encodeURIComponent(o.name)}`}>
              <span>Voir les {o.games} partie{o.games > 1 ? 's' : ''}</span>
              <Chevron />
            </a>
          </div>
        ))}
      </div>
    </>
  );
}

export function PartiesOuverture({ color, name }: { color: Color; name: string }) {
  const games = useAllGames();
  const [res, setRes] = useState<'all' | Result>('all');
  const gs = (games ?? []).filter((g) => g.color === color && g.opening === name);
  const shown = gs.filter((g) => res === 'all' || g.result === res);
  const count = (r: Result) => gs.filter((g) => g.result === r).length;
  return (
    <>
      <Header title={name} sub={`Avec les ${COLOR_FR[color]} · ${gs.length} parties`} back="#/ouvertures" backLabel="Mes ouvertures" />
      <div className="main">
        <Pills<'all' | Result>
          label="Résultat"
          options={['all', 'V', 'N', 'D']}
          value={res}
          onChange={setRes}
          labels={{ all: `Toutes (${gs.length})`, V: `Victoires (${count('V')})`, N: `Nulles (${count('N')})`, D: `Défaites (${count('D')})` }}
        />
        {games && shown.length === 0 && <p className="empty">Aucune partie.</p>}
        <GameList games={shown} />
      </div>
    </>
  );
}
