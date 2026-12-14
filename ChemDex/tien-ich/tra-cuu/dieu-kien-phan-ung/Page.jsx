import ToolBank from "../../../src/ToolBank";
export default function Page() {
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
              Một số điều kiện phản ứng thường gặp
            </p>
            <div className="space-y-3 text-sm">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="font-bold text-slate-800 flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs">
                    t°
                  </span>{" "}
                  Nhiệt độ cao
                </div>
                <ul className="list-disc list-inside text-slate-600 space-y-1 ml-2">
                  <li>Phản ứng nhiệt phân muối (VD: CaCO₃ → CaO + CO₂).</li>
                  <li>Phản ứng oxi hóa kim loại (VD: Cu + O₂ → CuO).</li>
                  <li>Phản ứng cracking, nhiệt phân ankan.</li>
                </ul>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="font-bold text-slate-800 flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">
                    xt
                  </span>{" "}
                  Xúc tác
                </div>
                <ul className="list-disc list-inside text-slate-600 space-y-1 ml-2">
                  <li>
                    <span className="font-medium">Ni, t°:</span> Phản ứng cộng
                    H₂ vào liên kết bội (Anken, Ankin → Ankan).
                  </li>
                  <li>
                    <span className="font-medium">Fe, t°:</span> Phản ứng thế
                    Halogen vào vòng benzen.
                  </li>
                  <li>
                    <span className="font-medium">V₂O₅, t°:</span> 2SO₂ + O₂ ⇌
                    2SO₃.
                  </li>
                  <li>
                    <span className="font-medium">H₂SO₄ đặc, 170°C:</span> Tách
                    nước ancol tạo anken.
                  </li>
                  <li>
                    <span className="font-medium">H₂SO₄ đặc, 140°C:</span> Tách
                    nước ancol tạo ete.
                  </li>
                </ul>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="font-bold text-slate-800 flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-xs">
                    as
                  </span>{" "}
                  Ánh sáng
                </div>
                <ul className="list-disc list-inside text-slate-600 space-y-1 ml-2">
                  <li>
                    Phản ứng thế Halogen vào Ankan (VD: CH₄ + Cl₂ → CH₃Cl +
                    HCl).
                  </li>
                  <li>
                    Phản ứng thế Halogen vào nhánh của vòng thơm (Toluen + Cl₂ →
                    Benzyl Clorua).
                  </li>
                  <li>H₂ + Cl₂ → 2HCl.</li>
                </ul>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="font-bold text-slate-800 flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs">
                    đp
                  </span>{" "}
                  Điện phân
                </div>
                <ul className="list-disc list-inside text-slate-600 space-y-1 ml-2">
                  <li>
                    <span className="font-medium">đpnc:</span> Điện phân nóng
                    chảy (điều chế KL kiềm, kiềm thổ, nhôm).
                  </li>
                  <li>
                    <span className="font-medium">đpdd:</span> Điện phân dung
                    dịch (điều chế kim loại trung bình/yếu, halogen).
                  </li>
                  <li>
                    <span className="font-medium">đpdd, mnx:</span> Có màng ngăn
                    xốp (2NaCl + 2H₂O → 2NaOH + H₂ + Cl₂).
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
