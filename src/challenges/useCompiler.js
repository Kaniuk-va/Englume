import { useEffect, useRef, useState } from 'react';
import CompilerWorker from './compiler.worker.js?worker';

export default function useCompiler(circuit, target, combined) {
    const code = useRef(null);
    const type = combined ? target?.type : undefined;
    const activeWorker = useRef(null);
    const [input, setInput] = useState('');
    const [result, setResult] = useState(null);

    function cleanup() {
        const job = activeWorker.current;
        if (!job) return;
        clearTimeout(job.timer);
        job.worker.terminate();
        activeWorker.current = null;
    }

    useEffect(() => cleanup, []);

    function stop() {
        cleanup();
        setResult({ status: 'Stopped' });
    }

    function sendInput(id, value) {
        if (activeWorker.current?.ready)
            activeWorker.current.worker.postMessage({ action: 'input', id, value });
    }

    function onEdit() {
        if (!activeWorker.current?.simulation) return;
        cleanup();
        setResult({ status: 'Code changed. Restart simulation to load your edits.' });
    }

    function start(action) {
        const simulation = action === 'simulate' || (action === 'run' && Boolean(type));
        const source = code.current?.getValue() ?? '';
        if (activeWorker.current) return;
        if ((!simulation || type) && !source.trim()) {
            setResult({ status: 'Enter C code in the editor first.' });
            return;
        }

        const worker = new CompilerWorker();
        const job = { worker, simulation };
        activeWorker.current = job;
        setResult({
            status: simulation && !type ? 'Starting' : 'Compiling',
            busy: true,
            simulation,
        });

        function finish(response) {
            if (activeWorker.current !== job) return;
            cleanup();
            setResult(response);
        }

        // Allow time for the initial toolchain download, then limit program execution.
        job.timer = setTimeout(() => finish({ status: 'Compilation timed out' }), 120000);
        worker.onmessage = ({ data }) => {
            if (activeWorker.current !== job) return;
            if (data.status === 'Simulating') {
                job.ready = true;
                clearTimeout(job.timer);
                job.timer = setTimeout(
                    () =>
                        finish({
                            status: 'Sketch stopped responding. Check for an infinite loop.',
                        }),
                    10000,
                );
                setResult({ ...data, busy: true, simulation: true });
            } else if (data.status === 'Running') {
                clearTimeout(job.timer);
                job.timer = setTimeout(() => finish({ status: 'Time limit exceeded' }), 5000);
                setResult({ ...data, busy: true });
            } else {
                finish(data);
            }
        };
        worker.onerror = (event) => {
            finish({ status: 'Compiler error', output: event.message });
        };
        worker.postMessage({
            source,
            action: simulation ? 'simulate' : action,
            input,
            type,
            target: target?.id,
            circuit: simulation ? circuit : undefined,
        });
    }

    return { start, stop, input, setInput, result, code, onEdit, sendInput, type };
}
