# Reprise

Application de coaching sportif installable sur téléphone : 12 semaines, 5 ou 6 jours, salle et maison, et séances dehors sur un parcours de street workout.
Aucune compilation ni dépendance : des fichiers statiques à servir tels quels.

- `program.js` : séances au choix et Tabata, séances en version salle et maison, finisher, règles de progression
- `exercises.js` : exercices et consignes
- `hello.js` : mots de motivation, affichés au lancement d’une séance
- Trois onglets : Aujourd’hui (la séance et le défi du jour), S’entraîner (séance au choix, programme, défis, exercices), Progrès (calendrier, charges, tests et mesures)
- `figure.js` : animation des illustrations (planche de 20 images, ou fondu entre deux positions)
- `img/` : illustrations, `<exercice>-1.webp` et `<exercice>-2.webp`, `<exercice>-anim.webp` pour les mouvements fluides (voir `img/illustrations.brief.md`)
- `app.js` : écrans, séance guidée, suivi (données gardées dans le navigateur)
- `story.js` : image verticale 1080 × 1920 à partager en story
- `sw.js` : fonctionnement hors connexion

Police Archivo sous licence SIL OFL (`archivo-LICENSE.txt`).

## Assup

`amis/` contient Assup, la version à partager : un questionnaire de départ, un programme adapté à chaque profil et deux guides au choix. Ses données sont séparées de celles de Reprise.

## Droits

Tous droits réservés, voir `LICENSE.txt`.

- Circuits Tabata : 2 à 10 exercices au choix, effort, repos, tours et pause réglables, matériel à préparer affiché avant de commencer
- Conseil : type et zone proposés d’après l’historique du téléphone (repos d’environ 48 h par muscle), puis « Adapter » (temps, lieu, fatigue, douleur, autre proposition, muscles au choix)
- `amis/` (Assup) : mêmes trois onglets, conseil, « Adapter », circuits Tabata et défis. Les séances conseillées passent par le profil (âge, niveau, matériel, zones fragiles) ; le programme de base ne change pas. Avis médical attendu : ni Tabata, ni circuit, ni défi.
