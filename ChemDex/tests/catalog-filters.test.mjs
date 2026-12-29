import test from 'node:test';
import assert from 'node:assert/strict';
import { auditProductFilters } from '../scripts/audit-product-filters.mjs';
import { readFileSync } from 'node:fs';

test('catalog filter chips match solid and gas products', () => {
  const {entries}=JSON.parse(readFileSync(new URL('../shared/reaction-catalog.generated.json',import.meta.url)));
  const audit=auditProductFilters(entries);
  assert.deepEqual(audit.errors,[]);
  assert.ok(audit.counts.gases>0 && audit.counts.solids>0);
});

test('flag missing, duplicate and unexpected products even if array sizes match', () => {
  const entry={id:'test',observation_vi:'Có khí.',products:[
    {formula:'A',phase:'g'},{formula:'B',phase:'g'},{formula:'C',phase:'aq'}
  ]};
  for(const gases of [['A'],['A','A'],['A','C'],undefined]){
    const audit=auditProductFilters([{...entry,effects:{gases,solids:[]}}]);
    assert.equal(audit.errors.length,1);
    assert.match(audit.errors[0],/effects.gases/);
  }
  assert.deepEqual(auditProductFilters([{...entry,effects:{gases:['B','A'],solids:[]}}]).errors,[]);
});

test('Fe + CuSO4 describes the observation separately from the simulated coating texture', () => {
  const lesson = lab => JSON.parse(readFileSync(new URL('../'+lab+'/src/data/curriculum/reactions.vi.json',import.meta.url)))
    .reactions.find(r=>r.id==='fe_cuso4');
  const a=lesson('lab-3d'), b=lesson('lab-2d');
  assert.deepEqual(a,b);
  assert.match(a.observation_vi,/nâu đỏ/);
  assert.equal(a.observationGuide.evolution_vi,a.observation_vi);
  assert.doesNotMatch([a.observation_vi,a.explanation_vi,a.scientificReview.finding_vi].join(' '),/µm|satin/);
  assert.ok(a.scientificReview.references.some(r=>new URL(r.url).hostname.endsWith('.ncert.nic.in')));
  assert.equal(a.scientificReview.quantitativeCalibration,'not_validated');
});
