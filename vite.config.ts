import { defineConfig } from 'vite';
import tailwindcss from "@tailwindcss/vite";
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from "vite-plugin-pwa";

// The Etsy buyer deliverable (`build` / `build:demo`) stays a single self-contained
// .html file that works offline via file:// — no service worker, no manifest.
// `build:web` is the separately-hosted Netlify copy and is the only mode that becomes
// an installable PWA, since a service worker needs real asset files to precache and
// cannot register at all under file://.
export default defineConfig(({ mode }) => {
  const isWeb = mode === 'web';
  return {
    plugins: [
      tailwindcss(),
      react(),
      ...(isWeb
        ? [VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['icons/*.png'],
            workbox: { globPatterns: ['**/*.{html,css,js,ico,png,svg,woff2}'] },
            manifest: {
              name: 'Locked In: Assignment & Study Planner',
              short_name: 'Locked In',
              description: 'Offline-first assignment, exam and study planner.',
              start_url: '.',
              scope: '.',
              display: 'standalone',
              background_color: '#f6f5ff',
              theme_color: '#6d5dfc',
              icons: [
                { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
                { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
                { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
          })]
        : [viteSingleFile()]),
    ],
    define: { __DEMO__: JSON.stringify(mode === 'demo') },
    base: isWeb ? '/' : './',
    build: {
      outDir: isWeb ? 'dist-web' : mode === 'demo' ? 'dist-demo' : 'dist',
      target: 'es2020',
      chunkSizeWarningLimit: 4000,
    },
  };
});
