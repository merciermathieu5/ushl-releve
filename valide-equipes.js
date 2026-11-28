/**
 * Validation de l'interface de DG unique pour les 32 équipes (jsdom).
 *
 * Pour chaque club : ouverture avec ?equipe=CODE, identité (titre, logo,
 * couleurs, sélecteur), réglages sauvegardés sous le préfixe de l'ancienne
 * interface, alignement et production lus dans les relevés centraux
 * (data/rosters.json et data/production.json de ce dépôt), et aucune
 * trace d'un autre club dans l'en-tête. Vérifie aussi le choix mémorisé,
 * les liens ?equipe=Sharks (ancien dépôt) et l'écran de premier choix.
 *
 * Usage : node valide-equipes.js   (demande jsdom : npm install jsdom --no-save)
 */
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const ROSTERS = fs.readFileSync(path.join(__dirname, 'data', 'rosters.json'), 'utf8');
const PRODUCTION = fs.readFileSync(path.join(__dirname, 'data', 'production.json'), 'utf8');
const BASE = 'https://merciermathieu5.github.io/ushl-releve/';

let ok = 0, ko = 0;
function verifier(cond, libelle) {
  if (cond) ok++; else { ko++; console.log('  ✗ ' + libelle); }
}

/* Ouvre l'interface. stockage : valeurs à placer dans localStorage avant le démarrage. */
async function ouvrir(requete, stockage = {}) {
  const erreurs = [];
  // Erreurs des scripts de la page (jsdomError), sans le bruit des ressources externes.
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/Could not load|Not implemented/.test(e.message)) erreurs.push(e.message); });
  const dom = new JSDOM(html, {
    virtualConsole: vc,
    runScripts: 'dangerously',
    url: BASE + requete,
    pretendToBeVisual: true,
    // Préparé avant l'exécution des scripts de la page.
    beforeParse(W) {
      for (const [k, v] of Object.entries(stockage)) W.localStorage.setItem(k, v);
      W.addEventListener('error', e => erreurs.push(e.message));
      // Les fichiers du dépôt sont servis comme sur GitHub Pages; aucun autre réseau.
      W.fetch = async (url) => {
        const u = String(url);
        const corps = u.endsWith('data/rosters.json') ? ROSTERS
          : u.endsWith('data/production.json') ? PRODUCTION : null;
        if (corps === null) throw new Error('réseau désactivé en test : ' + u);
        return { ok: true, status: 200, json: async () => JSON.parse(corps), text: async () => corps };
      };
    }
  });
  const W = dom.window;
  await new Promise(r => setTimeout(r, 150));
  return { W, S: W.__SJS__, erreurs };
}

(async () => {
  const rosters = JSON.parse(ROSTERS);
  const production = JSON.parse(PRODUCTION);

  const { S: S0 } = await ouvrir('');
  const EQUIPES = S0.EQUIPES_DG;

  console.log('— Table des équipes');
  verifier(EQUIPES.length === 32, '32 équipes dans EQUIPES_DG (' + EQUIPES.length + ')');
  verifier(new Set(EQUIPES.map(e => e.code)).size === 32, 'Codes uniques');
  verifier(new Set(EQUIPES.map(e => e.pref)).size === 32, 'Préfixes de sauvegarde uniques');
  const codesLigue = new Set(S0.LIGUE.map(e => e.c));
  verifier(EQUIPES.every(e => codesLigue.has(e.code)), 'Chaque équipe existe dans les formations de la ligue (LIGUE)');
  verifier(EQUIPES.every(e => rosters.equipes[e.code]), 'Chaque équipe existe dans data/rosters.json');
  verifier(EQUIPES.every(e => e.couleurs.length === 6 && e.couleurs.every(c => /^#[0-9a-f]{6}$/i.test(c))),
    'Six couleurs valides par équipe');
  verifier(EQUIPES.every(e => /^https:\/\/ushl\.ca\//.test(e.logo)), 'Logos servis par ushl.ca');

  /* Préfixes des 22 anciennes interfaces : les réglages des DG doivent rester lisibles. */
  const ANCIENS = { SANJOSE: 'sjs', PITTSBURGH: 'pit', SEATTLE: 'sea', MONTREAL: 'mtl', OTTAWA: 'ott',
    VANCOUVER: 'van', NASHVILLE: 'nsh', WINNIPEG: 'win', BOSTON: 'bos', CHICAGO: 'chi', TORONTO: 'tor' };
  for (const [code, pref] of Object.entries(ANCIENS)) {
    verifier(EQUIPES.find(e => e.code === code)?.pref === pref, `Préfixe conservé pour ${code} : ${pref}_`);
  }

  console.log('— Chaque équipe ouverte par ?equipe=CODE');
  for (const e of EQUIPES) {
    const { W, S, erreurs } = await ouvrir('?equipe=' + encodeURIComponent(e.code));
    const doc = W.document;
    verifier(erreurs.length === 0, `${e.code} : aucune erreur JavaScript (${erreurs.join(' | ')})`);
    if (!S) { verifier(false, `${e.code} : interface chargée`); continue; }
    verifier(S.CONFIG.equipe === e.code, `${e.code} : CONFIG.equipe`);
    verifier(Object.values(S.CLES_LS).every(k => k.startsWith(e.pref + '_')), `${e.code} : réglages sous ${e.pref}_`);
    verifier(Object.values(S.CONFIG.urls).filter(u => u.includes('team=')).every(u => u.endsWith('team=' + encodeURIComponent(e.code))),
      `${e.code} : adresses ushl.ca du club`);
    verifier(doc.title.startsWith(e.nom), `${e.code} : titre de la page`);
    verifier(doc.querySelector('header h1').textContent.includes(e.nom.toUpperCase()), `${e.code} : titre de l'en-tête`);
    const logo = doc.getElementById('logoEquipe');
    verifier(logo.getAttribute('src') === e.logo && logo.getAttribute('alt') === e.nom, `${e.code} : logo`);
    verifier(doc.documentElement.style.getPropertyValue('--teal') === e.couleurs[0]
      && doc.documentElement.style.getPropertyValue('--orange') === e.couleurs[4], `${e.code} : couleurs`);
    verifier(doc.getElementById('choixEquipe').value === e.code
      && doc.getElementById('choixEquipe').options.length === 32, `${e.code} : sélecteur sur le club (32 choix)`);
    verifier(!doc.getElementById('ecranChoix'), `${e.code} : pas d'écran de choix (équipe donnée)`);
    verifier(W.localStorage.getItem(S.CLE_EQUIPE_CHOISIE) === e.code, `${e.code} : choix mémorisé`);
    verifier(S.SECOURS_ROSTER.length >= 15, `${e.code} : alignement de secours tiré de LIGUE (${S.SECOURS_ROSTER.length})`);

    // Alignement du relevé central
    const releve = rosters.equipes[e.code].joueurs;
    verifier(S.ETAT.roster.length === releve.length, `${e.code} : alignement du relevé central (${S.ETAT.roster.length}/${releve.length})`);
    verifier(S.ETAT.source.startsWith('ushl.ca du '), `${e.code} : source = relevé ushl.ca`);
    const rangees = doc.querySelectorAll('#tbodyAlign tr, table#tableAlign tbody tr');
    verifier(rangees.length === 0 || rangees.length >= 15, `${e.code} : table d'alignement rendue`);

    // Production : la part du club dans le relevé central, jamais celle d'un autre
    const part = production.equipes[e.code];
    if (part && part.pointage) {
      const n = part.pointage.patineurs.length + part.pointage.gardiens.length;
      verifier(S.ETAT.scoring.patineurs.length + S.ETAT.scoring.gardiens.length === n,
        `${e.code} : production du relevé central (${n} joueurs)`);
      verifier(String(S.ETAT.prodSource || '').startsWith('relevé automatique'), `${e.code} : source de production`);
    } else {
      verifier(S.ETAT.scoring.patineurs.length === 0, `${e.code} : sans relevé de production, rien d'un autre club`);
    }

    // Aucune trace d'un autre club dans l'en-tête (hors liste du sélecteur)
    const entete = doc.querySelector('header').cloneNode(true);
    entete.querySelector('#choixEquipe')?.remove();
    const texte = entete.textContent.toUpperCase();
    const intrus = S.LIGUE.filter(x => x.c !== e.code && texte.includes(x.n.toUpperCase())).map(x => x.n);
    verifier(intrus.length === 0, `${e.code} : en-tête sans autre club (${intrus.join(', ')})`);

    // Calculateur d'OV et constructeur de transactions centrés sur le club
    verifier(S.TX_ETAT.eqA === e.code, `${e.code} : constructeur de transactions sur le club`);
    const selOvd = doc.getElementById('ovdEquipe') || doc.querySelector('select[id*="Equipe"][id*="vd"]');
    if (selOvd) verifier(selOvd.querySelector('option').value === e.code, `${e.code} : calculateur d'OV sur le club`);
  }

  console.log('— Choix de l\'équipe');
  {
    const { W, S } = await ouvrir('');
    verifier(!!W.document.getElementById('ecranChoix'), 'Sans lien ni choix mémorisé : écran de choix affiché');
    verifier(W.document.querySelectorAll('#ecranChoix button[data-code]').length === 32, 'Écran de choix : 32 équipes');
    verifier(S.CONFIG.equipe === 'SANJOSE', 'Interface en arrière-plan sur l\'équipe par défaut');
  }
  {
    const { W, S } = await ouvrir('', { ushl_dg_equipe_v1: 'WINNIPEG' });
    verifier(S.CONFIG.equipe === 'WINNIPEG', 'Choix mémorisé repris sans lien');
    verifier(!W.document.getElementById('ecranChoix'), 'Choix mémorisé : pas d\'écran de choix');
    verifier(W.location.search === '?equipe=WINNIPEG', 'Adresse complétée pour un lien partageable (' + W.location.search + ')');
  }
  {
    const { S, W } = await ouvrir('?equipe=OTTAWA', { ushl_dg_equipe_v1: 'WINNIPEG' });
    verifier(S.CONFIG.equipe === 'OTTAWA', 'Le lien l\'emporte sur le choix mémorisé');
    verifier(W.localStorage.getItem('ushl_dg_equipe_v1') === 'OTTAWA', 'Le lien devient le nouveau choix mémorisé');
  }
  for (const [demande, attendu] of [['Sharks', 'SANJOSE'], ['senateurs', 'OTTAWA'], ['GoldenKnights', 'VEGAS'],
    ['Leafs', 'TORONTO'], ['st.louis', 'ST.LOUIS'], ['STLOUIS', 'ST.LOUIS'], ['pittsburgh', 'PITTSBURGH']]) {
    const { S } = await ouvrir('?equipe=' + encodeURIComponent(demande));
    verifier(S.CONFIG.equipe === attendu, `?equipe=${demande} → ${attendu} (obtenu ${S.CONFIG.equipe})`);
  }
  {
    const { W, S } = await ouvrir('?equipe=INCONNUE');
    verifier(S.CONFIG.equipe === 'SANJOSE' && !!W.document.getElementById('ecranChoix'),
      'Code inconnu : écran de choix');
  }
  {
    // Réglages d'un DG des Penguins sauvegardés par l'ancienne interface
    const trios = JSON.stringify({ sentinelle: true });
    const { S, W } = await ouvrir('?equipe=PITTSBURGH', { pit_trios_v1: trios });
    verifier(S.CLES_LS.trios === 'pit_trios_v1' && W.localStorage.getItem(S.CLES_LS.trios) === trios,
      'Réglages de l\'ancienne interface des Penguins retrouvés (pit_trios_v1)');
  }

  console.log(`\n${ok}/${ok + ko} vérifications réussies`);
  process.exit(ko ? 1 : 0);
})();
