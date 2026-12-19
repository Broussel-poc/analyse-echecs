import { useMemo, useState } from 'react';
import { Header, Pills, Seg, useAllGames, useAnalysesFor } from '../components/ui';
import { eloBrackets, eloSeries, inPeriod, periodSummary, recommendations, PERIOD_DAYS, TIME_CLASS_FR, type Period } from '../lib/stats';

function EloChart({ pts }: { pts: { t: number; elo: number }[] }) {
  if (pts.length < 2) return <p className="small">Pas assez de parties sur la période pour tracer la courbe.</p>;
  const W = 320, H = 150, L = 36, R = 8, T = 10, B = 22;
  const t0 = pts[0].t, t1 = pts.at(-1)!.t;
  let lo = Math.min(...pts.map((p) => p.elo)), hi = Math.max(...pts.map((p) => p.elo));
  const pad = Math.max(10, (hi - lo) * 0.15);
  lo = Math.floor((lo - pad) / 10) * 10;
  hi = Math.ceil((hi + pad) / 10) * 10;
  const x = (t: number) => L + ((t - t0) / Math.max(1, t1 - t0)) * (W - L - R);
  const y = (e: number) => T + (1 - (e - lo) / (hi - lo)) * (H - T - B);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.elo).toFixed(1)}`).join(' ');
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  const fmt = (t: number) => new Date(t * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const lastP = pts.at(-1)!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Elo de ${pts[0].elo} à ${lastP.elo}`}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#EFEDE8" />
          <text x={L - 6} y={y(v) + 4} fontSize="10" textAnchor="end" fill="#5E6168">{v}</text>
        </g>
      ))}
      <path d={d} fill="none" stroke="#1D6B57" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(lastP.t)} cy={y(lastP.elo)} r="3.5" fill="#1D6B57" />
      <text x={L} y={H - 6} fontSize="10" fill="#5E6168">{fmt(t0)}</text>
      <text x={W - R} y={H - 6} fontSize="10" textAnchor="end" fill="#5E6168">{fmt(t1)}</text>
    </svg>
  );
}

function Delta({ v, unit = '', invert = false }: { v: number; unit?: string; invert?: boolean }) {
  if (!Number.isFinite(v) || v === 0) return null;
  const good = invert ? v < 0 : v > 0;
  const s = (v > 0 ? '+' : '−') + String(Math.abs(Math.round(v * 10) / 10)).replace('.', ',') + unit;
  return <span style={{ fontSize: 12, fontWeight: 600, color: good ? '#1E5A40' : '#8F3A06', marginLeft: 4 }}>{s}</span>;
}

export function Progression() {
  const games = useAllGames();
  const [period, setPeriod] = useState<Period>('1 mois');
  const classes = Object.keys(TIME_CLASS_FR).filter((k) => games?.some((g) => g.timeClass === k));
  const [tcState, setTc] = useState<string>('');
  const tc = tcState && classes.includes(tcState) ? tcState : (classes.sort((a, b) => (games ?? []).filter((g) => g.timeClass === b).length - (games ?? []).filter((g) => g.timeClass === a).length)[0] ?? 'rapid');
  const days = PERIOD_DAYS[period];
  const all = useMemo(() => (games ?? []).filter((g) => g.timeClass === tc), [games, tc]);
  const now = Date.now() / 1000;
  const cur = useMemo(() => inPeriod(all, days, now), [all, days]);
  const prev = useMemo(() => inPeriod(all, days, now, days), [all, days]);
  const ids = useMemo(() => all.filter((g) => g.analysed).map((g) => g.id), [all]);
  const analyses = useAnalysesFor(ids);
  if (!games || !analyses) return <Header title="Ma progression" />;
  const s = periodSummary(cur, analyses);
  const p = periodSummary(prev, analyses);
  const pts = eloSeries(all, tc, days, now);
  const eloDelta = pts.length >= 2 ? pts.at(-1)!.elo - pts[0].elo : NaN;
  const brackets = eloBrackets(cur);
  const tips = recommendations(all, analyses);
  const fmtN = (v: number) => (Number.isFinite(v) ? String(v).replace('.', ',') : '–');
  return (
    <>
      <Header title="Ma progression" sub={`${TIME_CLASS_FR[tc] ?? tc} · ${s.games} parties sur ${period}, ${s.analysed} analysées`} />
      <div className="main">
        <Seg<Period> label="Période" options={['1 semaine', '1 mois', '3 mois', '12 mois']} value={period} onChange={setPeriod} labels={{ '1 semaine': '1 sem.' }} />
        {classes.length > 1 && <Pills label="Cadence" options={classes} value={tc} onChange={setTc} labels={TIME_CLASS_FR} />}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2>Évolution de l’Elo</h2>
            <span className="t1">{pts.at(-1)?.elo ?? ''}<Delta v={eloDelta} /></span>
          </div>
          <EloChart pts={pts} />
        </div>
        <div className="stats3">
          <div><small>Précision</small><b>{fmtN(s.accuracy)}</b><Delta v={s.accuracy - p.accuracy} /></div>
          <div><small>Gaffes / partie</small><b>{fmtN(s.blundersPerGame)}</b><Delta v={s.blundersPerGame - p.blundersPerGame} invert /></div>
          <div><small>Victoires</small><b>{s.games ? s.winRate + ' %' : '–'}</b><Delta v={p.games && s.games ? s.winRate - p.winRate : NaN} unit=" pts" /></div>
        </div>
        <p className="small">Écarts par rapport à la période précédente de même durée.</p>
        <div className="card">
          <h2>Selon le niveau de l’adversaire</h2>
          {brackets.map((b) => (
            <div key={b.label} style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span>{b.label}</span>
                <span className="small">{b.games} parties</span>
              </div>
              {b.games > 0 ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="hbar"><div style={{ width: `${b.win}%`, background: 'var(--acc)' }} /></div>
                    <span style={{ fontSize: 12, width: 92, textAlign: 'right' }}>{b.win} % victoires</span>
                  </div>
                  {Number.isFinite(b.me) && <p className="small">Précision : moi {b.me} · adversaire {b.opp}</p>}
                </>
              ) : (
                <p className="small">Aucune partie.</p>
              )}
            </div>
          ))}
        </div>
        <div className="card">
          <h2>Conseils</h2>
          <ol className="tips">
            {tips.map((t, i) => (
              <li key={i}><span className="num">{i + 1}</span><span>{t}</span></li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}
