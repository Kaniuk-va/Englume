import { useState, useEffect, useLayoutEffect } from 'react';
import { Header, Footer } from './Layout';
import Home from './home/Home';
import Challenges from './challenges/Challenges';
import { challenges } from './challenges/catalog';
import Workspace from './challenges/Workspace';
import Tracks from './Tracks';

const titles = {
    home: 'Embedded C & Electronics',
    challenges: 'Challenges',
    tracks: 'Tracks',
    account: 'Account',
};

function readRoute() {
    const [name, slug] = window.location.hash.slice(1).split('/');
    return { page: Object.hasOwn(titles, name) ? name : 'home', slug };
}

export default function App() {
    const [route, setRoute] = useState(readRoute);
    const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
    const { page, slug } = route;
    const challenge = page === 'challenges'
        ? challenges.find((task) => String(task.id) === slug)
        : null;

    useEffect(() => {
        const theme = dark ? 'dark' : 'light';
        document.documentElement.dataset.theme = theme;
        try {
            localStorage.setItem('englume.theme', theme);
        } catch {
            // Theme switching still works when storage is disabled.
        }
    }, [dark]);

    useEffect(() => {
        function navigate() {
            setRoute(readRoute());
        }
        window.addEventListener('hashchange', navigate);
        return () => window.removeEventListener('hashchange', navigate);
    }, []);

    useLayoutEffect(() => {
        document.title = 'Englume · ' + (challenge?.name ?? titles[page]);
        window.scrollTo(0, 0);
        if (page === 'tracks' && slug && window.matchMedia('(max-width:680px)').matches) {
            document.getElementById('course-' + slug)?.scrollIntoView({ block: 'center' });
        }
    }, [route, challenge]);

    function handleCurrentLink(event) {
        const link = event.target.closest('a[href^="#"]');
        if (
            link &&
            link.hash === window.location.hash &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey
        ) {
            event.preventDefault();
            setRoute(readRoute());
        }
    }

    return (
        <div className={challenge ? 'workspace-page' : undefined} onClick={handleCurrentLink}>
            <Header
                page={page}
                challenge={challenge}
                dark={dark}
                toggleTheme={() => setDark((value) => !value)}
            />
            <Home active={page === 'home'} />
            <Challenges active={page === 'challenges' && !challenge} />
            {challenge && <Workspace key={challenge.id} challenge={challenge} dark={dark} />}
            {page === 'tracks' && <Tracks selected={slug} />}
            {page === 'account' && <main id="account" className="blank" aria-label="Account" />}
            {page !== 'account' && !challenge && <Footer page={page} />}
        </div>
    );
}
