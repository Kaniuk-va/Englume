import { useState, useEffect, useLayoutEffect } from 'react';
import { Header, Footer } from './Layout';
import Home from './home/Home';
import Challenges from './challenges/Challenges';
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
    const { page, slug } = route;

    useEffect(() => {
        function navigate() {
            setRoute(readRoute());
        }
        window.addEventListener('hashchange', navigate);
        return () => window.removeEventListener('hashchange', navigate);
    }, []);

    useLayoutEffect(() => {
        document.title = 'Englume · ' + titles[page];
        window.scrollTo(0, 0);
        if (page === 'tracks' && slug && window.matchMedia('(max-width:680px)').matches) {
            document.getElementById('course-' + slug)?.scrollIntoView({ block: 'center' });
        }
    }, [route]);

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
        <div onClick={handleCurrentLink}>
            <Header page={page} />
            <Home active={page === 'home'} />
            <Challenges active={page === 'challenges'} />
            {page === 'tracks' && <Tracks selected={slug} />}
            {page === 'account' ? (
                <main id="account" className="blank" aria-label="Account" />
            ) : (
                <Footer page={page} />
            )}
        </div>
    );
}
