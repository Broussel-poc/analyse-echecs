import { db, getSettings } from './db';
import { Engine, browserTransport } from './engine';
import { accuracies, analyseGame } from './analyse';

export interface QueueStatus {
  running: boolean;
  currentId: string | null;
  plyDone: number;
  plyTotal: number;
  pending: number;
  error: string | null;
}

type Listener = (s: QueueStatus) => void;

/** File d'analyse en tâche de fond : parties les plus récentes d'abord, partie ouverte en priorité. */
class AnalysisQueue {
  private engine: Engine | null = null;
  private listeners = new Set<Listener>();
  private priority: string | null = null;
  private stopRequested = false;
  status: QueueStatus = { running: false, currentId: null, plyDone: 0, plyTotal: 0, pending: 0, error: null };

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    l(this.status);
    return () => this.listeners.delete(l);
  }

  private emit(p: Partial<QueueStatus>) {
    this.status = { ...this.status, ...p };
    for (const l of this.listeners) l(this.status);
  }

  /** Demande l'analyse immédiate d'une partie (passe en tête de file). */
  prioritize(id: string) {
    this.priority = id;
    void this.start();
  }

  stop() {
    this.stopRequested = true;
  }

  private async next(): Promise<string | null> {
    if (this.priority) {
      const g = await db.games.get(this.priority);
      this.priority = null;
      if (g && !g.analysed) return g.id;
    }
    const g = await db.games.where('[analysed+endTime]').between([0, 0], [0, Infinity]).last();
    return g?.id ?? null;
  }

  async start() {
    if (this.status.running) return;
    this.stopRequested = false;
    this.emit({ running: true, error: null });
    try {
      if (!this.engine) this.engine = new Engine(browserTransport());
      for (;;) {
        if (this.stopRequested) break;
        const id = await this.next();
        const pending = await db.games.where('analysed').equals(0).count();
        if (!id) {
          this.emit({ pending: 0 });
          break;
        }
        const game = await db.games.get(id);
        if (!game) continue;
        const settings = await getSettings();
        this.emit({ currentId: id, plyDone: 0, plyTotal: 0, pending });
        const a = await analyseGame(id, game.pgn, this.engine, {
          movetimeMs: settings.movetimeMs,
          thresholds: settings.thresholds,
          onProgress: (d, t) => this.emit({ plyDone: d, plyTotal: t })
        });
        const acc = accuracies(a);
        await db.transaction('rw', db.games, db.analyses, async () => {
          await db.analyses.put(a);
          await db.games.update(id, {
            analysed: 1,
            myAccuracy: game.color === 'white' ? acc.white : acc.black,
            oppAccuracy: game.color === 'white' ? acc.black : acc.white
          });
        });
        this.emit({ currentId: null, pending: Math.max(0, pending - 1) });
      }
    } catch (e) {
      this.emit({ error: e instanceof Error ? e.message : String(e) });
    } finally {
      this.emit({ running: false, currentId: null });
    }
  }
}

export const queue = new AnalysisQueue();
