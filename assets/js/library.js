'use strict';

function initializeLibrary() {
    const search = byId('q');
    const difficulty = byId('level');
    const type = byId('kind');
    const status = byId('progressFilter');
    const sortButton = byId('diffSort');
    const topicButtons = byId('topics').querySelectorAll('button');
    const solvedIds = loadSolvedIds();
    let selectedTopic = '';
    let sortDirection = 0;

    function loadSolvedIds() {
        try {
            const progress = JSON.parse(localStorage.getItem('englume.library.v3'));
            if (progress) return new Set(progress.done);
            const legacyProgress = JSON.parse(localStorage.getItem('englume.precision.switch1'));
            if (legacyProgress?.win) return new Set([1]);
        } catch {
            // Storage may be unavailable or contain invalid JSON.
        }
        return new Set();
    }

    function visibleChallenges() {
        const query = search.value.trim().toLowerCase();
        const results = challenges.filter((challenge) => {
            if (selectedTopic && challenge.topic !== selectedTopic) return false;
            if (difficulty.value && challenge.difficulty !== difficulty.value) return false;
            if (type.value && challenge.type !== type.value) return false;
            if (status.value && solvedIds.has(challenge.id) !== (status.value === 'solved'))
                return false;
            const { id, name, topic, type: taskType, difficulty: level, tag } = challenge;
            return [id, name, taskType, tag, topic, level].join(' ').toLowerCase().includes(query);
        });

        if (sortDirection !== 0) {
            results.sort((first, second) => {
                const difference =
                    difficultyLevels.indexOf(first.difficulty) -
                    difficultyLevels.indexOf(second.difficulty);
                return difference * sortDirection || first.id - second.id;
            });
        }
        return results;
    }

    function renderProgress() {
        const solvedCount = challenges.filter((challenge) => solvedIds.has(challenge.id)).length;
        byId('solvedCount').textContent = solvedCount;
        byId('challengeCount').textContent = challenges.length;
        byId('meter').style.setProperty('--pct', percentage(solvedCount, challenges.length));
        const bars = byId('progressBars');
        bars.replaceChildren();
        difficultyLevels.forEach((level, index) => {
            const group = challenges.filter((challenge) => challenge.difficulty === level);
            const solved = group.filter((challenge) => solvedIds.has(challenge.id)).length;
            const bar = byId('progressTemplate').content.firstElementChild.cloneNode(true);
            bar.className = 'l' + index;
            bar.querySelector('b').textContent = level;
            bar.querySelector('span').textContent = solved + ' / ' + group.length;
            bar.querySelector('i').style.width = percentage(solved, group.length);
            bars.append(bar);
        });
    }

    function percentage(count, total) {
        return total ? (100 * count) / total + '%' : '0%';
    }

    function createRow(challenge) {
        const row = byId('challengeTemplate').content.firstElementChild.cloneNode(true);
        const solved = solvedIds.has(challenge.id);
        const indicator = row.querySelector('.done-dot');
        indicator.classList.toggle('solved', solved);
        indicator.setAttribute('aria-label', solved ? 'Solved' : 'Unsolved');
        row.querySelector('.task-name span').textContent = challenge.id + '.';
        row.querySelector('.task-name small').before(' ' + challenge.name);
        row.querySelector('.task-name small').textContent =
            challenge.topic + ' · ' + challenge.type;
        row.querySelector('.subject').textContent = challenge.topic;
        row.querySelector('.job').textContent = challenge.type;
        const level = row.querySelector('.level');
        level.textContent = challenge.difficulty;
        level.classList.add('l' + difficultyLevels.indexOf(challenge.difficulty));
        return row;
    }

    function renderList() {
        const results = visibleChallenges();
        for (const button of topicButtons) {
            button.setAttribute('aria-pressed', String(button.dataset.topic === selectedTopic));
        }
        const arrows = { 0: '↕', 1: '↑', '-1': '↓' };
        sortButton.textContent = 'Difficulty ' + arrows[sortDirection];
        byId('matches').textContent =
            results.length + (results.length === 1 ? ' challenge' : ' challenges');
        byId('taskRows').replaceChildren(...results.map(createRow));
        byId('emptyTasks').hidden = results.length !== 0;
    }

    function resetFilters() {
        selectedTopic = '';
        sortDirection = 0;
        for (const control of [search, difficulty, type, status]) control.value = '';
        renderList();
    }

    for (const button of topicButtons) {
        button.addEventListener('click', () => {
            selectedTopic = button.dataset.topic;
            renderList();
        });
    }
    search.addEventListener('input', renderList);
    for (const control of [difficulty, type, status])
        control.addEventListener('change', renderList);
    sortButton.addEventListener('click', () => {
        // Cycle through ascending, descending, and catalog order.
        sortDirection = sortDirection === 0 ? 1 : sortDirection === 1 ? -1 : 0;
        renderList();
    });
    byId('clear').addEventListener('click', resetFilters);
    byId('clearEmpty').addEventListener('click', resetFilters);
    renderProgress();
    renderList();
}
