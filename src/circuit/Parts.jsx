import { Breadboard, Pushbutton, ModulePart } from './Accessories';
import Controller from './Controller';
import { ledColors, parts, position } from './model';

const modules = [
    'servo',
    'pot',
    'ldr',
    'temperature',
    'moisture',
    'pir',
    'npn',
    'rgb',
    'meter',
    'supply',
    'buzzer',
    'vibration',
    'coin',
];

export function Materials() {
    return (
        <defs>
            <linearGradient id="part-metal" x2="0" y2="1">
                <stop stopColor="#9baaba" />
                <stop offset=".3" stopColor="#f9fafb" />
                <stop offset="1" stopColor="#8599ac" />
            </linearGradient>
            <linearGradient id="part-black" x2="0" y2="1">
                <stop stopColor="#192332" />
                <stop offset=".28" stopColor="#545e70" />
                <stop offset=".92" stopColor="#0c101a" />
            </linearGradient>
            <linearGradient id="part-ceramic" x2="0" y2="1">
                <stop stopColor="#b28356" />
                <stop offset=".3" stopColor="#ffe3ad" />
                <stop offset=".85" stopColor="#e4b983" />
                <stop offset="1" stopColor="#ac8354" />
            </linearGradient>
            <radialGradient id="part-glass" cx=".35" cy=".25" r=".8">
                <stop stopColor="#fff" stopOpacity=".55" />
                <stop offset=".35" stopColor="#fff" stopOpacity="0" />
                <stop offset="1" stopColor="#000" stopOpacity=".36" />
            </radialGradient>
        </defs>
    );
}

export function Symbol({ id, type, value, angle = 0, live }) {
    if (type === 'breadboard') return <Breadboard />;
    if (type === 'button') return <Pushbutton closed={live?.closed} />;
    if (modules.includes(type)) return <ModulePart type={type} />;
    if (parts[type].group === 'Power') type = 'battery';
    if (parts[type].rows) return <Controller type={type} id={id} value={value} angle={angle} />;
    const shapes = {
        resistor: <path d="M-40 0h18l4-9 7 18 7-18 8 18 7-18 7 18 4-9h18" />,
        battery: (
            <>
                <path d="M-40 0h33M-7-17v34M7-9V9M7 0h33M-23-12h9m-4.5-4.5v9M14-12h9" />
                <path d="M7-9V9" strokeWidth="5" />
            </>
        ),
        led: (
            <>
                <path d="M-40 0h80M-11-13v26L11 0zM11-13v26" />
                <path d="m1-16 10-10m-5 0h5v5m0 10 10-10m-5 0h5v5" strokeWidth="2" />
            </>
        ),
        diode: <path d="M-40 0h80M-11-13v26L11 0zM11-13v26" />,
        switch: (
            <>
                <path d="M-40 0h21M19 0h21" />
                <circle cx="-15" r="3.5" />
                <circle cx="15" r="3.5" />
                <path d={value === 'Closed' ? 'M-12 0h24' : 'M-12-2l25-14'} />
            </>
        ),
        capacitor: <path d="M-40 0h35M-5-15v30M5-15v30M5 0h35" />,
        lamp: (
            <>
                <circle r="16" />
                <path d="M-40 0h24M16 0h24M-11-11l22 22M11-11l-22 22" />
            </>
        ),
        motor: (
            <>
                <circle r="17" />
                <path d="M-40 0h23M17 0h23M-32-11h8m-4-4v8M24-11h8" />
                <path d="M-7 7V-7l7 10 7-10V7" transform={`rotate(${-angle})`} />
            </>
        ),
    };
    return (
        <g
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {shapes[type]}
        </g>
    );
}

function Resistor({ value }) {
    const colors = [
        '#171b26',
        '#744125',
        '#cf3931',
        '#ed822b',
        '#f6cc21',
        '#27894f',
        '#2773c9',
        '#853a92',
        '#858585',
        '#fff',
    ];
    const match = value.match(/^([\d.]+)\s*([kM]?)/);
    const ohms = match && Number(match[1]) * ({ k: 1000, M: 1000000 }[match[2]] ?? 1);
    const exponent = Math.floor(Math.log10(ohms)) - 1;
    const digits = Math.round(ohms / 10 ** exponent);
    const bands =
        ohms > 0 && exponent >= -1 && exponent < 10
            ? [
                  colors[Math.floor(digits / 10)],
                  colors[digits % 10],
                  colors[exponent] ?? '#c59330',
                  '#c59330',
              ]
            : [];
    return (
        <>
            <rect x="-23" y="-9" width="46" height="18" rx="6" fill="url(#part-ceramic)" />
            {bands.map((color, i) => (
                <rect key={i} x={[-17, -9, -1, 13][i]} y="-9" width="4" height="18" fill={color} />
            ))}
            <path d="M-19-5h38" stroke="#fff" opacity=".45" strokeWidth="2" />
        </>
    );
}

export function PhysicalPart({ type, value, angle, live, setting }) {
    if (type === 'breadboard') return <Breadboard physical />;
    if (type === 'button') return <Pushbutton physical closed={live?.closed} />;
    if (modules.includes(type))
        return (
            <ModulePart
                type={type}
                live={live}
                setting={setting}
                value={value}
                physical
                angle={angle}
            />
        );
    if (parts[type].rows)
        return (
            <g className="physical-part">
                <Controller type={type} live={live} physical angle={angle} />
            </g>
        );
    const shapes = {
        aa: (
            <>
                <rect x="-28" y="-10" width="56" height="20" fill="url(#part-metal)" rx="3" />
                <path d="M-25 0h14" stroke="#f2842f" strokeWidth="20" />
                <text fontSize="11" x="-6" y="4">
                    AA
                </text>
            </>
        ),
        nineVolt: (
            <>
                <rect x="-25" y="-18" width="50" height="36" rx="4" fill="url(#part-black)" />
                <rect x="-26" y="-18" width="14" height="36" fill="#e0842e" rx="3" />
                <text fontSize="12" x="-6" y="4" fill="#fff">
                    9V
                </text>
            </>
        ),
        resistor: <Resistor value={value} />,
        battery: (
            <>
                <rect x="-29" y="-6" width="8" height="12" rx="2" fill="#68717b" />
                <rect x="-25" y="-13" width="52" height="26" rx="4" fill="url(#part-black)" />
                <path d="M-22-13h13v26h-13q-3 0-3-4V-9q0-4 3-4" fill="#de803c" />
                <path d="M-21 0h8m-4-4v8M13 0h8" stroke="white" strokeWidth="2" />
            </>
        ),
        diode: (
            <>
                <rect x="-17" y="-8" width="34" height="16" rx="4" fill="url(#part-black)" />
                <path d="M10-8V8" stroke="#dce1e9" strokeWidth="5" />
            </>
        ),
        capacitor: (
            <>
                <circle r="15" fill="#173858" stroke="#0c2d4d" strokeWidth="2" />
                <circle r="12" fill="url(#part-metal)" />
                <path d="M0 0v-10M0 0l9 5M0 0l-9 5" stroke="#758495" strokeWidth="1.5" />
            </>
        ),
        switch: (
            <>
                <rect x="-26" y="-14" width="52" height="28" rx="4" fill="url(#part-metal)" />
                <rect
                    x="-21"
                    y="-10"
                    width="42"
                    height="20"
                    rx="2"
                    fill={value === 'Closed' ? '#24aa73' : '#101923'}
                />
                <rect
                    x={value === 'Closed' ? 2 : -19}
                    y="-10"
                    width="17"
                    height="20"
                    rx="2"
                    fill="url(#part-black)"
                    stroke="#252d32"
                />
            </>
        ),
        motor: (
            <>
                <rect
                    x="-27"
                    y="-27"
                    width="54"
                    height="54"
                    fill="#151e28"
                    stroke="#536072"
                    strokeWidth="1.5"
                    rx="6"
                />
                {[0, 90, 180, 270].map((a) => (
                    <circle
                        key={a}
                        r="2.2"
                        cx="21"
                        cy="21"
                        fill="#95a2ae"
                        transform={`rotate(${a})`}
                    />
                ))}
                <circle r="23" fill="#0a1521" stroke="#485767" strokeWidth="2" />
                <g
                    style={
                        live?.level
                            ? {
                                  animation: 'fan-turn ' + 0.45 / live.level + 's linear infinite',
                                  animationDirection: live.voltage < 0 ? 'reverse' : 'normal',
                              }
                            : undefined
                    }
                >
                    {Array.from({ length: 7 }, (_, i) => (
                        <path
                            key={i}
                            transform={`rotate(${(i * 360) / 7})`}
                            d="M-3-6Q-9-17 2-21Q9-21 11-16Q4-15 4-5Z"
                            fill="url(#part-metal)"
                        />
                    ))}
                </g>
                <circle r="9" fill="#303e4a" stroke="#101f2f" strokeWidth="2" />
                <circle r="3" fill="#c4cbd7" />
            </>
        ),
    };
    return (
        <g className="physical-part">
            <path d="M-40 0h80" stroke="#727f90" strokeWidth="5" />
            <path d="M-40-1h80" stroke="#eef4f9" strokeWidth="2" />
            {shapes[type] ?? (
                <g>
                    <circle r="15" fill="#394758" />
                    <circle r="13" fill={type === 'led' ? ledColors[value] : '#ffbe46'} />
                    <circle r="13" fill="url(#part-glass)" />
                    <ellipse cx="-4" cy="-5" rx="5" ry="3" fill="white" opacity=".65" />
                    <path d="M-27-10h8m-4-4v8" stroke="#eaf6ff" strokeWidth="2" />
                </g>
            )}
        </g>
    );
}

export function Component({ part, board, selected, blocked, live }) {
    const { x, y } = position(part);
    const vertical = part.angle % 180 !== 0;
    const controller = parts[part.type].rows;
    const [halfW, halfH] = parts[part.type].size ?? [1.75, 1];
    const w = halfW * 20,
        h = halfH * 20;
    const value = live && part.type === 'switch' ? (live.closed ? 'Closed' : 'Open') : part.value;
    const light = ['led', 'lamp', 'rgb'].includes(part.type) && live?.level;
    const color = live?.color ?? ledColors[value] ?? '#ffd24f';
    const labelX = vertical ? -(h + 7) : 0;
    const labelY = vertical
        ? 4
        : part.type === 'npn' && part.angle === 180
          ? h + 2
          : -h - (board ? 8 : 21);
    const anchor = vertical ? 'end' : 'middle';
    return (
        <g
            transform={`translate(${x} ${y})`}
            className="circuit-part"
            data-part={part.id}
            data-level={live?.level}
            data-builtin={live?.builtin}
            data-closed={live?.closed}
            data-volts={live?.voltage}
        >
            <title>
                {part.id} · {parts[part.type].name} · {part.value}
            </title>
            <g transform={`rotate(${part.angle})`}>
                <rect
                    x={-w}
                    y={-h}
                    width={2 * w}
                    height={2 * h}
                    rx="7"
                    fill="transparent"
                    className={blocked ? 'blocked' : selected ? 'picked' : ''}
                />
                {light > 0 && (
                    <circle
                        r="25"
                        fill={color}
                        opacity={light * 0.66}
                        style={{ filter: 'blur(7px)' }}
                    />
                )}
                <g
                    style={
                        part.type === 'vibration' && live?.level
                            ? { animation: 'vibrate .12s infinite' }
                            : undefined
                    }
                >
                    {board ? (
                        <PhysicalPart {...part} value={value} live={live} />
                    ) : (
                        <Symbol {...part} value={value} live={live} />
                    )}
                </g>
                {light > 0 && <circle r="13" fill="#fff" opacity={light * 0.55} />}
            </g>
            {(!controller || board) && (
                <text
                    className="part-label"
                    pointerEvents="none"
                    textAnchor={anchor}
                    x={labelX}
                    y={labelY}
                >
                    {part.id}
                    {!board && (
                        <tspan x={labelX} dy="17">
                            {live?.setting ??
                                (live?.closed !== undefined
                                    ? live.closed
                                        ? 'Closed'
                                        : 'Open'
                                    : value)}
                        </tspan>
                    )}
                </text>
            )}
        </g>
    );
}
