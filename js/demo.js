// Démonstrations animées : avant la première partie de chaque atelier,
// une petite scène montre le raccourci (touches qui s'enfoncent, texte qui réagit).
window.KeyDemo = (() => {
    const modal = document.getElementById('demoModal');
    const titleElement = document.getElementById('demoTitle');
    const scene = document.getElementById('demoScene');
    const keysPanel = document.getElementById('demoKeys');
    const captionElement = document.getElementById('demoCaption');
    const replayButton = document.getElementById('demoReplay');
    const goButton = document.getElementById('demoGo');

    const CURSOR = '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M4 2 L4 20 L9 15 L12.5 22 L15.5 20.5 L12 13.5 L19 13.5 Z" fill="#fff" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></svg>';

    let token = 0;           // invalide une démonstration interrompue
    let activity = null;
    let onDone = null;
    let cursor = null;

    class Cancelled extends Error {}

    function wait(ms) {
        const id = token;
        return new Promise((resolve, reject) => {
            setTimeout(() => (id === token ? resolve() : reject(new Cancelled())), ms * KeyGame.speed);
        });
    }

    // Place un élément dans la scène, avec son coin haut gauche en (x, y)
    function put(html, x, y, className = '') {
        const node = document.createElement('div');
        node.className = 'demo-item ' + className;
        node.innerHTML = html;
        node.style.left = x + 'px';
        node.style.top = y + 'px';
        scene.appendChild(node);
        return node;
    }

    async function caption(text, pause = 2200) {
        captionElement.textContent = text;
        await wait(pause);
    }

    // Les touches dessinées à droite de la scène
    function setKeys(keys) {
        keysPanel.innerHTML = keys.map((k) => `<kbd class="key big${KeyGame.keyName(k).length > 2 ? ' wide' : ''}" data-key="${k}">${KeyGame.keyName(k)}</kbd>`).join('');
    }

    function keyEl(k) {
        return keysPanel.querySelector(`[data-key="${k}"]`);
    }

    // Ctrl enfoncée, puis la lettre, puis on relâche tout
    async function shortcut(letter, onPress) {
        keyEl('ctrl').classList.add('pressed');
        await wait(500);
        keyEl(letter).classList.add('pressed');
        if (onPress) onPress();
        await wait(500);
        keyEl(letter).classList.remove('pressed');
        keyEl('ctrl').classList.remove('pressed');
    }

    async function moveTo(node) {
        const s = scene.getBoundingClientRect();
        const r = node.getBoundingClientRect();
        cursor.style.left = (r.left - s.left + r.width / 2) + 'px';
        cursor.style.top = (r.top - s.top + r.height / 2) + 'px';
        await wait(900);
    }

    async function click(node) {
        await moveTo(node);
        const ripple = put('', parseFloat(cursor.style.left) - 15, parseFloat(cursor.style.top) - 15, 'demo-ripple');
        setTimeout(() => ripple.remove(), 500);
        await wait(300);
    }

    function miniDoc(title, html, x, y, w) {
        const d = put(`<div class="doc-title"><span>${title}</span><span class="doc-state"></span></div><div class="doc-body">${html}</div>`, x, y, 'doc mini');
        d.style.width = w + 'px';
        return d;
    }

    function clip() {
        return put('📋 <span>(vide)</span>', 10, 180, 'demo-clip');
    }

    const SCENES = {
        async tout() {
            setKeys(['ctrl', 'a']);
            const d = miniDoc('note.txt', '<span class="doc-text">Rendez-vous mardi à 10 h. Penser à la carte Vitale.</span>', 40, 30, 260);
            await caption('Pour sélectionner tout le texte d’un coup…', 2000);
            captionElement.textContent = 'Gardez la touche Ctrl enfoncée (en bas à gauche du clavier), puis appuyez sur A.';
            await wait(1200);
            await shortcut('a', () => d.classList.add('all-selected'));
            await caption('Tout le texte est sélectionné, en bleu ! On peut ensuite l’effacer avec Suppr.', 2800);
        },
        async copier() {
            setKeys(['ctrl', 'c', 'v']);
            const d = miniDoc('message.txt', 'Mon nom : <span class="words"><span class="word">Jeanne</span><span class="gap"> </span><span class="word">Martin</span></span>.', 10, 20, 180);
            const f = miniDoc('Formulaire', 'Nom : <span class="field"></span>', 200, 20, 130);
            const c = clip();
            const [first, last] = d.querySelectorAll('.word');
            const box = f.querySelector('.field');
            await caption('Copier-coller : recopier un texte sans le retaper.', 2200);
            captionElement.textContent = 'Cliquez sur le premier mot et gardez le bouton enfoncé…';
            await moveTo(first);
            first.classList.add('selected');
            captionElement.textContent = '…glissez jusqu’au dernier mot, puis relâchez.';
            await moveTo(last);
            d.querySelectorAll('.words span').forEach((n) => n.classList.add('selected'));
            await wait(600);
            captionElement.textContent = 'Le texte est sélectionné. Ctrl + C : il est copié dans le presse-papiers.';
            await wait(900);
            await shortcut('c', () => { c.querySelector('span').textContent = '« Jeanne Martin »'; });
            captionElement.textContent = 'Cliquez dans la case…';
            await click(box);
            box.classList.add('active');
            captionElement.textContent = '…puis Ctrl + V pour coller.';
            await wait(900);
            await shortcut('v', () => { box.textContent = 'Jeanne Martin'; box.classList.add('filled'); });
            await caption('C comme Copier, V juste à côté pour coller.', 2600);
        },
        async couper() {
            setKeys(['ctrl', 'x', 'v']);
            const todo = miniDoc('À faire', '<div class="line">Appeler Maman</div><div class="line">Acheter du pain</div>', 10, 20, 150);
            const done = miniDoc('Fait ✓', '<div class="list"></div>', 180, 20, 150);
            const c = clip();
            const line = todo.querySelectorAll('.line')[1];
            const box = done.querySelector('.list');
            await caption('Couper-coller : déplacer un texte ailleurs.', 2200);
            captionElement.textContent = 'Cliquez sur la ligne…';
            await click(line);
            line.classList.add('selected');
            captionElement.textContent = '…puis Ctrl + X : elle disparaît et part dans le presse-papiers.';
            await wait(900);
            await shortcut('x', () => { line.classList.add('cut'); c.querySelector('span').textContent = '« Acheter du pain »'; });
            captionElement.textContent = 'Cliquez dans l’autre liste, puis Ctrl + V.';
            await click(box);
            box.classList.add('active');
            await shortcut('v', () => { box.innerHTML = '<div class="line arrived">Acheter du pain</div>'; });
            await caption('X ressemble à des ciseaux : on coupe, puis on colle ailleurs.', 2600);
        },
        async enregistrer() {
            setKeys(['ctrl', 's']);
            const d = miniDoc('lettre.txt', '<span class="doc-text">Chère Marie, merci pour ta carte.</span>', 40, 30, 260);
            const state = d.querySelector('.doc-state');
            d.classList.add('unsaved');
            state.textContent = '● Non enregistré';
            await caption('Ce document n’est pas enregistré : en cas de coupure, tout serait perdu.', 2600);
            captionElement.textContent = 'Gardez Ctrl enfoncée, puis appuyez sur S.';
            await wait(1000);
            await shortcut('s', () => { d.classList.remove('unsaved'); state.textContent = 'Enregistré ✓'; });
            await caption('C’est enregistré ! S comme « Sauvegarder ». Pensez-y souvent.', 2800);
        },
        async annuler() {
            setKeys(['ctrl', 'z']);
            const d = miniDoc('lettre.txt', '<span class="doc-text">Chère Marie, merci pour ta carte.</span>', 40, 30, 260);
            const body = d.querySelector('.doc-body');
            await caption('Une fausse manœuvre…', 1500);
            body.innerHTML = '<span class="doc-empty">(document vide)</span>';
            await caption('Oups ! Tout le texte a été effacé.', 1800);
            captionElement.textContent = 'Pas de panique : Ctrl + Z annule la dernière modification.';
            await wait(1000);
            await shortcut('z', () => { body.innerHTML = '<span class="doc-text">Chère Marie, merci pour ta carte.</span>'; });
            await caption('Le texte est revenu !', 1600);
            body.innerHTML = '<div class="note-line">• café</div><div class="type-row">✏️ <span class="demo-typing"></span></div>';
            d.querySelector('.doc-title span').textContent = 'courses.txt';
            const typing = body.querySelector('.demo-typing');
            captionElement.textContent = 'Ça marche aussi pour ce qu’on tape : on ajoute « sucre »…';
            for (const letter of 'sucre') {
                typing.textContent += letter;
                await wait(180);
            }
            await wait(400);
            typing.textContent = '';
            const line = document.createElement('div');
            line.className = 'note-line arrived';
            line.textContent = '• sucre';
            body.insertBefore(line, body.querySelector('.type-row'));
            await caption('…mais ce n’était pas le bon mot.', 1600);
            captionElement.textContent = 'Ctrl + Z : « sucre » disparaît.';
            await shortcut('z', () => line.remove());
            await caption('Chaque Ctrl + Z remonte d’un pas en arrière. Ensuite, on tape le bon mot.', 2800);
        },
        async fichiers() {
            setKeys(['ctrl', 'c', 'x', 'v']);
            const src = put(`<div class="doc-title"><span>Téléchargements</span></div><div class="doc-body"><div class="file">${Editor.ICONS.image}<span>plage.jpg</span></div></div>`, 10, 20, 'doc mini');
            const dst = put('<div class="doc-title"><span>Photos</span></div><div class="doc-body"><div class="files"></div></div>', 180, 20, 'doc mini');
            src.style.width = dst.style.width = '150px';
            const c = clip();
            const file = src.querySelector('.file');
            await caption('Les mêmes raccourcis marchent pour les fichiers !', 2200);
            captionElement.textContent = 'Cliquez sur le fichier pour le sélectionner…';
            await click(file);
            file.classList.add('selected');
            captionElement.textContent = '…Ctrl + X pour le couper (ou Ctrl + C pour le copier)…';
            await wait(800);
            await shortcut('x', () => { file.classList.add('cut'); c.querySelector('span').textContent = '« plage.jpg »'; });
            captionElement.textContent = '…cliquez dans le dossier « Photos », puis Ctrl + V.';
            const area = dst.querySelector('.doc-body');
            await click(area);
            dst.classList.add('active');
            await shortcut('v', () => { dst.querySelector('.files').appendChild(file); file.classList.remove('cut'); });
            await caption('Le fichier est rangé ! Et Ctrl + A sélectionne tous les fichiers d’un dossier.', 2800);
        },
        async renommer() {
            setKeys(['f2', 'enter']);
            const win = put(`<div class="doc-title"><span>Bureau</span></div><div class="doc-body"><div class="file">${Editor.ICONS.file}<span class="file-name">document1.txt</span></div></div>`, 90, 30, 'doc mini');
            win.style.width = '160px';
            const file = win.querySelector('.file');
            const label = file.querySelector('.file-name');
            await caption('Pour changer le nom d’un fichier…', 1800);
            captionElement.textContent = 'Cliquez sur le fichier…';
            await click(file);
            file.classList.add('selected');
            captionElement.textContent = '…puis appuyez sur F2, tout en haut du clavier.';
            await wait(800);
            keyEl('f2').classList.add('pressed');
            label.innerHTML = '<span class="demo-rename">document1</span>.txt';
            await wait(500);
            keyEl('f2').classList.remove('pressed');
            await caption('Le nom est sélectionné : tapez le nouveau nom.', 1800);
            const edit = label.querySelector('.demo-rename');
            edit.textContent = '';
            edit.classList.add('typing');
            for (const letter of 'courses') {
                edit.textContent += letter;
                await wait(160);
            }
            captionElement.textContent = 'Appuyez sur Entrée pour valider.';
            await wait(600);
            keyEl('enter').classList.add('pressed');
            label.textContent = 'courses.txt';
            await wait(400);
            keyEl('enter').classList.remove('pressed');
            await caption('Le fichier s’appelle maintenant « courses.txt ». L’extension (.txt) ne change pas.', 2800);
        },
        async mission() {
            setKeys(['ctrl', 'a', 'c', 'x', 'v', 'z', 'f2']);
            const list = put('<div class="mission-tasks-title">📋 Ma liste</div><div class="mission-task current">Ranger la photo</div><div class="mission-task">Renommer le document</div><div class="mission-task">Tout copier sur la clé</div>', 8, 10, 'mission-tasks mini-tasks');
            const bureau = put(`<div class="doc-title"><span>Bureau</span></div><div class="doc-body"><div class="file">${Editor.ICONS.image}<span>plage.jpg</span></div></div>`, 175, 10, 'doc mini');
            bureau.style.width = '150px';
            await caption('Mission finale : un bureau en désordre, et une liste de tâches à cocher.', 2800);
            await caption('Chaque tâche utilise les raccourcis appris : couper, copier, coller, tout sélectionner, renommer…', 3000);
            const file = bureau.querySelector('.file');
            await click(file);
            file.classList.add('selected');
            await shortcut('x', () => file.classList.add('cut'));
            await wait(300);
            file.remove();
            const [first, second] = list.querySelectorAll('.mission-task');
            first.classList.replace('current', 'done');
            second.classList.add('current');
            await caption('Une tâche réussie se coche. En cas de fausse manœuvre : Ctrl + Z !', 2800);
            await caption('Au niveau 3, plus aucune aide : à vous de jouer !', 2400);
        },
        async defi() {
            setKeys(['ctrl', 'a', 'c', 'v', 'x', 'z', 's']);
            await caption('Le Grand défi mélange tous les raccourcis.', 2200);
            for (const k of ['a', 'c', 'v', 'x', 'z', 's']) {
                captionElement.textContent = `Ctrl + ${k.toUpperCase()} : ${Editor.NAMES['ctrl+' + k]}`;
                await shortcut(k);
                await wait(400);
            }
            await caption('Aux niveaux 2 et 3, les touches ne sont plus montrées : à vous de vous en souvenir !', 3000);
        }
    };

    async function run() {
        token++;
        scene.innerHTML = '';
        keysPanel.innerHTML = '';
        captionElement.textContent = '';
        cursor = put(CURSOR, 300, 180, 'demo-cursor');
        replayButton.disabled = true;
        try {
            await wait(300);
            if (!SCENES[activity.id]) throw new Error(`pas de scène pour « ${activity.id} »`);
            await SCENES[activity.id]();
            replayButton.disabled = false;
            modal.dataset.state = 'finished';
        } catch (err) {
            if (err instanceof Cancelled) return;
            // Une démo en panne ne doit jamais bloquer le joueur
            console.error('Démonstration impossible :', err);
            scene.innerHTML = '';
            captionElement.textContent = 'La démonstration ne peut pas s’afficher. Si le jeu vient d’être mis à jour, rechargez la page (Ctrl + F5). Vous pouvez aussi cliquer sur « C’est parti ! ».';
            replayButton.disabled = false;
            modal.dataset.state = 'failed';
        }
    }

    function close() {
        token++;
        modal.style.display = 'none';
        goButton.blur();
        const done = onDone;
        onDone = null;
        if (done) done();
    }

    replayButton.addEventListener('click', run);
    goButton.addEventListener('click', close);

    return {
        play(nextActivity, done) {
            activity = nextActivity;
            onDone = done;
            titleElement.textContent = `Comment faire : ${activity.title}`;
            modal.dataset.state = 'playing';
            modal.style.display = 'block';
            run();
        },
        has(id) {
            return Boolean(SCENES[id]);
        }
    };
})();
