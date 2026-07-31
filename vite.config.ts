import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative asset URLs, so the built app runs from any sub-path without being
  // told the repository name. GitHub Pages serves a project site from
  // `/<repo>/`, and hard-coding that would break the moment the repo is
  // renamed, forked, or served from a custom domain. Combined with HashRouter
  // (see `src/App.tsx`) the document path never changes after load, so
  // relative references stay valid for the whole session.
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // fileURLToPath (not URL.pathname) because the repository path contains a
      // space and would otherwise be percent-encoded — Task 0 risk R9.
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: Number(process.env.PORT) || 4180,
  },
});
