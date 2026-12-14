import ToolBank from "../../../src/ToolBank";
import { useLayoutEffect } from "react";
export default function Page() {
  useLayoutEffect(initialize, []);
  return (
    <>
      <main className="max-w-5xl mx-auto space-y-6">
        <ToolBank />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            href="/tien-ich/"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm text-xs font-bold text-sky-700 hover:bg-sky-50 hover:border-sky-200 transition"
          >
            <i className="fa-solid fa-arrow-left" /> Quay lại Tổ hợp Tiện ích
          </a>
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
            GDPT 2018 · Oxi hóa – Khử &amp; Bảo toàn Electron
          </span>
        </div>

        <header className="card p-6">
          <div className="flex items-start gap-4">
            <div className="icon-badge" aria-hidden="true">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold uppercase tracking-widest text-sky-600 mb-1">
                CÔNG CỤ GIẢI TOÁN HÓA HỌC TỪNG BƯỚC
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Bảo Toàn Electron &amp; Quy Đổi Hỗn Hợp
              </h1>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Tự động lập phương trình bảo toàn khối lượng và bảo toàn
                electron (
                <span className="mono font-semibold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">
                  ∑n<sub>e cho</sub> = ∑n<sub>e nhận</sub>
                </span>
                ), xuất lời giải chi tiết từng bước cho dạng toán quy đổi hỗn
                hợp Sắt/Oxide và bài toán Kim loại + Acid oxi hóa.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5" role="tablist">
            <button
              type="button"
              className="tab-btn is-active"
              id="tab-quy-doi"
            >
              <i className="fa-solid fa-magnet" /> Quy đổi Hỗn hợp Fe &amp;
              Oxide (Fe, O)
            </button>
            <button type="button" className="tab-btn" id="tab-kim-loai">
              <i className="fa-solid fa-bolt" /> Kim loại + HNO₃ / H₂SO₄ đặc
            </button>
          </div>
        </header>

        <section
          id="panel-quy-doi"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <form id="qd-form" className="card p-5 lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                Nhập dữ kiện đề bài
              </h2>
              <button
                type="button"
                id="qd-preset-btn"
                className="text-xs font-bold text-amber-600 hover:text-amber-700 hover:underline cursor-pointer"
              >
                Nạp ví dụ mẫu
              </button>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-700">
                Khối lượng hỗn hợp X (Fe, FeO, Fe₂O₃, Fe₃O₄) — gam
              </span>
              <input
                type="number"
                id="qd-mass"
                step="any"
                min="0.01"
                defaultValue="11.36"
                className="w-full mono"
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-700">
                Acid oxi hóa &amp; Sản phẩm khử duy nhất
              </span>
              <select id="qd-product" className="w-full">
                <option value="NO|3|HNO3">HNO₃ loãng → khí NO (nhận 3e)</option>
                <option value="NO2|1|HNO3">
                  HNO₃ đặc nóng → khí NO₂ (nhận 1e)
                </option>
                <option value="N2O|8|HNO3">HNO₃ → khí N₂O (nhận 8e)</option>
                <option value="N2|10|HNO3">HNO₃ → khí N₂ (nhận 10e)</option>
                <option value="SO2|2|H2SO4">
                  H₂SO₄ đặc nóng → khí SO₂ (nhận 2e)
                </option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">
                  Lượng khí thu được
                </span>
                <input
                  type="number"
                  id="qd-gas-val"
                  step="any"
                  min="0"
                  defaultValue="1.4874"
                  className="w-full mono"
                  required
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">
                  Đơn vị đo khí
                </span>
                <select id="qd-gas-unit" className="w-full">
                  <option value="dkc">Lít (đkc: 24,79 L/mol)</option>
                  <option value="dktc">Lít (đktc: 22,4 L/mol)</option>
                  <option value="mol">Số mol (mol)</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-extrabold text-sm shadow-md shadow-sky-500/25 cursor-pointer transition"
            >
              Giải chi tiết bằng Quy đổi + Bảo toàn e
            </button>

            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                className="qd-ex px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-sky-50 text-[11px] font-bold text-sky-700 border border-slate-200 hover:border-sky-300 cursor-pointer transition"
                data-m="11.36"
                data-p="NO|3|HNO3"
                data-v="1.4874"
                data-u="dkc"
              >
                Mẫu 1: 11,36g · NO (đkc)
              </button>
              <button
                type="button"
                className="qd-ex px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-sky-50 text-[11px] font-bold text-sky-700 border border-slate-200 hover:border-sky-300 cursor-pointer transition"
                data-m="20.88"
                data-p="SO2|2|H2SO4"
                data-v="3.7185"
                data-u="dkc"
              >
                Mẫu 2: 20,88g · SO₂ (đkc)
              </button>
              <button
                type="button"
                className="qd-ex px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-sky-50 text-[11px] font-bold text-sky-700 border border-slate-200 hover:border-sky-300 cursor-pointer transition"
                data-m="14.4"
                data-p="NO2|1|HNO3"
                data-v="0.2"
                data-u="mol"
              >
                Mẫu 3: 14,4g · 0,2 mol NO₂
              </button>
            </div>
          </form>

          <div id="qd-output" className="card p-5 lg:col-span-7 space-y-4" />
        </section>

        <section
          id="panel-kim-loai"
          className="hidden grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <form id="kl-form" className="card p-5 lg:col-span-5 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">
              Hỗn hợp Kim loại + Acid oxi hóa
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">
                  Kim loại 1
                </span>
                <select id="kl-m1" className="w-full">
                  <option value="Fe|56|3">Iron (Fe → Fe³⁺, +3e)</option>
                  <option value="Cu|64|2">Copper (Cu → Cu²⁺, +2e)</option>
                  <option value="Al|27|3">Aluminium (Al → Al³⁺, +3e)</option>
                  <option value="Mg|24|2">Magnesium (Mg → Mg²⁺, +2e)</option>
                  <option value="Zn|65|2">Zinc (Zn → Zn²⁺, +2e)</option>
                  <option value="Ag|108|1">Silver (Ag → Ag⁺, +1e)</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">
                  Khối lượng (g)
                </span>
                <input
                  type="number"
                  id="kl-g1"
                  step="any"
                  min="0"
                  defaultValue="5.6"
                  className="w-full mono"
                  required
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">
                  Kim loại 2 (tùy chọn)
                </span>
                <select id="kl-m2" defaultValue="Cu|64|2" className="w-full">
                  <option value="none|1|0">Không có (chỉ 1 kim loại)</option>
                  <option value="Cu|64|2">Copper (Cu → Cu²⁺, +2e)</option>
                  <option value="Fe|56|3">Iron (Fe → Fe³⁺, +3e)</option>
                  <option value="Al|27|3">Aluminium (Al → Al³⁺, +3e)</option>
                  <option value="Mg|24|2">Magnesium (Mg → Mg²⁺, +2e)</option>
                  <option value="Zn|65|2">Zinc (Zn → Zn²⁺, +2e)</option>
                  <option value="Ag|108|1">Silver (Ag → Ag⁺, +1e)</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">
                  Khối lượng (g)
                </span>
                <input
                  type="number"
                  id="kl-g2"
                  step="any"
                  min="0"
                  defaultValue="6.4"
                  className="w-full mono"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-700">
                Sản phẩm khử duy nhất
              </span>
              <select id="kl-prod" className="w-full">
                <option value="NO|3|HNO3|NO3">HNO₃ loãng → NO (nhận 3e)</option>
                <option value="NO2|1|HNO3|NO3">
                  HNO₃ đặc nóng → NO₂ (nhận 1e)
                </option>
                <option value="SO2|2|H2SO4|SO4">
                  H₂SO₄ đặc nóng → SO₂ (nhận 2e)
                </option>
                <option value="N2O|8|HNO3|NO3">HNO₃ → N₂O (nhận 8e)</option>
                <option value="N2|10|HNO3|NO3">HNO₃ → N₂ (nhận 10e)</option>
              </select>
            </label>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-sm shadow-md shadow-emerald-500/25 cursor-pointer transition"
            >
              Tính số mol khí &amp; khối lượng muối
            </button>
          </form>

          <div id="kl-output" className="card p-5 lg:col-span-7 space-y-4" />
        </section>
      </main>
    </>
  );
}
function initialize() {
  const fmt = (n, d = 4) => Number(n.toFixed(d)).toString();

  const tabQd = document.getElementById("tab-quy-doi");
  const tabKl = document.getElementById("tab-kim-loai");
  const panelQd = document.getElementById("panel-quy-doi");
  const panelKl = document.getElementById("panel-kim-loai");

  tabQd.onclick = () => {
    tabQd.classList.add("is-active");
    tabKl.classList.remove("is-active");
    panelQd.classList.remove("hidden");
    panelKl.classList.add("hidden");
  };
  tabKl.onclick = () => {
    tabKl.classList.add("is-active");
    tabQd.classList.remove("is-active");
    panelKl.classList.remove("hidden");
    panelQd.classList.add("hidden");
  };

  function solveQuyDoi() {
    const m = parseFloat(document.getElementById("qd-mass").value);
    const [gasName, kStr, acid] = document
      .getElementById("qd-product")
      .value.split("|");
    const k = Number(kStr);
    const gasVal = parseFloat(document.getElementById("qd-gas-val").value);
    const unit = document.getElementById("qd-gas-unit").value;
    const out = document.getElementById("qd-output");

    if (
      !Number.isFinite(m) ||
      m <= 0 ||
      !Number.isFinite(gasVal) ||
      gasVal < 0
    ) {
      out.innerHTML =
        '<div class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-700 text-sm font-bold">Vui lòng nhập khối lượng dương và lượng khí hợp lệ.</div>';
      return;
    }

    const nGas =
      unit === "dkc"
        ? gasVal / 24.79
        : unit === "dktc"
          ? gasVal / 22.4
          : gasVal;
    const neGas = k * nGas;

    // Solve:
    // 56x + 16y = m
    // 3x  -  2y = neGas  =>  24x - 16y = 8*neGas
    // Sum: 80x = m + 8*neGas
    const x = (m + 8 * neGas) / 80; // n(Fe)
    const y = (m - 56 * x) / 16; // n(O)

    if (x <= 0 || y < -1e-6) {
      out.innerHTML = `
          <div class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 space-y-2">
            <strong>Bộ số liệu không thỏa mãn điều kiện vật lý (n<sub>O</sub> = ${fmt(y, 4)} &lt; 0)!</strong>
            <p class="text-xs text-rose-700">Lượng khí khử thu được vượt quá lượng electron tối đa mà ${m} g sắt nguyên chất có thể nhường (${fmt(((m / 56) * 3) / k, 4)} mol ${gasName}). Hãy kiểm tra lại khối lượng hoặc thể tích khí.</p>
          </div>
        `;
      return;
    }

    const yClean = Math.max(0, y);
    const mFe = x * 56;
    const saltName = acid === "HNO3" ? "Fe(NO₃)₃" : "Fe₂(SO₄)₃";
    const saltMol = acid === "HNO3" ? x : x / 2;
    const saltMass = acid === "HNO3" ? x * 242 : (x / 2) * 400;
    const acidMol =
      acid === "HNO3"
        ? 3 * x + (gasName === "N2O" || gasName === "N2" ? 2 * nGas : nGas)
        : 1.5 * x + nGas;
    const gasFormulaHtml = gasName.replace(/(\d+)/g, "<sub>$1</sub>");

    out.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-base font-extrabold text-slate-900">Lời giải chi tiết (Phương pháp Quy đổi)</h3>
          <span class="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">Đã nghiệm đúng hệ 2 ẩn</span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div class="rounded-xl bg-sky-50/80 border border-sky-200 p-3">
            <div class="text-[11px] font-semibold text-sky-700">n(Fe) trong X</div>
            <div class="text-lg font-extrabold text-sky-900 mono">${fmt(x, 3)} mol</div>
          </div>
          <div class="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3">
            <div class="text-[11px] font-semibold text-emerald-700">m(Fe) ban đầu</div>
            <div class="text-lg font-extrabold text-emerald-900 mono">${fmt(mFe, 2)} g</div>
          </div>
          <div class="rounded-xl bg-amber-50/80 border border-amber-200 p-3">
            <div class="text-[11px] font-semibold text-amber-700">Khối lượng ${saltName}</div>
            <div class="text-lg font-extrabold text-amber-900 mono">${fmt(saltMass, 2)} g</div>
          </div>
          <div class="rounded-xl bg-violet-50/80 border border-violet-200 p-3">
            <div class="text-[11px] font-semibold text-violet-700">n(${acid === "HNO3" ? "HNO₃" : "H₂SO₄"}) pư</div>
            <div class="text-lg font-extrabold text-violet-900 mono">${fmt(acidMol, 3)} mol</div>
          </div>
        </div>

        <div class="space-y-3 text-sm leading-relaxed text-slate-700">
          <div class="step-box">
            <div class="text-xs font-extrabold text-sky-700 uppercase mb-1">Bước 1 · Quy đổi hỗn hợp &amp; Tính mol khí</div>
            <p>Quy đổi hỗn hợp X (${m} g) thành 2 nguyên tố: <strong class="text-slate-900">Fe</strong> (x mol) và <strong class="text-slate-900">O</strong> (y mol).</p>
            <p class="mono text-xs font-bold text-emerald-700 mt-1">n(${gasFormulaHtml}) = ${unit === "dkc" ? `${gasVal} / 24,79` : unit === "dktc" ? `${gasVal} / 22,4` : gasVal} = ${fmt(nGas, 4)} mol</p>
          </div>

          <div class="step-box">
            <div class="text-xs font-extrabold text-sky-700 uppercase mb-1">Bước 2 · Lập hệ phương trình (Bảo toàn khối lượng &amp; Bảo toàn e)</div>
            <ul class="space-y-1 text-xs sm:text-sm text-slate-800 mono">
              <li>(1) m<sub>X</sub> = 56x + 16y = ${m}</li>
              <li>• Quá trình nhường e: Fe⁰ → Fe⁺³ + 3e &nbsp;(nhường 3x mol e)</li>
              <li>• Quá trình nhận e: O⁰ + 2e → O⁻² &nbsp;(nhận 2y mol e) &nbsp;và&nbsp; tạo ${gasFormulaHtml} (nhận ${k}·n<sub>khí</sub> = ${fmt(neGas, 4)} mol e)</li>
              <li>(2) ∑n<sub>e cho</sub> = ∑n<sub>e nhận</sub> ⇔ 3x = 2y + ${fmt(neGas, 4)} ⇔ 3x − 2y = ${fmt(neGas, 4)}</li>
            </ul>
          </div>

          <div class="step-box is-done">
            <div class="text-xs font-extrabold text-emerald-700 uppercase mb-1">Bước 3 · Giải hệ &amp; Kết luận nhanh</div>
            <p class="mono text-xs sm:text-sm text-slate-900">Công thức giải nhanh: n(Fe) = (m<sub>X</sub> + 8·n<sub>e khí</sub>) / 80 = (${m} + 8 × ${fmt(neGas, 4)}) / 80 = <strong class="text-emerald-800">${fmt(x, 4)} mol</strong></p>
            <p class="text-xs text-slate-700 mt-1.5">
              ⇒ n(O) = <strong class="text-slate-900">${fmt(yClean, 4)} mol</strong> · Khối lượng sắt ban đầu m<sub>Fe</sub> = 56 × ${fmt(x, 4)} = <strong class="text-slate-900">${fmt(mFe, 2)} g</strong> (${fmt((mFe / m) * 100, 1)}% khối lượng hỗn hợp).<br>
              ⇒ Muối thu được là <strong class="text-slate-900">${fmt(saltMol, 4)} mol ${saltName}</strong> có khối lượng <strong class="text-slate-900">${fmt(saltMass, 2)} g</strong>.
            </p>
          </div>
        </div>
      `;
  }

  function solveKimLoai() {
    const [sym1, M1, n1] = document.getElementById("kl-m1").value.split("|");
    const g1 = parseFloat(document.getElementById("kl-g1").value) || 0;
    const [sym2, M2, n2] = document.getElementById("kl-m2").value.split("|");
    const g2 =
      sym2 === "none"
        ? 0
        : parseFloat(document.getElementById("kl-g2").value) || 0;
    const [gasName, kStr, acid, anion] = document
      .getElementById("kl-prod")
      .value.split("|");
    const k = Number(kStr);
    const out = document.getElementById("kl-output");

    const mol1 = g1 / Number(M1);
    const mol2 = sym2 === "none" ? 0 : g2 / Number(M2);
    const neTotal = mol1 * Number(n1) + mol2 * Number(n2);
    if (neTotal <= 0) {
      out.innerHTML =
        '<div class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-700 text-sm font-bold">Vui lòng nhập khối lượng kim loại lớn hơn 0.</div>';
      return;
    }

    const nGas = neTotal / k;
    const vDkc = nGas * 24.79;
    const vDktc = nGas * 22.4;
    const mAnion = anion === "NO3" ? neTotal * 62 : (neTotal / 2) * 96;
    const mSalt = g1 + g2 + mAnion;
    const gasFormulaHtml = gasName.replace(/(\d+)/g, "<sub>$1</sub>");

    out.innerHTML = `
        <h3 class="text-base font-extrabold text-slate-900">Kết quả Bảo toàn Electron (Kim loại + ${acid === "HNO3" ? "HNO₃" : "H₂SO₄ đặc"})</h3>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div class="rounded-xl bg-sky-50/80 border border-sky-200 p-3">
            <div class="text-[11px] font-semibold text-sky-700">Tổng n(e trao đổi)</div>
            <div class="text-lg font-extrabold text-sky-900 mono">${fmt(neTotal, 3)} mol</div>
          </div>
          <div class="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3">
            <div class="text-[11px] font-semibold text-emerald-700">n(${gasFormulaHtml})</div>
            <div class="text-lg font-extrabold text-emerald-900 mono">${fmt(nGas, 4)} mol</div>
          </div>
          <div class="rounded-xl bg-amber-50/80 border border-amber-200 p-3">
            <div class="text-[11px] font-semibold text-amber-700">V khí (đkc 24,79)</div>
            <div class="text-lg font-extrabold text-amber-900 mono">${fmt(vDkc, 3)} L</div>
          </div>
          <div class="rounded-xl bg-violet-50/80 border border-violet-200 p-3">
            <div class="text-[11px] font-semibold text-violet-700">Khối lượng muối</div>
            <div class="text-lg font-extrabold text-violet-900 mono">${fmt(mSalt, 2)} g</div>
          </div>
        </div>
        <div class="space-y-3 text-xs sm:text-sm leading-relaxed text-slate-700">
          <div class="step-box">
            <div class="text-xs font-extrabold text-sky-700 uppercase mb-1">Bước 1 · Các quá trình nhường electron</div>
            <p class="mono text-slate-800">${sym1}⁰ → ${sym1}⁺${n1} + ${n1}e &nbsp;|&nbsp; n(${sym1}) = ${g1}/${M1} = ${fmt(mol1, 4)} mol ⇒ n<sub>e</sub> = ${fmt(mol1 * Number(n1), 4)} mol</p>
            ${sym2 !== "none" && g2 > 0 ? `<p class="mono text-slate-800 mt-1">${sym2}⁰ → ${sym2}⁺${n2} + ${n2}e &nbsp;|&nbsp; n(${sym2}) = ${g2}/${M2} = ${fmt(mol2, 4)} mol ⇒ n<sub>e</sub> = ${fmt(mol2 * Number(n2), 4)} mol</p>` : ""}
            <p class="mt-1.5 text-emerald-700 font-bold">⇒ ∑n<sub>e cho</sub> = ${fmt(neTotal, 4)} mol</p>
          </div>
          <div class="step-box is-done">
            <div class="text-xs font-extrabold text-emerald-700 uppercase mb-1">Bước 2 · Bảo toàn e &amp; Công thức tính nhanh muối</div>
            <p class="mono text-slate-800">n(${gasFormulaHtml}) = ∑n<sub>e</sub> / ${k} = ${fmt(nGas, 4)} mol ⇒ V<sub>đkc</sub> = ${fmt(vDkc, 3)} L (hoặc V<sub>đktc</sub> = ${fmt(vDktc, 3)} L)</p>
            <p class="mono text-slate-900 mt-1">m<sub>muối</sub> = m<sub>KL</sub> + ${anion === "NO3" ? `62·n<sub>e</sub> = ${fmt(g1 + g2, 2)} + 62×${fmt(neTotal, 4)}` : `96·(n<sub>e</sub>/2) = ${fmt(g1 + g2, 2)} + 48×${fmt(neTotal, 4)}`} = <strong class="text-emerald-800">${fmt(mSalt, 2)} g</strong></p>
          </div>
        </div>
      `;
  }

  document.getElementById("qd-form").onsubmit = (e) => {
    e.preventDefault();
    solveQuyDoi();
  };
  document.getElementById("kl-form").onsubmit = (e) => {
    e.preventDefault();
    solveKimLoai();
  };
  document.getElementById("qd-preset-btn").onclick = () => {
    document.getElementById("qd-mass").value = "11.36";
    document.getElementById("qd-product").value = "NO|3|HNO3";
    document.getElementById("qd-gas-val").value = "1.4874";
    document.getElementById("qd-gas-unit").value = "dkc";
    solveQuyDoi();
  };
  document.querySelectorAll(".qd-ex").forEach((btn) => {
    btn.onclick = () => {
      document.getElementById("qd-mass").value = btn.dataset.m;
      document.getElementById("qd-product").value = btn.dataset.p;
      document.getElementById("qd-gas-val").value = btn.dataset.v;
      document.getElementById("qd-gas-unit").value = btn.dataset.u;
      solveQuyDoi();
    };
  });

  solveQuyDoi();
  solveKimLoai();
}
