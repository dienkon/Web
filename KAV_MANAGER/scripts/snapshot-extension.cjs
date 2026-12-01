const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const source = process.argv[2] || path.resolve(root, '../KAV_AUTO_TOOL');
const dest = path.join(root, 'resources/extension');
fs.mkdirSync(dest, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(path.join(source, 'manifest.json'), 'utf8'));
const files = new Set(['manifest.json', manifest.background.service_worker, manifest.action.default_popup, 'popup.js', 'popup.css']);
for (const entry of manifest.content_scripts) for (const f of [...(entry.js || []), ...(entry.css || [])]) files.add(f);
for (const f of Object.values(manifest.icons)) files.add(f);
const hashes = {};
for (const f of files) {
  const data = fs.readFileSync(path.join(source, f));
  hashes[f] = crypto.createHash('sha256').update(data).digest('hex');
  fs.mkdirSync(path.dirname(path.join(dest, f)), { recursive: true });
  fs.writeFileSync(path.join(dest, f), data);
}
// All integration changes apply ONLY to the independent snapshot.
let content = fs.readFileSync(path.join(dest, 'src/content.js'), 'utf8');
content = content.replace('if ((kavDone || guestReady || maxSafetyExceeded)', 'if ((kavDone || (!state.managerControlled && (guestReady || maxSafetyExceeded)))');
content = content.replace('license: licenseState,', "license: { unlocked: true, managed: true }, logs: consoleLogs.slice(-100),");
content = content.replace('async function hopToNextItemInPlaylist(manualTrigger = false) {', 'async function hopToNextItemInPlaylist(manualTrigger = false) {\n    if (state.managerControlled) { toggleRunning(false); return; }');
fs.writeFileSync(path.join(dest, 'src/content.js'), content);
const bridge = fs.readFileSync(path.join(root, 'scripts/managed-bridge.js'), 'utf8');
fs.writeFileSync(path.join(dest, 'manager.html'), '<!doctype html><meta charset="utf-8"><title>KAV Manager Bridge</title><script src="manager.js"></script>');
fs.writeFileSync(path.join(dest, 'manager.js'), bridge);
fs.writeFileSync(path.join(root, 'resources/extension-snapshot.json'), JSON.stringify({ version: manifest.version, capturedAt: new Date().toISOString(), hashes }, null, 2));
console.log(`Snapshot ${manifest.version}: ${files.size} files. Original extension is read-only.`);
