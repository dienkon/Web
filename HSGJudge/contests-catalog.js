// ============================================================================
//  HSG·OJ — Curated Extended Contests Catalog (12 New Contests: De_06–De_17)
//  + Contest Modes & Multiplier Engine (×1 Practice · ×3 Timed · ×4 Strict · ×10 Real)
//  + RTDB-Safe scoreMode Packing (baseMode + multiplier + solveDurationSec)
// ============================================================================

export const CONTEST_MODES = {
  practice: {
    id: 'practice',
    multiplier: 1,
    codeTag: '',
    label: 'Luyện tập tự do',
    shortLabel: 'Luyện tập ×1',
    icon: '📘',
    badgeCls: 'cm-badge-x1',
    color: '#2563eb',
    desc: 'Làm bài thoải mái, được xem gợi ý/đáp án khi mở khóa, không giới hạn thời gian.',
  },
  timed: {
    id: 'timed',
    multiplier: 3,
    codeTag: 'm3',
    label: 'Thi thử bấm giờ',
    shortLabel: 'Thi thử ×3',
    icon: '⏱',
    badgeCls: 'cm-badge-x3',
    color: '#0284c7',
    desc: 'Đếm ngược thời gian chuẩn đề thi · Điểm xếp hạng được NHÂN ×3 (cộng điểm thưởng BXH khi AC/ăn điểm)!',
  },
  strict: {
    id: 'strict',
    multiplier: 4,
    codeTag: 'm4',
    label: 'Thi chặt nghiêm ngặt',
    shortLabel: 'Thi chặt ×4',
    icon: '🔥',
    badgeCls: 'cm-badge-x4',
    color: '#ea580c',
    desc: 'Khóa hoàn toàn Đáp án & Gợi ý trong suốt giờ thi, bật đồng hồ đếm ngược nghiêm ngặt · Điểm xếp hạng NHÂN ×4!',
  },
  real: {
    id: 'real',
    multiplier: 10,
    codeTag: 'm10',
    label: 'Phòng Thi Thật (Chống gian lận)',
    shortLabel: 'Thi Thật ×10',
    icon: '🛡',
    badgeCls: 'cm-badge-x10',
    color: '#dc2626',
    desc: 'Khóa toàn màn hình + Chống gian lận + Giám thị trực tuyến · AC / ăn điểm được NHÂN ×10 ĐIỂM XẾP HẠNG & mở Danh hiệu Chiến Thần!',
  },
};

export function getContestModeByMultiplier(multRaw) {
  const m = Number(multRaw) || 1;
  if (m >= 10) return CONTEST_MODES.real;
  if (m >= 4) return CONTEST_MODES.strict;
  if (m >= 3) return CONTEST_MODES.timed;
  return CONTEST_MODES.practice;
}

// Safely packs baseMode ('test'|'subtask'), multiplier (1|3|4|10), and solveDurationSec
// into RTDB-validated scoreMode matching /^[a-z0-9_-]{1,32}$/.
// Examples: "test_t145", "test_m3_t210", "subtask_m4_t480", "test_m10_t625"
export function encodeSubmissionScoreMode({ baseMode = 'test', multiplier = 1, solveSec = 0 } = {}) {
  const cleanBase = String(baseMode || 'test').toLowerCase() === 'subtask' ? 'subtask' : 'test';
  const mult = Number(multiplier) || 1;
  const multPart = mult >= 10 ? '_m10' : (mult >= 4 ? '_m4' : (mult >= 3 ? '_m3' : ''));
  const sec = Math.min(86400, Math.max(0, Math.round(Number(solveSec) || 0)));
  const timePart = sec > 0 ? `_t${sec}` : '';
  return `${cleanBase}${multPart}${timePart}`.slice(0, 32);
}

export function parseSubmissionScoreMode(rawMode = 'test') {
  const str = String(rawMode || 'test').toLowerCase();
  const baseMode = str.startsWith('subtask') ? 'subtask' : 'test';
  let multiplier = 1;
  const mMatch = str.match(/_m(\d+)/);
  if (mMatch) {
    const mv = Number(mMatch[1]);
    if (mv === 10) multiplier = 10;
    else if (mv === 4) multiplier = 4;
    else if (mv === 3) multiplier = 3;
  }
  let solveSec = 0;
  const tMatch = str.match(/_t(\d+)/);
  if (tMatch) solveSec = Math.max(0, Number(tMatch[1]) || 0);
  const mode = getContestModeByMultiplier(multiplier);
  return {
    baseMode,
    multiplier,
    solveSec,
    modeId: mode.id,
    mode,
  };
}

export function formatSolveDuration(secRaw) {
  const s = Math.max(0, Math.round(Number(secRaw) || 0));
  if (s <= 0) return '—';
  if (s < 60) return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}g${String(m).padStart(2, '0')}p`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

// ============================================================================
//  12 CURATED NEW HSG CONTESTS (De_06 – De_17)
//  Every problem code is verified against data/roadmap_index.json & roadmap_tests!
// ============================================================================
export const EXTRA_CURATED_CONTESTS = [
  {
    id: 'De_06',
    num: '06',
    category: 'school',
    diffBadge: 'Khởi động · ELO 850–1000',
    diffCls: 'badge-easy',
    title: 'ĐỀ THI KHỞI ĐỘNG HSG CẤP TRƯỜNG — ĐỀ SỐ 06',
    theme: 'Nhập môn C++17 · Tư duy hình học cơ bản · Số học & Đề tỉnh Hải Dương',
    durationMin: 90,
    duration: '90 phút',
    roadmapIntro: 'Bộ đề khởi động lý tưởng cho học sinh mới vào đội tuyển HSG lớp 10–11: 3 bài sát đề HSG thực tế với mức độ tăng dần nhẹ nhàng, rèn độ chính xác kiểu dữ liệu và xử lý biên.',
    problemCodes: [
      { code: 'B02_06', examPts: 6.0, topicHint: 'Công thức diện tích & biểu thức số nguyên' },
      { code: 'B02_05', examPts: 7.0, topicHint: 'Hình học ứng dụng · Đề HSG Hải Dương' },
      { code: 'B01_04', examPts: 7.0, topicHint: 'Mô phỏng đồng hồ thời gian chuẩn HH:MM:SS' },
    ],
  },
  {
    id: 'De_07',
    num: '07',
    category: 'topic',
    diffBadge: 'Chuyên đề · ELO 1000–1300',
    diffCls: 'badge-med',
    title: 'ĐỀ CHUYÊN ĐỀ SỐ HỌC & NGUYÊN TỐ — ĐỀ SỐ 07',
    theme: 'Ước chung lớn nhất · Số gần nguyên tố · Chia hết 10¹⁸ & Xử lý số lớn',
    durationMin: 120,
    duration: '120 phút',
    roadmapIntro: 'Tập trung 100% vào mảng Số học kinh điển — dạng bài gần như chắc chắn xuất hiện ở Câu 1 & Câu 2 trong mọi kỳ thi HSG cấp Tỉnh trên toàn quốc.',
    problemCodes: [
      { code: 'B24_17', examPts: 6.0, topicHint: 'Bao hàm - Loại trừ & BCNN (Đề Thanh Hóa)' },
      { code: 'B23_07', examPts: 7.0, topicHint: 'Sàng nguyên tố & số có đúng 3 ước (Bình Thuận)' },
      { code: 'B21_09', examPts: 7.0, topicHint: 'Tham lam số học xóa chữ số (Quảng Bình)' },
    ],
  },
  {
    id: 'De_08',
    num: '08',
    category: 'topic',
    diffBadge: 'Chuyên đề · ELO 1120–1370',
    diffCls: 'badge-med',
    title: 'ĐỀ CHUYÊN ĐỀ MẢNG CỘNG DỒN & ĐOẠN CON — ĐỀ SỐ 08',
    theme: 'Prefix Sum 1D/2D · Đồng dư đoạn con · Biến đổi dãy cân bằng 0/1',
    durationMin: 150,
    duration: '150 phút',
    roadmapIntro: 'Rèn kỹ thuật biến bài toán $O(N^2)$ thành $O(N)$ hoặc $O(N \\log N)$ bằng Mảng cộng dồn, Map lưu vị trí đầu tiên và Ma trận cộng dồn đường chéo.',
    problemCodes: [
      { code: 'B45_11', examPts: 6.0, topicHint: 'Đoạn con đầu cuối bằng nhau (Đề Bình Phước)' },
      { code: 'B46_15', examPts: 7.0, topicHint: 'Đoạn con tổng chia hết K (Đề Long An)' },
      { code: 'B47_11', examPts: 7.0, topicHint: 'Tổng chữ X K×K trên ma trận (Đề Yên Bái)' },
    ],
  },
  {
    id: 'De_09',
    num: '09',
    category: 'topic',
    diffBadge: 'Chuyên đề · ELO 1200–1550',
    diffCls: 'badge-med',
    title: 'ĐỀ CHUYÊN ĐỀ TÌM KIẾM NHỊ PHÂN & HAI CON TRỎ — ĐỀ SỐ 09',
    theme: 'Binary Search on Answer · Cửa sổ trượt · Điểm tối đại Pareto 2D',
    durationMin: 150,
    duration: '150 phút',
    roadmapIntro: 'Tổng hợp 3 bài toán cực hay từ đề chính thức Quảng Ninh, Bắc Ninh và Bình Định, đòi hỏi thành thạo chặt nhị phân trên đáp án kết hợp hai con trỏ.',
    problemCodes: [
      { code: 'B56_13', examPts: 6.0, topicHint: 'Tìm kiếm nhị phân khoảng thời gian (Quảng Ninh)' },
      { code: 'B55_20', examPts: 7.0, topicHint: 'Hai con trỏ cửa sổ ngắn nhất đủ M loại (Bắc Ninh)' },
      { code: 'B57_15', examPts: 7.0, topicHint: 'Chặt nhị phân độ sâu giữ độ dốc ≤ 1 (Bình Định)' },
    ],
  },
  {
    id: 'De_10',
    num: '10',
    category: 'topic',
    diffBadge: 'Chuyên đề · ELO 1350–1780',
    diffCls: 'badge-hard',
    title: 'ĐỀ CHUYÊN ĐỀ QUY HOẠCH ĐỘNG KINH ĐIỂN — ĐỀ SỐ 10',
    theme: 'DP 1D tối ưu · Đếm dãy trạng thái · Ba lô chia dư nâng cao',
    durationMin: 180,
    duration: '180 phút',
    roadmapIntro: 'Thử thách kỹ năng đặt trạng thái, công thức truy hồi và tối ưu mảng cộng dồn trong Quy hoạch động — vũ khí quyết định Giải Nhất HSG cấp Tỉnh.',
    problemCodes: [
      { code: 'B72_01', examPts: 6.0, topicHint: 'DP 1D cơ bản — Ếch nhảy tiết kiệm năng lượng' },
      { code: 'B74_14', examPts: 7.0, topicHint: 'DP đếm dãy hiệu kề ≤ K tối ưu Prefix Sum' },
      { code: 'B75_15', examPts: 7.0, topicHint: 'DP Ba lô cực đại theo lớp đồng dư modulo M' },
    ],
  },
  {
    id: 'De_11',
    num: '11',
    category: 'provincial',
    diffBadge: 'Đề Tỉnh · TP. Hà Nội',
    diffCls: 'badge-med',
    title: 'ĐỀ TỔNG HỢP HSG TP. HÀ NỘI (CHÍNH THỨC) — ĐỀ SỐ 11',
    theme: 'Trích đề thi chính thức HSG THPT TP. Hà Nội 2021–2026',
    durationMin: 180,
    duration: '180 phút',
    roadmapIntro: 'Tuyển chọn 3 bài tiêu biểu từ đề thi chính thức TP. Hà Nội: từ bài khởi động Khóa số 2025, bài chia cân bằng đoạn số nguyên, đến bài Pareto 2 chiều Thanh kiếm hữu dụng 2026.',
    problemCodes: [
      { code: 'B04_07', examPts: 6.0, topicHint: 'Hà Nội 2024–2025 · Xoay đĩa Khóa số' },
      { code: 'B20_11', examPts: 7.0, topicHint: 'Hà Nội 2020–2021 · Chia cân bằng đoạn' },
      { code: 'B52_24', examPts: 7.0, topicHint: 'Hà Nội 2025–2026 · Thanh kiếm Pareto 2D' },
    ],
  },
  {
    id: 'De_12',
    num: '12',
    category: 'provincial',
    diffBadge: 'Đề Tỉnh · TP. Hồ Chí Minh',
    diffCls: 'badge-hard',
    title: 'ĐỀ TỔNG HỢP HSG TP. HỒ CHÍ MINH (CHÍNH THỨC) — ĐỀ SỐ 12',
    theme: 'Trích đề thi chính thức HSG THPT TP. Hồ Chí Minh 2018–2026',
    durationMin: 180,
    duration: '180 phút',
    roadmapIntro: 'Thử sức với phong cách ra đề sắc bén của TP. Hồ Chí Minh: kết hợp Prefix Sum trung bình cộng, cập nhật thứ hạng trực tuyến và Stack đơn điệu tính tổng biên độ.',
    problemCodes: [
      { code: 'B11_09', examPts: 6.0, topicHint: 'TP.HCM 2023–2024 · Chọn khay cam liên tiếp' },
      { code: 'B45_13', examPts: 7.0, topicHint: 'TP.HCM 2017–2018 · Đoạn con trung bình cộng K' },
      { code: 'B65_22', examPts: 7.0, topicHint: 'TP.HCM 2025–2026 · Tổng biên độ Stack đơn điệu' },
    ],
  },
  {
    id: 'De_13',
    num: '13',
    category: 'provincial',
    diffBadge: 'Đề Tỉnh · Miền Trung',
    diffCls: 'badge-med',
    title: 'ĐỀ TỔNG HỢP HSG MIỀN TRUNG (NGHỆ AN · ĐÀ NẴNG · HUẾ) — ĐỀ SỐ 13',
    theme: 'Trích đề HSG chính thức Nghệ An · Đà Nẵng · Thừa Thiên Huế',
    durationMin: 180,
    duration: '180 phút',
    roadmapIntro: 'Hội tụ tinh hoa đề thi khu vực Miền Trung: tư duy số học sắc sảo của Nghệ An, mô phỏng vòng tròn đặc trưng của Đà Nẵng và bài xử lý chữ số của Thừa Thiên Huế.',
    problemCodes: [
      { code: 'B08_05', examPts: 6.0, topicHint: 'Thừa Thiên Huế · Số chia hết cho mọi chữ số' },
      { code: 'B20_17', examPts: 7.0, topicHint: 'Nghệ An 2026–2027 · Số kỳ diệu chia hết 6' },
      { code: 'B11_12', examPts: 7.0, topicHint: 'Nghệ An 2021–2022 · Trò chơi Bắc Nam vòng tròn' },
    ],
  },
  {
    id: 'De_14',
    num: '14',
    category: 'topic',
    diffBadge: 'Nâng cao · ELO 1500–1850',
    diffCls: 'badge-hard',
    title: 'ĐỀ CHUYÊN ĐỀ CẤU TRÚC DỮ LIỆU (BIT · SEGTREE · LAZY) — ĐỀ SỐ 14',
    theme: 'Fenwick Tree (BIT) · Offline DQUERY · Segment Tree Lazy Propagation',
    durationMin: 180,
    duration: '180 phút',
    roadmapIntro: 'Đề chuyên sâu Cấu trúc dữ liệu truy vấn đoạn dành cho học sinh nhắm Giải Nhất Tỉnh & Chọn Đội Tuyển Quốc Gia: BIT, xử lý truy vấn offline và Segment Tree cập nhật lười.',
    problemCodes: [
      { code: 'B85_01', examPts: 6.0, topicHint: 'Fenwick Tree (BIT) cập nhật điểm & tổng đoạn' },
      { code: 'B88_06', examPts: 7.0, topicHint: 'Segment Tree Lazy kết hợp Cộng đoạn & Gán đoạn' },
      { code: 'B85_09', examPts: 7.0, topicHint: 'Đếm số giá trị phân biệt trong đoạn (DQUERY)' },
    ],
  },
  {
    id: 'De_15',
    num: '15',
    category: 'topic',
    diffBadge: 'Nâng cao · ELO 1550–1850',
    diffCls: 'badge-hard',
    title: 'ĐỀ CHUYÊN ĐỀ THUẬT TOÁN XÂU (KMP · MANACHER · TRIE) — ĐỀ SỐ 15',
    theme: 'Manacher O(N) · Rolling Hash LCS · Bitwise Trie Max XOR',
    durationMin: 180,
    duration: '180 phút',
    roadmapIntro: 'Làm chủ bộ công cụ xử lý xâu & cấu trúc Trie tốc độ tuyến tính: Manacher (đề Bắc Ninh), Rolling Hash tìm xâu con chung dài nhất và Bitwise Trie tìm cặp XOR lớn nhất.',
    problemCodes: [
      { code: 'B95_01', examPts: 6.0, topicHint: 'Manacher O(N) xâu đối xứng dài nhất (Bắc Ninh)' },
      { code: 'B93_04', examPts: 7.0, topicHint: 'Rolling Hash + Chặt nhị phân Xâu con chung' },
      { code: 'B94_05', examPts: 7.0, topicHint: 'Bitwise Trie tìm cặp có XOR cực đại' },
    ],
  },
  {
    id: 'De_16',
    num: '16',
    category: 'voi',
    diffBadge: 'Đội tuyển QG · ELO 1600–1920',
    diffCls: 'badge-hard',
    title: 'ĐỀ CHỌN ĐỘI TUYỂN QUỐC GIA — VÒNG 1 (ĐỀ SỐ 16)',
    theme: 'Pareto 3D · Meet-in-the-Middle · Digit DP · Quy hoạch động Bitmask',
    durationMin: 180,
    duration: '180 phút',
    roadmapIntro: 'Đề thi chọn đội tuyển cấp cao gồm 4 bài (thang 20đ · 80 tests): tổng hợp các kỹ thuật mũi nhọn từ đề Chọn ĐTQG An Giang, Thái Nguyên và các bài kinh điển VOI.',
    problemCodes: [
      { code: 'B62_16', examPts: 5.0, topicHint: 'Chọn ĐTQG An Giang · Pareto 3 chiều' },
      { code: 'B96_01', examPts: 5.0, topicHint: 'Meet-in-the-Middle chia đôi tập hợp' },
      { code: 'B98_01', examPts: 5.0, topicHint: 'Thái Nguyên · Tổng số bit 1 từ 1 đến N' },
      { code: 'B97_03', examPts: 5.0, topicHint: 'DP Bitmask đường đi Hamilton ngắn nhất' },
    ],
  },
  {
    id: 'De_17',
    num: '17',
    category: 'voi',
    diffBadge: 'Đỉnh cao VOI · ELO 1820–2050',
    diffCls: 'badge-hard',
    title: 'ĐỀ MÔ PHỎNG KỲ THI QUỐC GIA VOI — ĐỈNH CAO (ĐỀ SỐ 17)',
    theme: 'KMP + Stack · BIT + Hash đối xứng động · DP Bitmask Elevator · Digit DP',
    durationMin: 180,
    duration: '180 phút',
    roadmapIntro: 'Thử thách tối hậu của Đấu Trường HSG·OJ dành cho các Đại Cao Thủ & Tông Sư Quốc Gia (4 bài · 80 tests). Hoàn thành trong Phòng Thi Thật (×10) để bứt phá kỷ lục BXH!',
    problemCodes: [
      { code: 'B91_07', examPts: 5.0, topicHint: 'KMP + Stack xóa liên tiếp xâu cấm' },
      { code: 'B97_07', examPts: 5.0, topicHint: 'DP Bitmask tối ưu chuyến thang máy' },
      { code: 'B93_10', examPts: 5.0, topicHint: 'Fenwick Tree + Rolling Hash đối xứng động' },
      { code: 'B98_09', examPts: 5.0, topicHint: 'Digit DP đếm số D-Magic chia hết M' },
    ],
  },
];

// Hydrate EXTRA_CURATED_CONTESTS into full contest objects using roadmapProblemsMap
export function buildAllContestsList(officialExams = [], roadmapProblemsMap = new Map()) {
  const baseOfficial = (officialExams || []).map(ex => ({
    ...ex,
    isOfficial5: true,
    category: 'official',
    diffBadge: `Đề Chuẩn ${ex.num} · Cấp Tỉnh`,
    diffCls: 'badge-med',
    durationMin: parseInt(String(ex.duration || '180'), 10) || 180,
    totalPoints: 20,
    problems: (ex.problems || []).map(p => ({
      ...p,
      examPts: parseFloat(String(p.points || '7').replace(',', '.')) || 7,
      displayCode: p.code,
    })),
  }));

  const curated = [];
  for (const def of EXTRA_CURATED_CONTESTS) {
    const resolvedProbs = [];
    for (const item of def.problemCodes) {
      const rm = roadmapProblemsMap.get(item.code);
      if (!rm) continue;
      const meta = rm.meta || {};
      resolvedProbs.push({
        code: item.code,
        alias: meta.alias || item.code,
        displayCode: meta.alias || item.code,
        name: meta.name || item.code,
        points: String(item.examPts.toFixed(1)).replace('.', ','),
        examPts: item.examPts,
        roadmapMaxPts: Number(meta.points || 100),
        rating: Number(meta.rating || 1200),
        tierClass: meta.tierClass || 'tier-med',
        coreTopic: item.topicHint || (meta.tags || []).slice(0, 3).join(' · ') || rm.lesson?.title || '',
        sourceExam: meta.sourceExam || '',
        isRoadmap: true,
        testCount: 20,
      });
    }
    if (resolvedProbs.length > 0) {
      curated.push({
        ...def,
        isOfficial5: false,
        isCuratedExtra: true,
        totalPoints: resolvedProbs.reduce((s, p) => s + Number(p.examPts || 0), 0),
        problems: resolvedProbs,
      });
    }
  }
  return [...baseOfficial, ...curated];
}
