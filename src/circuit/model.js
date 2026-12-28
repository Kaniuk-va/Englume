import { parts, relativePin } from './catalog.js';
export { parts } from './catalog.js';

export const colors = ['#169568', '#e04452', '#397eee', '#d48614', '#9655df'];
export const ledColors = { Red: '#df352b', Green: '#16ad64', Blue: '#2672ff', Amber: '#f69a1a' };
export const pitch = 20;
export const margin = 40;

export function position({ x, y }) {
    return { x: margin + x * pitch, y: margin + y * pitch };
}

export function samePoint(a, b) {
    return a.x === b.x && a.y === b.y;
}

export function pinPosition(part, pin) {
    const [x, y] = relativePin(part.type, pin);
    const cos = [1, 0, -1, 0][part.angle / 90];
    const sin = [0, 1, 0, -1][part.angle / 90];
    return { x: part.x + x * cos - y * sin, y: part.y + x * sin + y * cos };
}
export function resolve(end, components) {
    if (!end.id) return end;
    return pinPosition(
        components.find((part) => part.id === end.id),
        end.pin,
    );
}

export function contacts(components) {
    return components.flatMap((part) =>
        (parts[part.type].pins ?? ['Pin 1', 'Pin 2']).map((label, pin) => ({
            ...pinPosition(part, pin),
            end: { id: part.id, pin },
            label: part.id + ' · ' + label,
        })),
    );
}

export function footprint(part) {
    const [w, h] = parts[part.type].size ?? [2.2, 1];
    return part.angle % 180 === 0
        ? { halfWidth: w, halfHeight: h }
        : { halfWidth: h, halfHeight: w };
}

export function canPlace(part, circuit) {
    const size = footprint(part);
    return !circuit.components.some((other) => {
        if (other.id === part.id) return false;
        const onBoard = part.type === 'breadboard' || other.type === 'breadboard';
        if (
            onBoard &&
            part.type !== other.type &&
            !parts[part.type].rows &&
            !parts[other.type].rows
        )
            return false;
        const neighbor = footprint(other);
        return (
            Math.abs(part.x - other.x) < size.halfWidth + neighbor.halfWidth &&
            Math.abs(part.y - other.y) < size.halfHeight + neighbor.halfHeight
        );
    });
}

export function wireDefaults(circuit, from, to) {
    const pins = [from, to].map((end) => {
        const part = circuit.components.find((item) => item.id === end.id);
        const config = part && parts[part.type];
        return {
            part,
            config,
            point: resolve(end, circuit.components),
            label: config?.pins?.[end.pin] ?? '',
        };
    });
    const ground = pins.some(({ label }) => label === 'GND' || label.startsWith('−'));
    const power = pins.some(
        ({ label }) => ['5V', '3V3', 'VCC'].includes(label) || label.startsWith('+'),
    );
    const color = ground ? colors[2] : power ? colors[1] : colors[0];
    const controller = pins.find(({ config }) => config?.rows);
    const verticalFirst = controller
        ? (controller === pins[0]) === (controller.part.angle % 180 === 0)
        : Boolean(pins[0].part?.angle % 180);

    // Give long jumpers between a controller and the breadboard separate lanes.
    const socket = pins.find(({ part }) => part?.type === 'breadboard');
    if (
        !socket ||
        !controller ||
        controller.part.angle % 180 ||
        Math.abs(socket.point.x - controller.point.x) < 4
    )
        return { color, verticalFirst };
    const direction = controller.point.y < controller.part.y ? -1 : 1;
    const edge =
        direction < 0
            ? Math.min(socket.point.y, controller.point.y)
            : Math.max(socket.point.y, controller.point.y);
    let viaY = edge + direction * 0.6;
    while (circuit.wires.some((wire) => Math.abs(wire.viaY - viaY) < 0.45))
        viaY += direction * 0.55;
    return { color, verticalFirst, viaY };
}

export function nextId(items, prefix) {
    let index = 1;
    while (items.some((item) => item.id === prefix + index)) index++;
    return prefix + index;
}

export function makeComponent(type, components, point, angle = 0) {
    const { prefix, value } = parts[type];
    return { id: nextId(components, prefix), type, value, ...point, angle };
}

export function removeItem(circuit, id) {
    return {
        components: circuit.components.filter((part) => part.id !== id),
        wires: circuit.wires.filter(
            (wire) => wire.id !== id && wire.from.id !== id && wire.to.id !== id,
        ),
    };
}

export function starterCircuit(challengeId, legacy = false) {
    const components = [];
    const wires = [];

    function place(type, x, y, angle, value) {
        const part = makeComponent(type, components, { x, y }, angle);
        if (value) part.value = value;
        components.push(part);
        return part.id;
    }

    function connect(a, startPin, b, endPin, color, vertical) {
        wires.push({
            id: nextId(wires, 'W'),
            from: { id: a, pin: startPin },
            to: { id: b, pin: endPin },
            verticalFirst: vertical ?? components.find((part) => part.id === a).angle % 180 !== 0,
            color,
        });
    }

    if (challengeId === 3 && !legacy) {
        const board = place('arduino', 12, 9, 0);
        const resistor = place('resistor', 6, 2, 270);
        const led = place('led', 2, 0, 180);
        const button = place('button', 19, 1, 0);
        // D13 drives the status LED. D2 is pulled high until PB1 closes.
        connect(board, 1, resistor, 0, colors[1], true);
        connect(resistor, 1, led, 0, colors[1]);
        connect(led, 1, board, 0, colors[2], true);
        connect(board, 12, button, 2, colors[0], true);
        connect(button, 3, board, 19, colors[2], true);
        wires.at(-1).viaY = 14;

        const motor = place('motor', 5, 17, 90);
        const transistor = place('npn', 11, 19, 180);
        const base = place('resistor', 16, 17, 90, '1 kΩ');
        connect(board, 17, motor, 0, colors[1], true);
        connect(motor, 1, transistor, 2, colors[0]);
        connect(board, 18, transistor, 1, colors[2], false);
        connect(board, 21, base, 0, colors[3], true);
        connect(base, 1, transistor, 0, colors[3]);
    } else if (challengeId === 2 || challengeId === 3) {
        const fan = challengeId === 3;
        if (fan) place('mcu', 12, 8, 0);
        const supply = place('battery', fan ? 3 : 4, 8, 90);
        const top = place(fan ? 'switch' : 'resistor', 12, fan ? 2 : 4, 0);
        const load = place(fan ? 'motor' : 'led', fan ? 21 : 20, 8, 90);
        const bottom = place(
            fan ? 'resistor' : 'switch',
            12,
            fan ? 14 : 12,
            180,
            fan ? '1 Ω' : 'Open',
        );
        connect(supply, 0, top, 0, colors[1]);
        connect(top, 1, load, 0, colors[0]);
        connect(load, 1, bottom, 0, colors[2]);
        connect(bottom, 1, supply, 1, colors[2]);
    }
    return { components, wires };
}
