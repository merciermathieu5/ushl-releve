/**
 * Les 32 clubs de la ligue (codes ushl.ca), dans l'ordre du relevé de la
 * production : les 22 clubs qui avaient leur propre interface, dans l'ordre
 * de leurs anciens dépôts, puis les 10 autres (ajoutés le 28 novembre 2026
 * avec l'interface unique).
 *
 * Avant le 28 novembre 2026, ce fichier listait aussi les 22 dépôts des
 * interfaces par équipe, où scripts/diffuser.mjs lançait la copie des relevés.
 * L'interface unique (index.html de ce dépôt) lit les relevés sur place :
 * plus de dépôts à prévenir, plus de jeton USHL_DISPATCH_TOKEN.
 */
export const PROPRIETAIRE = 'merciermathieu5';
export const BRANCHE = 'main';

export const CLUBS = [
  'CHICAGO', 'BOSTON', 'MONTREAL', 'VANCOUVER', 'WASHINGTON', 'NEWJERSEY',
  'ANAHEIM', 'CALGARY', 'PHILLY', 'VEGAS', 'CAROLINA', 'ISLANDERS', 'WINNIPEG',
  'SEATTLE', 'TAMPABAY', 'EDMONTON', 'PITTSBURGH', 'NASHVILLE', 'BUFFALO',
  'SANJOSE', 'DALLAS', 'OTTAWA',
  'COLORADO', 'COLUMBUS', 'DETROIT', 'FLORIDE', 'LOSANGELES', 'MINNESOTA',
  'NYRANGERS', 'ST.LOUIS', 'TORONTO', 'UTAH'
];
