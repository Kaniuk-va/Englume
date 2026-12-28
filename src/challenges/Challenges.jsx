import { useState } from 'react';
import { difficultyLevels } from './catalog';
import { visibleChallenges, loadSolvedIds } from './filter';
import Filters from './Filters';
import Progress from './Progress';

const defaultFilters = {
    topic: '',
    search: '',
    difficulty: '',
    type: '',
    status: '',
    sortDirection: 0,
};
const arrows = { 0: '↕', 1: '↑', '-1': '↓' };

function ChallengeRow({ challenge, solved }) {
    const { id, name, topic, type, difficulty } = challenge;
    return (
        <a className="task-line" href={'#challenges/' + id}>
            <span
                className={solved ? 'done-dot solved' : 'done-dot'}
                role="img"
                aria-label={solved ? 'Solved' : 'Unsolved'}
            >
                <svg className="line" aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M5 12l5 5 9-10" />
                </svg>
            </span>
            <div className="task-name">
                <span>{id}.</span> {name}
                <small>
                    {topic} · {type}
                </small>
            </div>
            <div className="subject">{topic}</div>
            <div className="job">{type}</div>
            <div className={'level l' + difficultyLevels.indexOf(difficulty)}>{difficulty}</div>
        </a>
    );
}

export default function Challenges({ active }) {
    const [filters, setFilters] = useState(defaultFilters);
    const [solvedIds] = useState(loadSolvedIds);
    const results = visibleChallenges(filters, solvedIds);

    function updateFilter(key, value) {
        setFilters((previous) => ({ ...previous, [key]: value }));
    }

    function resetFilters() {
        setFilters(defaultFilters);
    }

    function toggleSort() {
        const nextDirection = { 0: 1, 1: -1, '-1': 0 };
        updateFilter('sortDirection', nextDirection[filters.sortDirection]);
    }

    return (
        <main id="challenges" className="browse shell" hidden={!active}>
            <div className="browse-head">
                <div>
                    <h1 id="catalogTitle">Challenges</h1>
                    <p>Filter by topic or difficulty.</p>
                </div>
            </div>
            <div className="catalog-layout">
                <section aria-label="Challenge list" className="listbox">
                    <Filters filters={filters} onChange={updateFilter} onReset={resetFilters} />
                    <div className="task-line listhead">
                        <span id="matches" aria-live="polite">
                            {results.length} {results.length === 1 ? 'challenge' : 'challenges'}
                        </span>
                        <span className="subject">Topic</span>
                        <span className="job">Type</span>
                        <button id="diffSort" title="Sort by difficulty" onClick={toggleSort}>
                            Difficulty {arrows[filters.sortDirection]}
                        </button>
                    </div>
                    <div id="taskRows">
                        {results.map((task) => (
                            <ChallengeRow
                                key={task.id}
                                challenge={task}
                                solved={solvedIds.has(task.id)}
                            />
                        ))}
                    </div>
                    {results.length === 0 && (
                        <div id="emptyTasks" className="no-results">
                            No matching challenges.{' '}
                            <button id="clearEmpty" onClick={resetFilters}>
                                Clear filters
                            </button>
                        </div>
                    )}
                </section>
                <Progress solvedIds={solvedIds} />
            </div>
        </main>
    );
}
