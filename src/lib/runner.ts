import { getSettings } from './db';
import { syncGames } from './sync';
import { queue } from './queue';

export interface SyncStatus {
  running: boolean;
  month: string;
  done: number;
  total: number;
  added: number | null;
  error: string | null;
  lastSync: number | null;
}

type Listener = (s: SyncStatus) => void;
const listeners = new Set<Listener>();
export let syncStatus: SyncStatus = { running: false, month: '', done: 0, total: 0, added: null, error: null, lastSync: null };

function emit(p: Partial<SyncStatus>) {
  syncStatus = { ...syncStatus, ...p };
  for (const l of listeners) l(syncStatus);
}

export function subscribeSync(l: Listener): () => void {
  listeners.add(l);
  l(syncStatus);
  return () => listeners.delete(l);
}

/** Importe les nouvelles parties puis relance la file d'analyse. */
export async function runSync(): Promise<void> {
  if (syncStatus.running) return;
  const { username } = await getSettings();
  if (!username) return;
  emit({ running: true, error: null, added: null, month: '', done: 0, total: 0 });
  try {
    const added = await syncGames(username, (p) => emit({ month: p.month, done: p.done, total: p.total }));
    emit({ added, lastSync: Date.now() });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    emit({ error: navigator.onLine === false ? 'Pas de connexion : les parties déjà importées restent disponibles.' : msg });
  } finally {
    emit({ running: false });
  }
  void queue.start();
}
