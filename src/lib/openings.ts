// Regroupe les noms d'ouverture de Chess.com (anglais) en familles, nommées en français.
// Le préfixe le plus long l'emporte.
const FAMILIES: [string, string][] = [
  ['Italian Game', 'Partie italienne'],
  ['Giuoco Piano', 'Partie italienne'],
  ['Two Knights Defense', 'Défense des deux cavaliers'],
  ['Evans Gambit', 'Gambit Evans'],
  ['Ruy Lopez', 'Partie espagnole'],
  ['Spanish', 'Partie espagnole'],
  ['Sicilian Defense', 'Défense sicilienne'],
  ['French Defense', 'Défense française'],
  ['Caro Kann Defense', 'Défense Caro-Kann'],
  ['Scandinavian Defense', 'Défense scandinave'],
  ['Pirc Defense', 'Défense Pirc'],
  ['Modern Defense', 'Défense moderne'],
  ['Alekhine Defense', 'Défense Alekhine'],
  ['Philidor Defense', 'Défense Philidor'],
  ['Petrovs Defense', 'Défense russe (Petrov)'],
  ['Russian Game', 'Défense russe (Petrov)'],
  ['Scotch Game', 'Partie écossaise'],
  ['Vienna Game', 'Partie viennoise'],
  ['Kings Gambit', 'Gambit du roi'],
  ['Kings Pawn Opening', 'Ouverture du pion roi'],
  ['Kings Pawn Game', 'Ouverture du pion roi'],
  ['Kings Knight Opening', 'Ouverture du cavalier roi'],
  ['Four Knights Game', 'Partie des quatre cavaliers'],
  ['Three Knights Opening', 'Partie des trois cavaliers'],
  ['Center Game', 'Partie du centre'],
  ['Danish Gambit', 'Gambit danois'],
  ['Bishops Opening', 'Ouverture du fou'],
  ['Ponziani Opening', 'Ouverture Ponziani'],
  ['Queens Gambit Declined', 'Gambit dame refusé'],
  ['Queens Gambit Accepted', 'Gambit dame accepté'],
  ['Queens Gambit', 'Gambit dame'],
  ['Slav Defense', 'Défense slave'],
  ['Semi Slav Defense', 'Défense semi-slave'],
  ['London System', 'Système de Londres'],
  ['Queens Pawn Opening', 'Ouverture du pion dame'],
  ['Queens Pawn Game', 'Ouverture du pion dame'],
  ['Kings Indian Defense', 'Défense est-indienne'],
  ['Kings Indian Attack', 'Attaque est-indienne'],
  ['Queens Indian Defense', 'Défense ouest-indienne'],
  ['Nimzo Indian Defense', 'Défense nimzo-indienne'],
  ['Indian Game', 'Début indien'],
  ['Grunfeld Defense', 'Défense Grünfeld'],
  ['Dutch Defense', 'Défense hollandaise'],
  ['Benoni Defense', 'Défense Benoni'],
  ['Benko Gambit', 'Gambit Benko'],
  ['Catalan Opening', 'Ouverture catalane'],
  ['English Opening', 'Ouverture anglaise'],
  ['Reti Opening', 'Ouverture Réti'],
  ['Zukertort Opening', 'Ouverture Zukertort'],
  ['Bird Opening', 'Ouverture Bird'],
  ['Englund Gambit', 'Gambit Englund'],
  ['Owens Defense', 'Défense Owen'],
  ['Nimzowitsch Defense', 'Défense Nimzowitsch'],
  ['Mieses Opening', 'Ouverture Mieses'],
  ['Van Geet Opening', 'Ouverture Van Geet'],
  ['Hungarian Opening', 'Ouverture hongroise'],
  ['Polish Opening', 'Ouverture polonaise'],
  ['Old Indian Defense', 'Défense vieille-indienne'],
  ['Elephant Gambit', 'Gambit de l\u2019éléphant'],
  ['Latvian Gambit', 'Gambit letton'],
  ['Colle System', 'Système Colle'],
  ['Trompowsky Attack', 'Attaque Trompowsky'],
  ['Stonewall Attack', 'Attaque Stonewall'],
  ['Van t Kruijs Opening', 'Ouverture Van \u2019t Kruijs'],
  ['Nimzowitsch Larsen Attack', 'Attaque Nimzowitsch-Larsen'],
  ['English Defense', 'Défense anglaise'],
  ['Richter Veresov Attack', 'Attaque Richter-Veresov'],
  ['Kings Fianchetto Opening', 'Ouverture fianchetto roi'],
  ['Old Benoni Defense', 'Défense Benoni ancienne']
];

/** Extrait le nom d'ouverture lisible d'une URL ECO de Chess.com. */
export function openingFromEcoUrl(url: string | undefined): string {
  if (!url) return '';
  const last = url.split('/openings/')[1] ?? '';
  // Le nom s'arrête avant la séquence de coups (ex. "...-3...Nf6-4.Ng5")
  const name = decodeURIComponent(last)
    .replace(/-\d+\..*$/, '')
    .replace(/\.\.\..*$/, '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return name;
}

/** Famille d'ouverture en français ; à défaut, les trois premiers mots du nom anglais. */
export function openingFamily(nameEn: string): string {
  if (!nameEn) return 'Ouverture inconnue';
  const clean = nameEn.replace(/'/g, '');
  let best: [string, string] | null = null;
  for (const f of FAMILIES) {
    if (clean.startsWith(f[0]) && (!best || f[0].length > best[0].length)) best = f;
  }
  if (best) return best[1];
  return clean.split(' ').slice(0, 3).join(' ');
}
