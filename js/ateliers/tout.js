// Atelier Ctrl + A : tout sélectionner.
(() => {
    const { pick, doc } = Editor;

    const NOTES = [
        ['note.txt', 'Rendez-vous chez le médecin mardi à 10 h. Penser à prendre la carte Vitale.'],
        ['courses.txt', 'Pain, lait, pommes, fromage, café et deux paquets de pâtes.'],
        ['lettre.txt', 'Chère Marie, merci pour ta carte. Nous pensons bien à toi. À bientôt !'],
        ['recette.txt', 'Mélanger la farine et les œufs, ajouter le lait petit à petit, puis laisser reposer.'],
        ['jardin.txt', 'Arroser les tomates le soir. Tailler le rosier en mars.'],
        ['voyage.txt', 'Train de 8 h 15 pour Lyon, voiture 12, place 34.']
    ];

    function fill(d, text) {
        d.body.innerHTML = `<span class="doc-text">${text}</span>`;
    }

    function selectAll(d) {
        d.el.classList.add('all-selected');
    }

    function erase(d) {
        d.el.classList.remove('all-selected');
        d.body.innerHTML = '<span class="doc-empty">(document vide)</span>';
        d.setSaved(false);
    }

    const deleteStep = (d) => ({
        keys: ['delete', 'backspace'],
        hint: 'delete/backspace',
        text: 'Appuyez maintenant sur Suppr (ou sur la touche ⌫ Retour) pour tout effacer.',
        do: () => erase(d)
    });

    function round(area, level) {
        if (level.number === 3) {
            // Deux documents : il faut d'abord cliquer dans le bon
            const [a, b] = shuffleTwo();
            const wrap = Editor.el('div', 'doc-pair');
            area.appendChild(wrap);
            const docs = [a, b].map(([title, text]) => {
                const d = doc(wrap, title, { clickable: true });
                fill(d, text);
                return d;
            });
            const target = pick(docs);
            const other = docs.find((d) => d !== target);
            return {
                goal: `Videz entièrement le document « ${target.title} ».`,
                done: `Bravo ! Le document « ${target.title} » est vide.`,
                steps: [
                    {
                        click: target.el,
                        text: `Videz le document « ${target.title} ». D’abord, cliquez dedans.`,
                        need: `cliquez d’abord dans le document « ${target.title} ».`,
                        wrong: (node) => (node === other.el ? `Ce n’est pas le bon document : il faut vider « ${target.title} ».` : ''),
                        do: () => target.el.classList.add('active')
                    },
                    {
                        keys: ['ctrl+a'],
                        text: 'Appuyez sur Ctrl + A pour sélectionner tout son texte.',
                        ok: 'Tout le texte est sélectionné (en bleu).',
                        do: () => selectAll(target)
                    },
                    deleteStep(target)
                ]
            };
        }
        const [title, text] = pick(NOTES);
        const d = doc(area, title);
        d.el.classList.add('active');
        fill(d, text);
        const steps = [{
            keys: ['ctrl+a'],
            text: 'Gardez la touche Ctrl enfoncée, puis appuyez sur A : tout le texte se sélectionne.',
            ok: 'Tout le texte est sélectionné (en bleu).',
            do: () => selectAll(d)
        }];
        if (level.number === 2) steps.push(deleteStep(d));
        return {
            goal: level.number === 2 ? `Effacez tout le texte de « ${title} », d’un coup.` : `Sélectionnez tout le texte de « ${title} ».`,
            done: level.number === 2 ? 'Bravo ! Tout est effacé, d’un coup.' : 'Bravo ! Tout le texte est sélectionné (en bleu).',
            steps
        };
    }

    function shuffleTwo() {
        const list = NOTES.slice().sort(() => Math.random() - 0.5);
        return [list[0], list[1]];
    }

    KeyGame.register({
        id: 'tout', order: 10, title: 'Tout sélectionner', hint: 'ctrl+a', key: 'A', badge: 'Tout en un',
        text: 'Ctrl + A sélectionne tout le texte d’un coup.',
        levels: [
            { name: 'Sélectionner tout le texte', rounds: 5 },
            { name: 'Tout sélectionner, puis tout effacer', rounds: 5 },
            { name: 'Cliquer dans le bon document, puis le vider', rounds: 5 }
        ],
        round,
        start: (game, level) => Editor.play(game, level, round)
    });
})();
