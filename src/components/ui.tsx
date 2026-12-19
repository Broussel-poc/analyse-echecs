import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSettings } from '../lib/db';
import type { Settings } from '../lib/types';
import { DEFAULT_SETTINGS } from '../lib/types';
import { queue, type QueueStatus } from '../lib/queue';

const ICONS: Record<string, ReactNode> = {
  parties: <path d="M4 6h16M4 12h16M4 18h10" />,
  ouvertures: <path d="M12 3v18M5 8l7-5 7 5" />,
  progression: <path d="M4 19l5-6 4 3 7-9" />,
  reglages: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
    </>
  )
};

export function Nav({ active }: { active: string }) {
  const items: [string, string][] = [
    ['parties', 'Parties'],
    ['ouvertures', 'Ouvertures'],
    ['progression', 'Progression'],
    ['reglages', 'Réglages']
  ];
  return (
    <nav className="nav" aria-label="Navigation principale">
      {items.map(([k, label]) => (
        <a key={k} href={`#/${k}`} className={active === k ? 'on' : ''} aria-current={active === k ? 'page' : undefined}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {ICONS[k]}
          </svg>
          {label}
        </a>
      ))}
    </nav>
  );
}

export function Header({ title, sub, back, backLabel }: { title: string; sub?: ReactNode; back?: string; backLabel?: string }) {
  return (
    <header className="hdr">
      {back && (
        <a className="back" href={back}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          {backLabel}
        </a>
      )}
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </header>
  );
}

export function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A8D93" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function Pills<T extends string>({ options, value, onChange, label, labels }: { options: T[]; value: T; onChange: (v: T) => void; label: string; labels?: Record<string, string> }) {
  return (
    <div className="pills" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" className="pill" aria-pressed={o === value} onClick={() => onChange(o)}>
          {labels?.[o] ?? o}
        </button>
      ))}
    </div>
  );
}

export function Seg<T extends string>({ options, value, onChange, label, labels }: { options: T[]; value: T; onChange: (v: T) => void; label: string; labels?: Record<string, string> }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>
          {labels?.[o] ?? o}
        </button>
      ))}
    </div>
  );
}

export function useSettings(): Settings | undefined {
  return useLiveQuery(() => getSettings(), [], undefined) ?? undefined;
}

export function useQueue(): QueueStatus {
  const [s, setS] = useState<QueueStatus>(queue.status);
  useEffect(() => queue.subscribe(setS), []);
  return s;
}

export function useAllGames() {
  return useLiveQuery(() => db.games.orderBy('endTime').reverse().toArray(), [], undefined);
}

export function useAnalysesFor(ids: string[] | undefined) {
  const key = ids ? ids.length + ':' + (ids[0] ?? '') : '';
  return useLiveQuery(
    async () => {
      if (!ids) return undefined;
      const rows = await db.analyses.bulkGet(ids);
      return new Map(rows.filter((r) => r).map((r) => [r!.gameId, r!]));
    },
    [key],
    undefined
  );
}

export { DEFAULT_SETTINGS };

import { subscribeSync, syncStatus, type SyncStatus } from '../lib/runner';
import type { GameRecord } from '../lib/types';
import { formatDate, monthLabel, TIME_CLASS_FR } from '../lib/stats';

export function useSync(): SyncStatus {
  const [s, setS] = useState<SyncStatus>(syncStatus);
  useEffect(() => subscribeSync(setS), []);
  return s;
}

export const gameHref = (id: string) => `#/partie/${encodeURIComponent(id)}`;

/** Liste compacte des parties, groupée par mois avec en-tête collant. */
export function GameList({ games }: { games: GameRecord[] }) {
  const groups: { label: string; games: GameRecord[] }[] = [];
  for (const g of games) {
    const label = monthLabel(g.endTime);
    if (groups.at(-1)?.label !== label) groups.push({ label, games: [] });
    groups.at(-1)!.games.push(g);
  }
  return (
    <>
      {groups.map((gr) => (
        <section key={gr.label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h2 className="month">
            <span>{gr.label}</span>
            <span>{gr.games.length} partie{gr.games.length > 1 ? 's' : ''}</span>
          </h2>
          <ul className="list">
            {gr.games.map((g) => (
              <li key={g.id}>
                <a className="row" href={gameHref(g.id)}>
                  <span className={`res res-${g.result}`} aria-label={{ V: 'Victoire', N: 'Nulle', D: 'Défaite' }[g.result]}>
                    {g.result}
                  </span>
                  <span className="grow">
                    <span className="t1">{formatDate(g.endTime)}</span>
                    <span className="t2">
                      {g.opening} · {TIME_CLASS_FR[g.timeClass] ?? g.timeClass}
                    </span>
                  </span>
                  <span className="acc">
                    <b>{g.myAccuracy !== undefined ? Math.round(g.myAccuracy) : '…'}</b>
                    <span>précision</span>
                  </span>
                  <Chevron />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
