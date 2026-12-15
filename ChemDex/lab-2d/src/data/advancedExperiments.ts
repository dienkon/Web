import type { GuidedExperiment, ExperimentStep } from "../types/experiment";
import { CHEMICAL_CATALOG } from "./chemicals";
const step = (
  stepNumber: number,
  title_vi: string,
  instruction_vi: string,
  validationCriteria: ExperimentStep["validationCriteria"],
  theory_vi: string,
): ExperimentStep => ({
  stepNumber,
  title_vi,
  title_en: title_vi,
  instruction_vi,
  instruction_en: instruction_vi,
  validationCriteria,
  theory_vi,
  theory_en: theory_vi,
});
const experiment = (
  id: string,
  title_vi: string,
  requiredChemicals: string[],
  steps: ExperimentStep[],
  conclusion_vi: string,
): GuidedExperiment => ({
  id,
  title_vi,
  title_en: title_vi,
  category_vi: "Khám phá nâng cao",
  category_en: "Advanced exploration",
  difficulty: "intermediate",
  durationMinutes: 15,
  description_vi: conclusion_vi,
  description_en: conclusion_vi,
  objectives_vi: steps.map((s) => s.title_vi),
  objectives_en: steps.map((s) => s.title_en),
  requiredEquipment: ["beaker", "test_tube", "pipette"],
  requiredChemicals,
  safetyNotes_vi: [
    "Đeo kính, găng tay. Thu gom chất thải chứa kim loại nặng riêng. Đây là môi trường mô phỏng; thực hành thật cần giám sát.",
  ],
  safetyNotes_en: [
    "Wear goggles and gloves. Collect heavy-metal waste separately. Real experiments require supervision.",
  ],
  steps,
  conclusion_vi,
  conclusion_en: conclusion_vi,
});
const lime = CHEMICAL_CATALOG.find((c) => c.id === "chem-caoh2")!;
const gasAmount = ((lime.defaultConcentration_M ?? 0.1) * 0.02 * 44.01).toFixed(
  4,
);
export const ADVANCED_EXPERIMENTS: GuidedExperiment[] = [
  experiment(
    "exp-halide-identification",
    "Phân biệt kết tủa bạc halogenua",
    ["chem-agno3", "chem-nacl", "chem-nabr", "chem-ki"],
    [
      step(
        1,
        "Tạo AgCl trắng",
        "Trong ống nghiệm thứ nhất, trộn 10 mL AgNO₃ và 10 mL NaCl.",
        {
          targetEquipment: "test_tube",
          precipitateFormula: "AgCl",
          mustHavePrecipitate: true,
        },
        "Ag⁺ + Cl⁻ → AgCl↓ (trắng).",
      ),
      step(
        2,
        "Tạo AgBr vàng nhạt",
        "Trong ống nghiệm mới, trộn 10 mL AgNO₃ và 10 mL NaBr.",
        {
          targetEquipment: "test_tube",
          precipitateFormula: "AgBr",
          mustHavePrecipitate: true,
        },
        "Ag⁺ + Br⁻ → AgBr↓ (vàng nhạt).",
      ),
      step(
        3,
        "Tạo AgI vàng",
        "Trong ống nghiệm mới, trộn 10 mL AgNO₃ và 10 mL KI. So sánh ba mẫu.",
        {
          targetEquipment: "test_tube",
          precipitateFormula: "AgI",
          mustHavePrecipitate: true,
        },
        "Ag⁺ + I⁻ → AgI↓ (vàng).",
      ),
    ],
    "Màu kết tủa AgCl, AgBr và AgI giúp phân biệt ion halogenua trong điều kiện thí nghiệm phù hợp.",
  ),
  experiment(
    "exp-aluminium-amphoteric",
    "Tính lưỡng tính của Al(OH)₃",
    ["chem-alcl3", "chem-naoh"],
    [
      step(
        1,
        "Chuẩn bị AlCl₃",
        "Cho 10 mL AlCl₃ vào cốc.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["AlCl3"],
          minVolume_ml: 9,
        },
        "AlCl₃ cung cấp ion Al³⁺.",
      ),
      step(
        2,
        "Tạo kết tủa keo trắng",
        "Thêm từ từ 30 mL NaOH 0.1 M để tạo Al(OH)₃.",
        {
          targetEquipment: "beaker",
          precipitateFormula: "Al(OH)3",
          mustHavePrecipitate: true,
        },
        "Al³⁺ + 3OH⁻ → Al(OH)₃↓.",
      ),
      step(
        3,
        "Hòa tan bằng kiềm dư",
        "Thêm tiếp 30 mL NaOH. Quan sát kết tủa tan.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["Na[Al(OH)4]"],
          absentFormulas: ["Al(OH)3"],
        },
        "Al(OH)₃ + OH⁻ → [Al(OH)₄]⁻.",
      ),
    ],
    "Al(OH)₃ tan trong kiềm dư tạo aluminat; đây là một biểu hiện của tính lưỡng tính.",
  ),
  experiment(
    "exp-copper-ammonia",
    "Tạo phức đồng–ammonia",
    ["chem-cuso4", "chem-naoh", "chem-nh3"],
    [
      step(
        1,
        "Tạo Cu(OH)₂ xanh",
        "Trong cốc, trộn 10 mL CuSO₄ và 20 mL NaOH.",
        {
          targetEquipment: "beaker",
          precipitateFormula: "Cu(OH)2",
          mustHavePrecipitate: true,
        },
        "Cu²⁺ + 2OH⁻ → Cu(OH)₂↓.",
      ),
      step(
        2,
        "Thêm ammonia dư",
        "Thêm 60 mL NH₃ vào cốc. Quan sát dung dịch xanh thẫm.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["[Cu(NH3)4](OH)2"],
          absentFormulas: ["Cu(OH)2"],
        },
        "Ammonia phối trí với đồng(II), tạo phức ammine màu xanh thẫm.",
      ),
    ],
    "Phối tử NH₃ làm thay đổi dạng tồn tại và màu của đồng(II). Mô hình dùng công thức gộp, không mô tả đầy đủ các phân tử nước phối trí.",
  ),
  experiment(
    "exp-limewater-excess-co2",
    "Nước vôi trong và CO₂ dư",
    ["chem-caoh2", "chem-co2"],
    [
      step(
        1,
        "Chuẩn bị nước vôi",
        "Cho 20 mL Ca(OH)₂ vào cốc.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["Ca(OH)2"],
          minVolume_ml: 19,
        },
        "Nước vôi chứa ion Ca²⁺ và OH⁻.",
      ),
      step(
        2,
        "Tạo vẩn đục",
        "Nạp " + gasAmount + " g CO₂ vào cốc bằng mục chọn lượng chất.",
        {
          targetEquipment: "beaker",
          precipitateFormula: "CaCO3",
          mustHavePrecipitate: true,
        },
        "Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O.",
      ),
      step(
        3,
        "Nạp thêm CO₂",
        "Nạp tiếp " + gasAmount + " g CO₂, quan sát kết tủa tan.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["Ca(HCO3)2"],
          absentFormulas: ["CaCO3"],
        },
        "CaCO₃ + CO₂ + H₂O → Ca(HCO₃)₂ (tan).",
      ),
    ],
    "Lượng CO₂ quyết định hiện tượng: kết tủa khi vừa đủ, hòa tan khi CO₂ dư. Đây là mô hình tỉ lượng giáo dục, chưa mô phỏng đầy đủ cân bằng khí–lỏng.",
  ),
  experiment(
    "exp-iron-copper-displacement",
    "Sắt đẩy đồng khỏi dung dịch CuSO₄",
    ["chem-fe", "chem-cuso4"],
    [
      step(
        1,
        "Chuẩn bị dung dịch đồng",
        "Cho 20 mL CuSO₄ vào cốc.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["CuSO4"],
          minVolume_ml: 19,
        },
        "Ion Cu²⁺ tạo màu xanh đặc trưng.",
      ),
      step(
        2,
        "Cho sắt vào dung dịch",
        "Thêm 0.2 g Fe. Quan sát đồng tạo thành và dung dịch đổi màu.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["FeSO4", "Cu"],
          requiredReactionId: "rx_fe_cuso4_displacement",
        },
        "Fe + Cu²⁺ → Fe²⁺ + Cu.",
      ),
    ],
    "Sắt hoạt động mạnh hơn đồng, khử ion Cu²⁺ thành đồng kim loại và bị oxi hóa thành Fe²⁺.",
  ),
  experiment(
    "exp-acetate-buffer",
    "Khảo sát hệ đệm axit axetic/acetat",
    ["chem-ch3cooh", "chem-ch3coona", "chem-h2o"],
    [
      step(
        1,
        "Chuẩn bị axit yếu",
        "Cho 20 mL CH₃COOH vào cốc.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["CH3COOH"],
          minVolume_ml: 19,
        },
        "Axit axetic là axit yếu, pKa xấp xỉ 4.76 ở 25 °C.",
      ),
      step(
        2,
        "Tạo hệ đệm",
        "Thêm 20 mL CH₃COONa 0.1 M. Đọc pH của hỗn hợp.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["CH3COOH", "CH3COONa"],
          targetPhMin: 4.5,
          targetPhMax: 5,
        },
        "pH ≈ pKa + log([CH₃COO⁻]/[CH₃COOH]).",
      ),
      step(
        3,
        "Pha loãng và so sánh",
        "Thêm 40 mL nước cất, so sánh pH trước và sau pha loãng.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["CH3COOH", "CH3COONa"],
          minVolume_ml: 75,
          targetPhMin: 4.5,
          targetPhMax: 5,
        },
        "Pha loãng đồng thời hai thành phần giữ gần nguyên tỉ số nồng độ trong giới hạn mô hình dung dịch loãng.",
      ),
    ],
    "Hệ đệm gồm axit yếu và bazơ liên hợp. pH phụ thuộc chủ yếu vào tỉ số hai thành phần; khả năng đệm giảm khi pha loãng.",
  ),
  experiment(
    "exp-organic-glucose-cuoh2",
    "Hữu cơ 12: Phản ứng màu của Glucose với Cu(OH)₂",
    ["chem-cuso4", "chem-naoh", "chem-c6h12o6"],
    [
      step(
        1,
        "Điều chế kết tủa Cu(OH)₂ xanh lam",
        "Trong ống nghiệm hoặc cốc, trộn 10 mL CuSO₄ 0.1 M với 20 mL NaOH 0.1 M để thu kết tủa Cu(OH)₂.",
        {
          targetEquipment: "test_tube",
          precipitateFormula: "Cu(OH)2",
          mustHavePrecipitate: true,
        },
        "CuSO₄ + 2NaOH → Cu(OH)₂↓ (xanh lam) + Na₂SO₄.",
      ),
      step(
        2,
        "Hòa tan kết tủa bằng Glucose ở nhiệt độ thường",
        "Thêm 15 mL dung dịch Glucose (C₆H₁₂O₆) vào ống nghiệm chứa Cu(OH)₂ và lắc nhẹ để quan sát dung dịch phức xanh lam đậm.",
        {
          targetEquipment: "test_tube",
          requiredFormulas: ["C6H12O6"],
          minVolume_ml: 40,
        },
        "Glucose có nhiều nhóm -OH liền kề nên hòa tan Cu(OH)₂ tạo dung dịch phức đồng xanh lam đậm: 2C₆H₁₂O₆ + Cu(OH)₂ → (C₆H₁₁O₆)₂Cu + 2H₂O.",
      ),
    ],
    "Phản ứng với Cu(OH)₂ ở nhiệt độ thường chứng minh phân tử Glucose có nhiều nhóm hydroxyl (-OH) kề nhau (tính chất polyalcohol).",
  ),
  experiment(
    "exp-organic-starch-iodine",
    "Hữu cơ 12: Nhận biết Hồ tinh bột bằng dung dịch Iodine (I₂)",
    ["chem-starch", "chem-i2"],
    [
      step(
        1,
        "Chuẩn bị mẫu hồ tinh bột",
        "Đặt ống nghiệm lên bàn và rót vào 20 mL dung dịch hồ tinh bột.",
        {
          targetEquipment: "test_tube",
          minVolume_ml: 18,
        },
        "Tinh bột gồm amylose (mạch xoắn) và amylopectin.",
      ),
      step(
        2,
        "Nhỏ dung dịch Iodine (I₂)",
        "Thêm 5 mL dung dịch I₂ vào ống nghiệm chứa hồ tinh bột để quan sát màu xanh tím đặc trưng.",
        {
          targetEquipment: "test_tube",
          requiredFormulas: ["I2"],
          minVolume_ml: 22,
        },
        "Phân tử I₂ chui vào lòng mạch xoắn amylose tạo hợp chất bọc có màu xanh tím đặc trưng; màu mất đi khi đun nóng và xuất hiện lại khi để nguội.",
      ),
    ],
    "Dung dịch Iodine là thuốc thử đặc trưng kinh điển dùng để nhận biết tinh bột trong hóa hữu cơ GDPT 2018.",
  ),
  experiment(
    "exp-organic-ester-acetic",
    "Hữu cơ 12: Khảo sát Acetic acid và Ethanol (Phản ứng ester hóa)",
    ["chem-ch3cooh", "chem-c2h5oh", "chem-h2so4"],
    [
      step(
        1,
        "Trộn Acetic acid và Ethanol",
        "Cho 15 mL CH₃COOH và 15 mL C₂H₅OH vào cốc thủy tinh.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["CH3COOH", "C2H5OH"],
          minVolume_ml: 28,
        },
        "Phản ứng ester hóa giữa carboxylic acid và alcohol là phản ứng thuận nghịch cần xúc tác H₂SO₄ đặc và đun nóng.",
      ),
      step(
        2,
        "Thêm xúc tác acid và gia nhiệt nhẹ",
        "Thêm 5 mL H₂SO₄ làm xúc tác hút nước để chuyển dịch cân bằng về phía tạo ethyl acetate (CH₃COOC₂H₅) mùi thơm hoa quả.",
        {
          targetEquipment: "beaker",
          requiredFormulas: ["CH3COOH", "C2H5OH", "H2SO4"],
          minVolume_ml: 32,
        },
        "CH₃COOH + C₂H₅OH ⇌ (H₂SO₄ đặc, t°) CH₃COOC₂H₅ + H₂O.",
      ),
    ],
    "Ethyl acetate là ester nhẹ hơn nước, ít tan trong nước và có mùi thơm dễ chịu đặc trưng; H₂SO₄ đặc vừa xúc tác vừa hút nước tăng hiệu suất.",
  ),

  // =========================================================================
  // REAL-WORLD H -> P ELEMENTAL SHOWCASE EXPERIMENTS (TikTok + RSC / Periodic Videos)
  // =========================================================================
  experiment(
    "exp-real-h-soap-bubble",
    "Thực tế [H #1]: Tạo khí H₂ (Al + NaOH) sục bọt xà phòng & đốt ngọn lửa cam-vàng",
    ["chem-al", "chem-naoh", "chem-h2o", "chem-sds"],
    [
      step(
        1,
        "Tạo khí H₂ trong bình tam giác",
        "Đặt bình tam giác 250 mL, rót 40 mL NaOH và thả mảnh lá nhôm (Al) để sinh dòng khí H₂ mạnh (2Al + 2NaOH + 6H₂O → 2Na[Al(OH)₄] + 3H₂↑).",
        { targetEquipment: "erlenmeyer_flask", requiredFormulas: ["NaOH", "Al"], minVolume_ml: 35 },
        "Dung dịch trong bình tối dần xám đục kèm sủi bọt trắng dữ dội và sương hơi mờ.",
      ),
      step(
        2,
        "Nối ống dẫn khí sang cốc nước xà phòng & đốt bọt H₂",
        "Đặt cốc 250 mL chứa H₂O + SDS, nối ống dẫn khí từ bình tam giác sang cốc để tạo gò bọt H₂ nổi cao, rồi đưa đèn Bunsen đang cháy tới gần miệng cốc.",
        { targetEquipment: "beaker", requiredFormulas: ["H2O", "SDS"], minVolume_ml: 30 },
        "Gò bọt xà phòng chứa H₂ bùng cháy ngọn lửa cam-vàng hình giọt nước nổ gọn sạch không khói muội!",
      ),
    ],
    "Thí nghiệm kinh điển minh họa độ nhẹ và tính dễ cháy sạch của khí Hiđro (H₂) điều chế từ Al + NaOH.",
  ),
  experiment(
    "exp-real-h-9v-electrolysis",
    "Thực tế [H #2]: Điện phân dung dịch NaCl + Phenolphtalein bằng Pin 9V",
    ["chem-nacl", "chem-h2o", "chem-phenolphthalein"],
    [
      step(
        1,
        "Pha dung dịch muối ăn có chỉ thị Phenolphtalein",
        "Đặt cốc thủy tinh 250 mL, cho 60 mL dung dịch NaCl và 2 mL chỉ thị Phenolphtalein (dung dịch trong suốt).",
        { targetEquipment: "beaker", requiredFormulas: ["NaCl", "Phenolphthalein"], minVolume_ml: 55 },
        "Dung dịch NaCl trung tính (pH ≈ 7) nên Phenolphtalein chưa đổi màu.",
      ),
      step(
        2,
        "Thả Pin 9V Điện Phân vào đáy cốc",
        "Lấy 'Pin 9V điện phân' từ tab Dụng cụ kéo thả thẳng vào lòng cốc nước muối và quan sát 2 cực.",
        { targetEquipment: "beaker", requiredFormulas: ["NaOH"], targetPhMin: 9.0 },
        "Cực âm (catot) sủi bọt H₂ mịn kéo theo cột mây hồng cánh sen (OH⁻ + phenolphtalein) bốc lên tạo thành lớp hồng tím đậm phân tầng nổi phía trên lớp dung dịch đục trắng!",
      ),
    ],
    "Điện phân NaCl không màng ngăn bằng pin 9V cho thấy trực quan sự tạo thành kiềm NaOH tại cực âm catot.",
  ),
  experiment(
    "exp-real-li-water",
    "Thực tế [Li]: Kim loại Liti nổi nguyên viên không nóng chảy trên nước",
    ["chem-li", "chem-h2o", "chem-phenolphthalein"],
    [
      step(
        1,
        "Chuẩn bị nước cất có chỉ thị Phenolphtalein",
        "Rót 60 mL nước cất H₂O vào cốc thủy tinh và nhỏ thêm 2 mL Phenolphtalein.",
        { targetEquipment: "beaker", requiredFormulas: ["H2O", "Phenolphthalein"], minVolume_ml: 55 },
        "Liti nhẹ nhất trong các kim loại (d = 0.53 g/cm³) và có nhiệt độ nóng chảy 180.5 °C cao hơn Na (97.8 °C).",
      ),
      step(
        2,
        "Thả mẩu kim loại Liti (Li)",
        "Thêm 0.2 g kim loại Li vào cốc nước để quan sát viên Li nổi nguyên khối không vo tròn và không tự bốc cháy.",
        { targetEquipment: "beaker", requiredFormulas: ["LiOH"], targetPhMin: 10.0 },
        "Viên Li giữ nguyên khối rắn sủi bọt H₂ đều đặn, để lại vệt hồng tím LiOH khác hẳn Na (nóng chảy thành viên bi bạc) và K (bùng lửa tím).",
      ),
    ],
    "So sánh trực tiếp Li – Na – K cho thấy quy luật hoạt động tăng dần trong nhóm kim loại kiềm IA.",
  ),
  experiment(
    "exp-real-be-amphoteric",
    "Thực tế [Be]: Kết tủa keo trắng & Tính lưỡng tính của Beri Be(OH)₂",
    ["chem-becl2", "chem-naoh"],
    [
      step(
        1,
        "Kết tủa keo trắng Be(OH)₂",
        "Cho 30 mL BeCl₂ 0.2 M vào cốc rồi thêm từng phần dung dịch NaOH để tạo kết tủa keo trắng bán trong suốt Be(OH)₂.",
        { targetEquipment: "beaker", requiredFormulas: ["Be(OH)2"], mustHavePrecipitate: true },
        "Be²⁺ tạo kết tủa keo trắng đục Be(OH)₂ giống Al(OH)₃ theo quy luật đường chéo Be–Al.",
      ),
      step(
        2,
        "Hòa tan Be(OH)₂ trong kiềm dư",
        "Tiếp tục thêm dư NaOH để hòa tan hoàn toàn kết tủa tạo phức berilat [Be(OH)₄]²⁻ trong suốt.",
        { targetEquipment: "beaker", requiredFormulas: ["Na2Be(OH)4"], targetPhMin: 12.0 },
        "Beri là kim loại kiềm thổ duy nhất có hiđroxit lưỡng tính tan trong NaOH dư!",
      ),
    ],
    "Minh họa quan hệ đường chéo giữa Beri (nhóm IIA) và Nhôm (nhóm IIIA); luôn thao tác trong tủ hút do muối Beri độc.",
  ),
  experiment(
    "exp-real-b-emerald-flame",
    "Thực tế [B]: Ngọn lửa Xanh Ngọc Lục Bảo của Bo (H₃BO₃ + CH₃OH, 546 nm)",
    ["chem-h3bo3", "chem-ch3oh"],
    [
      step(
        1,
        "Trộn Axit Boric (H₃BO₃) và Metanol (CH₃OH)",
        "Đặt bát sứ hoặc cốc thủy tinh, cho 2 g H₃BO₃ và 25 mL CH₃OH.",
        { targetEquipment: "beaker", requiredFormulas: ["H3BO3", "CH3OH"], minVolume_ml: 20 },
        "H₃BO₃ tác dụng với CH₃OH tạo este bay hơi trimetyl borat B(OCH₃)₃.",
      ),
      step(
        2,
        "Đun ấm / Châm lửa bằng đèn Bunsen",
        "Đặt đèn Bunsen đang bật phía dưới để kích hoạt ngọn lửa xanh ngọc lục bảo 546 nm đặc trưng của nguyên tố Bo.",
        { targetEquipment: "beaker", requiredFormulas: ["B(OCH3)3"], minTemp_c: 52 },
        "Ngọn lửa màu xanh lục ngọc bích rực rỡ, uốn lượn mềm mại và không hề có muội đen!",
      ),
    ],
    "Vạch phát xạ phân tử BO₂* ở 546 nm là phép thử nhận biết kinh điển nhất của nguyên tố Bo.",
  ),
  experiment(
    "exp-real-c-dry-ice-snake",
    "Thực tế [C]: Đá khô CO₂(-78,5 °C) phun thác sương lạnh & Rắn Carbon",
    ["chem-dry-ice", "chem-h2o", "chem-c12h22o11", "chem-h2so4"],
    [
      step(
        1,
        "Thả Đá khô CO₂(s) vào nước ấm",
        "Rót 50 mL nước vào cốc thủy tinh và thả 5 g Đá khô CO₂ rắn để quan sát thác sương mù trắng nặng tràn mép rơi xuống bàn.",
        { targetEquipment: "beaker", requiredFormulas: ["H2O", "CO2"], minVolume_ml: 45 },
        "CO₂ rắn thăng hoa mạnh ngưng tụ hơi ẩm thành làn sương lạnh dày đặc nặng hơn không khí tràn xuống mặt bàn.",
      ),
    ],
    "Minh họa sự thăng hoa lạnh của Đá khô CO₂ (-78,5 °C) và có thể kết hợp chất chỉ thị vạn năng để xem cầu vồng đổi màu pH.",
  ),
  experiment(
    "exp-real-f-hf-etch",
    "Thực tế [F + Si]: Axit HF khắc mờ thủy tinh SiO₂ & Khí Flo F₂ làm cháy nước",
    ["chem-sio2", "chem-hf"],
    [
      step(
        1,
        "Cho cát thạch anh SiO₂ tác dụng với axit HF",
        "Đặt cốc thủy tinh, thêm 2 g bột SiO₂ và rót 25 mL axit HF để quan sát phản ứng khắc mờ thủy tinh (SiO₂ + 4HF → SiF₄↑ + 2H₂O).",
        { targetEquipment: "beaker", requiredFormulas: ["SiO2", "HF"], mustHaveGas: true },
        "Thành cốc thủy tinh chuyển mờ nhám đục vĩnh viễn kèm sương khí SiF₄ — lý do thực tế HF phải bảo quản trong chai nhựa PTFE!",
      ),
    ],
    "Liên kết Si–F cực bền giúp axit yếu HF ăn mòn thủy tinh mà ngay cả HCl hay H₂SO₄ đặc cũng không làm được.",
  ),
  experiment(
    "exp-real-ne-discharge",
    "Thực tế [Ne]: Khí hiếm Neon trơ hóa học & Ống phóng điện đỏ cam 640 nm",
    ["chem-ne"],
    [
      step(
        1,
        "Đặt Ống Phóng Điện Khí Neon (Ne) và bật công tắc Cao Áp (HV)",
        "Thêm 'Ống phóng điện Neon (Ne)' từ tab Dụng cụ và bấm nút HV trên đế ống để kích thích phát xạ plasma đỏ cam 640.2 nm.",
        { targetEquipment: "neon_tube" },
        "Neon hoàn toàn trơ hóa học (cấu hình bền 2s²2p⁶), nhưng phát ánh sáng đỏ cam rực rỡ đặc trưng dưới điện áp cao!",
      ),
    ],
    "Minh họa tính trơ tuyệt đối và phổ phát xạ nguyên tử 585–640 nm nổi tiếng của khí hiếm Neon.",
  ),
  experiment(
    "exp-real-mg-co2-burn",
    "Thực tế [Mg + C]: Dải Magie vẫn cháy rực trong CO₂ để lại tro MgO + muội đen C",
    ["chem-mg", "chem-co2"],
    [
      step(
        1,
        "Nạp Mg và CO₂ rồi đun mồi bằng đèn Bunsen",
        "Cho 1 g dải Mg và 2 g khí CO₂ vào cốc khô, đặt trên đèn Bunsen đang bật để đạt nhiệt độ mồi cháy.",
        { targetEquipment: "beaker", requiredFormulas: ["MgO", "C"], minTemp_c: 86 },
        "Dải Mg cháy trắng chói lòa ngay trong khí CO₂, khử CO₂ tạo tro trắng MgO lẫn muội than đen kịt C!",
      ),
    ],
    "Chứng minh nguyên tắc an toàn cháy nổ thực tế: TUYỆT ĐỐI không dùng bình khí CO₂ dập đám cháy kim loại mạnh như Mg.",
  ),
  experiment(
    "exp-real-al-thermite-i2",
    "Thực tế [Al]: Nhiệt Nhôm Thermite (Fe₂O₃ + 2Al, ~2500 °C) & Al + I₂ giọt nước",
    ["chem-al", "chem-fe2o3", "chem-i2", "chem-h2o"],
    [
      step(
        1,
        "Trộn hỗn hợp Nhiệt Nhôm (Fe₂O₃ + Al) và đốt mồi",
        "Đặt bát sứ hoặc cốc khô, thêm 4 g Fe₂O₃ + 2 g Al rồi gia nhiệt mồi bằng đèn Bunsen để kích hoạt phản ứng Thermite.",
        { targetEquipment: "beaker", requiredFormulas: ["Al2O3", "Fe"], minTemp_c: 90 },
        "Phản ứng bùng nổ ánh sáng vàng-trắng ~2500 °C, phun vòi tia lửa rực rỡ và tạo khối sắt nóng chảy trắng-cam!",
      ),
    ],
    "Nhôm có tính khử cực mạnh giải phóng -851.5 kJ/mol, đủ làm nóng chảy sắt (1538 °C) ứng dụng hàn đường ray.",
  ),
  experiment(
    "exp-real-si-garden-p-sun",
    "Thực tế [Si]: Vườn hóa học (Chemical Garden — Na₂SiO₃ + CuSO₄ / CoCl₂)",
    ["chem-na2sio3", "chem-cuso4", "chem-cocl2"],
    [
      step(
        1,
        "Rót dung dịch Thủy tinh lỏng Na₂SiO₃",
        "Rót 60 mL Na₂SiO₃ 1.5 M vào cốc thủy tinh 250 mL.",
        { targetEquipment: "beaker", requiredFormulas: ["Na2SiO3"], minVolume_ml: 50 },
        "Dung dịch thủy tinh lỏng có độ nhớt cao tạo điều kiện mọc các ống màng bán thấm đứng vững.",
      ),
      step(
        2,
        "Thả muối CuSO₄ hoặc CoCl₂ để mọc Vườn hóa học",
        "Thêm 10 mL CuSO₄ (mọc san hô xanh ngọc) hoặc CoCl₂ (mọc chồi xanh tím coban) vào cốc thủy tinh lỏng.",
        { targetEquipment: "beaker", mustHavePrecipitate: true },
        "Áp suất thẩm thấu liên tục phá đỉnh màng silicat, đẩy các cột san hô hóa học nhiều màu vươn thẳng lên trên!",
      ),
    ],
    "Hiện tượng thẩm thấu ngược và kết tủa màng bán thấm kinh điển của nguyên tố Silic (Na₂SiO₃).",
  ),
  experiment(
    "exp-real-p-sun-smoke",
    "Thực tế [P]: Photpho đỏ & Photpho trắng P₄ cháy sáng như mặt trời + Khói trắng P₄O₁₀",
    ["chem-p", "chem-p4", "chem-o2"],
    [
      step(
        1,
        "Đốt Photpho đỏ (P) trong khí O₂ hoặc thả Photpho trắng (P₄)",
        "Cho 0.5 g Photpho đỏ P + 1 g O₂ vào cốc khô rồi đun nóng bằng đèn Bunsen (hoặc thả P₄ khô tự bốc cháy) để quan sát mặt trời sáng trắng vàng cùng cột khói trắng dày P₄O₁₀!",
        { targetEquipment: "beaker", requiredFormulas: ["P2O5"], minTemp_c: 85 },
        "Photpho cháy tỏa sáng trắng-vàng rực rỡ như mặt trời thu nhỏ và phun ngập bình đám khói trắng dày đặc như tuyết P₄O₁₀!",
      ),
    ],
    "Photpho trắng P₄ có cấu trúc tứ diện sức căng lớn nên tự phát quang xanh lục và tự bốc cháy; Photpho đỏ P bền hơn và chỉ cháy khi đun nóng.",
  ),
];
