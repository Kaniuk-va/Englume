'use strict';

// Apply the theme before the first paint.
function restoreTheme() {
    try {
        const theme = localStorage.getItem('englume.theme');
        const darkMode = theme
            ? theme === 'dark'
            : JSON.parse(localStorage.getItem('englume.design.v2'))?.theme;
        if (darkMode) document.documentElement.dataset.theme = 'dark';
    } catch {
        // Use the default theme if browser storage is unavailable.
    }
}
restoreTheme();
