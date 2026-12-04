// Atelier Ctrl + S : enregistrer.
(() => {
    const { pick, el, doc } = Editor;

    const NOTES = [
        ['lettre.txt', 'Chère Marie, merci pour ta carte.'],
        ['courses.txt', 'Pain, lait, pommes et café.'],
        ['note.txt', 'Rendez-vous mardi à 10 h.'],
        ['budget.txt', 'Loyer : 550 €. Électricité : 60 €.'],
        ['recette.txt', 'Farine, œufs, lait, une pincée de sel.'],
        ['jardin.txt', 'Arroser les tomates le soir.']
    ];
    const NEW_NAMES = ['courses', 'recette', 'lettre', 'budget', 'invitation', 'voyage', 'jardin'];

    function round(area, level) {
        if (level.number === 3) {
            // Trois documents : un seul n'est pas enregistré
            const wrap = el('div', 'doc-pair three');
            area.appendChild(wrap);
            const docs = NOTES.slice().sort(() => Math.random() - 0.5).slice(0, 3).map(([title, text]) => {
                const d = doc(wrap, title, { clickable: true });
                d.body.innerHTML = `<span class="doc-text">${text}</span>`;
                return d;
            });
            const target = pick(docs);
            target.setSaved(false);
            return {
                goal: 'Un document n’est pas enregistré : trouvez-le et enregistrez-le.',
                done: `Bravo ! « ${target.title} » est enregistré.`,
                steps: [
                    {
                        click: target.el,
                        text: 'Un document n’est pas enregistré (● en rouge). Cliquez dedans.',
                        need: 'cliquez d’abord dans le document qui n’est pas enregistré (● en rouge).',
                        wrong: (node) => (node.classList.contains('doc') ? 'Ce document est déjà enregistré (✓). Cherchez celui marqué ● en rouge.' : ''),
                        do: () => target.el.classList.add('active')
                    },
                    {
                        keys: ['ctrl+s'],
                        text: 'Appuyez sur Ctrl + S pour l’enregistrer.',
                        do: () => target.setSaved(true)
                    }
                ]
            };
        }
        if (level.number === 2) {
            // Nouveau document : la première fois, il faut lui donner un nom
            const name = pick(NEW_NAMES);
            const d = doc(area, 'Sans titre', { saved: false });
            d.el.classList.add('active');
            d.body.innerHTML = '<span class="doc-text">Un nouveau document, jamais enregistré.</span>';
            const dialog = el('div', 'save-dialog hidden',
                '<div class="save-title">Enregistrer sous</div><label>Nom du fichier : <input type="text" class="save-input" autocomplete="off" spellcheck="false"></label>');
            area.appendChild(dialog);
            const input = dialog.querySelector('input');
            return {
                goal: `Enregistrez ce nouveau document sous le nom « ${name} ».`,
                done: `Bravo ! Le document s’appelle maintenant « ${name}.txt ».`,
                steps: [
                    {
                        keys: ['ctrl+s'],
                        text: 'Ce document n’a pas encore de nom. Appuyez sur Ctrl + S pour l’enregistrer.',
                        do: () => dialog.classList.remove('hidden')
                    },
                    {
                        type: input,
                        value: name,
                        text: `La première fois, l’ordinateur demande un nom. Tapez « ${name} », puis appuyez sur Entrée.`,
                        do: () => {
                            dialog.classList.add('hidden');
                            input.blur();
                            d.setTitle(name + '.txt');
                            d.setSaved(true);
                        }
                    }
                ]
            };
        }
        const [title, text] = pick(NOTES);
        const d = doc(area, title, { saved: false });
        d.el.classList.add('active');
        d.body.innerHTML = `<span class="doc-text">${text}</span>`;
        return {
            goal: `Enregistrez le document « ${title} ».`,
            done: 'Bravo ! C’est enregistré : rien ne sera perdu.',
            steps: [{
                keys: ['ctrl+s'],
                text: 'Ce document n’est pas enregistré (● en rouge). Appuyez sur Ctrl + S.',
                do: () => d.setSaved(true)
            }]
        };
    }

    KeyGame.register({
        id: 'enregistrer', order: 40, title: 'Enregistrer', hint: 'ctrl+s', key: 'S', badge: 'Coffre-fort',
        text: 'Ctrl + S enregistre le document.',
        levels: [
            { name: 'Enregistrer un document', rounds: 5 },
            { name: 'Un nouveau document : lui donner un nom', rounds: 4 },
            { name: 'Trouver le document pas enregistré', rounds: 5 }
        ],
        round,
        start: (game, level) => Editor.play(game, level, round)
    });
})();
