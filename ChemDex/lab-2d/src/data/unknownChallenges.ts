export interface TubeReactionEffect {
  liquidColor: string;
  precipitateColor?: string;
  hasGas?: boolean;
  hasSilverMirror?: boolean;
  observation: string;
  equation?: string;
}

export interface UnknownBottle {
  slot: 'A' | 'B' | 'C' | 'D';
  chemicalId: string;
  name: string;
  formula: string;
  initialColor: string;
}

export interface ChallengeReagent {
  id: string;
  label: string;
  formula: string;
  color: string;
}

export interface UnknownChallenge {
  id: string;
  title: string;
  level: 'Cơ bản' | 'Trung bình' | 'Hữu cơ 11-12';
  domain: 'Vô cơ' | 'Hữu cơ';
  description: string;
  hint: string;
  reagents: ChallengeReagent[];
  bottles: UnknownBottle[];
  /** reactions[reagentId][bottleChemicalId] */
  reactions: Record<string, Record<string, TubeReactionEffect>>;
  debriefSummary: string;
}

const NO_REACTION: TubeReactionEffect = {
  liquidColor: '#e2e8f0',
  observation: 'Không có hiện tượng rõ rệt.',
};

export const UNKNOWN_CHALLENGES: UnknownChallenge[] = [
  {
    id: 'inorg-acid-base-salt',
    title: 'Chặng 1: Phân biệt Acid – Base – Muối chloride – Muối sulfate',
    level: 'Cơ bản',
    domain: 'Vô cơ',
    description:
      'Có 4 lọ mất nhãn chứa riêng biệt các dung dịch không màu: HCl, NaOH, NaCl và Na₂SO₄. Hãy dùng các thuốc thử có sẵn để xác định đúng từng lọ A, B, C, D!',
    hint: 'Gợi ý: Dùng Quỳ tím trước để tách riêng HCl (hóa đỏ) và NaOH (hóa xanh), sau đó dùng BaCl₂ hoặc AgNO₃ để phân biệt NaCl và Na₂SO₄.',
    reagents: [
      { id: 'litmus', label: 'Quỳ tím', formula: 'Chỉ thị', color: '#8b5cf6' },
      { id: 'bacl2', label: 'Barium chloride', formula: 'BaCl₂', color: '#cbd5e1' },
      { id: 'agno3', label: 'Silver nitrate', formula: 'AgNO₃', color: '#e2e8f0' },
    ],
    bottles: [
      { slot: 'A', chemicalId: 'naoh', name: 'Sodium hydroxide', formula: 'NaOH', initialColor: '#f1f5f9' },
      { slot: 'B', chemicalId: 'na2so4', name: 'Sodium sulfate', formula: 'Na₂SO₄', initialColor: '#f1f5f9' },
      { slot: 'C', chemicalId: 'hcl', name: 'Hydrochloric acid', formula: 'HCl', initialColor: '#f1f5f9' },
      { slot: 'D', chemicalId: 'nacl', name: 'Sodium chloride', formula: 'NaCl', initialColor: '#f1f5f9' },
    ],
    reactions: {
      litmus: {
        naoh: { liquidColor: '#3b82f6', observation: 'Quỳ tím chuyển sang màu xanh (môi trường base).' },
        hcl: { liquidColor: '#ef4444', observation: 'Quỳ tím chuyển sang màu đỏ (môi trường acid).' },
        na2so4: { liquidColor: '#a78bfa', observation: 'Quỳ tím không đổi màu (môi trường trung tính).' },
        nacl: { liquidColor: '#a78bfa', observation: 'Quỳ tím không đổi màu (môi trường trung tính).' },
      },
      bacl2: {
        na2so4: {
          liquidColor: '#f8fafc',
          precipitateColor: '#ffffff',
          observation: 'Xuất hiện kết tủa trắng dày BaSO₄ không tan.',
          equation: 'BaCl₂ + Na₂SO₄ → BaSO₄↓ (trắng) + 2NaCl',
        },
        naoh: NO_REACTION,
        hcl: NO_REACTION,
        nacl: NO_REACTION,
      },
      agno3: {
        hcl: {
          liquidColor: '#f8fafc',
          precipitateColor: '#ffffff',
          observation: 'Xuất hiện kết tủa trắng AgCl.',
          equation: 'HCl + AgNO₃ → AgCl↓ (trắng) + HNO₃',
        },
        nacl: {
          liquidColor: '#f8fafc',
          precipitateColor: '#ffffff',
          observation: 'Xuất hiện kết tủa trắng AgCl.',
          equation: 'NaCl + AgNO₃ → AgCl↓ (trắng) + NaNO₃',
        },
        naoh: {
          liquidColor: '#e2e8f0',
          precipitateColor: '#78350f',
          observation: 'Tạo kết tủa đen nâu Ag₂O (do AgOH không bền phân hủy).',
          equation: '2AgNO₃ + 2NaOH → Ag₂O↓ (nâu đen) + 2NaNO₃ + H₂O',
        },
        na2so4: NO_REACTION,
      },
    },
    debriefSummary: 'Quỳ tím tách HCl (đỏ) và NaOH (xanh). Hai muối trung tính phân biệt bằng BaCl₂ (Na₂SO₄ tạo kết tủa trắng BaSO₄) hoặc AgNO₃ (NaCl tạo kết tủa trắng AgCl).',
  },
  {
    id: 'inorg-halide-salts',
    title: 'Chặng 2: Nhận biết bộ 3 muối Halide & Carbonate',
    level: 'Cơ bản',
    domain: 'Vô cơ',
    description:
      'Xác định 4 dung dịch mất nhãn: NaCl, NaBr, KI và Na₂CO₃ bằng thuốc thử HCl và AgNO₃.',
    hint: 'Gợi ý: Nhỏ HCl vào 4 mẫu để tìm chất sủi bọt khí CO₂ trước (Na₂CO₃), sau đó dùng AgNO₃ phân biệt màu kết tủa trắng / vàng nhạt / vàng đậm.',
    reagents: [
      { id: 'hcl', label: 'Hydrochloric acid', formula: 'HCl', color: '#e2e8f0' },
      { id: 'agno3', label: 'Silver nitrate', formula: 'AgNO₃', color: '#e2e8f0' },
    ],
    bottles: [
      { slot: 'A', chemicalId: 'ki', name: 'Potassium iodide', formula: 'KI', initialColor: '#f1f5f9' },
      { slot: 'B', chemicalId: 'na2co3', name: 'Sodium carbonate', formula: 'Na₂CO₃', initialColor: '#f1f5f9' },
      { slot: 'C', chemicalId: 'nacl', name: 'Sodium chloride', formula: 'NaCl', initialColor: '#f1f5f9' },
      { slot: 'D', chemicalId: 'nabr', name: 'Sodium bromide', formula: 'NaBr', initialColor: '#f1f5f9' },
    ],
    reactions: {
      hcl: {
        na2co3: {
          liquidColor: '#f1f5f9',
          hasGas: true,
          observation: 'Sủi bọt khí không màu CO₂ mạnh!',
          equation: 'Na₂CO₃ + 2HCl → 2NaCl + CO₂↑ + H₂O',
        },
        nacl: NO_REACTION,
        nabr: NO_REACTION,
        ki: NO_REACTION,
      },
      agno3: {
        nacl: {
          liquidColor: '#f8fafc',
          precipitateColor: '#ffffff',
          observation: 'Kết tủa trắng tinh AgCl.',
          equation: 'NaCl + AgNO₃ → AgCl↓ (trắng) + NaNO₃',
        },
        nabr: {
          liquidColor: '#fefce8',
          precipitateColor: '#fef08a',
          observation: 'Kết tủa màu vàng nhạt AgBr.',
          equation: 'NaBr + AgNO₃ → AgBr↓ (vàng nhạt) + NaNO₃',
        },
        ki: {
          liquidColor: '#fef9c3',
          precipitateColor: '#eab308',
          observation: 'Kết tủa màu vàng đậm AgI.',
          equation: 'KI + AgNO₃ → AgI↓ (vàng đậm) + KNO₃',
        },
        na2co3: {
          liquidColor: '#f8fafc',
          precipitateColor: '#f1f5f9',
          observation: 'Kết tủa trắng ngà Ag₂CO₃ (tan trong acid).',
          equation: 'Na₂CO₃ + 2AgNO₃ → Ag₂CO₃↓ + 2NaNO₃',
        },
      },
    },
    debriefSummary: 'Dùng HCl nhận biết Na₂CO₃ nhờ khí CO₂↑. Sau đó AgNO₃ cho màu kết tủa tăng dần độ đậm: AgCl (trắng) → AgBr (vàng nhạt) → AgI (vàng đậm).',
  },
  {
    id: 'inorg-metal-cations',
    title: 'Chặng 3: Phân biệt 4 cation kim loại (Fe²⁺, Fe³⁺, Cu²⁺, Al³⁺)',
    level: 'Trung bình',
    domain: 'Vô cơ',
    description:
      'Nhận biết 4 dung dịch muối chloride: FeCl₂, FeCl₃, CuCl₂ và AlCl₃ chỉ dùng duy nhất dung dịch NaOH dư!',
    hint: 'Gợi ý: Chú ý màu kết tủa hydroxide khi nhỏ NaOH từ từ đến dư — đặc biệt Al(OH)₃ có tính lưỡng tính nên tan lại trong NaOH dư!',
    reagents: [
      { id: 'naoh-excess', label: 'Sodium hydroxide dư', formula: 'NaOH dư', color: '#e2e8f0' },
    ],
    bottles: [
      { slot: 'A', chemicalId: 'cucl2', name: 'Copper(II) chloride', formula: 'CuCl₂', initialColor: '#bfdbfe' },
      { slot: 'B', chemicalId: 'alcl3', name: 'Aluminium chloride', formula: 'AlCl₃', initialColor: '#f1f5f9' },
      { slot: 'C', chemicalId: 'fecl3', name: 'Iron(III) chloride', formula: 'FeCl₃', initialColor: '#fde68a' },
      { slot: 'D', chemicalId: 'fecl2', name: 'Iron(II) chloride', formula: 'FeCl₂', initialColor: '#dcfce7' },
    ],
    reactions: {
      'naoh-excess': {
        cucl2: {
          liquidColor: '#dbeafe',
          precipitateColor: '#2563eb',
          observation: 'Kết tủa xanh lam đặc trưng Cu(OH)₂ không tan trong NaOH dư.',
          equation: 'CuCl₂ + 2NaOH → Cu(OH)₂↓ (xanh lam) + 2NaCl',
        },
        alcl3: {
          liquidColor: '#f8fafc',
          observation: 'Xuất hiện kết tủa keo trắng Al(OH)₃ rồi tan hoàn toàn thành dung dịch trong suốt khi dư NaOH!',
          equation: 'AlCl₃ + 3NaOH → Al(OH)₃↓ ; Al(OH)₃ + NaOH → Na[Al(OH)₄]',
        },
        fecl3: {
          liquidColor: '#fef3c7',
          precipitateColor: '#9a3412',
          observation: 'Kết tủa nâu đỏ Fe(OH)₃ không tan trong kiềm dư.',
          equation: 'FeCl₃ + 3NaOH → Fe(OH)₃↓ (nâu đỏ) + 3NaCl',
        },
        fecl2: {
          liquidColor: '#ecfdf5',
          precipitateColor: '#86efac',
          observation: 'Kết tủa trắng xanh Fe(OH)₂, hóa nâu dần ở bề mặt ngoài không khí.',
          equation: 'FeCl₂ + 2NaOH → Fe(OH)₂↓ (trắng xanh) + 2NaCl',
        },
      },
    },
    debriefSummary: 'Chỉ cần NaOH dư: Cu²⁺ cho kết tủa xanh lam, Fe³⁺ cho nâu đỏ, Fe²⁺ cho trắng xanh hóa nâu, còn Al³⁺ cho kết tủa keo trắng tan trong NaOH dư.',
  },
  {
    id: 'inorg-ammonium-nitrate',
    title: 'Chặng 4: Phân biệt muối Ammonium & Ba(OH)₂ đa năng',
    level: 'Trung bình',
    domain: 'Vô cơ',
    description:
      'Xác định 4 dung dịch mất nhãn: NH₄Cl, (NH₄)₂SO₄, Na₂SO₄ và NaNO₃ bằng Ba(OH)₂ đun nhẹ và AgNO₃.',
    hint: 'Gợi ý: Ba(OH)₂ tạo cả kết tủa trắng BaSO₄ (với gốc SO₄²⁻) VÀ khí mùi khai NH₃ (với ion NH₄⁺)!',
    reagents: [
      { id: 'baoh2', label: 'Barium hydroxide (đun nhẹ)', formula: 'Ba(OH)₂, t°', color: '#e2e8f0' },
      { id: 'agno3', label: 'Silver nitrate', formula: 'AgNO₃', color: '#e2e8f0' },
    ],
    bottles: [
      { slot: 'A', chemicalId: 'nh42so4', name: 'Ammonium sulfate', formula: '(NH₄)₂SO₄', initialColor: '#f1f5f9' },
      { slot: 'B', chemicalId: 'nano3', name: 'Sodium nitrate', formula: 'NaNO₃', initialColor: '#f1f5f9' },
      { slot: 'C', chemicalId: 'nh4cl', name: 'Ammonium chloride', formula: 'NH₄Cl', initialColor: '#f1f5f9' },
      { slot: 'D', chemicalId: 'na2so4', name: 'Sodium sulfate', formula: 'Na₂SO₄', initialColor: '#f1f5f9' },
    ],
    reactions: {
      baoh2: {
        nh42so4: {
          liquidColor: '#f8fafc',
          precipitateColor: '#ffffff',
          hasGas: true,
          observation: 'Vừa có kết tủa trắng BaSO₄ VỪA có khí mùi khai NH₃ bay lên!',
          equation: '(NH₄)₂SO₄ + Ba(OH)₂ → BaSO₄↓ + 2NH₃↑ + 2H₂O',
        },
        nh4cl: {
          liquidColor: '#f1f5f9',
          hasGas: true,
          observation: 'Chỉ có khí mùi khai NH₃ thoát ra (làm xanh quỳ tím ẩm), không kết tủa.',
          equation: '2NH₄Cl + Ba(OH)₂ → BaCl₂ + 2NH₃↑ + 2H₂O',
        },
        na2so4: {
          liquidColor: '#f8fafc',
          precipitateColor: '#ffffff',
          observation: 'Chỉ xuất hiện kết tủa trắng BaSO₄, không có khí.',
          equation: 'Na₂SO₄ + Ba(OH)₂ → BaSO₄↓ + 2NaOH',
        },
        nano3: NO_REACTION,
      },
      agno3: {
        nh4cl: {
          liquidColor: '#f8fafc',
          precipitateColor: '#ffffff',
          observation: 'Xuất hiện kết tủa trắng AgCl.',
          equation: 'NH₄Cl + AgNO₃ → AgCl↓ + NH₄NO₃',
        },
        nh42so4: NO_REACTION,
        na2so4: NO_REACTION,
        nano3: NO_REACTION,
      },
    },
    debriefSummary: 'Chỉ riêng Ba(OH)₂ đã phân biệt gọn cả 4 dung dịch: (NH₄)₂SO₄ (tủa + khí), NH₄Cl (chỉ khí NH₃), Na₂SO₄ (chỉ tủa trắng), NaNO₃ (không hiện tượng).',
  },
  {
    id: 'org-carbohydrates',
    title: 'Chặng 5 (Hữu cơ): Nhận biết Glucose – Tinh bột – Acetic acid – Ethanol',
    level: 'Hữu cơ 11-12',
    domain: 'Hữu cơ',
    description:
      'Phân biệt 4 dung dịch hữu cơ quen thuộc trong chương trình GDPT 2018: Glucose (C₆H₁₂O₆), Hồ tinh bột, Acetic acid (CH₃COOH) và Ethanol (C₂H₅OH).',
    hint: 'Gợi ý: Dung dịch I₂ nhận hồ tinh bột (xanh tím), Quỳ tím nhận CH₃COOH (đỏ), thuốc thử Tollens (AgNO₃/NH₃, t°) tạo lớp gương bạc với Glucose!',
    reagents: [
      { id: 'iodine', label: 'Dung dịch Iodine', formula: 'I₂', color: '#92400e' },
      { id: 'litmus', label: 'Quỳ tím', formula: 'Chỉ thị', color: '#8b5cf6' },
      { id: 'tollens', label: 'Thuốc thử Tollens (đun nóng)', formula: '[Ag(NH₃)₂]OH, t°', color: '#e2e8f0' },
      { id: 'cuoh2', label: 'Copper(II) hydroxide', formula: 'Cu(OH)₂', color: '#3b82f6' },
    ],
    bottles: [
      { slot: 'A', chemicalId: 'starch', name: 'Hồ tinh bột (Starch)', formula: '(C₆H₁₀O₅)ₙ', initialColor: '#f8fafc' },
      { slot: 'B', chemicalId: 'glucose', name: 'Glucose', formula: 'C₆H₁₂O₆', initialColor: '#f1f5f9' },
      { slot: 'C', chemicalId: 'ethanol', name: 'Ethanol', formula: 'C₂H₅OH', initialColor: '#f1f5f9' },
      { slot: 'D', chemicalId: 'ch3cooh', name: 'Acetic acid', formula: 'CH₃COOH', initialColor: '#f1f5f9' },
    ],
    reactions: {
      iodine: {
        starch: {
          liquidColor: '#1e1b4b',
          observation: 'Dung dịch chuyển ngay sang màu xanh tím đậm đặc trưng!',
          equation: 'Amylose (tinh bột) + I₂ → phức hợp màu xanh tím',
        },
        glucose: { liquidColor: '#fef3c7', observation: 'Chỉ có màu vàng nhạt của dung dịch I₂, không chuyển xanh tím.' },
        ethanol: { liquidColor: '#fef3c7', observation: 'Chỉ có màu vàng nhạt của dung dịch I₂.' },
        ch3cooh: { liquidColor: '#fef3c7', observation: 'Chỉ có màu vàng nhạt của dung dịch I₂.' },
      },
      litmus: {
        ch3cooh: { liquidColor: '#ef4444', observation: 'Quỳ tím chuyển màu đỏ (tính acid yếu của nhóm -COOH).' },
        starch: { liquidColor: '#a78bfa', observation: 'Quỳ tím không đổi màu.' },
        glucose: { liquidColor: '#a78bfa', observation: 'Quỳ tím không đổi màu.' },
        ethanol: { liquidColor: '#a78bfa', observation: 'Quỳ tím không đổi màu.' },
      },
      tollens: {
        glucose: {
          liquidColor: '#cbd5e1',
          hasSilverMirror: true,
          observation: 'Xuất hiện lớp bạc kim loại sáng bóng bám trên thành ống nghiệm (phản ứng tráng bạc)!',
          equation: 'CH₂OH[CHOH]₄CHO + 2[Ag(NH₃)₂]OH —(t°)→ CH₂OH[CHOH]₄COONH₄ + 2Ag↓ + 3NH₃ + H₂O',
        },
        starch: NO_REACTION,
        ethanol: NO_REACTION,
        ch3cooh: NO_REACTION,
      },
      cuoh2: {
        glucose: {
          liquidColor: '#1d4ed8',
          observation: 'Hòa tan Cu(OH)₂ ngay ở nhiệt độ thường tạo dung dịch phức màu xanh lam đậm!',
          equation: '2C₆H₁₂O₆ + Cu(OH)₂ → (C₆H₁₁O₆)₂Cu (xanh lam đậm) + 2H₂O',
        },
        ch3cooh: {
          liquidColor: '#38bdf8',
          observation: 'Hòa tan Cu(OH)₂ tạo dung dịch muối (CH₃COO)₂Cu màu xanh da trời nhạt.',
          equation: '2CH₃COOH + Cu(OH)₂ → (CH₃COO)₂Cu + 2H₂O',
        },
        starch: { liquidColor: '#e2e8f0', precipitateColor: '#3b82f6', observation: 'Cu(OH)₂ không tan.' },
        ethanol: { liquidColor: '#e2e8f0', precipitateColor: '#3b82f6', observation: 'Cu(OH)₂ không tan (alcohol đơn chức).' },
      },
    },
    debriefSummary: 'I₂ nhận hồ tinh bột (xanh tím), quỳ tím nhận CH₃COOH (đỏ), thuốc thử Tollens tạo gương bạc (hoặc Cu(OH)₂ xanh lam đậm) nhận Glucose; còn lại là Ethanol.',
  },
  {
    id: 'org-biuret-phenol',
    title: 'Chặng 6 (Hữu cơ nâng cao): Protein (Lòng trắng trứng) – Glycerol – Phenol – Ethanol',
    level: 'Hữu cơ 11-12',
    domain: 'Hữu cơ',
    description:
      'Phân biệt 4 mẫu hữu cơ tiêu biểu Hóa 11-12: Dung dịch lòng trắng trứng (Albumin/Protein), Glycerol, Phenol và Ethanol.',
    hint: 'Gợi ý: Cu(OH)₂ phân biệt Protein (màu tím Biuret) với Glycerol (xanh lam đậm); nước Bromine (Br₂) tạo kết tủa trắng với Phenol!',
    reagents: [
      { id: 'cuoh2', label: 'Copper(II) hydroxide trong kiềm', formula: 'Cu(OH)₂ / OH⁻', color: '#3b82f6' },
      { id: 'br2', label: 'Nước Bromine', formula: 'Br₂ (aq)', color: '#d97706' },
    ],
    bottles: [
      { slot: 'A', chemicalId: 'glycerol', name: 'Glycerol', formula: 'C₃H₅(OH)₃', initialColor: '#f1f5f9' },
      { slot: 'B', chemicalId: 'phenol', name: 'Phenol', formula: 'C₆H₅OH', initialColor: '#f8fafc' },
      { slot: 'C', chemicalId: 'protein', name: 'Lòng trắng trứng (Protein)', formula: 'Polypeptide', initialColor: '#fefce8' },
      { slot: 'D', chemicalId: 'ethanol', name: 'Ethanol', formula: 'C₂H₅OH', initialColor: '#f1f5f9' },
    ],
    reactions: {
      cuoh2: {
        protein: {
          liquidColor: '#7c3aed',
          observation: 'Xuất hiện màu tím đặc trưng của phản ứng màu Biuret (từ tripeptide trở lên)!',
          equation: 'Protein + Cu(OH)₂ / OH⁻ → Phức đồng màu tím đặc trưng (Biuret)',
        },
        glycerol: {
          liquidColor: '#1d4ed8',
          observation: 'Hòa tan Cu(OH)₂ tạo dung dịch phức xanh lam đậm (polyalcohol có các nhóm -OH liền kề).',
          equation: '2C₃H₅(OH)₃ + Cu(OH)₂ → [C₃H₅(OH)₂O]₂Cu (xanh lam đậm) + 2H₂O',
        },
        phenol: { liquidColor: '#e2e8f0', precipitateColor: '#3b82f6', observation: 'Cu(OH)₂ không tạo phức xanh lam hay tím.' },
        ethanol: { liquidColor: '#e2e8f0', precipitateColor: '#3b82f6', observation: 'Cu(OH)₂ không tan (không có hai nhóm -OH kề nhau).' },
      },
      br2: {
        phenol: {
          liquidColor: '#f8fafc',
          precipitateColor: '#ffffff',
          observation: 'Nước Bromine mất màu nâu cam và xuất hiện ngay kết tủa trắng 2,4,6-tribromophenol!',
          equation: 'C₆H₅OH + 3Br₂ → C₆H₂Br₃OH↓ (trắng) + 3HBr',
        },
        glycerol: { liquidColor: '#fed7aa', observation: 'Không làm mất màu nước Bromine.' },
        protein: { liquidColor: '#fed7aa', observation: 'Không tạo kết tủa trắng đặc trưng tức thì như phenol.' },
        ethanol: { liquidColor: '#fed7aa', observation: 'Không làm mất màu nước Bromine.' },
      },
    },
    debriefSummary: 'Cu(OH)₂ trong kiềm tách ngay Protein (phản ứng màu Biuret tím) và Glycerol (xanh lam đậm); nước Br₂ tách Phenol (kết tủa trắng 2,4,6-tribromophenol); còn lại là Ethanol.',
  },
];
