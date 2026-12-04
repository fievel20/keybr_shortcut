// Atelier Ctrl + C / Ctrl + V : copier-coller.
// Aux niveaux 2 et 3, le texte se sélectionne en cliquant-glissant, mot par mot.
(() => {
    const { pick, el, doc, field, clipboard, words, wordsText } = Editor;

    const PEOPLE = [
        ['Jeanne Martin', '06 12 34 56 78'],
        ['Paul Durand', '07 81 22 45 09'],
        ['Fatima Benali', '06 45 90 13 27'],
        ['Louis Girard', '04 76 55 18 32'],
        ['Chloé Petit', '06 98 07 64 11'],
        ['Marc Lefèvre', '07 33 21 86 40']
    ];

    // Un message (à gauche) et un formulaire (à droite)
    function setup(area) {
        const [name, phone] = pick(PEOPLE);
        const wrap = el('div', 'doc-pair');
        area.appendChild(wrap);
        const message = doc(wrap, 'message.txt');
        const [, nameWords, , phoneWords] = words(message.body,
            ['Bonjour, je m’appelle', name, '. Mon numéro de téléphone est le', phone, '. Merci !']);
        const form = doc(wrap, 'Formulaire');
        form.el.classList.add('no-state');
        const fields = {
            name: field(form.body, 'Nom :'),
            phone: field(form.body, 'Téléphone :')
        };
        const clip = clipboard(area);
        return { name, phone, nameWords, phoneWords, fields, clip };
    }

    // Surligne des mots déjà sélectionnés (niveau 1), espaces compris
    function preselect(list) {
        const spans = Array.from(list[0].parentElement.children);
        const a = spans.indexOf(list[0]);
        const b = spans.indexOf(list[list.length - 1]);
        spans.slice(a, b + 1).forEach((n) => n.classList.add('selected'));
    }

    // Sélectionner (cliquer-glisser), copier, cliquer dans la case, coller
    function copySteps(s, list, target, labelText) {
        const text = wordsText(list);
        return [
            {
                select: list,
                text: `Copiez « ${text} » dans la case « ${labelText} ». D’abord, sélectionnez « ${text} » : cliquez sur le premier mot, gardez le bouton enfoncé et glissez jusqu’au dernier.`,
                need: `sélectionnez d’abord exactement « ${text} » en cliquant-glissant.`,
                ok: 'Bien sélectionné (en bleu) !'
            },
            ...pasteSteps(s, text, target, labelText, true)
        ];
    }

    function pasteSteps(s, text, target, labelText, withClick) {
        const steps = [{
            keys: ['ctrl+c'],
            text: `Appuyez sur Ctrl + C pour copier « ${text} ».`,
            ok: 'C’est copié : regardez le presse-papiers, en bas.',
            do: () => s.clip.set(text)
        }];
        if (withClick) {
            steps.push({
                click: target.el,
                text: `Cliquez dans la case « ${labelText} ».`,
                need: `cliquez dans la case « ${labelText} ».`,
                wrong: (node) => (node.classList.contains('field') ? `Ce n’est pas la bonne case : cliquez dans « ${labelText} ».` : ''),
                do: () => target.activate()
            });
        }
        steps.push({
            keys: ['ctrl+v'],
            text: `Appuyez sur Ctrl + V pour coller dans la case « ${labelText} ».`,
            do: () => target.fill(text)
        });
        return steps;
    }

    function round(area, level) {
        const s = setup(area);
        if (level.number === 3) {
            return {
                goal: 'Remplissez le formulaire : copiez le nom, puis le numéro de téléphone.',
                done: 'Bravo ! Le formulaire est rempli, sans rien retaper.',
                steps: [
                    ...copySteps(s, s.nameWords, s.fields.name, 'Nom'),
                    ...copySteps(s, s.phoneWords, s.fields.phone, 'Téléphone')
                ]
            };
        }
        const usePhone = Math.random() < 0.5;
        const list = usePhone ? s.phoneWords : s.nameWords;
        const text = wordsText(list);
        const target = usePhone ? s.fields.phone : s.fields.name;
        const labelText = usePhone ? 'Téléphone' : 'Nom';
        const goal = `Copiez « ${text} » dans la case « ${labelText} ».`;
        if (level.number === 1) {
            // Le texte est déjà sélectionné et le curseur déjà dans la case
            preselect(list);
            target.activate();
            const steps = pasteSteps(s, text, target, labelText, false);
            steps[0].text = `« ${text} » est sélectionné (en bleu). Appuyez sur Ctrl + C pour le copier.`;
            return { goal, steps, done: 'Bravo ! Copié… puis collé.' };
        }
        return { goal, steps: copySteps(s, list, target, labelText), done: 'Bravo ! Copié… puis collé.' };
    }

    KeyGame.register({
        id: 'copier', order: 20, title: 'Copier-coller', hint: 'ctrl+c/v', key: 'C V', badge: 'Photocopieur',
        text: 'Ctrl + C copie, Ctrl + V colle.',
        levels: [
            { name: 'Le texte est déjà sélectionné : copier, puis coller', rounds: 5 },
            { name: 'Sélectionner en cliquant-glissant, copier, cliquer dans la case, coller', rounds: 5 },
            { name: 'Remplir un formulaire : deux copier-coller', rounds: 4 }
        ],
        round,
        start: (game, level) => Editor.play(game, level, round)
    });
})();
