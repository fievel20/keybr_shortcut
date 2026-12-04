# Charte graphique

Le jeu reprend la charte de [mouse-clic-game](https://github.com/fievel20/mouse-clic-game), elle-même reprise de [OCN-mouse-campus](https://github.com/le-campus-numerique/OCN-mouse-campus) : sobre, contrasté, avec de grandes cibles et peu de distractions.

## Couleurs

| Rôle | Couleur | Utilisation |
| --- | --- | --- |
| Fond de page | `#f4f4f9` | `body`, fonds secondaires (boutons de niveau, scène de démo) |
| Texte | `#333` | Tout le texte |
| Surfaces | `#ffffff` | Cases, cartes, plateaux, fenêtres |
| Gris | `#808080` | Murs du labyrinthe, bouton « Retour au menu », sous-titres |
| Gris clair | `#c8c8c8` | Étoiles non gagnées, liaisons du chemin pas encore franchies |
| **Réussite** | `#4caf50` | Case réussie, bouton principal, niveau conseillé, partie active de la souris dessinée |
| Bouton enfoncé | `#1b5e20` | Bouton de la souris dessinée pendant une démo |
| **Erreur** | `#ff4c4c` | Case en erreur, message d'erreur |
| Étoiles | `#f5b301` | Étoiles gagnées, bord des médailles |
| Médaille gagnée | `#ffe08a` | Fond des médailles |
| Surbrillance | `#e8f5e9` | Dossier survolé pendant un glisser-déposer |
| Sélection de texte | `#9cc7f5` | Texte sélectionné |
| Bulle d'aide | `#333` | Fond des bulles (texte blanc) |

## Typographie

- **Arial**, partout.
- Titre du menu : 32 px. Titre d'une partie : 26 px. Énoncé : 22 px, en gras. Commentaire sous l'énoncé : 19 px. Compteurs : 20 px.
- Le commentaire est vert (`#4caf50`) pour une réussite, rouge (`#ff4c4c`) pour une erreur, et gris foncé (`#555`) pour un simple conseil.
- Les textes destinés au joueur sont courts, au présent, au vouvoiement, sans jargon. On écrit « la flèche » plutôt que « le pointeur », et « l'ascenseur (la barre grise) » à la première mention.

## Composants

| Composant | Style |
| --- | --- |
| Case, carte, plateau | Fond blanc, `border-radius: 5px`, ombre `0 4px 8px rgba(0, 0, 0, 0.1)` |
| Fenêtre (résultat, démo) | Fond `#fefefe`, `border-radius: 10px`, voile `rgba(0, 0, 0, 0.4)` |
| Bouton principal | Fond `#4caf50`, texte blanc, `border-radius: 5px` |
| Bouton secondaire | Fond `#808080`, texte blanc |
| Menu contextuel, sous-menu | Fond blanc, ombre plus marquée `0 4px 12px rgba(0, 0, 0, 0.25)` |

Les classes `success` et `error` donnent le fond vert ou rouge à n'importe quel élément.

## Touches dessinées

Les **touches dessinées** (`keysHtml` dans `js/core.js`) remplacent la souris dessinée de mouse-clic-game. Elles gardent son code couleur :

| État | Style |
| --- | --- |
| Touche à utiliser | Fond `#4caf50`, texte blanc, bord noir de 3 px (6 px en bas, pour le relief), `border-radius: 7px` |
| Touche enfoncée (démo) | Fond `#1b5e20`, bord bas réduit, décalée de 3 px vers le bas |
| Touche au repos (démo) | Fond blanc |

Les noms des touches sont ceux d'un clavier français : Ctrl, Suppr, ⌫ Retour, Entrée ↵. Quand il faut cliquer, l'aide montre la souris dessinée, bouton gauche en vert.

## Éditeur

| Élément | Style |
| --- | --- |
| Document | Carte blanche, barre de titre `#e0e0e6`, état « Enregistré ✓ » en vert ou « ● Non enregistré » en rouge |
| Document actif (curseur dedans) | Bord `#808080` |
| Texte sélectionné | Fond `#9cc7f5`, comme dans mouse-clic-game |
| Case à remplir | Bord `#c8c8c8` ; active : bord `#333` et curseur clignotant ; remplie : fond `#e8f5e9` |
| Presse-papiers | Carte blanche sous le plateau ; clignote en vert quand il change |

## Choix de jeu

- **L'énoncé reste toujours affiché**, en gras. Les réactions du jeu s'affichent en dessous.
- **Une erreur est toujours expliquée**, dans le commentaire en rouge.
- **Pas de compte à rebours**, sauf au niveau 3 du Grand défi.
- **Pas de cadre autour du texte à copier** : il faut le repérer soi-même, comme sur un vrai document.

## Mise en page

Le jeu vise un écran de **1024 × 768** au minimum. Le chemin fait 960 px de large (6 cartes de 150 px et 5 liaisons de 12 px). Les plateaux font 650 px de large.
