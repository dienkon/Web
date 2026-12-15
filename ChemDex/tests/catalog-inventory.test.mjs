import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { build } from 'esbuild';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const docs = read('docs/SOURCE_MAP.md');
test('element manifest resolves exactly the published element files', () => {
  const rows = JSON.parse(read('data/manifest.json'));
  const files = readdirSync(new URL('../data/elements/', import.meta.url))
    .filter(file => file.endsWith('.json')).map(file => 'elements/' + file);
  assert.deepEqual(rows.map(r => r.file).sort(), files.sort());
  assert.equal(new Set(rows.map(r => r.number)).size,118);
  for (const row of rows) {
    const data = JSON.parse(read('data/' + row.file));
    assert.deepEqual([data.number,data.symbol],[row.number,row.symbol],row.file);
  }
  assert.ok(docs.includes(files.length + ' tệp JSON hồ sơ nguyên tố'));
});

test('catalog counts in documentation match actual routes', async () => {
  const {outputFiles} = await build({
    entryPoints:['platform/catalog.js'], format:'esm', bundle:true, write:false,
  });
  const {tools} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
  const {features} = JSON.parse(read('data/features/main.json'));
  for (const key of ['id','href']) assert.equal(new Set(tools.map(t => t[key])).size,tools.length);
  for (const feature of features) {
    assert.ok(tools.some(t => t.href === feature.href && t.id === feature.id),feature.id);
    assert.ok(existsSync(new URL('..' + feature.href,import.meta.url)),feature.href);
  }
  assert.ok(docs.includes((tools.length-features.length) + ' mục khám phá/thực hành với ' + features.length + ' công cụ'));
  assert.ok(read('README.md').includes('**' + tools.length + ' mục** gồm ' + features.length + ' công cụ'));
});
