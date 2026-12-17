# FitPlan : mettre l'appli en ligne GRATUITEMENT (guide débutant)

Résultat : un lien web public. Chacun ouvre le lien, crée son compte (email + mot de passe),
puis l'installe sur son téléphone comme une vraie appli. Les données de chaque compte sont séparées.
Durée : ~20 minutes. Coût : 0 €. Aucune carte bancaire à entrer.

Fichiers du dossier : index.html (l'appli), firebase-config.js (à remplir), firestore.rules (règles de sécurité),
sw.js / manifest / icônes (installation sur téléphone). NE RENOMME PAS les fichiers.

## Étape 1 : Compte Google
Si tu as Gmail, tu as déjà un compte Google. Sinon : https://accounts.google.com/signup

## Étape 2 : Créer le projet Firebase (gratuit)
1. Va sur https://console.firebase.google.com et connecte-toi avec ton compte Google.
2. Clique « Créer un projet » → nom : fitplan (ou autre) → Continuer.
3. Désactive Google Analytics (pas utile) → « Créer le projet » → Continuer.
4. IMPORTANT : reste sur le forfait « Spark » (gratuit). Ne passe jamais à « Blaze ».

## Étape 3 : Activer les comptes (email + mot de passe)
1. Menu de gauche : « Build / Création » → « Authentication » → « Commencer ».
2. Onglet « Sign-in method » → clique « E-mail/Mot de passe » → active le 1er interrupteur → Enregistrer.

## Étape 4 : Créer la base de données
1. Menu : « Firestore Database » → « Créer une base de données ».
2. Édition « Standard », emplacement : « eur3 (europe-west) » → Suivant.
3. Choisis « Mode production » → Créer.
4. Onglet « Règles » : efface tout, copie-colle le contenu du fichier firestore.rules → « Publier ».
   (Ces règles font que personne ne peut lire les données privées d'un autre.)

## Étape 5 : Copier les 2 clés dans l'appli
1. Roue dentée ⚙️ (en haut à gauche) → « Paramètres du projet ».
2. Descends à « Vos applications » → clique l'icône web « </> » → nom : fitplan → « Enregistrer l'application »
   (ne coche PAS « Firebase Hosting »).
3. Tu vois un bloc de code avec apiKey et projectId. Ouvre firebase-config.js (Bloc-notes suffit)
   et remplace COLLE_ICI_... par ces 2 valeurs, entre guillemets. Enregistre.
   (Ces clés ne sont pas secrètes : c'est normal qu'elles soient visibles. La sécurité = les règles de l'étape 4.)

## Étape 6 : Mettre le dossier en ligne (Netlify, gratuit)
1. Va sur https://app.netlify.com/drop (tu peux t'inscrire avec Google).
2. Glisse le DOSSIER entier (celui qui contient index.html) dans la zone.
3. Tu obtiens un lien du type https://nom-aleatoire.netlify.app. (Tu peux le renommer dans « Site configuration » → « Change site name ».)
4. Retourne dans Firebase → Authentication → onglet « Settings / Paramètres » → « Domaines autorisés » → « Ajouter un domaine » → colle ton domaine netlify (ex. nom.netlify.app).
5. Ouvre ton lien : crée un compte pour tester.

Pour mettre à jour l'appli plus tard : dans Netlify → « Deploys » → glisse à nouveau le dossier.

## Étape 7 : Installer sur téléphone (pour toi et tes amis : envoie-leur le lien)
- iPhone : ouvre le lien dans Safari → bouton Partager → « Sur l'écran d'accueil ».
- Android : ouvre dans Chrome → menu ⋮ → « Installer l'application » (ou « Ajouter à l'écran d'accueil »).

## Ce que fait / ne fait pas cette version
- Marche : comptes séparés, séances, programme, poids, plats (saisie manuelle), amis + recherche, import Strava (fichier), mode clair/sombre, hors-ligne.
- Pas de coach IA (il demande claude.ai).
- Strava : pas de connexion directe (impossible gratuitement). Sur strava.com : Paramètres → Mon compte → « Télécharger ou supprimer votre compte » → demande l'archive, puis dans l'appli (onglet Accueil) importe le fichier activities.csv.
- Photos (progression, recettes) : gardées sur le téléphone seulement (le stockage en ligne de Firebase est payant). Elles ne suivent pas si on change de téléphone.
- Limites gratuites Firebase (large pour des centaines d'utilisateurs) : ~50 000 lectures et 20 000 écritures par jour. Netlify : 100 Go/mois.

## Responsabilités (important, tu es l'éditeur)
- Tu stockes des emails et des données de santé/sport d'autres personnes : c'est encadré par le RGPD. L'appli affiche une info à l'inscription et permet à chacun de supprimer son compte (Profil → Supprimer mes données). Ajoute ton nom/contact dans une petite mention légale si tu diffuses largement.
- Les profils sont privés par défaut ; chacun choisit de devenir visible pour ses amis.
- Mots de passe oubliés : bouton « Mot de passe oublié » (email envoyé par Firebase).
