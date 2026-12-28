import { useEffect, useRef, useState } from 'react';
import CompilerWorker from './compiler.worker.js?worker';

export default function useCompiler() {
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

    function start(source, action) {
        if (activeWorker.current) return;
        if (!source.trim()) {
            setResult({ status: 'Enter C code in the editor first.' });
            return;
        }

        const worker = new CompilerWorker();
        const job = { worker };
        activeWorker.current = job;
        setResult({ status: 'Compiling', busy: true });

        function finish(response) {
            if (activeWorker.current !== job) return;
            cleanup();
            setResult(response);
        }

        // Allow time for the initial toolchain download, then limit program execution.
        job.timer = setTimeout(() => finish({ status: 'Compilation timed out' }), 120000);
        worker.onmessage = ({ data }) => {
            if (activeWorker.current !== job) return;
            if (data.status === 'Running') {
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
        worker.postMessage({ source, action, input });
    }

    return { start, stop, input, setInput, result };
}
