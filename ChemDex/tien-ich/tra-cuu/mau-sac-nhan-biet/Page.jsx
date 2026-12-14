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
                className="tab-btn active px-4 py-2 text-sm font-semibold text-emerald-600 border-b-2 border-emerald-600"
                data-target="flame"
              >
                Màu ngọn lửa
              </button>
              <button
                className="tab-btn px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
                data-target="precip"
              >
                Màu kết tủa
              </button>
            </div>

            <div id="flame" className="tab-content space-y-4">
              <p className="text-xs text-slate-500 font-semibold mb-2">
                Nhận biết kim loại kiềm/kiềm thổ qua màu ngọn lửa:
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">Li (Liti)</span>
                  <div className="w-6 h-6 rounded-full shadow-inner bg-[#ff0000]" />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">Na (Natri)</span>
                  <div className="w-6 h-6 rounded-full shadow-inner bg-[#ffcc00]" />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">K (Kali)</span>
                  <div className="w-6 h-6 rounded-full shadow-inner bg-[#cc99ff]" />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">Rb (Rubidi)</span>
                  <div className="w-6 h-6 rounded-full shadow-inner bg-[#ff0066]" />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">Cs (Xesi)</span>
                  <div className="w-6 h-6 rounded-full shadow-inner bg-[#0066ff]" />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">Ca (Canxi)</span>
                  <div className="w-6 h-6 rounded-full shadow-inner bg-[#ff6600]" />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">Sr (Stronti)</span>
                  <div className="w-6 h-6 rounded-full shadow-inner bg-[#ff0000]" />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">Ba (Bari)</span>
                  <div className="w-6 h-6 rounded-full shadow-inner bg-[#99ff33]" />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <span className="font-bold text-slate-800">Cu (Đồng)</span>
                  <div className="w-6 h-6 rounded-full shadow-inner bg-[#00ffcc]" />
                </div>
              </div>
            </div>

            <div id="precip" className="tab-content hidden space-y-4">
              <p className="text-xs text-slate-500 font-semibold mb-2">
                Một số kết tủa phổ biến:
              </p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-white border-2 border-slate-300 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800">Trắng:</span>{" "}
                    AgCl, BaSO₄, CaCO₃, Mg(OH)₂, Al(OH)₃ (keo trắng)
                  </div>
                </li>
                <li className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-[#3b82f6] border border-blue-400 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800">Xanh lam:</span>{" "}
                    Cu(OH)₂
                  </div>
                </li>
                <li className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-[#15803d] border border-green-700 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800">
                      Trắng xanh lơ (hóa nâu ngoài kk):
                    </span>{" "}
                    Fe(OH)₂
                  </div>
                </li>
                <li className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-[#b91c1c] border border-red-700 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800">Nâu đỏ:</span>{" "}
                    Fe(OH)₃
                  </div>
                </li>
                <li className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-[#fde047] border border-yellow-300 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800">Vàng nhạt:</span>{" "}
                    AgBr, BaCrO₄, PbCrO₄
                  </div>
                </li>
                <li className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-[#eab308] border border-yellow-500 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800">Vàng đậm:</span>{" "}
                    AgI, Ag₃PO₄
                  </div>
                </li>
                <li className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-[#171717] border border-black flex-shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800">Đen:</span> CuS,
                    FeS, PbS, Ag₂S
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
function initialize() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.remove(
          "active",
          "text-emerald-600",
          "border-b-2",
          "border-emerald-600",
        );
        b.classList.add("text-slate-500");
      });
      btn.classList.add(
        "active",
        "text-emerald-600",
        "border-b-2",
        "border-emerald-600",
      );
      btn.classList.remove("text-slate-500");

      document
        .querySelectorAll(".tab-content")
        .forEach((c) => c.classList.add("hidden"));
      document.getElementById(btn.dataset.target).classList.remove("hidden");
    });
  });
}
