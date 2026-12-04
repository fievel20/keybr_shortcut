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
        'ctrl+s': 'enregistrer'
    };
    const KNOWN = Object.keys(NAMES);
    const LETTERS = KNOWN.map((c) => c.slice(-1));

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
            const hint = s.click ? 'mouse' : s.type ? 'type' : s.hint || s.keys[0];
            if (level.hidden) {
                game.setInstruction(current.goal);
                game.setHint('?', hint);
            } else {
                game.setInstruction(s.text);
                game.setHint(hint);
            }
            // Cible du clic ou de la saisie, pour le robot des tests (rien de visible)
            area.querySelectorAll('[data-goal]').forEach((n) => n.removeAttribute('data-goal'));
            [].concat(s.click || s.type || []).forEach((n) => { n.dataset.goal = '1'; });
            if (s.type) {
                s.type.dataset.value = s.value;
                s.type.focus();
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
                return;
            }
            if (KNOWN.includes(combo)) {
                const what = `${game.label(combo)} sert à ${NAMES[combo]}`;
                if (s.click) {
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

        function nextRound() {
            area.innerHTML = '';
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

    return { NAMES, pick, el, doc, chunk, field, clipboard, select, play };
})();
