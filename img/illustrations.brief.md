# Brief des illustrations

- **Sujet** : un exercice par image, position de départ à gauche, position d’arrivée à droite, même cadrage. L’image est ensuite coupée en deux et recalée.
- **Personnage** : homme athlétique sans visage, cheveux courts anthracite, débardeur blanc, short sur legging gris moyen, chaussures blanches, peau gris très clair.
- **Style** : vectoriel plat, contours noirs réguliers, une ombre douce, matériel gris acier. Tout est en gris, sauf les élastiques.
- **Palette** : gris du #0b0b0c au #ffffff, #d7ff3e pour les élastiques seulement.
- **Fond** : #141416, exactement la couleur des cartes de l’app (`--card`), ombre au sol plus sombre, sans texte ni flèche.
- **Sortie** : 640 × 552 px, WebP qualité 82.
- **Production** : Higgsfield, images 16:9 en 2k, planche du personnage et une image déjà validée données en référence à chaque image pour garder le même homme.

Les images ont d’abord été dessinées sur fond blanc avec la consigne ci-dessous, puis recolorées une par une en version sombre, pose inchangée.

Consigne type : « Exercise instruction illustration for a fitness app: exactly the same man, outfit and drawing style as the reference images. Two panels side by side on one pure white background, same camera, same scale, same floor height. Exercise: … LEFT HALF, first position: … RIGHT HALF, second position: … Correct biomechanics, exactly two arms and two legs. No text, no arrows. »

Icônes salle et maison : piste générée avec Recraft (vectoriel), puis redessinée sur une grille de 24 px dans `app.js`.

## Animations

- **Production** : Higgsfield, modèle seedance_2_0_mini, 4 s en 480p sans son, 4:3, `<exercice>-1` comme première image et `<exercice>-2` comme dernière (la même image aux deux bouts pour le vélo et la corde). 2 crédits par clip.
- **Planche** : 20 images choisies à mouvement égal sur une seule phase, 480 × 414 px, 5 colonnes sur 4 rangées, fond ramené à #141416, WebP qualité 80. L’app les joue en aller-retour adouci, ou en boucle (`boucle`).
- **Consigne type** : « Flat vector illustration animation, locked-off static camera, no zoom, plain flat dark background that never changes. The man performs exactly one slow … moving smoothly from the first frame to the last frame. Constant steady speed, movement spread over the whole clip. Clean crisp line art, same outfit, same shading, no new objects, no text. »
- **À vérifier** : le clip fait parfois un aller-retour complet, garder alors la première phase. Si la peau prend une couleur, repasser en gris.

## Repos et derniers clips
- Les 45 exercices en mouvement ont tous leur planche ; `planche` reste fixe. `fermier`, `marche` et `climber` sont des boucles (un cycle complet du clip).
- `repos` (pendant les pauses) : même personnage debout, une main sur la hanche, qui porte une gourde à sa bouche. Image éditée depuis `passage-1` avec seedream_5_5, puis clip seedance_2_0_mini de 4 s, images 24 à 60.
- Élastiques : la seule couleur des dessins (#d7ff3e), donc ne pas forcer ces planches en gris.

## Exercices dehors

`traction`, `tiragebarre`, `dipsbarres`, `pompeshautes`, `pompesbasses`, `montee`, `genouxbarre` et `suspension` sont composés à partir des illustrations existantes (tirage, pompes, dips, dead bug, montées de genoux), avec barres et banc dessinés. Aucune génération.
