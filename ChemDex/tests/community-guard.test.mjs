import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

async function load(path) {
  const {outputFiles} = await build({entryPoints:[path], format:'esm', bundle:true, write:false});
  return import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
}
const {moderateText} = await load('shared/communityModeration.ts');
const {validJpeg} = await load('server/routes/gemini/image.ts');

test('local moderation accepts ordinary chemistry vocabulary', () => {
  for (const s of ['So sánh lượng chất dư', 'Hòa tan kim loại Cu trong dung dịch', 'Độ âm điện của clo', 'H2 + O2 -> H2O', 'Tìm công thức của oxit', 'Có thể thử quỳ tím không?'])
    assert.equal(moderateText(s).approved,true,s);
});
test('local moderation detects separated insults, invisible characters and repeated spam', () => {
  for (const s of ['đồ ngu!', 'Đ.Ị.T M.Ẹ', 'đồ n\u200bgu', 'casino online', 'https://example.org https://example.org https://example.org']) {
    const result=moderateText(s);
    assert.equal(result.approved,false,s);
    assert.ok(result.reason);
  }
});
test('image requests reject URLs, invalid base64 and oversized payloads',()=>{
  assert.equal(validJpeg('/9j/AAAA'),true);
  for(const v of [null,{},'https://example.net/a.jpg','/9j/0!','/9j/'+'a'.repeat(3000000)])
    assert.equal(validJpeg(v),false);
});
