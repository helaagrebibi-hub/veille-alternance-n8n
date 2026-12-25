// Nœud n8n « Composer le récapitulatif » (Code, JavaScript)
// Compose l'email du lundi : résumé et notes de Gemini + offres des alertes et de La Bonne Alternance.
const d = $input.first().json;
const f = d.filtre || {};
const res = d.resultat || null;
const IA = d.ia || 'Gemini';
const erreurs = [...(f.erreurs || [])];
if (d.erreur) erreurs.push(d.erreur + ' : les offres sont envoyées sans le tri de ' + IA + '.');
const ecartees = { ...(f.ecartees || {}), ia: 0 };
const auj = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });   // AAAA-MM-JJ

const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\((h|f)\/(h|f)\)|\b(h|f)\/(h|f)\b|alternance|alternant\w*|apprenti\w*/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const connues = new Set(f.clesConnues || []);

// 1. Offres collectées : on applique l'avis de Gemini (note, profil, écartée ou non).
const avis = {};
for (const e of (res && res.evaluations) || []) avis[e.id] = e;
const retenues = [], rejetees = [];
for (const o of f.offres || []) {
  const e = avis[o.id];
  if (e && (!e.garder || e.statut === 'expirée')) { rejetees.push({ ...o, raison: e.raison }); ecartees.ia++; continue; }
  retenues.push({ ...o, note: e ? e.note : null, profil: (e && e.profil) || o.profil, raison: e ? e.raison : '',
    debutTxt: (e && e.debut) || '', statut: e ? e.statut : '', date_cloture: (e && e.date_cloture) || '' });
}
// ---- Mise en forme ----
const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dateFr = new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric' });
const pastille = (txt, fond, coul) => `<span style="background:${fond};color:${coul};padding:1px 6px;border-radius:8px;font-size:12px">${esc(txt)}</span>`;
const ligne = o => {
  const b = [];
  if (o.note != null) b.push(pastille(o.note + '/10', o.note >= 8 ? '#e3f5e8' : o.note >= 5 ? '#fff4d6' : '#f1f1f1', o.note >= 8 ? '#17663a' : o.note >= 5 ? '#8a5a00' : '#666'));
  if (o.debut === 'ok' || /2027/.test(o.debutTxt || o.debut || '')) b.push(pastille('début ' + (o.debutTxt || 'sept. 2027'), '#e3f5e8', '#17663a'));
  else b.push(pastille(o.debutTxt ? 'début ' + o.debutTxt : 'début non précisé', '#f1f1f1', '#666'));
  if (o.date_cloture) b.push(pastille('clôture ' + o.date_cloture, '#fde8e8', '#a11'));
  if (o.statut === 'à vérifier') b.push(pastille('statut à vérifier', '#f1f1f1', '#666'));
  const infos = [o.entreprise, o.lieu, o.source].filter(Boolean).map(esc).join(' · ');
  return `<li style="margin:0 0 8px"><a href="${esc(o.lien)}">${esc(o.titre)}</a> ${b.join(' ')}<br><span style="color:#666;font-size:12px">${infos}${o.details && !o.entreprise ? ' · ' + esc(o.details) : ''}</span>${o.raison ? `<br><span style="color:#444;font-size:12px"><i>${esc(o.raison)}</i></span>` : ''}</li>`;
};
const parNote = (a, b) => (b.note ?? -1) - (a.note ?? -1) || (a.debut === 'ok' ? 0 : 1) - (b.debut === 'ok' ? 0 : 1);
const blocProfils = liste => {
  const groupes = {};
  for (const o of liste) (groupes[o.profil || 'Autre'] = groupes[o.profil || 'Autre'] || []).push(o);
  return Object.entries(groupes)
    .sort((a, b) => Math.max(...b[1].map(o => o.note ?? -1)) - Math.max(...a[1].map(o => o.note ?? -1)))
    .map(([p, l]) => `<h4 style="margin:12px 0 4px">${esc(p)} (${l.length})</h4><ul style="padding-left:18px;margin:0">${l.sort(parNote).map(ligne).join('')}</ul>`).join('');
};
const titre3 = t => `<h3 style="margin:20px 0 6px;border-bottom:1px solid #ddd">${t}</h3>`;

let html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;max-width:720px">`;
html += `<h2 style="margin:0 0 4px">Veille alternance du ${esc(dateFr)}</h2>`;
html += `<p style="margin:0 0 12px;color:#555">${retenues.length} nouvelle(s) offre(s). Début visé : septembre 2027, Île-de-France.</p>`;
if (res && res.resume) html += `<div style="background:#f5f3ff;border-left:4px solid #6b5bd6;padding:10px 12px;margin:0 0 12px">${esc(res.resume).replace(/\n/g, '<br>')}</div>`;
const rappels = f.rappels || [];
if (rappels.length) {
  html += titre3(`Rappels : clôture bientôt (${rappels.length})`) + '<ul style="padding-left:18px;margin:0">';
  for (const r of rappels) html += `<li><a href="${esc(r.lien)}">${esc(r.titre)}</a> <span style="color:#666;font-size:12px">${esc(r.entreprise)}</span> ${pastille(r.jours === 0 ? "ferme aujourd'hui" : r.jours === 1 ? 'ferme demain' : `ferme dans ${r.jours} jours (${r.date_cloture})`, '#fde8e8', '#a11')}</li>`;
  html += '</ul>';
}
if (retenues.length) html += titre3(`Tes alertes et La Bonne Alternance (${retenues.length})`) + blocProfils(retenues);
if (!retenues.length) html += `<p>Rien de nouveau cette semaine qui respecte toutes tes règles.</p>`;
const lienMail = n => n.lien ? `<a href="${esc(n.lien)}">${esc(n.sujet)}</a>` : esc(n.sujet);
if ((f.reponses || []).length) {
  html += titre3(`Réponses à tes candidatures (${f.reponses.length})`) + '<ul style="padding-left:18px;margin:0">';
  for (const n of f.reponses) html += `<li>${lienMail(n)} <span style="color:#666;font-size:12px">${esc(n.expediteur)}</span></li>`;
  html += '</ul>';
}
if ((f.nonLus || []).length) {
  html += titre3(`Alertes à ouvrir à la main (${f.nonLus.length})`) + `<p style="margin:0 0 6px;color:#666;font-size:12px">Le workflow n'a pas réussi à découper ces emails en offres : clique pour les ouvrir dans Gmail.</p><ul style="padding-left:18px;margin:0">`;
  for (const n of f.nonLus) html += `<li>${lienMail(n)} <span style="color:#666;font-size:12px">${esc(n.expediteur)}</span></li>`;
  html += '</ul>';
}
if (rejetees.length) {
  html += `<p style="margin:18px 0 4px;color:#666;font-size:12px"><b>Écartées par ${IA} (${rejetees.length})</b> : jette un œil si tu as un doute.</p><ul style="padding-left:18px;margin:0;font-size:12px;color:#666">`;
  for (const o of rejetees) html += `<li><a href="${esc(o.lien)}" style="color:#666">${esc(o.titre)}</a> · ${esc(o.entreprise || o.details || o.source)} : <i>${esc(o.raison)}</i></li>`;
  html += '</ul>';
}
const e = ecartees;
const resume = [
  e.avant && `${e.avant} début avant sept. 2027`, e.dejaVue && `${e.dejaVue} déjà vue(s) une semaine précédente`,
  e.doublon && `${e.doublon} doublon(s)`, e.dev && `${e.dev} poste(s) de développeur`, e.ecole && `${e.ecole} annonce(s) d'école`,
  e.expiree && `${e.expiree} expirée(s)`, e.pasAlternance && `${e.pasAlternance} hors alternance (stages, CDI…)`,
  e.horsInfo && `${e.horsInfo} hors informatique`, e.ia && `${e.ia} écartée(s) par ${IA}`,
].filter(Boolean);
html += `<p style="margin-top:20px;color:#888;font-size:12px">Écartées : ${resume.length ? resume.join(', ') : 'aucune'}.<br>`;
html += `Vérifie toujours la date de clôture sur la page de l'offre avant de candidater.</p>`;
if (erreurs.length) html += `<p style="color:#b00020;font-size:12px">Problèmes pendant la collecte :<br>${erreurs.map(esc).join('<br>')}</p>`;
html += '</div>';

// Lignes à enregistrer dans l'historique (Data Table « veille_offres ») : tout ce qui a été montré ou écarté par Gemini.
const historique = [...retenues.map(o => ({ ...o, statut: o.statut || 'envoyée' })), ...rejetees.map(o => ({ ...o, statut: 'écartée par ' + IA }))]
  .map(o => ({
    cle: String((o.cles && o.cles[0]) || o.id || ''), cle_titre: String((o.cles && o.cles[1]) || ''),
    titre: String(o.titre || '').slice(0, 250), entreprise: String(o.entreprise || (o.details || '').split(/\s[·\-–|]\s|,/)[0] || '').slice(0, 120), source: String(o.source || ''),
    lien: String(o.lien || ''), profil: String(o.profil || ''), debut: String(o.debutTxt || (o.debut === 'ok' ? 'sept. 2027' : '')),
    date_cloture: /^\d{4}-\d{2}-\d{2}$/.test(o.date_cloture || '') ? o.date_cloture : '', statut: String(o.statut || ''),
    note: o.note == null ? '' : String(o.note), premiere_vue: auj,
  }));

const nb = retenues.length;
return [{ json: { sujet: `Veille alternance : ${nb} nouvelle(s) offre(s) (${dateFr})`, html, nb, historique } }];
