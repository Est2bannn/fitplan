# FitPlan

Appli de suivi de musculation (PWA). Hébergée sur Cloudflare Pages ; comptes et données dans Cloudflare D1.

- `index.html` : l'appli
- `functions/api/[[path]].js` : API (inscription, connexion, données, amis)
- `schema.sql` : tables D1 (déjà créées)
- Liaison D1 : variable `DB` dans le projet Pages (déjà faite)

Les comptes : email + mot de passe haché (PBKDF2). Réinitialisation par lien envoyé par email (Brevo) : variables secrètes `BREVO_KEY` et `MAIL_FROM` du projet Pages.
