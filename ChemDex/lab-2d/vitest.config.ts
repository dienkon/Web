import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  cacheDir: path.resolve(__dirname, "../.cache/vitest/lab-2d"),
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@shared': path.resolve(__dirname, '../shared'),
    },
  },
  test: {
    fsModuleCachePath: path.resolve(__dirname, '../.cache/vitest/lab-2d/modules'),
    globals: true,
    environment: 'node',
  },
});
