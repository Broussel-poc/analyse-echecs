import { afterAll, describe, expect, it } from 'vitest';
import { Engine } from '../src/lib/engine';
import { accuracies, analyseGame, frSan, reclassify } from '../src/lib/analyse';
import { DEFAULT_THRESHOLDS } from '../src/lib/types';
import { nodeTransport } from './nodeEngine';

// Ligne connue : 5...Cxd5 est une erreur (6.Cxf7 !), et 3...Fc5?? n'y est pas.
const PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 *';
// Gaffe nette : 2...Dh4?? n'existe pas ici ; on prend le mat du berger manqué/encaissé.
const SCHOLAR = '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0';

const engine = new Engine(nodeTransport());
afterAll(() => engine.terminate());

describe('analyse Stockfish', () => {
  it('signale 3...Cf6 comme une gaffe (mat en 1)', async () => {
    const a = await analyseGame('t1', SCHOLAR, engine, { movetimeMs: 150, thresholds: DEFAULT_THRESHOLDS });
    expect(a.plies).toHaveLength(7);
    const nf6 = a.plies[5];
    expect(nf6.san).toBe('Nf6');
    expect(nf6.cls).toBe('gaffe');
    expect(nf6.explanation).toContain('mater');
    expect(a.plies[6].cls).toBe('bon');
    const acc = accuracies(a);
    expect(acc.white).toBeGreaterThan(acc.black);
  }, 60000);

  it('analyse une partie complète et reclasse sans moteur', async () => {
    const a = await analyseGame('t2', PGN, engine, { movetimeMs: 150, thresholds: DEFAULT_THRESHOLDS });
    expect(a.plies).toHaveLength(15);
    for (const p of a.plies) {
      expect(p.winBefore).toBeGreaterThanOrEqual(0);
      expect(p.winBefore).toBeLessThanOrEqual(100);
      expect(p.explanation.length).toBeGreaterThan(5);
    }
    const strict = reclassify(a, { imprecision: 1, erreur: 2, gaffe: 3 });
    const bad = (x: typeof a) => x.plies.filter((p) => p.cls !== 'bon').length;
    expect(bad(strict)).toBeGreaterThanOrEqual(bad(a));
  }, 60000);

  it('écrit les coups en notation française', () => {
    expect(frSan('Nxf7')).toBe('Cxf7');
    expect(frSan('Qf3+')).toBe('Df3+');
    expect(frSan('e8=Q')).toBe('e8=D');
    expect(frSan('O-O')).toBe('O-O');
  });
});
