// Grand défi : tous les raccourcis mélangés, de moins en moins d'aide.
(() => {
    // Les manches viennent des autres ateliers (niveaux 1 et 2), tirées au hasard
    function round(area, level) {
        const pool = KeyGame.activities.filter((a) => a.id !== 'defi' && a.round);
        const activity = pool[Math.floor(Math.random() * pool.length)];
        const number = 1 + Math.floor(Math.random() * 2);
        return activity.round(area, Object.assign({}, activity.levels[number - 1], { number, hidden: level.hidden }));
    }

    KeyGame.register({
        id: 'defi', order: 90, title: 'Grand défi', hint: 'ctrl+?', key: '★', badge: 'As du clavier',
        text: 'Tous les raccourcis mélangés.',
        levels: [
            { name: 'Tous les raccourcis, avec l’aide', rounds: 8 },
            { name: 'Sans l’aide : à vous de trouver le raccourci', rounds: 8, hidden: true },
            { name: 'Sans l’aide, contre la montre', rounds: 8, hidden: true, timeLimit: 25 }
        ],
        round,
        start: (game, level) => Editor.play(game, level, round)
    });
})();
