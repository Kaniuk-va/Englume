import { parts, pinNumber } from './catalog.js';
import { buildNetwork, solveVoltages } from './network.js';

const forward = { Red: 1.9, Amber: 2, Green: 2.2, Blue: 3 };
const prefixes = { p: 1e-12, n: 1e-9, u: 1e-6, µ: 1e-6, μ: 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6 };
const limit = (x) => Math.min(1, Math.max(0, x));
const potential = (voltages, node) => (node === -1 ? 0 : voltages[node]);

function quantity(part) {
    const text = part.value.replace(',', '.').trim();
    const parsed = text.match(/^(\d*\.?\d+(?:e[-+]?\d+)?)\s*([pnuµμmkKM]?)\s*(?:Ω|ohms?|[vVfF])?$/);
    const value = parsed && Number(parsed[1]) * (prefixes[parsed[2]] ?? 1);
    if (!parsed || value < 0 || value > 1e12)
        throw Error(part.id + ' · Check value "' + text + '".');
    return value;
}

function addDevice(device, state, previous, branches, dt) {
    const { type, id, nets } = device;
    const [a, b, c, d] = nets;
    const config = parts[type];
    const setting = state.inputs[id] ?? device.setting ?? config.setting ?? Number(device.value);
    const delta = (i, j) => potential(previous, i) - potential(previous, j);
    function add(i, j, r, voltage = 0, channel = 0) {
        branches.push({ id, a: i, b: j, resistance: Math.max(0.01, r), voltage, channel });
    }
    function junction(i, j, drop, channel = 0) {
        if (delta(i, j) > drop) add(i, j, 10, drop, channel);
    }

    if (config.rows) {
        config.pins.forEach((label, index) => {
            const net = nets[index];
            if (label === '5V' || label === '3V3')
                add(net, -1, 0.5, label === '5V' ? 5 : 3.3, index);
            const number = pinNumber(label);
            if (number === null || id !== state.target) return;
            const pin = state.gpio[number];
            if (pin?.mode === 1)
                add(net, -1, 22, config.voltage * (pin.level > state.phase ? 1 : 0), index);
            if (pin?.mode === 2) add(net, -1, 30000, config.voltage, index);
            if (pin?.mode === 3) add(net, -1, 30000, 0, index);
        });
        return;
    }

    if (config.group === 'Power') {
        add(a, b, type === 'coin' ? 12 : 0.5, quantity(device));
        return;
    }
    switch (type) {
        case 'resistor':
            add(a, b, quantity(device));
            break;
        case 'pot': {
            const resistance = quantity(device);
            add(a, b, resistance * (1 - setting / 100));
            add(b, c, (resistance * setting) / 100, 0, 1);
            break;
        }
        case 'switch':
        case 'button':
            if (state.inputs[id] ?? device.value === 'Closed') add(a, b, 0.05);
            break;
        case 'led':
            junction(a, b, forward[device.value]);
            break;
        case 'diode':
            junction(a, b, 0.65);
            break;
        case 'rgb':
            junction(a, b, forward.Red);
            junction(c, b, forward.Green, 1);
            junction(d, b, forward.Blue, 2);
            break;
        case 'capacitor': {
            const capacitance = quantity(device);
            if (capacitance) add(a, b, dt / capacitance, state.charge[id] ?? 0);
            break;
        }
        case 'ldr':
            add(a, b, 1000000 * Math.pow(0.0002, setting / 100));
            break;
        case 'npn':
            junction(a, b, 0.65);
            if (delta(a, b) > 0.65001 && delta(c, b) > 0) add(c, b, 2, 0, 1);
            break;
        case 'motor':
        case 'vibration':
            add(a, b, Math.max(1, quantity(device) / 0.1));
            break;
        case 'lamp':
            add(a, b, Math.max(1, quantity(device) / 0.06));
            break;
        case 'buzzer':
            add(a, b, 250);
            break;
        case 'meter':
            add(a, b, 1e7);
            break;
        case 'servo':
            add(a, c, 120);
            add(b, c, 100000);
            break;
        case 'pir':
        case 'temperature':
        case 'moisture': {
            add(a, c, 10000);
            const supply = Math.max(0, delta(a, c));
            let output = (setting / 100) * supply;
            if (type === 'temperature') output = Math.min(supply, 0.5 + setting * 0.01);
            if (type === 'pir') output = setting ? Math.min(supply, 3.3) : 0;
            add(b, c, 50, output, 1);
            break;
        }
    }
}

function readings(devices, branches, state) {
    const values = {};
    const warnings = new Set();
    for (const part of devices) {
        const pins = part.nets.map((i) => potential(state.volts, i));
        values[part.id] = { pins, voltage: pins[0] - pins[1], current: 0, channels: [] };
    }
    for (const { a, b, id, channel, voltage, resistance } of branches) {
        const current =
            (potential(state.volts, a) - potential(state.volts, b) - voltage) / resistance;
        const value = values[id];
        value.channels[channel] = current;
        if (channel === 0) value.current = current;
    }
    for (const device of devices) {
        const { id, type } = device;
        const config = parts[type];
        const value = values[id];
        const { current, voltage, channels, pins } = value;
        if (config.rows) {
            value.builtin =
                id === state.target && state.gpio[config.builtin]?.mode === 1
                    ? state.gpio[config.builtin].level
                    : 0;
            channels.forEach((amps, index) => {
                const label = config.pins[index];
                if (Math.abs(amps) > (pinNumber(label) === null ? 0.5 : 0.025))
                    warnings.add(id + ' ' + label + ' · overcurrent');
            });
        }
        if (config.group === 'Power' && Math.abs(current) > 0.5)
            warnings.add(id + ' · high current / short');
        if (type === 'led' || type === 'rgb') {
            value.level = Math.sqrt(
                limit(Math.max(0, ...channels.filter(Number.isFinite)) / 0.015),
            );
            if (channels.some((i) => i > 0.02)) warnings.add(id + ' · LED over 20 mA');
            if (type === 'rgb')
                value.color =
                    'rgb(' +
                    [0, 1, 2]
                        .map((i) => Math.round(255 * Math.sqrt(limit((channels[i] ?? 0) / 0.015))))
                        .join(',') +
                    ')';
        }
        if (['motor', 'vibration', 'lamp', 'buzzer'].includes(type)) {
            const rated = quantity(device) || 1;
            value.level = limit((type === 'buzzer' ? voltage : Math.abs(voltage)) / rated);
            if (value.level < 0.05) value.level = 0;
            if (Math.abs(voltage) > rated * 1.1) warnings.add(id + ' · above rated voltage');
        }
        if (type === 'npn') {
            value.current = channels[1] ?? 0;
            value.voltage = pins[2] - pins[1];
        }
        if (type === 'servo') {
            value.voltage = pins[0] - pins[2];
            value.angle =
                value.voltage > 2.5 ? 180 * limit((pins[1] - pins[2]) / state.logicVoltage) : 90;
        }
        if (type === 'rgb') {
            value.current = channels.reduce((sum, amps) => sum + amps, 0);
        }
        if (type === 'switch' || type === 'button')
            value.closed = state.inputs[id] ?? device.value === 'Closed';
        if (config.range)
            value.setting =
                state.inputs[id] ?? device.setting ?? config.setting ?? Number(device.value);
        if (['temperature', 'pir', 'moisture', 'pot'].includes(type))
            value.voltage = pins[1] - pins[2];
    }
    return { values, warnings: [...warnings] };
}

export function createSimulation(circuit, targetId) {
    const { devices, count, controllers } = buildNetwork(circuit);
    const board = devices.find((part) => part.id === (targetId ?? controllers[0]?.id));
    const config = board && parts[board.type];
    const state = {
        volts: new Float64Array(count),
        charge: {},
        gpio: {},
        inputs: {},
        target: board?.id,
        logicVoltage: config?.voltage ?? 5,
        phase: 0,
    };
    const pins = new Map();
    config?.pins.forEach((label, index) => {
        const number = pinNumber(label);
        if (number !== null) pins.set(number, board.nets[index]);
    });

    function solvePhase(dt, advance) {
        // Backward Euler for capacitors. Re-linearize diodes and transistor switches
        // until the operating point stabilizes, keeping charge fixed during iteration.
        let branches;
        for (let pass = 0; pass < 16; pass++) {
            branches = [];
            for (const device of devices) addDevice(device, state, state.volts, branches, dt);
            const volts = solveVoltages(count, branches);
            const converged = volts.every((v, i) => Math.abs(v - state.volts[i]) < 1e-7);
            state.volts = volts;
            if (converged) break;
        }
        const result = readings(devices, branches, state);
        if (advance) {
            for (const device of devices) {
                if (device.type === 'capacitor')
                    state.charge[device.id] = result.values[device.id].voltage;
            }
        }
        return result;
    }

    // Sample each distinct PWM switching interval and average its contribution.
    // A half-duty output pulses at full voltage even below the LED threshold.
    function step(dt = 0.01, advance = true) {
        const edges = new Set([1]);
        for (const pin of Object.values(state.gpio)) {
            if (pin.mode === 1 && pin.level > 0 && pin.level < 1) edges.add(pin.level);
        }
        state.phase = 0;
        if (edges.size === 1) return solvePhase(dt, advance);

        const warnings = new Set();
        const average = new Float64Array(count);
        let frame;
        for (const edge of [...edges].sort((a, b) => a - b)) {
            const weight = edge - state.phase;
            const sample = solvePhase(dt * weight, advance);
            for (const text of sample.warnings) warnings.add(text);
            for (let i = 0; i < count; i++) average[i] += weight * state.volts[i];
            const first = !frame;
            frame ??= sample;
            for (const [id, value] of Object.entries(sample.values)) {
                const output = frame.values[id];
                for (const field of ['current', 'voltage', 'level', 'angle']) {
                    if (value[field] !== undefined)
                        output[field] = (first ? 0 : output[field]) + weight * value[field];
                }
                for (const field of ['pins', 'channels']) {
                    value[field].forEach((n, i) => {
                        output[field][i] = (first ? 0 : (output[field][i] ?? 0)) + weight * n;
                    });
                }
            }
            state.phase = edge;
        }
        state.volts = average;
        for (const device of devices) {
            if (device.type !== 'rgb') continue;
            const value = frame.values[device.id];
            value.color =
                'rgb(' +
                [0, 1, 2]
                    .map((i) =>
                        Math.round(255 * Math.sqrt(limit((value.channels[i] ?? 0) / 0.015))),
                    )
                    .join(',') +
                ')';
        }
        return { ...frame, warnings: [...warnings] };
    }

    function mode(number, mode) {
        if (!pins.has(number))
            throw Error('Pin ' + number + ' is unavailable on ' + config.name + '.');
        if (board.type === 'esp32' && number >= 34 && mode !== 0)
            throw Error('GPIO ' + number + ' is input only.');
        state.gpio[number] = { mode, level: state.gpio[number]?.level ?? 0 };
    }
    function write(number, level) {
        mode(number, 1);
        state.gpio[number].level = limit(level);
    }
    function read(number, analog) {
        if (analog && board.type === 'arduino' && number >= 0 && number < 6) number += 14;
        if (!pins.has(number)) throw Error('Unknown input pin ' + number + '.');
        step(0.000001, false);
        const fraction = limit(potential(state.volts, pins.get(number)) / config.voltage);
        return analog
            ? Math.round(fraction * (board.type === 'esp32' ? 4095 : 1023))
            : Number(fraction >= 0.5);
    }
    function input(id, value) {
        state.inputs[id] = value;
    }
    return { step, input, mode, write, read, board };
}
