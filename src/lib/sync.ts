import { db } from './db';
import { fetchArchives, fetchMonth } from './chesscom';
import type { GameRecord } from './types';

export interface SyncProgress {
  month: string;
  done: number;
  total: number;
}

function isPastMonth(url: string, now = new Date()): boolean {
  const m = /\/(\d{4})\/(\d{2})$/.exec(url);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  return y < now.getUTCFullYear() || (y === now.getUTCFullYear() && mo < now.getUTCMonth() + 1);
}

/**
 * Importe toutes les parties terminées du joueur. Les mois déjà complets ne sont pas relus ;
 * le mois en cours est toujours relu pour récupérer les nouvelles parties.
 * Retourne le nombre de nouvelles parties.
 */
export async function syncGames(username: string, onProgress?: (p: SyncProgress) => void): Promise<number> {
  const archives = await fetchArchives(username);
  const known = new Map((await db.archives.toArray()).map((a) => [a.url, a]));
  const todo = archives.filter((u) => known.get(u)?.complete !== 1).reverse(); // plus récents d'abord
  let added = 0;
  for (let i = 0; i < todo.length; i++) {
    const url = todo[i];
    if (i > 0) await new Promise((ok) => setTimeout(ok, 600)); // requêtes espacées, comme le demande Chess.com
    onProgress?.({ month: url.slice(-7).replace('/', '-'), done: i, total: todo.length });
    const games = await fetchMonth(url, username);
    const existing = await db.games.bulkGet(games.map((g) => g.id));
    const merged: GameRecord[] = games.map((g, k) => {
      const e = existing[k];
      if (!e) added++;
      return e ? { ...g, analysed: e.analysed, myAccuracy: e.myAccuracy, oppAccuracy: e.oppAccuracy } : g;
    });
    await db.games.bulkPut(merged);
    await db.archives.put({ url, fetchedAt: Date.now(), complete: isPastMonth(url) ? 1 : 0 });
  }
  onProgress?.({ month: '', done: todo.length, total: todo.length });
  return added;
}

/** Oublie les parties d'un autre pseudo (changement de compte). */
export async function resetData(): Promise<void> {
  await db.transaction('rw', db.games, db.analyses, db.archives, async () => {
    await db.games.clear();
    await db.analyses.clear();
    await db.archives.clear();
  });
}
