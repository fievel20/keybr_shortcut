// Petit éditeur de texte partagé par les ateliers : documents, morceaux de texte,
// cases à remplir, presse-papiers, et moteur qui enchaîne les étapes d'une manche.
window.Editor = (() => {
    // Ce que fait chaque raccourci, pour expliquer les erreurs
    const NAMES = {
        'ctrl+a': 'tout sélectionner',
        'ctrl+c': 'copier',
        'ctrl+v': 'coller',
        'ctrl+x': 'couper',
        'ctrl+z': 'annuler',
        'ctrl+s': 'enregistrer',
        f2: 'renommer'
    };
    const KNOWN = Object.keys(NAMES);
    const LETTERS = ['a', 'c', 'v', 'x', 'z', 's'];

    // Icônes au trait (reprises de mouse-clic-game)
    const ICONS = {
        file: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M8 9h4M8 13h8M8 17h8"/></svg>',
        folder: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linejoin="round"><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
        image: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M3 18l5-5 4 4 3-3 6 6"/></svg>',
        music: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>'
    };

    function iconFor(name) {
        if (/\.(jpg|png)$/.test(name)) return ICONS.image;
        if (/\.mp3$/.test(name)) return ICONS.music;
        return ICONS.file;
    }

    function pick(list) {
        return list[Math.floor(Math.random() * list.length)];
    }

    function el(tag, className, html = '') {
        const node = document.createElement(tag);
        if (className) node.className = className;
        node.innerHTML = html;
        return node;
    }

    // Fenêtre de document : barre de titre (nom + état d'enregistrement) et contenu
    function doc(parent, title, { saved = true, clickable = false } = {}) {
        const node = el('div', 'doc' + (clickable ? ' clickable' : ''));
        const bar = el('div', 'doc-title');
        const name = el('span', 'doc-name', title);
        const state = el('span', 'doc-state');
        bar.append(name, state);
        const body = el('div', 'doc-body');
        node.append(bar, body);
        parent.appendChild(node);
        const api = {
            el: node,
            body,
            title,
            saved,
            setTitle(text) {
                api.title = text;
                name.textContent = text;
            },
            setSaved(value) {
                api.saved = value;
                node.classList.toggle('unsaved', !value);
                state.textContent = value ? 'Enregistré ✓' : '● Non enregistré';
            }
        };
        api.setSaved(saved);
        return api;
    }

    // Morceau de texte qu'on peut sélectionner (fond bleu clair)
    function chunk(text, clickable = false) {
        return el('span', 'chunk' + (clickable ? ' clickable' : ''), text);
    }

    // Case à remplir, avec son nom. active() y met le curseur clignotant.
    function field(parent, labelText) {
        const row = el('div', 'field-row');
        row.appendChild(el('span', 'field-label', labelText));
        const box = el('span', 'field clickable');
        row.appendChild(box);
        parent.appendChild(row);
        return {
            el: box,
            activate() {
                parent.closest('.kb-area').querySelectorAll('.field.active, .list.active')
                    .forEach((f) => f.classList.remove('active'));
                box.classList.add('active');
            },
            fill(text) {
                box.textContent = text;
                box.classList.add('filled');
            }
        };
    }

    // Presse-papiers visible : ce qui a été copié ou coupé
    function clipboard(parent) {
        const node = el('div', 'clipboard', '📋 Presse-papiers : <span class="clip-text">(vide)</span>');
        parent.appendChild(node);
        let value = null;
        return {
            el: node,
            get value() { return value; },
            set(text) {
                value = text;
                const span = node.querySelector('.clip-text');
                span.textContent = `« ${text} »`;
                node.classList.remove('flash');
                void node.offsetWidth;
                node.classList.add('flash');
            }
        };
    }

    function select(nodes) {
        [].concat(nodes).forEach((n) => n.classList.add('selected'));
    }

    // Retire la sélection et le curseur de tout le plateau
    function clearActive(area) {
        area.querySelectorAll('.doc.active, .field.active, .list.active').forEach((n) => n.classList.remove('active'));
    }

    // Texte qu'on sélectionne en cliquant-glissant, mot par mot.
    // parts : morceaux de texte ; renvoie, pour chaque morceau, la liste de ses mots.
    function words(container, parts) {
        const box = el('span', 'words');
        container.appendChild(box);
        return parts.map((part, i) => {
            const tokens = part.trim().split(/\s+/);
            // Pas d'espace avant une ponctuation
            if (i > 0 && !/^[.,!?]/.test(part.trim())) box.appendChild(el('span', 'gap', ' '));
            return tokens.map((token, j) => {
                if (j > 0) box.appendChild(el('span', 'gap', ' '));
                const word = el('span', 'word', token);
                box.appendChild(word);
                return word;
            });
        });
    }

    function wordsText(list) {
        return list.map((w) => w.textContent).join(' ');
    }

    // Fenêtre de dossier, comme l'explorateur de fichiers
    function explorer(parent, name, files = []) {
        const d = doc(parent, ICONS.folder + ' ' + name, { clickable: true });
        d.el.classList.add('explorer', 'no-state');
        const grid = el('div', 'files');
        d.body.appendChild(grid);
        const api = {
            doc: d,
            el: d.el,
            name,
            items: [],
            add(fileName, arrived = false) {
                const item = el('div', 'file clickable' + (arrived ? ' arrived' : ''),
                    `${iconFor(fileName)}<span class="file-name">${fileName}</span><input class="rename-input hidden" type="text" autocomplete="off" spellcheck="false">`);
                item.dataset.name = fileName;
                grid.appendChild(item);
                api.items.push(item);
                return item;
            },
            remove(item) {
                item.remove();
                api.items = api.items.filter((i) => i !== item);
            },
            activate() {
                clearActive(parent.closest('.kb-area'));
                d.el.classList.add('active');
            }
        };
        files.forEach((f) => api.add(f));
        return api;
    }

    // Sélectionne un seul fichier dans tout le plateau, comme un clic dans l'explorateur
    function selectFile(item) {
        item.closest('.kb-area').querySelectorAll('.file.selected').forEach((f) => f.classList.remove('selected'));
        item.classList.add('selected');
    }

    // F2 : le nom devient modifiable, sans l'extension, déjà sélectionné
    function startRename(item) {
        const name = item.dataset.name;
        const input = item.querySelector('.rename-input');
        item.querySelector('.file-name').classList.add('hidden');
        input.classList.remove('hidden');
        input.value = name.replace(/\.[^.]+$/, '');
        return input;
    }

    function endRename(item, base) {
        const ext = (item.dataset.name.match(/\.[^.]+$/) || [''])[0];
        const input = item.querySelector('.rename-input');
        input.blur();
        input.classList.add('hidden');
        const label = item.querySelector('.file-name');
        label.textContent = base + ext;
        label.classList.remove('hidden');
        item.dataset.name = base + ext;
        item.classList.add('arrived');
    }

    // ---------- Moteur d'une partie ----------
    // buildRound(area, level) construit le plateau et renvoie { goal, steps, done }.
    // Une étape attend :
    //   { keys: ['ctrl+c'], hint, text, do(combo) }     un raccourci (ou une touche)
    //   { click: element(s), text, need, wrong(el), do(el) }   un clic sur un élément
    //   { type: input, value, text, do() }               un mot tapé, puis Entrée
    // text : consigne avec les touches ; goal : consigne sans aide (Grand défi).
    function play(game, level, buildRound) {
        const area = el('div', 'kb-area');
        game.board.appendChild(area);
        let current = null;
        let index = 0;
        let locked = true;
        let roundId = 0;

        function step() {
            return current.steps[index];
        }

        // Une erreur, toujours expliquée
        function wrong(text) {
            game.error();
            game.setFeedback(text, 'bad');
        }

        function showStep() {
            const s = step();
            const hint = s.click ? 'mouse' : s.select ? 'drag' : s.type ? 'type' : s.hint || s.keys[0];
            if (level.hidden) {
                game.setInstruction(current.goal);
                game.setHint('?', hint);
            } else {
                game.setInstruction(s.text);
                game.setHint(hint);
            }
            // Cible du clic ou de la saisie, pour le robot des tests (rien de visible)
            area.querySelectorAll('[data-goal], [data-goal-start], [data-goal-end]').forEach((n) => {
                n.removeAttribute('data-goal');
                n.removeAttribute('data-goal-start');
                n.removeAttribute('data-goal-end');
            });
            [].concat(s.click || s.type || []).forEach((n) => { n.dataset.goal = '1'; });
            if (s.select) {
                s.select[0].dataset.goalStart = '1';
                s.select[s.select.length - 1].dataset.goalEnd = '1';
            }
            if (s.type) {
                s.type.dataset.value = s.value;
                s.type.focus();
                s.type.select();
            }
        }

        function advance(arg) {
            const s = step();
            if (s.do) s.do(arg);
            index++;
            if (index >= current.steps.length) {
                locked = true;
                roundId++;
                game.setHint('');
                if (current.onDone) current.onDone();
                game.setFeedback(current.done || 'Bravo !', 'good');
                game.success(nextRound, 1100);
                return;
            }
            showStep();
            if (s.ok) game.setFeedback(s.ok, 'good');
        }

        function onKey(combo) {
            if (locked) return;
            const s = step();
            if (s.keys && s.keys.includes(combo)) {
                advance(combo);
                return;
            }
            if (s.type) {
                if (combo === 'enter') {
                    if (s.type.value.trim().toLowerCase() === s.value) {
                        advance();
                    } else {
                        wrong(`Tapez exactement « ${s.value} », puis appuyez sur Entrée.`);
                    }
                }
                if (!KNOWN.includes(combo)) return;
            }
            if (KNOWN.includes(combo)) {
                const what = `${game.label(combo)} sert à ${NAMES[combo]}`;
                if (s.type) {
                    wrong(`${what}. Pas encore : tapez « ${s.value} », puis appuyez sur Entrée.`);
                } else if (s.click || s.select) {
                    wrong(`${what}. Pas encore : ${s.need}`);
                } else if (level.hidden) {
                    wrong(`${what} : ce n’est pas ce qu’il faut faire maintenant.`);
                } else {
                    const expected = s.keys[0];
                    wrong(`${what}. Ici, il faut ${game.label(expected)}${NAMES[expected] ? ` pour ${NAMES[expected]}` : ''}.`);
                }
                return;
            }
            // Lettre d'un raccourci tapée sans Ctrl
            if (LETTERS.includes(combo) && s.keys && s.keys.some((k) => k.startsWith('ctrl+'))) {
                wrong(level.hidden
                    ? 'Pour un raccourci, gardez la touche Ctrl enfoncée pendant que vous appuyez sur la lettre.'
                    : `Gardez la touche Ctrl enfoncée pendant que vous appuyez sur ${combo.toUpperCase()}.`);
            }
        }

        area.addEventListener('click', (e) => {
            if (locked) return;
            const target = e.target.closest('.clickable');
            if (!target) return;
            const s = step();
            if (s.click) {
                if ([].concat(s.click).includes(target)) {
                    advance(target);
                    return;
                }
                const message = s.wrong && s.wrong(target);
                if (message) {
                    wrong(message);
                } else {
                    game.setFeedback(s.need, 'info');
                }
                return;
            }
            if (s.keys) {
                game.setFeedback(level.hidden
                    ? 'Maintenant, utilisez le clavier.'
                    : `Maintenant, utilisez le clavier : ${game.label(s.keys[0])}.`, 'info');
            }
        });

        // ---------- Sélection de texte par cliquer-glisser ----------
        let drag = null;     // { box, anchor, end }

        function paint() {
            const spans = Array.from(drag.box.children);
            const a = spans.indexOf(drag.anchor);
            const b = spans.indexOf(drag.end);
            spans.forEach((n, i) => n.classList.toggle('selected', i >= Math.min(a, b) && i <= Math.max(a, b)));
        }

        area.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            const word = e.target.closest('.word');
            // Un nouveau clic enlève la sélection précédente, comme dans un vrai document
            area.querySelectorAll('.words .selected').forEach((n) => n.classList.remove('selected'));
            if (!word || locked) {
                drag = null;
                return;
            }
            e.preventDefault();
            drag = { box: word.parentElement, anchor: word, end: word };
            paint();
        });

        area.addEventListener('mouseover', (e) => {
            if (!drag) return;
            const word = e.target.closest('.word');
            if (word && word.parentElement === drag.box) {
                drag.end = word;
                paint();
            }
        });

        function endDrag() {
            if (!drag) return;
            const chosen = Array.from(drag.box.querySelectorAll('.word.selected'));
            const single = drag.anchor === drag.end;
            drag = null;
            if (locked) return;
            const s = step();
            if (!s.select) return;
            if (chosen.length === s.select.length && chosen.every((w, i) => w === s.select[i])) {
                advance(chosen);
            } else if (single) {
                game.setFeedback('Cliquez sur le premier mot, gardez le bouton enfoncé, et glissez jusqu’au dernier mot.', 'info');
            } else {
                game.setFeedback(`Vous avez sélectionné « ${wordsText(chosen)} ». Il faut exactement « ${wordsText(s.select)} » : recommencez.`, 'info');
            }
        }
        document.addEventListener('mouseup', endDrag);
        game.onCleanup(() => document.removeEventListener('mouseup', endDrag));

        function nextRound() {
            // keep : la manche suivante garde le même plateau (mission finale)
            if (!current || !current.keep) area.innerHTML = '';
            drag = null;
            index = 0;
            const id = ++roundId;
            current = buildRound(area, level);
            locked = false;
            showStep();
            // Grand défi, niveau 3 : un temps limité pour chaque manche
            if (level.timeLimit) {
                const bar = el('div', 'time-bar', '<div></div>');
                area.prepend(bar);
                const fill = bar.firstChild;
                fill.style.transition = `width ${level.timeLimit * KeyGame.speed}s linear`;
                requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = '0%'; }));
                game.later(() => {
                    if (id !== roundId) return;
                    locked = true;
                    roundId++;
                    wrong('Temps écoulé ! Une nouvelle tâche arrive.');
                    game.later(nextRound, 1500);
                }, level.timeLimit * 1000);
            }
        }

        game.onKeys(onKey);
        nextRound();
    }

    return {
        NAMES, ICONS, pick, el, doc, chunk, field, clipboard, select, clearActive,
        words, wordsText, explorer, selectFile, startRename, endRename, play
    };
})();
