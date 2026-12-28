import { difficultyLevels } from './catalog';

const topics = [
    { name: '', icon: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' },
    { name: 'Embedded C', icon: 'M8 5l-6 7 6 7M16 5l6 7-6 7M14 3l-4 18' },
    { name: 'Electronics', icon: 'M2 12h4l3-8 6 16 3-8h4' },
    {
        name: 'Combined systems',
        icon: 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3',
    },
];

export default function Filters({ filters, onChange, onReset }) {
    return (
        <>
            <div id="topics" className="topics" role="group" aria-label="Topics">
                {topics.map(({ name, icon }) => (
                    <button
                        key={name}
                        type="button"
                        data-topic={name}
                        aria-pressed={filters.topic === name}
                        onClick={() => onChange('topic', name)}
                    >
                        <svg className="line" aria-hidden="true" viewBox="0 0 24 24">
                            <path d={icon} />
                        </svg>
                        {name || 'All topics'}
                    </button>
                ))}
            </div>
            <div className="refine">
                <label className="query">
                    <svg className="line" aria-hidden="true" viewBox="0 0 24 24">
                        <circle cx="10" cy="10" r="7" />
                        <path d="M15 15l6 6" />
                    </svg>
                    <input
                        id="q"
                        value={filters.search}
                        onChange={(event) => onChange('search', event.target.value)}
                        type="search"
                        autoComplete="off"
                        aria-label="Search challenges"
                        placeholder="Search challenges"
                    />
                </label>
                <select
                    id="level"
                    value={filters.difficulty}
                    onChange={(event) => onChange('difficulty', event.target.value)}
                    aria-label="Difficulty"
                >
                    <option value="">Difficulty</option>
                    {difficultyLevels.map((level) => (
                        <option key={level}>{level}</option>
                    ))}
                </select>
                <select
                    id="kind"
                    value={filters.type}
                    onChange={(event) => onChange('type', event.target.value)}
                    aria-label="Task type"
                >
                    <option value="">Type</option>
                    <option>Design</option>
                    <option>Debug</option>
                    <option>Fix</option>
                    <option>Research</option>
                </select>
                <select
                    id="progressFilter"
                    value={filters.status}
                    onChange={(event) => onChange('status', event.target.value)}
                    aria-label="Progress"
                >
                    <option value="">Status</option>
                    <option value="solved">Solved</option>
                    <option value="unsolved">Unsolved</option>
                </select>
                <button id="clear" onClick={onReset}>
                    Reset
                </button>
            </div>
        </>
    );
}
