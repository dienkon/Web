import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  cacheDir: path.resolve(__dirname, "../.cache/vitest/lab-3d"),
  test: {
    // Avoid Windows short-name TEMP paths when sending transforms to workers.
    fsModuleCache: process.platform === 'win32',
    maxWorkers: 3,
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
