import { sockets } from './catalog';

export function Breadboard({ physical }) {
    return (
        <g
            fontFamily="var(--mono)"
            fontSize="10"
            textAnchor="middle"
            fill={physical ? '#405066' : 'currentColor'}
        >
            <rect
                x="-172"
                y="-174"
                width="344"
                height="353"
                rx="10"
                fill={physical ? '#bfc7cf' : 'var(--band)'}
                stroke="#9eaab9"
            />
            <rect
                x="-172"
                y="-178"
                width="344"
                height="352"
                rx="10"
                fill={physical ? '#f5f6f3' : 'var(--surface)'}
                stroke="#a4b4cc"
            />
            <path
                d="M-172-120H172M-172 120H172M-172 0H172"
                stroke={physical ? '#d7dce0' : 'var(--border)'}
                strokeWidth="11"
            />
            {[-1, 1].map((sign) => (
                <g key={sign}>
                    <path d={`M-150 ${sign * 170}H150`} stroke="#e14040" strokeWidth="2" />
                    <path d={`M-150 ${sign * 130}H150`} stroke="#2772c3" strokeWidth="2" />
                    <text x="-161" y={sign * 160 + 4} fontSize="16" fill="#d83131">
                        +
                    </text>
                    <text x="-161" y={sign * 140 + 4} fontSize="16" fill="#2875c9">
                        −
                    </text>
                    {Array.from({ length: 15 }, (_, i) => (
                        <text key={i} x={(i - 7) * 20} y={sign * 118 + 3}>
                            {i + 1}
                        </text>
                    ))}
                    {Array.from({ length: 10 }, (_, i) => (
                        <text key={i} x={sign * 161} y={(i < 5 ? i - 5 : i - 4) * 20 + 4}>
                            {'ABCDEFGHIJ'[i]}
                        </text>
                    ))}
                </g>
            ))}
            {physical ? (
                sockets.map(({ x, y }, i) => (
                    <rect
                        key={i}
                        x={x * 20 - 6}
                        y={y * 20 - 6}
                        width="12"
                        height="12"
                        rx="1"
                        fill="#b8c0c9"
                        stroke="white"
                    />
                ))
            ) : (
                <g stroke="var(--trace, #3796bd)" strokeWidth="2">
                    {[-8, -7, 7, 8].map((y) => (
                        <path key={y} d={`M-140 ${y * 20}h280`} />
                    ))}
                    {Array.from({ length: 15 }, (_, i) => (
                        <path key={i} d={`M${(i - 7) * 20} -100v80m0 40v80`} />
                    ))}
                </g>
            )}
        </g>
    );
}

export function Pushbutton({ physical, closed }) {
    const legs = 'M-40-20h20v40h-20M40-20H20v40h20';
    if (!physical)
        return (
            <g fill="none" stroke="currentColor" strokeWidth="3">
                <path d={legs + 'M-20 0h9M20 0H9'} />
                <path d={closed ? 'M-12 0H12M0 0v-15' : 'M-12-9H12M0-9v-12'} />
            </g>
        );
    return (
        <g className="physical-part">
            <path d={legs} fill="none" stroke="url(#part-metal)" strokeWidth="7" />
            <rect x="-27" y="-26" width="54" height="52" rx="5" fill="#101822" />
            <rect x="-24" y="-24" width="48" height="46" rx="5" fill="url(#part-metal)" />
            {[-19, 19].flatMap((x) =>
                [-18, 18].map((y) => (
                    <circle key={x + ':' + y} cx={x} cy={y} r="3" fill="#333a41" />
                )),
            )}
            <circle r="17" fill="#121a24" />
            <circle
                r={closed ? 12 : 15}
                cy={closed ? 0 : -3}
                fill={closed ? '#ad481e' : '#fa7732'}
                stroke="#943f14"
                strokeWidth="2"
            />
            <path
                d="M-9-9Q0-18 9-9"
                stroke="#ffbd85"
                strokeWidth="2"
                opacity={closed ? 0 : 0.8}
                fill="none"
            />
        </g>
    );
}

export function ModulePart({ type, physical, value, live, setting, angle = 0 }) {
    const labels = {
        servo: 'S',
        temperature: 'TMP',
        moisture: 'SOIL',
        pir: 'PIR',
        meter: 'V',
        supply: 'DC',
        buzzer: 'BZ',
        npn: 'NPN',
    };
    const three = ['servo', 'temperature', 'moisture', 'pir', 'pot', 'npn'].includes(type);
    const leads =
        type === 'rgb'
            ? 'M-40 0h80M-20 40V20L0 0L20 20V40'
            : 'M-40 0h80' + (three ? 'M0 0V40' : '');
    if (!physical) {
        if (type === 'npn')
            return (
                <g stroke="currentColor" strokeWidth="2.6" fill="none">
                    <path d="M-40 0h28M-12-18V18M-12-8L14-24H29V0H40M-12 7L0 22V40M-1 12L0 22L-10 18" />
                </g>
            );
        if (type === 'pot' || type === 'ldr')
            return (
                <g stroke="currentColor" strokeWidth="2.7" fill="none">
                    <path d="M-40 0h20v-8h40V8h-40V0M20 0h20" />
                    <path
                        d={
                            type === 'pot'
                                ? 'M0 40V11m-6 8 6-8 6 8'
                                : 'M-18-26l11 12h-7m7 0v-7M-3-26l11 12H1m7 0v-7'
                        }
                    />
                </g>
            );
        return (
            <g stroke="currentColor" strokeWidth="2.4" fill="none">
                <path d={leads} />
                <circle r="19" fill="var(--surface)" />
                <text y="4" fill="currentColor" stroke="none" fontSize="12" textAnchor="middle">
                    {labels[type] ?? 'RGB'}
                </text>
            </g>
        );
    }
    return (
        <g className="physical-part" textAnchor="middle" fontFamily="var(--mono)" fontSize="10">
            <path d={leads} stroke="#b2c4cd" strokeWidth="5" fill="none" />
            {type === 'servo' ? (
                <>
                    <rect
                        x="-26"
                        y="-20"
                        width="52"
                        height="40"
                        rx="5"
                        fill="#226bd4"
                        stroke="#134392"
                        strokeWidth="2"
                    />
                    <circle r="13" fill="url(#part-metal)" />
                    <g transform={`rotate(${(live?.angle ?? 90) - 90})`}>
                        <path d="M-7 0L-4-29H4L7 0Z" fill="#fff" />
                        <circle r="7" fill="#eee" />
                        <circle r="3" fill="#7a8493" />
                        {[-12, -18, -24].map((y) => (
                            <circle key={y} cy={y} r="1.8" fill="#8397b1" />
                        ))}
                    </g>
                </>
            ) : type === 'ldr' ? (
                <>
                    <circle r="18" fill="#ffe2a3" stroke="#d0b789" strokeWidth="2" />
                    <path
                        d="M-12-7V7H-6V-12H0V12H6V-7H12V7"
                        stroke="#974626"
                        strokeWidth="3"
                        fill="none"
                    />
                </>
            ) : type === 'pot' ? (
                <>
                    <rect
                        x="-20"
                        y="-19"
                        width="40"
                        height="40"
                        rx="4"
                        fill="#0074b7"
                        stroke="#05294e"
                        strokeWidth="2"
                    />
                    <circle r="15" fill="url(#part-metal)" />
                    <path
                        transform={`rotate(${((live?.setting ?? setting ?? 50) - 50) * 2.7})`}
                        d="M0 2V-14"
                        stroke="#152737"
                        strokeWidth="4"
                    />
                </>
            ) : type === 'rgb' ? (
                <>
                    <circle r="18" fill={live?.level ? live.color : '#d0d9e1'} />
                    <circle r="18" fill="url(#part-glass)" />
                    <path d="M-14 16h28" stroke="#c5ccd6" strokeWidth="4" />
                </>
            ) : type === 'buzzer' ? (
                <>
                    <circle r="19" fill="url(#part-black)" stroke="#111924" strokeWidth="2" />
                    <circle r="6" fill="#050911" stroke="#627386" />
                    <text x="-11" y="3" fill="#fff">
                        +
                    </text>
                    {live?.level > 0 && (
                        <path
                            d="M17-11q10 11 0 22M22-16q14 16 0 32"
                            stroke="#ffa825"
                            strokeWidth="3"
                            fill="none"
                        />
                    )}
                </>
            ) : type === 'vibration' || type === 'coin' ? (
                <>
                    <circle r="19" fill="url(#part-metal)" stroke="#677886" strokeWidth="2" />
                    <circle r="15" fill="none" stroke="#acb5bc" />
                    <text y="4" fill="#283545">
                        {type === 'coin' ? '+ 3V' : 'M'}
                    </text>
                </>
            ) : type === 'meter' || type === 'supply' ? (
                <>
                    <rect
                        x="-30"
                        y="-18"
                        width="60"
                        height="36"
                        rx="4"
                        fill={type === 'meter' ? '#f19813' : '#697684'}
                        stroke="#192b3a"
                    />
                    <rect x="-26" y="-14" width="52" height="21" rx="2" fill="#142832" />
                    <text y="0" fill="#7ef6d2" transform={`rotate(${-angle})`}>
                        {type === 'meter' && live ? live.voltage.toFixed(2) + 'V' : value}
                    </text>
                    <path d="M-22 12h8m-4-4v8M14 12h8" stroke="#fff" strokeWidth="2" />
                </>
            ) : (
                <>
                    <path
                        d="M-23-14Q0-27 23-14V17H-23Z"
                        fill={type === 'moisture' ? '#28744f' : 'url(#part-black)'}
                        stroke="#121d2a"
                        strokeWidth="2"
                    />
                    {type === 'pir' ? (
                        <circle r="15" fill="#fff" />
                    ) : (
                        <text transform={`rotate(${-angle})`} y="4" fill="#e1e5e6">
                            {labels[type]}
                        </text>
                    )}
                </>
            )}
        </g>
    );
}
