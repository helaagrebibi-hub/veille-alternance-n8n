// Nœud n8n « Lire la réponse de Gemini » (Code, JavaScript)
// Lit la réponse de Gemini et en extrait le JSON (résumé et évaluations).
const prec = $('Préparer la requête Gemini').first().json;
const r = $input.first().json || {};
const sortie = extra => [{ json: { filtre: prec.filtre, ia: 'Gemini', ...extra } }];
if (r.error || !Array.isArray(r.candidates)) {
  const e = typeof r.error === 'string' ? { message: r.error } : (r.error || {});
  const msg = e.message || (r.promptFeedback && 'demande bloquée (' + r.promptFeedback.blockReason + ')') || 'réponse inattendue';
  return sortie({ erreur: 'Gemini : ' + (e.status ? e.status + ' – ' : '') + msg });
}
const c = r.candidates[0] || {};
const texte = ((c.content && c.content.parts) || []).filter(p => p.text && !p.thought).map(p => p.text).join('');
if (!texte) return sortie({ erreur: 'Gemini : réponse vide (' + (c.finishReason || '?') + ')' });
const debut = texte.indexOf('{'), fin = texte.lastIndexOf('}');
try {
  const resultat = JSON.parse(texte.slice(debut, fin + 1));
  resultat.evaluations = Array.isArray(resultat.evaluations) ? resultat.evaluations : [];
  for (const e of resultat.evaluations) { e.note = Number(e.note) || 0; e.id = String(e.id); }
  return sortie({ resultat, modele: r.modelVersion });
} catch (e) {
  return sortie({ erreur: 'Gemini : réponse illisible' + (c.finishReason === 'MAX_TOKENS' ? ' (trop longue)' : '') });
}
