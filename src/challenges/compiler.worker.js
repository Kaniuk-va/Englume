import { compilerJob } from '../circuit/sketch';
import { runSimulation } from '../circuit/runtime';
import { Clang, compile, getCompilerInvocation, setUpSysroot } from 'browsercc';
import sysrootUrl from 'browsercc/dist/sysroot.tar?url';
import clangUrl from 'browsercc/dist/clang.wasm?url';
import { ConsoleStdout, File, OpenFile, WASI } from '@bjorn3/browser_wasi_shim';

const outputLimit = 64 * 1024;
let toolchain;

async function loadBinary(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Cannot load compiler resources.');
    return response.arrayBuffer();
}

async function checkSyntax({ source, fileName, flags }) {
    // Reuse the compiler files and driver arguments between edits, skipping the linker.
    if (!toolchain || toolchain.fileName !== fileName) {
        const [wasmBinary, sysroot, invocation] = await Promise.all([
            loadBinary(clangUrl),
            loadBinary(sysrootUrl),
            getCompilerInvocation(fileName, '', flags),
        ]);
        const args = invocation.compilerArgs.filter((arg) => arg !== '-emit-obj');
        toolchain = { fileName, wasmBinary, sysroot, args: [...args, '-fsyntax-only'] };
    }
    let output = '';
    const clang = await Clang({
        wasmBinary: toolchain.wasmBinary,
        printErr: (line) => {
            output += line + '\n';
        },
    });
    setUpSysroot(clang, toolchain.sysroot);
    clang.FS.writeFile(fileName, source);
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

    const wasi = new WASI(
        ['main'],
        [],
        [new OpenFile(new File(stdin)), new ConsoleStdout(write), new ConsoleStdout(write)],
    );
    const program = await WebAssembly.instantiate(module, {
        wasi_snapshot_preview1: wasi.wasiImport,
    });
    const exitCode = wasi.start(program);
    return { output: output + decoder.decode(), exitCode };
}

self.onmessage = async ({ data }) => {
    try {
        if (data.action === 'simulate' && !data.type) {
            await runSimulation(null, data, '');
            return;
        }
        const job = compilerJob(data.source, data.type);
        if (data.action === 'check') {
            self.postMessage({ output: await checkSyntax(job) });
            return;
        }
        const { module, compileOutput } = await compile(job);

        if (!module) {
            self.postMessage({ status: 'Compilation failed', output: compileOutput });
            return;
        }

        if (data.action === 'simulate') {
            await runSimulation(module, data, compileOutput);
            return;
        }
        if (data.action === 'submit') {
            self.postMessage({
                status: 'Compiled successfully',
                output:
                    compileOutput + 'No tests are configured yet. Your solution was not graded.',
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
