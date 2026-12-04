import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { mockApiPlugin } from './mock/mockApiPlugin.js';

// `npm run dev:mock` runs the real Apps Script code (../apps-script/*.gs) inside
// an in-memory Sheets simulator so the whole app can be tried without Google.
export default defineConfig(({ mode }) => ({
  base: mode === 'demo' ? './' : '/',
  plugins: [react(), mode === 'mock' ? mockApiPlugin() : null].filter(Boolean),
  server: { port: 5173 }
}));
