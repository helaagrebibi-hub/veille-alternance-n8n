# Agent de veille emploi automatisé : n8n + LLM (Gemini)

Un workflow **n8n** auto-hébergé sous **Docker** qui, chaque lundi soir, collecte les offres d'alternance de plusieurs sources, les nettoie, les dédoublonne sur un historique, les fait **noter et classer par un LLM (Google Gemini)**, puis envoie un récapitulatif par e-mail.

Projet personnel, 2026. Je l'utilise chaque semaine pour ma propre recherche d'alternance (septembre 2027, Île-de-France).

![Exemple d'e-mail récapitulatif](docs/exemple-email-recapitulatif.png)

## En chiffres

| | |
|---|---|
| Sources collectées | 6 : alertes e-mail LinkedIn, Indeed, Welcome to the Jungle, JobTeaser, Orange + API publique La Bonne Alternance |
| Requêtes API par passage | 21 codes métier ROME × 8 départements d'Île-de-France |
| Workflow | 19 nœuds, dont 8 nœuds Code (environ 500 lignes de JavaScript) |
| Règles de filtrage | 8 familles : date de début, doublons, déjà vues, écoles déguisées, CDI / stage, hors informatique, développement pur, offres expirées |
| Fréquence | hebdomadaire (cron `0 20 * * 1`, Europe/Paris) |
| Coût | 0 € : n8n auto-hébergé, API et offre gratuite de Gemini |

## Architecture

```mermaid
flowchart LR
    A[Déclencheur<br>lundi 20h] --> B[Gmail API<br>alertes e-mail]
    A --> C[API La Bonne Alternance<br>21 codes ROME]
    B --> D[Extraction des offres<br>regex par site]
    C --> E[Normalisation]
    D --> F[Fusion des sources]
    E --> F
    H[(Data Table<br>historique)] --> G
    F --> G[Filtrage par règles métier<br>+ dédoublonnage]
    G --> I[Prompt structuré]
    I --> J[LLM Gemini<br>réponse JSON]
    J --> K[Notes 0-10, profil,<br>raison, résumé]
    K --> L[E-mail HTML<br>récapitulatif]
    K --> H
```

## Ce que fait chaque étape

1. **Collecte (ETL : Extract)**
   - Lecture des alertes e-mail via l'**API Gmail (OAuth 2.0)**, dans un libellé dédié.
   - Appel de l'**API REST La Bonne Alternance** (offres France Travail et partenaires), une requête par code métier ROME.
2. **Transformation**
   - Extraction des offres dans le HTML des e-mails (expressions régulières par site, liens normalisés).
   - Normalisation des titres et entreprises, clé de dédoublonnage `titre + entreprise`.
   - Filtrage par règles métier, offres sans date de début conservées avec un badge.
3. **Chargement et historique**
   - Historique durable dans une **Data Table n8n** (`veille_offres`) : une offre déjà envoyée ou écartée n'est jamais renvoyée, et les dates de clôture servent aux rappels (10 jours avant).
4. **IA générative**
   - **Prompt structuré** (profil, règles, format de sortie imposé) envoyé à **Gemini** : le modèle répond en **JSON** avec, pour chaque offre, une note de pertinence de 0 à 10, un profil, une raison courte et un statut.
   - Contrôle de la sortie du LLM : extraction du JSON, valeurs par défaut, et repli si le modèle ne répond pas (l'e-mail part quand même, sans tri IA).
   - Le modèle n'invente aucune offre : il ne travaille que sur celles collectées.
5. **Restitution**
   - E-mail HTML classé par profil, avec résumé de la semaine, rappels de clôture, offres écartées et raisons, et erreurs de collecte visibles.

## Choix techniques

- **Respect des conditions d'utilisation** : aucune connexion automatique à LinkedIn ou Indeed. Le workflow lit seulement les alertes que ces sites envoient par e-mail.
- **Règles d'abord, LLM ensuite** : les filtres gratuits et déterministes passent en premier, le LLM ne reçoit que ce qui reste.
- **Données minimales envoyées au LLM** : le profil recherché et les offres, sans nom ni adresse e-mail.
- **Robustesse** : chaque source peut échouer sans bloquer les autres, et les erreurs sont affichées dans l'e-mail.

## Contenu du dépôt

| Chemin | Contenu |
|---|---|
| [`workflow/veille-alternance-n8n.json`](workflow/veille-alternance-n8n.json) | Le workflow complet, à importer dans n8n |
| [`src/`](src/) | Le code JavaScript de chaque nœud Code, pour le lire sans n8n |
| [`docs/installation.md`](docs/installation.md) | Installation pas à pas (Gmail OAuth, clé La Bonne Alternance, clé Gemini) |

## Stack

`n8n` · `Docker` · `JavaScript` · `API REST` · `Gmail API (OAuth 2.0)` · `API La Bonne Alternance` · `Google Gemini API` · `prompt engineering` · `JSON`

## Pistes d'amélioration

- Exporter l'historique vers un tableau de bord (Looker Studio ou Streamlit) pour suivre les candidatures.
- Recherche sémantique (embeddings) pour rapprocher les offres de mon CV, en plus de la note du LLM.

## Auteure

**Hela Agrebi**, élève ingénieure en Génie Informatique à CY Tech, à la recherche d'une alternance Data & IA à partir de septembre 2027.
LinkedIn : [hela-agrebi](https://www.linkedin.com/in/hela-agrebi-934a85334)
