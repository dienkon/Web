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
          <div className="space-y-6">
            <div className="flex space-x-2 border-b border-slate-200">
              <button
                className="tab-btn active px-4 py-2 text-sm font-semibold text-emerald-600 border-b-2 border-emerald-600"
                data-target="rules"
              >
                Quy tắc
              </button>
              <button
                className="tab-btn px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
                data-target="table"
              >
                Bảng tra
              </button>
            </div>

            <div id="rules" className="tab-content space-y-4">
              <ul className="space-y-3">
                <li className="bg-emerald-50 text-emerald-900 p-3 rounded-xl border border-emerald-100 text-sm">
                  <span className="font-bold">
                    1. Hầu hết các muối của kim loại kiềm (Li⁺, Na⁺, K⁺,...) và
                    muối Amoni (NH₄⁺)
                  </span>{" "}
                  đều <span className="font-bold text-emerald-700">dễ tan</span>
                  .
                </li>
                <li className="bg-emerald-50 text-emerald-900 p-3 rounded-xl border border-emerald-100 text-sm">
                  <span className="font-bold">
                    2. Tất cả các muối Nitrat (NO₃⁻) và Axetat (CH₃COO⁻)
                  </span>{" "}
                  đều <span className="font-bold text-emerald-700">dễ tan</span>
                  .
                </li>
                <li className="bg-amber-50 text-amber-900 p-3 rounded-xl border border-amber-100 text-sm">
                  <span className="font-bold">
                    3. Hầu hết các muối Clorua (Cl⁻), Bromua (Br⁻), Iotua (I⁻)
                  </span>{" "}
                  đều tan,{" "}
                  <span className="font-bold text-red-600">Ngoại trừ:</span>{" "}
                  Ag⁺, Pb²⁺ (ít tan), Hg₂²⁺.
                </li>
                <li className="bg-amber-50 text-amber-900 p-3 rounded-xl border border-amber-100 text-sm">
                  <span className="font-bold">
                    4. Hầu hết các muối Sunfat (SO₄²⁻)
                  </span>{" "}
                  đều tan,{" "}
                  <span className="font-bold text-red-600">Ngoại trừ:</span>{" "}
                  Ba²⁺, Sr²⁺, Pb²⁺, Ca²⁺ (ít tan), Ag⁺ (ít tan).
                </li>
                <li className="bg-red-50 text-red-900 p-3 rounded-xl border border-red-100 text-sm">
                  <span className="font-bold">
                    5. Hầu hết các Hidroxit (OH⁻)
                  </span>{" "}
                  đều <span className="font-bold text-red-600">không tan</span>,{" "}
                  <span className="font-bold text-emerald-700">Ngoại trừ:</span>{" "}
                  Li⁺, Na⁺, K⁺, Ba²⁺, Ca²⁺ (ít tan), Sr²⁺ (ít tan).
                </li>
                <li className="bg-red-50 text-red-900 p-3 rounded-xl border border-red-100 text-sm">
                  <span className="font-bold">
                    6. Hầu hết các muối Sunfua (S²⁻), Cacbonat (CO₃²⁻), Cromat
                    (CrO₄²⁻), Photphat (PO₄³⁻)
                  </span>{" "}
                  đều <span className="font-bold text-red-600">không tan</span>,{" "}
                  <span className="font-bold text-emerald-700">Ngoại trừ:</span>{" "}
                  Các muối của kim loại kiềm và Amoni. (Lưu ý: BaS, CaS, SrS
                  tan).
                </li>
              </ul>
            </div>

            <div id="table" className="tab-content hidden space-y-4">
              <p className="text-xs text-slate-500 font-medium text-center">
                Tra cứu tính tan nhanh bằng cách chọn Ion
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                    Cation (Kim loại/NH4+)
                  </label>
                  <select
                    id="cation"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
                  >
                    <option value="Na">Na⁺, K⁺, NH₄⁺</option>
                    <option value="Ag">Ag⁺</option>
                    <option value="Ba">Ba²⁺</option>
                    <option value="Ca">Ca²⁺</option>
                    <option value="Cu">Cu²⁺, Fe²⁺, Zn²⁺...</option>
                    <option value="Pb">Pb²⁺</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-2 ml-1">
                    Anion (Gốc axit/OH-)
                  </label>
                  <select
                    id="anion"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-800"
                  >
                    <option value="NO3">NO₃⁻, CH₃COO⁻</option>
                    <option value="Cl">Cl⁻, Br⁻, I⁻</option>
                    <option value="SO4">SO₄²⁻</option>
                    <option value="OH">OH⁻</option>
                    <option value="CO3">CO₃²⁻, PO₄³⁻, S²⁻</option>
                  </select>
                </div>
              </div>
              <div
                id="solubility-result"
                className="mt-4 p-4 rounded-2xl border text-center font-bold text-lg"
              />
            </div>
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

  // Simplified Solubility Logic
  function checkSolubility() {
    const cation = document.getElementById("cation").value;
    const anion = document.getElementById("anion").value;
    const res = document.getElementById("solubility-result");

    let status = "Tan (T)";
    let colorClass = "bg-emerald-50 border-emerald-200 text-emerald-600";

    // Rule 1 & 2
    if (cation === "Na" || anion === "NO3") {
      status = "Tan (T)";
    } else if (anion === "Cl") {
      if (cation === "Ag" || cation === "Pb") {
        status = "Không tan (K) / Kết tủa";
        colorClass = "bg-red-50 border-red-200 text-red-600";
      }
    } else if (anion === "SO4") {
      if (cation === "Ba" || cation === "Pb") {
        status = "Không tan (K) / Kết tủa";
        colorClass = "bg-red-50 border-red-200 text-red-600";
      } else if (cation === "Ca" || cation === "Ag") {
        status = "Ít tan (I)";
        colorClass = "bg-amber-50 border-amber-200 text-amber-600";
      }
    } else if (anion === "OH") {
      if (cation === "Ba") {
        status = "Tan (T)";
      } else if (cation === "Ca") {
        status = "Ít tan (I)";
        colorClass = "bg-amber-50 border-amber-200 text-amber-600";
      } else {
        status = "Không tan (K) / Kết tủa";
        colorClass = "bg-red-50 border-red-200 text-red-600";
      }
    } else if (anion === "CO3") {
      status = "Không tan (K) / Kết tủa";
      colorClass = "bg-red-50 border-red-200 text-red-600";
    }

    res.className = `mt-4 p-4 rounded-2xl border text-center font-bold text-lg transition-all ${colorClass}`;
    res.textContent = status;
  }

  document.getElementById("cation").addEventListener("change", checkSolubility);
  document.getElementById("anion").addEventListener("change", checkSolubility);
  checkSolubility(); // Init
}
