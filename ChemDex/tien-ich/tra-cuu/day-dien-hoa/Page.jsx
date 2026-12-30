import { Electrodes } from "../../../src/StudyTables";
import ToolBank from "../../../src/ToolBank";
import { useLayoutEffect } from "react";
export default function Page() {
  useLayoutEffect(initialize, []);
  return (
    <>
      
      <main className="w-full max-w-3xl">
        <ToolBank title="Dãy điện hóa & HĐHH" />
        <div className="glass-effect rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white p-3 sm:p-6">
          <div className="space-y-6">
            <div className="flex space-x-2 border-b border-slate-200">
              <button
                className="tab-btn active px-4 py-2 text-sm font-semibold text-emerald-600 border-b-2 border-emerald-600"
                data-target="activity"
              >
                Hoạt động hóa học
              </button>
              <button
                className="tab-btn px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
                data-target="electro"
              >
                Dãy điện hóa chuẩn
              </button>
            </div>

            <div id="activity" className="tab-content space-y-4">
              <p className="text-xs text-slate-500 font-semibold mb-2">
                Dãy hoạt động hóa học của kim loại:
              </p>
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl overflow-x-auto">
                <div className="flex gap-2 min-w-max items-center font-bold text-lg text-emerald-900 pb-2 border-b border-emerald-200/50 mb-2">
                  <span>K</span> <span>&gt;</span>
                  <span>Ba</span> <span>&gt;</span>
                  <span>Ca</span> <span>&gt;</span>
                  <span>Na</span> <span>&gt;</span>
                  <span>Mg</span> <span>&gt;</span>
                  <span>Al</span> <span>&gt;</span>
                  <span>Zn</span> <span>&gt;</span>
                  <span>Fe</span> <span>&gt;</span>
                  <span>Ni</span> <span>&gt;</span>
                  <span>Sn</span> <span>&gt;</span>
                  <span>Pb</span> <span>&gt;</span>
                  <span className="text-red-500 border-b-2 border-red-500 px-1">
                    H
                  </span>{" "}
                  <span>&gt;</span>
                  <span>Cu</span> <span>&gt;</span>
                  <span>Hg</span> <span>&gt;</span>
                  <span>Ag</span> <span>&gt;</span>
                  <span>Pt</span> <span>&gt;</span>
                  <span>Au</span>
                </div>
                <div className="text-xs text-emerald-700 space-y-1">
                  <p>
                    Mẹo nhớ:{" "}
                    <span className="font-medium">
                      Khi Ba Cần Nàng May Áo Giáp Sắt Nhớ Sang Phố Hỏi Cửa Hàng
                      Á Phi Âu.
                    </span>
                  </p>
                </div>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                <li>
                  -{" "}
                  <span className="font-bold text-slate-900">Từ K đến Na:</span>{" "}
                  Kim loại kiềm/kiềm thổ, tan trong nước ở nhiệt độ thường tạo
                  bazơ và H₂.
                </li>
                <li>
                  -{" "}
                  <span className="font-bold text-slate-900">
                    Từ Mg đến Pb:
                  </span>{" "}
                  Không tan trong nước, nhưng tác dụng với axit (HCl, H₂SO₄
                  loãng) sinh ra H₂.
                </li>
                <li>
                  - <span className="font-bold text-slate-900">Sau H:</span>{" "}
                  Thường không giải phóng H₂ với HCl hoặc H₂SO₄ loãng. Xét riêng các axit có tính oxi hóa mạnh.
                </li>
                <li>
                  -{" "}
                  <span className="font-bold text-slate-900">Quy tắc đẩy:</span>{" "}
                  Kim loại đứng trước đẩy kim loại đứng sau ra khỏi dung dịch
                  muối (trừ K, Ba, Ca, Na do chúng pư với nước).
                </li>
              </ul>
            </div>

            <div id="electro" className="tab-content hidden space-y-4">
              <Electrodes />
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
