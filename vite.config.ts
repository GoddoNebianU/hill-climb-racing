import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs so the project can be served from a GitHub Pages subpath.
  base: './',
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1800,
  },
});
