import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const API_URL = process.env['API_URL'] ?? 'http://localhost:3000';

// The API has no CORS: the browser talks to /api on its own origin and Vite forwards it, so dev and e2e need no API change.
const apiProxy = {
  '/api': { target: API_URL, changeOrigin: true, rewrite: (path: string): string => path.replace(/^\/api/, '') },
};

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  resolve: { tsconfigPaths: true },
  server: { port: Number(process.env['PORT'] ?? 5173), strictPort: true, proxy: apiProxy },
  preview: { port: 4173, strictPort: true, proxy: apiProxy },
});
