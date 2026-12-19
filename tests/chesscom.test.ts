import { describe, expect, it } from 'vitest';
import { toRecord } from '../src/lib/chesscom';
import { openingFamily, openingFromEcoUrl } from '../src/lib/openings';

const base = {
  url: 'https://www.chess.com/game/live/1',
  pgn: '1. e4 e5 *',
  end_time: 1797687637,
  time_class: 'rapid',
  time_control: '600',
  rated: true,
  rules: 'chess',
  eco: 'https://www.chess.com/openings/Italian-Game-Two-Knights-Defense-4.Ng5-d5',
  white: { username: 'MonPseudo', rating: 955, result: 'win' },
  black: { username: 'Autre', rating: 929, result: 'checkmated' }
};

describe('import Chess.com', () => {
  it('voit la partie du côté de l\u2019utilisateur, sans tenir compte de la casse', () => {
    const r = toRecord(base, 'monpseudo')!;
    expect(r.color).toBe('white');
    expect(r.result).toBe('V');
    expect(r.myRating).toBe(955);
    expect(r.oppRating).toBe(929);
    expect(r.opening).toBe('Partie italienne');
  });
  it('compte les nulles et les défaites', () => {
    expect(toRecord({ ...base, white: { ...base.white, result: 'repetition' } }, 'MonPseudo')!.result).toBe('N');
    expect(toRecord({ ...base, white: { ...base.white, result: 'timeout' } }, 'MonPseudo')!.result).toBe('D');
  });
  it('ignore les variantes et les parties d\u2019autres joueurs', () => {
    expect(toRecord({ ...base, rules: 'chess960' }, 'MonPseudo')).toBeNull();
    expect(toRecord(base, 'quelquun')).toBeNull();
  });
  it('lit les noms d\u2019ouverture', () => {
    expect(openingFromEcoUrl('https://www.chess.com/openings/Queens-Gambit-Declined-3.e3-Nf6')).toBe('Queens Gambit Declined');
    expect(openingFamily('Queens Gambit Declined')).toBe('Gambit dame refusé');
    expect(openingFamily('Sicilian Defense Najdorf Variation')).toBe('Défense sicilienne');
    expect(openingFamily('')).toBe('Ouverture inconnue');
  });
});
