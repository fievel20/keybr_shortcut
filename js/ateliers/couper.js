// Atelier Ctrl + X : couper, puis coller ailleurs (déplacer du texte).
(() => {
    const { pick, el, doc, clipboard, select } = Editor;

    const TASKS = ['Acheter du pain', 'Appeler Maman', 'Payer la facture', 'Arroser les plantes',
        'Sortir le chien', 'Prendre rendez-vous', 'Laver la voiture', 'Poster la lettre'];
    const FRUITS = ['Pomme', 'Banane', 'Poire', 'Cerise', 'Fraise', 'Abricot', 'Orange'];
    const VEGETABLES = ['Carotte', 'Poireau', 'Tomate', 'Courgette', 'Salade', 'Navet', 'Haricot'];

    // Liste : un document dont le contenu est une liste de lignes
    function list(parent, title, items) {
        const d = doc(parent, title);
        d.el.classList.add('no-state');
        const box = el('div', 'list clickable');
        d.body.appendChild(box);
        const lines = items.map((text) => {
            const line = el('div', 'line clickable', text);
            box.appendChild(line);
            return line;
        });
        return {
            doc: d,
            el: box,
            lines,
            activate() {
                parent.closest('.kb-area').querySelectorAll('.field.active, .list.active')
                    .forEach((f) => f.classList.remove('active'));
                box.classList.add('active');
            },
            add(text) {
                const line = el('div', 'line arrived', text);
                box.appendChild(line);
            }
        };
    }

    function cutSteps(line, text, clip, target, targetName, wrongTarget) {
        return [
            {
                click: line,
                text: `Déplacez « ${text} » dans « ${targetName} ». D’abord, cliquez sur « ${text} » pour le sélectionner.`,
                need: `cliquez d’abord sur « ${text} » pour le sélectionner.`,
                do: () => select(line)
            },
            ...pasteSteps(line, text, clip, target, targetName, true, wrongTarget)
        ];
    }

    function pasteSteps(line, text, clip, target, targetName, withClick, wrongTarget) {
        const steps = [{
            keys: ['ctrl+x'],
            text: `Appuyez sur Ctrl + X pour couper « ${text} ».`,
            ok: `« ${text} » a disparu : il est dans le presse-papiers, en bas.`,
            do: () => {
                line.classList.add('cut');
                clip.set(text);
            }
        }];
        if (withClick) {
            steps.push({
                click: [target.el, ...target.lines],
                text: `Cliquez dans la liste « ${targetName} ».`,
                need: `cliquez dans la liste « ${targetName} ».`,
                wrong: wrongTarget,
                do: () => target.activate()
            });
        }
        steps.push({
            keys: ['ctrl+v'],
            text: `Appuyez sur Ctrl + V pour coller dans « ${targetName} ».`,
            do: () => target.add(text)
        });
        return steps;
    }

    function round(area, level) {
        const wrap = el('div', 'doc-pair' + (level.number === 3 ? ' three' : ''));
        area.appendChild(wrap);
        if (level.number === 3) {
            const isFruit = Math.random() < 0.5;
            const text = pick(isFruit ? FRUITS : VEGETABLES);
            const source = list(wrap, 'À ranger', [text]);
            const fruits = list(wrap, 'Fruits', [pick(FRUITS.filter((f) => f !== text))]);
            const vegetables = list(wrap, 'Légumes', [pick(VEGETABLES.filter((v) => v !== text))]);
            const clip = clipboard(area);
            const target = isFruit ? fruits : vegetables;
            const other = isFruit ? vegetables : fruits;
            const targetName = isFruit ? 'Fruits' : 'Légumes';
            const wrongTarget = (node) => ((node === other.el || other.lines.includes(node))
                ? `« ${text} » est ${isFruit ? 'un fruit' : 'un légume'} : rangez-le dans « ${targetName} ».` : '');
            return {
                goal: `Rangez « ${text} » dans la bonne liste, en le coupant puis en le collant.`,
                done: `Bravo ! « ${text} » est bien rangé.`,
                steps: cutSteps(source.lines[0], text, clip, target, targetName, wrongTarget)
            };
        }
        const items = TASKS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
        const todo = list(wrap, 'À faire', items);
        const done = list(wrap, 'Fait ✓', []);
        const clip = clipboard(area);
        const index = Math.floor(Math.random() * items.length);
        const line = todo.lines[index];
        const text = items[index];
        const goal = `Déplacez « ${text} » de « À faire » vers « Fait ✓ ».`;
        if (level.number === 1) {
            select(line);
            done.activate();
            const steps = pasteSteps(line, text, clip, done, 'Fait ✓', false);
            steps[0].text = `« ${text} » est sélectionné (en bleu). Appuyez sur Ctrl + X pour le couper.`;
            return { goal, steps, done: 'Bravo ! Coupé… puis collé ailleurs : c’est déplacé.' };
        }
        const wrongTarget = (node) => ((node === todo.el || todo.lines.includes(node)) && node !== line
            ? '« ' + text + ' » est déjà dans « À faire » : cliquez dans « Fait ✓ ».' : '');
        return {
            goal,
            steps: cutSteps(line, text, clip, done, 'Fait ✓', wrongTarget),
            done: 'Bravo ! Coupé… puis collé ailleurs : c’est déplacé.'
        };
    }

    KeyGame.register({
        id: 'couper', order: 30, title: 'Couper-coller', hint: 'ctrl+x', key: 'X', badge: 'Déménageur',
        text: 'Ctrl + X coupe, pour déplacer avec Ctrl + V.',
        levels: [
            { name: 'La ligne est déjà sélectionnée : couper, puis coller', rounds: 5 },
            { name: 'Sélectionner, couper, cliquer dans l’autre liste, coller', rounds: 5 },
            { name: 'Ranger dans la bonne liste : fruits ou légumes', rounds: 6 }
        ],
        round,
        start: (game, level) => Editor.play(game, level, round)
    });
})();
