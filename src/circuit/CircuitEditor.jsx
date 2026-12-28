import { editable, partGroups } from './catalog';
import { SimulationPanel, LiveValue, Measurements } from './SimulationPanel';
import { useEffect, useRef, useState } from 'react';
import CircuitCanvas from './CircuitCanvas';
import useViewport from './useViewport';
import { PhysicalPart, Symbol } from './Parts';
import {
    canPlace,
    colors,
    ledColors,
    makeComponent,
    nextId,
    parts,
    removeItem,
    resolve,
    samePoint,
    wireDefaults,
} from './model';
import './circuit.css';

const icons = {
    plus: 'M12 5v14M5 12h14',
    fit: 'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M8 12h8m-4-4v8',
    minus: 'M5 12h14',
    expand: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5',
    shrink: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
    undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v2',
    redo: 'm15 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v2',
    rotate: 'M20 4v6h-6m6 0a8.5 8.5 0 1 0-1 7',
    delete: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    close: 'M6 6l12 12M18 6 6 18',
};

function Tool({ icon, label, ...props }) {
    return (
        <button type="button" className="circuit-tool" title={label} aria-label={label} {...props}>
            <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                <path d={icons[icon]} />
            </svg>
        </button>
    );
}

function PartPicker({ board, onChoose, onDrag, onClear }) {
    const [search, setSearch] = useState('');
    const [group, setGroup] = useState('All');
    const choices = Object.entries(parts).filter(([type, config]) => {
        const keywords = {
            arduino: 'mcu microcontroller uno',
            esp32: 'mcu microcontroller',
            button: 'push button',
            ldr: 'light sensor',
            pot: 'variable resistor',
        };
        const label = [config.name, type, keywords[type], config.group].join(' ').toLowerCase();
        return (
            type !== 'mcu' &&
            (group === 'All' || config.group === group) &&
            label.includes(search.toLowerCase().trim())
        );
    });
    return (
        <div className="part-picker">
            <strong>Components</strong>
            <div className="parts-filter">
                <input
                    type="search"
                    aria-label="Search components"
                    placeholder="Find a part…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <select
                    aria-label="Component category"
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                >
                    {partGroups.map((name) => (
                        <option key={name}>{name}</option>
                    ))}
                </select>
            </div>
            {!choices.length && <span className="parts-empty">No matching components</span>}
            {choices.map(([type, part]) => (
                <button
                    type="button"
                    key={type}
                    data-type={type}
                    draggable
                    onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = 'copy';
                        event.dataTransfer.setData('text/plain', type);
                        onDrag(type);
                    }}
                    onDragEnd={() => onDrag(null)}
                    onClick={() => onChoose(type)}
                >
                    <svg
                        viewBox={
                            part.rows
                                ? '-175 -85 350 170'
                                : type === 'breadboard'
                                  ? '-185 -185 370 370'
                                  : '-46 -40 92 85'
                        }
                        aria-hidden="true"
                    >
                        {board ? (
                            <PhysicalPart type={type} value={part.value} />
                        ) : (
                            <Symbol type={type} />
                        )}
                    </svg>
                    {part.name}
                </button>
            ))}
            <button type="button" className="clear-circuit" onClick={onClear}>
                Clear circuit
            </button>
        </div>
    );
}

function PartValue({ part, onChange }) {
    if (part.type === 'led') {
        return (
            <select
                aria-label="LED color"
                value={part.value}
                onChange={(event) => onChange(event.target.value)}
            >
                {Object.keys(ledColors).map((color) => (
                    <option key={color}>{color}</option>
                ))}
            </select>
        );
    }
    if (part.type === 'switch') {
        return (
            <button
                type="button"
                className="switch-value"
                aria-pressed={part.value === 'Closed'}
                title="Toggle switch"
                onClick={() => onChange(part.value === 'Open' ? 'Closed' : 'Open')}
            >
                {part.value}
            </button>
        );
    }
    if (!editable.includes(part.type)) return <span>{parts[part.type].name}</span>;
    return (
        <input
            aria-label={part.id + ' value'}
            key={part.id + part.value}
            maxLength={12}
            defaultValue={part.value}
            onBlur={(event) => {
                const text = event.target.value.trim();
                if (text && text !== part.value) onChange(text);
                else event.target.value = part.value;
            }}
            onKeyDown={(event) => {
                if (event.key === 'Escape') event.target.value = part.value;
                if (event.key === 'Enter' || event.key === 'Escape') event.target.blur();
            }}
        />
    );
}

export default function CircuitEditor({ combined, model, compiler, target, boards, onTarget }) {
    const running = Boolean(compiler.result?.simulation);
    const frame = compiler.result?.frame;
    const { circuit, commit, undo, redo, canUndo, canRedo, setBoard } = model;
    const board = combined && model.board;
    const viewport = useViewport(circuit);
    const zoom = viewport.view.zoom;
    const [draggingType, setDraggingType] = useState(null);
    const [selected, setSelected] = useState(null);
    const [placement, setPlacement] = useState(null);
    const [wireStart, setWireStart] = useState(null);
    const [menu, setMenu] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [message, setMessage] = useState('');
    const root = useRef(null);
    const part = circuit.components.find((item) => item.id === selected);
    const wire = circuit.wires.find((item) => item.id === selected);

    useEffect(() => {
        if (!expanded) return;
        function escape(event) {
            if (event.key === 'Escape' && !root.current.contains(event.target)) setExpanded(false);
        }
        document.addEventListener('keydown', escape);
        return () => document.removeEventListener('keydown', escape);
    }, [expanded]);

    function select(id = null) {
        setSelected(id);
        setPlacement(null);
        setWireStart(null);
        setMenu(false);
        setMessage('');
    }

    useEffect(() => {
        if (running) select();
    }, [running]);
    function historyStep(action) {
        select();
        action();
    }

    function updatePart(next) {
        if (!canPlace(next, circuit)) {
            setMessage('Move to an empty space.');
            return;
        }
        const components = circuit.components.map((item) => (item.id === next.id ? next : item));
        commit({ ...circuit, components });
        select(next.id);
    }

    function place(point, type = placement.type) {
        const next = makeComponent(type, circuit.components, point, placement?.angle);
        setDraggingType(null);
        setMenu(false);
        if (!canPlace(next, circuit)) {
            setMessage('Move to an empty space.');
            return;
        }
        commit({ ...circuit, components: [...circuit.components, next] });
        select(next.id);
    }

    function rotate() {
        if (placement) {
            setPlacement({ ...placement, angle: (placement.angle + 90) % 360 });
        } else if (part) {
            updatePart({ ...part, angle: (part.angle + 90) % 360 });
        }
    }

    function remove() {
        if (!selected) return;
        commit(removeItem(circuit, selected));
        select();
    }

    function connect(end) {
        if (!wireStart) {
            select();
            setWireStart(end);
            return;
        }
        const from = resolve(wireStart, circuit.components);
        const to = resolve(end, circuit.components);
        select();
        if (samePoint(from, to)) return;

        const duplicate = circuit.wires.find((item) => {
            const a = resolve(item.from, circuit.components);
            const b = resolve(item.to, circuit.components);
            return (
                (samePoint(a, from) && samePoint(b, to)) || (samePoint(b, from) && samePoint(a, to))
            );
        });
        if (duplicate) {
            select(duplicate.id);
            return;
        }
        const next = {
            id: nextId(circuit.wires, 'W'),
            from: wireStart,
            to: end,
            ...wireDefaults(circuit, wireStart, end),
        };
        commit({ ...circuit, wires: [...circuit.wires, next] });
        select(next.id);
    }

    function changeWire(changes) {
        const wires = circuit.wires.map((item) =>
            item.id === selected ? { ...item, ...changes } : item,
        );
        commit({ ...circuit, wires });
    }

    function handleKey(event) {
        if (
            event.target.tagName === 'INPUT' ||
            event.target.tagName === 'SELECT' ||
            (running && event.key !== 'Escape')
        )
            return;
        const key = event.key.toLowerCase();
        if (event.ctrlKey || event.metaKey) {
            if (key !== 'z' && key !== 'y') return;
            event.preventDefault();
            historyStep(event.shiftKey || key === 'y' ? redo : undo);
        } else if (key === 'escape') {
            if (!menu && !placement && !wireStart && !selected) setExpanded(false);
            select();
        } else if (key === 'delete' || key === 'backspace') {
            event.preventDefault();
            remove();
        } else if (key === 'r') {
            rotate();
        }
    }

    function showMode(nextBoard) {
        select(selected);
        setBoard(nextBoard);
    }

    return (
        <div ref={root} className="circuit-editor" data-expanded={expanded} onKeyDown={handleKey}>
            <div className="circuit-toolbar">
                <button
                    className="add-part"
                    disabled={running}
                    aria-expanded={menu}
                    onClick={() => {
                        select();
                        setMenu(!menu);
                    }}
                >
                    <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                        <path d={icons.plus} />
                    </svg>
                    Parts
                </button>
                <Tool
                    icon="undo"
                    label="Undo"
                    disabled={running || !canUndo}
                    onClick={() => historyStep(undo)}
                />
                <Tool
                    icon="redo"
                    label="Redo"
                    disabled={running || !canRedo}
                    onClick={() => historyStep(redo)}
                />
                <span className="toolbar-space" />

                <div className="circuit-modes">
                    {combined ? (
                        <div role="group" aria-label="Circuit view">
                            <button aria-pressed={!board} onClick={() => showMode(false)}>
                                Schematic
                            </button>
                            <button aria-pressed={board} onClick={() => showMode(true)}>
                                Circuit
                            </button>
                        </div>
                    ) : (
                        <span>Schematic</span>
                    )}
                    <Tool
                        icon={expanded ? 'shrink' : 'expand'}
                        label={expanded ? 'Exit expanded view' : 'Expand circuit'}
                        onClick={() => {
                            setMenu(false);
                            setExpanded(!expanded);
                        }}
                    />
                </div>
            </div>
            <SimulationPanel
                compiler={compiler}
                boards={boards}
                target={target}
                combined={combined}
                onTarget={onTarget}
                onStart={() => {
                    select();
                    compiler.start('simulate');
                }}
            />
            <div className="circuit-stage" data-menu={menu} data-dragging={!!draggingType}>
                <CircuitCanvas
                    viewport={viewport}
                    running={running}
                    frame={frame}
                    onInput={compiler.sendInput}
                    draggingType={draggingType}
                    circuit={circuit}
                    board={board}
                    selected={selected}
                    placement={draggingType ? { type: draggingType, angle: 0 } : placement}
                    wireStart={wireStart}
                    onSelect={select}
                    onPlace={place}
                    onMove={updatePart}
                    onContact={connect}
                    onCancel={() => select()}
                />
                {expanded && running && (
                    <aside className="live-parts">
                        <strong>Measurements</strong>
                        <Measurements frame={frame} circuit={circuit} />
                    </aside>
                )}
                {!running && (menu || expanded) && (
                    <>
                        <button
                            aria-label="Close parts"
                            className="picker-overlay"
                            onClick={() => setMenu(false)}
                        />
                        <PartPicker
                            board={board}
                            onDrag={(type) => {
                                if (type) {
                                    setSelected(null);
                                    setPlacement(null);
                                    setWireStart(null);
                                    setMessage('');
                                }
                                setDraggingType(type);
                            }}
                            onChoose={(type) => {
                                select();
                                setPlacement({ type, angle: 0 });
                                setMenu(false);
                                viewport.canvas.current.focus({ preventScroll: true });
                            }}
                            onClear={(event) => {
                                commit({ components: [], wires: [] });
                                event.currentTarget.closest('.part-picker').scrollTop = 0;
                                select();
                            }}
                        />
                    </>
                )}
            </div>
            <div className="circuit-inspector">
                {message ? (
                    <span role="status">{message}</span>
                ) : (
                    <>
                        {placement && (
                            <span>
                                Place {parts[placement.type].name.toLowerCase()} on the grid
                            </span>
                        )}
                        {wireStart && <span>Select the other contact</span>}
                        {!wireStart && !placement && !selected && (
                            <span className="canvas-hint">
                                {running
                                    ? 'Select a part to inspect'
                                    : 'Drag to pan · Click pins to wire'}
                            </span>
                        )}
                        {part && (
                            <>
                                <strong>{part.id}</strong>
                                {running ? (
                                    <LiveValue
                                        live={frame?.values[part.id]}
                                        part={part}
                                        onInput={compiler.sendInput}
                                    />
                                ) : (
                                    <PartValue
                                        part={part}
                                        onChange={(value) => updatePart({ ...part, value })}
                                    />
                                )}
                            </>
                        )}
                        {wire && (
                            <>
                                <strong>{wire.id}</strong>
                                {colors.map((color) => (
                                    <button
                                        className="wire-swatch"
                                        key={color}
                                        aria-label={'Wire color ' + color}
                                        aria-pressed={wire.color === color}
                                        style={{ background: color }}
                                        onClick={() => changeWire({ color })}
                                    />
                                ))}
                                <button
                                    className="wire-bend"
                                    onClick={() =>
                                        changeWire({
                                            verticalFirst: !wire.verticalFirst,
                                            viaY: undefined,
                                        })
                                    }
                                >
                                    Bend
                                </button>
                            </>
                        )}
                    </>
                )}
                <span className="toolbar-space" />
                {!running && (part || placement) && (
                    <Tool icon="rotate" label="Rotate (R)" onClick={rotate} />
                )}
                {!running && selected && <Tool icon="delete" label="Delete" onClick={remove} />}
                {(wireStart || placement || message) && (
                    <Tool icon="close" label="Cancel" onClick={() => select()} />
                )}
                <div
                    className="circuit-zoom"
                    data-busy={Boolean(message || wireStart || placement || selected)}
                >
                    <Tool
                        icon="minus"
                        label="Zoom out"
                        disabled={zoom <= 0.05}
                        onClick={() => viewport.zoomBy(0.8)}
                    />
                    <button className="zoom-value" title="Fit circuit" onClick={viewport.fit}>
                        {Math.round(zoom * 100)}%
                    </button>
                    <Tool
                        icon="plus"
                        label="Zoom in"
                        disabled={zoom >= 5}
                        onClick={() => viewport.zoomBy(1.25)}
                    />
                    <Tool icon="fit" label="Fit to view" onClick={viewport.fit} />
                </div>
            </div>
        </div>
    );
}
