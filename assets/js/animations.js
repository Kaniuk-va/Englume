'use strict';
function initializeAnimations() {
    const restingFrameMs = 4050;
    const cycleDurationMs = 6710;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const drawings = [
        {
            figure: byId('board'),
            control: byId('motion'),
            name: 'microcontroller',
            paused: reducedMotion.matches,
        },
        {
            figure: byId('bench'),
            control: byId('benchMotion'),
            name: 'oscilloscope',
            paused: reducedMotion.matches,
        },
        {
            figure: byId('phone'),
            control: byId('phoneMotion'),
            name: 'phone',
            paused: reducedMotion.matches,
        },
    ];
    const board = drawings[0];
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const setOpacity = (id, v) => byId(id).setAttribute('opacity', v.toFixed(3));
    const pathPulse = (id, amount, phase) => {
        setOpacity(id, amount);
        if (amount > 0)
            byId(id + 'Flow').setAttribute('stroke-dashoffset', (-phase % 39).toFixed(2));
    };
    let phaseMs = restingFrameMs,
        frameId = 0,
        previousFrameTime = null,
        boardVisible = true;

    function updateBoard(ms) {
        const signalStrength = (on, off, rise, fall) =>
            clamp((ms - on) / rise) * clamp((off - ms) / fall);
        const send = signalStrength(100, 1900, 185, 355);
        const cpu = signalStrength(740, 5990, 260, 460);
        const coreGlow = signalStrength(920, 2000, 200, 420);
        pathPulse('rail', 0.56 + 0.17 * cpu, ms * 0.072);
        pathPulse('inNet', 0.16 + 0.84 * send, ms * 0.14);
        setOpacity(
            'coreActive',
            0.07 + cpu * (0.64 + 0.15 * Math.sin(ms * 0.007)) + 0.14 * coreGlow,
        );
        setOpacity('callInput', send);
        setOpacity('callCPU', coreGlow);
        let lit = 0;
        for (let i = 0; i < 3; i++) {
            const start = 1440 + 740 * i;
            const drive = signalStrength(start, 6080 - i * 190, 230, 360);
            const light = signalStrength(start + 320, 6080 - i * 190, 185, 355);
            lit = Math.max(lit, light);
            pathPulse('out' + i, drive, (ms - start) * 0.116);
            pathPulse('return' + i, light * 0.88, (ms - start - 320) * 0.128);
            setOpacity('lamp' + i, 0.055 + light * 0.945);
        }
        setOpacity('callLED', lit);
    }

    function runBoard(t) {
        frameId = 0;
        if (!boardVisible || board.paused || document.hidden || byId('home').hidden) return;
        if (previousFrameTime === null || t - previousFrameTime >= 30) {
            if (previousFrameTime !== null)
                phaseMs = (phaseMs + Math.min(t - previousFrameTime, 90)) % cycleDurationMs;
            previousFrameTime = t;
            updateBoard(phaseMs);
        }
        frameId = requestAnimationFrame(runBoard);
    }

    function syncAnimations() {
        for (const item of drawings) {
            const label = (item.paused ? 'Play ' : 'Pause ') + item.name + ' animation';
            item.control.setAttribute('aria-label', label);
            item.control.title = label;
            item.figure.classList.toggle(
                'paused',
                item.paused || byId('home').hidden || document.hidden,
            );
        }
        if (frameId) cancelAnimationFrame(frameId);
        frameId = 0;
        previousFrameTime = null;
        if (boardVisible && !board.paused && !document.hidden && !byId('home').hidden)
            frameId = requestAnimationFrame(runBoard);
    }
    for (const item of drawings)
        item.control.onclick = () => {
            item.paused = !item.paused;
            syncAnimations();
        };

    reducedMotion.addEventListener?.('change', (e) => {
        for (const item of drawings) item.paused = e.matches;
        if (e.matches) {
            phaseMs = restingFrameMs;
            updateBoard(phaseMs);
        }
        syncAnimations();
    });
    document.addEventListener('visibilitychange', syncAnimations);
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((events) => {
            for (const e of events) {
                if (e.target === board.figure) boardVisible = e.isIntersecting;
                e.target.classList.toggle('offscreen', !e.isIntersecting);
            }
            syncAnimations();
        });
        drawings.forEach((item) => observer.observe(item.figure));
    }
    updateBoard(phaseMs);

    return syncAnimations;
}
