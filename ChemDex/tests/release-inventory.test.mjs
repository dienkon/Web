import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, rmSync, mkdirSync, appendFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {packageTools} from '../scripts/offline.mjs';
import {inventory,differences} from '../scripts/verify-release.mjs';

test('snapshot checks offline payloads and catches changed non-offline files', t => {
  const dir = mkdtempSync(join(tmpdir(),'release-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  for (const key of ['index.html','nguyen-to.html','manifest.webmanifest']) writeFileSync(join(dir,key),key);
  mkdirSync(join(dir,'tien-ich'));
  writeFileSync(join(dir,'tien-ich/index.html'),'ok');
  packageTools(dir);
  const old = inventory(dir);
  assert.deepEqual(differences(old,inventory(dir)),[]);
  writeFileSync(join(dir,'extra.txt'),'x');
  assert.deepEqual(differences(old,inventory(dir)),['extra.txt']);
  appendFileSync(join(dir,'index.html'),'bad');
  assert.throws(() => inventory(dir),/Invalid offline file/);
  packageTools(dir);
  appendFileSync(join(dir,'sw.js'),'bad');
  assert.throws(() => inventory(dir),/version mismatch/);
});
