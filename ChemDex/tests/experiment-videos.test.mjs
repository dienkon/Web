import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

test('curated experiment videos and timed quiz cues in element profiles are valid and complete', () => {
  const manifest = readJson('data/manifest.json');
  let videoCount = 0;
  let elementCount = 0;
  let cueCount = 0;
  const seenSrc = new Set();

  for (const meta of manifest) {
    const profile = readJson(path.join('data', meta.file));
    const curatedVideos = (profile.mediaBlocks || []).filter((b) => b.type === 'video' && b.curated);
    if (!curatedVideos.length) continue;
    elementCount += 1;

    for (const block of curatedVideos) {
      videoCount += 1;
      assert.equal(block.section, 'reactions', `${meta.symbol}: ${block.id} should be in reactions section`);
      assert.match(block.src, /^\/assets\/periodic-table\/videos\/\d{3}_[A-Z][a-z]?\/[\w-]+\.mp4$/, block.src);
      assert.ok(!seenSrc.has(block.src), `Duplicate video src: ${block.src}`);
      seenSrc.add(block.src);

      const diskPath = path.join(process.cwd(), block.src.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `Missing video asset: ${block.src}`);
      assert.ok(fs.statSync(diskPath).size > 20000, `Video asset too small: ${block.src}`);

      assert.ok(Number.isFinite(block.durationSeconds) && block.durationSeconds >= 5, `${block.id} invalid duration`);
      assert.ok(typeof block.title === 'string' && block.title.length >= 10, `${block.id} title`);
      assert.ok(Array.isArray(block.equations) && block.equations.length >= 1, `${block.id} equations`);
      assert.ok(typeof block.phenomenon === 'string' && block.phenomenon.length >= 10, `${block.id} phenomenon`);

      assert.ok(Array.isArray(block.cues) && block.cues.length >= 1, `${block.id} must have cues`);
      let prevSec = -1;
      for (const cue of block.cues) {
        cueCount += 1;
        assert.ok(Number.isInteger(cue.seconds) && cue.seconds >= 2, `${block.id} cue seconds >= 2`);
        assert.ok(cue.seconds < block.durationSeconds, `${block.id} cue ${cue.seconds}s >= dur ${block.durationSeconds}s`);
        assert.ok(cue.seconds > prevSec, `${block.id} cues not strictly chronological`);
        prevSec = cue.seconds;
        assert.equal(cue.type, 'single', `${block.id} cue type`);
        assert.ok(typeof cue.question === 'string' && cue.question.length >= 10, `${block.id} question`);
        assert.ok(Array.isArray(cue.options) && cue.options.length === 4, `${block.id} 4 options`);
        assert.equal(new Set(cue.options.map((o) => o.trim().toLowerCase())).size, 4, `${block.id} unique options`);
        assert.ok(Number.isInteger(cue.answer) && cue.answer >= 0 && cue.answer < 4, `${block.id} answer index`);
        assert.ok(typeof cue.explain === 'string' && cue.explain.length >= 15, `${block.id} explain`);
      }
    }
  }

  assert.equal(elementCount, 36, 'Expected 36 elements with curated experiment videos');
  assert.equal(videoCount, 66, 'Expected 66 curated experiment videos');
  assert.equal(cueCount, 131, 'Expected 131 interactive video quiz cues');
});
