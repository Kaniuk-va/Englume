import { ConsoleStdout, File, OpenFile, WASI } from '@bjorn3/browser_wasi_shim';
import { createSimulation } from './simulation.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs in the compiler worker. The UI can always terminate a blocked sketch.
export async function runSimulation(module, data, log) {
    const sim = createSimulation(data.circuit, data.target);
    const started = performance.now();
    let lastTime = started;
    let lastFrame = '';
    let sentAt = 0;
    let serial = log;
    const decoder = new TextDecoder();
    function write(bytes) {
        serial = (serial + decoder.decode(bytes, { stream: true })).slice(-8192);
    }

    function update() {
        const now = performance.now();
        const dt = Math.max(0.00001, Math.min(0.25, (now - lastTime) / 1000));
        lastTime = now;
        const frame = sim.step(dt);
        const snapshot = JSON.stringify([frame, serial]);
        if (snapshot !== lastFrame || now - sentAt > 1000) {
            self.postMessage({ status: 'Simulating', frame, output: serial });
            lastFrame = snapshot;
            sentAt = now;
        }
    }

    self.onmessage = ({ data }) => {
        if (data.action === 'input') {
            sim.input(data.id, data.value);
            update();
        }
    };
    update();
    setInterval(update, 40);
    if (!module) return;

    // JSPI suspends the actual WASM call at delay(), allowing switches and sensors
    // to change while the sketch sleeps. Older engines replay writes on a timeline.
    const suspend = typeof WebAssembly.Suspending === 'function';
    let offset = 0;
    const pending = [];
    function schedule(fn) {
        if (!offset) return fn();
        if (pending.length >= 4096) throw Error('Too many operations between loop iterations.');
        pending.push({ time: offset, fn });
    }
    const api = {
        mode: (pin, mode) => schedule(() => sim.mode(pin, mode)),
        digitalWrite: (pin, value) => schedule(() => sim.write(pin, Number(value !== 0))),
        analogWrite: (pin, value) => schedule(() => sim.write(pin, value / 255)),
        digitalRead: (pin) => sim.read(pin, false),
        analogRead: (pin) => sim.read(pin, true),
        millis: () => Math.floor(performance.now() - started) + offset,
        delay: suspend
            ? new WebAssembly.Suspending((ms) => wait(ms >>> 0))
            : (ms) => {
                  offset += ms >>> 0;
              },
    };
    const stdin = new TextEncoder().encode(data.input);
    const wasi = new WASI(
        ['main'],
        [],
        [new OpenFile(new File(stdin)), new ConsoleStdout(write), new ConsoleStdout(write)],
    );
    const instance = await WebAssembly.instantiate(module, {
        wasi_snapshot_preview1: wasi.wasiImport,
        circuit: api,
    });
    wasi.initialize(instance);
    function callable(fn) {
        if (suspend) return WebAssembly.promising(fn);
        return async () => {
            fn();
            let elapsed = 0;
            for (const action of pending) {
                if (action.time > elapsed) await wait(action.time - elapsed);
                elapsed = action.time;
                action.fn();
            }
            if (offset > elapsed) await wait(offset - elapsed);
            pending.length = 0;
            offset = 0;
        };
    }
    const { begin, tick, _start } = instance.exports;
    if (_start) {
        await callable(_start)();
        update();
        return;
    }
    await callable(begin)();
    const loop = callable(tick);
    while (true) {
        await loop();
        await wait(5);
    }
}
