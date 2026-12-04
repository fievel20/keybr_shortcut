// Noyau du jeu : menu, niveaux, déroulement d'une partie, score, étoiles, clavier.
// Repris de mouse-clic-game. Chaque atelier (js/ateliers/*.js) s'enregistre avec KeyGame.register().
window.KeyGame = (() => {
    const menu = document.getElementById('menu');
    const cards = document.getElementById('cards');
    const game = document.getElementById('game');
    const board = document.getElementById('board');
    const gameTitle = document.getElementById('gameTitle');
    const levelText = document.getElementById('levelText');
    const keysHint = document.getElementById('keysHint');
    const instructionElement = document.getElementById('instruction');
    const feedbackElement = document.getElementById('feedback');
    const scoreElement = document.getElementById('score');
    const errorsElement = document.getElementById('errors');
    const timerElement = document.getElementById('timer');
    const resultModal = document.getElementById('resultModal');
    const demoModal = document.getElementById('demoModal');
    const resultMessageElement = document.getElementById('resultMessage');
    const resultDetailElement = document.getElementById('resultDetail');
    const nextLevelButton = document.getElementById('nextLevelButton');
    const nextActivityButton = document.getElementById('nextActivityButton');
    const badgesElement = document.getElementById('badges');

    // index.html?test : les pauses sont accélérées pour les tests automatiques,
    // et la progression est enregistrée à part pour ne pas toucher aux vraies étoiles
    const isTest = new URLSearchParams(location.search).has('test');
    const speed = isTest ? 0.02 : 1;

    const STARS_KEY = (isTest ? 'test.' : '') + 'keybrShortcut.stars';
    const SETTINGS_KEY = (isTest ? 'test.' : '') + 'keybrShortcut.settings';
    const STARS_TO_UNLOCK = 2;

    const activities = [];
    let current = null;     // atelier en cours
    let level = null;        // niveau en cours : { number, name, rounds, ... }
    let round = 0;           // réussites
    let errors = 0;
    let startTime = 0;
    let timerInterval = null;
    let runId = 0;           // invalide les minuteries d'une partie abandonnée
    let cleanups = [];       // nettoyages propres à l'atelier en cours
    let keyHandler = null;   // reçoit les touches pendant une partie
    let freeMode = null;     // en mode libre : { total, streak }

    // ---------- Outils ----------

    function later(fn, ms) {
        const id = runId;
        return setTimeout(() => { if (id === runId) fn(); }, ms * speed);
    }

    function randomInt(max) {
        return Math.floor(Math.random() * max);
    }

    function shuffle(list) {
        const copy = list.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = randomInt(i + 1);
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function readJson(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || {};
        } catch (e) {
            return {};
        }
    }

    function writeJson(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) { /* stockage indisponible : on continue sans sauvegarder */ }
    }

    function getStars(id, number) {
        return readJson(STARS_KEY)[`${id}.${number}`] || 0;
    }

    function saveStars(id, number, stars) {
        if (getStars(id, number) >= stars) return;
        const all = readJson(STARS_KEY);
        all[`${id}.${number}`] = stars;
        writeJson(STARS_KEY, all);
    }

    function isUnlocked(activity, number) {
        return number === 1 || getStars(activity.id, number - 1) >= STARS_TO_UNLOCK;
    }

    // Niveau proposé : le premier débloqué qui n'a pas encore 3 étoiles
    function recommendedLevel(activity) {
        let best = 1;
        for (let n = 1; n <= activity.levels.length; n++) {
            if (!isUnlocked(activity, n)) break;
            best = n;
            if (getStars(activity.id, n) < 3) break;
        }
        return best;
    }

    function getSetting(name) {
        return readJson(SETTINGS_KEY)[name];
    }

    function setSetting(name, value) {
        const all = readJson(SETTINGS_KEY);
        all[name] = value;
        writeJson(SETTINGS_KEY, all);
    }

    // ---------- Chemin et badges ----------

    function isPassed(activity) {
        return getStars(activity.id, 1) >= STARS_TO_UNLOCK;
    }

    function hasBadge(activity) {
        return getStars(activity.id, activity.levels.length) >= STARS_TO_UNLOCK;
    }

    function allBadges() {
        return activities.every(hasBadge);
    }

    function isFreeUnlocked() {
        return activities.every((a) => a.levels.every((_, i) => getStars(a.id, i + 1) > 0));
    }

    // ---------- Touches ----------

    // Noms des touches tels qu'ils sont écrits sur un clavier français
    const KEY_NAMES = { ctrl: 'Ctrl', delete: 'Suppr', backspace: '⌫ Retour', enter: 'Entrée ↵', '?': '?' };

    function keyName(key) {
        return KEY_NAMES[key] || key.toUpperCase();
    }

    // 'ctrl+c' → « Ctrl + C »
    function label(combo) {
        return combo.split('+').map(keyName).join(' + ');
    }

    // Touche appuyée → texte comme 'ctrl+c', 'delete', 'enter', 'a'. Mac : Cmd compte comme Ctrl.
    function comboOf(e) {
        if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock'].includes(e.key)) return null;
        // AltGr (Ctrl + Alt) sert à taper @, # … : ce n'est pas un raccourci
        if (e.altKey) return null;
        const ctrl = e.ctrlKey || e.metaKey;
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
        return (ctrl ? 'ctrl+' : '') + key;
    }

    // Dessin de souris (repris de mouse-clic-game) pour les étapes où il faut cliquer
    function mouseSvg() {
        return `<svg class="mouse-svg" viewBox="12 0 60 84">
            <path class="part" d="M15 36 V54 A27 27 0 0 0 69 54 V36 Z"/>
            <path class="part active" d="M15 36 V30 A27 27 0 0 1 42 3 V36 Z"/>
            <path class="part" d="M69 36 V30 A27 27 0 0 0 42 3 V36 Z"/>
            <rect class="part" x="37" y="10" width="10" height="20" rx="5"/>
        </svg>`;
    }

    // Dessin des touches à utiliser, en vert.
    // spec : 'ctrl+c', 'ctrl+c/v' (Ctrl + C, puis V), 'delete', 'enter', 'type' (écrire au clavier),
    //        'mouse' (cliquer), '?' (sans aide)
    function keysHtml(spec) {
        if (spec === 'mouse') return `<span class="keys">${mouseSvg()}</span>`;
        if (spec === 'drag') return `<span class="keys">${mouseSvg()}<span class="plus">cliquer-glisser ↔</span></span>`;
        if (spec === 'type') return '<span class="keys"><kbd class="key active wide">abc</kbd><span class="plus">puis</span><kbd class="key active wide">Entrée ↵</kbd></span>';
        const parts = spec.split('+');
        const html = parts.map((part) => part.split('/')
            .map((k) => `<kbd class="key active${keyName(k).length > 2 ? ' wide' : ''}">${keyName(k)}</kbd>`)
            .join('<span class="plus">/</span>'));
        return `<span class="keys">${html.join('<span class="plus">+</span>')}</span>`;
    }

    // Touches de la consigne. real : touche attendue, gardée pour les tests quand l'aide est cachée.
    function setHint(spec, real) {
        keysHint.innerHTML = spec ? keysHtml(spec) : '';
        keysHint.dataset.hint = real || spec || '';
    }

    function starsText(count) {
        return '★'.repeat(count) + '☆'.repeat(3 - count);
    }

    function setInstruction(text) {
        instructionElement.textContent = text;
        setFeedback('');
    }

    // Commentaire sous l'énoncé : 'good' (vert), 'bad' (rouge) ou 'info' (conseil, gris foncé)
    function setFeedback(text, kind = 'info') {
        feedbackElement.textContent = text;
        feedbackElement.className = 'feedback ' + kind;
    }

    function updateStats() {
        scoreElement.textContent = freeMode
            ? `Réussites : ${freeMode.total} · Série : ${freeMode.streak} · Record : ${getSetting('freeRecord') || 0}`
            : `Réussites : ${round} / ${level.rounds}`;
        errorsElement.textContent = `Erreurs : ${errors}`;
    }

    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const rest = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${rest.toString().padStart(2, '0')}`;
    }

    // ---------- Menu ----------

    function medal(activity, earned) {
        return `<span class="medal${earned ? ' earned' : ''}"><span class="medal-key">${activity.key}</span></span>`;
    }

    function renderBadges() {
        const earned = activities.filter(hasBadge).length;
        const medals = activities.map((a) => {
            const title = hasBadge(a) ? `Badge « ${a.badge} »` : `Badge « ${a.badge} » : réussissez le niveau 3 de « ${a.title} » avec ★★`;
            return `<span title="${title}">${medal(a, hasBadge(a))}</span>`;
        }).join('');
        const free = isFreeUnlocked();
        badgesElement.innerHTML = `<span class="badges-title">🏅 Mes badges : ${earned} / ${activities.length}</span>
            <span class="medals">${medals}</span>`
            + (allBadges() ? '<span class="diploma">🎓 Bravo, vous maîtrisez les raccourcis !</span>' : '')
            + (free ? '<button class="free-button" id="freeButton" title="Des exercices tirés au hasard, sans fin">🎲 Mode libre</button>' : '');
        if (free) document.getElementById('freeButton').addEventListener('click', startFreeMode);
    }

    function makeCard(activity, index) {
        const card = document.createElement('div');
        card.className = 'card';
        const step = `<span class="step">Étape ${index + 1}</span>`;
        const badge = hasBadge(activity) ? `<span class="card-badge" title="Badge « ${activity.badge} »">🏅</span>` : '';
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        const recommended = recommendedLevel(activity);
        const levelButtons = activity.levels.map((_, i) => {
            const n = i + 1;
            if (!isUnlocked(activity, n)) {
                return `<button class="level" disabled title="Gagnez ★★ au niveau ${n - 1} pour débloquer">🔒<span>Niv. ${n}</span></button>`;
            }
            const count = getStars(activity.id, n);
            return `<button class="level${n === recommended ? ' current' : ''}" data-level="${n}">
                <span>Niv. ${n}</span><span class="stars">${count ? starsText(count).replace(/★/g, '<b>★</b>') : '☆☆☆'}</span></button>`;
        }).join('');
        card.innerHTML = `${step}${badge}<span class="card-keys">${keysHtml(activity.hint)}</span>
            <span class="card-title">${activity.title}</span>
            <span class="card-text">${activity.text}</span>
            <span class="levels">${levelButtons}</span>`;
        card.addEventListener('click', (e) => {
            const button = e.target.closest('.level');
            if (button && button.disabled) return;
            startActivity(activity, button ? Number(button.dataset.level) : recommended);
        });
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target === card) startActivity(activity, recommended);
        });
        return card;
    }

    // Le chemin serpente : 6 étapes par ligne, une ligne sur deux de droite à gauche
    function renderMenu() {
        const PER_ROW = 6;
        renderBadges();
        cards.innerHTML = '';
        for (let start = 0; start < activities.length; start += PER_ROW) {
            const rowIndex = start / PER_ROW;
            const row = document.createElement('div');
            row.className = 'path-row' + (rowIndex % 2 ? ' reverse' : '');
            activities.slice(start, start + PER_ROW).forEach((activity, i) => {
                const index = start + i;
                if (i > 0) {
                    const link = document.createElement('div');
                    link.className = 'connector' + (isPassed(activities[index - 1]) ? ' done' : '');
                    row.appendChild(link);
                }
                row.appendChild(makeCard(activity, index));
            });
            cards.appendChild(row);
            const last = start + PER_ROW - 1;
            if (last < activities.length - 1) {
                const turn = document.createElement('div');
                turn.className = 'turn' + (rowIndex % 2 ? ' left' : '') + (isPassed(activities[last]) ? ' done' : '');
                cards.appendChild(turn);
            }
        }
    }

    function showMenu() {
        stopActivity();
        freeMode = null;
        resultModal.style.display = 'none';
        game.classList.add('hidden');
        menu.classList.remove('hidden');
        renderMenu();
    }

    // ---------- Déroulement d'une partie ----------

    function prepareScreen() {
        resultModal.style.display = 'none';
        menu.classList.add('hidden');
        game.classList.remove('hidden');
        // Un bouton resté sélectionné réagirait à la touche Entrée
        if (document.activeElement) document.activeElement.blur();
    }

    function startTimer() {
        startTime = Date.now();
        timerElement.textContent = 'Temps : 00:00';
        timerInterval = setInterval(() => {
            timerElement.textContent = 'Temps : ' + formatTime(Math.floor((Date.now() - startTime) / 1000));
        }, 1000);
    }

    function startActivity(activity, number = 1) {
        stopActivity();
        freeMode = null;
        current = activity;
        level = Object.assign({ number }, activity.levels[number - 1]);
        round = 0;
        errors = 0;
        prepareScreen();
        gameTitle.textContent = `${activity.title} · Niveau ${number}`;
        levelText.textContent = level.name;
        board.innerHTML = '';
        markBoard();
        updateStats();
        // Première visite de l'atelier : on montre d'abord la démonstration
        const seen = getSetting('demosSeen') || {};
        if (!isTest && !seen[activity.id]) {
            showDemo(() => startActivity(activity, number));
            return;
        }
        startTimer();
        activity.start(api, level);
    }

    function markBoard() {
        board.dataset.activity = current.id;
        board.dataset.level = level.number;
    }

    // ---------- Mode libre ----------

    function startFreeMode() {
        stopActivity();
        freeMode = { total: 0, streak: 0 };
        errors = 0;
        prepareScreen();
        gameTitle.textContent = '🎲 Mode libre';
        startTimer();
        nextFreeExercise();
    }

    function nextFreeExercise() {
        const pool = activities.filter((a) => a !== current || activities.length === 1);
        const activity = pool[randomInt(pool.length)];
        playFreeExercise(activity, 1 + randomInt(activity.levels.length));
    }

    function playFreeExercise(activity, number) {
        stopExercise();
        current = activity;
        level = Object.assign({ number }, activity.levels[number - 1], { rounds: 1 });
        round = 0;
        levelText.textContent = `Exercice tiré au hasard : ${activity.title}, niveau ${number}`;
        board.innerHTML = '';
        markBoard();
        updateStats();
        activity.start(api, level);
    }

    function showDemo(onDone) {
        if (freeMode) {
            stopExercise();
        } else {
            stopActivity();
            timerElement.textContent = 'Temps : 00:00';
        }
        const activity = current;
        KeyDemo.play(activity, () => {
            const seen = getSetting('demosSeen') || {};
            seen[activity.id] = true;
            setSetting('demosSeen', seen);
            onDone();
        });
    }

    function stopExercise() {
        runId++;
        keyHandler = null;
        cleanups.forEach((fn) => fn());
        cleanups = [];
    }

    function stopActivity() {
        stopExercise();
        clearInterval(timerInterval);
    }

    function success(next, delay = 700) {
        round++;
        if (freeMode) {
            freeMode.total++;
            freeMode.streak++;
            if (freeMode.streak > (getSetting('freeRecord') || 0)) setSetting('freeRecord', freeMode.streak);
            updateStats();
            later(round >= level.rounds ? nextFreeExercise : next, delay);
            return;
        }
        updateStats();
        later(round >= level.rounds ? endActivity : next, delay);
    }

    function error() {
        errors++;
        if (freeMode) freeMode.streak = 0;
        updateStats();
    }

    function endActivity() {
        const seconds = Math.floor((Date.now() - startTime) / 1000);
        stopActivity();
        const stars = errors <= 1 ? 3 : errors <= 4 ? 2 : 1;
        const hasNext = level.number < current.levels.length;
        const wasLocked = hasNext && !isUnlocked(current, level.number + 1);
        const nextActivity = activities[activities.indexOf(current) + 1];
        const hadBadge = hasBadge(current);
        const hadAllBadges = allBadges();
        const hadFree = isFreeUnlocked();
        saveStars(current.id, level.number, stars);
        const nextOpen = hasNext && isUnlocked(current, level.number + 1);
        const suggestNextActivity = Boolean(nextActivity) && !nextOpen;

        if (stars === 3) {
            resultMessageElement.innerHTML = `🤩 Bravo ! 🤩<br>${starsText(3)}`;
        } else if (stars === 2) {
            resultMessageElement.innerHTML = `👍 Très bien ! 👍<br>${starsText(2)}`;
        } else {
            resultMessageElement.innerHTML = `😌 Bon début ! 😌<br>${starsText(1)}`;
        }
        let detail = `${level.rounds} réussites en ${formatTime(seconds)}, avec ${errors} erreur${errors > 1 ? 's' : ''}.`;
        if (wasLocked && nextOpen) {
            detail += `<br><strong>🔓 Niveau ${level.number + 1} débloqué !</strong>`;
        } else if (hasNext && !nextOpen) {
            detail += `<br>Gagnez ★★ pour débloquer le niveau ${level.number + 1}.`;
        } else if (stars < 3) {
            detail += '<br>Rejouez pour gagner plus d’étoiles.';
        }
        if (!hadBadge && hasBadge(current)) {
            detail += `<div class="new-badge">${medal(current, true)}
                <span>Nouveau badge :<br><strong>« ${current.badge} »</strong></span></div>`;
        }
        if (!hadAllBadges && allBadges()) {
            detail += '<div class="diploma">🎓 Tous les badges ! Bravo, vous maîtrisez les raccourcis clavier !</div>';
        }
        if (!hadFree && isFreeUnlocked()) {
            detail += '<div class="diploma">🎲 Tous les niveaux sont terminés : le mode libre est débloqué, dans le menu !</div>';
        }
        resultDetailElement.innerHTML = detail;
        nextLevelButton.classList.toggle('hidden', !nextOpen);
        nextActivityButton.classList.toggle('hidden', !suggestNextActivity);
        nextActivityButton.textContent = suggestNextActivity ? `Atelier suivant : ${nextActivity.title} →` : '';
        nextActivityButton.onclick = () => startActivity(nextActivity, 1);
        resultModal.style.display = 'block';
    }

    // Toutes les touches passent par ici pendant une partie.
    // Les raccourcis Ctrl + … sont bloqués pour le navigateur : c'est le jeu qui y répond.
    document.addEventListener('keydown', (e) => {
        if (game.classList.contains('hidden')) return;
        if (resultModal.style.display === 'block' || demoModal.style.display === 'block') return;
        const combo = comboOf(e);
        if (!combo) return;
        if (combo.startsWith('ctrl+')) e.preventDefault();
        if (e.repeat) return;
        if (keyHandler) keyHandler(combo, e);
    });

    // Ce que chaque atelier reçoit dans start(api, level)
    const api = {
        board,
        later,
        randomInt,
        shuffle,
        label,
        setHint,
        setInstruction,
        setFeedback,
        success,
        error,
        getSetting,
        get round() { return round; },
        onKeys(fn) { keyHandler = fn; },
        onCleanup(fn) { cleanups.push(fn); }
    };

    // ---------- Boutons ----------

    document.getElementById('backButton').addEventListener('click', showMenu);
    document.getElementById('menuButton').addEventListener('click', showMenu);
    document.getElementById('replayButton').addEventListener('click', () => startActivity(current, level.number));
    nextLevelButton.addEventListener('click', () => startActivity(current, level.number + 1));
    document.getElementById('demoButton').addEventListener('click', (e) => {
        e.currentTarget.blur();
        const number = level.number;
        const activity = current;
        showDemo(() => (freeMode ? playFreeExercise(activity, number) : startActivity(activity, number)));
    });
    document.getElementById('resetProgress').addEventListener('click', () => {
        if (!confirm('Effacer toutes les étoiles gagnées ?')) return;
        try {
            localStorage.removeItem(STARS_KEY);
            localStorage.removeItem(SETTINGS_KEY);
        } catch (e) { /* rien à effacer */ }
        renderMenu();
    });

    return {
        isTest,
        speed,
        activities,
        keysHtml,
        keyName,
        label,
        startActivity,
        startFreeMode,
        isFreeUnlocked,
        showMenu,
        resetProgress() {
            try {
                localStorage.removeItem(STARS_KEY);
                localStorage.removeItem(SETTINGS_KEY);
            } catch (e) { /* rien à effacer */ }
        },
        // activity : { id, order, title, text, hint, key, badge, levels: [{ name, rounds, ... }], start(api, level) }
        register(activity) {
            activities.push(activity);
            activities.sort((a, b) => a.order - b.order);
        },
        start() {
            renderMenu();
        }
    };
})();
