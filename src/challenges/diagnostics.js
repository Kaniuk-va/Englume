import { editor, MarkerSeverity } from 'monaco-editor/editor';
import CompilerWorker from './compiler.worker.js?worker';

function parseDiagnostics(model, output) {
    const markers = [];
    const pattern = /^main\.c:(\d+):(\d+): (fatal error|error|warning): (.+)$/gm;
    for (const [, row, column, level, message] of output.matchAll(pattern)) {
        const lineNumber = Number(row);
        if (lineNumber < 1 || lineNumber > model.getLineCount()) continue;
        const line = model.getLineContent(lineNumber);
        // Clang reports UTF-8 byte offsets. Monaco counts UTF-16 code units.
        const bytes = new TextEncoder().encode(line);
        const prefix = new TextDecoder().decode(bytes.subarray(0, Number(column) - 1));
        const startColumn = Math.max(1, Math.min(prefix.length + 1, line.length));
        const word = model.getWordAtPosition({ lineNumber, column: startColumn });
        markers.push({
            source: 'Clang',
            message,
            severity: level === 'warning' ? MarkerSeverity.Warning : MarkerSeverity.Error,
            startLineNumber: lineNumber,
            endLineNumber: lineNumber,
            startColumn,
            endColumn: Math.max(startColumn + 1, word?.endColumn ?? 0),
        });
    }
    return markers;
}

export function watchDiagnostics(model, starterCode, type) {
    let worker;
    let timer;
    let checking = false;
    let pending = false;

    function check() {
        if (checking) {
            pending = true;
            return;
        }
        const version = model.getVersionId();
        worker ??= new CompilerWorker();
        checking = true;
        worker.onmessage = ({ data }) => {
            checking = false;
            if (version === model.getVersionId() && data.status !== 'Error') {
                editor.setModelMarkers(model, 'clang', parseDiagnostics(model, data.output));
            }
            if (pending) {
                pending = false;
                check();
            }
        };
        worker.onerror = () => {
            worker.terminate();
            worker = null;
            checking = false;
        };
        worker.postMessage({ action: 'check', type, source: model.getValue() });
    }

    function schedule() {
        clearTimeout(timer);
        pending = false;
        editor.setModelMarkers(model, 'clang', []);
        if (model.getValueLength() && model.getValue() !== starterCode) {
            timer = setTimeout(check, 700);
        }
    }

    const listener = model.onDidChangeContent(schedule);
    schedule();
    return () => {
        listener.dispose();
        clearTimeout(timer);
        worker?.terminate();
    };
}
