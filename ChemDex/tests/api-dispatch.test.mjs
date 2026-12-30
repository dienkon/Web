import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const outDir = path.resolve('.cache/test-api-dispatch-cjs');

function compileDispatchCjs() {
  fs.rmSync(outDir, { recursive: true, force: true });
  execFileSync(
    process.execPath,
    [
      'node_modules/typescript/bin/tsc',
      '--outDir', outDir,
      '--module', 'commonjs',
      '--target', 'ES2022',
      '--esModuleInterop',
      '--resolveJsonModule',
      '--skipLibCheck',
      'api/dispatch.ts',
    ],
    { stdio: 'pipe' }
  );
  const entry = path.join(outDir, 'api/dispatch.js');
  delete require.cache[require.resolve(entry)];
  return require(entry).default;
}

async function invoke(handler, { url, method = 'GET', body, query = {}, headers = {} }) {
  let statusCode = 200;
  let payload = null;
  const responseHeaders = {};
  const res = {
    setHeader(k, v) { responseHeaders[k.toLowerCase()] = v; },
    status(c) { statusCode = c; return this; },
    json(v) { payload = v; return this; },
    end() { return this; },
  };
  await handler(
    {
      url,
      method,
      body,
      query,
      headers: { host: 'chem-dex.vercel.app', origin: 'https://chem-dex.vercel.app', ...headers },
    },
    res
  );
  return { statusCode, payload, headers: responseHeaders };
}

test('Vercel CommonJS dispatch loads cleanly with zero .mjs require crashes and serves all routes', async () => {
  const handler = compileDispatchCjs();
  try {
    const health = await invoke(handler, { url: '/api/health/', query: { __route: 'health' } });
    assert.equal(health.statusCode, 200);
    assert.equal(health.payload.status, 'ok');

    // Array __route rewrite (as Vercel sometimes passes for multi-segment :path*)
    const aiQuery = await invoke(handler, {
      url: '/api/dispatch?__route=experiment/ai-query',
      method: 'POST',
      query: { __route: ['experiment', 'ai-query'] },
      body: { substances: ['KMnO4', 'H2O2 (30%)', 'H2O'], temperature_c: 25, lang: 'vi' },
    });
    assert.equal(aiQuery.statusCode, 200);
    assert.match(aiQuery.payload.equation, /KMnO/);
    assert.ok(aiQuery.payload.operational_procedure.step_by_step.length >= 2);

    // Report review route (previously missing!)
    const review = await invoke(handler, {
      url: '/api/experiment/report-review/',
      method: 'POST',
      body: {
        lang: 'vi',
        report: {
          experimentTitle: 'Kết tủa AgCl',
          objective: 'Nhận biết ion Cl-',
          apparatus: 'Cốc 100 mL',
          observations: 'Xuất hiện kết tủa trắng vón cục ngay khi trộn.',
          chemicalEquation: 'AgNO3 + NaCl -> AgCl + NaNO3',
          ionicEquation: 'Ag^+ + Cl^- -> AgCl',
          conclusion: 'Ion bạc tạo kết tủa trắng bền AgCl với ion clorua.',
        },
      },
    });
    assert.equal(review.statusCode, 200);
    assert.ok(review.payload.score >= 7 && review.payload.score <= 10);
    assert.ok(Array.isArray(review.payload.pros) && review.payload.pros.length > 0);

    // Chain solver via dispatch
    const chain = await invoke(handler, {
      url: '/api/gemini/chain/',
      method: 'POST',
      body: { action: 'generate', start: 'S', end: 'H2SO4', minSteps: 3 },
    });
    assert.equal(chain.statusCode, 200);
    assert.equal(chain.payload.status, 'found');
    assert.equal(chain.payload.steps.length, 3);

    // Feedback & report-bug alias
    const bug = await invoke(handler, {
      url: '/api/report-bug/',
      method: 'POST',
      body: { title: 'Test report', description: 'Details' },
    });
    assert.equal(bug.statusCode, 200);
    assert.equal(bug.payload.success, true);

    // Forwarded host check works cleanly on Vercel custom domain / alias
    const forwarded = await invoke(handler, {
      url: '/api/health/',
      headers: {
        host: 'chem-dex-internal.vercel.app',
        'x-forwarded-host': 'chem-dex.vercel.app',
        origin: 'https://chem-dex.vercel.app',
      },
    });
    assert.equal(forwarded.statusCode, 200);

    // OPTIONS preflight
    const opt = await invoke(handler, { url: '/api/gemini/chat/', method: 'OPTIONS' });
    assert.equal(opt.statusCode, 204);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});
