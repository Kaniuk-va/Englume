import { Measurements } from '../circuit/SimulationPanel';
import { parts } from '../circuit/catalog';
import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import Splitter from './Splitter';
import useCompiler from './useCompiler';
import CircuitEditor from '../circuit/CircuitEditor';
import useCircuit from '../circuit/useCircuit';
import './workspace.css';

const CodeEditor = lazy(() => import('./CodeEditor'));

const task = { id: 'task', title: 'Task', icon: 'M8 5H5v16h14V5h-3M8 3h8v4H8zM9 12h6M9 16h4' };
const code = { id: 'code', title: 'Code', icon: 'm7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16' };
const circuit = { id: 'circuit', title: 'Circuit', icon: 'M1 12h4l2-6 4 12 4-12 3 6h5' };
const tests = { id: 'tests', title: 'Tests', icon: 'm3 7 2 2 4-4M12 7h9M3 16l2 2 4-4M12 16h9' };

const layouts = {
    'Embedded C': [task, code, tests],
    Electronics: [task, circuit, tests],
    'Combined systems': [task, circuit, code, tests],
};

const compactLayout = window.matchMedia('(max-width: 730px)');

function subscribeLayout(update) {
    compactLayout.addEventListener('change', update);
    return () => compactLayout.removeEventListener('change', update);
}

function panelUnderPointer(event) {
    const target = document.elementFromPoint(event.clientX, event.clientY);
    return target?.closest('.workspace-panel')?.dataset.panel;
}

export default function Workspace({ challenge, dark }) {
    const [order, setOrder] = useState(layouts[challenge.topic]);
    const combined = order.length === 4;
    const hasCode = order.includes(code);
    const circuitModel = useCircuit(order.includes(circuit) ? challenge.id : null);
    const [boardId, setBoardId] = useState(null);
    const boards = circuitModel.circuit?.components.filter((part) => parts[part.type].rows) ?? [];
    const target = boards.find((board) => board.id === boardId) ?? boards[0];
    const compiler = useCompiler(circuitModel.circuit, target, combined);

    const [dropTarget, setDropTarget] = useState(null);
    const compact = useSyncExternalStore(subscribeLayout, () => compactLayout.matches);
    const [width, setWidth] = useState(combined ? 33 : 50);
    const [height, setHeight] = useState(combined ? 25 : 33);
    const primary = compact ? height : width;
    const [editorSplit, setEditorSplit] = useState(50);
    const [rightSplit, setRightSplit] = useState(66);

    function swap(first, second) {
        if (second < 0 || second >= order.length || first === second) return;
        const next = [...order];
        [next[first], next[second]] = [next[second], next[first]];
        setOrder(next);
    }

    function renderPanel(index) {
        const { id, title, icon } = order[index];

        function startDrag(event) {
            if (event.button !== 0 || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
        }

        function previewDrop(event) {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const target = panelUnderPointer(event);
            setDropTarget(target === id ? null : target);
        }

        function finishDrag(event) {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            setDropTarget(null);
            const target = panelUnderPointer(event);
            swap(
                index,
                order.findIndex((panel) => panel.id === target),
            );
        }

        function moveWithKeyboard(event) {
            const steps = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
            const step = steps[event.key];
            if (!step) return;
            event.preventDefault();
            swap(index, index + step);
            requestAnimationFrame(() => document.getElementById('move-' + id)?.focus());
        }

        return (
            <section
                className={'workspace-panel workspace-' + id}
                data-panel={id}
                data-target={dropTarget === id}
                aria-label={title}
            >
                <h2>
                    <button
                        id={'move-' + id}
                        type="button"
                        title="Drag to swap panels or use the arrow keys"
                        aria-label={'Move ' + title + ' panel'}
                        onPointerDown={startDrag}
                        onPointerMove={previewDrop}
                        onPointerUp={finishDrag}
                        onLostPointerCapture={() => setDropTarget(null)}
                        onKeyDown={moveWithKeyboard}
                    >
                        <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                            <path d={icon} />
                        </svg>
                        {title}
                        <svg className="panel-grip" viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M5 3h1m4 0h1M5 8h1m4 0h1M5 13h1m4 0h1" />
                        </svg>
                    </button>
                </h2>
                {id === 'circuit' && (
                    <CircuitEditor
                        combined={combined}
                        model={circuitModel}
                        compiler={compiler}
                        target={target}
                        boards={boards}
                        onTarget={setBoardId}
                    />
                )}
                {id === 'code' && (
                    <Suspense fallback={<p className="editor-loading">Loading editor…</p>}>
                        <CodeEditor challengeId={challenge.id} dark={dark} compiler={compiler} />
                    </Suspense>
                )}
                {id === 'tests' && (
                    <div className="program-console">
                        {hasCode && (
                            <details>
                                <summary>Input</summary>
                                <textarea
                                    aria-label="Program input"
                                    value={compiler.input}
                                    onChange={(event) => compiler.setInput(event.target.value)}
                                    rows={2}
                                />
                            </details>
                        )}
                        <div role="status">{compiler.result?.status}</div>
                        <Measurements
                            circuit={circuitModel.circuit}
                            frame={compiler.result?.frame}
                        />
                        {compiler.result?.output && <pre>{compiler.result.output}</pre>}
                    </div>
                )}
            </section>
        );
    }

    return (
        <main
            className="workspace"
            aria-labelledby="workspace-title"
            style={{ '--primary': primary + '%' }}
        >
            {renderPanel(0)}
            <Splitter
                label="Resize main panel"
                vertical={!compact}
                value={primary}
                maxSize={combined ? 55 : compact ? 60 : 80}
                onChange={compact ? setHeight : setWidth}
            />
            <div className="workspace-stack" style={{ '--secondary': rightSplit + '%' }}>
                {combined ? (
                    <div className="workspace-editors" style={{ '--editors': editorSplit + '%' }}>
                        {renderPanel(1)}
                        <Splitter
                            label="Resize editor panels"
                            vertical={!compact}
                            value={editorSplit}
                            onChange={setEditorSplit}
                        />
                        {renderPanel(2)}
                    </div>
                ) : (
                    renderPanel(1)
                )}
                <Splitter label="Resize bottom panel" value={rightSplit} onChange={setRightSplit} />
                {renderPanel(order.length - 1)}
            </div>
        </main>
    );
}
