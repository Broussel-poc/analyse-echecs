import type { Score } from './types';

export interface EngineResult {
  score: Score; // du point de vue du camp qui a le trait
  bestUci: string;
}

/** Interface minimale d'un moteur UCI (navigateur ou Node). */
export interface UciTransport {
  send(cmd: string): void;
  onLine(cb: (line: string) => void): void;
  terminate(): void;
}

/** Stockfish 19 « lite single » dans un Web Worker (aucun réglage serveur nécessaire). */
export function browserTransport(): UciTransport {
  const url = `${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`;
  const w = new Worker(url);
  let cb: (l: string) => void = () => {};
  w.onmessage = (e) => {
    const data = typeof e.data === 'string' ? e.data : String(e.data);
    for (const l of data.split('\n')) if (l) cb(l);
  };
  return { send: (c) => w.postMessage(c), onLine: (f) => (cb = f), terminate: () => w.terminate() };
}

/** Pilote UCI : une évaluation à la fois. */
export class Engine {
  private t: UciTransport;
  private ready: Promise<void>;
  private pending: ((l: string) => void) | null = null;
  private chain: Promise<unknown> = Promise.resolve();

  constructor(t: UciTransport) {
    this.t = t;
    this.t.onLine((l) => this.pending?.(l));
    this.ready = this.waitFor('uciok', () => this.t.send('uci')).then(() =>
      this.waitFor('readyok', () => {
        this.t.send('setoption name Hash value 16');
        this.t.send('isready');
      })
    );
  }

  private waitFor(token: string, start: () => void): Promise<void> {
    return new Promise((resolve) => {
      this.pending = (l) => {
        if (l.startsWith(token)) {
          this.pending = null;
          resolve();
        }
      };
      start();
    });
  }

  /** Évalue une position (FEN) pendant `movetimeMs` millisecondes. */
  evaluate(fen: string, movetimeMs: number): Promise<EngineResult> {
    const run = async (): Promise<EngineResult> => {
      await this.ready;
      return new Promise((resolve) => {
        let score: Score = { cp: 0 };
        this.pending = (l) => {
          if (l.startsWith('info') && l.includes(' score ') && !l.includes(' lowerbound') && !l.includes(' upperbound')) {
            const m = / score (cp|mate) (-?\d+)/.exec(l);
            if (m) score = m[1] === 'cp' ? { cp: Number(m[2]) } : { mate: Number(m[2]) };
          } else if (l.startsWith('bestmove')) {
            this.pending = null;
            resolve({ score, bestUci: l.split(' ')[1] ?? '' });
          }
        };
        this.t.send(`position fen ${fen}`);
        this.t.send(`go movetime ${movetimeMs}`);
      });
    };
    const p = this.chain.then(run, run);
    this.chain = p.catch(() => undefined);
    return p;
  }

  terminate() {
    this.t.terminate();
  }
}
