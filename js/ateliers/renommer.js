// Atelier Renommer : F2 pour renommer un fichier dans l'explorateur.
(() => {
    const { pick, el, explorer, clipboard, selectFile, startRename, endRename } = Editor;

    // [ancien nom, nouveau nom (sans extension)]
    const RENAMES = [
        ['document1.txt', 'courses'],
        ['scan004.pdf', 'facture'],
        ['nouveau.doc', 'lettre'],
        ['IMG_2041.jpg', 'mamie'],
        ['IMG_2057.jpg', 'plage'],
        ['piste03.mp3', 'valse'],
        ['sans titre.txt', 'recette']
    ];
    // Noms qui se ressemblent, pour le niveau 2
    const LOOKALIKES = ['IMG_2014.jpg', 'IMG_2401.jpg', 'IMG_2041.jpg', 'IMG_2104.jpg', 'IMG_2410.jpg', 'IMG_2140.jpg'];
    const NEW_PHOTO_NAMES = ['mamie', 'plage', 'jardin', 'noel', 'mariage', 'chat'];

    // F2, taper le nouveau nom, Entrée
    function renameSteps(item, base) {
        const input = item.querySelector('.rename-input');
        return [
            {
                keys: ['f2'],
                text: 'Appuyez sur la touche F2 (en haut du clavier) pour renommer le fichier.',
                ok: 'Le nom est sélectionné : ce que vous tapez va le remplacer.',
                do: () => startRename(item)
            },
            {
                type: input,
                value: base,
                text: `Tapez « ${base} », puis appuyez sur Entrée. L’extension (.jpg, .txt…) reste toute seule.`,
                do: () => endRename(item, base)
            }
        ];
    }

    const clickStep = (item, text, wrongText) => ({
        click: item,
        text,
        need: `cliquez d’abord sur le fichier « ${item.dataset.name} ».`,
        wrong: (node) => (node.classList.contains('file') ? wrongText : ''),
        do: () => selectFile(item)
    });

    function round(area, level) {
        if (level.number === 3) {
            // Copier un fichier dans un dossier, puis renommer la copie
            const [oldName, base] = pick(RENAMES);
            const wrap = el('div', 'doc-pair');
            area.appendChild(wrap);
            const source = explorer(wrap, 'Bureau', [oldName]);
            const target = explorer(wrap, 'Documents');
            const clip = clipboard(area);
            const item = source.items[0];
            let copy = null;
            const steps = [
                clickStep(item, `Copiez « ${oldName} » dans « Documents », puis renommez la copie « ${base} ». D’abord, cliquez sur le fichier.`, ''),
                {
                    keys: ['ctrl+c'],
                    text: 'Appuyez sur Ctrl + C pour le copier.',
                    ok: 'Copié !',
                    do: () => clip.set(oldName)
                },
                {
                    click: [target.el],
                    text: 'Cliquez dans la fenêtre « Documents ».',
                    need: 'cliquez dans la fenêtre « Documents ».',
                    do: () => target.activate()
                },
                {
                    keys: ['ctrl+v'],
                    text: 'Appuyez sur Ctrl + V pour coller.',
                    ok: 'La copie est dans « Documents », déjà sélectionnée.',
                    do: () => {
                        copy = target.add(oldName, true);
                        selectFile(copy);
                        // La copie existe maintenant : on branche les étapes de renommage dessus
                        steps.splice(4, 2, ...renameSteps(copy, base));
                    }
                },
                // Remplacées dès que la copie existe
                { keys: ['f2'], text: '' },
                { keys: ['f2'], text: '' }
            ];
            return {
                goal: `Copiez « ${oldName} » dans « Documents », puis renommez la copie « ${base} ».`,
                done: `Bravo ! « ${base} » est rangé dans « Documents ».`,
                steps
            };
        }
        if (level.number === 2) {
            // Trouver le bon fichier parmi des noms qui se ressemblent
            const names = LOOKALIKES.slice().sort(() => Math.random() - 0.5);
            const win = explorer(area, 'Photos', names);
            const item = pick(win.items);
            const oldName = item.dataset.name;
            const base = pick(NEW_PHOTO_NAMES);
            return {
                goal: `Renommez la photo « ${oldName} » en « ${base} ».`,
                done: `Bravo ! La photo s’appelle maintenant « ${base}.jpg ».`,
                steps: [
                    clickStep(item, `Renommez la photo « ${oldName} » en « ${base} ». D’abord, trouvez-la et cliquez dessus.`,
                        `Ce n’est pas « ${oldName} » : lisez bien les chiffres.`),
                    ...renameSteps(item, base)
                ]
            };
        }
        const [oldName, base] = pick(RENAMES);
        const win = explorer(area, 'Bureau', [oldName]);
        const item = win.items[0];
        return {
            goal: `Renommez « ${oldName} » en « ${base} ».`,
            done: `Bravo ! Le fichier s’appelle maintenant « ${item.dataset.name.replace(/^.*(\.[^.]+)$/, base + '$1')} ».`,
            steps: [
                clickStep(item, `Renommez « ${oldName} » en « ${base} ». D’abord, cliquez sur le fichier pour le sélectionner.`, ''),
                ...renameSteps(item, base)
            ]
        };
    }

    KeyGame.register({
        id: 'renommer', order: 70, title: 'Renommer', hint: 'f2', key: 'F2', badge: 'Étiqueteur',
        text: 'F2 renomme le fichier sélectionné.',
        levels: [
            { name: 'Renommer un fichier', rounds: 5 },
            { name: 'Trouver la bonne photo, puis la renommer', rounds: 5 },
            { name: 'Copier un fichier, puis renommer la copie', rounds: 3 }
        ],
        round,
        start: (game, level) => Editor.play(game, level, round)
    });
})();
