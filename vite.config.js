import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative base + HashRouter = works on GitHub Pages with a custom domain
  // (https://your-domain.com/) AND on https://<user>.github.io/<repo>/ without changes.
  base: './',
  server: {
    open: '/',
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Split large libraries into separately-cached files for faster repeat visits
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          forms: ['react-hook-form', 'zod', '@tanstack/react-table'],
        },
      },
    },
  },
});
