import { useEffect, useRef, useState } from 'react';
import { useBoardAnimation } from './useBoardAnimation';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

export default function AnimatedFigure({ id, controlId, name, active, children }) {
    const figure = useRef(null);
    const [paused, setPaused] = useState(() => motionPreference.matches);
    const [visible, setVisible] = useState(true);
    const [tabHidden, setTabHidden] = useState(() => document.hidden);

    useEffect(() => {
        function updateVisibility() {
            setTabHidden(document.hidden);
        }
        function updateMotion(event) {
            setPaused(event.matches);
        }
        document.addEventListener('visibilitychange', updateVisibility);
        motionPreference.addEventListener('change', updateMotion);
        return () => {
            document.removeEventListener('visibilitychange', updateVisibility);
            motionPreference.removeEventListener('change', updateMotion);
        };
    }, []);

    useEffect(() => {
        if (!window.IntersectionObserver) return;
        const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
        observer.observe(figure.current);
        return () => observer.disconnect();
    }, []);

    const stopped = paused || !active || tabHidden;
    const label = (paused ? 'Play ' : 'Pause ') + name + ' animation';
    useBoardAnimation(figure, id === 'board', !stopped && visible, motionPreference.matches);
    return (
        <figure
            id={id}
            ref={figure}
            className={[stopped ? 'paused' : '', visible ? '' : 'offscreen'].join(' ').trim()}
        >
            {children}
            <button
                className="pause"
                id={controlId}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => setPaused((value) => !value)}
            >
                <svg className="line hold" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 5v14M16 5v14" />
                </svg>
                <svg className="line resume" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 4l13 8-13 8Z" />
                </svg>
            </button>
        </figure>
    );
}
