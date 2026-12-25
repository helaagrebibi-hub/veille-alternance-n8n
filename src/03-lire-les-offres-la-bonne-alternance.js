// Nœud n8n « Lire les offres La Bonne Alternance » (Code, JavaScript)
// Transforme les réponses de La Bonne Alternance en une liste d'offres.
// L'API donne le statut, la date d'expiration et souvent la date de début : on s'en sert directement.
const requetes = $('Métiers La Bonne Alternance').all();
const offres = [];
const erreurs = [];
const maintenant = Date.now();
const SEPT_2027 = Date.UTC(2027, 8, 1);
$input.all().forEach((item, i) => {
  const j = item.json || {};
  const r = (requetes[i] && requetes[i].json) || {};
  if (j.error || (!j.jobs && (j.message || j.statusCode))) {
    const msg = j.error ? (j.error.message || JSON.stringify(j.error)) : (j.message || JSON.stringify(j));
    erreurs.push(`La Bonne Alternance (${r.rome || '?'}) : ${String(msg).slice(0, 200)}`);
    return;
  }
  for (const o of (j.jobs || [])) {
    const id = (o.identifier && (o.identifier.id || o.identifier.partner_job_id)) || '';
    const offer = o.offer || {};
    const c = o.contract || {};
    const wp = o.workplace || {};
    const pub = offer.publication || {};
    const expiree = (offer.status && offer.status !== 'Active') || (pub.expiration && Date.parse(pub.expiration) < maintenant);
    let debutApi = null;
    if (c.start_type === 'des_que_possible' && !c.start_is_flexible) debutApi = 'avant';
    else if (c.start) {
      const t = Date.parse(c.start);
      if (t >= SEPT_2027 - 15 * 864e5) debutApi = 'ok';           // septembre 2027 ou après
      else if (!c.start_is_flexible) debutApi = 'avant';
    }
    const adresse = (wp.location && wp.location.address) || '';
    const cp = (adresse.match(/\b(7[5-8]|9[1-5])\d{3}\b.*$/) || [adresse])[0];
    offres.push({
      source: 'La Bonne Alternance' + (o.identifier && o.identifier.partner_label ? ' / ' + o.identifier.partner_label : ''),
      id: 'lba-' + id,
      titre: offer.title || '',
      entreprise: wp.brand || wp.name || wp.legal_name || '',
      lieu: cp,
      lien: (o.apply && o.apply.url) || '',
      texte: [offer.title, offer.description].filter(Boolean).join(' \n '),
      details: (Array.isArray(c.type) ? c.type.join(', ') : ''),
      // l'API indique le type de contrat : on écarte tout ce qui n'est ni apprentissage ni contrat pro
      alternance: !Array.isArray(c.type) || c.type.length === 0 || c.type.some(t => /apprenti|profession/i.test(String(t))),
      expiree: !!expiree,
      debutApi,
      debutDate: c.start || '',
      date: pub.creation || '',
    });
  }
});
return [{ json: { offres, erreurs, nonLus: [] } }];
