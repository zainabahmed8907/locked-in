import { copyFileSync, mkdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import tailwindcss from "@tailwindcss/vite";
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from "vite-plugin-pwa";

// The Etsy buyer deliverable (`build` / `build:demo`) stays a single self-contained
// .html file that works offline via file:// — no service worker, no manifest, no
// public/ assets copied alongside it.
// `build:web` is the separately-hosted Netlify copy and is the only mode that becomes
// an installable PWA, since a service worker needs real asset files to precache and
// cannot register at all under file://.
// `build:demo-web` is a second, separately-hosted Netlify copy: same single-file build
// as the Etsy deliverable (demo data, read-only), used as the "try before you buy" link
// on the Etsy listing.

/** Only for demo-web: retitles the page and marks it noindex, without touching the shared index.html used by every other mode. */
function demoWebHtml(): Plugin {
  return {
    name: 'demo-web-html',
    transformIndexHtml(html) {
      return html
        .replace(/<title>.*<\/title>/, '<title>Locked In Demo</title>')
        .replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n  </head>');
    },
    closeBundle() {
      mkdirSync('dist-demo-web', { recursive: true });
      copyFileSync('demo-web-assets/_headers', 'dist-demo-web/_headers');
    },
  };
}

export default defineConfig(({ mode }) => {
  const isWeb = mode === 'web';
  const isDemoWeb = mode === 'demo-web';
  const isDemoData = mode === 'demo' || isDemoWeb;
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
      ...(isDemoWeb ? [demoWebHtml()] : []),
    ],
    define: { __DEMO__: JSON.stringify(isDemoData), __READONLY__: JSON.stringify(isDemoWeb) },
    base: isWeb ? '/' : './',
    publicDir: isWeb ? 'web-public' : false,
    build: {
      outDir: isWeb ? 'dist-web' : isDemoWeb ? 'dist-demo-web' : mode === 'demo' ? 'dist-demo' : 'dist',
      target: 'es2020',
      chunkSizeWarningLimit: 4000,
    },
  };
});
