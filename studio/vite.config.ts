import { createRequire } from 'node:module';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rq = createRequire(import.meta.url);
const monacoEditorPlugin =
  rq('vite-plugin-monaco-editor').default as typeof import('vite-plugin-monaco-editor').default;

export default defineConfig({
  plugins: [react(), monacoEditorPlugin({})],
  root: '.',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
  },
  server: {
    port: 5173,
    strictPort: false,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4987',
        changeOrigin: false,
      },
    },
  },
});
