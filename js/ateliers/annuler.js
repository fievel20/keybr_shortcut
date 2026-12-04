// Atelier Ctrl + Z : annuler la dernière modification.
(() => {
    const { pick, el, doc } = Editor;

    const NOTES = [
        ['lettre.txt', 'Chère Marie, merci pour ta carte. Nous pensons bien à toi.'],
        ['courses.txt', 'Pain, lait, pommes, fromage et café.'],
        ['note.txt', 'Rendez-vous chez le médecin mardi à 10 h.'],
        ['recette.txt', 'Mélanger la farine et les œufs, puis ajouter le lait.'],
        ['invitation.txt', 'Venez fêter mes 70 ans samedi, à midi, à la maison !']
    ];
    // Ce que le chat a tapé en marchant sur le clavier
    const CAT = ['ffffff', 'jjjjjjjj', 'mmmmm', 'qsdqsd', 'zzzzzz', 'kkkkkk', 'ùùùùù'];

    // Le texte a été effacé par erreur
    function erased(d, text) {
        d.body.innerHTML = '<span class="doc-empty">(document vide)</span>';
        d.setSaved(false);
        return () => {
            d.body.innerHTML = `<span class="doc-text">${text}</span>`;
            d.el.classList.add('restored');
        };
    }

    function round(area, level) {
        const [title, text] = pick(NOTES);
        const d = doc(area, title);
        d.el.classList.add('active');
        if (level.number === 2) {
            // Le chat a marché sur le clavier : plusieurs modifications à annuler, une par une
            d.body.innerHTML = `<span class="doc-text">${text}</span>`;
            const count = 2 + Math.floor(Math.random() * 3);
            const junk = CAT.slice().sort(() => Math.random() - 0.5).slice(0, count)
                .map((t) => {
                    const span = el('span', 'junk', ' ' + t);
                    d.body.appendChild(span);
                    return span;
                });
            d.setSaved(false);
            area.prepend(el('div', 'scene-note', '🐈 Le chat a marché sur le clavier !'));
            const steps = junk.slice().reverse().map((span, i) => ({
                keys: ['ctrl+z'],
                text: `Appuyez sur Ctrl + Z pour annuler ce que le chat a tapé. Encore ${count - i} fois.`,
                ok: 'Une modification annulée.',
                do: () => span.remove()
            }));
            return {
                goal: 'Le chat a marché sur le clavier : retrouvez le texte d’origine.',
                done: 'Bravo ! Le texte est comme avant.',
                steps
            };
        }
        d.body.innerHTML = `<span class="doc-text">${text}</span>`;
        const restore = erased(d, text);
        area.prepend(el('div', 'scene-note', '😱 Oups ! Tout le texte vient d’être effacé par erreur.'));
        const steps = [{
            keys: ['ctrl+z'],
            text: 'Pas de panique : appuyez sur Ctrl + Z pour annuler et retrouver le texte.',
            ok: 'Le texte est revenu !',
            do: restore
        }];
        if (level.number === 3) {
            steps.push({
                keys: ['ctrl+s'],
                text: 'Le texte est revenu. Appuyez maintenant sur Ctrl + S pour enregistrer.',
                do: () => d.setSaved(true)
            });
        }
        return {
            goal: level.number === 3 ? 'Retrouvez le texte effacé, puis enregistrez le document.' : 'Retrouvez le texte effacé par erreur.',
            done: level.number === 3 ? 'Bravo ! Texte retrouvé et enregistré.' : 'Bravo ! Le texte est revenu.',
            steps
        };
    }

    KeyGame.register({
        id: 'annuler', order: 50, title: 'Annuler', hint: 'ctrl+z', key: 'Z', badge: 'Machine à remonter le temps',
        text: 'Ctrl + Z annule la dernière modification.',
        levels: [
            { name: 'Retrouver un texte effacé par erreur', rounds: 5 },
            { name: 'Annuler plusieurs fois de suite', rounds: 5 },
            { name: 'Annuler, puis enregistrer', rounds: 5 }
        ],
        round,
        start: (game, level) => Editor.play(game, level, round)
    });
})();
