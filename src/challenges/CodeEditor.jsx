import { starterSketch } from '../circuit/sketch';
import { useLayoutEffect, useRef } from 'react';
import { editor } from 'monaco-editor/editor';
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import 'monaco-editor/editor/browser/coreCommands';
import 'monaco-editor/languages/definitions/cpp/register';
import 'monaco-editor/features/tokenization/register';
import 'monaco-editor/features/bracketMatching/register';
import 'monaco-editor/features/clipboard/register';
import 'monaco-editor/features/codicon/register';
import 'monaco-editor/features/comment/register';
import 'monaco-editor/features/contextmenu/register';
import 'monaco-editor/features/find/register';
import 'monaco-editor/features/hover/register';
import { watchDiagnostics } from './diagnostics';
import 'monaco-editor/features/indentation/register';
import 'monaco-editor/features/linesOperations/register';
import 'monaco-editor/features/wordOperations/register';
import 'monaco-editor/features/toggleTabFocusMode/register';

globalThis.MonacoEnvironment = {
    getWorker: () => new EditorWorker(),
};

editor.defineTheme('englume-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [],
    colors: {
        'editor.background': '#131F35',
        'editor.lineHighlightBackground': '#1A2C51',
        'editorLineNumber.foreground': '#93A6C6',
    },
});

const helloWorld = `#include <stdio.h>

int main(void) {
    printf("Hello, world!\\n");
    return 0;
}
`;

// Retain drafts across panel swaps even if the browser blocks session storage.
const unsavedDrafts = new Map();

function readDraft(key, starterCode) {
    if (unsavedDrafts.has(key)) return unsavedDrafts.get(key);
    try {
        const draft = sessionStorage.getItem(key);
        return draft === null || draft === helloWorld ? starterCode : draft;
    } catch {
        return starterCode;
    }
}

export default function CodeEditor({ challengeId, dark, compiler }) {
    const starterCode = challengeId === 3 ? starterSketch : helloWorld;
    const container = useRef(null);
    const editorRef = useRef(null);
    const busy = compiler.result?.busy;

    useLayoutEffect(() => {
        const key = 'englume.code.' + challengeId;
        const instance = editor.create(container.current, {
            value: readDraft(key, starterCode),
            language: challengeId === 3 ? 'cpp' : 'c',
            ariaLabel: 'C code editor',
            automaticLayout: true,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            fontFamily: 'Consolas, monospace',
            fontSize: 15,
            lineHeight: 23,
            lineNumbersMinChars: 3,
            padding: { top: 10, bottom: 10 },
            tabSize: 4,
            insertSpaces: true,
            detectIndentation: false,
        });

        editorRef.current = instance;
        compiler.code.current = instance;
        const listener = instance.onDidChangeModelContent(compiler.onEdit);

        function saveDraft() {
            const text = instance.getValue();
            try {
                sessionStorage.setItem(key, text);
                unsavedDrafts.delete(key);
            } catch {
                unsavedDrafts.set(key, text);
            }
        }

        window.addEventListener('pagehide', saveDraft);
        return () => {
            window.removeEventListener('pagehide', saveDraft);
            listener.dispose();
            compiler.code.current = null;
            saveDraft();
            editorRef.current = null;
            instance.dispose();
        };
    }, [challengeId]);

    useLayoutEffect(() => {
        editor.setTheme(dark ? 'englume-dark' : 'vs');
    }, [dark, challengeId]);

    useLayoutEffect(
        () =>
            watchDiagnostics(
                editorRef.current.getModel(),
                starterCode,
                compiler.type ?? (challengeId === 3 ? 'arduino' : undefined),
            ),
        [challengeId, compiler.type, starterCode],
    );

    function resetCode() {
        const instance = editorRef.current;
        const model = instance.getModel();
        if (model.getValue() !== starterCode) {
            instance.pushUndoStop();
            instance.executeEdits('reset', [
                { range: model.getFullModelRange(), text: starterCode },
            ]);
            instance.pushUndoStop();
        }
        instance.setPosition({ lineNumber: 1, column: 1 });
        instance.setScrollPosition({ scrollTop: 0, scrollLeft: 0 });
        instance.focus();
    }

    return (
        <>
            <button
                className="reset-code"
                type="button"
                onClick={resetCode}
                title="Reset to starter code"
                aria-label="Reset to starter code"
            >
                <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 4v6h6M3.5 10a9 9 0 1 1 1.3 7" />
                </svg>
            </button>
            <div className="code-editor" ref={container} />
            <div className="code-actions">
                <button type="button" onClick={busy ? compiler.stop : () => compiler.start('run')}>
                    <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                        <path d={busy ? 'M5 5h14v14H5z' : 'M6 4l13 8-13 8z'} />
                    </svg>
                    {busy ? 'Stop' : 'Run'}
                </button>
                <button
                    type="button"
                    className="submit-code"
                    disabled={busy}
                    onClick={() => compiler.start('submit')}
                    title="Check compilation. Grading is not available yet."
                >
                    <svg className="line" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5" />
                    </svg>
                    Submit
                </button>
            </div>
        </>
    );
}
