import { useRef, useState } from 'react';
import { Component, Materials } from './Parts';
import {
    canPlace,
    footprint,
    contacts,
    makeComponent,
    margin,
    pitch,
    position,
    resolve,
    samePoint,
} from './model';

function pointerPosition(event) {
    const svg = event.currentTarget;
    const point = new DOMPoint(event.clientX, event.clientY);
    return point.matrixTransform(svg.getScreenCTM().inverse());
}

function snap(point) {
    return {
        x: Math.round((point.x - margin) / pitch),
        y: Math.round((point.y - margin) / pitch),
    };
}

function wirePath(start, end, board, verticalFirst, viaY) {
    const from = position(start);
    const to = position(end);
    if (viaY !== undefined) {
        const lane = margin + pitch * viaY;
        const r = board
            ? Math.min(
                  12,
                  Math.abs(from.x - to.x) / 2,
                  Math.abs(lane - from.y),
                  Math.abs(lane - to.y),
              )
            : 0;
        const dx = Math.sign(to.x - from.x) * r;
        const first = Math.sign(lane - from.y) * r;
        const last = Math.sign(to.y - lane) * r;
        return `M${from.x} ${from.y} V${lane - first} q0 ${first} ${dx} ${first} H${to.x - dx} q${dx} 0 ${dx} ${last} V${to.y}`;
    }
    const route = verticalFirst ? `V${to.y} H${to.x}` : `H${to.x} V${to.y}`;
    if (!board) return `M${from.x} ${from.y} ${route}`;
    const radius = Math.min(18, Math.abs(to.x - from.x), Math.abs(to.y - from.y));
    const dx = Math.sign(to.x - from.x) * radius;
    const dy = Math.sign(to.y - from.y) * radius;
    const corner = verticalFirst
        ? `V${to.y - dy} q0 ${dy} ${dx} ${dy} H${to.x}`
        : `H${to.x - dx} q${dx} 0 ${dx} ${dy} V${to.y}`;
    return `M${from.x} ${from.y} ${corner}`;
}

function Wire({ wire, board, selected, components }) {
    const path = wirePath(
        resolve(wire.from, components),
        resolve(wire.to, components),
        board,
        wire.verticalFirst,
        wire.viaY,
    );
    return (
        <g data-wire={wire.id} className="circuit-wire">
            <path
                d={path}
                stroke={selected ? 'var(--blue)' : 'transparent'}
                strokeWidth="14"
                opacity=".35"
            />
            {board && <path d={path} stroke="#071d34" strokeWidth="8" opacity=".85" />}
            <path d={path} stroke={wire.color} strokeWidth={board ? 6 : 3.5} />
            {board && (
                <path
                    d={path}
                    stroke="white"
                    strokeWidth="1.5"
                    opacity=".45"
                    transform="translate(0 -1.5)"
                />
            )}
        </g>
    );
}

function visibleContacts(circuit) {
    const pins = contacts(circuit.components);
    const points = new Map();
    const mounted = circuit.components.filter((item) => item.type !== 'breadboard');
    for (const pin of pins) {
        if (
            pin.end.id.startsWith('BB') &&
            mounted.some((item) => {
                const { halfWidth, halfHeight } = footprint(item);
                return (
                    Math.abs(pin.x - item.x) <= halfWidth && Math.abs(pin.y - item.y) <= halfHeight
                );
            })
        )
            continue;
        points.set(pin.x + ',' + pin.y, pin);
    }
    for (const wire of circuit.wires) {
        for (const end of [wire.from, wire.to]) {
            const { x, y } = resolve(end, circuit.components);
            const key = x + ',' + y;
            const pin = points.get(key) ?? { x, y, end };
            points.set(key, { ...pin, color: wire.color });
        }
    }
    return [...points.values()];
}

function Grid({ board, background }) {
    return (
        <>
            <defs>
                <pattern
                    id="circuit-grid"
                    x={board ? 0 : -pitch / 2}
                    y={board ? 0 : -pitch / 2}
                    width={pitch}
                    height={pitch}
                    patternUnits="userSpaceOnUse"
                >
                    {board ? (
                        <path d="M20 0H0V20" fill="none" stroke="#9bcfff" strokeOpacity=".18" />
                    ) : (
                        <circle cx="10" cy="10" r="1.1" fill="var(--grid-dot)" />
                    )}
                </pattern>
                <pattern id="blueprint" width="100" height="100" patternUnits="userSpaceOnUse">
                    <rect width="100" height="100" fill="url(#circuit-grid)" />
                    <path
                        d="M100 0H0V100"
                        fill="none"
                        stroke="#9bcfff"
                        strokeOpacity=".32"
                        strokeWidth="1.6"
                    />
                    <path
                        d="M0 5V0H5M95 0h5v5M0 95v5h5M95 100h5v-5"
                        fill="none"
                        stroke="#b2d8ff"
                        opacity=".43"
                        strokeWidth="2"
                    />
                </pattern>
            </defs>
            <rect {...background} fill={board ? 'url(#blueprint)' : 'url(#circuit-grid)'} />
        </>
    );
}

function PinLabel({ pin, frame, viewport }) {
    const volts = frame?.values[pin.end.id]?.pins[pin.end.pin];
    const label =
        (pin.label ?? 'Junction') + (volts === undefined ? '' : ' · ' + volts.toFixed(2) + ' V');
    const zoom = viewport.view.zoom;
    const { x, y, width: span } = viewport.background;
    const width = label.length * 7.6 + 20;
    const point = position(pin);
    const left = Math.max(x, Math.min(point.x - width / (2 * zoom), x + span - width / zoom));
    const top = point.y - y < 48 / zoom ? point.y + 16 / zoom : point.y - 43 / zoom;
    return (
        <g className="pin-tooltip" transform={`translate(${left} ${top}) scale(${1 / zoom})`}>
            <rect width={width} height="25" rx="5" />
            <text x={width / 2} textAnchor="middle" y="17">
                {label}
            </text>
        </g>
    );
}

export default function CircuitCanvas({
    circuit,
    board,
    viewport,
    running,
    frame,
    onInput,
    draggingType,
    selected,
    placement,
    wireStart,
    onSelect,
    onPlace,
    onMove,
    onContact,
    onCancel,
}) {
    const drag = useRef(null);
    const [hover, setHover] = useState(null);
    const [preview, setPreview] = useState(null);
    const [pointer, setPointer] = useState(null);
    const { canvas, view, setView, viewBox, background } = viewport;
    const components = circuit.components.map((part) => (part.id === preview?.id ? preview : part));
    components.sort((a, b) => Number(b.type === 'breadboard') - Number(a.type === 'breadboard'));
    const pins = visibleContacts({ ...circuit, components });
    const start = wireStart && resolve(wireStart, components);
    const ghost =
        placement && pointer && makeComponent(placement.type, components, pointer, placement.angle);

    function dragOver(event) {
        if (!draggingType) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        setPointer(snap(pointerPosition(event)));
    }

    function drop(event) {
        if (!draggingType) return;
        event.preventDefault();
        onPlace(snap(pointerPosition(event)), draggingType);
        setPointer(null);
        canvas.current.focus({ preventScroll: true });
    }

    function pointerDown(event) {
        if (event.button !== 0 || !event.isPrimary) return;
        const svg = event.currentTarget;
        const point = pointerPosition(event);
        const cell = snap(point);
        const hit = event.target.closest('[data-contact], [data-part], [data-wire]');
        svg.focus({ preventScroll: true });
        if (running && hit) {
            const id = hit.dataset.part ?? pins[Number(hit.dataset.contact)]?.end.id;
            const item = components.find((part) => part.id === id);
            onSelect(id);
            if (item?.type === 'button') {
                onInput(id, true);
                drag.current = { type: 'press', id };
                svg.setPointerCapture(event.pointerId);
            }
            if (item?.type === 'switch') onInput(id, !frame?.values[id]?.closed);
            return;
        }
        if (placement && !running) {
            onPlace(cell);
            setPointer(null);
            return;
        }
        if (hit?.hasAttribute('data-contact')) {
            const end = pins[Number(hit.dataset.contact)].end;
            setPointer(cell);
            onContact(end);
            if (!wireStart) {
                drag.current = { type: 'wire', cell };
                svg.setPointerCapture(event.pointerId);
            }
            return;
        }
        if (wireStart && !running) {
            onCancel();
            return;
        }
        if (hit?.dataset.wire) {
            onSelect(hit.dataset.wire);
            return;
        }
        if (hit?.dataset.part) {
            const part = components.find((item) => item.id === hit.dataset.part);
            onSelect(part.id);
            drag.current = { type: 'part', part, cell };
        } else {
            onSelect(null);
            drag.current = {
                type: 'pan',
                x: event.clientX,
                y: event.clientY,
                view,
            };
        }
        svg.setPointerCapture(event.pointerId);
    }

    function pointerMove(event) {
        if (!event.isPrimary) return;
        const cell = snap(pointerPosition(event));
        const action = drag.current;
        if (action?.type === 'pan') {
            const dx = (event.clientX - action.x) / action.view.zoom;
            const dy = (event.clientY - action.y) / action.view.zoom;
            setView({ ...action.view, x: action.view.x - dx, y: action.view.y - dy });
        } else if (action?.type === 'part') {
            const candidate = {
                ...action.part,
                x: action.part.x + cell.x - action.cell.x,
                y: action.part.y + cell.y - action.cell.y,
            };
            setPreview(candidate);
        } else if (placement || start) {
            setPointer((previous) => (previous && samePoint(previous, cell) ? previous : cell));
        }
    }

    function cancelDrag() {
        if (drag.current?.type === 'press') onInput(drag.current.id, false);
        drag.current = null;
        setPreview(null);
    }

    function pointerUp(event) {
        const action = drag.current;
        if (!action || !event.isPrimary) return;
        if (action.type === 'part' && preview && !samePoint(preview, action.part)) {
            onMove(preview);
        }
        if (action.type === 'wire') {
            const cell = snap(pointerPosition(event));
            const target = pins.find((pin) => samePoint(pin, cell));
            if (target && !samePoint(cell, action.cell)) onContact(target.end);
        }
        cancelDrag();
    }

    return (
        <svg
            className="circuit-canvas"
            data-board={board}
            data-drawing={Boolean(start || placement)}
            ref={canvas}
            viewBox={viewBox}
            onDragOver={dragOver}
            onDragLeave={() => setPointer(null)}
            onDrop={drop}
            tabIndex={0}
            aria-label={board ? 'Circuit editor' : 'Schematic editor'}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerUp}
            onPointerLeave={() => setPointer(null)}
            onLostPointerCapture={cancelDrag}
            onPointerCancel={cancelDrag}
        >
            <Grid board={board} background={background} />
            <Materials />
            {components.map((part) => (
                <Component
                    key={part.id}
                    part={part}
                    live={frame?.values[part.id]}
                    board={board}
                    selected={selected === part.id}
                    blocked={preview?.id === part.id && !canPlace(part, circuit)}
                />
            ))}
            {circuit.wires.map((wire) => (
                <Wire
                    key={wire.id}
                    wire={wire}
                    components={components}
                    board={board}
                    selected={selected === wire.id}
                />
            ))}
            {pins.map((pin, i) => {
                const point = position(pin);
                const active =
                    start && (samePoint(start, pin) || (pointer && samePoint(pointer, pin)));
                return (
                    <g
                        key={i}
                        className="circuit-pin"
                        data-contact={i}
                        onPointerEnter={() => setHover(i)}
                        onPointerLeave={() => setHover(null)}
                        data-powered={frame?.values[pin.end.id]?.pins[pin.end.pin] > 1.6}
                        data-socket={pin.end.id?.startsWith('BB')}
                        transform={`translate(${point.x} ${point.y})`}
                        data-active={Boolean(active)}
                    >
                        <circle r="9.5" fill="transparent" />
                        <circle r={board ? 4.6 : 5.2} className="pin-ring" />
                        {pin.color && !active && <circle r="3.2" fill={pin.color} />}
                    </g>
                );
            })}
            {pins[hover] && !placement && !preview && (
                <PinLabel pin={pins[hover]} frame={frame} viewport={viewport} />
            )}
            {start && pointer && (
                <path className="pending-wire" d={wirePath(start, pointer, board)} />
            )}
            {ghost && (
                <g opacity=".65" pointerEvents="none">
                    <Component
                        part={ghost}
                        board={board}
                        selected
                        blocked={!canPlace(ghost, circuit)}
                    />
                </g>
            )}
        </svg>
    );
}
