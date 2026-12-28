import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';

export default defineConfig({
    base: './',
    // browsercc locates its WASM binaries and sysroot relative to its own modules.
    optimizeDeps: {
        exclude: ['browsercc'],
        include: ['@bjorn3/browser_wasi_shim'],
    },
    worker: { format: 'es' },
    plugins: [react(), svgr({ svgrOptions: { dimensions: true, jsxRuntime: 'automatic' } })],
});
