import { chemicalNamesPlugin } from '../../../scripts/chemical-names.mjs';
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
    cacheDir: path.resolve(__dirname, "../../../.cache/vite/ocr"),
  base: "/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/",

  plugins: [chemicalNamesPlugin(),react(), tailwindcss()],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },

  server: {
    hmr: process.env.DISABLE_HMR !== "true",
    watch: process.env.DISABLE_HMR === "true" ? null : {},
  },

  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.source.html"),
      },
    },
  },
});
