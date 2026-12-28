# Englume

React + Vite. Use Node.js 24 and npm.

After cloning, install dependencies and start the development server.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm run build` to create `dist/` and
`npm run preview` to serve the production build locally.

## Circuit simulator

Open `/#challenges/3` for Smart Fan. Click **Start simulation** to compile the current Monaco
buffer. Hold PB1 to pull D2 low and stop the fan. Release it to turn the motor and LED back on.
Editing the program stops the simulation. Start it again to compile the new version.
For an example without firmware, open `/#challenges/2`, start the simulation and click SW1.

- Use **Parts** to search or filter the library. Drag a component onto the grid or select it
  and click to place it. Click two pins to connect them. Select a part to edit its value.
- On the breadboard, align leads with holes. Each A–E and F–J column connects independently.
  Each of the four long rails is a separate net. Wire crossings alone have no electrical effect.
- Use **R** to rotate, **Delete** to remove, **Ctrl+Z** to undo and **Esc** to cancel.
  Stop the simulation before changing the wiring.
- While running, point at a pin to see its voltage. Select a sensor or potentiometer
  and change the input with the slider. Read voltage, current and warnings in Tests.
- If the project has multiple boards, select one program target. Boards have virtual USB
  power. The other boards supply rails but do not run separate firmware.

### Firmware

The worker compiles C11 programs with `main` or C++17 sketches with `setup` and `loop`
using browsercc. It supports `pinMode`, `digitalRead`, `digitalWrite`, `analogRead`,
`analogWrite` (0–255), `millis`, `delay`, `map`, basic `Serial.print` / `println`,
and a simplified `Servo` with `attach`, `write` and `detach`. Use numeric GPIOs,
`LED_BUILTIN` and the analog aliases shown in `src/circuit/sketch.js`. Declare helper
functions before calling them. Use a recent Chrome for asynchronous WASM delays.
On browsers without JSPI, writes are replayed at delay boundaries and reads within
one loop iteration cannot see intervening input events.

### Model and tests

`catalog.js` defines terminals and part metadata. `network.js` combines connected pins and
solves nodal voltages. `simulation.js` models resistive loads, piecewise-linear junctions,
switches, capacitor charge and averaged PWM. `runtime.js` connects the solver to WebAssembly.
This teaching model uses simplified GPIOs, sensors, actuators and transistor switching.
The buzzer has a visual indicator. Board peripherals, radio, register-level timing, mechanical
dynamics and detailed device protection are outside its scope.

Run `node --test src/circuit/simulation.test.js` to check the electrical model.
