import { bindPhysicalInputs } from "../../../src/physicalInputs";
import { nernst } from "../../../shared/chemistry/physical-calculators.mjs";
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
              E = E° - (RT/nF)lnQ
            </p>
            <form id="calcForm" className="space-y-4">
              <div>
                <label htmlFor="ne-e0" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Sức điện động chuẩn (E°) (V)
                </label>
                <input
                  type="number"
                  id="ne-e0"
                  step="any"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="ne-n" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Số electron trao đổi (n)
                </label>
                <input
                  type="number"
                  id="ne-n"
                  step="1"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="ne-q" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Thương số phản ứng (Q)
                </label>
                <input
                  type="number"
                  id="ne-q"
                  step="any"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="ne-t" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Nhiệt độ (T) (K)
                </label>
                <input
                  type="number"
                  id="ne-t"
                  step="any"
                  placeholder="Mặc định: 298.15 K (25°C)"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <button
                type="button"
                data-action="calcNernst"
                className="w-full py-4 mt-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-2xl shadow-lg transition-all active:scale-[0.98]"
              >
                Tính E
              </button>

              <div
                id="ne-result" role="status"
                className="hidden mt-4 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-center"
              />
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
function initialize() {
  return bindPhysicalInputs("ne", "e0 n q t".split(" "), nernst, "calcNernst");
}
