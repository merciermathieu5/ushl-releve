# ushl-releve

**Interface de DG unique des 32 équipes de la USHL**, et relevés centraux qui
l'alimentent : ushl.ca n'est interrogé que d'ici, jamais par l'interface.

## Interface de DG unique (depuis le 28 novembre 2026)

Adresse : https://merciermathieu5.github.io/ushl-releve/

- Au premier passage, le DG choisit son équipe parmi les 32. Le choix est
  retenu sur l'appareil (clé `ushl_dg_equipe_v1`) et se change en haut à
  droite (« Mon équipe »).
- Lien direct : `?equipe=CODE` (code ushl.ca, ex. `?equipe=SANJOSE`,
  `?equipe=ST.LOUIS`) ou nom de l'ancien dépôt (`?equipe=Sharks`).
- Les réglages de chaque DG (matrices, attentes, trios, composition,
  re-signatures, transactions) gardent le préfixe de l'ancienne interface du
  club (`sjs_`, `pit_`…) : comme toutes les pages sont servies depuis
  merciermathieu5.github.io, l'interface unique les retrouve tels quels.
- Alignements et production sont lus sur place dans `data/rosters.json` et
  `data/production.json` : aucun workflow de copie.
- `EQUIPES_DG` (dans `index.html`) : code, nom, ville, préfixe, couleurs et
  logo de chaque club. Les 10 clubs sans interface jusqu'ici (Colorado,
  Columbus, Detroit, Floride, Los Angeles, Minnesota, Rangers, St. Louis,
  Toronto, Utah) y ont reçu leurs couleurs; Montréal a retrouvé les siennes
  (son interface avait gardé celles des Sharks au portage).

Remplace les 22 interfaces par équipe (un dépôt chacune : Sharks, Penguins,
Kraken…), qui partageaient le même code à quelques constantes près. Leurs
pages redirigent vers celle-ci, avec l'équipe déjà choisie, et leurs
workflows de copie sont retirés : 44 workflows, environ 88 passages de
sécurité par jour et 44 copies après chaque simulation en moins, et une seule
interface à corriger au lieu de 22 portages.

Tests : `npm install jsdom --no-save`, puis `npm test`.
- `valide-interface.js` : le harnais complet de l'ancienne interface des
  Sharks (880 vérifications), sur l'équipe par défaut (SANJOSE).
- `valide-equipes.js` : les 32 équipes (identité, préfixes, alignement et
  production du relevé central, aucun autre club dans l'en-tête), le choix
  mémorisé, les liens `?equipe=` et l'écran de premier choix.

## Relève centrale des alignements

Relève les 32 alignements PRO sur ushl.ca une seule fois pour toute la ligue
et écrit `data/rosters.json`, que l'interface lit sur place.

Pourquoi (26 novembre 2026) : chaque dépôt relevait les 32 pages lui-même, soit
plus de 700 requêtes en quelques minutes. ushl.ca servait alors sa page
anti-robot (« Please wait while your request is being verified ») à presque
tous et les relèves plantaient.

Ménagements : en-têtes de navigateur ordinaire, pause aléatoire de 2 à 4 s
entre deux équipes, longue pause après une page anti-robot, et arrêt après
3 équipes bloquées de suite (un job de reprise retente 10 minutes plus tard
depuis un autre runner).

- `scripts/fetch-rosters.mjs` : le relevé (réutilise `parseRoster` de
  l'index.html de ce dépôt)
- `.github/workflows/alignements.yml` : 10 h 43 et 22 h 43 UTC, et à la demande

Pour relever à la main (après une ronde d'agents libres, par exemple) : onglet
Actions, « Relève centrale des alignements USHL », « Run workflow ».

## Relève centrale de la production

Relève la production des 32 clubs (pointage, fiche V-D-N et XtraStats) sur
ushl.ca une seule fois pour toute la ligue et écrit `data/production.json`;
l'interface y lit la part du club choisi. (22 clubs jusqu'au 28 novembre 2026.)

Pourquoi un relevé central (27 novembre 2026) : chaque dépôt relevait sa production lui-même
(3 pages, 3 essais chacune, puis un job de reprise), après chaque simulation,
une heure plus tard, et à ses deux crons que GitHub retarde de plusieurs
heures. Le 27 novembre, sans aucune nouvelle simulation, il y a eu 63 relèves
de production : ushl.ca servait sa page anti-robot et 11 ont échoué (courriels
« Run failed: Relève de la production USHL »). Le relevé central fait 65
requêtes lentes : XtraStats une fois, puis 2 pages par club (45 avant l'ajout
des 10 derniers clubs).

Mêmes ménagements que pour les alignements (pause de 2 à 4 s, arrêt après
3 pages bloquées de suite). Un club non relevé garde ses données; le job de
reprise retente 10 minutes plus tard, depuis un autre runner, seulement les
clubs manquants.

- `scripts/fetch-production.mjs` : le relevé (réutilise les parseurs de
  l'index.html de ce dépôt)
- `.github/workflows/production.yml` : lancé par la surveillance, et à la demande

## Surveillance des simulations

Surveille la page XtraStats de ushl.ca et, dès que sa date change (nouvelle
simulation), lance la relève centrale de la production. Une seconde passe suit
une heure plus tard par sécurité (sans changement, rien n'est committé).

- `scripts/surveiller.mjs` : le script (Node 20, aucune dépendance)
- `.github/workflows/surveiller.yml` : passe aux minutes 7, 27 et 47 de chaque heure
- `data/etat.json` : dernière date vue, passe en cours, déclenchement en attente (écrit par le robot)

Pour relever la production à la main : onglet Actions, « Relève centrale de la
production USHL », « Run workflow ».

## Commun

- `index.html` : l'interface unique, et la source des parseurs des relevés
- `scripts/depots.mjs` : les 32 clubs (codes ushl.ca), dans l'ordre du relevé
  de la production
- `valide.js`, `valide-alignements.js`, `valide-production.js`,
  `valide-interface.js` et `valide-equipes.js` : validation hors ligne
  (`npm test`; toutes sauf la première demandent `npm install jsdom --no-save`)

Aucun secret requis : la surveillance lance la relève de ce dépôt avec le
jeton intégré de GitHub. L'ancien secret `USHL_DISPATCH_TOKEN` (diffusion vers
les 22 dépôts) n'est plus utilisé et peut être supprimé, ainsi que le jeton à
accès fin correspondant.
