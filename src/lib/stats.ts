import type { Color, GameAnalysis, GameRecord, PlyAnalysis } from './types';
import { frSan } from './analyse';

export type Period = '1 semaine' | '1 mois' | '3 mois' | '12 mois';
export const PERIOD_DAYS: Record<Period, number> = { '1 semaine': 7, '1 mois': 30, '3 mois': 91, '12 mois': 365 };

export const TIME_CLASS_FR: Record<string, string> = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapide', daily: 'Quotidien' };

const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : 0);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

export function myPlies(g: GameRecord, a: GameAnalysis): PlyAnalysis[] {
  return a.plies.filter((p) => p.mover === g.color);
}

const isBad = (p: PlyAnalysis) => p.cls === 'erreur' || p.cls === 'gaffe';
const moveNumber = (p: PlyAnalysis) => Math.ceil(p.ply / 2);

export interface OpeningStat {
  name: string;
  games: number;
  win: number;
  draw: number;
  loss: number;
  wins: number;
  draws: number;
  losses: number;
  analysed: number;
  note: string;
  weak: boolean;
}

/** Bilan par ouverture pour une couleur, avec les erreurs fréquentes dans les 12 premiers coups. */
export function openingStats(games: GameRecord[], analyses: Map<string, GameAnalysis>, color: Color): OpeningStat[] {
  const groups = new Map<string, GameRecord[]>();
  for (const g of games) if (g.color === color) groups.set(g.opening, [...(groups.get(g.opening) ?? []), g]);
  const out: OpeningStat[] = [];
  for (const [name, gs] of groups) {
    const wins = gs.filter((g) => g.result === 'V').length;
    const draws = gs.filter((g) => g.result === 'N').length;
    const losses = gs.length - wins - draws;
    const analysed = gs.filter((g) => analyses.has(g.id));
    const byMove = new Map<number, { n: number; san: Map<string, number> }>();
    for (const g of analysed) {
      const seen = new Set<number>();
      for (const p of myPlies(g, analyses.get(g.id)!)) {
        const mn = moveNumber(p);
        if (mn > 12 || !isBad(p) || seen.has(mn)) continue;
        seen.add(mn);
        const e = byMove.get(mn) ?? { n: 0, san: new Map() };
        e.n++;
        e.san.set(p.san, (e.san.get(p.san) ?? 0) + 1);
        byMove.set(mn, e);
      }
    }
    let note = analysed.length ? 'Peu d\u2019erreurs dans l\u2019ouverture.' : 'Pas encore de partie analysée.';
    let weak = false;
    const top = [...byMove.entries()].sort((a, b) => b[1].n - a[1].n)[0];
    if (top && top[1].n >= 2) {
      const san = [...top[1].san.entries()].sort((a, b) => b[1] - a[1])[0][0];
      note = `Erreur fréquente au coup ${top[0]} (souvent ${frSan(san)}) : ${top[1].n} parties sur ${analysed.length} analysées.`;
      weak = top[1].n / analysed.length >= 0.2;
    }
    if (gs.length >= 5 && pct(wins, gs.length) < 40) weak = true;
    out.push({ name, games: gs.length, wins, draws, losses, win: pct(wins, gs.length), draw: pct(draws, gs.length), loss: pct(losses, gs.length), analysed: analysed.length, note, weak });
  }
  return out.sort((a, b) => b.games - a.games);
}

export function inPeriod(games: GameRecord[], days: number, now = Date.now() / 1000, offsetDays = 0): GameRecord[] {
  const end = now - offsetDays * 86400;
  const start = end - days * 86400;
  return games.filter((g) => g.endTime > start && g.endTime <= end);
}

/** Série d'Elo (un point par partie, réduite à 60 points au plus). */
export function eloSeries(games: GameRecord[], timeClass: string, days: number, now = Date.now() / 1000) {
  const gs = inPeriod(games, days, now).filter((g) => g.timeClass === timeClass).sort((a, b) => a.endTime - b.endTime);
  const step = Math.max(1, Math.ceil(gs.length / 60));
  const pts = gs.filter((_, i) => i % step === 0 || i === gs.length - 1).map((g) => ({ t: g.endTime, elo: g.myRating }));
  return pts;
}

export interface PeriodSummary {
  games: number;
  analysed: number;
  accuracy: number;
  blundersPerGame: number;
  winRate: number;
}

export function periodSummary(games: GameRecord[], analyses: Map<string, GameAnalysis>): PeriodSummary {
  const an = games.filter((g) => analyses.has(g.id));
  const blunders = an.map((g) => myPlies(g, analyses.get(g.id)!).filter((p) => p.cls === 'gaffe').length);
  return {
    games: games.length,
    analysed: an.length,
    accuracy: Math.round(avg(an.map((g) => g.myAccuracy ?? 0))),
    blundersPerGame: Math.round(avg(blunders) * 10) / 10,
    winRate: pct(games.filter((g) => g.result === 'V').length, games.length)
  };
}

export interface Bracket {
  label: string;
  games: number;
  win: number;
  me: number;
  opp: number;
}

/** Résultats et précisions selon l'écart d'Elo avec l'adversaire. */
export function eloBrackets(games: GameRecord[]): Bracket[] {
  const defs: [string, (d: number) => boolean][] = [
    ['Adversaire plus fort (+100 et plus)', (d) => d >= 100],
    ['Même niveau (écart de moins de 100)', (d) => d > -100 && d < 100],
    ['Adversaire plus faible (−100 et moins)', (d) => d <= -100]
  ];
  return defs.map(([label, f]) => {
    const gs = games.filter((g) => f(g.oppRating - g.myRating));
    const an = gs.filter((g) => g.myAccuracy !== undefined);
    return {
      label,
      games: gs.length,
      win: pct(gs.filter((g) => g.result === 'V').length, gs.length),
      me: Math.round(avg(an.map((g) => g.myAccuracy!))),
      opp: Math.round(avg(an.map((g) => g.oppAccuracy!)))
    };
  });
}

/** 3 à 5 conseils tirés des erreurs récurrentes des 50 dernières parties analysées. */
export function recommendations(games: GameRecord[], analyses: Map<string, GameAnalysis>): string[] {
  const an = games.filter((g) => analyses.has(g.id)).sort((a, b) => b.endTime - a.endTime).slice(0, 50);
  if (an.length < 5) return ['Analysez au moins 5 parties pour obtenir des conseils personnalisés.'];
  const tips: string[] = [];
  const bad = an.flatMap((g) => myPlies(g, analyses.get(g.id)!).filter(isBad));

  // 1. Tranche de coups la plus risquée
  const buckets = new Map<number, number>();
  for (const p of bad) {
    const b = Math.floor((moveNumber(p) - 1) / 10);
    buckets.set(b, (buckets.get(b) ?? 0) + 1);
  }
  const topB = [...buckets.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topB) tips.push(`La plupart de vos erreurs arrivent entre les coups ${topB[0] * 10 + 1} et ${topB[0] * 10 + 10} (${pct(topB[1], bad.length)} %) : redoublez d\u2019attention dans cette phase.`);

  // 2. Type d'erreur dominant
  const kinds = [
    ['sans protection', 'Vous laissez souvent des pièces sans protection : avant chaque coup, vérifiez ce que l\u2019adversaire peut prendre.'],
    ['peut être prise', 'La pièce que vous déplacez se fait souvent prendre : vérifiez que sa case d\u2019arrivée est protégée.'],
    ['Mat manqué', 'Vous manquez des mats : cherchez d\u2019abord les échecs et les captures à chaque coup.'],
    ['permet à l\u2019adversaire de mater', 'Vous laissez passer des menaces de mat : regardez les échecs possibles de l\u2019adversaire avant de jouer.'],
    ['Gain de matériel manqué', 'Vous ratez des gains de matériel : cherchez les pièces adverses mal protégées.']
  ];
  const counts = kinds.map(([k, tip]) => [bad.filter((p) => p.explanation.includes(k)).length, tip] as [number, string]).sort((a, b) => b[0] - a[0]);
  if (counts[0][0] >= 3) tips.push(counts[0][1]);

  // 3. Ouverture la plus fragile
  for (const color of ['white', 'black'] as Color[]) {
    const os = openingStats(games, analyses, color).filter((o) => o.games >= 5).sort((a, b) => a.win - b.win);
    if (os[0] && os[0].win < 45) {
      tips.push(`${color === 'white' ? 'Avec les Blancs' : 'Avec les Noirs'}, ${os[0].name} ne vous réussit pas (${os[0].win} % de victoires sur ${os[0].games} parties) : revoyez ses premiers coups.`);
      break;
    }
  }

  // 4. Gaffes par partie
  const bpg = avg(an.map((g) => myPlies(g, analyses.get(g.id)!).filter((p) => p.cls === 'gaffe').length));
  if (bpg >= 1) tips.push(`Vous faites en moyenne ${bpg.toFixed(1).replace('.', ',')} gaffe par partie : prenez quelques secondes de vérification avant chaque coup important.`);

  // 5. Adversaires plus forts
  const br = eloBrackets(an);
  if (br[0].games >= 5 && br[1].games >= 5 && br[1].me - br[0].me >= 5) {
    tips.push(`Face à des adversaires plus forts, votre précision baisse de ${br[1].me - br[0].me} points : jouez plus simplement et prenez votre temps.`);
  }
  return tips.slice(0, 5);
}

export function formatDate(endTime: number): string {
  const d = new Date(endTime * 1000);
  const date = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
  return `${date} · ${h}`;
}

export function monthLabel(endTime: number): string {
  const s = new Date(endTime * 1000).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
