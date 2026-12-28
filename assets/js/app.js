'use strict';

const pageTitles = {
    home: 'Embedded C & Electronics',
    challenges: 'Challenges',
    tracks: 'Tracks',
    account: 'Account',
};

function initializeThemeButton() {
    const button = byId('theme');
    const root = document.documentElement;
    function updateLabel() {
        const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        button.title = 'Switch to ' + nextTheme + ' theme';
        button.setAttribute('aria-label', button.title);
    }
    button.addEventListener('click', () => {
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try {
            localStorage.setItem('englume.theme', root.dataset.theme);
        } catch {
            // The current theme still works when storage is disabled.
        }
        updateLabel();
    });
    updateLabel();
}

function showPage(page) {
    for (const name of Object.keys(pageTitles)) {
        byId(name).hidden = name !== page;
    }
    for (const link of document.querySelectorAll('[data-nav]')) {
        if (link.dataset.nav === page) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    }
    byId('foot').hidden = page === 'account';
    document.title = 'Englume · ' + pageTitles[page];
}

function selectCourse(slug) {
    for (const card of document.querySelectorAll('.course-card')) {
        const selected = Boolean(slug) && card.id === 'course-' + slug;
        card.classList.toggle('selected', selected);
        if (selected && window.matchMedia('(max-width:680px)').matches) {
            card.scrollIntoView({ block: 'center' });
        }
    }
}

function initializeNavigation(syncAnimations) {
    function renderRoute() {
        const [route, slug] = location.hash.slice(1).split('/');
        const page = Object.prototype.hasOwnProperty.call(pageTitles, route) ? route : 'home';
        showPage(page);
        syncAnimations();
        window.scrollTo(0, 0);
        selectCourse(page === 'tracks' ? slug : null);
    }

    window.addEventListener('hashchange', renderRoute);
    // Clicking the current link does not trigger hashchange.
    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (link && link.hash === location.hash) {
            event.preventDefault();
            renderRoute();
        }
    });
    renderRoute();
}

initializeThemeButton();
initializeLibrary();
initializeNavigation(initializeAnimations());
