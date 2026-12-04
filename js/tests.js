// Tests automatiques : ouvrir index.html?test
// Un « robot » joue chaque niveau de chaque atelier sans erreur, puis quelques
// scénarios vérifient que les erreurs sont bien comptées.
(() => {
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => Array.from(document.querySelectorAll(s));
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const report = document.createElement('div');
    report.className = 'test-report';
    report.innerHTML = '<strong>Tests automatiques</strong><div id="testLines"></div>';
    document.body.appendChild(report);
    const lines = report.querySelector('#testLines');
    const results = [];

    function log(ok, text) {
        results.push({ ok, text });
        const line = document.createElement('div');
        line.textContent = (ok ? '✅ ' : '❌ ') + text;
        lines.appendChild(line);
    }

    function byId(id) {
        return KeyGame.activities.find((a) => a.id === id);
    }

    function errorsCount() {
        return Number($('#errors').textContent.replace(/\D/g, ''));
    }

    function finished() {
        return $('#resultModal').style.display === 'block';
    }

    // Appuie sur une touche : 'ctrl+c', 'delete', 'enter', 'c'
    function key(combo) {
        const parts = combo.split('+');
        const name = parts[parts.length - 1];
        const keyValue = { delete: 'Delete', backspace: 'Backspace', enter: 'Enter' }[name] || name;
        document.dispatchEvent(new KeyboardEvent('keydown', { key: keyValue, ctrlKey: parts[0] === 'ctrl', bubbles: true, cancelable: true }));
    }

    function click(el) {
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    }

    // Une action du robot, d'après ce que montre l'aide (touches ou souris)
    function step() {
        const hint = $('#keysHint').dataset.hint;
        const goal = $('#board [data-goal]');
        if (!hint) return;
        if (hint === 'mouse') {
            if (goal) click(goal);
        } else if (hint === 'drag') {
            // Cliquer-glisser du premier au dernier mot
            const start = $('#board [data-goal-start]');
            const end = $('#board [data-goal-end]');
            start.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
            end.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
            document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
        } else if (hint === 'type') {
            goal.value = goal.dataset.value;
            key('enter');
        } else {
            // 'ctrl+c/v' → Ctrl + C ; 'delete/backspace' → Suppr
            const [first, second] = hint.split('+');
            key(second ? `${first}+${second.split('/')[0]}` : first.split('/')[0]);
        }
    }

    async function playLevel(activity, number) {
        KeyGame.startActivity(activity, number);
        for (let i = 0; i < 400 && !finished(); i++) {
            step();
            await wait(25);
        }
        const ok = finished() && errorsCount() === 0;
        log(ok, `${activity.title}, niveau ${number} : terminé sans erreur`);
    }

    async function scenarios() {
        // Copier : coller avant d'avoir copié
        KeyGame.startActivity(byId('copier'), 1);
        key('ctrl+v');
        log(errorsCount() === 1, 'Copier : Ctrl + V avant Ctrl + C compte une erreur');
        log(/copier/.test($('#feedback').textContent), 'Copier : l’erreur est expliquée');

        // Copier, niveau 2 : un simple clic ne sélectionne pas le texte
        KeyGame.startActivity(byId('copier'), 2);
        const firstWord = $('#board [data-goal-start]');
        firstWord.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
        document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
        log($('#keysHint').dataset.hint === 'drag' && errorsCount() === 0, 'Copier : un simple clic ne sélectionne pas, sans compter d’erreur');
        key('ctrl+c');
        log(errorsCount() === 1, 'Copier : Ctrl + C sans sélection compte une erreur');

        // Annuler, niveau 2 : Ctrl + Z avant d'avoir tapé le mot
        KeyGame.startActivity(byId('annuler'), 2);
        key('ctrl+z');
        log(errorsCount() === 1 && /tapez/.test($('#feedback').textContent), 'Annuler : Ctrl + Z avant de taper compte une erreur expliquée');

        // Fichiers, niveau 1 : coller dans le mauvais dossier
        KeyGame.startActivity(byId('fichiers'), 1);
        step();
        await wait(10);
        step();
        await wait(10);
        const wrongFolder = Array.from(document.querySelectorAll('#board .explorer')).find((w, i) => i > 0 && !w.dataset.goal);
        click(wrongFolder);
        log(errorsCount() === 1, 'Fichiers : coller dans le mauvais dossier compte une erreur');

        // Renommer : F2 sans fichier sélectionné
        KeyGame.startActivity(byId('renommer'), 1);
        key('f2');
        log(errorsCount() === 1, 'Renommer : F2 avant de sélectionner le fichier compte une erreur');

        // Mission, niveau 2 : la fausse manœuvre s'annule avec Ctrl + Z, pas avec Ctrl + V
        KeyGame.startActivity(byId('mission'), 2);
        for (let i = 0; i < 5; i++) {
            step();
            await wait(10);
        }
        await wait(80);
        log(/Oups/.test($('#board .mission-note').textContent), 'Mission : la fausse manœuvre est annoncée');
        key('ctrl+v');
        log(errorsCount() === 1, 'Mission : Ctrl + V au lieu de Ctrl + Z compte une erreur');
        key('ctrl+z');
        await wait(10);
        log($$('#board .mission-task.done').length === 2, 'Mission : les tâches réussies se cochent');

        // Lettre sans Ctrl
        KeyGame.startActivity(byId('tout'), 1);
        key('a');
        log(errorsCount() === 1, 'Tout sélectionner : A sans Ctrl compte une erreur');
        log(/Ctrl enfoncée/.test($('#feedback').textContent), 'Tout sélectionner : on rappelle de garder Ctrl enfoncée');

        // Une touche ordinaire ne compte pas
        KeyGame.startActivity(byId('tout'), 1);
        key('b');
        log(errorsCount() === 0, 'Une touche sans rapport ne compte pas d’erreur');

        // Couper, niveau 3 : la mauvaise liste
        KeyGame.startActivity(byId('couper'), 3);
        step();
        await wait(10);
        step();
        await wait(10);
        const goal = $('#board [data-goal]');
        const lists = Array.from(document.querySelectorAll('#board .list'));
        const wrongList = lists.find((l) => l !== goal && !l.contains(goal) && l.querySelector('.line:not(.cut)') && !l.querySelector('[data-goal]'))
            || lists[lists.length - 1];
        click(wrongList.querySelector('.line') || wrongList);
        log(errorsCount() === 1, 'Couper : coller dans la mauvaise liste compte une erreur');

        // Enregistrer, niveau 2 : mauvais nom
        KeyGame.startActivity(byId('enregistrer'), 2);
        key('ctrl+s');
        $('#board .save-input').value = 'nimportequoi';
        key('enter');
        log(errorsCount() === 1, 'Enregistrer sous : un mauvais nom compte une erreur');

        // Grand défi niveau 2 : l'aide est cachée
        KeyGame.startActivity(byId('defi'), 2);
        log($('#keysHint').textContent.trim() === '?', 'Grand défi, niveau 2 : les touches ne sont pas montrées');

        // Le navigateur ne reçoit pas Ctrl + S
        const event = new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true, cancelable: true });
        document.dispatchEvent(event);
        log(event.defaultPrevented, 'Ctrl + S est bloqué pour le navigateur pendant une partie');

        // Démonstrations : une scène par atelier
        KeyGame.activities.forEach((a) => log(KeyDemo.has(a.id), `Démonstration présente : ${a.title}`));

        // Même numéro de version pour tous les fichiers
        const versions = new Set(Array.from(document.querySelectorAll('script[src], link[rel=stylesheet]'))
            .map((n) => new URL(n.src || n.href).search));
        log(versions.size === 1, `Même numéro de version pour les ${document.querySelectorAll('script[src], link[rel=stylesheet]').length} fichiers du jeu`);
    }

    async function run() {
        KeyGame.resetProgress();
        for (const activity of KeyGame.activities) {
            for (let n = 1; n <= activity.levels.length; n++) {
                await playLevel(activity, n);
            }
        }
        log(KeyGame.isFreeUnlocked(), 'Mode libre débloqué une fois tous les niveaux terminés');
        await scenarios();
        KeyGame.showMenu();
        KeyGame.resetProgress();
        const failed = results.filter((r) => !r.ok).length;
        const summary = document.createElement('div');
        summary.className = 'test-summary';
        summary.innerHTML = `<strong>${failed ? `❌ ${failed} échec(s)` : '✅ Tout est bon'} — ${results.length} vérifications</strong>`;
        report.insertBefore(summary, lines);
        window.testResults = { results, failed };
    }

    run();
})();
