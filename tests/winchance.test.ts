import { describe, expect, it } from 'vitest';
import { classify, formatScore, gameAccuracy, moveAccuracy, winPercentFromCp } from '../src/lib/winchance';
import { DEFAULT_THRESHOLDS } from '../src/lib/types';

describe('chances de gain', () => {
  it('donne 50 % à égalité et ~59 % avec un pion d\u2019avance', () => {
    expect(winPercentFromCp(0)).toBeCloseTo(50, 5);
    expect(winPercentFromCp(100)).toBeCloseTo(59, 0);
    expect(winPercentFromCp(-300)).toBeCloseTo(100 - winPercentFromCp(300), 5);
  });
  it('classe selon les seuils 10 / 20 / 30', () => {
    expect(classify(5, DEFAULT_THRESHOLDS)).toBe('bon');
    expect(classify(10, DEFAULT_THRESHOLDS)).toBe('imprecision');
    expect(classify(25, DEFAULT_THRESHOLDS)).toBe('erreur');
    expect(classify(35, DEFAULT_THRESHOLDS)).toBe('gaffe');
    expect(classify(15, { imprecision: 5, erreur: 12, gaffe: 20 })).toBe('erreur');
  });
  it('calcule la précision', () => {
    expect(moveAccuracy(60, 60)).toBe(100);
    expect(moveAccuracy(60, 20)).toBeLessThan(20);
    expect(gameAccuracy([100, 100, 100])).toBe(100);
  });
  it('formate les évaluations à la française', () => {
    expect(formatScore({ cp: 120 })).toBe('+1,2');
    expect(formatScore({ cp: -50 })).toBe('−0,5');
    expect(formatScore({ mate: 3 })).toBe('+M3');
  });
});
