import test from 'node:test';
import assert from 'node:assert/strict';
import { solveRatio } from '../src/ratioInputs.mjs';

for (const [kind, values] of Object.entries({
  percent:[10,100,10], yield:[8,10,80], molar:[0.5,2,0.25], dilution:[2,100,0.5,400]
})) test(kind + ' solves each blank independently', () => {
  values.forEach((value,i) => {
    assert.equal(solveRatio(kind,values.with(i,NaN),i).result,value);
  });
});
test('invalid or ambiguous input cannot produce a result', () => {
  for (const [kind,values,i] of [
    ['percent',[11,10,NaN],2], ['percent',[0,NaN,0],1],
    ['yield',[1,0,NaN],2], ['molar',[-1,2,NaN],2],
    ['dilution',[2,100,4,NaN],3], ['yield',[1e308,0.01,NaN],2]
  ]) assert.ok(solveRatio(kind,values,i).error);
  assert.match(solveRatio('yield',[11,10,NaN],2).warning,/100%/);
  assert.equal(solveRatio('molar',[0,2,NaN],2).result,0);
});
