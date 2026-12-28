const uno = [
    ['GND', 'D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'],
    ['RST', '3V3', '5V', 'GND', 'GND', 'VIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
];
const esp32 = [
    ['3V3', 'GND', '15', '2', '4', '16', '17', '5', '18', '19', '21', '3', '1', '22', '23'],
    ['5V', 'GND', '13', '12', '14', '27', '26', '25', '33', '32', '35', '34', '39', '36', 'EN'],
];
const legacy = [
    ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'GND'],
    ['5V', '3V3', 'RST', 'A0', 'A1', 'A2', 'A3', 'SDA', 'SCL'],
];

function controller(name, rows, voltage, builtin) {
    return {
        name,
        group: 'Boards',
        prefix: 'U',
        value: name,
        rows,
        pins: rows.flat(),
        voltage,
        builtin,
        size: [(rows[0].length - 1) / 2 + 1.4, 3.75],
    };
}

export function pinNumber(label) {
    if (/^A\d+$/.test(label)) return Number(label.slice(1)) + 14;
    if (/^D?\d+$/.test(label)) return Number(label.replace('D', ''));
    if (label === 'SDA') return 18;
    if (label === 'SCL') return 19;
    return null;
}

export const sockets = [];
for (const y of [-8, -7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7, 8]) {
    for (let x = -7; x <= 7; x++) {
        const rail = Math.abs(y) > 5;
        const row = y < 0 ? y + 5 : y + 4;
        const name = rail ? (Math.abs(y) === 8 ? '+' : '−') : 'ABCDEFGHIJ'[row];
        const group = rail ? 'rail' + y : (y < 0 ? 'top' : 'bottom') + x;
        sockets.push({ x, y, name: name + (x + 8), group });
    }
}

const polarity = ['+', '−'];
const diodePins = ['Anode', 'Cathode'];
const triple = [
    [-2, 0],
    [0, 2],
    [2, 0],
];

function part(group, name, prefix, value, pins, extra) {
    return { group, name, prefix, value, pins, ...extra };
}

function sensor(name, prefix, setting, unit, minimum, maximum) {
    return part('Inputs', name, prefix, setting, ['VCC', 'OUT', 'GND'], {
        positions: triple,
        size: [2.2, 2.2],
        range: [minimum, maximum, unit],
    });
}

export const parts = {
    arduino: controller('Arduino Uno R3', uno, 5, 13),
    esp32: controller('ESP32 DevKit', esp32, 3.3, 2),
    breadboard: part(
        'Boards',
        'Breadboard',
        'BB',
        '210 points',
        sockets.map((p) => p.name),
        { size: [8.7, 8.9], positions: sockets.map((p) => [p.x, p.y]) },
    ),
    led: part('Outputs', 'LED', 'D', 'Red', diodePins),
    rgb: part('Outputs', 'RGB LED', 'D', 'Common cathode', ['Red', 'GND', 'Green', 'Blue'], {
        positions: [
            [-2, 0],
            [-1, 2],
            [1, 2],
            [2, 0],
        ],
        size: [2.2, 2.2],
    }),
    motor: part('Outputs', 'DC motor', 'M', '5 V', polarity, { size: [2.2, 1.45] }),
    servo: part('Outputs', 'Micro servo', 'S', '5 V', ['VCC', 'Signal', 'GND'], {
        positions: triple,
        size: [2.2, 2.2],
    }),
    vibration: part('Outputs', 'Vibration motor', 'M', '3 V', polarity),
    lamp: part('Outputs', 'Lamp', 'L', '5 V'),
    buzzer: part('Outputs', 'Active buzzer', 'BZ', '5 V', polarity),
    button: part('Inputs', 'Pushbutton', 'PB', 'Released', ['A1', 'B1', 'A2', 'B2'], {
        positions: [
            [-2, -1],
            [2, -1],
            [-2, 1],
            [2, 1],
        ],
        size: [2.2, 1.5],
    }),
    switch: part('Inputs', 'Slide switch', 'SW', 'Open'),
    pot: part('Inputs', 'Potentiometer', 'RV', '10 kΩ', ['1', 'Wiper', '2'], {
        positions: triple,
        size: [2.2, 2.2],
        range: [0, 100, '%'],
        setting: 50,
    }),
    ldr: part('Inputs', 'Photoresistor', 'LDR', '50', undefined, { range: [0, 100, '%'] }),
    temperature: sensor('Temperature · TMP36', 'TMP', '25', '°C', -40, 125),
    moisture: sensor('Soil moisture', 'SM', '50', '%', 0, 100),
    pir: sensor('PIR motion', 'PIR', '0', '', 0, 1),
    resistor: part('Basic', 'Resistor', 'R', '330 Ω'),
    capacitor: part('Basic', 'Capacitor', 'C', '100 nF'),
    diode: part('Basic', 'Diode', 'D', '1N4148', diodePins),
    npn: part('Basic', 'NPN transistor', 'Q', 'NPN', ['Base', 'Emitter', 'Collector'], {
        positions: triple,
        size: [2.2, 2.2],
    }),
    battery: part('Power', 'Battery', 'BT', '5 V', polarity),
    aa: part('Power', 'AA battery', 'BT', '1.5 V', polarity),
    nineVolt: part('Power', '9V battery', 'BT', '9 V', polarity),
    coin: part('Power', 'Coin cell', 'BT', '3 V', polarity),
    supply: part('Power', 'DC supply', 'PS', '5 V', polarity),
    meter: part('Basic', 'Voltmeter', 'VM', 'DC V', polarity),
    mcu: controller('Englume M8', legacy, 5, 9),
};

export const partGroups = ['All', 'Boards', 'Basic', 'Inputs', 'Outputs', 'Power'];
export const editable = [
    'resistor',
    'pot',
    'capacitor',
    'battery',
    'supply',
    'motor',
    'lamp',
    'vibration',
    'buzzer',
];

export function relativePin(type, pin) {
    const { rows, positions } = parts[type];
    if (rows) {
        const top = pin < rows[0].length;
        const index = top ? pin : pin - rows[0].length;
        return [
            (top ? 0 : rows[0].length - rows[1].length) + index - (rows[0].length - 1) / 2,
            top ? -3 : 3,
        ];
    }
    return positions?.[pin] ?? [pin === 0 ? -2 : 2, 0];
}
