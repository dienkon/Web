// Run from lab-3d after compareAuto.mjs and compareManual.mjs.
import fs from 'node:fs';
import assert from 'node:assert/strict';

const drag = process.argv.includes('--drag');
let drops = 0;
const dir = '../outputs/visual343';
const read = (path) => JSON.parse(fs.readFileSync(dir + '/' + path, 'utf8'));
const catalog = read('auto/catalog.json');
const cases = new Map(
  JSON.parse(fs.readFileSync('../.cache/manual-results.json', 'utf8')).map((row) => [row.key, row]),
);
assert.equal(new Set(catalog.map((row) => row.id)).size, catalog.length);
const notes = [
  [/^flame_/, 'Lưới đèn có thể che bấc khi nhìn từ trên. Quan sát màu trong lúc mẫu phát xạ.'],
  [
    /tollens_mirror/,
    'Lớp bạc bám ở phần thành đã tiếp xúc với dung dịch. Vị trí vùng phản chiếu phụ thuộc góc nhìn.',
  ],
  [/^luminol_/, 'Ánh xanh phủ phần dung dịch và yếu dần. Hai chế độ dùng chung mô hình ánh sáng.'],
  [/^chemical_garden_/, 'Các nhánh mọc từ đáy, chiều cao bị giới hạn bởi mực chất lỏng.'],
  [/^carbon_snake|volcano/, 'Khối xốp phụ thuộc lượng sản phẩm và còn lại sau khi phản ứng kết thúc.'],
  [/^fe_cl2_burn/, 'Dây sắt và vùng phát sáng trong buồng kín. Mật độ khói phụ thuộc lượng khí.'],
  [/^cuso4_hydration/, 'Màu xanh xuất hiện trên bột ngậm nước.'],
  [/^golden_rain/, 'Ảnh Lab lần lượt ghi nhận kết tủa, đun nóng, sau khi làm nguội.'],
  [
    /^eth(yne|ene)_bromine|^so2_(br2|kmno4)/,
    'Mức độ mất màu phụ thuộc lượng khí phản ứng và lượng thuốc thử còn dư.',
  ],
  [
    /^h2_o2_pop_test|autoignite|hypergolic/,
    'Chớp sáng ngắn có thể rơi giữa hai khung hình. Ảnh tĩnh không kiểm tra được âm thanh.',
  ],
  [
    /combustion|_burn$|thermite/,
    'Quan sát trong giai đoạn cháy. Nắp và góc máy có thể che một phần ngọn lửa.',
  ],
  [/^ion_/, 'Màu nước phía trên và lượng cặn lắng phụ thuộc nồng độ, lượng chất dư và thời gian chờ.'],
];
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
let pictures = 0;
function frames(id, mode) {
  const manualDrop = drag && mode === 'manual';
  const folder = manualDrop ? '../drag343' : mode;
  const record = read(folder + '/' + id + '.json');
  if (manualDrop) {
    assert.deepEqual(
      record.drops,
      cases.get(id).stocks.map((f) => [f, true, 'CANVAS']),
      id,
    );
    assert(!record.error, id);
    drops += record.drops.length;
  }
  const samples = manualDrop ? (id === 'golden_rain' ? ['mix', 'hot', 0, 1] : [0, 1]) : record;
  if (!manualDrop) assert.equal(samples.length, 3, id);
  return samples
    .map((s, i) => {
      const path = folder + '/' + id + '-' + (manualDrop ? s : i) + '.jpg';
      const data = fs.readFileSync(dir + '/' + path);
      assert(
        data.length > 1800 &&
          data.readUInt16BE(0) === 0xffd8 &&
          data.readUInt16BE(data.length - 2) === 0xffd9,
        path,
      );
      pictures++;
      const label = manualDrop
        ? s === 'mix'
          ? 'Kết tủa'
          : s === 'hot'
            ? 'Sau khi đun'
            : 'Ảnh ' + (i + 1)
        : mode === 'auto'
          ? s.t.toFixed(1) + ' s · ' + s.phase
          : id.startsWith('flame_')
            ? ['Trước', 'Thử màu', 'Đang cháy'][i]
            : s.volume.toFixed(1) + ' mL · ' + s.temperature.toFixed(1) + ' °C';
      return (
        '<a href="' +
        path +
        '" target="_blank"><img loading="lazy" alt="' +
        esc(id + ' ' + mode + ' ' + (i + 1)) +
        '" src="' +
        path +
        '"><small>' +
        esc(label) +
        '</small></a>'
      );
    })
    .join('');
}
const html = catalog
  .map(({ id, title, eq, obs, category }, i) => {
    assert(/^[a-z0-9_]+$/i.test(id), id);
    const r = cases.get(id);
    const note = notes.find(([pattern]) => pattern.test(id))?.[1];
    return (
      '<article id="' +
      id +
      '"><small>' +
      String(i + 1).padStart(3, '0') +
      ' / ' +
      catalog.length +
      ' · ' +
      esc(category) +
      ' · ' +
      id +
      '</small><h2>' +
      esc(title) +
      '</h2><code>' +
      esc(eq) +
      '</code><p>Mô tả của bài tự động · ' +
      esc(obs) +
      '</p><div class="pair"><section><b>Tự động</b><div>' +
      frames(id, 'auto') +
      '</div></section><section><b>Lab thủ công</b><div>' +
      frames(id, 'manual') +
      '</div></section></div><p>Kho Lab · ' +
      esc(r.stocks.join(' + ')) +
      (r.gasPort ? ' · Buồng khí' : '') +
      (r.activated ? ' · Kích hoạt' : '') +
      '</p>' +
      (note ? '<aside>' + note + '</aside>' : '') +
      '</article>'
    );
  })
  .join('');
fs.writeFileSync(
  dir + (drag ? '/drag.html' : '/index.html'),
  `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ChemDex · Đối chiếu Lab 3D</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1540px;background:#0c1720;color:#ebf2f6;font:16px/1.5 system-ui;padding:20px}p{color:#c3d2df;margin:8px 0}h1,h2{line-height:1.2;margin:8px 0}h2{font-size:20px}small,code{color:#9ec5d8}aside,b{color:#70dfcc}nav{position:sticky;top:0;display:flex;align-items:center;gap:12px;background:#0c1720;padding:12px 0;flex-wrap:wrap}input,button{padding:10px;border-radius:6px;border:1px solid #306572;background:#16313e;color:#fff;font:inherit}button{cursor:pointer}input{flex:1;min-width:195px}article{background:#112530;padding:18px;margin-bottom:20px;border-radius:10px;overflow-wrap:anywhere;content-visibility:auto;contain-intrinsic-size:auto 430px}section div,.pair{display:grid;gap:8px}.pair{grid-template-columns:1fr 1fr;gap:20px}section div{grid-template-columns:repeat(3,1fr);margin:6px 0}img{width:100%;aspect-ratio:1.4;object-fit:contain;display:block}a{color:inherit;text-decoration:none;text-align:center;font-size:15px}a:hover img{outline:2px solid #70dfcc}@media(max-width:950px){.pair{grid-template-columns:1fr}body,article{padding:10px}a{font-size:13px}}
</style>
<h1>Đối chiếu Lab 3D</h1>
<p>${catalog.length} thí nghiệm · ${pictures.toLocaleString('vi-VN')} ảnh Chrome · Nhấn ảnh để xem kích thước gốc.</p>
${
  drag
    ? `<p>${drops} lượt thả hóa chất bằng chuột Playwright trên giao diện Chrome. Đã kiểm tra thứ tự hóa chất và sự kiện thả do trình duyệt ghi nhận trên canvas. Các ảnh tự động lấy từ lượt đối chiếu trước.</p>
<p>Lab được đặt lại và chỉnh góc máy giữa các bài. Mô phỏng có tăng tốc. Thời điểm chụp và lượng chất có thể khác. Ảnh rời có thể bỏ lỡ chớp sáng, bọt khí hoặc giai đoạn chuyển màu.</p>`
    : `<p>Ba ảnh mỗi chế độ theo thứ tự thời gian. Kịch bản điều khiển thao tác Lab qua bộ trạng thái của ứng dụng, có đặt nhiệt độ và tăng tốc thời gian. Lượng mẫu, dụng cụ và mốc chụp có thể khác. Các con số dưới ảnh Lab là trạng thái của cốc.</p>
<p>Ảnh giúp so sánh hiện tượng chính. Các phản ứng trong suốt cần xem thêm chỉ số đo. Ảnh rời không xác nhận toàn bộ chuyển động, thao tác kéo thả hoặc độ chính xác khoa học.</p>
`
}
<nav><input type="search" placeholder="Tên, công thức hoặc mã thí nghiệm" aria-label="Tìm kiếm"><button>Luminol</button><button data-key="tollens_mirror">Tráng bạc</button><button data-key="">Tất cả</button><span></span></nav>
<main>${html}</main>
<script>
const q=document.querySelector('input'), rows=Array.from(document.querySelectorAll('article'),el=>[el,el.textContent.toLowerCase()]);
function filter(){let n=0;for(const [el,s] of rows){el.hidden=!s.includes(q.value.toLowerCase().trim());if(!el.hidden)n++}document.querySelector('nav span').textContent=n+' / '+rows.length;scrollTo(0,0)}
q.oninput=filter;for(const b of document.querySelectorAll('button'))b.onclick=()=>{q.value=b.dataset.key??b.textContent;filter()};filter();
</script></html>`,
);
console.log(catalog.length, pictures);
