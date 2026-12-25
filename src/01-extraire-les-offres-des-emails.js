// Nœud n8n « Extraire les offres des emails » (Code, JavaScript)
// Repère les offres dans les emails d'alerte (LinkedIn, Indeed, Welcome to the Jungle, JobTeaser, Orange).
// Si un email ne contient aucun lien reconnu, il est listé à part dans le récapitulatif.
const offres = [];
const nonLus = [];
const reponses = [];
const erreurs = [];

const dec = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
const ent = s => (s || '')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&#8217;/g, "'")
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&eacute;/g, 'é').replace(/&egrave;/g, 'è').replace(/&agrave;/g, 'à').replace(/&ccedil;/g, 'ç');
const propre = s => ent((s || '').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const generique = /^(voir|postuler|apply|view|see|en savoir|découvrir|decouvrir|plus d|candidater|consulter|afficher|show|unsubscribe|se désabonner|gérer|manage|modifier)/i;

const motifs = [
  { source: 'LinkedIn', re: /linkedin\.com\/(?:comm\/)?jobs\/view\/(?:[^\/?"'\s]*-)?(\d{6,})/i,
    url: m => 'https://www.linkedin.com/jobs/view/' + m[1], id: m => 'li-' + m[1] },
  { source: 'Indeed', re: /indeed\.[a-z.]+\/[^"'\s<>]*?[?&](?:jk|vjk)=([a-f0-9]{16})/i,
    url: m => 'https://fr.indeed.com/viewjob?jk=' + m[1], id: m => 'in-' + m[1] },
  { source: 'Welcome to the Jungle', re: /welcometothejungle\.com\/(?:fr|en)\/companies\/([^\/?"'\s<>]+)\/jobs\/([^\/?"'\s<>#]+)/i,
    url: m => `https://www.welcometothejungle.com/fr/companies/${m[1]}/jobs/${m[2]}`, id: m => 'wttj-' + m[1] + '-' + m[2] },
  // garde le sous-domaine de l'école (ex. cyu.jobteaser.com) pour que le lien ouvre ton Career Center
  { source: 'JobTeaser', re: /((?:[a-z0-9-]+\.)?jobteaser\.com)\/(?:[a-z]{2}\/)?job-offers\/([a-z0-9-]{10,})/i,
    url: m => 'https://' + m[1] + '/fr/job-offers/' + m[2], id: m => 'jt-' + m[2].slice(0, 36) },
  { source: 'Hellowork', re: /hellowork\.com\/fr-fr\/emplois?\/(\d{5,})\.html/i,
    url: m => 'https://www.hellowork.com/fr-fr/emplois/' + m[1] + '.html', id: m => 'hw-' + m[1] },
  { source: 'Orange', re: /(?:[a-z0-9-]+\.)*orange\.(?:jobs|com)\/[^"'\s<>]*(?:offer|offre|job|emploi)[^"'\s<>]*/i,
    url: m => 'https://' + m[0], id: m => 'or-' + m[0].replace(/^.*?\//, '').slice(0, 120) },
];

for (const item of $input.all()) {
  const j = item.json || {};
  if (j.error) { erreurs.push('Gmail : ' + String(j.error.message || JSON.stringify(j.error)).slice(0, 200)); continue; }
  if (!j.id && !j.html && !j.text) continue; // aucun email trouvé cette semaine
  const html = j.html || j.textAsHtml || '';
  const sujet = j.subject || '(sans objet)';
  const expediteur = (j.from && (j.from.text || (j.from.value && j.from.value[0] && j.from.value[0].address))) || '';
  const parId = {};

  const liens = [];
  const reA = /<a\b[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let a;
  while ((a = reA.exec(html)) !== null) {
    // texte qui suit le lien (entreprise, lieu...), jusqu'au lien suivant seulement
    let suite = html.slice(reA.lastIndex, reA.lastIndex + 800);
    const prochain = suite.search(/<a\b/i);
    if (prochain >= 0) suite = suite.slice(0, prochain);
    const apres = propre(suite).slice(0, 220);
    liens.push({ href: a[1], texte: propre(a[2]), apres });
  }
  if (liens.length === 0) {
    const txt = j.text || '';
    const reU = /https?:\/\/[^\s<>"')\]]+/g;
    let u;
    while ((u = reU.exec(txt)) !== null) {
      const avant = txt.slice(Math.max(0, u.index - 160), u.index).split('\n').map(s => s.trim()).filter(Boolean).pop() || '';
      liens.push({ href: u[0], texte: avant, apres: txt.slice(reU.lastIndex, reU.lastIndex + 220).replace(/\s+/g, ' ') });
    }
  }

  for (const l of liens) {
    const h = dec(dec(ent(l.href)));
    for (const mo of motifs) {
      const m = h.match(mo.re);
      if (!m) continue;
      const id = mo.id(m);
      const titreOk = l.texte && l.texte.length >= 4 && l.texte.length <= 160 && !generique.test(l.texte);
      if (!parId[id]) {
        parId[id] = { source: mo.source, id, titre: titreOk ? l.texte : '', entreprise: '', lieu: '',
          lien: mo.url(m), texte: (titreOk ? l.texte : '') + ' \n ' + l.apres, details: l.apres.slice(0, 160),
          alternance: null, date: j.date || '', email: sujet };
      } else if (titreOk && (!parId[id].titre || parId[id].titre.length < l.texte.length)) {
        parId[id].titre = l.texte;
        parId[id].texte = l.texte + ' \n ' + parId[id].texte;
      }
      break;
    }
  }
  const trouvees = Object.values(parId).map(o => ({ ...o, titre: o.titre || `Offre ${o.source} (titre non lu, voir le lien)` }));
  if (trouvees.length === 0) {
    const lien = j.id ? 'https://mail.google.com/mail/u/0/#all/' + j.id : '';
    // emails de confirmation sans offre (inscription, alerte activée…) : ignorés
    if (/est maintenant active|officiellement des n[ôo]tres|compl[ée]tez vos informations|bienvenue|confirm(ez|ation) (de )?(votre|ton) (adresse|e-?mail|alerte)/i.test(sujet)) continue;
    // réponses des recruteurs : signalées à part
    if (/r[ée]ponse|candidature|entretien|application/i.test(sujet)) { reponses.push({ sujet, expediteur, lien }); continue; }
    nonLus.push({ sujet, expediteur, lien, date: j.date || '' });
  }
  offres.push(...trouvees);
}
return [{ json: { offres, erreurs, nonLus, reponses } }];
