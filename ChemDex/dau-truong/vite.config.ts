import { chemicalNamesPlugin } from '../scripts/chemical-names.mjs';
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig(() => {
  return {
    // Only the protocol choice is public. Never include the service account in the client.
    define: { 'import.meta.env.VITE_ARENA_SERVER': JSON.stringify(process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim() ? '1' : '0') },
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