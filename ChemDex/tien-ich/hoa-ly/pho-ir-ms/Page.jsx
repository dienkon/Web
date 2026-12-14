import { useLayoutEffect } from "react";
export default function Page() {
  useLayoutEffect(initialize, []);
  return (
    <>
      <main className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            href="/tien-ich/"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm text-xs font-bold text-sky-700 hover:bg-sky-50 hover:border-sky-200 transition"
          >
            <i className="fa-solid fa-arrow-left" /> Quay lại Tổ hợp Tiện ích
          </a>
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Hóa Học 11 · Chương trình GDPT 2018
          </span>
        </div>

        <header className="card p-6">
          <div className="flex items-start gap-4">
            <div className="icon-badge" aria-hidden="true">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 12h4l3-7 4 14 3-7h6" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold uppercase tracking-widest text-amber-600 mb-1">
                XÁC ĐỊNH CẤU TẠO HỢP CHẤT HỮU CƠ
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Phân Tích Phổ Hồng Ngoại (IR) &amp; Phổ Khối Lượng (MS)
              </h1>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Quan sát trực quan dải hấp thụ đặc trưng của nhóm chức trên phổ
                IR (4000 → 500 cm⁻¹), xác định phân tử khối qua mảnh ion phân tử{" "}
                <span className="mono font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                  [M⁺]
                </span>{" "}
                trên phổ MS và tra cứu nhanh số sóng theo SGK Hóa 11 GDPT 2018.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2" id="compound-presets" />
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="card p-5 lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-600">
                  PHỔ HỒNG NGOẠI (IR — ĐỘ TRUYỀN QUA %)
                </span>
                <h2
                  id="ir-title"
                  className="text-lg font-extrabold text-slate-900"
                />
              </div>
              <span
                id="ir-formula"
                className="px-3 py-1 rounded-lg bg-sky-50 border border-sky-200 font-bold text-sky-700 mono text-sm"
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 overflow-x-auto">
              <svg
                id="ir-svg"
                viewBox="0 0 600 240"
                className="w-full min-w-[440px] h-auto"
              />
            </div>

            <div
              id="ir-peaks-list"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2"
            />
          </div>

          <div className="card p-5 lg:col-span-5 space-y-3">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600">
                PHỔ KHỐI LƯỢNG (MS — m/z)
              </span>
              <h2 className="text-lg font-extrabold text-slate-900">
                Mảnh ion phân tử [M⁺]
              </h2>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <svg
                id="ms-svg"
                viewBox="0 0 360 220"
                className="w-full h-auto"
              />
            </div>

            <div
              id="ms-summary"
              className="rounded-xl bg-rose-50/70 border border-rose-200 p-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
            />
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card p-5 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-sky-600">
              TRA CỨU NHANH SỐ SÓNG IR (cm⁻¹)
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Nhập số sóng bạn thấy trên đề thi
            </h3>
            <div className="flex gap-2">
              <input
                type="number"
                id="wn-input"
                placeholder="VD: 1715 hoặc 3350"
                defaultValue="1715"
                className="flex-1 mono"
              />
              <button
                type="button"
                id="wn-btn"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-extrabold cursor-pointer shadow-sm"
              >
                Tra nhóm chức
              </button>
            </div>
            <div id="wn-result" className="space-y-2 text-xs sm:text-sm" />
          </div>

          <div className="card p-5 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
              SUY LUẬN CÔNG THỨC PHÂN TỬ TỪ [M⁺]
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Nhập giá trị m/z của peak ion phân tử
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">
                  Giá trị [M⁺] (m/z = M)
                </span>
                <input
                  type="number"
                  id="ms-mz-input"
                  defaultValue="60"
                  min="16"
                  max="300"
                  className="w-full mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">
                  Loại hợp chất (từ phổ IR)
                </span>
                <select id="ms-class-input" className="w-full">
                  <option value="acid_ester">
                    Carboxylic acid / Ester no đơn (CₙH₂ₙO₂)
                  </option>
                  <option value="alcohol">
                    Alcohol no đơn chức (CₙH₂ₙ₊₂O)
                  </option>
                  <option value="carbonyl">
                    Aldehyde / Ketone no đơn (CₙH₂ₙO)
                  </option>
                  <option value="alkane">Alkane (CₙH₂ₙ₊₂)</option>
                  <option value="alkene">Alkene (CₙH₂ₙ)</option>
                  <option value="amine">Amine no đơn chức (CₙH₂ₙ₊₃N)</option>
                </select>
              </label>
            </div>
            <div
              id="ms-deduce-out"
              className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs sm:text-sm text-emerald-900 leading-relaxed"
            />
          </div>
        </section>

        <section className="card p-5">
          <h3 className="text-base font-extrabold text-slate-900 mb-3">
            Bảng tóm tắt số sóng hấp thụ đặc trưng (SGK Hóa 11 GDPT 2018)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2.5 px-3 rounded-tl-lg">Loại hợp chất</th>
                  <th className="py-2.5 px-3">Liên kết đặc trưng</th>
                  <th className="py-2.5 px-3">Số sóng (cm⁻¹)</th>
                  <th className="py-2.5 px-3 rounded-tr-lg">Hình dạng peak</th>
                </tr>
              </thead>
              <tbody
                id="ir-ref-table"
                className="divide-y divide-slate-100 text-slate-700"
              />
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
function initialize() {
  const IR_REFERENCE = [
    {
      group: "Alcohol / Phenol",
      bond: "O–H (liên kết H)",
      min: 3200,
      max: 3600,
      shape: "Tù, rộng, cường độ mạnh",
      note: "Phân biệt rõ với carbonyl không có nhóm –OH.",
    },
    {
      group: "Carboxylic acid",
      bond: "O–H (acid)",
      min: 2500,
      max: 3300,
      shape: "Rất rộng, trùm qua vùng C–H",
      note: "Luôn đi kèm peak C=O mạnh ở ~1700–1725 cm⁻¹.",
    },
    {
      group: "Amine (bậc 1, bậc 2)",
      bond: "N–H",
      min: 3300,
      max: 3500,
      shape: "Trung bình (bậc 1: 2 đỉnh; bậc 2: 1 đỉnh)",
      note: "Nhọn hơn so với peak O–H của alcohol.",
    },
    {
      group: "Alkyne đầu mạch",
      bond: "≡C–H / C≡C",
      min: 2100,
      max: 2260,
      shape: "Nhọn, yếu đến trung bình (≡C–H ở ~3300)",
      note: "Giúp nhận biết liên kết ba C≡C.",
    },
    {
      group: "Aldehyde",
      bond: "C–H (nhóm –CHO)",
      min: 2700,
      max: 2850,
      shape: "Peak đôi trung bình đặc trưng",
      note: "Đi kèm peak C=O ở ~1720–1740 cm⁻¹.",
    },
    {
      group: "Carboxylic acid / Ketone / Aldehyde / Ester",
      bond: "C=O (carbonyl)",
      min: 1680,
      max: 1750,
      shape: "Nhọn, rất mạnh (độ truyền qua xuống sâu)",
      note: "Ester thường cao hơn (~1735–1750), Ketone/Acid (~1700–1725).",
    },
    {
      group: "Alkene / Vòng thơm",
      bond: "C=C",
      min: 1600,
      max: 1680,
      shape: "Trung bình đến yếu",
      note: "Vòng benzene có cụm peak quanh 1600 và 1500 cm⁻¹.",
    },
    {
      group: "Alcohol / Ether / Ester",
      bond: "C–O",
      min: 1050,
      max: 1300,
      shape: "Mạnh, nằm vùng dấu vân tay",
      note: "Ester có cặp peak C–O rất rõ quanh 1200–1250 cm⁻¹.",
    },
  ];

  const COMPOUNDS = [
    {
      id: "ethanol",
      name: "Ethanol",
      formula: "C₂H₅OH",
      M: 46,
      desc: "Alcohol no, đơn chức, mạch hở. Peak O–H tù rộng ở ~3350 cm⁻¹ là dấu hiệu kinh điển của liên kết hydrogen.",
      irPeaks: [
        { wn: 3350, depth: 72, width: 170, label: "O–H (3350)" },
        { wn: 2970, depth: 56, width: 70, label: "C–H (2970)" },
        { wn: 1450, depth: 32, width: 45, label: "C–H biến dạng" },
        { wn: 1050, depth: 68, width: 55, label: "C–O (1050)" },
      ],
      msPeaks: [
        { mz: 15, h: 12 },
        { mz: 27, h: 25 },
        { mz: 29, h: 28 },
        { mz: 31, h: 100, tag: "Base peak (CH₂=OH⁺)" },
        { mz: 45, h: 42 },
        { mz: 46, h: 26, tag: "[M⁺] = 46", isM: true },
      ],
    },
    {
      id: "acetic-acid",
      name: "Acetic acid (Ethanoic acid)",
      formula: "CH₃COOH",
      M: 60,
      desc: "Carboxylic acid có đồng thời dải O–H cực rộng (2500–3300 cm⁻¹) VÀ peak C=O nhọn rất mạnh ở 1715 cm⁻¹.",
      irPeaks: [
        { wn: 3020, depth: 66, width: 290, label: "O–H acid rộng (2500–3300)" },
        { wn: 1715, depth: 86, width: 42, label: "C=O (1715)" },
        { wn: 1290, depth: 64, width: 52, label: "C–O (1290)" },
      ],
      msPeaks: [
        { mz: 15, h: 18 },
        { mz: 43, h: 100, tag: "CH₃CO⁺" },
        { mz: 45, h: 88, tag: "COOH⁺" },
        { mz: 60, h: 65, tag: "[M⁺] = 60", isM: true },
      ],
    },
    {
      id: "acetone",
      name: "Acetone (Propanone)",
      formula: "CH₃COCH₃",
      M: 58,
      desc: "Ketone đơn giản nhất: KHÔNG có tín hiệu O–H (>3200) và KHÔNG có C–H aldehyde (2720), chỉ nổi bật peak C=O ở 1715 cm⁻¹.",
      irPeaks: [
        { wn: 2965, depth: 36, width: 55, label: "C–H (2965)" },
        { wn: 1715, depth: 88, width: 40, label: "C=O ketone (1715)" },
        { wn: 1365, depth: 58, width: 42, label: "CH₃ (1365)" },
        { wn: 1220, depth: 52, width: 42, label: "C–C (1220)" },
      ],
      msPeaks: [
        { mz: 15, h: 25 },
        { mz: 43, h: 100, tag: "CH₃CO⁺ (43)" },
        { mz: 58, h: 38, tag: "[M⁺] = 58", isM: true },
      ],
    },
    {
      id: "propanal",
      name: "Propanal (Propionaldehyde)",
      formula: "CH₃CH₂CHO",
      M: 58,
      desc: "Đồng phân của Acetone (cùng M = 58) nhưng phân biệt được trên phổ IR nhờ cặp peak C–H của nhóm –CHO ở 2725 & 2820 cm⁻¹!",
      irPeaks: [
        { wn: 2960, depth: 48, width: 55, label: "C–H" },
        { wn: 2730, depth: 44, width: 42, label: "C–H aldehyde (2730)" },
        { wn: 1730, depth: 86, width: 40, label: "C=O (1730)" },
        { wn: 1400, depth: 38, width: 40, label: "C–H uốn" },
      ],
      msPeaks: [
        { mz: 28, h: 72 },
        { mz: 29, h: 100, tag: "CHO⁺ (29)" },
        { mz: 57, h: 30 },
        { mz: 58, h: 55, tag: "[M⁺] = 58", isM: true },
      ],
    },
    {
      id: "ethyl-acetate",
      name: "Ethyl acetate",
      formula: "CH₃COOC₂H₅",
      M: 88,
      desc: "Ester tiêu biểu lớp 12: peak C=O lệch về số sóng cao (~1740 cm⁻¹), đi kèm peak C–O rất mạnh ở ~1240 cm⁻¹, hoàn toàn không có dải O–H.",
      irPeaks: [
        { wn: 2980, depth: 45, width: 60, label: "C–H (2980)" },
        { wn: 1742, depth: 88, width: 42, label: "C=O ester (1742)" },
        { wn: 1375, depth: 50, width: 38, label: "CH₃" },
        { wn: 1242, depth: 82, width: 55, label: "C–O ester (1242)" },
        { wn: 1048, depth: 62, width: 45, label: "C–O" },
      ],
      msPeaks: [
        { mz: 29, h: 28 },
        { mz: 43, h: 100, tag: "CH₃CO⁺ (43)" },
        { mz: 61, h: 20 },
        { mz: 70, h: 15 },
        { mz: 88, h: 12, tag: "[M⁺] = 88", isM: true },
      ],
    },
    {
      id: "phenol",
      name: "Phenol",
      formula: "C₆H₅OH",
      M: 94,
      desc: "Nhóm –OH gắn trực tiếp vòng benzene: peak O–H rộng ~3330 cm⁻¹ kết hợp cụm dao động nhân thơm C=C tại 1600 & 1500 cm⁻¹.",
      irPeaks: [
        { wn: 3330, depth: 76, width: 150, label: "O–H phenol (3330)" },
        { wn: 1600, depth: 60, width: 36, label: "C=C thơm (1600)" },
        { wn: 1495, depth: 65, width: 36, label: "C=C thơm (1495)" },
        { wn: 1230, depth: 74, width: 50, label: "C–O (1230)" },
      ],
      msPeaks: [
        { mz: 39, h: 25 },
        { mz: 65, h: 32 },
        { mz: 66, h: 42 },
        { mz: 94, h: 100, tag: "[M⁺] = 94", isM: true },
      ],
    },
  ];

  let activeCompound = COMPOUNDS[1];

  function wnToX(wn) {
    // Standard IR axis: 4000 cm⁻¹ on left (x=45), 500 cm⁻¹ on right (x=580)
    return 45 + ((4000 - wn) / 3500) * 535;
  }

  function renderCompound(c) {
    activeCompound = c;
    document
      .querySelectorAll(".preset-btn")
      .forEach((b) => b.classList.toggle("is-active", b.dataset.cid === c.id));
    document.getElementById("ir-title").textContent = c.name;
    document.getElementById("ir-formula").textContent =
      `${c.formula} · M = ${c.M}`;

    // Build smooth IR transmittance curve
    const points = [];
    for (let wn = 4000; wn >= 500; wn -= 12) {
      let trans = 92;
      for (const pk of c.irPeaks) {
        const d = (wn - pk.wn) / pk.width;
        trans -= pk.depth * Math.exp(-d * d * 2.2);
      }
      trans = Math.max(8, Math.min(96, trans));
      const x = wnToX(wn);
      const y = 18 + ((100 - trans) / 100) * 182;
      points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }

    const ticks = [4000, 3500, 3000, 2500, 2000, 1500, 1000, 500];
    document.getElementById("ir-svg").innerHTML = `
        <rect x="45" y="15" width="535" height="188" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        ${[45, 95, 145].map((gy) => `<line x1="45" y1="${gy}" x2="580" y2="${gy}" stroke="#f1f5f9" stroke-width="1"/>`).join("")}
        ${ticks
          .map((t) => {
            const x = wnToX(t);
            return `<line x1="${x}" y1="15" x2="${x}" y2="203" stroke="#e2e8f0" stroke-width="1"/>
                  <text x="${x}" y="220" text-anchor="middle" fill="#475569" font-size="10" font-family="JetBrains Mono">${t}</text>`;
          })
          .join("")}
        <text x="312" y="236" text-anchor="middle" fill="#64748b" font-size="10">Số sóng (cm⁻¹) — chuẩn IUPAC giảm từ trái sang phải</text>
        <text x="14" y="115" text-anchor="middle" fill="#64748b" font-size="10" transform="rotate(-90 14 115)">Độ truyền qua (%T)</text>
        <polyline fill="none" stroke="#0284c7" stroke-width="2.4" stroke-linejoin="round" points="${points.join(" ")}" />
        ${c.irPeaks
          .map((pk) => {
            const x = wnToX(pk.wn);
            const y = 18 + ((100 - Math.max(8, 92 - pk.depth)) / 100) * 182;
            return `<circle cx="${x}" cy="${y}" r="4" fill="#ea580c" stroke="#ffffff" stroke-width="1.4"/>
                  <text x="${Math.min(540, Math.max(75, x))}" y="${Math.min(196, y + 14)}" text-anchor="middle" fill="#b45309" font-size="9.5" font-weight="700">${pk.label}</text>`;
          })
          .join("")}
      `;

    document.getElementById("ir-peaks-list").innerHTML = c.irPeaks
      .map(
        (pk) => `
        <div class="rounded-xl bg-amber-50/70 border border-amber-200/90 px-3 py-2 text-xs">
          <span class="font-bold text-amber-800 mono">${pk.wn} cm⁻¹</span>
          <span class="text-slate-700 ml-1.5">${pk.label}</span>
        </div>
      `,
      )
      .join("");

    // Render MS bar spectrum
    const maxMz = Math.max(c.M + 10, 65);
    document.getElementById("ms-svg").innerHTML = `
        <rect x="36" y="16" width="308" height="164" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        ${[56, 98, 140].map((gy) => `<line x1="36" y1="${gy}" x2="344" y2="${gy}" stroke="#f1f5f9" stroke-width="1"/>`).join("")}
        <text x="190" y="210" text-anchor="middle" fill="#64748b" font-size="10">Tỉ số khối lượng / điện tích (m/z)</text>
        <text x="12" y="100" text-anchor="middle" fill="#64748b" font-size="10" transform="rotate(-90 12 100)">Cường độ tương đối (%)</text>
        ${c.msPeaks
          .map((p) => {
            const x = 44 + (p.mz / maxMz) * 290;
            const barH = (p.h / 100) * 144;
            const y = 180 - barH;
            const col = p.isM ? "#e11d48" : "#0284c7";
            return `<line x1="${x}" y1="180" x2="${x}" y2="${y}" stroke="${col}" stroke-width="${p.isM ? 4.5 : 3}" stroke-linecap="round"/>
                  <text x="${x}" y="194" text-anchor="middle" fill="${p.isM ? "#be123c" : "#475569"}" font-size="9.5" font-weight="${p.isM ? "700" : "500"}" font-family="JetBrains Mono">${p.mz}</text>
                  ${p.tag ? `<text x="${Math.min(310, Math.max(70, x))}" y="${Math.max(28, y - 5)}" text-anchor="middle" fill="${p.isM ? "#be123c" : "#0369a1"}" font-size="9" font-weight="700">${p.tag}</text>` : ""}`;
          })
          .join("")}
      `;

    document.getElementById("ms-summary").innerHTML = `
        <strong class="text-rose-700">Peak ion phân tử [M⁺] ở m/z = ${c.M}</strong> ⇒ Phân tử khối M = <strong class="text-slate-900">${c.M} g/mol</strong>.<br/>
        <span class="text-slate-700">${c.desc}</span>
      `;
  }

  function lookupWavenumber() {
    const wn = Number(document.getElementById("wn-input").value);
    const box = document.getElementById("wn-result");
    if (!Number.isFinite(wn) || wn < 400 || wn > 4200) {
      box.innerHTML =
        '<p class="text-rose-600 font-semibold">Nhập số sóng hợp lệ trong vùng hồng ngoại (400 – 4000 cm⁻¹).</p>';
      return;
    }
    const hits = IR_REFERENCE.filter(
      (r) => wn >= r.min - 25 && wn <= r.max + 25,
    );
    if (!hits.length) {
      box.innerHTML = `<div class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-700">Số sóng <strong>${wn} cm⁻¹</strong> nằm ngoài các dải nhóm chức chính (thường thuộc vùng dấu vân tay hoặc dao động C–H khung mạch).</div>`;
      return;
    }
    box.innerHTML = hits
      .map(
        (h) => `
        <div class="rounded-xl bg-sky-50 border border-sky-200 p-3 space-y-1">
          <div class="font-extrabold text-sky-800">${h.group} — Liên kết ${h.bond} (${h.min}–${h.max} cm⁻¹)</div>
          <div class="text-slate-800"><strong>Hình dạng:</strong> ${h.shape}</div>
          <div class="text-slate-600 text-xs">${h.note}</div>
        </div>
      `,
      )
      .join("");
  }

  function deduceMS() {
    const M = Number(document.getElementById("ms-mz-input").value);
    const cls = document.getElementById("ms-class-input").value;
    const out = document.getElementById("ms-deduce-out");
    if (!Number.isFinite(M) || M < 16) {
      out.textContent = "Nhập giá trị [M⁺] hợp lệ (≥ 16).";
      return;
    }
    let n = -1,
      formula = "",
      explain = "";
    if (cls === "acid_ester") {
      n = (M - 32) / 14;
      formula = `C${n}H${2 * n}O₂`;
      explain = `14n + 32 = ${M} ⇒ n = ${n}. ${n === 2 ? "VD: CH₃COOH (Acetic acid), HCOOCH₃ (Methyl formate)." : n === 3 ? "VD: C₂H₅COOH, CH₃COOCH₃, HCOOC₂H₅." : n === 4 ? "VD: CH₃COOC₂H₅ (Ethyl acetate), C₃H₇COOH..." : ""}`;
    } else if (cls === "alcohol") {
      n = (M - 18) / 14;
      formula = `C${n}H${2 * n + 2}O`;
      explain = `14n + 18 = ${M} ⇒ n = ${n}. ${n === 1 ? "CH₃OH (Methanol)" : n === 2 ? "C₂H₅OH (Ethanol)" : n === 3 ? "C₃H₇OH (Propan-1-ol / Propan-2-ol)" : ""}`;
    } else if (cls === "carbonyl") {
      n = (M - 16) / 14;
      formula = `C${n}H${2 * n}O`;
      explain = `14n + 16 = ${M} ⇒ n = ${n}. ${n === 1 ? "HCHO (Methanal)" : n === 2 ? "CH₃CHO (Ethanal)" : n === 3 ? "CH₃CH₂CHO (Propanal) hoặc CH₃COCH₃ (Acetone)" : ""}`;
    } else if (cls === "alkane") {
      n = (M - 2) / 14;
      formula = `C${n}H${2 * n + 2}`;
      explain = `14n + 2 = ${M} ⇒ n = ${n}.`;
    } else if (cls === "alkene") {
      n = M / 14;
      formula = `C${n}H${2 * n}`;
      explain = `14n = ${M} ⇒ n = ${n}.`;
    } else if (cls === "amine") {
      n = (M - 17) / 14;
      formula = `C${n}H${2 * n + 3}N`;
      explain = `14n + 17 = ${M} ⇒ n = ${n}.`;
    }
    if (Number.isInteger(n) && n >= 1) {
      out.innerHTML = `<strong class="text-emerald-800">Công thức phân tử suy ra: <span class="mono text-slate-950 text-base bg-white px-2 py-0.5 rounded border border-emerald-200">${formula.replace(/(\d+)/g, "<sub>$1</sub>")}</span></strong><br/><span class="text-slate-700 mt-1 inline-block">${explain}</span>`;
    } else {
      out.innerHTML = `<span class="text-amber-700 font-semibold">Không ra số nguyên n với nhóm chất này (n = ${n.toFixed(2)}). Hãy thử chọn nhóm chức khác phù hợp với phổ IR!</span>`;
    }
  }

  document.getElementById("compound-presets").innerHTML = COMPOUNDS.map(
    (c) =>
      `<button type="button" class="preset-btn" data-cid="${c.id}">${c.name} (${c.formula})</button>`,
  ).join("");
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.onclick = () =>
      renderCompound(COMPOUNDS.find((c) => c.id === btn.dataset.cid));
  });

  document.getElementById("ir-ref-table").innerHTML = IR_REFERENCE.map(
    (r) => `
      <tr class="hover:bg-slate-50/80 transition">
        <td class="py-2.5 px-3 font-bold text-slate-900">${r.group}</td>
        <td class="py-2.5 px-3 mono font-semibold text-sky-700">${r.bond}</td>
        <td class="py-2.5 px-3 mono font-semibold text-amber-700">${r.min} – ${r.max}</td>
        <td class="py-2.5 px-3 text-slate-600">${r.shape}</td>
      </tr>
    `,
  ).join("");

  document.getElementById("wn-btn").onclick = lookupWavenumber;
  document.getElementById("wn-input").oninput = lookupWavenumber;
  document.getElementById("ms-mz-input").oninput = deduceMS;
  document.getElementById("ms-class-input").onchange = deduceMS;

  renderCompound(COMPOUNDS[1]);
  lookupWavenumber();
  deduceMS();
}
