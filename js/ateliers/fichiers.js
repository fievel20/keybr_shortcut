// Atelier Fichiers : copier, couper, coller et tout sélectionner, dans l'explorateur de fichiers.
(() => {
    const { pick, el, explorer, clipboard, selectFile } = Editor;

    // Fichiers rangés par dossier de destination
    const BY_FOLDER = {
        Photos: ['vacances.jpg', 'plage.jpg', 'mamie.jpg', 'chat.jpg', 'noel.jpg'],
        Documents: ['facture.pdf', 'lettre.txt', 'cv.doc', 'budget.xls', 'recette.txt'],
        Musique: ['chanson.mp3', 'radio.mp3', 'concert.mp3', 'valse.mp3']
    };
    const FOLDERS = Object.keys(BY_FOLDER);

    function draw(list, count) {
        return list.slice().sort(() => Math.random() - 0.5).slice(0, count);
    }

    // Une fenêtre « Téléchargements » à gauche, et un ou deux dossiers à droite
    function setup(area, destinations) {
        const wrap = el('div', 'doc-pair' + (destinations.length > 1 ? ' three' : ''));
        area.appendChild(wrap);
        const files = draw([].concat(...FOLDERS.map((f) => draw(BY_FOLDER[f], 1))), 3);
        const source = explorer(wrap, 'Téléchargements', files);
        const targets = destinations.map((name) => explorer(wrap, name));
        const clip = clipboard(area);
        return { source, targets, clip };
    }

    function pasteFile(target, name) {
        const item = target.add(name, true);
        selectFile(item);
        return item;
    }

    // Un fichier : le sélectionner, Ctrl + C ou Ctrl + X, cliquer dans le dossier, Ctrl + V
    function oneFile(s, item, target, cut, others = []) {
        const name = item.dataset.name;
        const verb = cut ? 'Déplacez' : 'Copiez';
        return [
            {
                click: item,
                text: `${verb} « ${name} » dans le dossier « ${target.name} ». D’abord, cliquez sur le fichier pour le sélectionner.`,
                need: `cliquez d’abord sur le fichier « ${name} ».`,
                wrong: (node) => (node.classList.contains('file') && s.source.items.includes(node)
                    ? `Ce n’est pas « ${name} » : lisez bien le nom sous l’icône.` : ''),
                do: () => selectFile(item)
            },
            {
                keys: [cut ? 'ctrl+x' : 'ctrl+c'],
                text: cut ? `Appuyez sur Ctrl + X pour couper « ${name} ».` : `Appuyez sur Ctrl + C pour copier « ${name} ».`,
                ok: cut ? 'Coupé : le fichier devient pâle, il partira au moment de coller.' : 'Copié : regardez le presse-papiers, en bas.',
                do: () => {
                    if (cut) item.classList.add('cut');
                    s.clip.set(name);
                }
            },
            {
                click: [target.el, ...target.items],
                text: `Cliquez dans la fenêtre du dossier « ${target.name} ».`,
                need: `cliquez dans la fenêtre du dossier « ${target.name} ».`,
                wrong: (node) => (others.some((o) => o.el === node || o.items.includes(node))
                    ? `« ${name} » va dans le dossier « ${target.name} », pas dans celui-ci.` : ''),
                do: () => target.activate()
            },
            {
                keys: ['ctrl+v'],
                text: `Appuyez sur Ctrl + V pour coller dans « ${target.name} ».`,
                do: () => {
                    if (cut) s.source.remove(item);
                    pasteFile(target, name);
                }
            }
        ];
    }

    function round(area, level) {
        if (level.number === 3) {
            // Tout déplacer d'un coup : Ctrl + A, Ctrl + X, puis Ctrl + V dans l'autre dossier
            const s = setup(area, ['Clé USB']);
            const [usb] = s.targets;
            const count = s.source.items.length;
            return {
                goal: 'Déplacez tous les fichiers de « Téléchargements » vers « Clé USB », d’un coup.',
                done: `Bravo ! Les ${count} fichiers sont sur la clé USB.`,
                steps: [
                    {
                        click: [s.source.el, ...s.source.items],
                        text: 'Déplacez tous les fichiers vers la clé USB, d’un coup. D’abord, cliquez dans la fenêtre « Téléchargements ».',
                        need: 'cliquez d’abord dans la fenêtre « Téléchargements ».',
                        do: () => s.source.activate()
                    },
                    {
                        keys: ['ctrl+a'],
                        text: 'Appuyez sur Ctrl + A pour sélectionner tous les fichiers.',
                        ok: 'Tous les fichiers sont sélectionnés (en bleu).',
                        do: () => s.source.items.forEach((i) => i.classList.add('selected'))
                    },
                    {
                        keys: ['ctrl+x'],
                        text: 'Appuyez sur Ctrl + X pour les couper.',
                        ok: 'Coupés : ils sont pâles, ils partiront au moment de coller.',
                        do: () => {
                            s.source.items.forEach((i) => i.classList.add('cut'));
                            s.clip.set(`${count} fichiers`);
                        }
                    },
                    {
                        click: [usb.el],
                        text: 'Cliquez dans la fenêtre « Clé USB ».',
                        need: 'cliquez dans la fenêtre « Clé USB ».',
                        do: () => usb.activate()
                    },
                    {
                        keys: ['ctrl+v'],
                        text: 'Appuyez sur Ctrl + V pour coller.',
                        do: () => s.source.items.slice().forEach((i) => {
                            s.source.remove(i);
                            usb.add(i.dataset.name, true).classList.add('selected');
                        })
                    }
                ]
            };
        }
        // Niveaux 1 et 2 : un fichier, à copier (1) ou à déplacer (2) dans le bon dossier
        const destinations = draw(FOLDERS, 2);
        const s = setup(area, destinations);
        // Un fichier qui a sa place dans l'un des deux dossiers ouverts
        const homeOf = (i) => FOLDERS.find((f) => BY_FOLDER[f].includes(i.dataset.name));
        const item = pick(s.source.items.filter((i) => destinations.includes(homeOf(i))));
        const name = item.dataset.name;
        const target = s.targets.find((t) => t.name === homeOf(item));
        const others = s.targets.filter((t) => t !== target);
        const cut = level.number === 2;
        return {
            goal: `${cut ? 'Déplacez' : 'Copiez'} « ${name} » dans le dossier « ${target.name} ».`,
            done: cut ? `Bravo ! « ${name} » est rangé dans « ${target.name} ».` : `Bravo ! « ${name} » est maintenant aussi dans « ${target.name} ».`,
            steps: oneFile(s, item, target, cut, others)
        };
    }

    KeyGame.register({
        id: 'fichiers', order: 60, title: 'Fichiers', hint: 'ctrl+c/x/v', key: '📁', badge: 'Archiviste',
        text: 'Copier, déplacer, tout sélectionner des fichiers.',
        levels: [
            { name: 'Copier un fichier dans un dossier', rounds: 5 },
            { name: 'Déplacer un fichier (couper, puis coller)', rounds: 5 },
            { name: 'Tout sélectionner et tout déplacer d’un coup', rounds: 4 }
        ],
        round,
        start: (game, level) => Editor.play(game, level, round)
    });
})();
