export interface RescueOption {
  id: string;
  label: string;
  outcomeType: 'safe' | 'warning' | 'danger';
  outcomeTitle: string;
  outcomeDetail: string;
  scientificNote: string;
  scoreDelta: number;
}

export interface RescueScenario {
  id: string;
  stageNumber: number;
  title: string;
  subtitle: string;
  hazardTag: string;
  severity: 'Cao' | 'Rất cao' | 'Khẩn cấp';
  visualTheme: 'fire' | 'acid' | 'mercury' | 'gas' | 'metal' | 'eye';
  situation: string;
  options: RescueOption[];
  correctOrderSteps: string[];
  keyTakeaway: string;
}

const uiText = (v: string) => v;

export const LAB_RESCUE_SCENARIOS: RescueScenario[] = [
  {
    id: 'alcohol-lamp-fire',
    stageNumber: 1,
    title: 'Đèn cồn bị đổ và bốc cháy trên bàn',
    subtitle: 'Cháy chất lỏng dễ bay hơi (ethanol)',
    hazardTag: 'Hỏa hoạn loại B',
    severity: 'Cao',
    visualTheme: 'fire',
    situation: uiText(
      'Trong lúc đun nóng ống nghiệm, một bạn sơ ý làm đổ đèn cồn. Ngọn lửa xanh-vàng lan nhanh trên mặt bàn thí nghiệm gần các chai hóa chất.'
    ),
    options: [
      {
        id: 'water',
        label: uiText('Hắt ngay một cốc nước lớn vào đám cháy để dập lửa'),
        outcomeType: 'danger',
        outcomeTitle: 'Nguy hiểm! Lửa lan rộng khắp bàn',
        outcomeDetail: uiText(
          'Ethanol tan vô hạn trong nước và nhẹ hơn nước, khiến cồn cháy loang rộng ra diện tích lớn hơn và có thể bắn vào quần áo.'
        ),
        scientificNote: 'Cồn (C₂H₅OH) có khối lượng riêng ~0,79 g/cm³ < 1 g/cm³ và hòa tan trong nước nên dùng nước thường làm cháy lan.',
        scoreDelta: -25,
      },
      {
        id: 'blow',
        label: 'Thổi mạnh trực tiếp vào ngọn lửa để dập tắt',
        outcomeType: 'danger',
        outcomeTitle: 'Nguy hiểm! Lửa tạt ngược vào mặt',
        outcomeDetail:
          'Luồng khí thổi cung cấp thêm oxygen và đẩy hơi cồn đang cháy bùng mạnh về phía người đối diện.',
        scientificNote: 'Cung cấp thêm O₂ làm tốc độ phản ứng cháy C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O tăng đột ngột.',
        scoreDelta: -20,
      },
      {
        id: 'blanket',
        label: 'Phủ nhanh khăn ướt / chăn chống cháy hoặc rắc cát lên đám cháy',
        outcomeType: 'safe',
        outcomeTitle: 'Xử lý chuẩn xác! Đám cháy được dập tắt an toàn',
        outcomeDetail:
          'Khăn ướt hoặc cát cô lập hoàn toàn hơi ethanol khỏi oxygen trong không khí, ngọn lửa tắt ngay lập tức.',
        scientificNote: 'Nguyên tắc dập cháy chất lỏng: cách li nhiên liệu với chất oxi hóa (O₂) và hạ nhiệt độ vùng cháy.',
        scoreDelta: 25,
      },
    ],
    correctOrderSteps: [
      'Báo động giáo viên và lùi các chai dung môi dễ cháy ra xa',
      'Phủ kín vùng cháy bằng khăn ướt, chăn chống cháy hoặc cát',
      'Kiểm tra lại khi ngọn lửa tắt hoàn toàn, không mở nắp đèn cồn khi còn nóng',
    ],
    keyTakeaway: 'Tuyệt đối không dùng nước hoặc thổi miệng để dập cháy đèn cồn; luôn dùng nắp đậy, khăn ướt, cát hoặc bình CO₂.',
  },
  {
    id: 'dilute-h2so4',
    stageNumber: 2,
    title: 'Pha loãng sulfuric acid (H₂SO₄) đặc',
    subtitle: 'Quy tắc an toàn cơ bản nhất trong phòng Lab',
    hazardTag: 'Bỏng nhiệt & ăn mòn',
    severity: 'Rất cao',
    visualTheme: 'acid',
    situation:
      'Bạn cần pha loãng 20 mL dung dịch H₂SO₄ đặc 98% thành dung dịch loãng để làm thí nghiệm với kim loại.',
    options: [
      {
        id: 'water-into-acid',
        label: 'Rót nhanh nước cất vào cốc đang chứa sẵn H₂SO₄ đặc',
        outcomeType: 'danger',
        outcomeTitle: 'Bắn acid cực kỳ nguy hiểm!',
        outcomeDetail:
          'Nước nhẹ hơn H₂SO₄ đặc nên nổi trên bề mặt, sôi đột ngột tại lớp tiếp xúc và làm bắn các giọt acid đặc nóng bỏng ra xung quanh.',
        scientificNote: 'Quá trình hydrate hóa H₂SO₄ tỏa nhiệt rất lớn; D(H₂SO₄ 98%) ≈ 1,84 g/cm³ > D(H₂O) = 1,00 g/cm³.',
        scoreDelta: -30,
      },
      {
        id: 'acid-into-water',
        label: 'Rót từ từ H₂SO₄ đặc dọc theo đũa thủy tinh vào cốc chứa sẵn nước lạnh, khuấy nhẹ',
        outcomeType: 'safe',
        outcomeTitle: 'Thao tác chuẩn mực! Nhiệt lượng tản đều an toàn',
        outcomeDetail:
          'Acid đặc nặng hơn chìm dần xuống dưới và phân tán đều trong lượng nước lớn, nhiệt tỏa ra được hấp thụ dần không gây sôi bắn.',
        scientificNote: 'Quy tắc vàng: "Luôn rót acid vào nước, tuyệt đối không làm ngược lại".',
        scoreDelta: 25,
      },
      {
        id: 'mix-in-closed-bottle',
        label: 'Đổ chung vào bình nút kín rồi lắc thật mạnh cho tan nhanh',
        outcomeType: 'danger',
        outcomeTitle: 'Áp suất tăng đột ngột trong bình kín!',
        outcomeDetail:
          'Nhiệt tỏa ra làm giãn nở không khí và hơi nước trong bình kín, có thể bật nút hoặc vỡ bình thủy tinh.',
        scientificNote: 'Pha loãng acid tỏa nhiệt phải dùng cốc thủy tinh chịu nhiệt hở miệng (beaker), tuyệt đối không đậy kín.',
        scoreDelta: -25,
      },
    ],
    correctOrderSteps: [
      'Đeo kính bảo hộ, găng tay kháng hóa chất và chuẩn bị cốc thủy tinh chịu nhiệt có sẵn nước cất',
      'Rót từ từ H₂SO₄ đặc chảy men theo thành cốc hoặc đũa thủy tinh vào nước',
      'Khuấy nhẹ đều tay bằng đũa thủy tinh và để nguội trước khi chuyển sang chai chứa',
    ],
    keyTakeaway: 'Ghi nhớ quy tắc "Acid vào Nước": rót chậm H₂SO₄ đặc vào nước lạnh kèm khuấy nhẹ trong cốc chịu nhiệt.',
  },
  {
    id: 'acid-skin-spill',
    stageNumber: 3,
    title: 'Acid đặc bắn vào mu bàn tay',
    subtitle: 'Sơ cứu bỏng hóa chất khẩn cấp',
    hazardTag: 'Sơ cứu bỏng acid',
    severity: 'Khẩn cấp',
    visualTheme: 'acid',
    situation:
      'Một giọt H₂SO₄ đặc bắn vào mu bàn tay bạn. Vùng da bắt đầu nóng rát ngay lập tức.',
    options: [
      {
        id: 'flush-water-then-nahco3',
        label: 'Xả ngay dưới vòi nước sạch chảy nhẹ liên tục 15–20 phút, sau đó rửa nhẹ bằng dung dịch NaHCO₃ loãng 2% và báo giáo viên',
        outcomeType: 'safe',
        outcomeTitle: 'Sơ cứu kịp thời! Giảm tối đa tổn thương mô',
        outcomeDetail:
          'Dòng nước chảy liên tục cuốn trôi nhanh lượng acid dư và làm mát vùng da, sau đó dung dịch NaHCO₃ loãng giúp trung hòa phần dấu vết còn sót.',
        scientificNote: 'Rửa nước nhiều ngay lập tức pha loãng cực nhanh nồng độ H⁺ và tản nhiệt; NaHCO₃ là muối trung hòa dịu nhẹ, không gây bỏng kiềm.',
        scoreDelta: 25,
      },
      {
        id: 'use-naoh',
        label: 'Đổ ngay dung dịch NaOH để trung hòa acid thật nhanh',
        outcomeType: 'danger',
        outcomeTitle: 'Bỏng kép nặng hơn do phản ứng tỏa nhiệt và kiềm mạnh!',
        outcomeDetail:
          'NaOH là base mạnh gây bỏng ăn mòn sâu, đồng thời phản ứng trung hòa H₂SO₄ + 2NaOH tỏa nhiệt mạnh ngay trên vết thương.',
        scientificNote: 'Tuyệt đối không dùng base mạnh (NaOH, KOH) lên da để trung hòa acid.',
        scoreDelta: -30,
      },
      {
        id: 'wipe-tissue',
        label: 'Lấy khăn giấy khô lau qua rồi tiếp tục làm thí nghiệm',
        outcomeType: 'warning',
        outcomeTitle: 'Chưa an toàn! Acid vẫn tiếp tục ăn mòn da',
        outcomeDetail:
          'Khăn giấy không loại bỏ hết acid thấm vào biểu bì và có thể làm loang acid sang vùng da lành.',
        scientificNote: 'Với H₂SO₄ đặc có thể thấm nhanh lớp dày bằng khăn sạch trong 1 giây rồi lập tức xả vòi nước chảy mạnh liên tục ≥15 phút.',
        scoreDelta: -15,
      },
    ],
    correctOrderSteps: [
      'Đưa ngay vùng da bị dính acid dưới vòi nước sạch chảy liên tục ít nhất 15 phút',
      'Rửa lại nhẹ nhàng bằng dung dịch NaHCO₃ loãng (khoảng 2%) rồi xả lại nước sạch',
      'Báo giáo viên và đưa đến phòng y tế kiểm tra vết bỏng',
    ],
    keyTakeaway: 'Sơ cứu bỏng hóa chất luôn ưu tiên xả nước sạch liên tục 15–20 phút trước tiên; không dùng base mạnh để trung hòa trên da.',
  },
  {
    id: 'broken-mercury-thermometer',
    stageNumber: 4,
    title: 'Vỡ nhiệt kế chứa thủy ngân (Mercury)',
    subtitle: 'Xử lý kim loại nặng bay hơi độc',
    hazardTag: 'Độc tố kim loại nặng',
    severity: 'Rất cao',
    visualTheme: 'mercury',
    situation:
      'Một nhiệt kế thủy ngân rơi xuống sàn gạch vỡ tan, nhiều giọt bạc nhỏ li ti (Hg) lăn ra các kẽ bàn.',
    options: [
      {
        id: 'vacuum',
        label: 'Dùng máy hút bụi hoặc chổi quét mạnh để gom nhanh các giọt Hg',
        outcomeType: 'danger',
        outcomeTitle: 'Cực kỳ nguy hiểm! Hơi thủy ngân phát tán khắp phòng',
        outcomeDetail:
          'Máy hút bụi làm nóng và phun hơi Hg độc ra không khí, còn chổi quét làm các giọt Hg vỡ thành hàng nghìn hạt siêu nhỏ tăng diện tích bay hơi.',
        scientificNote: 'Hg bay hơi ngay ở nhiệt độ phòng; hít phải hơi Hg gây tổn thương hệ thần kinh và thận.',
        scoreDelta: -30,
      },
      {
        id: 'sulfur-powder',
        label: 'Mở cửa thông gió, không bước lên giọt Hg, đeo găng tay và rắc bột sulfur (S) lên các giọt thủy ngân để chuyển thành HgS rắn',
        outcomeType: 'safe',
        outcomeTitle: 'Xử lý chuẩn hóa học! Khóa chặt hơi thủy ngân độc',
        outcomeDetail:
          'Bột lưu huỳnh phản ứng trực tiếp với Hg ngay ở nhiệt độ thường tạo chất rắn HgS không bay hơi, dễ thu gom vào lọ kín.',
        scientificNote: 'Phản ứng khử độc kinh điển: Hg(l) + S(r) → HgS(r) xảy ra ngay ở nhiệt độ phòng.',
        scoreDelta: 25,
      },
      {
        id: 'bare-hands',
        label: 'Dùng tay trần nhặt các giọt bạc cho vào sọt rác thường',
        outcomeType: 'danger',
        outcomeTitle: 'Nhiễm độc qua da và ô nhiễm môi trường!',
        outcomeDetail:
          'Không bao giờ chạm tay trần vào thủy ngân và không thải vào rác sinh hoạt hay bồn rửa.',
        scientificNote: 'Chất thải chứa Hg/HgS phải được đóng kín dán nhãn chất thải nguy hại hóa học.',
        scoreDelta: -25,
      },
    ],
    correctOrderSteps: [
      'Báo giáo viên, tắt điều hòa/quạt thổi thẳng và mở cửa sổ thông gió tự nhiên',
      'Đeo găng tay, rắc bột sulfur (S) phủ kín các giọt Hg rồi dùng bìa cứng gom vào lọ có nắp kín',
      'Bàn giao lọ chứa cho giáo viên xử lý theo quy định rác thải nguy hại hóa học',
    ],
    keyTakeaway: 'Vỡ nhiệt kế thủy ngân: tuyệt đối không dùng máy hút bụi hay tay trần; dùng bột sulfur (S) tạo HgS rắn (Hg + S → HgS).',
  },
  {
    id: 'sodium-water-fire',
    stageNumber: 5,
    title: 'Mẫu kim loại Sodium (Na) bốc cháy trên đĩa',
    subtitle: 'Cháy kim loại kiềm hoạt động mạnh (Loại D)',
    hazardTag: 'Hỏa hoạn kim loại kiềm',
    severity: 'Khẩn cấp',
    visualTheme: 'metal',
    situation:
      'Một mẩu Sodium (Na) để ngoài không khí ẩm dính giọt nước và bốc cháy phát tia lửa vàng rực trên khay sứ.',
    options: [
      {
        id: 'pour-water',
        label: 'Đổ nước vào khay để làm nguội kim loại Sodium',
        outcomeType: 'danger',
        outcomeTitle: 'Nổ khí Hydrogen (H₂)! Rất nguy hiểm',
        outcomeDetail:
          'Sodium phản ứng mãnh liệt với nước tạo khí H₂ dễ nổ và dung dịch NaOH ăn mòn bắn tung tóe.',
        scientificNote: '2Na + 2H₂O → 2NaOH + H₂↑ (tỏa nhiệt mạnh làm bùng cháy hỗn hợp H₂ + O₂).',
        scoreDelta: -30,
      },
      {
        id: 'co2-extinguisher',
        label: 'Xịt bình chữa cháy khí CO₂ trực tiếp vào mẩu Sodium đang cháy',
        outcomeType: 'danger',
        outcomeTitle: 'Không hiệu quả và cháy mạnh hơn!',
        outcomeDetail:
          'Kim loại kiềm nóng đỏ vẫn phản ứng với CO₂ và luồng khí nén làm bắn các mảnh Na đang cháy ra xung quanh.',
        scientificNote: 'Kim loại hoạt động mạnh (Na, K, Mg) có thể khử CO₂ ở nhiệt độ cao; không dùng bình CO₂ hay nước.',
        scoreDelta: -20,
      },
      {
        id: 'dry-sand',
        label: 'Phủ kín mẩu Sodium đang cháy bằng cát khô (hoặc bột chữa cháy chuyên dụng lớp D)',
        outcomeType: 'safe',
        outcomeTitle: 'Chuẩn xác tuyệt đối! Dập lửa kim loại kiềm an toàn',
        outcomeDetail:
          'Cát khô (SiO₂) trơ với Na ở nhiệt độ này, ngăn hoàn toàn không khí và hơi ẩm tiếp xúc với kim loại.',
        scientificNote: 'Dập cháy kim loại kiềm (Na, K) chỉ dùng cát khô, muối ăn khô hoặc bột chữa cháy loại D.',
        scoreDelta: 25,
      },
    ],
    correctOrderSteps: [
      'Giữ khoảng cách an toàn, che chắn mắt bằng kính bảo hộ',
      'Xúc cát khô đổ phủ kín hoàn toàn mẩu kim loại kiềm đang cháy',
      'Chờ nguội hẳn rồi để giáo viên xử lý phần kim loại dư bằng ethanol an toàn trong tủ hút',
    ],
    keyTakeaway: 'Kim loại kiềm (Na, K) cháy: TUYỆT ĐỐI không dùng nước hoặc bình CO₂; luôn phủ bằng cát khô.',
  },
  {
    id: 'chlorine-bleach-acid',
    stageNumber: 6,
    title: 'Trộn nhầm nước tẩy Javel (NaClO) với dung dịch HCl',
    subtitle: 'Rò rỉ khí độc Chlorine (Cl₂) trong phòng',
    hazardTag: 'Khí độc kích ứng hô hấp',
    severity: 'Khẩn cấp',
    visualTheme: 'gas',
    situation:
      'Một bạn định rửa cốc dính cặn bằng nước tẩy Javel rồi đổ thêm dung dịch HCl vào chung. Khí màu vàng lục mùi hắc xộc lên dữ dội!',
    options: [
      {
        id: 'smell-close',
        label: 'Cúi sát miệng cốc ngửi kỹ xem có đúng là khí Chlorine không',
        outcomeType: 'danger',
        outcomeTitle: 'Ngạt và tổn thương đường hô hấp cấp!',
        outcomeDetail:
          'Khí Cl₂ phản ứng với ẩm trong niêm mạc phổi tạo HCl và HClO gây bỏng rát phế quản cực kỳ nguy hiểm.',
        scientificNote: 'Quy tắc phòng lab: không bao giờ đưa mũi trực tiếp lên miệng bình hóa chất.',
        scoreDelta: -30,
      },
      {
        id: 'evacuate-ventilate',
        label: 'Nín thở, đặt cốc vào tủ hút (fume hood) hoặc mở tung cửa thông gió, sơ tán mọi người ra hành lang thoáng khí và báo giáo viên',
        outcomeType: 'safe',
        outcomeTitle: 'Quyết định bảo vệ cả lớp! Ngăn chặn ngộ độc khí Cl₂',
        outcomeDetail:
          'Sơ tán nhanh khỏi vùng khí nặng (Cl₂ nặng gấp ~2,45 lần không khí) và thông gió mạnh giúp nồng độ khí độc giảm nhanh xuống mức an toàn.',
        scientificNote: 'NaClO + 2HCl → NaCl + Cl₂↑ + H₂O. Đây là cặp hóa chất kỵ nhau hàng đầu cả trong phòng lab lẫn tẩy rửa gia đình.',
        scoreDelta: 25,
      },
      {
        id: 'add-ammonia',
        label: 'Đổ thêm dung dịch ammonia (NH₃) vào để trung hòa acid HCl',
        outcomeType: 'danger',
        outcomeTitle: 'Phản ứng phụ tạo khí chloramine độc hại hơn!',
        outcomeDetail:
          'Trộn thuốc tẩy chứa hypochlorite với ammonia sinh ra khí chloramine (NH₂Cl) gây độc hô hấp mạnh.',
        scientificNote: 'Không bao giờ đổ thêm hóa chất lạ vào hỗn hợp đang sinh khí độc khi chưa có hướng dẫn chuyên môn.',
        scoreDelta: -25,
      },
    ],
    correctOrderSteps: [
      'Ngừng ngay việc đổ thêm hóa chất, che mũi miệng bằng khăn ẩm và tránh hít sâu',
      'Bật tủ hút khí độc (nếu đang ở trong tủ hút) hoặc mở rộng toàn bộ cửa sổ, sơ tán lớp ra khu vực thoáng khí',
      'Báo giáo viên xử lý dung dịch dư bằng dung dịch Na₂S₂O₃ hoặc kiềm loãng trong điều kiện bảo hộ',
    ],
    keyTakeaway: 'Không bao giờ trộn nước tẩy Javel (NaClO) với acid (HCl, chất tẩy bồn cầu) hay ammonia vì sinh khí độc Cl₂ / chloramine.',
  },
  {
    id: 'naoh-eye-splash',
    stageNumber: 7,
    title: 'Dung dịch NaOH loãng bắn vào mắt',
    subtitle: 'Khẩn cấp nhãn khoa trong phòng thí nghiệm',
    hazardTag: 'Tổn thương giác mạc',
    severity: 'Khẩn cấp',
    visualTheme: 'eye',
    situation:
      'Một bạn quên đeo kính bảo hộ khi chuẩn độ và bị một giọt dung dịch NaOH bắn vào mắt phải. Mắt cay xè và mờ nhanh.',
    options: [
      {
        id: 'rub-eye',
        label: 'Dụi mắt thật kỹ rồi nhỏ vài giọt dung dịch giấm ăn (CH₃COOH) để trung hòa kiềm',
        outcomeType: 'danger',
        outcomeTitle: 'Nguy cơ tổn thương giác mạc vĩnh viễn!',
        outcomeDetail:
          'Dụi mắt làm trầy xước giác mạc và đẩy kiềm thấm sâu hơn; nhỏ acid vào mắt gây thêm bỏng nhiệt và kích ứng hóa học.',
        scientificNote: 'Bỏng kiềm (OH⁻) gây hoại tử hóa lỏng thấm rất sâu; tuyệt đối không nhỏ bất kỳ hóa chất trung hòa nào vào mắt.',
        scoreDelta: -30,
      },
      {
        id: 'eyewash-15min',
        label: 'Đưa ngay đến vòi rửa mắt khẩn cấp, giữ mở mí mắt và xả nước sạch liên tục tối thiểu 15–20 phút trong khi gọi y tế',
        outcomeType: 'safe',
        outcomeTitle: 'Cứu thị lực thành công! Đúng quy trình y khoa chuẩn quốc tế',
        outcomeDetail:
          'Xả nước sạch liên tục với áp lực dịu giúp pha loãng và cuốn trôi hoàn toàn ion OH⁻ trước khi kịp phá hủy sâu mô giác mạc.',
        scientificNote: '10 giây đầu tiên là thời gian vàng khi hóa chất bắn vào mắt; luôn đeo kính bảo hộ trước khi mở nắp chai hóa chất.',
        scoreDelta: 25,
      },
      {
        id: 'wait-tears',
        label: 'Nhắm chặt mắt ngồi nghỉ để nước mắt tự đẩy hóa chất ra ngoài',
        outcomeType: 'danger',
        outcomeTitle: 'Quá chậm! Kiềm vẫn tiếp tục phá hủy giác mạc',
        outcomeDetail:
          'Lượng nước mắt quá nhỏ không đủ pha loãng dung dịch kiềm, giữ nhắm mắt còn giam hóa chất tiếp xúc lâu hơn.',
        scientificNote: 'Phải giữ mí mắt mở dưới dòng nước rửa mắt chuyên dụng hoặc nước sạch chảy liên tục.',
        scoreDelta: -25,
      },
    ],
    correctOrderSteps: [
      'Đưa ngay nạn nhân tới trạm rửa mắt (eyewash station) hoặc vòi nước sạch gần nhất',
      'Dùng tay sạch giữ mở nhẹ mí mắt, đảo tròng mắt dưới dòng nước chảy nhẹ liên tục ít nhất 15–20 phút',
      'Chuyển ngay đến cơ sở y tế chuyên khoa mắt kể cả khi cảm giác rát đã giảm',
    ],
    keyTakeaway: 'Kính bảo hộ là bắt buộc 100% trong phòng lab. Nếu dính hóa chất vào mắt: xả nước sạch liên tục ≥15 phút và đi cấp cứu mắt ngay.',
  },
  {
    id: 'unlabeled-bottle-smell',
    stageNumber: 8,
    title: 'Phát hiện chai hóa chất mất nhãn đang bốc khói trắng',
    subtitle: 'Nhận diện nguy cơ & quy trình ứng phó hóa chất lạ',
    hazardTag: 'Hóa chất không rõ nguồn gốc',
    severity: 'Cao',
    visualTheme: 'gas',
    situation:
      'Trên kệ thí nghiệm có một chai thủy tinh mất nhãn, chất lỏng không màu bên trong đang bốc khói trắng nhẹ khi hở nắp (nghi là HCl đặc hoặc NH₃ đặc).',
    options: [
      {
        id: 'taste-or-direct-smell',
        label: 'Mở rộng nắp, đưa mũi sát miệng chai ngửi sâu hoặc nhỏ thử lên tay để đoán chất',
        outcomeType: 'danger',
        outcomeTitle: 'Vi phạm nghiêm trọng quy tắc an toàn!',
        outcomeDetail:
          'Hơi acid đặc hoặc ammonia đặc nồng độ cao có thể gây bỏng niêm mạc mũi, phổi và da tức thì.',
        scientificNote: 'Không bao giờ nếm hóa chất hay hít trực tiếp khí thoát ra từ miệng bình.',
        scoreDelta: -25,
      },
      {
        id: 'secure-fume-hood',
        label: 'Không tự ý pha trộn; đeo bảo hộ, đặt chai vào tủ hút, đậy kín nắp đúng loại, dán nhãn "CHƯA XÁC ĐỊNH" và báo giáo viên kiểm tra bằng giấy quỳ ẩm',
        outcomeType: 'safe',
        outcomeTitle: 'Xử lý chuyên nghiệp chuẩn phòng thí nghiệm!',
        outcomeDetail:
          'Kiểm tra hơi khí gián tiếp bằng giấy quỳ tím ẩm (HCl làm hóa đỏ, NH₃ làm hóa xanh) dưới sự giám sát của giáo viên trong tủ hút vừa chính xác vừa an toàn tuyệt đối.',
        scientificNote: 'Mọi chai lọ hóa chất phải có nhãn rõ tên IUPAC, công thức, nồng độ và biểu tượng cảnh báo GHS.',
        scoreDelta: 25,
      },
      {
        id: 'pour-sink',
        label: 'Đổ hết chất lỏng xuống bồn rửa cho sạch bàn',
        outcomeType: 'danger',
        outcomeTitle: 'Nguy cơ ăn mòn đường ống và tạo khí độc trong cống!',
        outcomeDetail:
          'Đổ hóa chất không rõ loại xuống cống có thể phản ứng với chất tẩy rửa tồn dư trong ống thoát nước gây nổ nhiệt hoặc sinh khí độc.',
        scientificNote: 'Hóa chất không rõ nguồn gốc phải được giáo viên thu gom và trung hòa đúng quy trình.',
        scoreDelta: -20,
      },
    ],
    correctOrderSteps: [
      'Giữ nguyên hiện trạng, không chạm tay trần và không trộn thêm chất khác',
      'Đeo găng tay/kính bảo hộ, chuyển chai vào khu vực tủ hút và dán nhãn cảnh báo tạm thời',
      'Báo giáo viên tiến hành nhận biết gián tiếp (như giấy quỳ tím ẩm) và dán lại nhãn chuẩn GHS',
    ],
    keyTakeaway: 'Gặp hóa chất mất nhãn: không ngửi trực tiếp, không tự đổ bồn rửa — cô lập trong tủ hút và báo giáo viên kiểm tra an toàn.',
  },
];
