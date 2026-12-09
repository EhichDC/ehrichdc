import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

// Laravel-Backend lokal (Docker hinter Valet). Im Dev-Server leiten wir API, Login und Logout dorthin weiter,
// damit Session-Cookie und XSRF-Token auf localhost:5173 gelten.
const backend = process.env.EDC_BACKEND ?? 'https://crm.ehrich-dc.test';
const proxy = Object.fromEntries(
  ['/api', '/login', '/logout', '/password', '/admin', '/images', '/danke', '/dankedentist', '/downloads/', '/fl/', '/labor/', '/neues-labor', '^/labor$', '/attachments', '/storage', '/img'].map((p) => [p, { target: backend, changeOrigin: true, secure: false }]),
);

export default defineConfig(({ command }) => ({
  // Seiten liegen auf oberster Ebene, nur die gebauten Dateien unter /neu/ (public/neu).
  base: command === 'build' ? '/neu/' : '/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, proxy },
  build: { outDir: '../public/neu', emptyOutDir: true },
}));
