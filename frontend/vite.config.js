import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Écoute sur le réseau local; localhost reste utilisable même sans Wi-Fi.
    host: '0.0.0.0',
    port: 5173,
    open: false
  }
});
