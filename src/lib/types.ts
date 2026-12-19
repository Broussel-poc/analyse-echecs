export type Color = 'white' | 'black';
export type Result = 'V' | 'N' | 'D';
export type MoveClass = 'bon' | 'imprecision' | 'erreur' | 'gaffe';

/** Une partie importée de Chess.com, vue du côté de l'utilisateur. */
export interface GameRecord {
  id: string; // URL Chess.com de la partie
  endTime: number; // secondes depuis 1970 (UTC)
  timeClass: string; // bullet, blitz, rapid, daily
  timeControl: string;
  rated: boolean;
  color: Color; // couleur jouée par l'utilisateur
  result: Result;
  myRating: number;
  oppName: string;
  oppRating: number;
  openingEn: string; // nom complet (anglais) issu de Chess.com
  opening: string; // famille d'ouverture, en français
  pgn: string;
  analysed: 0 | 1; // 0/1 pour pouvoir indexer dans IndexedDB
  myAccuracy?: number;
  oppAccuracy?: number;
}

/** Résultat d'analyse d'un demi-coup. */
export interface PlyAnalysis {
  ply: number; // 1 = premier coup des Blancs
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  mover: Color;
  evalBefore: Score; // du point de vue des Blancs
  evalAfter: Score;
  bestUci: string;
  bestSan: string;
  winBefore: number; // chances de gain du joueur qui joue, en %
  winAfter: number;
  drop: number; // baisse en points
  accuracy: number; // 0-100
  cls: MoveClass;
  explanation: string;
}

/** Évaluation : centièmes de pion, ou mat en N (positif = les Blancs matent). */
export interface Score {
  cp?: number;
  mate?: number;
}

export interface GameAnalysis {
  gameId: string;
  plies: PlyAnalysis[];
  movetimeMs: number;
  analysedAt: number;
}

export interface Thresholds {
  imprecision: number;
  erreur: number;
  gaffe: number;
}

export interface Settings {
  username: string;
  thresholds: Thresholds;
  movetimeMs: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = { imprecision: 10, erreur: 20, gaffe: 30 };
export const DEFAULT_SETTINGS: Settings = { username: '', thresholds: DEFAULT_THRESHOLDS, movetimeMs: 500 };
