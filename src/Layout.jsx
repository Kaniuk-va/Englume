import lightLogo from '../assets/images/logo-light.svg';
import darkLogo from '../assets/images/logo-dark.svg';
import icon from '../assets/images/favicon.svg';
import { challenges } from './challenges/catalog';

function ChallengeTitle({ challenge }) {
    const index = challenges.findIndex((item) => item.id === challenge.id);

    return (
        <div className="challenge-title">
            <h1 id="workspace-title">{challenge.name}</h1>
            {[-1, 1].map((step) => {
                const target = challenges[index + step];
                const label = step < 0 ? 'Previous challenge' : 'Next challenge';
                return (
                    <a
                        key={step}
                        href={target ? '#challenges/' + target.id : undefined}
                        aria-disabled={!target}
                        aria-label={label}
                        title={target ? label + ' · ' + target.name : label}
                    >
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <path d={step < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
                        </svg>
                    </a>
                );
            })}
        </div>
    );
}

export function Header({ page, challenge, dark, toggleTheme }) {
    const label = dark ? 'Switch to light theme' : 'Switch to dark theme';

    return (
        <header className="top">
            <div className="bar shell">
                <a className="logo" href="#home" aria-label="Englume home">
                    <img
                        className="light-logo"
                        width="365"
                        height="96"
                        src={lightLogo}
                        alt="Englume"
                    />
                    <img
                        className="dark-logo"
                        width="365"
                        height="96"
                        src={darkLogo}
                        alt="Englume"
                    />
                </a>
                {challenge && <ChallengeTitle challenge={challenge} />}
                <nav aria-label="Main">
                    <a
                        href="#challenges"
                        data-nav="challenges"
                        aria-current={page === 'challenges' && !challenge ? 'page' : undefined}
                    >
                        Challenges
                    </a>
                    <a
                        href="#tracks"
                        data-nav="tracks"
                        aria-current={page === 'tracks' ? 'page' : undefined}
                    >
                        Tracks
                    </a>
                </nav>
                <div className="tools">
                    <button
                        className="tool"
                        id="theme"
                        type="button"
                        aria-label={label}
                        title={label}
                        onClick={toggleTheme}
                    >
                        <svg viewBox="0 0 24 24" className="line light-logo" aria-hidden="true">
                            <path d="M21 14A9.3 9.3 0 0 1 10 3 9.2 9.2 0 1 0 21 14Z" />
                        </svg>
                        <svg viewBox="0 0 24 24" className="line dark-logo" aria-hidden="true">
                            <circle cx="12" cy="12" r="4" />
                            <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
                        </svg>
                    </button>

                    <a
                        href="#account"
                        className="account"
                        aria-label="Account"
                        data-nav="account"
                        aria-current={page === 'account' ? 'page' : undefined}
                    >
                        <span>
                            <svg aria-hidden="true" className="line" viewBox="0 0 24 24">
                                <circle cx="12" cy="8" r="4" />
                                <path d="M4.5 20v-1c0-2.6 2.3-4.5 5.2-4.5h4.6c2.9 0 5.2 1.9 5.2 4.5v1" />
                            </svg>
                        </span>
                    </a>
                </div>
            </div>
        </header>
    );
}

export function Footer({ page }) {
    return (
        <footer id="foot" className="bottom shell">
            <a href="#home">
                <img src={icon} alt="" />
                Englume
            </a>
            <div>
                <a
                    href="#challenges"
                    data-nav="challenges"
                    aria-current={page === 'challenges' ? 'page' : undefined}
                >
                    Challenges
                </a>
                <a
                    href="#tracks"
                    data-nav="tracks"
                    aria-current={page === 'tracks' ? 'page' : undefined}
                >
                    Tracks
                </a>
            </div>
        </footer>
    );
}
