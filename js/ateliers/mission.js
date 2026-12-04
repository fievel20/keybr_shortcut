// Mission finale : ranger les fichiers du bureau, avec tous les raccourcis vus avant
// (sélectionner, copier, couper, coller, tout sélectionner, renommer, annuler).
// Le bureau reste le même d'une tâche à l'autre ; une liste de tâches se coche au fur et à mesure.
(() => {
    const { el, explorer, clipboard, selectFile, startRename, endRename } = Editor;

    // Les fichiers de départ et la liste de tâches, par niveau
    const MISSIONS = {
        1: {
            bureau: ['vacances.jpg', 'lettre.txt', 'document1.txt', 'chanson.mp3'],
            usb: null,
            tasks: [
                ['move', 'vacances.jpg', 'Photos'],
                ['copy', 'lettre.txt', 'Documents'],
                ['rename', 'document1.txt', 'courses'],
                ['move', 'chanson.mp3', 'Musique']
            ]
        },
        2: {
            bureau: ['facture.pdf', 'IMG_2041.jpg', 'budget.xls', 'radio.mp3'],
            usb: ['plage.jpg', 'noel.jpg', 'chat.jpg'],
            tasks: [
                ['copyAll', 'Clé USB', 'Photos'],
                ['accident', 'facture.pdf', 'Musique'],
                ['move', 'facture.pdf', 'Documents'],
                ['rename', 'IMG_2041.jpg', 'mamie'],
                ['move', 'mamie.jpg', 'Photos']
            ]
        },
        3: {
            bureau: ['document1.txt', 'IMG_2057.jpg', 'budget.xls', 'lettre.txt'],
            usb: [],
            tasks: [
                ['rename', 'document1.txt', 'courses'],
                ['move', 'courses.txt', 'Documents'],
                ['accident', 'budget.xls', 'Photos'],
                ['move', 'budget.xls', 'Documents'],
                ['rename', 'IMG_2057.jpg', 'plage'],
                ['move', 'plage.jpg', 'Photos'],
                ['copyAll', 'Documents', 'Clé USB']
            ]
        }
    };

    // Ce qu'affiche la liste de tâches
    function taskLabel([kind, a, b]) {
        if (kind === 'move') return `Ranger « ${a} » dans « ${b} »`;
        if (kind === 'copy') return `Mettre une copie de « ${a} » dans « ${b} »`;
        if (kind === 'rename') return `Renommer « ${a} » en « ${b} »`;
        if (kind === 'copyAll') return `Copier tout « ${a} » dans « ${b} »`;
        return `Annuler une fausse manœuvre`;
    }

    // Construit le bureau : la liste de tâches à gauche, les fenêtres à droite
    function createDesktop(area, mission) {
        area.classList.add('mission-area');
        const tasks = el('div', 'mission-tasks', '<div class="mission-tasks-title">📋 Ma liste</div>');
        const lines = mission.tasks.map((t) => {
            const line = el('div', 'mission-task', taskLabel(t));
            tasks.appendChild(line);
            return line;
        });
        const desk = el('div', 'mission-desk');
        area.append(tasks, desk);
        const bureau = explorer(desk, 'Bureau', mission.bureau);
        const row = el('div', 'mission-folders');
        desk.appendChild(row);
        const windows = { Bureau: bureau };
        ['Photos', 'Documents', 'Musique'].forEach((name) => { windows[name] = explorer(row, name); });
        if (mission.usb) windows['Clé USB'] = explorer(row, 'Clé USB', mission.usb);
        const note = el('div', 'scene-note mission-note');
        desk.appendChild(note);
        const clip = clipboard(desk);
        return { windows, lines, note, clip };
    }

    // Fenêtre qui contient le fichier nommé
    function find(state, name) {
        for (const win of Object.values(state.windows)) {
            const item = win.items.find((i) => i.dataset.name === name);
            if (item) return { win, item };
        }
        return null;
    }

    function moveItem(from, item, to) {
        from.remove(item);
        const copy = to.add(item.dataset.name, true);
        selectFile(copy);
        return copy;
    }

    // Étape : cliquer sur un fichier précis
    function pickFile(state, item, text) {
        const name = item.dataset.name;
        return {
            click: item,
            text,
            need: `cliquez d’abord sur le fichier « ${name} ».`,
            wrong: (node) => (node.classList.contains('file') ? `Ce n’est pas « ${name} » : lisez bien le nom sous l’icône.` : ''),
            do: () => selectFile(item)
        };
    }

    // Étape : cliquer dans la fenêtre d'un dossier
    function pickFolder(state, target) {
        return {
            click: [target.el, ...target.items],
            text: `Cliquez dans la fenêtre « ${target.name} ».`,
            need: `cliquez dans la fenêtre « ${target.name} ».`,
            wrong: (node) => (node.closest('.explorer') && node.closest('.explorer') !== target.el
                ? `Ce n’est pas le bon dossier : cliquez dans « ${target.name} ».` : ''),
            do: () => target.activate()
        };
    }

    // Les étapes d'une tâche, préparées au moment où elle commence (le bureau a pu changer)
    function taskSteps(state, [kind, a, b]) {
        const w = state.windows;
        if (kind === 'move' || kind === 'copy') {
            const { win, item } = find(state, a);
            const target = w[b];
            const cut = kind === 'move';
            return {
                goal: cut ? `Rangez « ${a} » dans le dossier « ${b} ».` : `Mettez une copie de « ${a} » dans « ${b} » (l’original reste sur le bureau).`,
                steps: [
                    pickFile(state, item, `${cut ? 'Rangez' : 'Copiez'} « ${a} » dans « ${b} ». D’abord, cliquez sur le fichier.`),
                    {
                        keys: [cut ? 'ctrl+x' : 'ctrl+c'],
                        text: cut ? 'Appuyez sur Ctrl + X pour le couper.' : 'Appuyez sur Ctrl + C pour le copier : l’original reste à sa place.',
                        ok: cut ? 'Coupé : il partira au moment de coller.' : 'Copié !',
                        do: () => {
                            if (cut) item.classList.add('cut');
                            state.clip.set(a);
                        }
                    },
                    pickFolder(state, target),
                    {
                        keys: ['ctrl+v'],
                        text: `Appuyez sur Ctrl + V pour coller dans « ${b} ».`,
                        do: () => {
                            if (cut) {
                                moveItem(win, item, target);
                            } else {
                                selectFile(target.add(a, true));
                            }
                        }
                    }
                ]
            };
        }
        if (kind === 'rename') {
            const { item } = find(state, a);
            return {
                goal: `Renommez « ${a} » en « ${b} ».`,
                steps: [
                    pickFile(state, item, `Renommez « ${a} » en « ${b} ». D’abord, cliquez sur le fichier.`),
                    {
                        keys: ['f2'],
                        text: 'Appuyez sur F2 pour renommer.',
                        do: () => startRename(item)
                    },
                    {
                        type: item.querySelector('.rename-input'),
                        value: b,
                        text: `Tapez « ${b} », puis appuyez sur Entrée.`,
                        do: () => endRename(item, b)
                    }
                ]
            };
        }
        if (kind === 'copyAll') {
            const from = w[a];
            const to = w[b];
            return {
                goal: `Copiez tous les fichiers de « ${a} » dans « ${b} », d’un coup.`,
                steps: [
                    {
                        click: [from.el, ...from.items],
                        text: `Copiez tout le contenu de « ${a} » dans « ${b} ». D’abord, cliquez dans la fenêtre « ${a} ».`,
                        need: `cliquez d’abord dans la fenêtre « ${a} ».`,
                        do: () => from.activate()
                    },
                    {
                        keys: ['ctrl+a'],
                        text: 'Appuyez sur Ctrl + A pour tout sélectionner.',
                        ok: 'Tout est sélectionné.',
                        do: () => from.items.forEach((i) => i.classList.add('selected'))
                    },
                    {
                        keys: ['ctrl+c'],
                        text: 'Appuyez sur Ctrl + C pour tout copier.',
                        ok: 'Copié !',
                        do: () => state.clip.set(`${from.items.length} fichiers`)
                    },
                    pickFolder(state, to),
                    {
                        keys: ['ctrl+v'],
                        text: `Appuyez sur Ctrl + V pour coller dans « ${b} ».`,
                        do: () => {
                            from.items.forEach((i) => i.classList.remove('selected'));
                            from.items.forEach((i) => to.add(i.dataset.name, true));
                        }
                    }
                ]
            };
        }
        // Fausse manœuvre : le fichier tombe dans le mauvais dossier, Ctrl + Z le remet en place
        const { win, item } = find(state, a);
        const moved = moveItem(win, item, w[b]);
        state.note.textContent = `😱 Oups ! En voulant cliquer, « ${a} » est tombé dans « ${b} ».`;
        return {
            goal: `« ${a} » est tombé dans « ${b} » par erreur : annulez ce déplacement.`,
            steps: [{
                keys: ['ctrl+z'],
                text: 'Pas de panique : appuyez sur Ctrl + Z pour annuler ce déplacement.',
                do: () => {
                    moveItem(w[b], moved, win);
                    state.note.textContent = '';
                }
            }]
        };
    }

    function start(game, level) {
        const mission = MISSIONS[level.number];
        // Le nombre de manches est celui des tâches, même en mode libre : la mission se joue en entier
        level.rounds = mission.tasks.length;
        let state = null;
        Editor.play(game, level, (area) => {
            if (!state) state = createDesktop(area, mission);
            const index = game.round;
            state.lines.forEach((line, i) => {
                line.classList.toggle('done', i < index);
                line.classList.toggle('current', i === index);
            });
            const task = taskSteps(state, mission.tasks[index]);
            const line = state.lines[index];
            return {
                keep: true,
                goal: task.goal,
                steps: task.steps,
                done: index + 1 < mission.tasks.length ? 'Bravo ! Tâche suivante…' : 'Bravo ! Le bureau est bien rangé.',
                // La tâche se coche dès qu'elle est réussie
                onDone: () => {
                    line.classList.remove('current');
                    line.classList.add('done');
                }
            };
        });
    }

    KeyGame.register({
        id: 'mission', order: 95, title: 'Ranger les fichiers', hint: 'ctrl+?', key: '🗂', badge: 'Grand rangement',
        text: 'Mission finale : tous les raccourcis pour ranger le bureau.',
        levels: [
            { name: 'Ranger, copier, renommer', rounds: 4 },
            { name: 'Le grand ménage : tout copier, annuler une erreur', rounds: 5 },
            { name: 'Sans l’aide : à vous de trouver les raccourcis', rounds: 7, hidden: true }
        ],
        start
    });
})();
