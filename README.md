# HIMA SCHOOL — Espace Élève

Ce dossier contient le site séparé en 3 fichiers standards :

- `index.html` — structure de la page
- `style.css` — tous les styles (couleurs, polices, mise en page)
- `script.js` — toute la logique (connexion, calcul des moyennes, PDF, administration)

## Comment l'utiliser

1. Gardez les 3 fichiers dans le même dossier.
2. Ouvrez `index.html` dans un navigateur pour tester en local, ou déposez le dossier tel quel sur votre hébergement (OVH, Hostinger, GitHub Pages, Netlify...).
3. Identifiants de démonstration (élève) : `HIMA-2601` / `hima2601`
4. Mot de passe administrateur : `3449821`

## Nouveau : onglet Paramètres

Dans l'espace Administration, un bloc **"Paramètres de l'établissement"** permet
maintenant de modifier directement depuis le site (sans toucher au code) :
- Le nom de l'école
- L'adresse
- L'année scolaire
- Le trimestre en cours

Ces valeurs s'appliquent automatiquement sur la page et sur le PDF téléchargé.

## ⚠️ Important : la base de données

Dans ce dossier, les données (élèves, notes) sont stockées avec **localStorage**,
c'est-à-dire **dans le navigateur de chaque visiteur**. Concrètement :

- Ce que l'administrateur ajoute sur SON ordinateur ne sera PAS visible par
  un élève qui ouvre le site depuis SON téléphone.
- Ce n'est donc pas encore une vraie base de données partagée entre tous les
  élèves — c'est une version de démonstration/prototype.

### Pour une vraie base de données partagée (recommandé pour la production)

Il faut un vrai backend. Options les plus simples, du plus simple au plus complet :

1. **Firebase (Google), plan gratuit** — base de données en ligne sans serveur
   à gérer soi-même. Il suffit de remplacer les fonctions `getStudents`,
   `setStudents` et `getAdminPass` dans `script.js` par des appels à
   Firestore. C'est l'option la plus rapide à mettre en place pour une école.
2. **Hébergement avec PHP + MySQL** (souvent déjà inclus chez OVH/Hostinger) —
   on écrit un petit script PHP qui lit/écrit dans une table MySQL, et le
   JavaScript l'appelle avec `fetch()`.
3. **Un vrai logiciel de gestion scolaire** si le projet grandit (gestion des
   emplois du temps, absences, paiements, etc.) — dans ce cas, il vaut
   souvent mieux évaluer des solutions existantes plutôt que tout redévelopper.

Je peux vous aider à brancher n'importe laquelle de ces options si vous voulez
aller plus loin.
