import { bindPhysicalInputs } from "../../../src/physicalInputs";
import { arrhenius } from "../../../shared/chemistry/physical-calculators.mjs";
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
            <p className="text-xs text-slate-500 font-semibold mb-4 text-center">
              k = A * e<sup>-Ea/RT</sup>
            </p>
            <form id="calcForm" className="space-y-4">
              <div>
                <label htmlFor="dh-k" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Hằng số tốc độ (k)
                </label>
                <input
                  type="number"
                  id="dh-k"
                  step="any"
                  className="calc-dh w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="dh-A" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Thừa số tiền mũ (A)
                </label>
                <input
                  type="number"
                  id="dh-A"
                  step="any"
                  className="calc-dh w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="dh-ea" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Năng lượng hoạt hóa (Ea) (J/mol)
                </label>
                <input
                  type="number"
                  id="dh-ea"
                  step="any"
                  className="calc-dh w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="dh-t" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Nhiệt độ (T) (K)
                </label>
                <input
                  type="number"
                  id="dh-t"
                  step="any"
                  className="calc-dh w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <p id="dh-result" role="status" className="hidden text-sm text-amber-800" />
            </form>
            <p className="text-xs text-slate-400 text-center">
              Nhập 3 ô bất kỳ để tính ô còn lại.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
function initialize() {
  return bindPhysicalInputs("dh", "k A ea t".split(" "), arrhenius);
}
