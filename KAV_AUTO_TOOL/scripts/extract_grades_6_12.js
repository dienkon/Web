const fs = require('fs');
const path = require('path');

const candidates = [
  'C:/Users/Duong Thanh Dien/.gemini/antigravity/brain/e47e2a58-bf91-41af-b153-058a2bb8055b/.system_generated/logs/transcript_full.jsonl',
  'C:/Users/Duong Thanh Dien/.gemini/antigravity/brain/3214e96e-cf8d-4f83-9299-8563921d905e/.system_generated/logs/transcript_full.jsonl'
];

let data = null;
for (const tp of candidates) {
  if (!fs.existsSync(tp)) continue;
  const lines = fs.readFileSync(tp, 'utf8').trim().split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const rawLine = lines[i];
      if (!rawLine.includes('task1_courses')) continue;
      const obj = JSON.parse(rawLine);
      const texts = [obj.content || ''];
      if (Array.isArray(obj.tool_calls)) {
        for (const tc of obj.tool_calls) {
          if (tc.args && typeof tc.args.Message === 'string') {
            try { texts.push(JSON.parse(tc.args.Message)); } catch (_) { texts.push(tc.args.Message); }
          }
          if (tc.args && typeof tc.args === 'object') {
            for (const v of Object.values(tc.args)) {
              if (typeof v === 'string') {
                try { texts.push(JSON.parse(v)); } catch (_) { texts.push(v); }
              }
            }
          }
        }
      }
      for (const t of texts) {
        if (typeof t === 'string' && t.includes('"task1_courses"')) {
          const s = t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1);
          data = JSON.parse(s);
          break;
        }
      }
      if (data) break;
    } catch (_) {}
  }
  if (data) break;
}

if (!data) {
  console.error('Could not find task1_courses JSON in transcript!');
  process.exit(1);
}

const outRaw = path.resolve(__dirname, 'grades_6_12_raw.json');
fs.writeFileSync(outRaw, JSON.stringify(data, null, 2), 'utf8');

console.log('=== GRADES 6-12 SUMMARY ===');
let totalVids = 0;
for (const c of data.task1_courses || []) {
  const vc = (c.videos_relative_to_course_url || []).length;
  totalVids += vc;
  console.log(`Grade ${c.grade}: ${c.title} | units=${c.unit_count} | videos=${vc} | ${c.url}`);
}
console.log(`TOTAL GRADES 6-11 EXTRACTED VIDEOS: ${totalVids}`);

console.log('\n=== TASK 2 LIVE HINT & SIDEBAR DOM ===');
const rest = {};
for (const [k, v] of Object.entries(data)) {
  if (k !== 'task1_courses') rest[k] = v;
}
console.log(JSON.stringify(rest, null, 2));
