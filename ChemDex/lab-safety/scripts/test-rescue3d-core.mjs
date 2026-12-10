import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const folder = path.resolve('.browser-review/rescue3d-tests');
await mkdir(folder, { recursive: true });
const bundle = path.join(folder, 'rescue3d-core-checks.cjs');
await build({
  entryPoints: ['scripts/rescue3d-core-checks.ts'],
  outfile: bundle,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  logLevel: 'warning',
});
await import(pathToFileURL(bundle).href);
