import { defineConfig } from 'vite';
import tailwindcss from "@tailwindcss/vite";
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  plugins: [tailwindcss(), react(), viteSingleFile()],
  define: { __DEMO__: JSON.stringify(mode === 'demo') },
  base: './',
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', target: 'es2020', chunkSizeWarningLimit: 4000 },
}));
