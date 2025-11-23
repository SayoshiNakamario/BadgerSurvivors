import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

export default defineConfig({
    base: '/game/', // Set base path for subdirectory deployment
    plugins: [
        react(),
        nodePolyfills({
            include: ['events', 'net', 'tls'],
            globals: {
                Buffer: false,
                global: false,
                process: false,
            },
        })
    ],
    server: {
        port: 3000,
        open: true
    },
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        target: 'esnext' // Support top-level await
    },
    optimizeDeps: {
        exclude: [
            'cashscript',
            '@bitauth/libauth',
            '@cashscript/utils',
            '@mr-zwets/bchn-api-wrapper',
            'pako'
        ],
        include: [
            'semver', // Force Vite to pre-bundle semver as ESM
            '@electrum-cash/network' // Allow Vite to optimize this since we import it directly
        ],
        esbuildOptions: {
            target: 'esnext', // Support top-level await
            format: 'esm',
            mainFields: ['module', 'main']
        }
    }
});

