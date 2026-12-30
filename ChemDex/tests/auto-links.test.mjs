import test from 'node:test';
import assert from 'node:assert/strict';
import {LAB_REACTIONS} from '../shared/chemistry/study-links.mjs';
import {resolveAutoExperiment as link} from '../shared/chemistry/auto-links.mjs';
import programs from '../shared/chemistry/auto-links.generated.mjs';

test('every legacy periodic table equation now launches an automatic program', () => {
  for (const [,equation] of LAB_REACTIONS) {
    const target = link(equation);
    assert.ok(programs.some(([id]) => id === target?.id), equation);
    assert.equal(target.href, '/lab-3d/?mode=auto&reaction='+target.id);
  }
  assert.equal(link('2NaOH + 2HCl → 2H₂O + 2NaCl').id,'hcl_naoh');
  assert.equal(link('Cu + 4HNO3 → Cu(NO3)2 + 2H2O + 2NO2').id,'cu_hno3_conc');
  assert.equal(link('3Cu + 8HNO3 → 3Cu(NO3)2 + 4H2O + 2NO').id,'cu_hno3_dil');
});
test('automatic launches reject conflicts and unsupported transformations', () => {
  for (const eq of ['HCl + NaOH ⇌ H2O + NaCl','HCl + NaOH → H2O + KCl',
    'HCl + NaOH → 2H2O + NaCl','NaOH(s) → NaOH(aq)','Cu + 4HNO3(dil) → Cu(NO3)2 + 2H2O + 2NO2',
    'AgNO3 + NaCl → AgCl(aq) + NaNO3','Cu + 2HCl → CuCl2 + H2']) assert.equal(link(eq),null,eq);
  assert.equal(link('HCl + NaOH → NaCl + H2O','formal'),null);
});
