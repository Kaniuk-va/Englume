import { challenges, difficultyLevels } from './catalog';

export function loadSolvedIds() {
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

export function visibleChallenges(filters, solvedIds) {
    const { topic: selectedTopic, difficulty, type, status, sortDirection } = filters;
    const query = filters.search.trim().toLowerCase();
    const results = challenges.filter((challenge) => {
        if (selectedTopic && challenge.topic !== selectedTopic) return false;
        if (difficulty && challenge.difficulty !== difficulty) return false;
        if (type && challenge.type !== type) return false;
        if (status && solvedIds.has(challenge.id) !== (status === 'solved')) return false;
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
