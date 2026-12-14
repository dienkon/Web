import fs from "node:fs";
import { chemicalNamesPlugin } from '../../../scripts/chemical-names.mjs';
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
    cacheDir: path.resolve(__dirname, "../../../.cache/vite/ocr"),
  base: "/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/",

  plugins: [chemicalNamesPlugin(),react(), tailwindcss(), {
    name: "offline-ocr",
    apply: "build",
    generateBundle() {
      for (const asset of [
        "tesseract.js/dist/worker.min.js",
        "tesseract.js-core/tesseract-core-lstm.wasm.js",
        "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
        "@tesseract.js-data/vie/4.0.0_best_int/vie.traineddata.gz",
      ]) {
        this.emitFile({
          type: "asset",
          fileName: "ocr/" + path.basename(asset),
          source: fs.readFileSync(path.resolve(__dirname, "node_modules", asset)),
        });
      }
    },
  }],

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
