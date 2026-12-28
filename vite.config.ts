import { playgamaBridge } from '@playgama/bridge/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [playgamaBridge({ mode: 'local' })],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
});
