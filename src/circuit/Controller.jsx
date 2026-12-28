import { parts, relativePin } from './catalog';

const corners = [-1, 1];
const leads = Array.from({ length: 10 }, (_, i) => i * 4 - 18);

function Processor({ label = 'M8' }) {
    return (
        <g>
            {[0, 90, 180, 270].map((angle) => (
                <g key={angle} transform={`rotate(${angle})`}>
                    {leads.map((x) => (
                        <rect
                            key={x}
                            x={x - 1}
                            y="-30"
                            width="2"
                            height="8"
                            fill="url(#part-metal)"
                        />
                    ))}
                </g>
            ))}
            <rect x="-24" y="-23" width="48" height="50" rx="3" fill="#081320" />
            <rect x="-24" y="-24" width="48" height="48" rx="3" fill="#293239" stroke="#191f27" />
            <circle cx="-18" cy="-18" r="2.4" fill="#111820" />
            <text y="2" fill="#a6afac" fontSize="13" fontWeight="600">
                {label}
            </text>
            <text y="13" fill="#929b9e" fontSize="7">
                QFP 40
            </text>
        </g>
    );
}

function Pcb() {
    return (
        <g>
            <rect x="-104" y="-69" width="208" height="144" rx="9" fill="#063e3e" />
            <rect
                x="-104"
                y="-72"
                width="208"
                height="144"
                rx="9"
                fill="#08796f"
                stroke="#58b6a0"
                strokeWidth="1.5"
            />
            {corners.map((side) => (
                <g key={side} transform={`scale(${side} 1)`}>
                    {corners.map((end) => (
                        <circle
                            key={end}
                            cx="96"
                            cy={end * 60}
                            r="4.5"
                            stroke="#dfba73"
                            strokeWidth="2"
                            fill="#122734"
                        />
                    ))}
                    {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
                        <path
                            key={i}
                            d={`M25 ${i * 6} h${14 + Math.abs(i) * 4} l15 ${Math.sign(i) * 15}h30`}
                            fill="none"
                            stroke="#0a645e"
                            strokeWidth="2.4"
                        />
                    ))}
                    {[-26, -15, 15, 26].map((y) => (
                        <g key={y} transform={`translate(43 ${y})`}>
                            <rect x="-7" y="-3" width="14" height="6" fill="#c4ccc4" rx="1" />
                            <rect x="-4" y="-3" width="8" height="6" fill="#aa855c" />
                        </g>
                    ))}
                </g>
            ))}
            <rect x="-92" y="-24" width="30" height="48" rx="4" fill="#102c32" />
            <rect
                x="-110"
                y="-21"
                width="45"
                height="42"
                rx="4"
                fill="url(#part-metal)"
                stroke="#647580"
            />
            <path d="M-105-20v40M-81-13v7m0 12v7" stroke="#657484" strokeWidth="3" />
            <rect x="60" y="-31" width="26" height="26" rx="3" fill="#17242b" />
            <rect x="62" y="-29" width="22" height="22" rx="2" fill="url(#part-metal)" />
            <circle cx="73" cy="-18" r="8" fill="#272d32" />
            <path d="M57 15h32M57 31h32" stroke="#84c9b9" />
            <text x="73" y="27" fontSize="10" fontWeight="700" fill="#fff">
                M8
            </text>
            <Processor />
        </g>
    );
}

function DevelopmentBoard({ type, builtin }) {
    const uno = type === 'arduino';
    return (
        <>
            <rect x="-161" y="-69" width="322" height="146" rx="9" fill="#061425" />
            <rect
                x="-161"
                y="-72"
                width="322"
                height="144"
                rx="9"
                fill={uno ? '#087896' : '#232830'}
                stroke={uno ? '#4eafc3' : '#65707c'}
                strokeWidth="1.6"
            />
            {corners.map((side) => (
                <g key={side} transform={`scale(1 ${side})`}>
                    <path
                        d="M-80 33h52l15-14H65l23 18h43M-85 26h38l24-14h83l23 18h38"
                        fill="none"
                        stroke={uno ? '#05657f' : '#364250'}
                        strokeWidth="2"
                    />
                    {corners.map((end) => (
                        <circle
                            key={end}
                            cx={end * 155}
                            cy="62"
                            r="4"
                            stroke="#c9b483"
                            strokeWidth="2"
                            fill="#132834"
                        />
                    ))}
                </g>
            ))}
            <rect
                x="-167"
                y="-22"
                width="50"
                height="44"
                rx="5"
                fill="url(#part-metal)"
                stroke="#677684"
            />
            <path d="M-161-21v42M-137-13v8m0 10v8" stroke="#6a7582" strokeWidth="4" />
            <g transform="translate(-82 0) scale(.7)">
                <Processor label="USB" />
            </g>
            {[-31, -15, 1, 17, 33].map((x) => (
                <g key={x} transform={`translate(${x - 9} 23)`}>
                    <rect width="11" height="5" fill="#cccccb" />
                    <rect x="2" width="7" height="5" fill="#ba875a" />
                </g>
            ))}
            <circle
                cx="-52"
                cy="-22"
                r="5"
                fill={builtin ? '#ffcf37' : '#413e28'}
                style={builtin ? { filter: 'drop-shadow(0 0 6px orange)' } : undefined}
            />
            <text x="-52" y="-5" fill="white" fontSize="9">
                L
            </text>
            {uno ? (
                <>
                    <text x="0" y="6" fontSize="22" fontWeight="bold" fill="#efffff">
                        UNO
                    </text>
                    <text x="0" y="-15" fontSize="10" fill="#d2eef4">
                        Arduino
                    </text>
                    <g transform="translate(99 0)">
                        {Array.from({ length: 14 }, (_, i) => (
                            <rect
                                key={i}
                                x={i * 7 - 47}
                                y="-23"
                                width="3"
                                height="46"
                                fill="url(#part-metal)"
                            />
                        ))}
                        <rect
                            x="-52"
                            y="-15"
                            width="104"
                            height="30"
                            rx="3"
                            fill="#18222a"
                            stroke="#060c11"
                        />
                        <circle cx="-43" cy="-7" r="3" fill="#475360" />
                        <text y="5" fontSize="10" fill="#b5bcb9">
                            ATmega328P
                        </text>
                    </g>
                    <rect x="-164" y="39" width="53" height="32" rx="3" fill="#101922" />
                    <path d="M-157 41V69" stroke="#4d5862" strokeWidth="3" />
                </>
            ) : (
                <>
                    <rect x="-23" y="-35" width="164" height="70" rx="3" fill="#10151c" />
                    <rect x="-19" y="-33" width="121" height="66" rx="4" fill="url(#part-metal)" />
                    <text x="42" y="-3" fontSize="18" fontWeight="bold" fill="#253142">
                        ESP32
                    </text>
                    <text x="42" y="13" fontSize="10" fill="#495366">
                        WROOM-32
                    </text>
                    <path
                        d="M104 24h26v-9h-18V5h18V-5h-18v-10h18v-10h-26"
                        fill="none"
                        stroke="#c1a050"
                        strokeWidth="3"
                    />
                </>
            )}
        </>
    );
}

export default function Controller({ type, physical = false, angle = 0, id, value, live }) {
    const config = parts[type];
    const width = config.rows[0].length * 20 + 12;
    return (
        <g textAnchor="middle" fontFamily="var(--mono)">
            {physical ? (
                type === 'mcu' ? (
                    <Pcb />
                ) : (
                    <DevelopmentBoard type={type} builtin={live?.builtin} />
                )
            ) : (
                <>
                    <rect
                        x={-width / 2}
                        y="-46"
                        width={width}
                        height="92"
                        rx="3"
                        fill="var(--surface)"
                        stroke="currentColor"
                        strokeWidth="2.5"
                    />
                    <g transform={angle >= 180 ? 'rotate(180)' : undefined} fill="currentColor">
                        <text y={id ? -3 : 5} fontSize="16" fontWeight="700">
                            {id ?? 'MCU'}
                        </text>
                        {id && (
                            <text y="15" fontSize="14">
                                {value}
                            </text>
                        )}
                    </g>
                </>
            )}
            {config.rows.map((row, index) => {
                const side = index === 0 ? -1 : 1;
                return row.map((label, i) => (
                    <g
                        key={i}
                        transform={`translate(${relativePin(type, index * config.rows[0].length + i)[0] * 20} ${side * 60})`}
                    >
                        {physical ? (
                            <rect
                                x="-9"
                                y="-9"
                                width="18"
                                height="18"
                                rx="2"
                                fill="#1e2c33"
                                stroke="#0d3e3d"
                            />
                        ) : (
                            <path
                                d={`M0 0v${-14 * side}`}
                                stroke="currentColor"
                                strokeWidth="2.5"
                            />
                        )}
                        <g
                            transform={`translate(0 ${side * (physical ? -18 : -25)}) rotate(${angle >= 180 ? 180 : 0})`}
                        >
                            <text
                                y="3"
                                fontSize="10"
                                fontWeight="600"
                                fill={physical ? '#f5fffd' : 'currentColor'}
                            >
                                {label}
                            </text>
                        </g>
                    </g>
                ));
            })}
        </g>
    );
}
