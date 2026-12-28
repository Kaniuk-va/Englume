import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { footprint, pitch, position } from './model';

function boundsOf(circuit) {
    const points = circuit.wires.flatMap(({ from, to }) => [from, to]).filter((end) => !end.id);
    for (const part of circuit.components) {
        const { halfWidth, halfHeight } = footprint(part);
        points.push(
            { x: part.x - halfWidth, y: part.y - halfHeight },
            { x: part.x + halfWidth, y: part.y + halfHeight },
        );
    }
    if (!points.length) return { x: 0, y: 0, width: 480, height: 360 };
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    return {
        ...position({ x: (left + right) / 2, y: (top + bottom) / 2 }),
        width: (right - left + 5) * pitch,
        height: (bottom - top + 5) * pitch,
    };
}

function scaleView(view, factor, dx = 0, dy = 0) {
    const zoom = Math.min(5, Math.max(0.05, view.zoom * factor));
    const offset = 1 / view.zoom - 1 / zoom;
    return { zoom, x: view.x + dx * offset, y: view.y + dy * offset };
}

export default function useViewport(circuit) {
    const canvas = useRef(null);
    const [size, setSize] = useState({ width: 480, height: 360 });
    const [bounds, setBounds] = useState(() => boundsOf(circuit));
    const [manual, setManual] = useState(null);
    const zoom = Math.min(1.75, size.width / bounds.width, size.height / bounds.height);
    const view = manual ?? { x: bounds.x, y: bounds.y, zoom };

    useLayoutEffect(() => {
        const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
        observer.observe(canvas.current);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const svg = canvas.current;
        function wheel(event) {
            event.preventDefault();
            const rect = svg.getBoundingClientRect();
            const dx = event.clientX - rect.left - rect.width / 2;
            const dy = event.clientY - rect.top - rect.height / 2;
            const delta = event.deltaY * (event.deltaMode ? 16 : 1);
            const factor = Math.exp(-Math.max(-200, Math.min(delta, 200)) * 0.002);
            setManual((current) => scaleView(current ?? view, factor, dx, dy));
        }
        svg.addEventListener('wheel', wheel, { passive: false });
        return () => svg.removeEventListener('wheel', wheel);
    }, [view]);

    function fit() {
        setBounds(boundsOf(circuit));
        setManual(null);
    }

    const width = size.width / view.zoom;
    const height = size.height / view.zoom;
    const left = view.x - width / 2;
    const top = view.y - height / 2;

    return {
        canvas,
        view,
        fit,
        setView: setManual,
        zoomBy: (factor) => setManual(scaleView(view, factor)),
        viewBox: [left, top, width, height].join(' '),
        background: { x: left, y: top, width, height },
    };
}
