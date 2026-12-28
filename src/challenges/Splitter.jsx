import { useRef } from 'react';

const minSize = 20;

export default function Splitter({ label, value, onChange, vertical = false, maxSize = 80 }) {
    const drag = useRef(null);

    function resize(next) {
        onChange(Math.max(minSize, Math.min(maxSize, next)));
    }

    function startResize(event) {
        if (event.button !== 0 || !event.isPrimary) return;
        const divider = event.currentTarget;
        const first = divider.previousElementSibling.getBoundingClientRect();
        const second = divider.nextElementSibling.getBoundingClientRect();
        drag.current = {
            axis: vertical ? 'clientX' : 'clientY',
            start: vertical ? event.clientX : event.clientY,
            size: vertical ? first.width + second.width : first.height + second.height,
            value,
        };
        divider.setPointerCapture(event.pointerId);
    }

    function handleMove(event) {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const { axis, start, size, value } = drag.current;
        resize(value + ((event[axis] - start) / size) * 100);
    }

    function handleKey(event) {
        const steps = { ArrowLeft: -5, ArrowUp: -5, ArrowRight: 5, ArrowDown: 5 };
        if (!steps[event.key]) return;
        event.preventDefault();
        resize(value + steps[event.key]);
    }

    return (
        <div
            className="workspace-splitter"
            role="separator"
            aria-orientation={vertical ? 'vertical' : 'horizontal'}
            tabIndex={0}
            aria-label={label}
            aria-valuemin={minSize}
            aria-valuemax={maxSize}
            aria-valuenow={Math.round(value)}
            onPointerDown={startResize}
            onPointerMove={handleMove}
            onKeyDown={handleKey}
        />
    );
}
