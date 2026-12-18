import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync } from 'fs';

// The version people see in the app (Profile) is the Android versionName, so they always match.
const appVersion = readFileSync(path.resolve(__dirname, 'android/app/build.gradle'), 'utf8').match(/versionName\s+"([^"]+)"/)?.[1] || 'dev';

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Split rarely-changing libraries out of the app bundle so updates download less.
        manualChunks: {
          react: ['react', 'react-dom'],
          motion: ['framer-motion'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
    // All API routes (auth, AI, the live database) are served by the Express server.
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        // The app's live database connection (WebSocket at /api/live).
        ws: true,
      },
    },
  },
});
