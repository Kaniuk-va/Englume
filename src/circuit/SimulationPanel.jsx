import { parts } from './catalog';

export function LiveValue({ part, live, onInput }) {
    if (!live) return null;
    const config = parts[part.type];
    if (part.type === 'servo')
        return (
            <span>
                {Math.round(live.angle)}° · {live.voltage.toFixed(2)} V
            </span>
        );
    if (config.rows)
        return (
            <span>
                {config.name} · {config.voltage} V
            </span>
        );
    if (config.range) {
        const [min, max, unit] = config.range;
        return (
            <>
                <input
                    type="range"
                    aria-label={config.name}
                    min={min}
                    max={max}
                    value={live.setting}
                    onChange={(event) => onInput(part.id, Number(event.target.value))}
                />
                <span>
                    {live.setting}
                    {unit}
                </span>
                <span>{live.voltage.toFixed(2)} V</span>
            </>
        );
    }
    if (part.type === 'button')
        return <span>{live.closed ? 'Pressed' : 'Hold the button on the canvas'}</span>;
    if (part.type === 'switch')
        return (
            <button className="switch-value" onClick={() => onInput(part.id, !live.closed)}>
                {live.closed ? 'Closed' : 'Open'}
            </button>
        );
    return (
        <span>
            {live.voltage.toFixed(2)} V · {(live.current * 1000).toFixed(2)} mA
        </span>
    );
}

export function Measurements({ circuit, frame }) {
    if (!frame) return null;
    return (
        <div className="measurements">
            {frame.warnings.map((text) => (
                <div className="circuit-warning" key={text}>
                    {text}
                </div>
            ))}
            {circuit.components.map((part) => {
                const value = frame.values[part.id];
                const config = parts[part.type];
                if (!value || config.rows) return null;
                return (
                    <div className="reading" key={part.id}>
                        <b>{part.id}</b>
                        <span>{config.name}</span>
                        <span>{value.voltage.toFixed(2)} V</span>
                        <span>{(value.current * 1000).toFixed(2)} mA</span>
                    </div>
                );
            })}
        </div>
    );
}

export function SimulationPanel({ compiler, boards, target, onTarget, combined, onStart }) {
    const { result } = compiler;
    const active = result?.simulation;
    const error =
        !active &&
        result?.status &&
        !['Stopped', 'Compiled successfully'].includes(result.status) &&
        result.status;
    const warning = result?.frame?.warnings[0];
    return (
        <div className="simulation-panel">
            <button
                type="button"
                className="simulate"
                data-active={!!active}
                disabled={result?.busy && !active}
                onClick={active ? compiler.stop : onStart}
            >
                <svg
                    width="15"
                    height="15"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                >
                    <path d={active ? 'M3 3h10v10H3z' : 'M4 2l10 6-10 6z'} />
                </svg>
                {active ? 'Stop simulation' : 'Start simulation'}
            </button>
            {warning ? (
                <span className="circuit-warning" title={warning}>
                    {warning}
                </span>
            ) : active ? (
                <span role="status">
                    {result.frame
                        ? 'Live · ' + (combined && target ? target.id : 'DC')
                        : result.status + '…'}
                </span>
            ) : combined && boards.length > 1 ? (
                <select
                    aria-label="Program board"
                    value={target.id}
                    onChange={(e) => onTarget(e.target.value)}
                >
                    {boards.map((b) => (
                        <option value={b.id} key={b.id}>
                            {b.id} · {parts[b.type].name}
                        </option>
                    ))}
                </select>
            ) : error ? (
                <span className="simulation-error" title={result.output ?? error}>
                    {result.output?.split('\n')[0] || error}
                </span>
            ) : (
                <span>{combined && target ? parts[target.type].name : 'DC circuit'}</span>
            )}
        </div>
    );
}
