// Nœud n8n « Métiers La Bonne Alternance » (Code, JavaScript)
// Métiers recherchés dans La Bonne Alternance (une requête par code ROME).
// L'API ne cherche pas par mots-clés mais par code métier ROME (référentiel France Travail).
// Liste des codes : https://candidat.francetravail.fr/metierscope (cherche un métier, le code est affiché).
const metiers = [
  { profil: 'Audit IT / conseil',  rome: 'M1806', libelle: 'Conseil et maîtrise d\'ouvrage en systèmes d\'information (AMOA, consultant SI)' },
  { profil: 'Audit IT / conseil',  rome: 'M1202', libelle: 'Audit et contrôle comptables et financiers' },
  { profil: 'Audit IT / conseil',  rome: 'M1402', libelle: 'Conseil en organisation et management d\'entreprise' },
  { profil: 'Cyber / support / infra', rome: 'M1802', libelle: 'Expertise et support en systèmes d\'information (cyber, support, sécurité)' },
  { profil: 'Cyber / support / infra', rome: 'M1801', libelle: 'Administration de systèmes d\'information' },
  { profil: 'Cyber / support / infra', rome: 'M1810', libelle: 'Production et exploitation de systèmes d\'information' },
  { profil: 'Support IT',          rome: 'I1401', libelle: 'Maintenance informatique et bureautique (technicien support)' },
  { profil: 'Chef de projet SI',   rome: 'M1803', libelle: 'Direction des systèmes d\'information (chef de projet SI)' },
  { profil: 'Data / compliance',   rome: 'M1403', libelle: 'Études et prospectives socio-économiques (data analyst)' },
  { profil: 'Data / compliance',   rome: 'M1204', libelle: 'Contrôle de gestion (reporting, BI)' },
  // Codes ROME 4.0 plus précis (data, BI, cybersécurité). Si l'un d'eux est refusé par l'API, une ligne rouge l'indiquera dans l'email : supprime-le simplement.
  { profil: 'Data / compliance',   rome: 'M1419', libelle: 'Data analyst' },
  { profil: 'Data / compliance',   rome: 'M1405', libelle: 'Data scientist' },
  { profil: 'Data / compliance',   rome: 'M1811', libelle: 'Data engineer' },
  { profil: 'Data / compliance',   rome: 'M1851', libelle: 'Analyste décisionnel (Business Intelligence)' },
  { profil: 'Data / compliance',   rome: 'M1872', libelle: 'Consultant décisionnel (Business Intelligence)' },
  { profil: 'Cyber / CSIRT',       rome: 'M1883', libelle: 'Analyste SOC' },
  { profil: 'Cyber / CSIRT',       rome: 'M1844', libelle: 'Analyste en cybersécurité' },
  { profil: 'Cyber / CSIRT',       rome: 'M1856', libelle: 'Expert en cybersécurité' },
  { profil: 'Cyber / CSIRT',       rome: 'M1817', libelle: 'Administrateur sécurité informatique' },
  { profil: 'Cyber / CSIRT',       rome: 'M1819', libelle: 'Ingénieur sécurité informatique' },
  { profil: 'Cyber / CSIRT',       rome: 'M1812', libelle: 'Responsable de la sécurité des SI (RSSI)' },
];
// Île-de-France : Paris, 77, 78, 91, 92, 93, 94, 95. Niveau visé : 7 (bac+5 / ingénieur), plus les offres sans niveau précisé.
const departements = ['75', '77', '78', '91', '92', '93', '94', '95'];
const base = 'https://api.apprentissage.beta.gouv.fr/api/job/v1/search';
return metiers.map(m => ({ json: {
  ...m,
  url: `${base}?romes=${m.rome}&target_diploma_level=7&` + departements.map(d => 'departements=' + d).join('&'),
} }));
