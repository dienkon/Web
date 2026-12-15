// The first two fields produce the third, optionally scaled by a percentage.
// Dilution uses C1 V1 = C2 V2. Never solve multiple unknowns in one edit.
export function solveRatio(kind, values, index) {
  const [a,b,c,d] = values;
  const scale = kind === 'molar' ? 1 : 100;
  const result = kind === 'dilution'
    ? [c*d/b, c*d/a, a*b/d, a*b/c][index]
    : [b*c/scale, a*scale/c, a/b*scale][index];
  const all = values.with(index, result);
  if (all.some(x => !Number.isFinite(x) || x < 0) ||
      (kind === 'dilution' ? all.some(x => x === 0) : all[1] === 0))
    return {error:'Kiểm tra dữ liệu. Không dùng số âm, mẫu số bằng 0 hoặc giá trị ngoài phạm vi.'};
  if (kind === 'percent' && all[0] > all[1])
    return {error:'Khối lượng chất tan không thể lớn hơn khối lượng dung dịch.'};
  if (kind === 'dilution' && all[2] > all[0])
    return {error:'Sau pha loãng, nồng độ không thể tăng.'};
  const warning = kind === 'yield' && all[2] > 100
    ? 'Hiệu suất vượt 100%. Kiểm tra lại đơn vị, độ tinh khiết và khối lượng sản phẩm.' : '';
  return {result, warning};
}

export function bindRatio(kind, ids) {
  const fields = ids.map(id => document.getElementById(id));
  const form = fields[0].form;
  form.onsubmit = e => e.preventDefault();
  const status = form.querySelector('[role="status"]');
  let output;
  let recent = [];
  for (const input of fields) input.oninput = event => {
    status.textContent = '';
    // Bank presets dispatch one event after replacing the entire form.
    if (!event.isTrusted) { output = undefined; recent = []; }
    if (output && output !== input) output.value = '';
    recent = recent.filter(x => x !== input);
    if (input.value) recent.push(input);
    output = undefined;
    if (fields.some(x => x.validity.badInput) || !input.value) return;
    const empty = fields.filter(x => !x.value);
    if (empty.length > 1) return;
    output = empty[0] || fields.find(x => !recent.includes(x)) || recent[0];
    recent = recent.filter(x => x !== output);
    const index = fields.indexOf(output);
    const {result, error, warning} = solveRatio(kind, fields.map(x => x.valueAsNumber), index);
    output.value = error ? '' : result.toPrecision(7);
    status.textContent = error || warning || '';
  };
}
