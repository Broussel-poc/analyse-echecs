import type { GameRecord, Result } from './types';
import { openingFamily, openingFromEcoUrl } from './openings';

const API = 'https://api.chess.com/pub/player';

interface ApiPlayer {
  username: string;
  rating: number;
  result: string;
}
interface ApiGame {
  url: string;
  pgn?: string;
  end_time: number;
  time_class: string;
  time_control: string;
  rated: boolean;
  rules: string;
  eco?: string;
  white: ApiPlayer;
  black: ApiPlayer;
}

const DRAWS = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);

function toResult(code: string): Result {
  if (code === 'win') return 'V';
  if (DRAWS.has(code)) return 'N';
  return 'D';
}

/** Liste des URL d'archives mensuelles, de la plus ancienne à la plus récente. */
const BLOCKED = 'Impossible de joindre Chess.com depuis ce navigateur (connexion coupée ou accès bloqué par Chess.com).';

async function get(f: typeof fetch, url: string): Promise<Response> {
  try {
    return await f(url);
  } catch {
    throw new Error(BLOCKED);
  }
}

export async function fetchArchives(username: string, f: typeof fetch = fetch): Promise<string[]> {
  const r = await get(f, `${API}/${encodeURIComponent(username.toLowerCase())}/games/archives`);
  if (r.status === 404) throw new Error('Pseudo introuvable sur Chess.com.');
  if (!r.ok) throw new Error(`Chess.com ne répond pas (code ${r.status}).`);
  const data = (await r.json()) as { archives: string[] };
  return data.archives ?? [];
}

/** Parties d'un mois, converties du point de vue de l'utilisateur. Seules les parties d'échecs classiques sont gardées. */
export async function fetchMonth(url: string, username: string, f: typeof fetch = fetch): Promise<GameRecord[]> {
  let r = await get(f, url);
  for (let i = 0; r.status === 429 && i < 3; i++) {
    await new Promise((ok) => setTimeout(ok, 5000 * (i + 1))); // trop de requêtes : on patiente
    r = await get(f, url);
  }
  if (r.status === 403 || r.status === 429) throw new Error('Chess.com limite les requêtes pour le moment : réessayez dans quelques minutes.');
  if (!r.ok) throw new Error(`Chess.com ne répond pas (code ${r.status}).`);
  const data = (await r.json()) as { games: ApiGame[] };
  return (data.games ?? []).map((g) => toRecord(g, username)).filter((g): g is GameRecord => g !== null);
}

export function toRecord(g: ApiGame, username: string): GameRecord | null {
  if (g.rules !== 'chess' || !g.pgn) return null;
  const me = username.toLowerCase();
  const isWhite = g.white.username.toLowerCase() === me;
  if (!isWhite && g.black.username.toLowerCase() !== me) return null;
  const mine = isWhite ? g.white : g.black;
  const opp = isWhite ? g.black : g.white;
  const openingEn = openingFromEcoUrl(g.eco);
  return {
    id: g.url,
    endTime: g.end_time,
    timeClass: g.time_class,
    timeControl: g.time_control,
    rated: g.rated,
    color: isWhite ? 'white' : 'black',
    result: toResult(mine.result),
    myRating: mine.rating,
    oppName: opp.username,
    oppRating: opp.rating,
    openingEn,
    opening: openingFamily(openingEn),
    pgn: g.pgn,
    analysed: 0
  };
}
