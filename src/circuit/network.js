import { parts, sockets } from './catalog.js';
import { contacts } from './model.js';

const key = (end) => (end.id ? end.id + ':' + end.pin : end.x + ',' + end.y);

// Wires and breadboard buses are ideal conductors. Each connected set is one node.
export function buildNetwork({ components, wires }) {
    const parent = new Map();
    function root(point) {
        let id = point;
        while (parent.has(id)) id = parent.get(id);
        if (id !== point) parent.set(point, id);
        return id;
    }
    function join(a, b) {
        const from = root(a);
        const to = root(b);
        if (from !== to) parent.set(from, to);
    }

    const terminals = contacts(components);
    const occupied = new Map();
    for (const { x, y, end } of terminals) {
        const cell = key({ x, y });
        if (occupied.has(cell)) join(occupied.get(cell), key(end));
        occupied.set(cell, key(end));
    }
    for (const wire of wires) join(key(wire.from), key(wire.to));

    const controllers = components.filter((part) => parts[part.type].rows);
    for (const part of components) {
        const { pins, rows } = parts[part.type];
        if (rows) {
            pins.forEach((label, i) => {
                if (label === 'GND') join(part.id + ':' + i, 'ground');
            });
        }
        if (part.type === 'breadboard') {
            sockets.forEach(({ group }, i) => join(part.id + ':' + i, part.id + '-' + group));
        }
        if (part.type === 'button') {
            join(part.id + ':0', part.id + ':2');
            join(part.id + ':1', part.id + ':3');
        }
    }
    const nodes = new Map([[root('ground'), -1]]);
    const devices = [];
    for (const part of components) {
        if (part.type === 'breadboard') continue;
        const pins = parts[part.type].pins ?? ['1', '2'];
        const nets = pins.map((_, i) => {
            const name = root(part.id + ':' + i);
            if (!nodes.has(name)) nodes.set(name, nodes.size - 1);
            return nodes.get(name);
        });
        devices.push({ ...part, nets });
    }
    return { devices, count: nodes.size - 1, controllers };
}

// Gaussian elimination for the conductance matrix. Each row ends in the injected current.
function solve(rows) {
    const n = rows.length;
    const result = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        const pivot = rows[i];
        for (let j = i + 1; j < n; j++) {
            const row = rows[j];
            if (row[i] === 0) continue;
            const factor = row[i] / pivot[i];
            for (let k = i; k <= n; k++) row[k] -= factor * pivot[k];
        }
    }
    for (let i = n - 1; i >= 0; i--) {
        let total = rows[i][n];
        for (let j = i + 1; j < n; j++) total -= rows[i][j] * result[j];
        result[i] = total / rows[i][i];
        if (!Number.isFinite(result[i])) throw Error('Unable to solve circuit. Check part values.');
    }
    return result;
}

// Each branch is a series voltage source and resistance (Thévenin equivalent).
export function solveVoltages(count, branches) {
    const rows = Array.from({ length: count }, (_, index) => {
        const row = new Float64Array(count + 1);
        row[index] = 1e-10; // tiny leakage fixes the reference of otherwise floating networks
        return row;
    });
    for (const { a, b, resistance, voltage } of branches) {
        if (a === b) continue;
        const g = 1 / resistance;
        if (a >= 0) {
            rows[a][a] += g;
            rows[a][count] += g * voltage;
            if (b >= 0) rows[a][b] -= g;
        }
        if (b >= 0) {
            rows[b][b] += g;
            rows[b][count] -= g * voltage;
            if (a >= 0) rows[b][a] -= g;
        }
    }
    return solve(rows);
}
