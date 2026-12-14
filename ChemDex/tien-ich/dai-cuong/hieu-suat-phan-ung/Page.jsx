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
          <div className="space-y-6">
            <div className="flex space-x-2 border-b border-slate-200">
              <button
                className="tab-btn active px-4 py-2 text-sm font-semibold text-blue-600 border-b-2 border-blue-600"
                data-target="limit"
              >
                Chất giới hạn
              </button>
              <button
                className="tab-btn px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
                data-target="yield"
              >
                Hiệu suất (H%)
              </button>
            </div>

            <form id="limit" className="tab-content space-y-4">
              <p className="text-xs text-slate-500 font-semibold mb-2">
                Cho phản ứng: aA + bB → Sản phẩm
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="lm-a" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                    Hệ số a
                  </label>
                  <input
                    type="number"
                    id="lm-a"
                    step="any"
                    placeholder="1"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="lm-na" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                    Mol A ban đầu
                  </label>
                  <input
                    type="number"
                    id="lm-na"
                    step="any"
                    placeholder="0"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="lm-b" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                    Hệ số b
                  </label>
                  <input
                    type="number"
                    id="lm-b"
                    step="any"
                    placeholder="1"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="lm-nb" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                    Mol B ban đầu
                  </label>
                  <input
                    type="number"
                    id="lm-nb"
                    step="any"
                    placeholder="0"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
              <button
                type="button"
                data-action="calcLimit"
                className="w-full py-4 mt-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-2xl shadow-lg transition-all active:scale-[0.98]"
              >
                Xác định
              </button>

              <div
                id="lm-result"
                className="hidden mt-4 bg-blue-50 border border-blue-100 rounded-2xl p-4 text-center"
              />
            </form>

            <form id="yield" className="tab-content hidden space-y-4">
              <div>
                <label htmlFor="y-actual" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Lượng thực tế thu được (m hoặc n)
                </label>
                <input
                  type="number"
                  id="y-actual"
                  step="any"
                  className="calc-y w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label htmlFor="y-theoretical" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Lượng lý thuyết (m hoặc n)
                </label>
                <input
                  type="number"
                  id="y-theoretical"
                  step="any"
                  className="calc-y w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label htmlFor="y-h" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Hiệu suất (H%) (%)
                </label>
                <input
                  type="number"
                  id="y-h"
                  step="any"
                  className="calc-y w-full px-4 py-3 bg-blue-50 border border-blue-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-blue-900 font-bold"
                />
              </div>
              <p className="text-xs text-slate-400 text-center">
                Nhập 2 ô bất kỳ để tính ô còn lại.
              </p>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
function initialize() {
  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.remove(
          "active",
          "text-blue-600",
          "border-b-2",
          "border-blue-600",
        );
        b.classList.add("text-slate-500");
      });
      btn.classList.add(
        "active",
        "text-blue-600",
        "border-b-2",
        "border-blue-600",
      );
      btn.classList.remove("text-slate-500");

      document
        .querySelectorAll(".tab-content")
        .forEach((c) => c.classList.add("hidden"));
      document.getElementById(btn.dataset.target).classList.remove("hidden");
    });
  });

  // Chất giới hạn
  function calcLimit() {
    const a = parseFloat(document.getElementById("lm-a").value) || 1;
    const na = parseFloat(document.getElementById("lm-na").value) || 0;
    const b = parseFloat(document.getElementById("lm-b").value) || 1;
    const nb = parseFloat(document.getElementById("lm-nb").value) || 0;

    const res = document.getElementById("lm-result");
    res.classList.remove("hidden");

    if (na / a < nb / b) {
      res.innerHTML = `<span class="font-bold text-red-600">Chất A hết (Giới hạn).</span><br><span class="text-sm text-slate-600">Chất B dư: ${(nb - (na / a) * b).toPrecision(4)} mol.</span>`;
    } else if (na / a > nb / b) {
      res.innerHTML = `<span class="font-bold text-red-600">Chất B hết (Giới hạn).</span><br><span class="text-sm text-slate-600">Chất A dư: ${(na - (nb / b) * a).toPrecision(4)} mol.</span>`;
    } else {
      res.innerHTML = `<span class="font-bold text-emerald-600">Phản ứng vừa đủ.</span><br><span class="text-sm text-slate-600">Không có chất dư.</span>`;
    }
  }

  // Hiệu suất logic
  const yInputs = {
    act: document.getElementById("y-actual"),
    the: document.getElementById("y-theoretical"),
    h: document.getElementById("y-h"),
  };
  document.querySelectorAll(".calc-y").forEach((el) =>
    el.addEventListener("input", (e) => {
      let act = parseFloat(yInputs.act.value);
      let the = parseFloat(yInputs.the.value);
      let h = parseFloat(yInputs.h.value);

      if (e.target !== yInputs.h && !isNaN(act) && !isNaN(the) && the !== 0)
        yInputs.h.value = ((act / the) * 100).toPrecision(5);
      if (e.target !== yInputs.act && !isNaN(h) && !isNaN(the))
        yInputs.act.value = ((the * h) / 100).toPrecision(5);
      if (e.target !== yInputs.the && !isNaN(act) && !isNaN(h) && h !== 0)
        yInputs.the.value = ((act * 100) / h).toPrecision(5);
    }),
  );

  document.querySelector('[data-action="calcLimit"]').onclick = calcLimit;
}
