# FitPlan

Appli de suivi de musculation (PWA). Hébergée sur Cloudflare Pages ; comptes et données dans Cloudflare D1.

- `index.html` : l'appli
- `functions/api/[[path]].js` : API (inscription, connexion, données, amis)
- `schema.sql` : tables D1 (déjà créées)
- Liaison D1 : variable `DB` dans le projet Pages (déjà faite)

Comptes : email + mot de passe (PBKDF2) ou connexion Google. Variable `GOOGLE_CLIENT_ID` du projet Pages = ID client OAuth Google (public).
