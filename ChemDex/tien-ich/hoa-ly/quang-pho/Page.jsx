import { bindPhysicalInputs } from "../../../src/physicalInputs";
import { beerLambert } from "../../../shared/chemistry/physical-calculators.mjs";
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
              A = ε · l · C   |   A = -log(T)
            </p>
            <form id="calcForm" className="space-y-4">
              <div>
                <label htmlFor="bl-a" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Độ hấp thụ (A)
                </label>
                <input
                  type="number"
                  id="bl-a"
                  step="any"
                  className="calc-bl w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="bl-e" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Hệ số hấp thụ phân tử (ε) (L/(mol·cm))
                </label>
                <input
                  type="number"
                  id="bl-e"
                  step="any"
                  className="calc-bl w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="bl-l" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Chiều dày cuvet (l) (cm)
                </label>
                <input
                  type="number"
                  id="bl-l"
                  step="any"
                  placeholder="Mặc định: 1 cm"
                  className="calc-bl w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="bl-c" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Nồng độ (C) (mol/L)
                </label>
                <input
                  type="number"
                  id="bl-c"
                  step="any"
                  className="calc-bl w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div className="h-px w-full bg-slate-100 my-4" />

              <div>
                <label htmlFor="bl-t" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Độ truyền qua (T) (%)
                </label>
                <input
                  type="number"
                  id="bl-t"
                  step="any"
                  className="calc-bl w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <p id="bl-result" role="status" className="hidden text-sm text-amber-800" />
            </form>
            <p className="text-xs text-slate-400 text-center">
              Nhập giá trị để hệ thống tự động tính các ô còn lại.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
function initialize() {
  return bindPhysicalInputs("bl", "a e l c t".split(" "), beerLambert);
}
