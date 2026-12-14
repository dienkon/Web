import ToolBank from "../../../src/ToolBank";
import { composition } from "../../../src/composition.mjs";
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
          <label>
            Công thức hóa học
            <input
              type="text"
              id="mass-formula"
              maxLength={160}
              placeholder="Ca(OH)2 hoặc CuSO4·5H2O"
              className="w-full px-4 py-3 mb-2 rounded-xl text-slate-800 bg-slate-50"
            />
          </label>
          <p id="mass-info" role="status" className="text-sm mb-4" />
          <form id="calcForm" className="space-y-4">
            <div>
              <label
                htmlFor="molarMass"
                className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1"
              >
                Khối lượng mol (M) (g/mol)
              </label>
              <input
                type="number"
                id="molarMass"
                step="any"
                placeholder="VD: 58.5 cho NaCl"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder-slate-400"
              />
            </div>

            <div className="h-px w-full bg-slate-100 my-4" />
            <p className="text-xs text-slate-400 text-center mb-4">
              Nhập vào 1 đại lượng bất kỳ bên dưới, các đại lượng còn lại sẽ tự
              tính.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="mass"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1"
                >
                  Khối lượng (m) (g)
                </label>
                <input
                  type="number"
                  id="mass"
                  step="any"
                  placeholder="0"
                  className="calc-input w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder-slate-400"
                />
              </div>
              <div>
                <label
                  htmlFor="mol"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1"
                >
                  Số mol (n) (mol)
                </label>
                <input
                  type="number"
                  id="mol"
                  step="any"
                  placeholder="0"
                  className="calc-input w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder-slate-400"
                />
              </div>
              <div>
                <label
                  htmlFor="volume"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1"
                >
                  Thể tích khí đkc (V) (L)
                </label>
                <input
                  type="number"
                  id="volume"
                  step="any"
                  placeholder="0"
                  className="calc-input w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder-slate-400"
                />
              </div>
              <div>
                <label
                  htmlFor="particles"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1"
                >
                  Số hạt (N)
                </label>
                <input
                  type="text"
                  id="particles"
                  placeholder="VD: 6.022e23"
                  className="calc-input w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder-slate-400"
                />
              </div>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}
function initialize() {
  const molarMassInput = document.getElementById("molarMass");
  const massInput = document.getElementById("mass");
  const molInput = document.getElementById("mol");
  const volumeInput = document.getElementById("volume");
  const particlesInput = document.getElementById("particles");

  const NA = 6.02214076e23; // Avogadro
  const V_M = 24.79; // Thể tích mol đkc (25°C, 1 bar)

  function updateValues(source) {
    let n = 0;

    // Xóa các lỗi
    [massInput, molInput, volumeInput, particlesInput].forEach((el) =>
      el.classList.remove("border-red-400", "bg-red-50"),
    );

    if (source === molInput) {
      n = parseFloat(molInput.value) || 0;
    } else if (source === massInput) {
      const m = parseFloat(massInput.value) || 0;
      const M = parseFloat(molarMassInput.value) || 0;
      if (M > 0) {
        n = m / M;
      } else {
        if (massInput.value)
          massInput.classList.add("border-red-400", "bg-red-50");
        return;
      }
    } else if (source === volumeInput) {
      const v = parseFloat(volumeInput.value) || 0;
      n = v / V_M;
    } else if (source === particlesInput) {
      const N = parseFloat(particlesInput.value) || 0;
      n = N / NA;
    }

    if (isNaN(n) || n < 0) n = 0;

    // Update fields
    if (source !== molInput) molInput.value = n ? n.toPrecision(5) : "";
    if (source !== massInput) {
      const M = parseFloat(molarMassInput.value) || 0;
      massInput.value = n && M ? (n * M).toPrecision(5) : "";
    }
    if (source !== volumeInput)
      volumeInput.value = n ? (n * V_M).toPrecision(5) : "";
    if (source !== particlesInput)
      particlesInput.value = n ? (n * NA).toExponential(3) : "";
  }

  document.querySelectorAll(".calc-input").forEach((input) => {
    input.addEventListener("input", (e) => updateValues(e.target));
  });

  molarMassInput.addEventListener("input", () => {
    // Ưu tiên cập nhật từ số mol đang có
    if (molInput.value) updateValues(molInput);
    else updateValues(massInput); // Nếu ko có số mol thì giữ khối lượng
  });
  const formula = document.getElementById("mass-formula");
  const info = document.getElementById("mass-info");
  formula.oninput = () => {
    const result = composition(formula.value);
    info.textContent = result
      ? "CIAAW 2024 · " +
        result.atoms
          .map((x) => x.symbol + " " + x.percent.toFixed(2) + "%")
          .join(" · ")
      : formula.value
        ? "Công thức chưa hợp lệ hoặc thiếu khối lượng chuẩn. Có thể nhập M thủ công."
        : "";
    molarMassInput.value = result?.total ?? "";
    molarMassInput.dispatchEvent(new Event("input"));
  };
  molarMassInput.oninput = (event) => {
    if (event.isTrusted) {
      formula.value = "";
      info.textContent = "";
    }
  };
  formula.value =
    new URLSearchParams(location.search).get("formula")?.slice(0, 160) || "";
  if (formula.value) formula.oninput();
}
