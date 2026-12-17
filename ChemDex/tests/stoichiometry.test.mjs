import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAmounts, parseEquation } from '../shared/chemistry/stoichiometry.mjs';

test('requires two balanced molecular sides with positive integer coefficients', () => {
  for (const input of ['H2+O2=H2O', '0Fe=0Fe', 'H2++O2=H2O2', 'Xx=Xx',
    'H2=H2=H2', '=H2', 'H2=H2+', '9007199254740992H=9007199254740992H',
    'H2<b>=H2<b>', 'CO=Co', 'H2=H2O']) assert.equal(parseEquation(input), null, input);
  assert.deepEqual(parseEquation('2 H₂ + O₂ → 2 H₂O').map(r => r.coefficient), [2,1,2]);
  assert.equal(parseEquation('Ca(OH)2 + 2HCl -> CaCl2 + 2H2O').length, 4);
  assert.equal(parseEquation('(NH4)2SO4(aq) + BaCl2(aq) = BaSO4(s) + 2NH4Cl(aq)').length, 4);
});

test('scales amounts from either side without mutating measurements', () => {
  const rows = parseEquation('2H2 + O2 = 2H2O');
  rows[2].mass = 36;
  rows[2].molarMass = 18;
  rows[0].molarMass = 2;
  assert.deepEqual(calculateAmounts(rows).map(r => [r.moles,r.mass]), [[2,4],[1,null],[2,36]]);
  rows[2].mass = 72;
  assert.equal(calculateAmounts(rows)[1].moles, 2);
  assert.equal(rows[1].moles, null);
  rows[2].mass = 1.8e-7;
  assert.ok(Math.abs(calculateAmounts(rows)[1].moles - 5e-9) < 1e-20);
});

test('rejects invalid quantities and conflicting measurements without overwriting', () => {
  const rows = parseEquation('2H2+O2=2H2O');
  assert.throws(() => calculateAmounts(rows), /Nhập/);
  rows[0].moles = 2;
  for (const field of ['moles', 'molarMass', 'mass']) {
    for (const value of [0, -1, NaN, Infinity]) {
      rows[1][field] = value;
      assert.throws(() => calculateAmounts(rows), /lớn hơn/);
    }
    rows[1][field] = null;
  }
  rows[1].mass = 32;
  assert.throws(() => calculateAmounts(rows), /khối lượng mol/);
  rows[1].molarMass = 32;
  rows[1].moles = 2;
  assert.throws(() => calculateAmounts(rows), /không khớp/);
  assert.equal(rows[1].moles, 2);
  rows[1].moles = 1;
  assert.equal(calculateAmounts(rows)[2].moles, 2);
});
