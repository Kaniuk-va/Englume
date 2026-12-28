import test from 'node:test';
import assert from 'node:assert/strict';
import { makeComponent, starterCircuit, pinPosition } from './model.js';
import { sockets, parts } from './catalog.js';
import { createSimulation } from './simulation.js';

function wire(a, pinA, b, pinB) {
    return { from: { id: a.id, pin: pinA }, to: { id: b.id, pin: pinB } };
}
function near(actual, expected, tolerance = 0.00001) {
    assert.ok(Math.abs(actual - expected) < tolerance, actual + ' vs ' + expected);
}

test('all devices can be placed and evaluated in isolation', () => {
    for (const type of Object.keys(parts)) {
        const part = makeComponent(type, [], { x: 0, y: 0 });
        const result = createSimulation({ components: [part], wires: [] }).step();
        assert.deepEqual(result.warnings, [], type);
        if (type !== 'breadboard')
            assert.ok(result.values[part.id].pins.every(Number.isFinite), type);
    }
});

test('closed LED loop follows Ohm’s law, polarity and resistance', () => {
    const circuit = starterCircuit(2);
    const sim = createSimulation(circuit);
    near(sim.step().values.D1.current, 0);
    sim.input('SW1', true);
    near(sim.step().values.D1.current, (5 - 1.9) / (330 + 10 + 0.5 + 0.05));
    circuit.components.find((item) => item.type === 'resistor').value = '1 kΩ';
    const second = createSimulation(circuit);
    second.input('SW1', true);
    near(second.step().values.D1.current, (5 - 1.9) / (1000 + 10 + 0.5 + 0.05));
    circuit.wires[1].to.pin = 1;
    circuit.wires[2].from.pin = 0;
    const reversed = createSimulation(circuit);
    reversed.input('SW1', true);
    near(reversed.step().values.D1.current, 0);
});

test('Arduino pull-up, momentary switch and transistor-driven fan', () => {
    const sim = createSimulation(starterCircuit(3));
    sim.mode(2, 2);
    for (const pressed of [false, true, false]) {
        sim.input('PB1', pressed);
        const run = sim.read(2, false);
        assert.equal(run, Number(!pressed));
        sim.write(14, run);
        sim.write(13, run);
        const { values, warnings } = sim.step();
        assert.equal(values.M1.level > 0, !pressed);
        assert.equal(values.D1.level > 0, !pressed);
        assert.deepEqual(warnings, []);
    }
});

test('PWM averages on and off currents even below LED forward voltage', () => {
    const sim = createSimulation(starterCircuit(3));
    sim.write(13, 1);
    const full = sim.step().values.D1.current;
    assert.ok(full > 0.008);
    sim.write(13, 0.2);
    near(sim.step().values.D1.current, full * 0.2);
});

test('ESP32 potentiometer changes the 12 bit ADC reading and GPIO34 is input only', () => {
    const board = makeComponent('esp32', [], { x: 0, y: 0 });
    const pot = makeComponent('pot', [], { x: 0, y: 9 });
    const index = (label) => parts.esp32.pins.indexOf(label);
    const sim = createSimulation({
        components: [board, pot],
        wires: [
            wire(pot, 0, board, index('3V3')),
            wire(pot, 2, board, index('GND')),
            wire(pot, 1, board, index('34')),
        ],
    });
    sim.input('RV1', 25);
    near(sim.read(34, true), 1024, 2);
    sim.input('RV1', 75);
    near(sim.read(34, true), 3071, 2);
    assert.throws(() => sim.write(34, 1), /input only/);
});

test('breadboard mounts a resistor, connects column groups and isolates the center gap', () => {
    const board = makeComponent('breadboard', [], { x: 0, y: 0 });
    const resistor = makeComponent('resistor', [], { x: 0, y: -2 });
    const supply = makeComponent('battery', [], { x: -12, y: 0 });
    const hole = (x, y) => sockets.findIndex((s) => s.x === x && s.y === y);
    const circuit = {
        components: [board, resistor, supply],
        wires: [wire(supply, 0, board, hole(-2, -5)), wire(supply, 1, board, hole(2, -5))],
    };
    near(createSimulation(circuit).step().values.R1.current, 5 / 330.5);
    circuit.wires[1].to.pin = hole(2, 5);
    near(createSimulation(circuit).step().values.R1.current, 0);
    board.angle = 90;
    assert.deepEqual(pinPosition(board, hole(-2, -5)), { x: 5, y: -2 });
});

test('RC step charges the capacitor over time', () => {
    const battery = makeComponent('battery', [], { x: 0, y: 0 });
    const resistor = makeComponent('resistor', [], { x: 0, y: 5 });
    const cap = makeComponent('capacitor', [], { x: 0, y: 10 });
    resistor.value = '1 kΩ';
    cap.value = '1000 uF';
    const sim = createSimulation({
        components: [battery, resistor, cap],
        wires: [wire(battery, 0, resistor, 0), wire(resistor, 1, cap, 0), wire(cap, 1, battery, 1)],
    });
    let frame;
    for (let i = 0; i < 100; i++) frame = sim.step(0.01);
    near(frame.values.C1.voltage, 5 * (1 - Math.exp(-1)), 0.02);
});

test('short circuit and excessive LED currents raise warnings', () => {
    const circuit = starterCircuit(2);
    circuit.components[1].value = '1 Ω';
    circuit.components[3].value = 'Closed';
    assert.ok(
        createSimulation(circuit)
            .step()
            .warnings.some((text) => text.includes('LED')),
    );
    const battery = circuit.components[0];
    circuit.wires.push(wire(battery, 0, battery, 1));
    assert.ok(
        createSimulation(circuit)
            .step()
            .warnings.some((text) => text.includes('short')),
    );
});
