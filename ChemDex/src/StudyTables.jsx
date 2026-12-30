import { useState } from "react";
import "./study-tables.css";

const anions = ["Cl⁻","Br⁻","I⁻","NO₃⁻","SO₄²⁻","CO₃²⁻","PO₄³⁻","OH⁻","S²⁻"];
// Qualitative classroom rules. A dash includes unstable pairs and competing reactions.
const matrix = {
  "Na⁺":"TTTTTTTTT", "K⁺":"TTTTTTTTT", "NH₄⁺":"TTTTTTT–T",
  "Mg²⁺":"TTTTTKKK–", "Ca²⁺":"TTTTIKKIT", "Ba²⁺":"TTTTKKKTT",
  "Al³⁺":"TTTTT–KK–", "Zn²⁺":"TTTTTKKKK", "Fe²⁺":"TTTTTKKKK",
  "Fe³⁺":"TT–TT–KK–", "Cu²⁺":"TT–TT–KKK", "Ag⁺":"KKKTIKK–K",
  "Pb²⁺":"IKKTKKKKK",
};
const meanings = {T:"Tan",I:"Ít tan",K:"Khó tan", "–":"Cần xét phản ứng khác"};
const notes = [
  "Clorua thường tan. AgCl trắng, PbCl₂ ít tan trong nước lạnh và tan nhiều hơn khi nóng.",
  "AgBr màu vàng nhạt. Muối bromua của chì(II) khó tan.",
  "AgI và PbI₂ màu vàng. I⁻ có thể bị Fe³⁺ hoặc Cu²⁺ oxi hóa.",
  "Các muối nitrate thường gặp đều tan.",
  "BaSO₄ và PbSO₄ khó tan. CaSO₄ và Ag₂SO₄ ít tan.",
  "Carbonate của kim loại kiềm và ammonium thường tan. Có thể xảy ra thủy phân.",
  "Độ tan của phosphate phụ thuộc pH. Bảng xét ion PO₄³⁻.",
  "Phần lớn hydroxide kim loại khó tan. Al(OH)₃ và Zn(OH)₂ tan trong kiềm dư.",
  "Sulfide có thể thủy phân. Nồng độ S²⁻ phụ thuộc mạnh vào pH."
];
export function Solubility() {
  const [[ion,col],choose] = useState(["Ag⁺",0]);
  const status = matrix[ion][col];
  return <div className="study-table">
    <h2>Tính tan trong nước</h2>
    <p>Chọn ô giao giữa hai ion. Bảng định tính ở nhiệt độ phòng, trong nước và không có chất tạo phức.</p>
    <div className="study-key">{Object.entries(meanings).map(([k,v])=><span key={k}><b data-code={k}>{k}</b> {v}</span>)}</div>
    <div className="study-scroll" tabIndex={0} aria-label="Bảng tính tan, vuốt ngang để xem thêm">
      <table><thead><tr><th>Ion</th>{anions.map(a=><th scope="col" key={a}>{a}</th>)}</tr></thead>
      <tbody>{Object.entries(matrix).map(([c,codes])=><tr key={c}><th scope="row">{c}</th>
        {[...codes].map((k,j)=><td key={j}><button data-code={k} type="button" aria-label={c+" và "+anions[j]+" · "+meanings[k]} aria-pressed={c===ion && j===col} onClick={()=>choose([c,j])}>{k}</button></td>)}
      </tr>)}</tbody></table>
    </div>
    <article aria-live="polite"><strong>{ion} và {anions[col]} · {meanings[status]}</strong><p>{notes[col]}</p>
    {status==="K" && <p>Kết tủa hình thành khi tích số ion vượt tích số tan ở nhiệt độ đang xét.</p>}</article>
    <a href="https://openstax.org/books/chemistry/pages/4-2-classifying-chemical-reactions" target="_blank" rel="noreferrer">Quy tắc tính tan · OpenStax ↗</a>
  </div>;
}
const pairs=[
 ["Li⁺",1,"Li",-3.04],["K⁺",1,"K",-2.93],["Ba²⁺",2,"Ba",-2.91],["Ca²⁺",2,"Ca",-2.87],
 ["Na⁺",1,"Na",-2.71],["Mg²⁺",2,"Mg",-2.37],["Al³⁺",3,"Al",-1.66],["Mn²⁺",2,"Mn",-1.18],
 ["Zn²⁺",2,"Zn",-0.76],["Cr³⁺",3,"Cr",-0.74],["Fe²⁺",2,"Fe",-0.44],["Ni²⁺",2,"Ni",-0.26],
 ["Sn²⁺",2,"Sn",-0.14],["Pb²⁺",2,"Pb",-0.13],["2H⁺",2,"H₂",0],["Cu²⁺",2,"Cu",0.34],
 ["I₂",2,"2I⁻",0.54],["Fe³⁺",1,"Fe²⁺",0.77],["Ag⁺",1,"Ag",0.80],["Br₂",2,"2Br⁻",1.07],
 ["Cl₂",2,"2Cl⁻",1.36],["Au³⁺",3,"Au",1.50],["F₂",2,"2F⁻",2.87]
];
const volts = n => n.toFixed(2).replace(".",",")+" V";
const half = ([ox,n,red])=>ox+" + "+(n===1?"":n)+"e⁻ ⇌ "+red;
export function Electrodes(){
  const [a,setA]=useState(8),[b,setB]=useState(15);
  const [an,cat]=[pairs[Math.min(a,b)],pairs[Math.max(a,b)]];
  return <div className="study-table">
    <h2>Thế khử chuẩn ở 25 °C</h2>
    <p>Chọn hai cặp để so sánh. Dạng oxi hóa của cặp có E° lớn hơn có xu hướng nhận electron mạnh hơn.</p>
    <div className="study-pairs">{[a,b].map((v,i)=><label key={i}>Cặp {i+1}
      <select value={v} onChange={e=>(i?setB:setA)(Number(e.target.value))}>{pairs.map(([x,,y],j)=><option key={j} value={j}>{x}/{y}</option>)}</select></label>)}</div>
    <article aria-live="polite">{a===b ? "Hai cặp trùng nhau. E° = 0 V." : <>
      <strong>E°pin = {volts(cat[3])} − ({volts(an[3])}) = {volts(cat[3]-an[3])}</strong>
      <p>Anode · {an[2]} nhường electron, tạo {an[0]}.</p>
      <p>Cathode · {cat[0]} nhận electron, tạo {cat[2]}.</p>
      <p>Khi cân bằng số electron, giữ nguyên giá trị E°. Trong dung dịch còn phải xét nước, pH và động học.</p></>}</article>
    <div className="study-scroll" tabIndex={0}><table><thead><tr><th>Bán phản ứng khử</th><th>E°</th></tr></thead>
    <tbody>{pairs.map((r,i)=><tr key={i} data-selected={i===a||i===b}><td>{half(r)}</td><td>{volts(r[3])}</td></tr>)}</tbody></table></div>
    <a href="https://openstax.org/books/chemistry-2e/pages/17-3-electrode-and-cell-potentials" target="_blank" rel="noreferrer">Thế điện cực · OpenStax ↗</a>
  </div>;
}
