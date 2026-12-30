import { useState } from "react";
import ToolBank from "../../../src/ToolBank";
import "../names.css";

const TABS = [
  "1. Mạch carbon",
  "2. Liên kết đơn, đôi, ba",
  "3. Nhánh thế",
  "4. Nhóm chức",
  "5. Quy tắc & Tập gọi tên",
];

const CARBON_CHAINS = [
  { c: 1, stem: "meth-", formula: "CH₄", name: "methane", linear: "CH₄" },
  { c: 2, stem: "eth-", formula: "C₂H₆", name: "ethane", linear: "CH₃–CH₃" },
  { c: 3, stem: "prop-", formula: "C₃H₈", name: "propane", linear: "CH₃–CH₂–CH₃" },
  { c: 4, stem: "but-", formula: "C₄H₁₀", name: "butane", linear: "CH₃–CH₂–CH₂–CH₃" },
  { c: 5, stem: "pent-", formula: "C₅H₁₂", name: "pentane", linear: "CH₃–(CH₂)₃–CH₃" },
  { c: 6, stem: "hex-", formula: "C₆H₁₄", name: "hexane", linear: "CH₃–(CH₂)₄–CH₃" },
  { c: 7, stem: "hept-", formula: "C₇H₁₆", name: "heptane", linear: "CH₃–(CH₂)₅–CH₃" },
  { c: 8, stem: "oct-", formula: "C₈H₁₈", name: "octane", linear: "CH₃–(CH₂)₆–CH₃" },
  { c: 9, stem: "non-", formula: "C₉H₂₀", name: "nonane", linear: "CH₃–(CH₂)₇–CH₃" },
  { c: 10, stem: "dec-", formula: "C₁₀H₂₂", name: "decane", linear: "CH₃–(CH₂)₈–CH₃" },
];

const BOND_TYPES = [
  {
    title: "Liên kết đơn",
    symbol: "C–C",
    suffix: "-ane",
    family: "Alkane (hydrocarbon no)",
    example: "CH₃–CH₃ — ethane",
    extra: "CH₃–CH₂–CH₃ — propane",
    rule: "Chỉ chứa liên kết đơn C–C. Ghép gốc mạch carbon + đuôi -ane.",
    pitfall: "Không ghi chỉ số vị trí cho liên kết đơn.",
  },
  {
    title: "Liên kết đôi",
    symbol: "C=C",
    suffix: "-ene",
    family: "Alkene (không no, 1 nối đôi)",
    example: "CH₂=CH₂ — ethene",
    extra: "CH₂=CH–CH₂–CH₃ — but-1-ene",
    rule: "Chọn mạch dài nhất chứa C=C, đánh số từ đầu gần C=C hơn. Từ C₄ trở lên bắt buộc ghi vị trí nối đôi.",
    pitfall: "Quên ghi số chỉ vị trí nối đôi ở mạch ≥ 4 C (phải phân biệt but-1-ene và but-2-ene).",
  },
  {
    title: "Liên kết ba",
    symbol: "C≡C",
    suffix: "-yne",
    family: "Alkyne (không no, 1 nối ba)",
    example: "CH≡CH — ethyne",
    extra: "CH≡C–CH₂–CH₃ — but-1-yne",
    rule: "Chọn mạch dài nhất chứa C≡C, đánh số từ đầu gần C≡C hơn rồi chèn chỉ số trước đuôi -yne.",
    pitfall: "Viết nhầm vị trí nối ba là số lớn hơn thay vì carbon đầu tiên của nối ba.",
  },
];

const SUBSTITUENTS = [
  { group: "–CH₃", name: "methyl", kind: "Nhánh alkyl (1 C)", example: "CH₃–CH(CH₃)–CH₃", iupac: "2-methylpropane" },
  { group: "–CH₂CH₃", name: "ethyl", kind: "Nhánh alkyl (2 C)", example: "CH₃CH₂–CH(C₂H₅)–CH₂CH₃", iupac: "3-ethylpentane" },
  { group: "–CH₂CH₂CH₃", name: "propyl", kind: "Nhánh alkyl (3 C)", example: "CH₃(CH₂)₂–CH(C₃H₇)–(CH₂)₂CH₃", iupac: "4-propylheptane" },
  { group: "2 nhánh giống nhau", name: "di- / tri- / tetra-", kind: "Tiền tố bội", example: "CH₃–C(CH₃)₂–CH₃", iupac: "2,2-dimethylpropane" },
  { group: "–F, –Cl, –Br, –I", name: "fluoro-, chloro-, bromo-, iodo-", kind: "Nhánh halogen", example: "CH₃–CH(Cl)–CH₂–CH₃", iupac: "2-chlorobutane" },
  { group: "Nhiều nhánh khác nhau", name: "Thứ tự bảng chữ cái", kind: "Quy tắc sắp xếp", example: "CH₃–CH(C₂H₅)–CH(CH₃)–CH₂CH₃", iupac: "3-ethyl-2-methylpentane" },
];

const FUNCTIONAL_GROUPS = [
  {
    symbol: "–OH",
    family: "Alcohol",
    accent: "#0284c7",
    structure: "R–OH (gắn vào C no)",
    rule: "Tên hydrocarbon tương ứng (bỏ e cuối) + vị trí –OH + -ol.",
    example: "CH₃CH₂OH — ethanol",
    extraExample: "CH₃CH(OH)CH₃ — propan-2-ol",
    suffix: "-ol",
    pitfall: "Lỗi thường gặp: Nhầm –OH gắn trực tiếp vòng benzene (phenol) với alcohol; quên đánh số ưu tiên nhóm –OH.",
  },
  {
    symbol: "–CHO",
    family: "Aldehyde",
    accent: "#7c3aed",
    structure: "R–CH=O",
    rule: "Đếm cả nguyên tử carbon trong nhóm –CHO vào mạch chính (C1) + đuôi -al.",
    example: "CH₃CHO — ethanal",
    extraExample: "CH₃CH₂CHO — propanal",
    suffix: "-al",
    pitfall: "Lỗi thường gặp: Bỏ sót carbon của nhóm –CHO khi đếm mạch chính (gọi nhầm CH₃CHO thành methanal).",
  },
  {
    symbol: ">C=O",
    family: "Ketone",
    accent: "#d97706",
    structure: "R–CO–R'",
    rule: "Đánh số từ đầu gần nhóm >C=O hơn; ghép mạch chính + vị trí + -one (C₃, C₄ không cần ghi số).",
    example: "CH₃COCH₃ — propanone",
    extraExample: "CH₃COCH₂CH₂CH₃ — pentan-2-one",
    suffix: "-one",
    pitfall: "Lỗi thường gặp: Nhầm ketone với aldehyde; nhớ rằng >C=O luôn liên kết với hai nguyên tử carbon.",
  },
  {
    symbol: "–COOH",
    family: "Carboxylic acid",
    accent: "#dc2626",
    structure: "R–C(=O)–OH",
    rule: "Carbon của nhóm –COOH luôn mang số 1; ghép tên hydrocarbon (bỏ e) + -oic acid.",
    example: "CH₃COOH — ethanoic acid",
    extraExample: "HCOOH — methanoic acid",
    suffix: "-oic acid",
    pitfall: "Lỗi thường gặp: Ghi thừa số 1 trước -oic acid hoặc quên đếm carbon trong –COOH vào mạch chính.",
  },
  {
    symbol: "–COO–",
    family: "Ester",
    accent: "#059669",
    structure: "R–COO–R'",
    rule: "Gọi tên gốc alkyl R' gắn vào nguyên tử O trước, sau đó gọi tên gốc acid R–COO– đổi đuôi -ic thành -oate.",
    example: "CH₃COOCH₃ — methyl ethanoate",
    extraExample: "HCOOC₂H₅ — ethyl methanoate",
    suffix: "alkyl ...oate",
    pitfall: "Lỗi thường gặp: Đảo ngược thứ tự hai gốc R và R' (nhầm CH₃COOC₂H₅ thành methyl propanoate).",
  },
  {
    symbol: "–NH₂",
    family: "Amine bậc một",
    accent: "#4f46e5",
    structure: "R–NH₂",
    rule: "Danh pháp thay thế: tên hydrocarbon (bỏ e) + vị trí –NH₂ + -amine.",
    example: "CH₃NH₂ — methanamine",
    extraExample: "CH₃CH₂CH₂NH₂ — propan-1-amine",
    suffix: "-amine",
    pitfall: "Lỗi thường gặp: Nhầm nhóm –NH₂ của amine với nhóm amide (–CONH₂) hoặc thiếu chỉ số ở mạch ≥ 3 C.",
  },
];

const GUIDE_EXAMPLES = [
  {
    id: "2-methylpropan-1-ol",
    label: "CH₃–CH(CH₃)–CH₂OH",
    tokens: [
      { text: "CH₃", role: "main", locant: "C3" },
      { bond: "–" },
      { text: "CH", role: "main", locant: "C2" },
      { text: "(CH₃)", role: "sub", locant: "nhánh @C2" },
      { bond: "–" },
      { text: "CH₂", role: "main", locant: "C1" },
      { bond: "–" },
      { text: "OH", role: "fg", locant: "nhóm chức" },
    ],
    parts: [
      { kind: "prefix", text: "2-methyl" },
      { kind: "root", text: "propan" },
      { kind: "suffix", text: "-1-ol" },
    ],
    steps: [
      "Mạch carbon chính: chọn mạch dài nhất chứa nhóm –OH gồm 3 nguyên tử carbon (gốc prop-).",
      "Nhóm chức chính: nhóm –OH thuộc loại alcohol → quyết định đuôi tên -ol.",
      "Chiều đánh số: đánh số từ phải sang trái để carbon gắn –OH mang số nhỏ nhất (C1).",
      "Vị trí nhánh: có 1 nhánh methyl (–CH₃) gắn tại vị trí C2 → tiền tố 2-methyl.",
      "Tiền tố và hậu tố: ghép tiền tố nhánh 2-methyl + mạch chính propan + chỉ số nhóm chức -1-ol.",
      "Tên hoàn chỉnh theo IUPAC: 2-methylpropan-1-ol.",
    ],
    answer: "2-methylpropan-1-ol",
    accepted: ["2-methylpropan-1-ol"],
  },
  {
    id: "propanal",
    label: "CH₃–CH₂–CHO",
    tokens: [
      { text: "CH₃", role: "main", locant: "C3" },
      { bond: "–" },
      { text: "CH₂", role: "main", locant: "C2" },
      { bond: "–" },
      { text: "CHO", role: "fg", locant: "C1 (nhóm chức)" },
    ],
    parts: [
      { kind: "root", text: "propan" },
      { kind: "suffix", text: "-al" },
    ],
    steps: [
      "Mạch carbon chính: đếm tất cả 3 carbon, bao gồm cả carbon của nhóm –CHO (gốc prop-).",
      "Nhóm chức chính: –CHO là nhóm aldehyde → đuôi tên -al.",
      "Chiều đánh số: carbon của nhóm –CHO luôn là C1 nên không cần ghi số 1.",
      "Vị trí nhánh: mạch không có nhánh thế.",
      "Tiền tố và hậu tố: không có tiền tố nhánh; ghép propan + đuôi -al.",
      "Tên hoàn chỉnh theo IUPAC: propanal.",
    ],
    answer: "propanal",
    accepted: ["propanal"],
  },
  {
    id: "but-2-ene",
    label: "CH₃–CH=CH–CH₃",
    tokens: [
      { text: "CH₃", role: "main", locant: "C1" },
      { bond: "–" },
      { text: "CH", role: "main", locant: "C2" },
      { text: "=", role: "fg", locant: "liên kết đôi" },
      { text: "CH", role: "main", locant: "C3" },
      { bond: "–" },
      { text: "CH₃", role: "main", locant: "C4" },
    ],
    parts: [
      { kind: "root", text: "but" },
      { kind: "suffix", text: "-2-ene" },
    ],
    steps: [
      "Mạch carbon chính: mạch thẳng gồm 4 carbon chứa liên kết đôi (gốc but-).",
      "Nhóm chức / liên kết ưu tiên: có 1 liên kết đôi C=C thuộc loại alkene → đuôi -ene.",
      "Chiều đánh số: phân tử đối xứng; liên kết đôi bắt đầu tại C2 theo cả hai chiều.",
      "Vị trí nhánh: mạch không có nhánh thế.",
      "Tiền tố và hậu tố: ghép gốc but + chỉ số liên kết đôi -2- + hậu tố -ene.",
      "Tên hoàn chỉnh theo IUPAC: but-2-ene.",
    ],
    answer: "but-2-ene",
    accepted: ["but-2-ene"],
  },
  {
    id: "2-methylpropanoic acid",
    label: "CH₃–CH(CH₃)–COOH",
    tokens: [
      { text: "CH₃", role: "main", locant: "C3" },
      { bond: "–" },
      { text: "CH", role: "main", locant: "C2" },
      { text: "(CH₃)", role: "sub", locant: "nhánh @C2" },
      { bond: "–" },
      { text: "COOH", role: "fg", locant: "C1 (nhóm chức)" },
    ],
    parts: [
      { kind: "prefix", text: "2-methyl" },
      { kind: "root", text: "propan" },
      { kind: "suffix", text: "-oic acid" },
    ],
    steps: [
      "Mạch carbon chính: mạch dài nhất tính cả carbon của –COOH gồm 3 carbon (gốc prop-).",
      "Nhóm chức chính: –COOH là carboxylic acid → quyết định đuôi -oic acid.",
      "Chiều đánh số: bắt buộc đánh C1 tại carbon của nhóm –COOH.",
      "Vị trí nhánh: có 1 nhánh methyl (–CH₃) tại C2 → tiền tố 2-methyl.",
      "Tiền tố và hậu tố: ghép 2-methyl + propan + -oic acid (không cần ghi số 1 cho –COOH).",
      "Tên hoàn chỉnh theo IUPAC: 2-methylpropanoic acid.",
    ],
    answer: "2-methylpropanoic acid",
    accepted: ["2-methylpropanoic acid"],
  },
  {
    id: "ethyl ethanoate",
    label: "CH₃–COO–CH₂CH₃",
    tokens: [
      { text: "CH₃", role: "main", locant: "C2 (acid)" },
      { bond: "–" },
      { text: "COO", role: "fg", locant: "C1 (ester)" },
      { bond: "–" },
      { text: "CH₂CH₃", role: "sub", locant: "gốc alkyl" },
    ],
    parts: [
      { kind: "prefix", text: "ethyl" },
      { kind: "root", text: "ethan" },
      { kind: "suffix", text: "-oate" },
    ],
    steps: [
      "Mạch carbon chính của phần acid: CH₃COO– có 2 carbon (gốc ethan-).",
      "Nhóm chức chính: –COO– là nhóm ester → phần acid mang đuôi -oate.",
      "Chiều đánh số: xác định ranh giới tại cầu –COO– để tách rõ gốc alkyl (–CH₂CH₃) và gốc acid (CH₃COO–).",
      "Gốc thế alkyl gắn với oxygen: –CH₂CH₃ có 2 carbon → tiền tố ethyl (đứng trước và tách bằng dấu cách).",
      "Tiền tố và hậu tố: ghép ethyl + khoảng trắng + ethan + -oate.",
      "Tên hoàn chỉnh theo IUPAC: ethyl ethanoate.",
    ],
    answer: "ethyl ethanoate",
    accepted: ["ethyl ethanoate", "ethyl acetate"],
  },
  {
    id: "3-methylbutan-2-one",
    label: "CH₃–CO–CH(CH₃)–CH₃",
    tokens: [
      { text: "CH₃", role: "main", locant: "C1" },
      { bond: "–" },
      { text: "CO", role: "fg", locant: "C2 (nhóm chức)" },
      { bond: "–" },
      { text: "CH", role: "main", locant: "C3" },
      { text: "(CH₃)", role: "sub", locant: "nhánh @C3" },
      { bond: "–" },
      { text: "CH₃", role: "main", locant: "C4" },
    ],
    parts: [
      { kind: "prefix", text: "3-methyl" },
      { kind: "root", text: "butan" },
      { kind: "suffix", text: "-2-one" },
    ],
    steps: [
      "Mạch carbon chính: chọn mạch dài nhất chứa nhóm >C=O gồm 4 carbon (gốc but-).",
      "Nhóm chức chính: >C=O nằm giữa 2 carbon là ketone → đuôi -one.",
      "Chiều đánh số: đánh từ trái sang phải để nhóm >C=O ở C2 (nhỏ hơn so với C3 nếu đánh ngược lại).",
      "Vị trí nhánh: có 1 nhánh methyl (–CH₃) tại C3 → tiền tố 3-methyl.",
      "Tiền tố và hậu tố: ghép 3-methyl + butan + -2-one.",
      "Tên hoàn chỉnh theo IUPAC: 3-methylbutan-2-one.",
    ],
    answer: "3-methylbutan-2-one",
    accepted: ["3-methylbutan-2-one", "3-methylbutanone"],
  },
];

export default function Page() {
  const [tab, setTab] = useState(0);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [step, setStep] = useState(1);
  const [viewAll, setViewAll] = useState(false);
  const [answer, setAnswer] = useState("");

  const current = GUIDE_EXAMPLES[exampleIndex];
  const activeStep = viewAll ? 6 : step;

  const isCorrect =
    answer.trim().length > 0 &&
    current.accepted.includes(answer.trim().toLowerCase().replace(/\s+/g, " "));

  const tokenClass = (role) => {
    if (role === "main" && activeStep >= 1) return "mol-token is-main";
    if (role === "fg" && activeStep >= 2) return "mol-token is-fg";
    if (role === "sub" && activeStep >= 4) return "mol-token is-sub";
    return "mol-token";
  };

  return (
    <main className="cd-names">
      <ToolBank
        title="Danh pháp hữu cơ"
        subtitle="Hệ thống 5 phần theo chuẩn IUPAC: mạch carbon, liên kết, nhánh thế, nhóm chức và hướng dẫn gọi tên từng bước"
      />

      <div className="name-tabs" role="tablist" aria-label="Năm nội dung danh pháp hữu cơ">
        {TABS.map((label, idx) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={tab === idx}
            aria-pressed={tab === idx}
            onClick={() => setTab(idx)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 0 && (
        <section>
          <h1>1. Mạch carbon (C₁ đến C₁₀)</h1>
          <p>
            Mỗi gốc tên tương ứng trực tiếp với số nguyên tử carbon trong mạch chính. Bảng dưới đây trình bày
            công thức phân tử và công thức cấu tạo mạch thẳng của các alkane chuẩn để tránh nhập nhằng với đồng phân mạch nhánh.
          </p>
          <div className="name-table-wrap">
            <table className="name-table">
              <thead>
                <tr>
                  <th>Số C</th>
                  <th>Gốc tên</th>
                  <th>Ví dụ (Alkane mạch thẳng)</th>
                  <th>Công thức cấu tạo mạch thẳng</th>
                </tr>
              </thead>
              <tbody>
                {CARBON_CHAINS.map((row) => (
                  <tr key={row.c}>
                    <td><strong>{row.c}</strong></td>
                    <td><span className="chem-code">{row.stem}</span></td>
                    <td><strong>{row.formula}</strong> — {row.name}</td>
                    <td><span className="chem-code">{row.linear}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="name-note">
            <strong>Lưu ý đồng phân:</strong> Từ C₄ trở đi (ví dụ C₄H₁₀), một công thức phân tử có thể ứng với nhiều công thức cấu tạo khác nhau
            (butane mạch thẳng và 2-methylpropane mạch nhánh). Luôn căn cứ vào công thức cấu tạo để gọi tên chính xác.
          </div>
        </section>
      )}

      {tab === 1 && (
        <section>
          <h1>2. Liên kết đơn, đôi và ba</h1>
          <p>
            Loại liên kết giữa các nguyên tử carbon quyết định phần đuôi của mạch hydrocarbon và cách chọn chiều đánh số.
          </p>
          <div className="name-grid">
            {BOND_TYPES.map((item) => (
              <article key={item.title} className="name-card">
                <div className="fg-head">
                  <span className="fg-badge">{item.symbol}</span>
                  <span className="fg-suffix">Đuôi {item.suffix}</span>
                </div>
                <h2>{item.title} · {item.family}</h2>
                <p>
                  <span className="chem-code">{item.example}</span>
                </p>
                <p style={{ fontSize: "0.86rem" }}>
                  Ví dụ mở rộng: <strong>{item.extra}</strong>
                </p>
                <p>{item.rule}</p>
                <div className="name-pitfall">{item.pitfall}</div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === 2 && (
        <section>
          <h1>3. Nhánh thế</h1>
          <p>
            Sau khi chọn được mạch carbon dài nhất (và ưu tiên chứa nhóm chức / liên kết bội), các nguyên tử hoặc nhóm nguyên tử
            gắn ngoài mạch chính được gọi là nhánh thế và đặt ở phần tiền tố kèm chỉ số vị trí.
          </p>
          <div className="name-grid">
            {SUBSTITUENTS.map((item) => (
              <article key={item.group} className="name-card">
                <small style={{ color: "#1d4ed8", fontWeight: 700 }}>{item.kind}</small>
                <h2 style={{ margin: "2px 0" }}>{item.group} → {item.name}</h2>
                <p>
                  <span className="chem-code">{item.example}</span>
                </p>
                <p>
                  Tên IUPAC: <strong>{item.iupac}</strong>
                </p>
              </article>
            ))}
          </div>
          <div className="name-note">
            <strong>Quy tắc ghi chỉ số:</strong> Giữa số và chữ dùng dấu gạch nối (<code>-</code>), giữa hai số dùng dấu phẩy (<code>,</code>).
            Ví dụ: <strong>2,2-dimethylpropane</strong>. Khi có nhiều nhánh khác loại, xếp theo thứ tự bảng chữ cái tên gốc (<code>ethyl</code> trước <code>methyl</code>, không tính tiền tố <code>di-</code>, <code>tri-</code>).
          </div>
        </section>
      )}

      {tab === 3 && (
        <section>
          <h1>4. Nhóm chức quan trọng</h1>
          <p>
            Nhóm chức quyết định tính chất hóa học đặc trưng và đuôi tên của hợp chất hữu cơ. Mỗi nhóm dưới đây có màu nhận diện,
            quy tắc gọi tên, ví dụ đúng và lỗi thường gặp cần tránh.
          </p>
          <div className="name-grid">
            {FUNCTIONAL_GROUPS.map((fg) => (
              <article
                key={fg.symbol}
                className="name-card name-card-fg"
                style={{ "--fg-accent": fg.accent }}
              >
                <div className="fg-head">
                  <span className="fg-badge">{fg.symbol}</span>
                  <span className="fg-suffix">{fg.suffix}</span>
                </div>
                <h2 style={{ margin: "4px 0 2px" }}>{fg.family}</h2>
                <p style={{ marginBottom: 4 }}>
                  Cấu tạo chung: <span className="chem-code">{fg.structure}</span>
                </p>
                <p style={{ marginBottom: 6 }}>
                  Ví dụ chuẩn: <strong>{fg.example}</strong>
                  <br />
                  <small>Mở rộng: {fg.extraExample}</small>
                </p>
                <p>{fg.rule}</p>
                <div className="name-pitfall">{fg.pitfall}</div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === 4 && (
        <section>
          <h1>5. Quy tắc gọi tên & Trình hướng dẫn từng bước</h1>
          <p>
            Chọn một ví dụ dưới đây và di chuyển qua 6 bước để quan sát trực quan cách tách mạch chính,
            xác định nhóm chức, đánh số, gọi nhánh và ghép thành tên IUPAC hoàn chỉnh.
          </p>

          <div className="name-tabs" role="group" aria-label="Chọn ví dụ phân tích">
            {GUIDE_EXAMPLES.map((ex, idx) => (
              <button
                key={ex.id}
                type="button"
                aria-pressed={idx === exampleIndex}
                onClick={() => {
                  setExampleIndex(idx);
                  setStep(1);
                  setViewAll(false);
                  setAnswer("");
                }}
              >
                {ex.label}
              </button>
            ))}
          </div>

          <div className="guide-stage">
            <div className="molecule-strip" aria-label="Biểu diễn cấu tạo nổi bật theo bước">
              {current.tokens.map((tok, i) =>
                tok.bond ? (
                  <span key={i} className="mol-bond">{tok.bond}</span>
                ) : (
                  <span key={i} className={tokenClass(tok.role)}>
                    {activeStep >= 3 && tok.locant && (
                      <span className="mol-locant">{tok.locant}</span>
                    )}
                    <span>{tok.text}</span>
                  </span>
                ),
              )}
            </div>

            <div className="guide-steps">
              {current.steps.slice(0, activeStep).map((text, idx) => (
                <div
                  key={idx}
                  className="guide-step"
                  aria-current={!viewAll && idx + 1 === activeStep ? "step" : undefined}
                >
                  <span className="guide-step-num">{idx + 1}</span>
                  <span>{text}</span>
                </div>
              ))}
            </div>

            {activeStep >= 5 && (
              <div className="name-assembly" aria-label="Ghép tiền tố, gốc mạch và hậu tố">
                {current.parts.map((p, idx) => (
                  <span key={idx} className={`assembly-pill ${p.kind}`}>
                    {p.text}
                  </span>
                ))}
              </div>
            )}

            {activeStep >= 6 && (
              <div className="assembly-final">
                Tên IUPAC hoàn chỉnh: {current.answer}
              </div>
            )}

            <div className="name-tabs" style={{ marginTop: 14, marginBottom: 8 }}>
              <button
                type="button"
                disabled={viewAll || step <= 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                ← Bước trước
              </button>
              <button
                type="button"
                disabled={viewAll || step >= 6}
                onClick={() => setStep((s) => Math.min(6, s + 1))}
              >
                Bước tiếp ({Math.min(6, step + 1)}/6) →
              </button>
              <button
                type="button"
                aria-pressed={viewAll}
                onClick={() => {
                  setViewAll((v) => !v);
                  if (!viewAll) setStep(6);
                }}
              >
                {viewAll ? "Thu gọn về từng bước" : "Xem toàn bộ 6 bước"}
              </button>
            </div>

            <div className="practice-row">
              <input
                type="text"
                value={answer}
                aria-label="Thử tự nhập tên IUPAC"
                placeholder="Thử tự nhập tên IUPAC của chất trên…"
                onChange={(e) => setAnswer(e.target.value)}
              />
              {answer.trim() && (
                <span
                  role="status"
                  className={`practice-status ${isCorrect ? "ok" : "hint"}`}
                >
                  {isCorrect
                    ? "Chính xác! Tên khớp chuẩn IUPAC."
                    : "Chưa khớp. Kiểm tra lại dấu gạch nối, vị trí và đuôi nhóm chức."}
                </span>
              )}
            </div>

            <div className="inorg-links">
              <a className="inorg-link" href="/tien-ich/tra-cuu/doc-danh-phap/">
                Chuyển sang Danh pháp vô cơ →
              </a>
              <a className="inorg-link arena" href="/dau-truong/practice?mode=organic_reactions">
                Luyện tập Hữu cơ trong Đấu trường →
              </a>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
