import type { RescueHazardKind, RescueMissionDef, RescueToolId } from './rescue3dTypes';

export interface WrongToolOutcome {
  title: string;
  detail: string;
  equation?: string;
  integrityPenalty: number;
  scorePenalty: number;
  flare: boolean;
}

/** Scientific consequence engine when a player applies an incorrect tool to a 3D lab hazard. */
export function evaluateWrongTool(
  hazardKind: RescueHazardKind,
  toolId: RescueToolId | 'direct'
): WrongToolOutcome {
  if (hazardKind === 'ethanol_fire') {
    if (toolId === 'water_bucket') {
      return {
        title: 'NGUY HIỂM! Lửa Ethanol bùng lan rộng!',
        detail:
          'Ethanol nhẹ hơn nước (D ≈ 0,79 g/cm³) và tan vô hạn trong nước, nên tạt nước làm cồn đang cháy loang rộng khắp bàn thực hành!',
        equation: 'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O (tỏa nhiệt mạnh)',
        integrityPenalty: 18,
        scorePenalty: 25,
        flare: true,
      };
    }
    if (toolId === 'sulfur') {
      return {
        title: 'SAI NGUY HIỂM! Lưu huỳnh bốc cháy sinh khí SO₂ độc!',
        detail: 'Rắc lưu huỳnh vào lửa khiến S cháy xanh tạo khí SO₂ mùi hắc gây ngạt đường hô hấp.',
        equation: 'S + O₂ → SO₂↑ (khí độc)',
        integrityPenalty: 15,
        scorePenalty: 20,
        flare: true,
      };
    }
    return {
      title: 'Dụng cụ chưa phù hợp cho cháy cồn Loại B',
      detail: 'Hãy tới Tường An Toàn phía Tây lấy Bình CO₂, Chăn chữa cháy hoặc Xô Cát Khô để cô lập O₂.',
      integrityPenalty: 6,
      scorePenalty: 10,
      flare: false,
    };
  }

  if (hazardKind === 'sodium_fire') {
    if (toolId === 'water_bucket') {
      return {
        title: 'BÙNG NỔ KHÍ HYDROGEN (H₂)!',
        detail:
          'Kim loại kiềm Natri (Na) phản ứng mãnh liệt với nước giải phóng khí H₂ bốc nổ và bắn dung dịch kiềm đặc NaOH nóng bỏng!',
        equation: '2Na + 2H₂O → 2NaOH + H₂↑ + Q (gây nổ!)',
        integrityPenalty: 24,
        scorePenalty: 30,
        flare: true,
      };
    }
    if (toolId === 'co2') {
      return {
        title: 'CẤM DÙNG BÌNH CO₂ CHO CHÁY KIM LOẠI KIỀM!',
        detail:
          'Ở nhiệt độ cao, kim loại hoạt động mạnh (Na, K, Mg) vẫn khử được CO₂ tiếp tục cháy và luồng khí mạnh làm văng mảnh Na nóng đỏ!',
        equation: '4Na + 3CO₂ → 2Na₂CO₃ + C (tiếp tục cháy!)',
        integrityPenalty: 16,
        scorePenalty: 20,
        flare: true,
      };
    }
    return {
      title: 'Cháy kim loại kiềm (Loại D) bắt buộc dùng Cát Khô SiO₂!',
      detail: 'Chạy sang Tường An Toàn phía Tây lấy Xô Cát Khô (SiO₂ trơ) xúc phủ kín chậu Natri đang cháy.',
      integrityPenalty: 8,
      scorePenalty: 12,
      flare: false,
    };
  }

  if (hazardKind === 'acid_spill') {
    if (toolId === 'water_bucket') {
      return {
        title: 'BẮN AXIT ĐẶC SÔI CỤC BỘ!',
        detail:
          'Dội nước trực tiếp vào vũng H₂SO₄ đặc 98% gây tỏa nhiệt hydrat hóa dữ dội làm sôi cục bộ và bắn tia axit ăn mòn!',
        equation: 'H₂SO₄(đặc) + nH₂O → H₂SO₄·nH₂O + Q (sôi bắn!)',
        integrityPenalty: 18,
        scorePenalty: 25,
        flare: true,
      };
    }
    return {
      title: 'Cần Bộ Spill Kit (NaHCO₃) để trung hòa Axit!',
      detail: 'Lấy Bộ Xử Lý Tràn (Spill Kit) ở góc Tây Nam để rắc bột NaHCO₃ trung hòa êm dịu vũng H₂SO₄.',
      integrityPenalty: 6,
      scorePenalty: 10,
      flare: false,
    };
  }

  if (hazardKind === 'mercury_spill') {
    if (toolId === 'water_bucket' || toolId === 'co2') {
      return {
        title: 'Cảnh báo! Thủy ngân bị thổi vỡ thành hàng nghìn hạt vi mô!',
        detail: 'Xịt khí nén hay dội nước làm giọt Hg phân tán vào khe gạch, tăng diện tích bay hơi độc thần kinh.',
        equation: 'Hg(l) ⇌ Hg(g) (hơi độc thần kinh ở nhiệt độ phòng)',
        integrityPenalty: 14,
        scorePenalty: 20,
        flare: true,
      };
    }
    return {
      title: 'Cần Lọ Bột Lưu Huỳnh (S₈) trên Bàn Giảng Viên (phía Bắc)!',
      detail: 'Lấy Lọ Bột Lưu Huỳnh màu vàng trên Bàn Giảng Viên rắc phủ lên giọt Hg để khóa thành HgS rắn.',
      equation: 'Hg(l) + S(r) → HgS(r)',
      integrityPenalty: 6,
      scorePenalty: 10,
      flare: false,
    };
  }

  if (hazardKind === 'chlorine_leak') {
    return {
      title: 'Hạ kính Tủ Hút Khí Độc ngay!',
      detail: 'Tiếp cận Tủ Hút ở tường phía Đông và nhấn [E] để kéo cửa kính Sash xuống vạch an toàn (< 45 cm) & bật hút gió cưỡng bức.',
      equation: 'NaClO + 2HCl → NaCl + Cl₂↑ + H₂O',
      integrityPenalty: 6,
      scorePenalty: 10,
      flare: false,
    };
  }

  if (hazardKind === 'gas_valve_open') {
    return {
      title: 'Khóa trực tiếp [E] Van Khí Gas Tổng!',
      detail: 'Tiếp cận cụm Van Gas ở đầu Bàn 2 (Đông Bắc) và nhấn [E] để xoay tay van vuông góc khóa nguồn khí đốt.',
      integrityPenalty: 4,
      scorePenalty: 5,
      flare: false,
    };
  }

  return {
    title: 'Kích hoạt trực tiếp [E] Bồn Rửa Mắt Khẩn Cấp!',
    detail: 'Chạy tới Trạm Tắm & Rửa Mắt Khẩn Cấp ở góc Tây Bắc nhấn [E] đẩy cần PUSH xả nước sạch liên tục.',
    integrityPenalty: 4,
    scorePenalty: 5,
    flare: false,
  };
}

export const RESCUE_MISSIONS: RescueMissionDef[] = [
  {
    id: 'mission_1_ethanol_fire',
    number: 1,
    title: 'Đèn Cồn Đổ Bốc Cháy',
    subtitle: 'Hỏa hoạn chất lỏng dễ bay hơi · Bàn 1 (Tây Bắc)',
    badge: 'Loại B · Ethanol',
    difficulty: 'Cơ bản',
    timeLimitSec: 100,
    briefing:
      'Một đèn cồn vừa bị gạt đổ trên Bàn 1 (Tây Bắc) khiến cồn Ethanol loang cháy cạnh giá ống nghiệm! Ở góc nhìn thứ nhất, hãy ghé Tủ Bảo Hộ PPE phía sau lưng (khuyến nghị), lấy Bình CO₂ hoặc Chăn chữa cháy ở Tường An Toàn bên trái và quét vào gốc lửa.',
    scientificPrinciple:
      'Ethanol (C₂H₅OH) nhẹ hơn nước (0,79 g/cm³) và tan vô hạn trong nước. Dập cháy Ethanol phải cách ly O₂ bằng Bình CO₂ (kỹ thuật P.A.S.S quét vào gốc lửa), Chăn chữa cháy hoặc Cát khô — TUYỆT ĐỐI không tạt nước.',
    keyTakeaway: 'Cháy cồn Ethanol: dùng Bình CO₂ / Chăn chữa cháy / Cát khô quét vào gốc lửa — cấm dội nước.',
    spawnPos: [0.0, 5.4],
    spawnYaw: 0,
    hazards: [
      {
        id: 'h_ethanol_a',
        kind: 'ethanol_fire',
        title: 'Đám cháy đèn cồn Ethanol (Bàn 1 Tây Bắc)',
        shortLabel: 'Cháy cồn Bàn 1',
        zoneLabel: 'Bàn 1 · Phân Tích (Tây Bắc)',
        position: [-3.85, 0.902, -1.95],
        interactPos: [-4.2, -1.0],
        acceptedTools: ['blanket', 'co2', 'sand'],
        damagePerSec: 0.85,
        hint: 'Lấy Bình CO₂ hoặc Chăn chữa cháy ở Tường Tây (x ≈ -9.8) rồi ngắm vào gốc ngọn lửa giữ Chuột trái / [E].',
        solvedNote: 'Đám cháy cồn Ethanol trên Bàn 1 đã được cô lập O₂ và dập tắt hoàn toàn!',
        formulaNote: 'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O',
      },
    ],
  },
  {
    id: 'mission_2_acid_and_gas',
    number: 2,
    title: 'Tràn H₂SO₄ Đặc & Rò Khí Đốt',
    subtitle: 'Khóa cụm van gas Bàn 2 & trung hòa axit ăn mòn Bàn 4',
    badge: 'Axit đặc + Gas',
    difficulty: 'Trung bình',
    timeLimitSec: 120,
    briefing:
      'Chai H₂SO₄ đặc 98% bị đổ trên Bàn 4 (Đông Nam) đang bốc hơi axit ăn mòn, trong khi van nhánh khí đốt Bunsen ở Bàn 2 (Đông Bắc) vẫn đang xì khí! Hãy khóa van khí đốt và lấy Bộ Spill Kit (NaHCO₃) ở Tường Tây để trung hòa vũng axit.',
    scientificPrinciple:
      'Không dội nước vào H₂SO₄ đặc vì nhiệt hydrat hóa rất lớn làm sôi bắn axit. Phải cô lập nguồn lửa/khí đốt trước, sau đó rắc bột NaHCO₃ trung hòa êm dịu tạo Na₂SO₄ và sủi bọt khí CO₂.',
    keyTakeaway: 'Tràn H₂SO₄ đặc: khóa nguồn khí đốt gần đó và rắc NaHCO₃ (Spill Kit) từ rìa vào tâm — không dội nước.',
    spawnPos: [-0.8, 5.4],
    spawnYaw: 0,
    hazards: [
      {
        id: 'h_gas_valve',
        kind: 'gas_valve_open',
        title: 'Khóa Van Khí Gas đang rò (Bàn 2 Đông Bắc)',
        shortLabel: 'Van Gas rò rỉ',
        zoneLabel: 'Bàn 2 · Gia Nhiệt (Đông Bắc)',
        position: [5.45, 0.902, -2.15],
        interactPos: [6.35, -2.15],
        acceptedTools: ['direct'],
        damagePerSec: 0.5,
        hint: 'Tiếp cận đầu Đông của Bàn 2 (Đông Bắc) và nhấn [E] để xoay khóa Van Khí Gas màu đỏ.',
        solvedNote: 'Đã khóa chặt cụm van khí đốt, loại bỏ hoàn toàn nguy cơ bắt lửa thứ cấp!',
        formulaNote: 'Cô lập nguồn khí cháy trước khi xử lý hóa chất ăn mòn',
      },
      {
        id: 'h_acid_b',
        kind: 'acid_spill',
        title: 'Trung hòa vũng H₂SO₄ đặc (Bàn 4 Đông Nam)',
        shortLabel: 'Tràn H₂SO₄ Bàn 4',
        zoneLabel: 'Bàn 4 · Pha Loãng (Đông Nam)',
        position: [4.15, 0.902, 1.95],
        interactPos: [4.2, 1.0],
        acceptedTools: ['spill_kit'],
        damagePerSec: 0.8,
        hint: 'Lấy Bộ Spill Kit (thùng vàng ở góc Tây Nam) rồi giữ Chuột trái / [E] rắc NaHCO₃ lên vũng axit trên Bàn 4.',
        solvedNote: 'Bột NaHCO₃ sủi bọt CO₂ trắng mịn và trung hòa an toàn toàn bộ vũng H₂SO₄ đặc!',
        formulaNote: 'H₂SO₄ + 2NaHCO₃ → Na₂SO₄ + 2CO₂↑ + 2H₂O',
      },
    ],
  },
  {
    id: 'mission_3_sodium_fire',
    number: 3,
    title: 'Cháy Kim Loại Kiềm Natri (Na)',
    subtitle: 'Hỏa hoạn Loại D phát sáng vàng 589 nm · Bàn 3 (Tây Nam)',
    badge: 'Loại D · Kim loại Na',
    difficulty: 'Trung bình',
    timeLimitSec: 100,
    briefing:
      'Một mẩu kim loại Natri (Na) trên Bàn 3 (Tây Nam) tiếp xúc ẩm đang bốc cháy rực rỡ với ngọn lửa vàng đặc trưng và bắn tia lửa! Nhớ kỹ nguyên tắc sống còn: CẤM TUYỆT ĐỐI dùng Xô Nước hay Bình CO₂!',
    scientificPrinciple:
      'Natri phản ứng nổ với H₂O (sinh H₂) và tiếp tục cháy trong khí CO₂ (4Na + 3CO₂ → 2Na₂CO₃ + C). Chỉ dùng Cát khô SiO₂ (chữa cháy Loại D) xúc phủ kín để dập tắt.',
    keyTakeaway: 'Cháy kim loại hoạt động mạnh (Na, K, Mg): CHỈ phủ Cát khô SiO₂ — cấm Nước và cấm Bình CO₂.',
    spawnPos: [1.5, 5.4],
    spawnYaw: 0.25,
    hazards: [
      {
        id: 'h_sodium_c',
        kind: 'sodium_fire',
        title: 'Đám cháy kim loại Natri (Bàn 3 Tây Nam)',
        shortLabel: 'Cháy Na (Loại D)',
        zoneLabel: 'Bàn 3 · Vô Cơ (Tây Nam)',
        position: [-3.75, 0.902, 1.95],
        interactPos: [-4.2, 1.0],
        acceptedTools: ['sand'],
        damagePerSec: 1.0,
        hint: 'Chạy tới Tường An Toàn phía Tây lấy Xô Cát Khô (phím [3] khi đứng gần) rồi xúc phủ kín chậu Na trên Bàn 3!',
        solvedNote: 'Lớp cát khô SiO₂ đã phủ kín hoàn toàn mẩu Natri nóng chảy, dập tắt đám cháy Loại D chuẩn xác!',
        formulaNote: 'Cấm tuyệt đối: 2Na + 2H₂O → 2NaOH + H₂↑ (nổ!)',
      },
    ],
  },
  {
    id: 'mission_4_mercury_spill',
    number: 4,
    title: 'Vỡ Nhiệt Kế Thủy Ngân (Hg)',
    subtitle: 'Khóa hơi độc thần kinh bằng Lưu huỳnh & Thông gió Tủ Hút',
    badge: 'Độc tố Hg + Hút gió',
    difficulty: 'Khẩn cấp',
    timeLimitSec: 115,
    briefing:
      'Một nhiệt kế thủy ngân vừa rơi vỡ ngay lối đi trung tâm làm các giọt bạc Hg lăn tròn và bay hơi độc ở nhiệt độ phòng! Hãy lên Bàn Giảng Viên phía Bắc lấy Lọ Bột Lưu Huỳnh (S₈) rắc hóa rắn Hg, đồng thời đóng cửa Tủ Hút phía Đông để tăng cường hút khí sạch!',
    scientificPrinciple:
      'Thủy ngân lỏng có áp suất hơi đáng kể ngay ở 25 °C gây nhiễm độc thần kinh. Bột lưu huỳnh phản ứng bề mặt tạo thủy ngân(II) sunfua (HgS) rắn bền, không bay hơi để thu gom an toàn.',
    keyTakeaway: 'Vỡ nhiệt kế Hg: không quét chổi/hút bụi; rắc bột lưu huỳnh S (Hg + S → HgS) và bật thông gió cưỡng bức.',
    spawnPos: [1.8, 5.2],
    spawnYaw: 0.15,
    hazards: [
      {
        id: 'h_mercury_floor',
        kind: 'mercury_spill',
        title: 'Thu gom & hóa rắn giọt Thủy ngân (Lối đi giữa)',
        shortLabel: 'Tràn Hg giữa sàn',
        zoneLabel: 'Lối Đi Trung Tâm Phòng Lab',
        position: [0.0, 0.005, -0.4],
        interactPos: [0.0, 0.65],
        acceptedTools: ['sulfur'],
        damagePerSec: 0.8,
        hint: 'Lấy Lọ Bột Lưu Huỳnh (S₈) màu vàng trên Bàn Giảng Viên phía Bắc (z ≈ -5.3) rồi rắc phủ lên các giọt Hg giữa sàn.',
        solvedNote: 'Bột Lưu huỳnh S₈ đã phản ứng khóa chặt các giọt thủy ngân thành hạt rắn HgS không bay hơi!',
        formulaNote: 'Hg(l) + S(r) → HgS(r) (rắn bền, không bay hơi)',
      },
      {
        id: 'h_fume_vent_m4',
        kind: 'chlorine_leak',
        title: 'Hạ kính Sash & bật hút gió Tủ Hút (Tường Đông)',
        shortLabel: 'Tủ Hút Đông',
        zoneLabel: 'Tủ Hút Khí Độc (Đông Bắc)',
        position: [8.65, 0.875, -3.5],
        interactPos: [7.55, -3.5],
        acceptedTools: ['direct'],
        damagePerSec: 0.42,
        hint: 'Di chuyển sang Tủ Hút ở tường phía Đông và nhấn [E] để hạ cửa kính Sash xuống mức hút gió chuẩn 100 FPM.',
        solvedNote: 'Tủ Hút đạt vận tốc mặt 105 FPM, hút sạch luồng hơi độc tồn dư trong không khí phòng thực hành!',
        formulaNote: 'Hạ cửa kính Sash < 45 cm để đạt vận tốc gió mặt ≥ 100 FPM',
      },
    ],
  },
  {
    id: 'mission_5_chlorine_and_eyewash',
    number: 5,
    title: 'Khí Độc Cl₂ & Sơ Cứu Bắn Kiềm',
    subtitle: '10 giây vàng tại Bồn Rửa Mắt Tây Bắc & Cô lập Tủ Hút Đông',
    badge: 'Khí Cl₂ + Rửa mắt',
    difficulty: 'Khẩn cấp',
    timeLimitSec: 120,
    briefing:
      'Phản ứng trộn nhầm Javel (NaClO) với HCl trong Tủ Hút phía Đông đang tỏa mây khí Clo (Cl₂) vàng lục độc hại vì cửa kính Sash mở quá cao! Cùng lúc đó, cần kích hoạt ngay Bồn Rửa Mắt Khẩn Cấp ở góc Tây Bắc cho sự cố bắn dung dịch NaOH!',
    scientificPrinciple:
      'NaClO + 2HCl → NaCl + Cl₂↑ + H₂O. Cửa kính Tủ Hút phải hạ thấp để ngăn khí độc tràn ngược; với kiềm bắn vào mắt phải mở vòi rửa mắt áp lực dịu trong 10 giây đầu tiên và rửa liên tục ≥ 15 phút.',
    keyTakeaway: 'Tuyệt đối không trộn Javel với axit (sinh Cl₂ độc). Bắn hóa chất vào mắt: xả Bồn Rửa Mắt ≥ 15 phút ngay lập tức!',
    spawnPos: [0.0, 5.2],
    spawnYaw: 0,
    hazards: [
      {
        id: 'h_eyewash_m5',
        kind: 'eyewash_needed',
        title: 'Kích hoạt Bồn Rửa Mắt Khẩn Cấp (Góc Tây Bắc)',
        shortLabel: 'Bồn Rửa Mắt',
        zoneLabel: 'Trạm Tắm & Rửa Mắt Khẩn Cấp',
        position: [-8.92, 1.0, -4.0],
        interactPos: [-8.05, -4.0],
        acceptedTools: ['direct'],
        damagePerSec: 0.85,
        hint: 'Ưu tiên 10 giây vàng! Chạy về góc Tây Bắc (x ≈ -8.9, z ≈ -4.0) nhấn [E] đẩy cần PUSH mở vòi rửa mắt đôi.',
        solvedNote: 'Hai tia nước vòm êm dịu đã phun ổn định rửa trôi hoàn toàn kiềm ăn mòn khỏi giác mạc!',
        formulaNote: '10 giây vàng: xả nước sạch liên tục 15–20 phút, không nhỏ axit trung hòa vào mắt',
      },
      {
        id: 'h_chlorine_m5',
        kind: 'chlorine_leak',
        title: 'Hạ cửa kính Sash cô lập khí Cl₂ (Tủ Hút Đông)',
        shortLabel: 'Khí Cl₂ Tủ Hút',
        zoneLabel: 'Tủ Hút Khí Độc (Đông Bắc)',
        position: [8.65, 0.875, -3.5],
        interactPos: [7.55, -3.5],
        acceptedTools: ['direct'],
        damagePerSec: 0.9,
        hint: 'Chạy sang tường phía Đông nhấn [E] hạ cửa kính Tủ Hút để hút sạch đám mây khí Cl₂ vàng lục lên ống xả trần!',
        solvedNote: 'Cửa kính Sash đã đóng về vạch an toàn và quạt ly tâm đã hút toàn bộ khí Cl₂ qua tháp hấp thụ!',
        formulaNote: 'NaClO + 2HCl → NaCl + Cl₂↑ + H₂O',
      },
    ],
  },
  {
    id: 'mission_6_full_crisis',
    number: 6,
    title: 'BÁO ĐỘNG ĐỎ: Giải Cứu Toàn Phòng Lab',
    subtitle: '4 sự cố liên hoàn trên toàn phòng thí nghiệm chuẩn 20×15m',
    badge: 'ĐẶC NHIỆM · 4 SỰ CỐ',
    difficulty: 'Báo động đỏ',
    timeLimitSec: 165,
    briefing:
      'BÁO ĐỘNG ĐỎ TOÀN PHÒNG THÍ NGHIỆM! Bốn sự cố nghiêm trọng xảy ra đồng thời: Khí độc Cl₂ tràn từ Tủ Hút Đông, Đèn cồn cháy trên Bàn 1, Natri bốc cháy trên Bàn 3 và H₂SO₄ đặc đổ tràn trên Bàn 4! Hãy mặc PPE, quan sát la bàn mục tiêu và xử lý chính xác từng tác nhân hóa học!',
    scientificPrinciple:
      'Ứng cứu đa sự cố chuẩn quốc tế: (1) Mặc bảo hộ PPE, (2) Cô lập nguồn khí độc/khí cháy, (3) Dùng đúng tác nhân dập cháy/trung hòa cho từng phân lớp hóa chất (Loại B: CO₂/Chăn · Loại D: Cát khô SiO₂ · Axit đặc: NaHCO₃).',
    keyTakeaway: 'Phân loại chính xác bản chất hóa học của từng đám cháy/hóa chất tràn trước khi ra tay ứng cứu!',
    spawnPos: [0.0, 5.5],
    spawnYaw: 0,
    hazards: [
      {
        id: 'h_boss_cl2',
        kind: 'chlorine_leak',
        title: 'Hạ kính Tủ Hút cô lập khí Cl₂ (Tường Đông)',
        shortLabel: 'Khí Cl₂ Tủ Hút',
        zoneLabel: 'Tủ Hút Khí Độc (Đông)',
        position: [8.65, 0.875, -3.5],
        interactPos: [7.55, -3.5],
        acceptedTools: ['direct'],
        damagePerSec: 0.5,
        hint: 'Tới Tủ Hút phía Đông nhấn [E] hạ kính Sash ngăn khí Cl₂ phát tán!',
        solvedNote: 'Đã cô lập hoàn toàn buồng khí độc Cl₂ tại Tủ Hút!',
        formulaNote: 'NaClO + 2HCl → NaCl + Cl₂↑ + H₂O',
      },
      {
        id: 'h_boss_ethanol',
        kind: 'ethanol_fire',
        title: 'Dập cháy đèn cồn Ethanol (Bàn 1 Tây Bắc)',
        shortLabel: 'Cháy cồn Bàn 1',
        zoneLabel: 'Bàn 1 (Tây Bắc)',
        position: [-3.85, 0.902, -1.95],
        interactPos: [-4.2, -1.0],
        acceptedTools: ['blanket', 'co2', 'sand'],
        damagePerSec: 0.52,
        hint: 'Dùng Bình CO₂ hoặc Chăn chữa cháy quét vào gốc lửa trên Bàn 1.',
        solvedNote: 'Đám cháy Ethanol trên Bàn 1 đã được dập tắt!',
        formulaNote: 'Cô lập O₂ bằng CO₂ / Chăn sợi thủy tinh',
      },
      {
        id: 'h_boss_acid',
        kind: 'acid_spill',
        title: 'Trung hòa vũng H₂SO₄ đặc (Bàn 4 Đông Nam)',
        shortLabel: 'Tràn H₂SO₄ Bàn 4',
        zoneLabel: 'Bàn 4 (Đông Nam)',
        position: [4.15, 0.902, 1.95],
        interactPos: [4.2, 1.0],
        acceptedTools: ['spill_kit'],
        damagePerSec: 0.5,
        hint: 'Lấy Bộ Spill Kit rắc bột NaHCO₃ trung hòa vũng H₂SO₄ trên Bàn 4.',
        solvedNote: 'Đã trung hòa êm dịu vũng axit H₂SO₄ đặc trên Bàn 4!',
        formulaNote: 'H₂SO₄ + 2NaHCO₃ → Na₂SO₄ + 2CO₂↑ + 2H₂O',
      },
      {
        id: 'h_boss_sodium',
        kind: 'sodium_fire',
        title: 'Phủ Cát khô dập cháy Natri (Bàn 3 Tây Nam)',
        shortLabel: 'Cháy Na Bàn 3',
        zoneLabel: 'Bàn 3 (Tây Nam)',
        position: [-3.75, 0.902, 1.95],
        interactPos: [-4.2, 1.0],
        acceptedTools: ['sand'],
        damagePerSec: 0.58,
        hint: 'CHỈ dùng Xô Cát Khô SiO₂ phủ kín chậu Natri trên Bàn 3 — cấm CO₂ & Nước!',
        solvedNote: 'Đã phủ cát khô SiO₂ dập tắt hoàn toàn đám cháy kim loại kiềm Natri!',
        formulaNote: 'Phủ cát SiO₂ cách ly O₂ · Cấm H₂O & CO₂',
      },
    ],
  },
];
