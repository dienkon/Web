import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  cacheDir: path.resolve(__dirname, "../.cache/vitest/lab-3d"),
  test: {
    fsModuleCachePath: path.resolve(__dirname, '../.cache/vitest/lab-3d/modules'),
    globals: true,
    environment: 'node',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
