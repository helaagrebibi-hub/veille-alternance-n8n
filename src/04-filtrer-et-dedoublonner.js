// Nœud n8n « Filtrer et dédoublonner » (Code, JavaScript)
// Filtre, dédoublonne et classe les offres (l'email est composé plus loin, après l'avis de Gemini).
// ---- Réglages ----
const DEBUT_VISE = { annee: 2027, mois: 9 };   // septembre 2027

const toutes = [], erreurs = [], nonLus = [], reponses = [];
for (const it of $('Regrouper les sources').all()) {
  const j = it.json || {};
  (j.offres || []).forEach(o => toutes.push(o));
  (j.erreurs || []).forEach(e => erreurs.push(e));
  (j.nonLus || []).forEach(e => nonLus.push(e));
  (j.reponses || []).forEach(e => reponses.push(e));
}

const MOIS = { janvier: 1, janv: 1, 'février': 2, fevrier: 2, 'févr': 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7,
  'août': 8, aout: 8, septembre: 9, sept: 9, octobre: 10, novembre: 11, 'décembre': 12, decembre: 12,
  january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
const NOMS_MOIS = Object.keys(MOIS).sort((a, b) => b.length - a.length).join('|');

function datesDans(s, avecAnneeSeule) {
  const d = [];
  let m;
  const reJMA = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})\b/g;
  while ((m = reJMA.exec(s))) d.push({ a: +m[3], m: +m[2] });
  const reMA = /(?<![\d\/.-])(\d{1,2})[\/.-](20\d{2})\b/g;
  while ((m = reMA.exec(s))) if (+m[1] >= 1 && +m[1] <= 12) d.push({ a: +m[2], m: +m[1] });
  const reNom = new RegExp(`(?:^|[^a-zà-ü])(${NOMS_MOIS})\\.?\\s*(?:de\\s+|d')?(20\\d{2})\\b`, 'g');
  while ((m = reNom.exec(s))) d.push({ a: +m[2], m: MOIS[m[1]] });
  const reRentree = /rentr[ée]e(?:\s+scolaire)?\s*(?:de\s+)?(20\d{2})/g;
  while ((m = reRentree.exec(s))) d.push({ a: +m[1], m: 9 });
  if (avecAnneeSeule) {
    // dans un titre, « 2026 » seul veut dire que l'offre démarre avant septembre 2027
    const reA = /\b(20\d{2})\b/g;
    while ((m = reA.exec(s))) if (+m[1] <= DEBUT_VISE.annee - 1) d.push({ a: +m[1], m: 12 });
  }
  return d;
}

// Renvoie 'ok' (début sept. 2027 ou après), 'avant' (début clairement plus tôt) ou 'inconnu'.
function debut(titre, texte) {
  const t = (texte || '').toLowerCase().replace(/\s+/g, ' ');
  const ti = (titre || '').toLowerCase();
  const dates = datesDans(ti, true);
  const reCtx = /(début|debut|démarr\w*|demarr\w*|commenc\w*|à partir d\w*|a partir d\w*|dès le|rentrée|rentree|prise de poste|start\w*|à pourvoir|a pourvoir|disponibilité|date d'entrée)[^.;!?\n]{0,60}/g;
  let m;
  while ((m = reCtx.exec(t))) dates.push(...datesDans(m[0], false));
  const vise = DEBUT_VISE.annee * 12 + DEBUT_VISE.mois;
  if (dates.some(x => x.a * 12 + x.m >= vise)) return 'ok';
  if (dates.length) return 'avant';
  if (/(démarrage|prise de poste|début)\s+(immédiat|imm[ée]diatement|dès que possible|asap)|poste à pourvoir (immédiatement|dès que possible|asap)|\basap\b|démarrage dès maintenant/.test(t + ' ' + ti)) return 'avant';
  return 'inconnu';
}

// Profil : décidé uniquement sur l'intitulé du poste (la description parle souvent de « data » ou d'« audit » pour tout et n'importe quoi).
const PROFILS = [
  ['Audit IT', /audit|contr[ôo]le interne|risques? (it|si|informatique|cyber)|itgc|\bsox\b/i],
  ['Cyber / CSIRT', /cyber|csirt|\bcert\b|\bsoc\b|s[ée]curit[ée] (informatique|des syst[èe]mes|des si|si\b|it\b|op[ée]rationnelle)|\bssi\b|\brssi\b|pentest|iso ?27001|\biam\b|\bgrc\b|forensi/i],
  ['Compliance / data', /\bdata\b|donn[ée]es|\bbi\b|business intelligence|power ?bi|analytics|conformit|compliance|reporting/i],
  ['Automatisation / IA', /automatisation|\brpa\b|power (platform|automate|apps)|intelligence artificielle|\bia\b|\bai\b|machine learning|uipath|low[- ]?code/i],
  ['Support IT', /support|helpdesk|help desk|service desk|technicien|it ops|poste de travail|administrat\w* (syst|r[ée]seau|informatique)|infrastructure|exploitation/i],
  ['Chef de projet SI', /chef(fe)? de projet|charg[ée]e? de projet|project manager|\bamoa\b|\bmoa\b|business analyst|\bpmo\b|product owner|consultant|fonctionnel/i],
];
function profil(o) {
  for (const [nom, re] of PROFILS) if (re.test(o.titre)) return nom;
  return 'Autres pistes (informatique)';
}

// Filtre « informatique » : l'intitulé doit contenir un mot du domaine IT, sinon l'offre est écartée.
const TITRE_IT = /informati|administrat\w* (syst|r[ée]seau)|ing[ée]nieur (syst|r[ée]seau)|\b(it|si|ssi|dsi|soc|bi|erp|crm|sap|ia|ai|rpa|amoa|moa|pmo|grc|iam|itgc|cert|csirt|rssi|sql|tic)\b|syst[eè]mes? d.information|r[ée]seaux?|cloud|num[ée]rique|\bdata\b|donn[ée]es|cyber|s[ée]curit[ée] (informatique|des syst[eè]mes|it\b|si\b|op[ée]rationnelle)|logiciel|software|\btech\b|technolog|infrastructure|t[ée]l[ée]com|intelligence artificielle|machine learning|automatisation|power ?(bi|platform|apps|automate)|business intelligence|business analyst|product owner|scrum|helpdesk|help desk|service desk|support (it|informatique|utilisateurs?|applicatif|technique|syst)|technicien (informatique|support|r[ée]seau|syst|helpdesk)|technico|fonctionnel|applicati|iso ?27001|salesforce|servicenow|python|analytics|digital|transformation/i;
// Métiers à écarter même s'ils contiennent « digital » ou « data » de façon secondaire.
const HORS_IT = /marketing|commercial|vente|communication|community manager|graphis|ressources humaines|\brh\b|comptab|\bpaie\b|juridique|\bachats?\b|logistique|supply|financ|contr[ôo]le(ur|use)? de gestion|accessibilit/i;
const IT_FORT = /informati|\b(it|si|dsi|bi|erp|sap)\b|cyber|\bdata\b|donn[ée]es|syst[eè]mes? d.information|power ?bi|business intelligence|r[ée]seau|cloud|logiciel/i;
const estIT = t => TITRE_IT.test(t) && !(HORS_IT.test(t) && !IT_FORT.test(t));
const decEnt = s => String(s || '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

const DEV = /\b(d[ée]veloppeu[rs]e?|developer|software engineer|full[- ]?stack|front[- ]?end|back[- ]?end|devops|int[ée]grateur web)\b/i;
// Écoles et organismes de formation qui publient des « offres » pour recruter des élèves.
const ECOLES = /(galileo|iscod|insiac|kaischool|kaischool|\bstudi\b|ironhack|openclassrooms|ipssi|my ?digital ?school|digital campus|hexagone|wild code|\bcfa\b|[ée]cole|school|academy|acad[ée]mie|institut de formation|organisme de formation|sup de vinci|\bepsi\b|\bwis\b|esiee[- ]it|\bitic\b|\baston\b|\bipi\b|\biris\b|pigier|ascencia|estiam|guardia|oteria|ifocop|simplon|diginamic|m2i formation|aftec|formasup|\bf2i\b|3w academy|jedha|o.clock|le wagon|datascientest|studialis|coll[èe]ge de paris|\bescen\b|\biscom\b|\biia\b|\bpsb\b|nextformation|\bigs\b|\bisitech\b|\bena\b formation|\bcesi\b|\bestiam\b|efficom|ecole-it|\bit[- ]akademy|formation en alternance chez nous)/i;
// Indices dans l'intitulé : niveau de diplôme entre parenthèses, titres RNCP (« Expert en… », « Manager en… », « Mastère »).
const TITRE_ECOLE = /\(\s*bac\s*\+\s*\d\s*\)|\b(expert|manager|concepteur)\s*\(?e?\)?\s+en\s+(?!alternance|apprentissage|contrat|charge)|^\s*((alternance|alternant\(?e?\)?|apprenti\(?e?\)?)\s*[-–:]?\s*)?(responsable|d[ée]veloppeur|administrateur|technicien|chef de projet)\s+en\s+(?!alternance|apprentissage|contrat|charge)|\bmast[èe]re\b|\btitre rncp\b|\bformation (gratuite|financ[ée]e|dipl[ôo]mante)\b|\bcursus\b/i;
const EXPIREE = /(offre (expir[ée]e|pourvue|cl[ôo]tur[ée]e)|n'est plus disponible|plus en ligne|no longer accepting|position (has been )?filled)/i;
const PAS_ALTERNANCE = /\b(stage|stagiaire|internship|intern|cdi|cdd|freelance|ind[ée]pendant|interim|int[ée]rim|full[- ]time|temps plein permanent|permanent contract)\b/i;
const EST_ALTERNANCE = /altern|apprenti|apprentice|work[- ]?study|contrat pro|professionnalisation/i;

const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\((h|f)\/(h|f)\)|\b(h|f)\/(h|f)\b|alternance|alternant\w*|apprenti\w*/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

// Historique durable : la Data Table « veille_offres » (lue au début du workflow).
let lignes = [];
try {
  const brut = $('Lire historique').all().map(i => i.json || {});
  const err = brut.find(r => r.error);
  if (err) erreurs.push("Historique : la Data Table « veille_offres » n'a pas pu être lue (" + (err.error.message || err.error) + ')');
  lignes = brut.filter(r => r.cle || r.cle_titre);
} catch (e) { erreurs.push("Historique : la Data Table « veille_offres » n'a pas pu être lue (" + e.message + ')'); }
const dejaVues = new Set();
for (const r of lignes) { if (r.cle) dejaVues.add(String(r.cle)); if (r.cle_titre) dejaVues.add(String(r.cle_titre)); }
const cleTitre = o => 't:' + norm(o.titre) + '|' + norm(o.entreprise || (o.details || '').split(/\s[·\-–|]\s|,/)[0]);

const ecartees = { horsInfo: 0, avant: 0, dev: 0, ecole: 0, expiree: 0, doublon: 0, dejaVue: 0, pasAlternance: 0 };
const vuesCetteFois = new Set();
const gardees = [];
for (const o of toutes) {
  o.titre = decEnt(o.titre); o.entreprise = decEnt(o.entreprise);
  const titre = o.titre || '';
  if (o.alternance === false) { ecartees.pasAlternance++; continue; }
  // Offres venant des alertes email : le type de contrat est souvent écrit sous le titre (ex. « CDI » chez Indeed).
  // On garde seulement si « alternance / apprenti… » apparaît dans le titre ou juste en dessous, et on écarte CDI, CDD, stages…
  if (o.alternance === null) {
    const zone = titre + ' ' + (o.details || '');
    if (/\b(cdi|cdd)\b/i.test(zone) && !EST_ALTERNANCE.test(titre)) { ecartees.pasAlternance++; continue; }
    if (!EST_ALTERNANCE.test(zone)) { ecartees.pasAlternance++; continue; }
    if (PAS_ALTERNANCE.test(titre) && !EST_ALTERNANCE.test(titre)) { ecartees.pasAlternance++; continue; }
  }
  if (DEV.test(titre)) { ecartees.dev++; continue; }
  if (ECOLES.test(o.entreprise || '') || ECOLES.test(o.details || '') || /(galileo|iscod|insiac|\bstudi\b|ironhack|openclassrooms|ipssi|my ?digital ?school)/i.test(titre) || TITRE_ECOLE.test(titre)) { ecartees.ecole++; continue; }
  if (o.expiree || EXPIREE.test(o.texte || '')) { ecartees.expiree++; continue; }
  const d = o.debutApi || debut(titre, o.texte);
  if (d === 'avant') { ecartees.avant++; continue; }
  const cles = [o.id];
  if (o.titre && !/titre non lu/.test(o.titre)) cles.push(cleTitre(o));
  if (cles.some(k => vuesCetteFois.has(k))) { ecartees.doublon++; continue; }
  cles.forEach(k => vuesCetteFois.add(k));
  if (cles.some(k => dejaVues.has(k))) { ecartees.dejaVue++; continue; }
  // Les sources larges (alertes « Apprenti », métiers ROME) ramènent aussi des postes hors informatique : on les retire.
  const titreNonLu = /titre non lu/.test(titre);
  if (!estIT(titreNonLu ? (o.details || '') : titre) && !(titreNonLu && !o.details)) { ecartees.horsInfo++; continue; }
  const pr = profil(o);
  gardees.push({ ...o, debut: d, profil: pr, cles });
}

// Rappels : offres déjà repérées dont la date de clôture tombe dans les 10 prochains jours.
const auj = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' })); auj.setHours(0, 0, 0, 0);
const rappels = [];
for (const r of lignes) {
  if (!r.date_cloture || /expir/i.test(r.statut || '')) continue;
  const d = new Date(String(r.date_cloture).slice(0, 10) + 'T00:00:00');
  if (isNaN(d)) continue;
  const jours = Math.round((d - auj) / 864e5);
  if (jours >= 0 && jours <= 10) rappels.push({ titre: r.titre, entreprise: r.entreprise, lien: r.lien, date_cloture: String(r.date_cloture).slice(0, 10), jours });
}
rappels.sort((a, b) => a.jours - b.jours);

return [{ json: {
  offres: gardees.map(({ texte, ...o }) => ({ ...o, extrait: String(texte || '').replace(/\s+/g, ' ').slice(0, 700) })),
  ecartees, erreurs, nonLus, reponses, rappels,
  clesConnues: [...dejaVues],
  connues: lignes.slice(-400).map(r => [r.titre, r.entreprise].filter(Boolean).join(' | ')),
} }];
