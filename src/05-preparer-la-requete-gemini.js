// Nœud n8n « Préparer la requête Gemini » (Code, JavaScript)
// Prépare le message envoyé au nœud Google Gemini (offre gratuite, sans recherche web) : tri et résumé des offres collectées.
// Le modèle se règle dans le nœud « Appeler Gemini » (gemini-3.5-flash-lite, sans Built-in Tools).

const d = $input.first().json;
const aujourdhui = new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const profil = `Étudiante, élève ingénieure en 1re année du cycle ingénieur Génie Informatique à CY Tech (Cergy), titulaire d'une licence en Informatique de Gestion (Business Intelligence).
Expérience : stage de fin de licence en data / BI (pipelines ETL avec n8n, PostgreSQL, calcul de KPIs, API REST, dashboards), projets décisionnels (Python, Pandas, MongoDB, Streamlit).
Elle cherche une ALTERNANCE (apprentissage ou contrat pro) de 12 à 24 mois qui commence en SEPTEMBRE 2027, en Île-de-France (Paris, La Défense, petite et grande couronne).
Domaines visés : tout l'informatique sauf le développement logiciel pur.
- Priorité haute : data / BI / aide à la décision, automatisation (RPA, Power Platform, IA appliquée), audit IT, conseil tech / risk.
- Priorité moyenne : cybersécurité (GRC, ISO 27001, SOC, IAM, CSIRT), support IT / IT ops, chef de projet SI, AMOA / business analyst.
À exclure : postes « développeur », « software engineer », full-stack, front/back ; stages, CDI, CDD, freelance ; offres hors Île-de-France ;
annonces d'écoles ou d'organismes de formation qui recrutent des élèves (ISCOD, INSIAC, Kaischool, Galileo, Studi, intitulés « Expert en… (Bac+5) », « Mastère », « Titre RNCP »…).
Date de début : écarter une offre seulement si elle indique clairement un début AVANT septembre 2027 (démarrage immédiat, 2026, janvier 2027…). Une offre sans date de début est acceptée.
Entreprises et sites carrière qu'elle suit : EY, Deloitte, PwC, KPMG, Forvis Mazars, Capgemini / Capgemini Invent, Accenture, Sopra Steria, Wavestone, BNP Paribas, Société Générale, Crédit Agricole, BPCE / Natixis, AXA, Allianz, Orange (job.orange / orange.jobs), Thales, Airbus, SNCF, EDF, L'Oréal, LVMH, Chanel, ainsi que Welcome to the Jungle, HelloWork, APEC, L'Étudiant (jobs-stages.letudiant.fr), La Bonne Alternance.`;

const consignes = `Tu fais la veille hebdomadaire des offres d'alternance d'une étudiante. Nous sommes le ${aujourdhui}.

${profil}

Ta mission, en deux parties (tu n'as PAS accès au web : travaille uniquement avec les offres fournies) :
1. TRI : pour chaque offre collectée cette semaine (liste fournie, avec un id), décide si elle respecte les règles (garder = true / false), donne une note de pertinence de 0 à 10 pour son profil, le profil (Data / BI, Audit IT / conseil, Cyber, Automatisation / IA, Support IT, Chef de projet SI / AMOA, Autre), une raison courte (une phrase), la date de début si l'extrait l'indique (texte court, ex. « septembre 2027 », sinon ""), la date de clôture si l'extrait l'indique, et le statut : « expirée » seulement si l'extrait le dit clairement, sinon « à vérifier ». N'écarte une offre que pour une raison claire (école, CDI, stage, début avant septembre 2027, hors informatique, développement pur, hors Île-de-France).
2. RÉSUMÉ : écris un court résumé en français (3 à 5 phrases, tutoiement), comme un message à l'étudiante : ce qu'il y a de nouveau cette semaine, les 1 à 3 offres à regarder en premier et pourquoi, et les rappels de clôture fournis s'il y en a.
Règles de sortie : dates au format AAAA-MM-JJ quand elles sont connues, sinon "". N'invente aucune offre, aucun lien ni aucune date : ne propose jamais d'offre qui n'est pas dans la liste fournie.`;

const donnees = {
  offres_collectees_cette_semaine: (d.offres || []).map(o => ({ id: o.id, titre: o.titre, entreprise: o.entreprise || '', lieu: o.lieu || '', source: o.source, lien: o.lien, extrait: o.extrait || o.details || '' })),
  deja_connues: d.connues || [],
  rappels_de_cloture: (d.rappels || []).map(r => `${r.titre} (${r.entreprise || '?'}) : clôture le ${r.date_cloture}`),
};

const format = `Réponds UNIQUEMENT avec un objet JSON valide (pas de texte autour, pas de bloc de code), de cette forme :
{"resume": "…",
 "evaluations": [{"id": "id de l'offre collectée", "garder": true, "note": 0, "profil": "…", "raison": "…", "debut": "", "date_cloture": "", "statut": "à vérifier | expirée"}]}
Mets une évaluation pour CHAQUE offre collectée. "note" est un entier de 0 à 10.`;

return [{ json: {
  systemMessage: consignes,
  prompt: 'Voici les données de la semaine (JSON) :\n' + JSON.stringify(donnees) + '\n\n' + format,
  filtre: d,
} }];
