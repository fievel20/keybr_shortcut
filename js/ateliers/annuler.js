// Atelier Ctrl + Z : annuler la dernière modification.
// Aux niveaux 2 et 3, on tape soi-même des lignes, on les annule, puis on tape autre chose.
(() => {
    const { pick, el, doc } = Editor;

    const NOTES = [
        ['lettre.txt', 'Chère Marie, merci pour ta carte. Nous pensons bien à toi.'],
        ['courses.txt', 'Pain, lait, pommes, fromage et café.'],
        ['note.txt', 'Rendez-vous chez le médecin mardi à 10 h.'],
        ['recette.txt', 'Mélanger la farine et les œufs, puis ajouter le lait.'],
        ['invitation.txt', 'Venez fêter mes 70 ans samedi, à midi, à la maison !']
    ];
    // Mots à taper : courts et sans accent
    const WORDS = ['pain', 'lait', 'beurre', 'pommes', 'riz', 'fromage', 'farine', 'sucre',
        'jambon', 'tomates', 'yaourts', 'salade', 'oignons', 'biscuits', 'carottes'];

    function draw(count) {
        return WORDS.slice().sort(() => Math.random() - 0.5).slice(0, count);
    }

    // Liste de courses : on tape une ligne, Entrée l'ajoute ; Ctrl + Z retire la dernière ajoutée
    function notebook(area) {
        const d = doc(area, 'courses.txt');
        d.el.classList.add('active');
        const list = el('div', 'note-lines');
        d.body.appendChild(list);
        ['café', 'œufs'].forEach((t) => list.appendChild(el('div', 'note-line', '• ' + t)));
        const row = el('div', 'type-row', '✏️ <input class="type-input" type="text" autocomplete="off" spellcheck="false" placeholder="Tapez ici…">');
        d.body.appendChild(row);
        const input = row.querySelector('input');
        const added = [];
        return {
            doc: d,
            input,
            add(text) {
                const line = el('div', 'note-line arrived', '• ' + text);
                list.appendChild(line);
                added.push(line);
                input.value = '';
                d.setSaved(false);
            },
            undo() {
                const line = added.pop();
                if (line) line.remove();
                input.value = '';
            }
        };
    }

    const typeStep = (nb, word, text) => ({
        type: nb.input,
        value: word,
        text,
        do: () => nb.add(word)
    });

    function round(area, level) {
        if (level.number === 1) {
            const [title, text] = pick(NOTES);
            const d = doc(area, title, { saved: false });
            d.el.classList.add('active');
            d.body.innerHTML = '<span class="doc-empty">(document vide)</span>';
            area.prepend(el('div', 'scene-note', '😱 Oups ! Tout le texte vient d’être effacé par erreur.'));
            return {
                goal: 'Retrouvez le texte effacé par erreur.',
                done: 'Bravo ! Le texte est revenu.',
                steps: [{
                    keys: ['ctrl+z'],
                    text: 'Pas de panique : appuyez sur Ctrl + Z pour annuler et retrouver le texte.',
                    do: () => {
                        d.body.innerHTML = `<span class="doc-text">${text}</span>`;
                        d.el.classList.add('restored');
                    }
                }]
            };
        }
        const nb = notebook(area);
        if (level.number === 2) {
            const [wrongWord, rightWord] = draw(2);
            return {
                goal: `Ajoutez « ${wrongWord} » à la liste, annulez-le, puis ajoutez « ${rightWord} » à la place.`,
                done: 'Bravo ! Annulé, puis corrigé.',
                steps: [
                    typeStep(nb, wrongWord, `Ajoutez « ${wrongWord} » à la liste : tapez-le, puis appuyez sur Entrée.`),
                    {
                        keys: ['ctrl+z'],
                        text: `Oups ! « ${wrongWord} », ce n’était pas pour cette liste. Appuyez sur Ctrl + Z pour annuler.`,
                        ok: `« ${wrongWord} » a disparu.`,
                        do: () => nb.undo()
                    },
                    typeStep(nb, rightWord, `Tapez maintenant « ${rightWord} », puis appuyez sur Entrée.`)
                ]
            };
        }
        // Niveau 3 : deux lignes tapées, deux annulations, une correction, puis enregistrer
        const [first, second, right] = draw(3);
        return {
            goal: `Ajoutez « ${first} » et « ${second} », annulez-les tous les deux, ajoutez « ${right} », puis enregistrez.`,
            done: 'Bravo ! Corrigé et enregistré.',
            steps: [
                typeStep(nb, first, `Ajoutez « ${first} » : tapez-le, puis appuyez sur Entrée.`),
                typeStep(nb, second, `Ajoutez « ${second} » : tapez-le, puis appuyez sur Entrée.`),
                {
                    keys: ['ctrl+z'],
                    text: `Oups ! « ${first} » et « ${second} », c’était pour une autre liste. Annulez les deux : Ctrl + Z, encore 2 fois.`,
                    ok: `« ${second} » a disparu.`,
                    do: () => nb.undo()
                },
                {
                    keys: ['ctrl+z'],
                    text: `Encore une fois Ctrl + Z, pour faire disparaître « ${first} ».`,
                    ok: `« ${first} » a disparu aussi.`,
                    do: () => nb.undo()
                },
                typeStep(nb, right, `Tapez maintenant « ${right} », puis appuyez sur Entrée.`),
                {
                    keys: ['ctrl+s'],
                    text: 'La liste est juste. Appuyez sur Ctrl + S pour l’enregistrer.',
                    do: () => nb.doc.setSaved(true)
                }
            ]
        };
    }

    KeyGame.register({
        id: 'annuler', order: 50, title: 'Annuler', hint: 'ctrl+z', key: 'Z', badge: 'Machine à remonter le temps',
        text: 'Ctrl + Z annule la dernière modification.',
        levels: [
            { name: 'Retrouver un texte effacé par erreur', rounds: 5 },
            { name: 'Taper, annuler, puis taper autre chose', rounds: 4 },
            { name: 'Annuler deux fois, corriger, puis enregistrer', rounds: 3 }
        ],
        round,
        start: (game, level) => Editor.play(game, level, round)
    });
})();
