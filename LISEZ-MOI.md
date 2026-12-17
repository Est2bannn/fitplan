# FitPlan

Appli de suivi de musculation (PWA). Hébergée sur Cloudflare Pages ; comptes et données dans Cloudflare D1.

- `index.html` : l'appli
- `functions/api/[[path]].js` : API (inscription, connexion, données, amis)
- `schema.sql` : tables D1 (déjà créées)
- Liaison D1 : variable `DB` dans le projet Pages (déjà faite)

Comptes : email + mot de passe (PBKDF2) ou connexion Google. Variable `GOOGLE_CLIENT_ID` du projet Pages = ID client OAuth Google (public).

## Coach IA (Workers AI)

Le coach IA est dans l'onglet **Coach** (segment « Coach IA »). Il tourne sur **Cloudflare Workers AI** (modèle `@cf/openai/gpt-oss-120b` (repli : `@cf/google/gemma-4-26b-a4b-it`)), gratuit dans la limite du quota quotidien du compte Cloudflare.

- Binding requis sur le projet Pages : **AI** (variable `AI`, Paramètres > Fonctions > Liaisons Workers AI).
- Endpoint : `POST /api/coach` (connexion obligatoire, 120 appels par utilisateur et par jour).
- L'agent dispose d'outils exécutés dans l'app : modifier le programme, noter une séance / un poids / un repas, changer l'objectif, enregistrer le bilan hebdo. Chaque lot d'actions peut être annulé depuis la conversation.
