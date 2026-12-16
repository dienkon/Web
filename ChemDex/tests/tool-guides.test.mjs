import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TOOL_GUIDES, findGuideForRoute, normalizeGuideRoute } from '../platform/tool-guides.js';

const features = JSON.parse(fs.readFileSync('data/features/main.json', 'utf8')).features;

test('every ChemDex module and every tien-ich feature has a detailed Vietnamese step-by-step guide', () => {
  assert.ok(TOOL_GUIDES.length >= 31, `expected >= 31 guides, got ${TOOL_GUIDES.length}`);
  const seenHrefs = new Set();
  for (const guide of TOOL_GUIDES) {
    assert.ok(guide.id && guide.title && guide.purpose, `missing fields on ${guide.id}`);
    assert.ok(Array.isArray(guide.steps) && guide.steps.length >= 3, `${guide.id} needs >= 3 steps`);
    assert.ok(guide.example?.input && guide.example?.output, `${guide.id} needs example input & output`);
    assert.ok(Array.isArray(guide.formulas) && guide.formulas.length >= 1, `${guide.id} needs formulas`);
    assert.ok(Array.isArray(guide.tips) && guide.tips.length >= 1, `${guide.id} needs tips`);
    const norm = normalizeGuideRoute(guide.href);
    assert.ok(!seenHrefs.has(norm), `duplicate guide href ${norm}`);
    seenHrefs.add(norm);
  }

  for (const feature of features) {
    const matched = findGuideForRoute(feature.href);
    assert.equal(
      normalizeGuideRoute(matched.href),
      normalizeGuideRoute(feature.href),
      `missing dedicated guide for feature ${feature.id} (${feature.href})`,
    );
  }

  for (const route of ['/', '/trung-tam/tai-lieu-so/', '/trung-tam/cong-dong/', '/tien-ich/', '/tien-ich/cau-truc-3d/', '/lab-2d/', '/lab-3d/', '/lab-safety/', '/dau-truong/']) {
    const matched = findGuideForRoute(route);
    assert.equal(normalizeGuideRoute(matched.href), normalizeGuideRoute(route), `missing guide for ${route}`);
  }
});
