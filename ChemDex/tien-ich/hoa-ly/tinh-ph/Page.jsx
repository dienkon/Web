import { dominantIon } from "./ion.mjs";
import ToolBank from "../../../src/ToolBank";
import { useLayoutEffect } from "react";
export default function Page() {
  useLayoutEffect(initialize, []);
  return (
    <>
      <a
        href="../../" aria-label="Quay lại tiện ích"
        className="fixed top-4 left-4 md:top-6 md:left-6 z-50 flex items-center justify-center w-10 h-10 bg-white rounded-full shadow-[0_2px_10px_rgb(0,0,0,0.06)] border border-slate-100 text-slate-400 hover:text-slate-800 hover:scale-105 active:scale-95 transition-all duration-200"
      >
        <i className="fa-solid fa-arrow-left" />
      </a>
      <main className="w-full max-w-md">
        <ToolBank />
        <div className="glass-effect rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white p-6 sm:p-8">
          <div className="space-y-6">
            <div className="flex space-x-2 border-b border-slate-200 overflow-x-auto whitespace-nowrap hide-scrollbar">
              <button
                className="tab-btn active px-4 py-2 text-sm font-semibold text-amber-600 border-b-2 border-amber-600"
                data-target="strong"
              >
                Mạnh
              </button>
              <button
                className="tab-btn px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
                data-target="weak"
              >
                Yếu
              </button>
              <button
                className="tab-btn px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
                data-target="buffer"
              >
                Đệm
              </button>
            </div>

            <form noValidate id="strong" className="tab-content space-y-4">
              <select id="ph-strong-mode" aria-label="Loại nồng độ" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800">
                <option value="solute">Chất tan một nấc (HCl, NaOH)</option>
                <option value="ion">Ion cân bằng [H⁺] hoặc [OH⁻]</option>
              </select>
              <div>
                <label htmlFor="ph-strong-c" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Nồng độ (mol/L)
                </label>
                <input
                  type="number"
                  id="ph-strong-c"
                  step="any"
                  placeholder="VD: 0.01"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="strongType"
                    defaultValue="acid"
                    defaultChecked
                    className="text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    Axit (H⁺)
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="strongType"
                    defaultValue="base"
                    className="text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    Bazơ (OH⁻)
                  </span>
                </label>
              </div>
              <button
                type="submit"
                data-action="calcStrong"
                className="w-full py-4 mt-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-2xl shadow-lg transition-all active:scale-[0.98]"
              >
                Tính pH
              </button>
              <div
                role="status" id="res-strong"
                className="hidden mt-4 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-center"
              />
            </form>

            <form noValidate id="weak" className="tab-content hidden space-y-4">
              <div>
                <label htmlFor="ph-weak-c" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Nồng độ phân tích (C) (M)
                </label>
                <input
                  type="number"
                  id="ph-weak-c"
                  step="any"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="ph-weak-k" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  Hằng số Ka hoặc Kb (K)
                </label>
                <input
                  type="number" step="any"
                  id="ph-weak-k"
                  placeholder="VD: 1.8e-5"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="weakType"
                    defaultValue="acid"
                    defaultChecked
                    className="text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    Axit yếu (Ka)
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="weakType"
                    defaultValue="base"
                    className="text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    Bazơ yếu (Kb)
                  </span>
                </label>
              </div>
              <button
                type="submit"
                data-action="calcWeak"
                className="w-full py-4 mt-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-2xl shadow-lg transition-all active:scale-[0.98]"
              >
                Tính pH
              </button>
              <div
                role="status" id="res-weak"
                className="hidden mt-4 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-center"
              />
            </form>

            <form noValidate id="buffer" className="tab-content hidden space-y-4">
              <p className="text-xs text-slate-500 font-semibold mb-2">
                Phương trình Henderson-Hasselbalch
              </p>
              <div>
                <label htmlFor="ph-buf-pka" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                  pKa của Axit
                </label>
                <input
                  type="number"
                  id="ph-buf-pka"
                  step="any"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ph-buf-salt" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                    Nồng độ Muối
                  </label>
                  <input
                    type="number"
                    id="ph-buf-salt"
                    step="any"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="ph-buf-acid" className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                    Nồng độ Axit
                  </label>
                  <input
                    type="number"
                    id="ph-buf-acid"
                    step="any"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              </div>
              <button
                type="submit"
                data-action="calcBuffer"
                className="w-full py-4 mt-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-2xl shadow-lg transition-all active:scale-[0.98]"
              >
                Tính pH Đệm
              </button>
              <div
                role="status" id="res-buffer"
                className="hidden mt-4 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-center"
              />
            </form>
          </div>

          <style>
            .hide-scrollbar::-webkit-scrollbar &#123; display: none; &#125;
            .hide-scrollbar &#123; -ms-overflow-style: none; scrollbar-width:
            none; &#125;
          </style>
        </div>
      </main>
    </>
  );
}
function initialize() {
  // Tabs logic
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.classList.contains("active")));
    btn.onclick = () => {
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.setAttribute("aria-pressed", String(btn === b));
        b.classList.remove(
          "active",
          "text-amber-600",
          "border-b-2",
          "border-amber-600",
        );
        b.classList.add("text-slate-500");
      });
      btn.classList.add(
        "active",
        "text-amber-600",
        "border-b-2",
        "border-amber-600",
      );
      btn.classList.remove("text-slate-500");

      document
        .querySelectorAll(".tab-content")
        .forEach((c) => c.classList.add("hidden"));
      const form = document.getElementById(btn.dataset.target);
      invalidate(form);
      form.classList.remove("hidden");
    };
  });

  function invalidate(form) {
    const result = form.querySelector('[role="status"]');
    result.classList.add("hidden");
    result.textContent = "";
    for (const field of form.querySelectorAll("[aria-invalid]")) {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
  }

  function validate(form, calculate) {
    form.oninput = () => invalidate(form);
    form.onsubmit = (event) => {
      event.preventDefault();
      invalidate(form);
      for (const field of form.querySelectorAll('input[type="number"]')) {
        const value = field.valueAsNumber;
        if (Number.isFinite(value) && (field.id === "ph-buf-pka" || value > 0)) continue;
        const result = form.querySelector('[role="status"]');
        field.setAttribute("aria-invalid", "true");
        field.setAttribute("aria-describedby", result.id);
        result.textContent = field.id === "ph-buf-pka" ? "Nhập pKa hữu hạn."
          : field.id === "ph-weak-k" ? "Hằng số phân ly phải lớn hơn 0."
          : form.id === "buffer" ? "Công thức đệm cần cả axit và muối có nồng độ lớn hơn 0 M."
          : "Nhập nồng độ lớn hơn 0 M.";
        result.classList.remove("hidden");
        field.focus();
        return;
      }
      calculate();
    };
  }

  function displayResult(elId, ph) {
    const el = document.getElementById(elId);
    el.classList.remove("hidden");
    if (!Number.isFinite(ph)) {
      el.textContent = "Giá trị nằm ngoài phạm vi tính toán.";
      return;
    }
    const displayed = Number(ph.toPrecision(4));
    const medium = displayed < 7 ? "Axit" : displayed > 7 ? "Bazơ" : "Gần trung tính";
    const ionic = elId === "res-strong" && document.getElementById("ph-strong-mode").value === "ion";
    const note = elId === "res-buffer" ? "Xấp xỉ Henderson–Hasselbalch ở 25 °C."
      : ionic ? "Tính trực tiếp từ nồng độ ion cân bằng ở 25 °C."
      : "Chất tan một nấc ở 25 °C. Đã tính sự tự ion hóa của nước (Kw = 10⁻¹⁴).";
    el.innerHTML = `<span class="text-sm font-semibold text-slate-500">Môi trường: ${medium}</span><br><span class="text-3xl font-bold">pH = ${ph.toPrecision(4)}</span><small class="block mt-2 font-normal">${note}</small>`;
  }

  function calcStrong() {
    const c = parseFloat(document.getElementById("ph-strong-c").value);
    if (isNaN(c) || c <= 0) return;
    const isAcid =
      document.querySelector('input[name="strongType"]:checked').value ===
      "acid";
    const x = document.getElementById("ph-strong-mode").value === "ion" ? c : dominantIon(c);
    const ph = isAcid ? -Math.log10(x) : 14 + Math.log10(x);
    displayResult("res-strong", ph);
  }

  function calcWeak() {
    const c = parseFloat(document.getElementById("ph-weak-c").value);
    const k = parseFloat(document.getElementById("ph-weak-k").value);
    if (isNaN(c) || isNaN(k) || c <= 0 || k <= 0) return;

    const isAcid =
      document.querySelector('input[name="weakType"]:checked').value === "acid";

    const x = dominantIon(c, k);
    const ph = isAcid ? -Math.log10(x) : 14 + Math.log10(x);
    displayResult("res-weak", ph);
  }

  function calcBuffer() {
    const pka = parseFloat(document.getElementById("ph-buf-pka").value);
    const salt = parseFloat(document.getElementById("ph-buf-salt").value);
    const acid = parseFloat(document.getElementById("ph-buf-acid").value);

    if (isNaN(pka) || isNaN(salt) || isNaN(acid) || acid <= 0) return;

    let ph = pka + Math.log10(salt) - Math.log10(acid);
    displayResult("res-buffer", ph);
  }

  validate(document.getElementById("strong"), calcStrong);
  validate(document.getElementById("weak"), calcWeak);
  validate(document.getElementById("buffer"), calcBuffer);
}
