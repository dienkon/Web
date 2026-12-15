import test from 'node:test';
import assert from 'node:assert/strict';
import { previousStructures, resolveStructure } from '../platform/structure-links.mjs';
import records from '../shared/structure-catalog.generated.json' with {type:'json'};
import compounds from '../shared/compounds.json' with {type:'json'};
import report from '../shared/structure-generation-report.json' with {type:'json'};

test('old lab links resolve only to their original identity, independent of index', () => {
  const all = [...compounds,...records,...report.solutes].reverse();
  for (const [id,[formula,label]] of previousStructures) {
    const candidates = all.filter(row => row.lab && row.formula === formula && row.aliases?.includes(label));
    const entry = resolveStructure(all,id);
    if (!candidates.length && Number(id.slice(6)) >= 475) {
      assert.equal(entry,undefined);
      continue;
    }
    assert.equal(entry?.formula,formula,id);
    assert.ok(entry.aliases.includes(label),id);
  }
  assert.equal(resolveStructure(all,'lab3d-336').formula,'CuSO4·5H2O');
  assert.equal(resolveStructure(all,'lab3d-999999'),undefined);
});

test('a reused index cannot silently select another compound', () => {
  const wrong = {id:'lab3d-336',formula:'H2O',aliases:['water']};
  const row = {lab:true,id:'hydrate',formula:'CuSO4·5H2O',aliases:['CuSO4·5H2O']};
  assert.equal(resolveStructure([wrong],wrong.id),undefined);
  assert.equal(resolveStructure([wrong,row],wrong.id),row);
  assert.equal(resolveStructure([row,{...row,id:'duplicate'}],wrong.id),undefined);
});
