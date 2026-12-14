import ToolBank from "../../../src/ToolBank";
import { useLayoutEffect } from "react";
export default function Page() {
  useLayoutEffect(initialize, []);
  return (
    <>
      <a
        href="../../"
        className="fixed top-4 left-4 md:top-6 md:left-6 z-50 flex items-center justify-center w-10 h-10 bg-white rounded-full shadow-[0_2px_10px_rgb(0,0,0,0.06)] border border-slate-100 text-slate-400 hover:text-slate-800 hover:scale-105 active:scale-95 transition-all duration-200"
      >
        <i className="fa-solid fa-arrow-left" />
      </a>
      <main className="w-full max-w-md">
        <ToolBank />
        <div className="glass-effect rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white p-6 sm:p-8">
          <div className="space-y-4">
            <p className="text-xs text-slate-500 font-semibold mb-2">
              Cho phản ứng: aA + bB ⇌ cC + dD
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="cb-a" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Hệ số a
                </label>
                <input
                  type="number"
                  id="cb-a"
                  step="any"
                  placeholder="1"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="cb-ca" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  [A] lúc cân bằng
                </label>
                <input
                  type="number"
                  id="cb-ca"
                  step="any"
                  placeholder="0"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="cb-b" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Hệ số b
                </label>
                <input
                  type="number"
                  id="cb-b"
                  step="any"
                  placeholder="1"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="cb-cb" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  [B] lúc cân bằng
                </label>
                <input
                  type="number"
                  id="cb-cb"
                  step="any"
                  placeholder="0"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="cb-c" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Hệ số c
                </label>
                <input
                  type="number"
                  id="cb-c"
                  step="any"
                  placeholder="1"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="cb-cc" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  [C] lúc cân bằng
                </label>
                <input
                  type="number"
                  id="cb-cc"
                  step="any"
                  placeholder="0"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="cb-d" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Hệ số d
                </label>
                <input
                  type="number"
                  id="cb-d"
                  step="any"
                  placeholder="1"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="cb-cd" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  [D] lúc cân bằng
                </label>
                <input
                  type="number"
                  id="cb-cd"
                  step="any"
                  placeholder="0"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div className="flex items-center gap-4 py-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="cbType"
                  defaultValue="kc"
                  defaultChecked
                  className="text-amber-500 focus:ring-amber-500"
                />
                <span className="text-sm font-medium text-slate-700">
                  Theo nồng độ (Kc)
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="cbType"
                  defaultValue="kp"
                  className="text-amber-500 focus:ring-amber-500"
                />
                <span className="text-sm font-medium text-slate-700">
                  Theo áp suất (Kp)
                </span>
              </label>
            </div>

            <button
              type="button"
              data-action="calcK"
              className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-2xl shadow-lg transition-all active:scale-[0.98]"
            >
              Tính hằng số K
            </button>

            <div
              id="cb-result"
              className="hidden mt-4 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-center"
            />
          </div>
        </div>
      </main>
    </>
  );
}
function initialize() {
  function calcK() {
    const a = parseFloat(document.getElementById("cb-a").value) || 1;
    const b = parseFloat(document.getElementById("cb-b").value) || 1;
    const c = parseFloat(document.getElementById("cb-c").value) || 1;
    const d = parseFloat(document.getElementById("cb-d").value) || 1;

    const ca = parseFloat(document.getElementById("cb-ca").value) || 0;
    const cb = parseFloat(document.getElementById("cb-cb").value) || 0;
    const cc = parseFloat(document.getElementById("cb-cc").value) || 0;
    const cd = parseFloat(document.getElementById("cb-cd").value) || 0;

    const isKc =
      document.querySelector('input[name="cbType"]:checked').value === "kc";
    const prefix = isKc ? "Kc" : "Kp";

    if (ca === 0 && cb === 0 && cc === 0 && cd === 0) return;

    // K = ([C]^c * [D]^d) / ([A]^a * [B]^b)
    // If a reactant is 0, we can't divide by zero. So we check if denominators are non-zero.
    let numerator = Math.pow(cc, c) * Math.pow(cd, d);
    let denominator = Math.pow(ca, a) * Math.pow(cb, b);

    const res = document.getElementById("cb-result");
    res.classList.remove("hidden");

    if (denominator === 0) {
      res.innerHTML = `<span class="text-red-600 font-bold">Lỗi: Nồng độ/Áp suất của chất phản ứng bằng 0!</span>`;
    } else {
      const K = numerator / denominator;
      res.innerHTML = `<span class="text-sm font-semibold text-slate-500">Kết quả:</span><br><span class="text-2xl font-bold text-amber-600">${prefix} = ${K.toPrecision(5)}</span>`;
    }
  }

  document.querySelector('[data-action="calcK"]').onclick = calcK;
}
