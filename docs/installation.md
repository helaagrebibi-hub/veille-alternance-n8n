# Installation

Prérequis : Docker et n8n (version récente, avec les Data Tables et le nœud Google Gemini).

```bash
docker run -d --name n8n --restart unless-stopped -p 5678:5678 \
  -e GENERIC_TIMEZONE=Europe/Paris -v n8n_data:/home/node/.n8n \
  docker.n8n.io/n8nio/n8n
```

## 1. Gmail

1. Créer un libellé `alertes-alternance` et un filtre qui y range les alertes des sites d'emploi.
2. Dans Google Cloud Console : activer la Gmail API, créer un écran de consentement OAuth et un ID client OAuth de type « Application Web », avec l'URI de redirection `http://localhost:5678/rest/oauth2-credential/callback`.
3. Dans n8n : *Credentials > Gmail OAuth2 API*, coller l'ID client et le secret, puis *Sign in with Google*.
4. Publier l'application OAuth (sinon l'autorisation expire au bout de 7 jours).

## 2. La Bonne Alternance

1. Créer un compte sur [api.apprentissage.beta.gouv.fr](https://api.apprentissage.beta.gouv.fr) et générer une clé de production.
2. Dans n8n : *Credentials > Header Auth*, Name `Authorization`, Value `Bearer <clé>`.

## 3. Gemini

1. Créer une clé gratuite sur [aistudio.google.com](https://aistudio.google.com) (sans activer la facturation).
2. Dans n8n : *Credentials > Google Gemini (PaLM) API*, coller la clé.

## 4. Import

1. *Create workflow > ⋯ > Import from File* : `workflow/veille-alternance-n8n.json`.
2. Choisir les identifiants dans les nœuds Gmail, « API La Bonne Alternance » et « Appeler Gemini ».
3. Remplacer `TON_ADRESSE@gmail.com` dans « Envoyer le récapitulatif ».
4. *Execute workflow* pour tester, puis *Publish*.

## Personnaliser

- Métiers recherchés : nœud « Métiers La Bonne Alternance » (codes ROME).
- Profil et règles envoyés au LLM : nœud « Préparer la requête Gemini ».
- Date de début visée : en haut du nœud « Filtrer et dédoublonner ».

Aucune clé ni adresse personnelle n'est stockée dans le fichier du workflow : les identifiants restent dans n8n.
