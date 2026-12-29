import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'assets/public',
  server: {
    port: 5173,
    host: '127.0.0.1'
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    target: 'es2022',
    minify: false
  },
  optimizeDeps: {
    include: ['big.js']
  }
});
