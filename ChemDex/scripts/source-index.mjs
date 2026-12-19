import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { readFile } from 'node:fs/promises';

process.chdir(resolve(import.meta.dirname, '..'));
const paths = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '.'],
  { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).split('\0').filter(Boolean);
const files = [...new Set(paths)].filter(file => existsSync(file)).sort();
const readmes = files.filter(file => /(^|\/)README\.md$/i.test(file));
const broken = [];
for (const file of readmes) {
  const source = readFileSync(file, 'utf8').replace(/^```[^]*?^```.*$/gm, '');
  for (const match of source.matchAll(/\]\(([^)\s]+)\)|(?:href|src)="([^"]+)"/g)) {
    const href = match[1] ?? match[2];
    if (/^(?:[a-z]+:|\/|#)/i.test(href)) continue;
    const target = decodeURIComponent(href.split(/[?#]/)[0]);
    if (!existsSync(join(dirname(file), target))) broken.push(file + ' → ' + target);
  }
}
console.log(readmes.length, 'README ·', files.length, 'tệp ·', broken.length, 'đường dẫn bị thiếu');
if (broken.length) {
  console.error(broken.join('\n'));
  process.exitCode = 1;
}
if (!process.argv.includes('--check')) {
  const groups = new Map();
  function add(folder, row) {
    if (!groups.has(folder)) {
      groups.set(folder, []);
      if (folder !== '.') add(dirname(folder), [folder, -1, 'Thư mục']);
    }
    groups.get(folder).push(row);
  }
  async function describe(file) {
    const size = statSync(file).size;
    const ext = extname(file).slice(1).toLowerCase();
    let detail = '';
    if (size < 512000 && /^(?:[cm]?[jt]sx?|md|html|rs|py|json)$/.test(ext)) {
      const source = await readFile(file, 'utf8');
      if (ext === 'json') {
        try {
          const value = JSON.parse(source);
          const sample = Array.isArray(value) ? value[0] : value;
          const keys = sample && typeof sample === 'object' ? Object.keys(sample) : [];
          const count = Array.isArray(value) ? value.length + ' phần tử' : keys.length + ' trường';
          detail = [count, ...keys.slice(0, 8)].join(' · ');
        } catch {
          detail = 'Không đọc được dưới dạng JSON chuẩn';
        }
      } else if (ext === 'md') detail = source.match(/^#\s+(.+)$/m)?.[1] ?? '';
      else if (ext === 'html') detail = source.match(/<title[^>]*>([^<]+)/i)?.[1] ?? '';
      else {
        const names = source.matchAll(/^(?:export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|type|interface|enum)|(?:pub )?fn|def|class)\s+([\w$]+)/gm);
        detail = [...new Set(Array.from(names, m => m[1]))].join(', ');
        const imports = source.matchAll(/(?:from\s+|import\s*\(?\s*)['"]([.][^'"]+)['"]/g);
        const dependencies = [...new Set(Array.from(imports, m => m[1]))];
        if (dependencies.length) detail += (detail ? ' · ' : '') + 'Dùng ' + dependencies.join(', ');
      }
    }
    return [file, size, detail];
  }
  for (let i = 0; i < files.length; i += 32) {
    const batch = await Promise.all(files.slice(i, i + 32).map(describe));
    for (const row of batch) add(dirname(row[0]), row);
  }
  const rows = [...groups.values()].flat();
  for (const row of rows) {
    if (row[1] < 0) row[2] = groups.get(row[0]).length + ' mục';
  }
  const data = JSON.stringify(rows).replaceAll('<', '\\u003c');
  const html = readFileSync('scripts/source-index.html', 'utf8').replace('/*DATA*/[]', () => data);
  mkdirSync('.cache', { recursive: true });
  writeFileSync('.cache/source-index.html', html);
  console.log(groups.size, 'thư mục ·', resolve('.cache/source-index.html'));
}
