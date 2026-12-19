import Dexie, { type Table } from 'dexie';
import type { GameAnalysis, GameRecord, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';

interface ArchiveRow {
  url: string;
  fetchedAt: number;
  complete: 0 | 1; // 1 = mois terminé, inutile de le relire
}
interface KV {
  key: string;
  value: unknown;
}

class AppDB extends Dexie {
  games!: Table<GameRecord, string>;
  analyses!: Table<GameAnalysis, string>;
  archives!: Table<ArchiveRow, string>;
  kv!: Table<KV, string>;
  constructor() {
    super('analyse-echecs');
    this.version(1).stores({
      games: 'id, endTime, timeClass, opening, analysed, [analysed+endTime]',
      analyses: 'gameId',
      archives: 'url',
      kv: 'key'
    });
  }
}

export const db = new AppDB();

export async function getSettings(): Promise<Settings> {
  const row = await db.kv.get('settings');
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
}

export async function saveSettings(s: Settings): Promise<void> {
  await db.kv.put({ key: 'settings', value: s });
}

/** Sauvegarde complète en JSON (parties, analyses, réglages). */
export async function exportBackup(): Promise<Blob> {
  const data = {
    format: 'analyse-echecs',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: await getSettings(),
    games: await db.games.toArray(),
    analyses: await db.analyses.toArray(),
    archives: await db.archives.toArray()
  };
  return new Blob([JSON.stringify(data)], { type: 'application/json' });
}

export async function importBackup(text: string): Promise<number> {
  const data = JSON.parse(text);
  if (data?.format !== 'analyse-echecs') throw new Error('Ce fichier n\u2019est pas une sauvegarde de l\u2019appli.');
  await db.transaction('rw', db.games, db.analyses, db.archives, db.kv, async () => {
    await db.games.bulkPut(data.games ?? []);
    await db.analyses.bulkPut(data.analyses ?? []);
    await db.archives.bulkPut(data.archives ?? []);
    if (data.settings) await db.kv.put({ key: 'settings', value: data.settings });
  });
  return (data.games ?? []).length;
}
