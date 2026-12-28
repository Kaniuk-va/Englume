import { Clang, compile, getCompilerInvocation, setUpSysroot } from 'browsercc';
import sysrootUrl from 'browsercc/dist/sysroot.tar?url';
import clangUrl from 'browsercc/dist/clang.wasm?url';
import { ConsoleStdout, File, OpenFile, WASI } from '@bjorn3/browser_wasi_shim';

const outputLimit = 64 * 1024;
const flags = ['--driver-mode=gcc', '-std=c11', '-Wall'];
let toolchain;

async function loadBinary(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Cannot load compiler resources.');
    return response.arrayBuffer();
}

async function checkSyntax(source) {
    // Reuse the compiler files and driver arguments between edits, skipping the linker.
    if (!toolchain) {
        const [wasmBinary, sysroot, invocation] = await Promise.all([
            loadBinary(clangUrl),
            loadBinary(sysrootUrl),
            getCompilerInvocation('main.c', '', flags),
        ]);
        const args = invocation.compilerArgs.filter((arg) => arg !== '-emit-obj');
        toolchain = { wasmBinary, sysroot, args: [...args, '-fsyntax-only'] };
    }
    let output = '';
    const clang = await Clang({
        wasmBinary: toolchain.wasmBinary,
        printErr: (line) => { output += line + '\n'; },
    });
    setUpSysroot(clang, toolchain.sysroot);
    clang.FS.writeFile('main.c', source);
    // Emscripten prepends the executable name to the argument array.
    clang.callMain([...toolchain.args]);
    return output;
}

async function execute(module, input) {
    const stdin = new TextEncoder().encode(input);
    const decoder = new TextDecoder();
    let output = '';

    function write(bytes) {
        if (output.length + bytes.length > outputLimit) {
            throw new Error('Program output exceeded 64 KB.');
        }
        output += decoder.decode(bytes, { stream: true });
    }

    const wasi = new WASI(['main'], [], [
        new OpenFile(new File(stdin)),
        new ConsoleStdout(write),
        new ConsoleStdout(write),
    ]);
    const program = await WebAssembly.instantiate(module, {
        wasi_snapshot_preview1: wasi.wasiImport,
    });
    const exitCode = wasi.start(program);
    return { output: output + decoder.decode(), exitCode };
}

self.onmessage = async ({ data }) => {
    try {
        if (data.action === 'check') {
            self.postMessage({ output: await checkSyntax(data.source) });
            return;
        }
        const { module, compileOutput } = await compile({
            source: data.source,
            fileName: 'main.c',
            flags,
        });

        if (!module) {
            self.postMessage({ status: 'Compilation failed', output: compileOutput });
            return;
        }

        if (data.action === 'submit') {
            self.postMessage({
                status: 'Compiled successfully',
                output: compileOutput + 'No tests are configured yet. Your solution was not graded.',
            });
            return;
        }

        self.postMessage({ status: 'Running' });
        const { output, exitCode } = await execute(module, data.input);
        self.postMessage({
            status: 'Exited with code ' + exitCode,
            output: compileOutput + output,
        });
    } catch (error) {
        self.postMessage({ status: 'Error', output: error.message });
    }
};
