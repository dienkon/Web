import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export function inventory(root) {
  const base = resolve(root);
  const files = {};
  function visit(directory) {
    const entries = readdirSync(directory,{withFileTypes:true}).sort((a,b) => a.name < b.name ? -1 : 1);
    for (const entry of entries) {
      const path = join(directory,entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile()) {
        const key = relative(base,path).split(sep).join('/');
        files[key] = createHash('sha256').update(readFileSync(path)).digest('hex');
      } else throw Error('Unexpected link or device ' + path);
    }
  }
  visit(base);
  const script = readFileSync(join(base,'sw.js'),'utf8');
  const line = script.slice(0,script.indexOf('\n'));
  if (!line.startsWith('self.bundle=') || !line.endsWith(';')) throw Error('Missing offline manifest');
  const {urls,checksums,bytes,version} = JSON.parse(line.slice('self.bundle='.length,-1));
  if (!urls.length || new Set(urls).size !== urls.length || Object.keys(checksums).length !== urls.length)
    throw Error('Duplicate or missing offline URL');
  let size = 0;
  const hash = createHash('sha256');
  for (const url of urls) {
    const key = url.slice(1) + (url.endsWith('/') ? 'index.html' : '');
    if (!url.startsWith('/') || !Object.hasOwn(files,key) || files[key] !== checksums[url])
      throw Error('Invalid offline file ' + url);
    const data = readFileSync(join(base,key));
    size += data.length;
    hash.update(key).update(data);
  }
  const actual = hash.update(script.slice(line.length+1)).digest('hex').slice(0,20);
  if (size !== bytes || actual !== version) throw Error('Offline size or version mismatch');
  return {version,bytes,urls,files};
}

export function differences(a,b) {
  const changed = new Set([...Object.keys(a.files),...Object.keys(b.files)]);
  return [...changed].filter(name => a.files[name] !== b.files[name]);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [destination, baseline] = process.argv.slice(2);
  if (!destination) throw Error('Expected output JSON and optional previous JSON');
  const snapshot = inventory('dist');
  writeFileSync(destination,JSON.stringify(snapshot,null,2) + '\n',{flag:'wx'});
  console.log(snapshot.version, Object.keys(snapshot.files).length, 'files', snapshot.urls.length, 'offline URLs',snapshot.bytes,'bytes');
  if (baseline) {
    const old = JSON.parse(readFileSync(baseline,'utf8'));
    const changed = differences(old,snapshot);
    console.log(changed.length,'changed files',changed.slice(0,30));
    if (changed.length || old.version !== snapshot.version || JSON.stringify(old.urls) !== JSON.stringify(snapshot.urls))
      process.exitCode = 1;
  }
}
