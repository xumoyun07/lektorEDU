import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// root is this folder, not the process cwd, so `vite --config web/vite.config.ts` works from the repo root
const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root,
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    // Z: is a network-ish drive: native file watching throws EBUSY on atomic writes,
    // so poll instead and ignore editor temp folders
    watch: { usePolling: true, interval: 300, ignored: ['**/*.tmp', '**/.*.tmpdir/**'] },
    proxy: { '/api': { target: 'http://localhost:5555', changeOrigin: true } },
  },
  build: { outDir: 'dist', emptyOutDir: true },
});