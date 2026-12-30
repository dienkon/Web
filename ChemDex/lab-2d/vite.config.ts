import { chemicalNamesPlugin } from '../scripts/chemical-names.mjs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';

export default defineConfig(() => {
  const sharedRoot = path.resolve(__dirname, '../shared');
  return {
    cacheDir: path.resolve(__dirname, "../.cache/vite/lab-2d"),
    plugins: [
      chemicalNamesPlugin(),
      react(),
      tailwindcss(),
      {
        name: 'serve-shared-json-dev',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const cleanUrl = req.url?.split('?')[0] ?? '';
            if (cleanUrl.startsWith('/shared/') && cleanUrl.endsWith('.json')) {
              const target = path.resolve(sharedRoot, cleanUrl.slice('/shared/'.length));
              if (target.startsWith(sharedRoot) && fs.existsSync(target)) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                fs.createReadStream(target).pipe(res);
                return;
              }
            }
            next();
          });
        },
      },
    ],
    base: '/lab-2d/',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@shared': path.resolve(__dirname, '../shared'),
      },
    },
    server: {
      port: 5174,
      open: false,
      fs: {
        allow: ['..'],
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules')) return 'vendor';
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'node',
    },
  };
});

