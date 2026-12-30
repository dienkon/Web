import { uiText } from '../utils/uiText';
/** Focused observation routes for supported local programs. These notes describe
 * virtual specimens; authored quantities and rates remain model parameters. */
export interface ReactionQuickStart {
  programId: string;
  title: string;
  family: string;
  contact: string;
  followUp: string;
  source: { title: string; url: string };
}

export const REACTION_QUICK_STARTS: ReactionQuickStart[] = [
  {
    programId: 'cuso4_naoh', title: uiText('Keo xanh Cu(OH)₂'), family: uiText('Kết tủa'),
    contact: uiText('Cu²⁺ gặp OH⁻ tạo kết tủa xanh nhạt khi mẫu vượt giới hạn bão hòa. Quan sát dịch đục dần và các cụm hạt.'),
    followUp: uiText('Khuấy để phân tán rồi tắt khuấy để theo dõi lắng. Tạo kết tủa và lắng xuống đáy là hai quá trình khác nhau.'),
    source: { title: 'University of Washington · Copper Complexes', url: 'https://chem.washington.edu/lecture-demos/copper-complexes' },
  },
  {
    programId: 'pbno32_ki', title: uiText('PbI₂ · kết tủa và kết tinh'), family: uiText('Kết tinh'),
    contact: uiText('Trộn ở nhiệt độ phòng tạo hạt PbI₂ vàng mịn. Mẫu lạnh vừa trộn chưa phải mưa tinh thể vàng.'),
    followUp: uiText('Đun nóng để tăng phần PbI₂ hòa tan, sau đó tắt nguồn nhiệt và để nguội: phần đã hòa tan có thể tái kết tinh thành phiến. Mẫu còn nhiều chất rắn không nhất thiết tan hết khi nóng.'),
    source: { title: 'Victoria University of Wellington · Golden Rain', url: 'https://www.wgtn.ac.nz/__data/assets/pdf_file/0004/1984576/chem-teachers-day-lab-handout.pdf' },
  },
  {
    programId: 'fe_cuso4', title: uiText('Đồng bám trên sắt'), family: uiText('Lớp kim loại'),
    contact: uiText('Fe tiếp xúc dung dịch CuSO₄ tạo đồng đỏ nâu trên bề mặt sắt; ion Fe²⁺ đi vào dung dịch.'),
    followUp: uiText('Quan sát phần kim loại ngập trong dịch. Lớp Cu đi theo vật nền; màu xanh còn lại phụ thuộc lượng Cu²⁺ chưa phản ứng.'),
    source: { title: 'Indiana University · Copper Plating a Nail', url: 'https://www.chem.indiana.edu/faculty-research/faculty-resources/chemistry-demos/demo/copper-plating-a-nail/' },
  },
  {
    programId: 'cu_agno3', title: uiText('Bạc bám trên đồng'), family: uiText('Lớp kim loại'),
    contact: uiText('Bạc hình thành trên bề mặt đồng trong dung dịch AgNO₃. Dung dịch chuyển xanh khi có thêm Cu²⁺.'),
    followUp: uiText('Dùng góc cận cảnh để quan sát lớp bạc phát triển trên vật nền. Kịch bản này không sinh khí H₂.'),
    source: { title: 'University of Washington · Silver onto Copper', url: 'https://chem.washington.edu/lecture-demos/replacement-reaction-silver-copper' },
  },
  {
    programId: 'cuso4_nh3', title: uiText('Phức đồng xanh đậm'), family: uiText('Cân bằng dung dịch'),
    contact: uiText('Mẫu phối sẵn có ammonia dư. Màu và lượng Cu(OH)₂ còn lại được tính theo cân bằng của mẫu.'),
    followUp: uiText('Phân biệt lượng ammonia nhỏ có thể tạo Cu(OH)₂ với ammonia đủ dư tạo phức xanh đậm. Không bắt buộc dựng một đợt keo khi mẫu không quá bão hòa.'),
    source: { title: 'University of Washington · Copper Complexes', url: 'https://chem.washington.edu/lecture-demos/copper-complexes' },
  },
  {
    programId: 'fecl3_kscn', title: uiText('Máu đỏ phức sắt [Fe(SCN)]²⁺'), family: uiText('Phức chất'),
    contact: uiText('Trộn FeCl₃ vàng hổ phách với KSCN không màu tạo luồng xoáy phức đỏ máu cực đẹp ngay tức thì.'),
    followUp: uiText('Thử pha loãng bằng nước cất hoặc thêm muối khác để quan sát cân bằng tạo phức dịch chuyển.'),
    source: { title: 'Harvard · Iron(III) Thiocyanate Equilibrium', url: 'https://sciencedemonstrations.fas.harvard.edu/presentations/equilibrium-iron-iii-thiocyanate' },
  },
  {
    programId: 'fecl3_k4fecn6', title: uiText('Xanh Phổ (Prussian Blue)'), family: uiText('Phân tích ion'),
    contact: uiText('FeCl₃ gặp K₄[Fe(CN)₆] lập tức tạo kết tủa keo màu xanh Phổ sâu thẳm đặc trưng nhận biết Fe³⁺.'),
    followUp: uiText('So sánh với phản ứng FeSO₄ + K₃[Fe(CN)₆] (xanh Turnbull) để phân biệt ion Fe²⁺ và Fe³⁺.'),
    source: { title: 'Perls Prussian Blue Reference', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12275683/' },
  },
  {
    programId: 'i2_starch', title: uiText('Hồ tinh bột + Iot (Xanh tím)'), family: uiText('Hữu cơ · Hóa 12'),
    contact: uiText('Nhỏ vài giọt dung dịch I₂ vào hồ tinh bột: làn màu xanh tím đậm lan tỏa ngay lập tức.'),
    followUp: uiText('Thử đun nóng nhẹ và để nguội để thảo luận bản chất cấu trúc xoắn amylozơ – polyiodide.'),
    source: { title: 'RSC · Iodine-Starch Complex', url: 'https://edu.rsc.org/experiments/iodine-clock-reaction-demonstration-method/744.article' },
  },
  {
    programId: 'glucose_cuoh2_complex', title: uiText('Glucozơ hòa tan Cu(OH)₂'), family: uiText('Hữu cơ · Hóa 12'),
    contact: uiText('Glucozơ hòa tan kết tủa Cu(OH)₂ ở nhiệt độ thường tạo dung dịch phức màu xanh lam thẫm trong suốt!'),
    followUp: uiText('So sánh với phản ứng tráng gương bạc (Glucozơ + AgNO₃/NH₃ đun ấm trên đèn cồn) để chứng minh cả nhóm -OH và -CHO.'),
    source: { title: 'GDPT 2018 · Glucose Copper Complex', url: 'https://zpe.gov.pl/a/sugars---glucose-and-fructose/D19A4LKCS' },
  },
  {
    programId: 'glycerol_cuoh2_complex', title: uiText('Glixerol hòa tan Cu(OH)₂'), family: uiText('Hữu cơ · Hóa 11'),
    contact: uiText('Ancol đa chức Glixerol hòa tan kết tủa Cu(OH)₂ xanh nhạt tạo dung dịch phức màu xanh lam thẫm trong suốt.'),
    followUp: uiText('Thử nghiệm tương tự với Glucozơ và Saccarozơ để chứng minh nhóm -OH liền kề.'),
    source: { title: 'GDPT 2018 · Polyol Copper Chelation', url: 'https://zpe.gov.pl/a/sugars---glucose-and-fructose/D19A4LKCS' },
  },
  {
    programId: 'phenol_br2_sandbox', title: uiText('Phenol + Nước Brom'), family: uiText('Hữu cơ · Hóa 11'),
    contact: uiText('Nước Brom nâu cam mất màu tức thì và kết tủa trắng mịn 2,4,6-tribromphenol xuất hiện dày đặc.'),
    followUp: uiText('So sánh với Glucozơ + Br₂ (mất màu trong suốt, không kết tủa) để phân biệt cơ chế thế vòng và oxi hóa nhóm -CHO.'),
    source: { title: 'University of Bristol · Tribromophenol', url: 'https://www.chm.bris.ac.uk/motm/tribromophenol/tbpv.htm' },
  },
  {
    programId: 'zn_pbno32', title: uiText('Cây Chì kim loại (Lead Tree)'), family: uiText('Lớp kim loại'),
    contact: uiText('Kẽm khử ion Pb²⁺ trong Pb(NO₃)₂ tạo các nhánh tinh thể chì màu xám ánh kim mọc rẽ nhánh tuyệt đẹp.'),
    followUp: uiText('So sánh tốc độ và màu sắc lớp kim loại với Fe + CuSO₄ (đỏ đồng) và Cu + AgNO₃ (bạc trắng).'),
    source: { title: 'RSC · Metal Displacement Series', url: 'https://edu.rsc.org/download?ac=513064' },
  },
  {
    programId: 'cu_fecl3', title: uiText('Ăn mòn đồng PCB (Cu + FeCl₃)'), family: uiText('Oxi hóa – Khử'),
    contact: uiText('Đồng kim loại tan dần không sủi bọt, dung dịch FeCl₃ vàng hổ phách hóa xanh ngọc bích CuCl₂/FeCl₂.'),
    followUp: uiText('Chứng minh trực quan quy tắc alpha điện hóa: Fe³⁺/Fe²⁺ (+0,77 V) oxi hóa được Cu (+0,34 V).'),
    source: { title: 'Chemguide · Transition Metal Redox', url: 'https://www.chemguide.co.uk/inorganic/transition/features.html' },
  },
  {
    programId: 'cu_hno3_conc', title: uiText('Cu + HNO₃ đặc (Khí NO₂ nâu)'), family: uiText('Oxi hóa – Khử'),
    contact: uiText('Đồng tan nhanh trong HNO₃ đặc tạo dung dịch xanh ngọc và luồng khí NO₂ màu nâu đỏ dày đặc bay lên.'),
    followUp: uiText('Thực hiện dưới tủ hút khí độc; so sánh với HNO₃ loãng tạo khí NO không màu hóa nâu ngoài không khí.'),
    source: { title: 'University of Wisconsin · Copper & Nitric Acid', url: 'https://www2.chem.wisc.edu/deptfiles/genchem/demonstrations/Gen_Chem_Pages/04chemrxnpage/nitric_acid_acts_on_copper.htm' },
  },
  {
    programId: 'al_cucl2', title: uiText('Nhôm đẩy đồng (Al + CuCl₂)'), family: uiText('Lớp kim loại'),
    contact: uiText('Ion Cl⁻ phá nhanh màng oxit khiến lá nhôm phản ứng mãnh liệt, tỏa nhiệt mạnh và phủ đầy đồng xốp đỏ nâu!'),
    followUp: uiText('So sánh tốc độ với Al + CuSO₄ (có giai đoạn cảm ứng lâu hơn do không có ion Cl⁻ phá màng Al₂O₃).'),
    source: { title: 'RSC · Aluminum & Copper(II) Chloride', url: 'https://edu.rsc.org/download?ac=513064' },
  },
  {
    programId: 'na_h2o', title: uiText('Natri lướt trên mặt nước'), family: uiText('Kim loại kiềm'),
    contact: uiText('Viên Na nóng chảy thành giọt cầu bạc chạy tròn trên mặt nước, sủi khí H₂ mạnh và có thể bùng lửa vàng.'),
    followUp: uiText('Nhỏ trước vài giọt Phenolphthalein vào nước để thấy vệt hồng fuchsia xoáy theo đường chạy của viên Na!'),
    source: { title: 'University of Washington · Alkali Metals in Water', url: 'https://chem.washington.edu/lecture-demos/activity-series-alkali-metals-water' },
  },
];
