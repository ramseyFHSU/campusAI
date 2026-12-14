import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    // Never inline assets as data: URLs. Everything is then a same-origin
    // file, so a strict Content-Security-Policy (font-src 'self') works.
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        // Keep rarely-changing libraries in their own cached file.
        manualChunks: { vendor: ['react', 'react-dom', 'react-router-dom', 'axios'] },
      },
    },
  },
});
