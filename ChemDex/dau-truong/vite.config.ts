import { chemicalNamesPlugin } from '../scripts/chemical-names.mjs';
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig(() => {
  return {
    cacheDir: path.resolve(__dirname, "../.cache/vite/arena"),
    base: '/dau-truong/',
    plugins: [chemicalNamesPlugin(),react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      outDir: 'dist',
    },
  };
});