import { useEffect, useState } from 'react';
import { colors, contacts, nextId, starterCircuit } from './model';

// Version 1 used conductive rows and columns. Keep those connections as explicit wires.
function migrateBoard({ components, wires }) {
    const strips = new Map();
    const points = contacts(components);
    for (const { from, to } of wires) {
        if (!from.id) points.push(from);
        if (!to.id) points.push(to);
    }

    const junctions = new Map();
    for (const point of points) {
        const { x, y } = point;
        const strip = y < 2 || y > 14 ? 'rail-' + y : (y < 8 ? 'top-' : 'bottom-') + x;
        if (!strips.has(strip)) strips.set(strip, new Map());
        const key = x + ',' + y;
        if (point.end) junctions.set(key, point.end);
        strips.get(strip).set(key, junctions.get(key) ?? point);
    }
    const terminal = (end) => (end.id ? end : (junctions.get(end.x + ',' + end.y) ?? end));
    const connections = wires.map((wire) => ({
        ...wire,
        from: terminal(wire.from),
        to: terminal(wire.to),
    }));
    for (const strip of strips.values()) {
        let previous;
        for (const end of strip.values()) {
            if (previous)
                connections.push({
                    id: nextId(connections, 'W'),
                    from: previous,
                    to: end,
                    color: colors[0],
                });
            previous = end;
        }
    }
    return { components, wires: connections };
}

function initialState(key, id) {
    try {
        const saved = sessionStorage.getItem(key);
        const draft = JSON.parse(saved ?? sessionStorage.getItem('englume.circuit.v1.' + id));
        if (!saved && id === 3 && draft) return migrateBoard(draft);
        if (id === 3 && JSON.stringify(draft) === JSON.stringify(starterCircuit(3, true)))
            return starterCircuit(3);
        if (draft && Array.isArray(draft.components) && Array.isArray(draft.wires)) return draft;
    } catch {
        // Storage is optional for the editor.
    }
    return starterCircuit(id);
}

export default function useCircuit(id) {
    const key = 'englume.circuit.v2.' + id;
    const [board, setBoard] = useState(true);
    const [history, setHistory] = useState(() => ({
        past: [],
        current: id === null ? null : initialState(key, id),
        future: [],
    }));
    const { current, past, future } = history;

    useEffect(() => {
        if (!current) return;
        try {
            sessionStorage.setItem(key, JSON.stringify(current));
        } catch {
            // Keep editing in memory when storage is unavailable.
        }
    }, [key, current]);

    function commit(next) {
        setHistory({ past: [...past.slice(-49), current], current: next, future: [] });
    }

    function undo() {
        if (!past.length) return;
        setHistory({
            past: past.slice(0, -1),
            current: past.at(-1),
            future: [current, ...future],
        });
    }

    function redo() {
        if (!future.length) return;
        setHistory({
            past: [...past, current],
            current: future[0],
            future: future.slice(1),
        });
    }

    return {
        circuit: current,
        board,
        setBoard,
        commit,
        undo,
        redo,
        canUndo: past.length > 0,
        canRedo: future.length > 0,
    };
}
