// Nœud n8n « Préparer historique » (Code, JavaScript)
// Une ligne par offre à enregistrer dans la Data Table « veille_offres ».
return ($('Composer le récapitulatif').first().json.historique || []).map(h => ({ json: h }));
