import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { reactionGuide, reactionGuideErrors } from '../shared/chemistry/reaction-guide.mjs';
const catalog = JSON.parse(fs.readFileSync(new URL('../shared/reaction-catalog.generated.json', import.meta.url), 'utf8'));

test('every one of the 1000+ equations has a phase-aware sequence and honest kinetics metadata', () => {
  assert.ok(catalog.entries.length >= 1000);
  for (const entry of catalog.entries) {
    assert.deepEqual(reactionGuideErrors(entry), [], entry.id);
    const guide = reactionGuide(entry);
    assert.deepEqual(guide.stages.map(s => s.id), ['conditions', 'initiation', 'conversion', 'completion']);
    assert.ok(guide.requirements.some(r => r === entry.conditions.description_vi));
    for (const reagent of entry.reactants) assert.ok(guide.requirements.some(r => r.includes(`${reagent.formula} ở pha ${reagent.phase}`)));
    for (const product of entry.products) assert.ok(guide.stoichiometry_vi.includes(`${product.coefficient} mol ${product.formula}`));
    assert.equal(guide.rate.duration_s, null); assert.equal(guide.rate.calibrated, false);
    for (const id of guide.rate.sourceIds) assert.ok(catalog.sources[id]?.url.startsWith('https://'));
  }
});
test('gas, precipitate and combustion explanations are not interchanged', () => {
  const pick = family => catalog.entries.find(e => e.family === family);
  assert.match(reactionGuide(pick('precipitation')).requirements.join(' '), /Q > Ksp/);
  assert.match(reactionGuide(pick('neutralization')).observations_vi.join(' '), /không có sản phẩm khí/);
  assert.match(reactionGuide(pick('combustion')).stages[1].explanation_vi, /mồi hợp lệ/);
  const nh3 = catalog.entries.find(e => e.family === 'ammonium_base');
  assert.match(reactionGuide(nh3).stages[2].explanation_vi, /không tự tạo khói trắng/);
  const peroxide = catalog.entries.find(e => e.family === 'catalytic_decomposition');
  assert.match(reactionGuide(peroxide).rate.explanation_vi, /Bọt bền cần thêm chất giữ bọt/);
  assert.ok(reactionGuideErrors({ ...nh3, family: 'invented' }).length > 0);
});

test('reviewed precipitate descriptions are sourced and agree with the visual legend', async () => {
  const { precipitates } = await import('../shared/chemistry/precipitates.mjs');
  for (const p of precipitates) {
    const rows = catalog.entries.filter(e => e.family === 'precipitation' && e.effects.solids.includes(p.formula));
    assert.ok(rows.length, p.formula);
    for (const row of rows) {
      assert.ok(row.evidence.sourceIds.includes('rsc-salt-tests'), row.equation);
      assert.ok(reactionGuide(row).observations_vi.some(note => note.includes(p.color)), p.formula);
    }
  }
});

test('the saturation test uses free ion activities and net coefficients', () => {
  const entry = catalog.entries.find(e=>e.family==='precipitation' && e.products.some(p=>p.formula==='PbI2'));
  const stage = reactionGuide(entry).stages[1].explanation_vi;
  assert.ok(stage.includes('a(Pb²⁺)') && stage.includes('a(I⁻)²'),stage);
  assert.ok(stage.includes('Q < Ksp') && stage.includes('Q = Ksp') && stage.includes('Q > Ksp'));
});

test('inorganic combustion explains only products in the selected branch', () => {
  const boron = catalog.entries.find(e => e.family === 'combustion' && e.reactants.some(p=>p.formula==='B'));
  const guide = reactionGuide(boron);
  assert.match(guide.stages[2].explanation_vi, /B2O3/);
  assert.doesNotMatch(guide.mechanism_vi + guide.stages[2].explanation_vi, /CO2|H2O|chất hữu cơ/);
});

test('aqueous displacement never infers hard-to-deposit metals or solid mercury', async () => {
  const {chemicalConstraintErrors} = await import('../shared/chemistry/chemical-constraints.mjs');
  for (const formula of ['Be','Al','Mn','Cr','Hg']) {
    const row = {family:'displacement', evidence:{type:'family-rule'}, reactants:[{formula:'Mg',phase:'s'},{formula:'AlCl3',phase:'aq'}], products:[{formula,phase:'s'}]};
    assert.ok(chemicalConstraintErrors(row).length,formula);
  }
});
