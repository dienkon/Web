import "./engine.js";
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
        <div className="glass-effect rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white p-6 sm:p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 mb-4">
              <i className="fa-solid fa-spell-check text-xl" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Đọc danh pháp Hóa học
            </h1>
            <p className="text-sm text-slate-500 mt-2">
              Nhập công thức hóa học (VD: NaCl, H2SO4) hoặc tên thường (VD:
              Thuốc tím) để tra cứu.
            </p>
          </div>

          <div className="space-y-6">
            <div className="relative">
              <input
                type="text"
                id="formulaInput"
                placeholder="VD: KMnO4, Thuốc tím..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-4 pl-12 text-slate-800 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                autoComplete="off"
              />
              <i className="fa-solid fa-flask absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />

              <button
                id="readBtn"
                className="absolute right-2 top-2 bottom-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
              >
                <i className="fa-solid fa-search" />
                <span>Tra cứu</span>
              </button>
            </div>

            <div id="resultArea" className="hidden">
              <div className="p-5 rounded-2xl border border-emerald-100 bg-emerald-50/50 relative overflow-hidden text-sm">
                <div
                  id="resultContent"
                  className="text-slate-700 leading-relaxed space-y-3"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
function initialize() {
  const input = document.getElementById("formulaInput");
  const readBtn = document.getElementById("readBtn");
  const resultArea = document.getElementById("resultArea");
  const resultContent = document.getElementById("resultContent");

  function processNomenclature() {
    const query = input.value.trim();
    if (!query) {
      input.focus();
      return;
    }

    resultArea.classList.remove("hidden");
    resultContent.innerHTML = "";

    try {
      // Gọi hàm từ engine.js
      const result = NomenclatureEngine.analyze(query);

      let html = "";
      if (result.found) {
        html += `<div class="mb-3"><span class="text-xs font-bold text-emerald-600 uppercase tracking-wider">Công thức:</span> <div class="text-lg font-bold text-slate-900 mt-1">${result.formula}</div></div>`;
        html += `<div class="mb-3"><span class="text-xs font-bold text-emerald-600 uppercase tracking-wider">Tên IUPAC:</span> <div class="font-medium text-slate-800 mt-1">${result.iupac}</div></div>`;
        if (result.commonName) {
          html += `<div class="mb-3"><span class="text-xs font-bold text-emerald-600 uppercase tracking-wider">Tên thường:</span> <div class="font-medium text-slate-800 mt-1">${result.commonName}</div></div>`;
        }
        html += `<div class="mb-1"><span class="text-xs font-bold text-emerald-600 uppercase tracking-wider">Phân loại:</span> <div class="inline-block bg-slate-200 text-slate-700 px-2 py-0.5 rounded text-xs ml-2">${result.type}</div></div>`;
      } else {
        html = `<div class="text-amber-600 font-medium flex items-start gap-2">
                                <i class="fa-solid fa-circle-info mt-0.5"></i>
                                <span>Chưa tìm thấy hoặc không thể phân tích danh pháp của "${query}". Vui lòng kiểm tra lại cú pháp (VD: H2SO4, Fe2(SO4)3, C2H5OH).</span>
                            </div>`;
      }

      resultContent.innerHTML = html;
    } catch (error) {
      resultContent.innerHTML = `<div class='text-red-500 font-medium'><i class='fa-solid fa-triangle-exclamation mr-1'></i> Đã xảy ra lỗi khi phân tích.</div>`;
    }
  }

  readBtn.addEventListener("click", processNomenclature);
  input.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      processNomenclature();
    }
  });
}
