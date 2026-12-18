import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: true,
  },
preview: {
host: true,
allowedHosts: true,
},
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'lucide-react'],
          'vendor-pdf': ['pdf-lib', '@pdf-lib/fontkit'],
          'vendor-storage': ['dexie', 'jszip'],
        },
      },
    },
  },
});
