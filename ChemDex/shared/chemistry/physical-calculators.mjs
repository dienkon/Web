// Undefined denotes an empty field. Explicit zero never selects a default.
const positive = x => Number.isFinite(x) && x > 0;
const reject = message => ({ error: message });
const finite = (key, value) => Number.isFinite(value) ? { [key]: value } : reject('Kết quả ngoài phạm vi tính.');
const strict = (key, value) => positive(value) ? { [key]: value } : reject('Không có kết quả dương hữu hạn với dữ liệu này.');

export function nernst({ e0, n, q, t = 298.15 }) {
  if (!Number.isFinite(e0)) return reject('Nhập điện thế chuẩn.');
  if (!Number.isSafeInteger(n) || n < 1) return reject('Số electron phải là số nguyên dương.');
  if (!positive(q) || !positive(t)) return reject('Q và nhiệt độ Kelvin phải lớn hơn 0.');
  return finite('E', e0 - 8.314 * t / (n * 96485) * Math.log(q));
}

export function equilibrium(inputs) {
  let logK = 0;
  let left = false, right = false;
  for (const key of ['a', 'b', 'c', 'd']) {
    const n = inputs[key] ?? 1;
    const value = inputs['c' + key];
    if (!Number.isFinite(n) || n < 0) return reject('Hệ số không được âm.');
    if (n === 0) continue;
    if (!positive(value)) return reject('Nhập nồng độ hoặc áp suất dương. Đặt hệ số 0 cho chất không có trong biểu thức.');
    const product = key === 'c' || key === 'd';
    if (product) right = true;
    else left = true;
    logK += (product ? 1 : -1) * n * Math.log(value);
  }
  if (!left && !right) return reject('Cần ít nhất một chất trong biểu thức.');
  return strict('K', Math.exp(logK));
}

export function arrhenius({ k, A, ea, t }) {
  if ([A, k, t].some(x => x !== undefined && !positive(x))) return reject('A, k và nhiệt độ Kelvin phải lớn hơn 0.');
  if ([A, k, ea, t].filter(x => x === undefined).length !== 1) return {};
  const R = 8.314;
  if (k === undefined) return strict('k', A * Math.exp(-ea / (R * t)));
  if (A === undefined) return strict('A', k * Math.exp(ea / (R * t)));
  const ratio = Math.log(k) - Math.log(A);
  if (ea === undefined) return finite('ea', -R * t * ratio);
  if (ratio === 0) return reject(ea === 0 ? 'Không xác định được T duy nhất khi k = A và Ea = 0.' : 'Khi k = A, Ea phải bằng 0 với T hữu hạn.');
  return strict('t', -ea / (R * ratio));
}

export function gibbs({ h, s, t, g }) {
  if (t !== undefined && !positive(t)) return reject('Nhiệt độ Kelvin phải lớn hơn 0.');
  if (t === undefined && [h, s, g].every(Number.isFinite))
    return s === 0 ? reject('Không xác định được T khi ΔS = 0.') : strict('t', 1000 * (h - g) / s);
  t ??= 298.15;
  if ([h, s, g].filter(x => x === undefined).length !== 1) return {};
  if (g === undefined) return finite('g', h - t * s / 1000);
  if (s === undefined) return finite('s', 1000 * (h - g) / t);
  return finite('h', g + t * s / 1000);
}

export function beerLambert({ a, e, l, c, t }, edited) {
  if (l !== undefined && !positive(l)) return reject('Chiều dài quang học phải lớn hơn 0.');
  if (t !== undefined && (!positive(t) || t > 100)) return reject('Độ truyền qua phải lớn hơn 0 và không vượt 100%.');
  if ([a, e, c].some(x => x !== undefined && (!Number.isFinite(x) || x < 0))) return reject('A, ε và nồng độ phải không âm.');
  const result = {};
  if (t !== undefined && (edited === 't' || a === undefined)) result.a = a = -Math.log10(t / 100);
  if (a === undefined && e !== undefined && c !== undefined) result.a = a = e * (l ?? 1) * c;
  if (a === undefined) return {};
  if (edited !== 't' && t === undefined) result.t = 100 * 10 ** -a;
  if (e === undefined && positive(c)) result.e = a / (c * (l ?? 1));
  else if (c === undefined && positive(e)) result.c = a / (e * (l ?? 1));
  else if (l === undefined && positive(c) && positive(e) && result.a === undefined) result.l = a / (e * c);
  if (!Object.values(result).every(Number.isFinite) || result.t === 0 || result.l === 0) return reject('Kết quả ngoài phạm vi tính.');
  return result;
}
