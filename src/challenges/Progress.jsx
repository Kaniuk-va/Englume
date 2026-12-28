import { challenges, difficultyLevels } from './catalog';

function percentage(count, total) {
    return total ? (100 * count) / total + '%' : '0%';
}

export default function Progress({ solvedIds }) {
    const solved = challenges.filter((task) => solvedIds.has(task.id));
    return (
        <aside className="totals">
            <h2>Your progress</h2>
            <div
                className="meter"
                id="meter"
                style={{ '--pct': percentage(solved.length, challenges.length) }}
            >
                <div>
                    <strong>
                        <span id="solvedCount">{solved.length}</span>
                        <small>
                            {' '}
                            / <span id="challengeCount">{challenges.length}</span>
                        </small>
                    </strong>
                    <span>Solved</span>
                </div>
            </div>
            <div id="progressBars">
                {difficultyLevels.map((level, index) => {
                    const group = challenges.filter((task) => task.difficulty === level);
                    const count = group.filter((task) => solvedIds.has(task.id)).length;
                    return (
                        <div key={level} className={'l' + index}>
                            <div className="bar-text">
                                <b>{level}</b>
                                <span>
                                    {count} / {group.length}
                                </span>
                            </div>
                            <div className="rail">
                                <i style={{ width: percentage(count, group.length) }} />
                            </div>
                        </div>
                    );
                })}
            </div>
        </aside>
    );
}
