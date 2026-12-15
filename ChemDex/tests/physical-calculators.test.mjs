import test from 'node:test';
import assert from 'node:assert/strict';
import { arrhenius, gibbs, nernst, equilibrium, beerLambert } from '../shared/chemistry/physical-calculators.mjs';

test('Nernst uses a default only for missing temperature, and positive integral electrons', () => {
  const args = { e0: .4, n: 2, q: 1 };
  assert.equal(nernst(args).E, .4);
  assert.ok(Math.abs(nernst({ ...args, q: 10 }).E - .37042) < .00001);
  for (const invalid of [{ n: .2 }, { n: 0 }, { q: 0 }, { t: -1 }, { t: 0 }, { q: Infinity }])
    assert.ok(nernst({ ...args, ...invalid }).error);
});
test('equilibrium distinguishes omitted species, invalid concentration and K = 1', () => {
  const args = { ca: 1, cb: 1, cc: 1, cd: 1 };
  assert.equal(equilibrium(args).K, 1);
  assert.ok(equilibrium({ ...args, ca: 0 }).error);
  assert.ok(equilibrium({ ...args, cb: -1 }).error);
  assert.ok(Math.abs(equilibrium({ ca: 2, a: 2, b: 0, cc: 3, d: 0 }).K - .75) < 1e-12);
});
test('Arrhenius checks inverse temperature and zero activation energy', () => {
  assert.equal(arrhenius({ A: 10, ea: 0, t: 300 }).k, 10);
  assert.ok(arrhenius({ k: 10, A: 10, ea: 0 }).error);
  for (const t of [0, -1, Infinity]) assert.ok(arrhenius({ A: 1, ea: 0, t }).error);
  assert.ok(Math.abs(arrhenius({ A: 10, ea: 2494.2, k: 10 / Math.E }).t - 300) < 1e-9);
});
test('Gibbs converts entropy units and handles singular inverse', () => {
  assert.equal(gibbs({ h: 30, s: 100, t: 300 }).g, 0);
  assert.equal(gibbs({ h: 30, s: 100, g: 0 }).t, 300);
  assert.ok(gibbs({ h: 30, s: 100, t: 0 }).error);
  assert.ok(gibbs({ h: 30, s: 0, g: 30 }).error);
});
test('absorbance conversions retain percent units and reject zero optical path', () => {
  assert.equal(beerLambert({ a: 1 }, 'a').t, 10);
  assert.equal(beerLambert({ t: 10 }, 't').a, 1);
  assert.equal(beerLambert({ e: 10, c: .05, l: 2 }, 'l').a, 1);
  for (const invalid of [{ t: 0 }, { t: 101 }, { a: -1 }, { l: 0 }, { e: -1 }])
    assert.ok(beerLambert(invalid).error);
});
