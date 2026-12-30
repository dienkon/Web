import { galleryKsp25 } from '../src/science/gallerySaturation';
import { readFileSync, writeFileSync } from 'node:fs';
import { AUTO_EXPERIMENTS, AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';

type Trace = {
  measurements?: { time:number; text:string }[];
  id: string; problems: string[]; finalSolid_g: number; seconds: number; minTemp: number | null; maxTemp: number | null;
  events: { time: number; text: string }[]; finalRatio?: number | null; belowResolution?: boolean; ph25?: number | null; ksp?: number; solid?: string;
  drops: { time: number; volume_ml: number; ratio?: number; solid_g: number }[];
};
const traceFile = process.env.LAB_TRACE_OUTPUT ?? '../tmp/auto-stages.json';
const traces: Trace[] = JSON.parse(readFileSync(traceFile, 'utf8'));
const byId = new Map(traces.map(row => [row.id, row]));
if (byId.size !== AUTO_EXPERIMENTS.length || byId.size !== traces.length) throw Error('Run scripts/auditAutoStages.ts for the full catalog first');
const transferOnly = (trace: Trace) => trace.events.every(event => event.text.startsWith('Tiếp nhận'));
const lines = [
  '# Lab 3D · Sổ đối chiếu các bài tự động',
  '',
  'Các mục dưới đây được trích từ dữ liệu và trình tự khởi tạo của ' + AUTO_EXPERIMENTS.length + ' bài mô phỏng. Dùng để kiểm tra phần mềm. Thời gian, lượng mẫu, gia nhiệt và thao tác ảo chưa được hiệu chuẩn cho thực hành ngoài đời. Mô tả dự kiến không chứng minh hiệu ứng đã xuất hiện.',
  '',
  'Chạy lần lượt `npx tsx scripts/auditAutoStages.ts` và `npx tsx scripts/exportAutoProcedures.ts` trong lab-3d để tạo lại sổ. Nhật ký dùng đồng hồ mô phỏng. Phép kiểm tra chạy bộ tính hóa học, chỉ bật mô phỏng hạt cho bài Mưa vàng vì bước lắng phụ thuộc vào chuyển động hạt. Khoảng nhiệt độ lấy mẫu mỗi 0,1 giây khi bình có chất.',
  '',
  'Số bài chỉ ghi nhận chuyển chất là ' + traces.filter(transferOnly).length + '. Có mốc quan sát không đồng nghĩa với việc đã kiểm chứng bằng thực nghiệm.',
  '',
  'Biểu đồ mmol đọc từ kiểm kê trong bình theo pha. Khi rót, lượng chất ban đầu trong bình có thể tăng ngay cả khi phản ứng đã bắt đầu. Mốc 1 µmol và mốc 50% theo tỉ lượng dùng để so sánh tiến trình mô hình. Đây không phải ngưỡng đổi màu hoặc điểm kết thúc chuẩn độ.',
  '',
  '## Các điểm đã đối chiếu với tài liệu',
  '',
  '- [RSC · Dấu chữ thập](https://edu.rsc.org/experiments/the-effect-of-concentration-on-reaction-rate/743.article) — Bấm giờ khi axit tiếp xúc thiosunfat, nhìn qua mẫu từ trên xuống. Phần mềm dùng độ tương phản minh họa exp(−4m/V), m là lượng S rắn tính bằng mg và V là thể tích mL. Đồng hồ dừng khi độ tương phản còn 10%. Ngưỡng này chưa hiệu chuẩn quang học.',
  '- [RSC · Đồng hồ iốt](https://edu.rsc.org/experiments/iodine-clock-reaction-demonstration-method/744.article) — Dùng nền trắng và ghi thời điểm xanh đen đầu tiên. Hệ iodat và bisulfit trong bài khác công thức thuốc thử của tài liệu.',
  '- [Auburn High School · Đo độ giảm khối lượng](https://sites.google.com/education.vic.gov.au/ahschemistry/senior-chemistry-practical-manual/07-reaction-kinetics/measuring-the-effect-of-temperature-on-rate-of-reaction) — Theo dõi CO₂ thoát ra khi đá vôi gặp HCl. Cân mô phỏng trừ bì bình rỗng, đọc khối lượng mẫu hiện có. Trong khi cấp chất, khối lượng tăng do dòng vào. Lượng khí thoát lấy riêng từ kiểm kê.',
  '- [RSC · Phản ứng thế kim loại](https://edu.rsc.org/experiments/displacement-reactions-between-metals-and-their-salts/720.article) — Đối chiếu bề mặt kim loại và màu dung dịch. Vòng sáng hỗ trợ quan sát trong cảnh 3D. Khối lượng kim loại mới tính cả phần không bám.',
  '- [RSC · Gia nhiệt gián tiếp](https://edu.rsc.org/experiments/microscale-preparation-of-ethyl-benzoate/561.article) — Tham khảo nguyên tắc cách thủy, không dùng lượng mẫu hay nhiệt độ của bài benzoat cho bài axetat. Bể và đèn báo minh họa giai đoạn cấp nhiệt. Đầu dò đọc nhiệt độ mẫu từ mô hình, chưa mô phỏng riêng trao đổi nhiệt giữa nước bể và bình.',
  '- Điện cực hiển thị pH tính ở 25 °C. Chưa mô phỏng hiệu chuẩn bằng dung dịch đệm hoặc thời gian đáp ứng của cảm biến.',
  '',
  '- [Đại học Colorado Boulder · Al(OH)₃ lưỡng tính](https://www.colorado.edu/lab/lecture-demo-manual/e760-acid-base-amphoterism-aluminum-hydroxide) — Khi thêm kiềm vào dung dịch muối nhôm, keo xuất hiện rồi tan khi kiềm dư. Hai bài aluminat trực tiếp mô phỏng thứ tự ngược lại với giả thiết trộn đều, chưa tính đám keo cục bộ.',
  '- [AUST · Fe(II) và thuốc tím](https://www.aust.edu/lab_manuals/MPE/ME/me_chem_1108.pdf#page=11) — Axit hóa mẫu trước khi thêm thuốc tím. Bài dùng một lượng hữu hạn, không tự tạo màu hồng bền của thuốc thử dư.',
  '- [RSC · Phản ứng thế halogen](https://edu.rsc.org/download?ac=512210) — Thêm dung dịch halogen vào mẫu halogenua. Số đọc sau từng giọt dùng kiểm kê mô phỏng, không suy ra nồng độ từ màu.',
  '- [Đại học Wisconsin–Madison · Oxi hóa oxalat](https://demolab.chem.wisc.edu/kinetics-the-reaction-between-oxalate-ion-and-permanganate/) — Mẫu natri oxalat trong môi trường axit được làm ấm trước khi cấp thuốc tím từ buret. Mô phỏng ấn định lượng cấp và chưa xác định điểm cuối bằng màu hồng bền.',
  '- [RSC · Theo dõi pH khi chuẩn độ](https://edu.rsc.org/download?ac=500862#page=16) — Mô hình theo dõi pH của mẫu đã trộn ở 25 °C. Buret cấp theo thể tích đặt trước và giảm tốc cuối lượt. Không giả định pH luôn bằng 7 hay mô phỏng sai số điện cực.',
  '- [RSC · Phản ứng thế kim loại](https://edu.rsc.org/experiments/displacement-reactions-between-metals-and-their-salts/720.article) — Đối chiếu kim loại ban đầu, lớp bám và dung dịch sau phản ứng.',
  '- [RSC · CuO và axit sulfuric](https://edu.rsc.org/experiments/reacting-copperii-oxide-with-sulfuric-acid/1917.article) — Làm ấm, thêm từng phần CuO, khuấy đến khi có chất rắn dư rồi lọc. Mốc 45 °C và ba phần CuO là tham số mô phỏng. Phép lọc lý tưởng bỏ qua dung dịch giữ trong giấy và hao hụt khi rót.',
  '- [RSC · Cô cách thủy](https://edu.rsc.org/ideas/how-to-teach-practical-planning-skills/4016878.article) và [Teixeira và cộng sự · Bảng 2 về độ tan](https://www.ic.unicamp.br/~stolfi/EXPORT/projects/wikipedia/popol_vuh/00-DOCS/teixeira-crystal-growing.pdf#page=17) — Từ dịch lọc, cô đến bão hòa ở 60 °C rồi để nguội đến 25 °C. Nội suy tỉ lệ khối lượng CuSO₄ khan trên khối lượng nước ở 20, 30 và 60 °C. Mỗi mol tinh thể lấy khỏi dung dịch một mol muối và năm mol nước. Giả định cân bằng tức thời, bỏ qua ảnh hưởng của axit vết, nhiệt kết tinh và bay hơi khi nguội. Thời gian, thể tích và hình thái tinh thể chỉ minh họa.',
  '- [RSC · Este hóa](https://edu.rsc.org/experiments/making-esters-from-alcohols-and-acids/1743.article) — Bài este hóa tự động có H₂SO₄ đặc mô phỏng gia nhiệt gián tiếp và dừng trước khâu xử lý hỗn hợp. Mức chuyển hóa 65% là giả định của phần mềm.',
  '- [Purdue · Đồng hồ Landolt](https://www.chem.purdue.edu/bcce/Landolt_Iodine_Clock_Rxn.pdf) — Chuẩn bị chỉ thị trước khi trộn, tính thời gian đến khi xanh đen. Mô hình rót liên tục nên kết quả phụ thuộc cả tốc độ thêm chất.',
  '- [RSC · Hiđroxit](https://edu.rsc.org/download?ac=509117) — Đối chiếu màu của Cu(OH)₂, Fe(OH)₃ và Al(OH)₃. Phân biệt bài nhôm tạo keo với bài dùng dư kiềm.',
  '- [RSC · Phức chất trong dung dịch](https://edu.rsc.org/download?ac=532013) — Phân biệt keo ban đầu khi nhỏ NH₃ vào CuSO₄ với phức xanh đậm khi NH₃ dư.',
  '- [RSC · Bạc clorua](https://edu.rsc.org/experiments/making-a-photographic-print-using-silver-chloride/454.article) — Phân biệt tạo AgCl với quá trình lắng tiếp theo. Không dùng tốc độ lắng minh họa để suy ra kích thước hạt.',
  '- [RSC · Phản ứng thế](https://edu.rsc.org/download?ac=12440) — Theo dõi tinh thể Ag bám lên Cu riêng với sự thay đổi màu dung dịch.',
  '',
  '- [OpenStax · Tích ion và độ tan](https://openstax.org/books/chemistry-2e/pages/15-1-precipitation-and-dissolution) — Với mô hình dung dịch lý tưởng, chỉ cho kết tủa mới khi Q vượt Ksp. Nồng độ tính từ thể tích đã vào bình.',
  '- [Đại học Wisconsin · Ksp](https://www2.chem.wisc.edu/deptfiles/genchem/tables/KspTable.htm) và [Texas A&M · SrF₂](https://www.chem.tamu.edu/class/majors/chem102h/chem/Topic_6I%20-%20Solubility%20Equilibria.pdf) — Hằng số tham chiếu 25 °C. Phép tính cho nhóm so sánh ion chỉ xét chiều kết tủa từ hai muối đã chọn, bỏ qua hiệu chỉnh hoạt độ và thay đổi Ksp theo nhiệt độ.',
  '- [NTU · Oxalat](https://teaching.ch.ntu.edu.tw/gclab/eng/wp-content/uploads/E-A05_Solubility-Product-Constants.pdf), [OpenStax · Sunfua](https://openstax.org/books/chemistry-atoms-first-2e/pages/j-solubility-products) và [hằng số axit](https://openstax.org/books/chemistry/pages/h-ionization-constants-of-weak-acids) — Ksp phụ thuộc dạng rắn. Màu và dạng hạt chỉ minh họa.',
  '- [WATEQ4F](https://github.com/phreeqc-dev/phreeqc3/blob/master/database/wateq4f.dat) và [MINTEQ](https://github.com/phreeqc-dev/phreeqc3/blob/master/database/minteq.v4.dat) — Với hiđroxit, cacbonat, oxalat và sunfua, ước tính ion tự do qua cân bằng axit–bazơ và thủy phân kim loại. Các cặp còn lại dùng nồng độ phân tích. Bỏ qua trao đổi khí, tạo phức khác và phản ứng phụ của ion đi kèm.',
  '- [Wisconsin · Khoảng chuyển màu](https://www2.chem.wisc.edu/deptfiles/genchem/tables/IndicatorTable.htm) và [Purdue · Chỉ thị](https://chemed.chem.purdue.edu/genchem/demosheets/17.3.html) — So sánh màu chỉ thị trước và sau từng giọt. Dùng dung dịch chỉ thị pha loãng trong mô phỏng. Bỏ qua ảnh hưởng của lượng vết chỉ thị lên pH.',
  '- [Đại học Colorado · Sắt(III) và thiocyanat](https://www.colorado.edu/lab/lecture-demo-manual/e710-prep-notes) — Nồng độ phức tăng làm màu đỏ đậm hơn. Mô hình 1∶1 không xét mọi phức và tác động của môi trường ion.',
  '- [OpenStax · Đường cong pH](https://openstax.org/books/chemistry-2e/pages/14-7-acid-base-titrations) — So sánh trung hòa axit mạnh và axit yếu. Đồ thị ở 25 °C dùng thể tích thực nhận trong mô phỏng, không giả định mọi muối đều cho pH bằng 7.',
  '- [Oklahoma State · Chất thải chì](https://intro.chem.okstate.edu/ChemSource/rocks/demonst.htm) và [phiếu an toàn PbI₂](https://www.geneseo.edu/wp-content/uploads/2025/11/LeadII-iodide.pdf) — Cảnh báo cho cả chất rắn và dung dịch chứa chì.',
  '- [ACS · Nhiệt độ khi hòa tan](https://www.acs.org/middleschoolchemistry/lessonplans/chapter5/lesson9.html) — Đo nhiệt độ ban đầu trước khi thêm chất rắn và đối chiếu biến thiên nhiệt độ khi chất tan dần. Giá trị ΔT trong bài có cả trao đổi nhiệt với môi trường.',
  '- [RSC · Mưa vàng](https://edu.rsc.org/exhibition-chemistry/golden-rain/2000048.article) — Đối chiếu trình tự tạo PbI₂, hòa tan khi nóng và tái kết tinh khi nguội. Lượng mẫu và mức gia nhiệt trong phần mềm khác ví dụ RSC.',
  '- [RSC · Thử màu ngọn lửa](https://edu.rsc.org/experiments/testing-salts-for-anions-and-cations/464.article) — Dùng vòng dây nichrome sạch và đối chiếu màu nền. Mô phỏng dùng đèn cồn thay cho đèn Bunsen, không mô hình hóa nhiệt độ ngọn lửa hay phổ phát xạ.',
  '- [Penn EHRS · Chất ăn mòn](https://ehrs.upenn.edu/health-safety/lab-safety/chemical-hygiene-plan/standard-operating-procedures/sop-corrosives) — Pha loãng bằng cách thêm từ từ axit vào nước và khuấy. Không đảo thứ tự.',
  '- [RSC · Nhỏ thuốc thử vào các dung dịch ion](https://edu.rsc.org/experiments/microscale-reactions-of-positive-ions-with-sodium-hydroxide/757.article) — So sánh trước và sau khi thêm thuốc thử. Bốn giọt đầu trong phần mềm là lựa chọn minh họa theo dung tích pipet ảo.',
  '',
  'Các nguồn trên chỉ hỗ trợ những điểm đã nêu. Các bài khác cần đối chiếu nguồn thực hành riêng. Nhật ký trong ứng dụng ghi thời điểm theo đồng hồ mô phỏng.',
];
for (const [index, entry] of AUTO_EXPERIMENTS.entries()) {
  const e = new AutoExperiment(entry.id, false);
  const { chemistry: c, explain } = e.program;
  lines.push('', '## ' + (index + 1) + '. ' + entry.title + ' · ' + entry.id, '',
    entry.category + ' · ' + c.equation, '');
  if (c.warning_vi) lines.push('**Cảnh báo trong bài** ' + c.warning_vi, '');
  if (c.ionic) lines.push('**Dạng ion** ' + c.ionic, '');
  if (c.ionPair) {
    const ksp = galleryKsp25[c.species[2].formula];
    const { cation, anion, cationCount, anionCount } = c.ionPair;
    const note = 'Ksp tham chiếu 25 °C bằng ' + ksp.toExponential();
    lines.push('**Mô hình** ' + cation + ' và ' + anion + ' theo tỉ lệ mol ' + cationCount + ' ∶ ' + anionCount + '. ' + note + '.', '');
  }
  const trace = byId.get(entry.id);
  if (!trace || trace.problems.length) throw Error('Missing or failed trace for ' + entry.id);
  lines.push('**Lượt chạy** ' + trace.seconds.toFixed(1) + ' s' + (trace.minTemp != null && trace.maxTemp != null
    ? ' · ' + trace.minTemp.toFixed(1) + '–' + trace.maxTemp.toFixed(1) + ' °C' : '') + '.', '',
    ...trace.events.map(event => '- ' + event.time.toFixed(2) + ' s · ' + event.text), '');
  if (transferOnly(trace)) lines.push('**Cần bổ sung quan sát** Nhật ký mới ghi nhận chuyển chất. Chưa xác nhận hiện tượng bằng mốc riêng.', '');
  if (e.dyeTest && trace.events.filter(event => event.text.startsWith('Giọt ')).length !== 4)
    throw Error('Missing indicator drops for ' + entry.id);
  if (c.ionPair) {
    if (trace.ksp !== galleryKsp25[c.species[2].formula] || trace.solid !== c.species[2].formula || trace.drops.length !== 4)
      throw new Error('Invalid ion trace for ' + entry.id);
    lines.push('**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.', '',
      '| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |',
      '|---:|---:|---:|---:|---:|',
      ...trace.drops.map((drop, index) => '| ' + [index + 1, drop.time.toFixed(2), drop.volume_ml.toFixed(2),
        drop.ratio?.toPrecision(3) ?? '—', (drop.solid_g * 1000).toPrecision(3)].join(' | ') + ' |'), '',
      'Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng ' + trace.solid + ' là ' + (trace.finalSolid_g * 1000).toPrecision(4) + ' mg'
        + (trace.belowResolution ? '. Lượng ion dư dưới độ phân giải của mô hình nên không báo Q/Ksp cuối' : ', Q/Ksp còn ' + trace.finalRatio!.toPrecision(5))
        + (trace.ph25 != null ? '. pH ước tính ở 25 °C bằng ' + trace.ph25.toFixed(2) : '') + '.', '');
  }
  if(e.assay && !c.ionPair) {
    if(trace.drops.length!==4 || trace.drops.some(x=>!Number.isFinite(x.solid_g))) throw Error('Missing assay '+entry.id);
    lines.push('**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.','',
      '| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |','|---:|---:|---:|---:|',
      ...trace.drops.map((d,i)=>'| '+[i+1,d.time.toFixed(2),d.volume_ml.toFixed(2),(d.solid_g*1000).toPrecision(3)].join(' | ')+' |'),'');
  }
  lines.push(...e.steps.map((step,i) => {
    const reading=trace.measurements?.[i];
    return (i+1)+'. '+step+(reading?' — '+reading.time.toFixed(1)+' s · '+reading.text:'');
  }), '',
    '**Dự kiến** ' + explain.observation_vi, '', '**Giải thích** ' + explain.why_vi);
  e.stocks.dispose();
}
writeFileSync('docs/audit/auto-procedures.vi.md', lines.join('\n') + '\n');
console.log(AUTO_EXPERIMENTS.length);
