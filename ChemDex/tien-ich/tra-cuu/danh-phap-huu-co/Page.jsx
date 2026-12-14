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
                data-target="m-carbon"
              >
                Mạch Carbon
              </button>
              <button
                className="tab-btn px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
                data-target="group"
              >
                Nhóm chức
              </button>
            </div>

            <div id="m-carbon" className="tab-content space-y-4">
              <p className="text-xs text-slate-500 font-semibold mb-2">
                Tên gọi mạch Carbon chính (IUPAC):
              </p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C1:</span> <span>Meth- (Mê)</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C2:</span> <span>Eth- (Em)</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C3:</span>{" "}
                  <span>Prop- (Phải)</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C4:</span>{" "}
                  <span>But- (Bưng)</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C5:</span>{" "}
                  <span>Pent- (Phân)</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C6:</span> <span>Hex- (Hóa)</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C7:</span>{" "}
                  <span>Hept- (Học)</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C8:</span> <span>Oct- (Ở)</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C9:</span>{" "}
                  <span>Non- (Ngoài)</span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between">
                  <span className="font-bold">C10:</span>{" "}
                  <span>Dec- (Đồng)</span>
                </div>
              </div>
              <p className="text-xs italic text-slate-500 mt-2 text-center">
                Mẹo: Mẹ Em Phải Bón Phân Hóa Học Ở Ngoài Đồng.
              </p>
            </div>

            <div id="group" className="tab-content hidden space-y-4">
              <p className="text-xs text-slate-500 font-semibold mb-2">
                Các nhóm chức phổ biến (Theo mức độ ưu tiên):
              </p>
              <ul className="space-y-3">
                <li className="bg-slate-50 p-3 border border-slate-200 rounded-xl">
                  <div className="font-bold text-emerald-800 text-base mb-1">
                    -COOH (Axit Cacboxylic)
                  </div>
                  <div className="text-sm text-slate-700">
                    Tên thay thế:{" "}
                    <span className="font-medium text-emerald-600">
                      Axit ...-oic
                    </span>
                  </div>
                </li>
                <li className="bg-slate-50 p-3 border border-slate-200 rounded-xl">
                  <div className="font-bold text-emerald-800 text-base mb-1">
                    -COO- (Este)
                  </div>
                  <div className="text-sm text-slate-700">
                    Tên thay thế:{" "}
                    <span className="font-medium text-emerald-600">
                      ...-oat
                    </span>
                  </div>
                </li>
                <li className="bg-slate-50 p-3 border border-slate-200 rounded-xl">
                  <div className="font-bold text-emerald-800 text-base mb-1">
                    -CHO (Andehit)
                  </div>
                  <div className="text-sm text-slate-700">
                    Tên thay thế:{" "}
                    <span className="font-medium text-emerald-600">...-al</span>
                  </div>
                </li>
                <li className="bg-slate-50 p-3 border border-slate-200 rounded-xl">
                  <div className="font-bold text-emerald-800 text-base mb-1">
                    -CO- (Xeton)
                  </div>
                  <div className="text-sm text-slate-700">
                    Tên thay thế:{" "}
                    <span className="font-medium text-emerald-600">...-on</span>
                  </div>
                </li>
                <li className="bg-slate-50 p-3 border border-slate-200 rounded-xl">
                  <div className="font-bold text-emerald-800 text-base mb-1">
                    -OH (Ancol/Phenol)
                  </div>
                  <div className="text-sm text-slate-700">
                    Tên thay thế:{" "}
                    <span className="font-medium text-emerald-600">...-ol</span>
                  </div>
                </li>
                <li className="bg-slate-50 p-3 border border-slate-200 rounded-xl">
                  <div className="font-bold text-emerald-800 text-base mb-1">
                    -NH₂ (Amin)
                  </div>
                  <div className="text-sm text-slate-700">
                    Tên thay thế:{" "}
                    <span className="font-medium text-emerald-600">
                      ...-amin
                    </span>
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
