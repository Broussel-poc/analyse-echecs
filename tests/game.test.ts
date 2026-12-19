import { describe, expect, it } from 'vitest';
import { clocks, clockAt, parseTimeControl, endingText, evalWords, cleanExplanation, formatClock } from '../src/lib/game';
import type { GameRecord } from '../src/lib/types';

const pgn = `[Termination "Joueur won by checkmate"]

1. e4 {[%clk 0:09:57.1]} 1... e5 {[%clk 0:09:58.4]} 2. Nf3 {[%clk 0:09:49.5]} *`;

describe('pendules et fin de partie', () => {
  it('lit les pendules et le temps pris', () => {
    expect(clocks(pgn)).toEqual([597.1, 598.4, 589.5]);
    const tc = parseTimeControl('600+5');
    expect(tc).toEqual({ base: 600, inc: 5 });
    const c = clockAt(clocks(pgn), 3, tc)!;
    expect(c.white).toBe(589.5);
    expect(c.black).toBe(598.4);
    expect(c.spent).toBeCloseTo(597.1 - 589.5 + 5);
    expect(formatClock(589.5)).toBe('9:49');
  });
  it('décrit la fin de partie', () => {
    const g = { pgn, result: 'V' } as GameRecord;
    expect(endingText(g, 'joueur')).toBe('Victoire par mat');
    expect(endingText({ ...g, result: 'D' }, 'autre')).toBe('Défaite par mat');
    expect(endingText({ pgn: '[Termination "Game drawn by repetition"]', result: 'N' } as GameRecord, 'x')).toBe('Nulle par répétition');
  });
  it('évaluation en mots, sans chances de gain', () => {
    expect(evalWords({ cp: 210 })).toBe('net avantage aux Blancs (+2,1)');
    expect(evalWords({ mate: -3 })).toBe('mat en 3 pour les Noirs');
    expect(cleanExplanation('Laisse la dame en d4 sans protection suffisante. Chances de gain : 66 % puis 34 %.')).toBe('Laisse la dame en d4 sans protection suffisante.');
  });
});
