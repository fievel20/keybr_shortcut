# keybr_shortcut

Jeu pour apprendre les raccourcis clavier les plus utiles, pensé pour les personnes qui débutent avec l'ordinateur et qui jouent seules.

C'est le petit frère de [mouse-clic-game](https://github.com/fievel20/mouse-clic-game) : même charte graphique (fond gris clair, cartes blanches, vert pour la réussite, rouge pour l'erreur), même chemin d'ateliers, mêmes étoiles et badges. La souris dessinée y est remplacée par des **touches dessinées** : la touche à utiliser est toujours **en vert**.

## Les ateliers et leurs niveaux

| Atelier | Raccourci | Niveau 1 | Niveau 2 | Niveau 3 |
| --- | --- | --- | --- | --- |
| Tout sélectionner | Ctrl + A | Sélectionner tout le texte | Tout sélectionner, puis tout effacer (Suppr) | Cliquer dans le bon document, puis le vider |
| Copier-coller | Ctrl + C, Ctrl + V | Le texte est déjà sélectionné : copier, puis coller | Sélectionner, copier, cliquer dans la case, coller | Remplir un formulaire : deux copier-coller |
| Couper-coller | Ctrl + X, Ctrl + V | La ligne est déjà sélectionnée : couper, puis coller | Sélectionner, couper, cliquer dans l'autre liste, coller | Ranger dans la bonne liste : fruits ou légumes |
| Enregistrer | Ctrl + S | Enregistrer un document | Un nouveau document : lui donner un nom (« Enregistrer sous ») | Trouver le document pas enregistré |
| Annuler | Ctrl + Z | Retrouver un texte effacé par erreur | Annuler plusieurs fois de suite (le chat a marché sur le clavier) | Annuler, puis enregistrer |
| Grand défi | Tous | Tous les raccourcis mélangés, avec l'aide | Sans l'aide : les touches ne sont plus montrées | Sans l'aide, contre la montre |

Un **presse-papiers** visible, sous le plateau, montre ce qui a été copié ou coupé.

## Règles du jeu

- Tous les ateliers sont ouverts dès le départ ; le chemin donne seulement un ordre conseillé. Dans un atelier, on commence par le niveau 1. Les niveaux 2 et 3 se débloquent avec ★★ au niveau précédent.
- Une erreur est toujours expliquée : mauvais raccourci (« Ctrl + V sert à coller. Ici, il faut Ctrl + C pour copier. »), lettre tapée sans garder Ctrl enfoncée, mauvais document, mauvaise liste…
- Une touche sans rapport (une autre lettre, une flèche) ne compte pas d'erreur.
- De 1 à 3 étoiles selon le nombre d'erreurs. Le niveau 3 réussi avec ★★ rapporte le badge de l'atelier. Avec les 6 badges : le diplôme.
- Quand tous les niveaux sont terminés, le **mode libre** tire des exercices au hasard, sans fin.
- La première fois qu'on ouvre un atelier, une **démonstration animée** montre le raccourci (les touches s'enfoncent, le texte réagit). Le bouton « ▶ Revoir la démo » la rejoue.

Pendant une partie, les raccourcis Ctrl + … sont **interceptés par le jeu** : Ctrl + S n'ouvre pas la fenêtre d'enregistrement du navigateur, Ctrl + A ne sélectionne pas toute la page. Sur Mac, la touche Cmd compte comme Ctrl.

## Lancer le jeu

Ouvrez `index.html` dans un navigateur. Il n'y a rien à installer : HTML, CSS et JavaScript, sans bibliothèque.

Avec un petit serveur :

```bash
python -m http.server 8124
```

## Tests automatiques

Ouvrez `index.html?test` : un robot joue chaque niveau de chaque atelier en accéléré, puis vérifie que les erreurs sont bien comptées et expliquées. Le rapport s'affiche en haut à droite. Ces tests n'effacent pas les vraies étoiles.

## Organisation du code

Même architecture que mouse-clic-game (scripts classiques, sans modules, pour que `index.html` s'ouvre aussi par double-clic) :

- `js/core.js` : menu, chemin, niveaux, score, étoiles, badges, mode libre, et réception des touches (`api.onKeys`). Crée `window.KeyGame`.
- `js/editeur.js` : le petit éditeur partagé (documents, morceaux de texte, cases, presse-papiers) et le moteur `Editor.play`, qui enchaîne les étapes d'une manche. Crée `window.Editor`.
- `js/ateliers/*.js` : un fichier par atelier. Chacun s'enregistre avec `KeyGame.register({ id, order, title, text, hint, key, badge, levels, round, start })`.
- `js/demo.js` : les démonstrations animées, une scène par atelier. Crée `window.KeyDemo`.
- `js/tests.js` : les tests automatiques.

### Écrire une manche

`round(area, level)` construit le plateau dans `area` et renvoie la liste des étapes :

```js
return {
    goal: 'Copiez « Paul Durand » dans la case « Nom ».',   // consigne sans aide (Grand défi)
    done: 'Bravo ! Copié… puis collé.',
    steps: [
        { click: morceau, text: 'Cliquez sur « Paul Durand »…', need: 'cliquez d’abord sur…', do: () => … },
        { keys: ['ctrl+c'], text: 'Appuyez sur Ctrl + C…', ok: 'C’est copié !', do: () => … },
        { type: champ, value: 'courses', text: 'Tapez « courses », puis Entrée.' }
    ]
};
```

Le moteur affiche la consigne et les touches de chaque étape, compte et explique les erreurs, et passe à la manche suivante. Le Grand défi réutilise les `round` des autres ateliers, en cachant l'aide.

## Licence

GPL-3.0, comme mouse-clic-game.
