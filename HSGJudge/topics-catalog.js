// ============================================================================
//  HSG·OJ — Canonical Algorithm Topic Taxonomy, 63-Province Index & Skill Tree
//  - Classifies ALL ready problems (15 Official Exam + 1,985 Roadmap = 2,000)
//    into 19 live HSG algorithm topics & 63/63 Provinces of Vietnam.
//  - Powers:
//      1. Unified Problem Search (diacritic-insensitive) & Multi-Topic Filtering
//      2. Vietnam 63-Province HSG Exam Explorer (#/problems/provinces)
//      3. Interactive Topic Directory & Mastery Checklist (#/problems/topics)
//      4. Interactive Visual Skill Tree Map (#/map — 19/19 nodes unlocked)
//      5. Smart Next-Problem Recommendations & Daily Challenge
// ============================================================================

export function normalizeViSearch(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export const VIETNAM_PROVINCE_REGIONS = [
  {
    id: 'north',
    name: 'Miền Bắc',
    shortName: 'Miền Bắc',
    icon: '🏔',
    color: '#2563eb',
    provinces: [
      'Hà Nội', 'Hải Phòng', 'Quảng Ninh', 'Bắc Ninh', 'Bắc Giang', 'Hải Dương', 'Hưng Yên',
      'Thái Bình', 'Nam Định', 'Ninh Bình', 'Hà Nam', 'Vĩnh Phúc', 'Phú Thọ', 'Thái Nguyên',
      'Bắc Kạn', 'Cao Bằng', 'Lạng Sơn', 'Tuyên Quang', 'Hà Giang', 'Lào Cai', 'Yên Bái',
      'Sơn La', 'Điện Biên', 'Lai Châu', 'Hòa Bình',
    ],
  },
  {
    id: 'central',
    name: 'Miền Trung & Tây Nguyên',
    shortName: 'Miền Trung · TN',
    icon: '🌊',
    color: '#0d9488',
    provinces: [
      'Thanh Hóa', 'Nghệ An', 'Hà Tĩnh', 'Quảng Bình', 'Quảng Trị', 'Thừa Thiên Huế',
      'Đà Nẵng', 'Quảng Nam', 'Quảng Ngãi', 'Bình Định', 'Phú Yên', 'Khánh Hòa',
      'Ninh Thuận', 'Bình Thuận', 'Kon Tum', 'Gia Lai', 'Đắk Lắk', 'Đắk Nông', 'Lâm Đồng',
    ],
  },
  {
    id: 'south',
    name: 'Miền Nam & ĐBSCL',
    shortName: 'Miền Nam',
    icon: '🌾',
    color: '#d97706',
    provinces: [
      'TP. Hồ Chí Minh', 'Bà Rịa - Vũng Tàu', 'Bình Dương', 'Bình Phước', 'Đồng Nai', 'Tây Ninh',
      'Long An', 'Tiền Giang', 'Bến Tre', 'Trà Vinh', 'Vĩnh Long', 'Đồng Tháp', 'An Giang',
      'Kiên Giang', 'Cần Thơ', 'Hậu Giang', 'Sóc Trăng', 'Bạc Liêu', 'Cà Mau',
    ],
  },
];

export const VIETNAM_63_PROVINCES = VIETNAM_PROVINCE_REGIONS.flatMap(r => r.provinces);

const PROVINCE_NORM_PAIRS = VIETNAM_63_PROVINCES.map(name => ({
  name,
  norm: normalizeViSearch(name),
}));

export function extractProvinceFromSourceExam(sourceExam) {
  if (!sourceExam) return '';
  const s = normalizeViSearch(sourceExam);
  if (s.includes('tp. hcm') || s.includes('tp.hcm') || s.includes('ho chi minh') || s.includes('tphcm')) return 'TP. Hồ Chí Minh';
  if (s.includes('ba ria') || s.includes('vung tau')) return 'Bà Rịa - Vũng Tàu';
  if (s.includes('thua thien') || s.includes('tp. hue') || s.includes('tinh hue')) return 'Thừa Thiên Huế';
  if (s.includes('dak lak') || s.includes('dac lac')) return 'Đắk Lắk';
  if (s.includes('dak nong') || s.includes('dac nong')) return 'Đắk Nông';
  for (const { name, norm } of PROVINCE_NORM_PAIRS) {
    if (s.includes(norm)) return name;
  }
  return '';
}

export const SKILL_TOPICS = [
  // ---------- TIER 1: KHỞI NGUYÊN C++17 ----------
  {
    id: 'cpp_basics',
    name: 'Nhập môn C++17 & Vòng lặp',
    shortName: 'Nhập môn C++17',
    icon: '🌱',
    color: '#16a34a',
    tier: 1,
    tierLabel: 'Tầng 1 · Khởi nguyên',
    eloRange: '800 – 1150',
    desc: 'Làm chủ nhập xuất chuẩn HSG, kiểu 64-bit, toán tử chia/dư, rẽ nhánh if-else/switch, vòng lặp, bất biến và hàm tham chiếu.',
    prereqs: [],
    pos: { x: 520, y: 80 },
    lessonIds: ['L01', 'L02', 'L03', 'L04', 'L05', 'L06', 'L07', 'L08', 'L09', 'L10'],
    examCodes: [],
    tagKeywords: ['i/o', 'rẽ nhánh', 'if-else', 'switch-case', 'vòng for', 'while', 'bất biến', 'tham chiếu', 'hàm', 'chia trần'],
    ready: true,
  },

  // ---------- TIER 2: CẤU TRÚC CƠ BẢN & TOÁN ----------
  {
    id: 'array_matrix',
    name: 'Mảng 1D, Vector & Ma trận 2D',
    shortName: 'Mảng & Ma trận',
    icon: '🧩',
    color: '#0284c7',
    tier: 2,
    tierLabel: 'Tầng 2 · Nền tảng',
    eloRange: '900 – 1300',
    desc: 'Thành thạo mảng 1 chiều, vector động, iterator, đảo/xoay mảng tại chỗ, mảng đếm tần suất, nén RLE và duyệt ma trận 2 chiều.',
    prereqs: ['cpp_basics'],
    pos: { x: 240, y: 245 },
    lessonIds: ['L11', 'L12', 'L13', 'L14', 'L18', 'L19'],
    examCodes: [],
    tagKeywords: ['mảng 1d', 'vector', 'iterator', 'đảo dãy', 'xoay mảng', 'ma trận 2d', 'đường chéo', 'xoắn ốc', 'run-length', 'mảng đếm'],
    ready: true,
  },
  {
    id: 'strings',
    name: 'Xử lý Xâu & Chuỗi ký tự',
    shortName: 'Xử lý Xâu',
    icon: '🔤',
    color: '#0d9488',
    tier: 2,
    tierLabel: 'Tầng 2 · Nền tảng',
    eloRange: '950 – 1300',
    desc: 'Đọc dòng với getline, phân loại char/ASCII, chuẩn hóa văn bản, tách từ, tách cụm số lớn và biến đổi xâu đối xứng (Palindrome).',
    prereqs: ['cpp_basics'],
    pos: { x: 520, y: 245 },
    lessonIds: ['L15', 'L16', 'L17'],
    examCodes: ['MATKHAU', 'XAUDOIXUNG'],
    tagKeywords: ['string', 'getline', 'tách từ', 'tách số', 'xâu ký tự', 'chuẩn hóa xâu', 'palindrome', 'đối xứng', 'mật khẩu'],
    ready: true,
  },
  {
    id: 'number_theory',
    name: 'Số học, Sàng & Lũy thừa',
    shortName: 'Số học & Sàng',
    icon: '🔢',
    color: '#7c3aed',
    tier: 2,
    tierLabel: 'Tầng 2 · Nền tảng',
    eloRange: '1000 – 1500',
    desc: 'Cấp số cộng O(1), hệ cơ số, ước số O(√N), Euclid UCLN/BCNN, sàng Eratosthenes, sàng SPF, sàng phân đoạn và lũy thừa nhị phân modulo.',
    prereqs: ['cpp_basics'],
    pos: { x: 800, y: 245 },
    lessonIds: ['L20', 'L21', 'L22', 'L23', 'L24', 'L25', 'L26', 'L27', 'L28', 'L29'],
    examCodes: ['CHIA3', 'SONT', 'UOCSO'],
    tagKeywords: ['số học', 'số nguyên tố', 'sàng', 'eratosthenes', 'spf', 'ước số', 'gcd', 'euclid', 'lũy thừa nhị phân', 'modulo', 'hệ cơ số', 'cấp số cộng'],
    ready: true,
  },

  // ---------- TIER 3: KỸ THUẬT TƯ DUY & TIỀN XỬ LÝ ----------
  {
    id: 'backtrack_bitmask',
    name: 'Sinh cấu hình, Quay lui & Bitmask',
    shortName: 'Quay lui & Bitmask',
    icon: '🧬',
    color: '#db2777',
    tier: 3,
    tierLabel: 'Tầng 3 · Tư duy HSG',
    eloRange: '1150 – 1600',
    desc: 'Đệ quy quay lui cắt nhánh, sinh nhị phân/tổ hợp/hoán vị, thao tác bitmask tập con, tự sinh test và stress-test tìm phản ví dụ.',
    prereqs: ['array_matrix'],
    pos: { x: 115, y: 420 },
    lessonIds: ['L37', 'L38', 'L39', 'L40', 'L41', 'L42'],
    examCodes: [],
    tagKeywords: ['đệ quy', 'quay lui', 'cắt nhánh', 'bitmask', 'phép bit', 'hoán vị', 'next_permutation', 'stress test', 'sinh test'],
    ready: true,
  },
  {
    id: 'prefix_diff',
    name: 'Mảng cộng dồn & Mảng hiệu (1D/2D)',
    shortName: 'Prefix & Diff Array',
    icon: '📊',
    color: '#2563eb',
    tier: 3,
    tierLabel: 'Tầng 3 · Tư duy HSG',
    eloRange: '1200 – 1650',
    desc: 'Tổng tiền tố 1D/2D, thuật toán Kadane 1D/2D (nén hàng), đếm đoạn tổng K/chia hết K bằng Hash Map và cập nhật đoạn O(1) với Mảng hiệu.',
    prereqs: ['array_matrix'],
    pos: { x: 350, y: 420 },
    lessonIds: ['L43', 'L44', 'L45', 'L46', 'L47', 'L48', 'L49', 'L50'],
    examCodes: ['DOANCON'],
    tagKeywords: ['prefix sum', 'tổng tiền tố', 'mảng cộng dồn', 'mảng hiệu', 'kadane', 'nén hàng', 'đồng dư', 'prefix sum 2d', 'mảng hiệu 2d'],
    ready: true,
  },
  {
    id: 'sort_compress_sweep',
    name: 'Sắp xếp, Nén tọa độ & Quét sự kiện',
    shortName: 'Sort & Sweep Line',
    icon: '⚡',
    color: '#ea580c',
    tier: 3,
    tierLabel: 'Tầng 3 · Tư duy HSG',
    eloRange: '1250 – 1700',
    desc: 'Sắp xếp nhiều khóa (comparator/struct), trộn dãy, đếm tần suất miền lớn, nén tọa độ (coordinate compression) và kỹ thuật quét sự kiện (Sweep Line).',
    prereqs: ['array_matrix'],
    pos: { x: 610, y: 420 },
    lessonIds: ['L51', 'L52', 'L53', 'L54', 'L61'],
    examCodes: ['TANSUAT'],
    tagKeywords: ['sắp xếp', 'comparator', 'nén tọa độ', 'sweep line', 'quét sự kiện', 'tần suất', 'merge', 'unique'],
    ready: true,
  },
  {
    id: 'combinatorics_geo',
    name: 'Tổ hợp, Xác suất & Hình học 2D',
    shortName: 'Tổ hợp & Hình học',
    icon: '🎲',
    color: '#9333ea',
    tier: 3,
    tierLabel: 'Tầng 3 · Tư duy HSG',
    eloRange: '1150 – 1650',
    desc: 'Quy tắc đếm, đếm bù, tổ hợp nCr modulo P, tam giác Pascal, Bao hàm - Loại trừ (PIE), xác suất, kỳ vọng tuyến tính và tích có hướng 2D.',
    prereqs: ['number_theory'],
    pos: { x: 880, y: 420 },
    lessonIds: ['L30', 'L31', 'L32', 'L33', 'L34', 'L35', 'L36'],
    examCodes: [],
    tagKeywords: ['tổ hợp', 'tổ hợp modulo', 'bao hàm loại trừ', 'xác suất', 'kỳ vọng', 'hình học', 'pascal', 'đếm bù', 'tích có hướng'],
    ready: true,
  },

  // ---------- TIER 4: KỸ THUẬT CẤP TỈNH & CẤU TRÚC DỮ LIỆU ----------
  {
    id: 'stack_queue_deque',
    name: 'Stack, Queue, Heap & Deque đơn điệu',
    shortName: 'Stack · Deque · Heap',
    icon: '📚',
    color: '#0891b2',
    tier: 4,
    tierLabel: 'Tầng 4 · Cấu trúc & Tối ưu',
    eloRange: '1300 – 1800',
    desc: 'Stack kiểm tra ngoặc, Monotonic Stack (Histogram), Queue vòng tròn, Priority Queue (Min/Max Heap) và Monotonic Deque tối ưu RMQ đoạn trượt.',
    prereqs: ['prefix_diff'],
    pos: { x: 140, y: 605 },
    lessonIds: ['L64', 'L65', 'L66', 'L67', 'L70', 'L71'],
    examCodes: [],
    tagKeywords: ['stack', 'monotonic stack', 'queue', 'priority_queue', 'heap', 'min-heap', 'monotonic deque', 'prefix + deque', 'histogram'],
    ready: true,
  },
  {
    id: 'two_pointers',
    name: 'Hai con trỏ & Cửa sổ trượt',
    shortName: 'Hai con trỏ & Window',
    icon: '↔️',
    color: '#059669',
    tier: 4,
    tierLabel: 'Tầng 4 · Cấu trúc & Tối ưu',
    eloRange: '1250 – 1750',
    desc: 'Kỹ thuật hai con trỏ trên dãy đã sắp xếp, đếm cặp, cửa sổ trượt cố định và cửa sổ co giãn kết hợp bảng tần suất trong O(N).',
    prereqs: ['prefix_diff', 'sort_compress_sweep'],
    pos: { x: 380, y: 605 },
    lessonIds: ['L55', 'L68', 'L69'],
    examCodes: ['HAICON'],
    tagKeywords: ['two pointers', 'hai con trỏ', 'sliding window', 'cửa sổ thay đổi', 'cửa sổ cố định'],
    ready: true,
  },
  {
    id: 'stl_set_map',
    name: 'STL: Set, Multiset, Map & Bitset',
    shortName: 'STL Set/Map/Bitset',
    icon: '📦',
    color: '#4f46e5',
    tier: 4,
    tierLabel: 'Tầng 4 · Cấu trúc & Tối ưu',
    eloRange: '1300 – 1750',
    desc: 'Khai thác sức mạnh STL C++17: std::set tìm phần tử lân cận, std::multiset phân phối tài nguyên, Hash Map và std::bitset tăng tốc O(N/64).',
    prereqs: ['sort_compress_sweep'],
    pos: { x: 615, y: 605 },
    lessonIds: ['L62', 'L63'],
    examCodes: [],
    tagKeywords: ['std::set', 'std::multiset', 'multiset', 'hash map', 'std::bitset', 'bitset', 'map', 'unordered_map'],
    ready: true,
  },
  {
    id: 'binary_search',
    name: 'Tìm kiếm nhị phân & Chặt đáp án',
    shortName: 'Chặt nhị phân',
    icon: '🎯',
    color: '#e11d48',
    tier: 4,
    tierLabel: 'Tầng 4 · Cấu trúc & Tối ưu',
    eloRange: '1250 – 1750',
    desc: 'Thành thạo lower_bound / upper_bound đếm miền và kỹ thuật kinh điển Chặt nhị phân trên đáp án (Minimax / Maximin).',
    prereqs: ['sort_compress_sweep'],
    pos: { x: 850, y: 605 },
    lessonIds: ['L56', 'L57', 'L58'],
    examCodes: ['CATGO', 'DEMCAP'],
    tagKeywords: ['lower_bound', 'upper_bound', 'nhị phân đáp án', 'chặt nhị phân', 'binary search', 'minimax', 'maximin'],
    ready: true,
  },
  {
    id: 'greedy',
    name: 'Thuật toán Tham lam & Chia đoạn',
    shortName: 'Tham lam (Greedy)',
    icon: '💡',
    color: '#d97706',
    tier: 4,
    tierLabel: 'Tầng 4 · Cấu trúc & Tối ưu',
    eloRange: '1250 – 1750',
    desc: 'Xếp lịch khoảng thời gian, chia đoạn tối ưu kết hợp chặt nhị phân và chứng minh tính đúng bằng lập luận đổi chỗ (Exchange Argument).',
    prereqs: ['sort_compress_sweep'],
    pos: { x: 1055, y: 605 },
    lessonIds: ['L59', 'L60'],
    examCodes: ['PHONGHOP'],
    tagKeywords: ['tham lam', 'greedy', 'chia đoạn', 'exchange argument', 'xếp lịch'],
    ready: true,
  },

  // ---------- TIER 5: QUY HOẠCH ĐỘNG (LINH HỒN ĐỀ THI HSG) ----------
  {
    id: 'dp_1d_lis',
    name: 'Quy hoạch động 1D, Đổi tiền & LIS',
    shortName: 'QHĐ 1D & LIS',
    icon: '🧠',
    color: '#7c3aed',
    tier: 5,
    tierLabel: 'Tầng 5 · Quy hoạch động',
    eloRange: '1350 – 1900',
    desc: 'Thiết kế trạng thái và công thức truy hồi 1D, bài toán Đổi tiền (Coin Change), DP đếm cách có/không thứ tự và Dãy con tăng dài nhất LIS O(N log N).',
    prereqs: ['prefix_diff', 'binary_search', 'greedy'],
    pos: { x: 355, y: 795 },
    lessonIds: ['L72', 'L73', 'L74', 'L79'],
    examCodes: ['CAUTHANG', 'DAYTANG'],
    tagKeywords: ['dp 1d', 'quy hoạch động', 'coin change', 'dp đếm', 'lis', 'patience sorting'],
    ready: true,
  },
  {
    id: 'dp_2d_knapsack',
    name: 'QHĐ Ba lô 0/1, Lưới 2D & Hai xâu',
    shortName: 'QHĐ 2D · Balo · LCS',
    icon: '🎒',
    color: '#c026d3',
    tier: 5,
    tierLabel: 'Tầng 5 · Quy hoạch động',
    eloRange: '1450 – 1950',
    desc: 'Ba lô 0/1 nén mảng 1D, kỹ thuật Đảo nhãn (Value-indexed Knapsack), Subset Sum Bitset, DP trên bảng lưới có vật cản, LCS và Edit Distance.',
    prereqs: ['dp_1d_lis', 'strings', 'stl_set_map'],
    pos: { x: 705, y: 795 },
    lessonIds: ['L75', 'L76', 'L77', 'L78', 'L80', 'L81'],
    examCodes: ['THUVANG', 'BALO'],
    tagKeywords: ['knapsack', 'ba lô', 'cái túi', 'knapsack đảo nhãn', 'dp lưới', 'lcs', 'edit distance', 'dp hai xâu', 'subset sum'],
    ready: true,
  },

  // ---------- TIER 6: CHINH PHỤC ĐỀ THI & CHUYÊN SÂU ĐỢT 2 ----------
  {
    id: 'exam_boss',
    name: '5 Đề Thi Chuẩn HSG Cấp Tỉnh (15 bài)',
    shortName: '5 Đề Thi HSG Tỉnh',
    icon: '🏆',
    color: '#f59e0b',
    tier: 6,
    tierLabel: 'Tầng 6 · Thực chiến & Đỉnh cao',
    eloRange: '1100 – 1850',
    desc: 'Bộ 5 đề thi mô phỏng chuẩn HSG Tin học cấp Tỉnh THPT (mỗi đề 3 bài · 180 phút · 20 điểm · 60 test Subtask) kiểm chứng toàn diện mọi kỹ năng.',
    prereqs: ['number_theory', 'two_pointers', 'binary_search', 'dp_1d_lis', 'dp_2d_knapsack'],
    pos: { x: 530, y: 980 },
    lessonIds: [],
    examCodes: ['CHIA3', 'TANSUAT', 'CAUTHANG', 'MATKHAU', 'DOANCON', 'CATGO', 'SONT', 'HAICON', 'THUVANG', 'UOCSO', 'PHONGHOP', 'BALO', 'XAUDOIXUNG', 'DEMCAP', 'DAYTANG'],
    tagKeywords: [],
    ready: true,
    isExamBoss: true,
  },
  {
    id: 'adv_queries',
    name: 'Truy vấn nâng cao (BIT · SegTree · DSU)',
    shortName: 'BIT · SegTree · DSU',
    icon: '🌲',
    color: '#10b981',
    tier: 6,
    tierLabel: 'Tầng 6 · Thực chiến & Đỉnh cao',
    eloRange: '1500 – 2000',
    desc: 'Chương 10: Cây Fenwick (BIT), Quy hoạch động tối ưu BIT, Segment Tree + Lazy Propagation, Disjoint Set Union (DSU) và Sparse Table RMQ O(1).',
    prereqs: ['stack_queue_deque', 'stl_set_map'],
    pos: { x: 185, y: 980 },
    lessonIds: ['L85', 'L86', 'L87', 'L88', 'L89', 'L90'],
    examCodes: [],
    tagKeywords: ['fenwick', 'bit', 'segment tree', 'lazy propagation', 'dsu', 'sparse table', 'rmq', 'lca'],
    ready: true,
  },
  {
    id: 'adv_strings',
    name: 'Thuật toán Xâu (KMP · Hash · Trie)',
    shortName: 'KMP · Hash · Trie',
    icon: '🔍',
    color: '#06b6d4',
    tier: 6,
    tierLabel: 'Tầng 6 · Thực chiến & Đỉnh cao',
    eloRange: '1550 – 2000',
    desc: 'Chương 11: Hàm tiền tố KMP, Z-Function, Rolling Hash so sánh xâu con O(1), Cây Trie / Binary Trie XOR và thuật toán Manacher O(N).',
    prereqs: ['dp_2d_knapsack'],
    pos: { x: 875, y: 980 },
    lessonIds: ['L91', 'L92', 'L93', 'L94', 'L95'],
    examCodes: [],
    tagKeywords: ['kmp', 'z-function', 'rolling hash', 'hash', 'trie', 'binary trie', 'manacher', 'palindrome'],
    ready: true,
  },

  // ---------- TIER 7: APEX VOI ----------
  {
    id: 'adv_voi',
    name: 'Kỹ thuật Tổng hợp & Tiền Quốc Gia (VOI)',
    shortName: 'Đỉnh cao VOI',
    icon: '👑',
    color: '#eab308',
    tier: 7,
    tierLabel: 'Tầng 7 · Quốc gia',
    eloRange: '1650 – 2150',
    desc: 'Chương 9 & 12: QHĐ đoạn (Interval DP), QHĐ đếm & Xác suất kỳ vọng, Meet-in-the-Middle, DP Bitmask, Digit DP và Lũy thừa Ma trận.',
    prereqs: ['backtrack_bitmask', 'exam_boss', 'adv_queries', 'adv_strings'],
    pos: { x: 530, y: 1145 },
    lessonIds: ['L82', 'L83', 'L84', 'L96', 'L97', 'L98', 'L99'],
    examCodes: [],
    tagKeywords: ['meet-in-the-middle', 'dp bitmask', 'bitmask', 'digit dp', 'matrix exp', 'lũy thừa ma trận', 'interval dp', 'qhđ đoạn', 'xác suất', 'kỳ vọng'],
    ready: true,
  },
];

export const SKILL_TOPICS_MAP = new Map(SKILL_TOPICS.map(t => [t.id, t]));

// Build normalized unified problem index across BOTH Official Exams (15) & Roadmap (767)
export function buildUnifiedProblemCatalog(exams = [], roadmapData = null) {
  const lessonToPrimaryTopic = new Map();
  const examCodeToTopics = new Map();
  for (const t of SKILL_TOPICS) {
    for (const lid of t.lessonIds || []) {
      if (!lessonToPrimaryTopic.has(lid)) lessonToPrimaryTopic.set(lid, t.id);
    }
    for (const ec of t.examCodes || []) {
      if (!examCodeToTopics.has(ec)) examCodeToTopics.set(ec, []);
      examCodeToTopics.get(ec).push(t.id);
    }
  }

  const allProblems = [];
  const tagCounts = new Map();

  // 1. Official 5 Exams (15 problems)
  for (const ex of exams || []) {
    (ex.problems || []).forEach((p, idx) => {
      const diffKey = p.diffClass === 'diff-easy' ? 'easy' : (p.diffClass === 'diff-med' ? 'med' : 'hard');
      const estRating = diffKey === 'easy' ? 1100 : (diffKey === 'med' ? 1350 : 1600);
      const tierClass = diffKey === 'easy' ? 'tier-basic' : (diffKey === 'med' ? 'tier-medium' : 'tier-hard');
      const tierLabel = diffKey === 'easy' ? '★★ Dễ (Câu 1)' : (diffKey === 'med' ? '★★★ Vừa (Câu 2)' : '★★★★★ Khó (Câu 3)');
      const topicIds = Array.from(new Set(examCodeToTopics.get(p.code) || ['exam_boss']));
      const primaryTopicId = topicIds.find(id => id !== 'exam_boss') || 'exam_boss';

      // Extract clean readable tags from coreTopic & diffLabel
      const cleanTopic = String(p.coreTopic || '').replace(/<[^>]+>/g, '').replace(/\$[^$]+\$/g, '').trim();
      const rawTags = cleanTopic
        .split(/[,·\/()]+/)
        .map(s => s.trim())
        .filter(s => s.length >= 2 && s.length <= 36)
        .slice(0, 4);
      if (rawTags.length === 0) rawTags.push('Đề HSG Tỉnh');
      for (const tg of rawTags) tagCounts.set(tg, (tagCounts.get(tg) || 0) + 1);

      const province = extractProvinceFromSourceExam(p.sourceExam || '');
      const searchHay = `${p.code} ${p.alias || ''} ${p.sourceExam || ''} ${province} ${p.name} ${p.coreTopic || ''} ${p.diffLabel || ''} đề ${ex.num} ${rawTags.join(' ')} ${topicIds.map(id => SKILL_TOPICS_MAP.get(id)?.name || '').join(' ')}`.toLowerCase();
      allProblems.push({
        code: p.code,
        alias: p.alias || p.code,
        sourceExam: p.sourceExam || '',
        province,
        name: p.name,
        kind: 'exam',
        sourceLabel: `Đề ${ex.num} · B${idx + 1}`,
        examId: ex.id,
        examNum: ex.num,
        chapterId: ex.id,
        lessonId: '',
        order: idx + 1,
        diffKey,
        diffLabel: p.diffLabel || '',
        rating: estRating,
        tier: tierLabel,
        tierClass,
        points: parseFloat(String(p.points).replace(',', '.')) || 7,
        pointsLabel: `${p.points}đ`,
        testCount: p.testCount || 20,
        shortDesc: p.coreTopic || '',
        tags: rawTags,
        topicIds,
        primaryTopicId,
        searchHay,
        searchHayNorm: normalizeViSearch(searchHay),
      });
    });
  }

  // 2. Roadmap Original & Provincial HSG Problems (all 12 chapters / 99 lessons)
  for (const ch of (roadmapData?.chapters || [])) {
    for (const les of (ch.lessons || [])) {
      if (!les.ready) continue;
      const primaryTopicId = lessonToPrimaryTopic.get(les.id) || 'cpp_basics';
      for (const p of (les.problems || [])) {
        const tags = Array.isArray(p.tags) ? p.tags : [];
        const tagsLower = tags.map(x => String(x).toLowerCase());
        const topicSet = new Set([primaryTopicId]);

        // Cross-tag secondary topics when problem tags explicitly match another topic!
        for (const t of SKILL_TOPICS) {
          if (!t.ready || t.isExamBoss || t.id === primaryTopicId) continue;
          if ((t.tagKeywords || []).some(kw => tagsLower.some(tl => tl === kw || tl.includes(kw)))) {
            topicSet.add(t.id);
          }
        }
        const topicIds = Array.from(topicSet);
        for (const tg of tags) tagCounts.set(tg, (tagCounts.get(tg) || 0) + 1);

        const diffKey = p.rating <= 1150 ? 'easy' : (p.rating <= 1550 ? 'med' : 'hard');
        const province = extractProvinceFromSourceExam(p.sourceExam || '');
        const searchHay = `${p.code} ${p.alias || ''} ${p.sourceExam || ''} ${province} ${p.name} ${p.shortDesc || ''} chuyên đề ${les.num} bài ${les.num} ${les.id} ${les.title} ${ch.id} ${ch.title} ${p.tier || ''} ${p.rating} ${tags.join(' ')} ${topicIds.map(id => SKILL_TOPICS_MAP.get(id)?.name || '').join(' ')}`.toLowerCase();
        allProblems.push({
          code: p.code,
          alias: p.alias || p.code,
          sourceExam: p.sourceExam || '',
          province,
          name: p.name,
          kind: 'roadmap',
          sourceLabel: `C${String(ch.num).padStart(2, '0')} · CĐ ${String(les.num).padStart(2, '0')}`,
          examId: ch.id,
          chapterId: ch.id,
          chapterNum: ch.num,
          chapterTitle: ch.shortTitle || ch.title,
          lessonId: les.id,
          lessonNum: les.num,
          lessonTitle: les.title,
          order: p.order || 1,
          diffKey,
          diffLabel: p.tier || '',
          rating: Number(p.rating || 1000),
          tier: p.tier || '★★ Cơ bản',
          tierClass: p.tierClass || 'tier-basic',
          points: Number(p.points || 100),
          pointsLabel: `${p.points || 100}đ`,
          testCount: p.testCount || 20,
          shortDesc: p.shortDesc || '',
          tags,
          topicIds,
          primaryTopicId,
          searchHay,
          searchHayNorm: normalizeViSearch(searchHay),
        });
      }
    }
  }

  // Build topic -> problem lists map
  const problemsByTopic = new Map();
  for (const t of SKILL_TOPICS) problemsByTopic.set(t.id, []);
  for (const item of allProblems) {
    for (const tid of item.topicIds) {
      if (problemsByTopic.has(tid)) problemsByTopic.get(tid).push(item);
    }
  }
  // Sort each topic's problem list by rating ascending (easy -> hard)
  for (const list of problemsByTopic.values()) {
    list.sort((a, b) => (a.rating - b.rating) || a.code.localeCompare(b.code));
  }

  // Build province -> problem lists map across all 63 provinces of Vietnam
  const problemsByProvince = new Map();
  for (const prov of VIETNAM_63_PROVINCES) problemsByProvince.set(prov, []);
  let provincialCount = 0;
  for (const item of allProblems) {
    if (item.sourceExam) provincialCount++;
    if (item.province && problemsByProvince.has(item.province)) {
      problemsByProvince.get(item.province).push(item);
    }
  }
  for (const list of problemsByProvince.values()) {
    list.sort((a, b) => (a.rating - b.rating) || a.code.localeCompare(b.code));
  }
  const provincesCoveredCount = Array.from(problemsByProvince.values()).filter(list => list.length > 0).length;

  // Popular tags list (sorted by frequency)
  const popularTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
    .map(([tag, count]) => ({ tag, count }));

  return {
    allProblems,
    byCode: new Map(allProblems.map(p => [p.code, p])),
    problemsByTopic,
    problemsByProvince,
    provincialCount,
    provincesCoveredCount,
    popularTags,
  };
}

// Compute deterministic Daily Challenge (2 picks: 1 Foundation/Medium + 1 Challenge/Hard)
export function getDailyChallengeProblems(catalog, dateInput = new Date()) {
  if (!catalog || !catalog.allProblems.length) return [];
  const y = dateInput.getFullYear();
  const m = dateInput.getMonth() + 1;
  const d = dateInput.getDate();
  const seedBase = y * 10000 + m * 100 + d;

  const hashPick = (arr, salt) => {
    if (!arr.length) return null;
    let x = (seedBase ^ salt) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    return arr[x % arr.length];
  };

  const poolWarmup = catalog.allProblems.filter(p => p.rating >= 900 && p.rating <= 1300);
  const poolChallenge = catalog.allProblems.filter(p => p.rating >= 1350 && p.rating <= 1800);
  const pick1 = hashPick(poolWarmup, 0x9e3779b9);
  const pick2 = hashPick(poolChallenge, 0x85ebca6b);
  return [
    pick1 ? { ...pick1, dailyRole: 'Khởi động hôm nay', dailyBadge: '☀ Khởi động' } : null,
    pick2 ? { ...pick2, dailyRole: 'Thử thách nâng trình', dailyBadge: '🔥 Thử thách' } : null,
  ].filter(Boolean);
}

// Smart next-problem recommendation engine based on student's current AC frontier
export function getSmartRecommendedProblems(catalog, isSolvedFn, bookmarksSet = new Set(), maxItems = 4) {
  if (!catalog || !catalog.allProblems.length) return [];
  const solvedRatings = [];
  for (const p of catalog.allProblems) {
    if (isSolvedFn(p.code)) solvedRatings.push(p.rating);
  }
  const avgSolvedRating = solvedRatings.length
    ? solvedRatings.reduce((a, b) => a + b, 0) / solvedRatings.length
    : 850;
  const maxSolvedRating = solvedRatings.length ? Math.max(...solvedRatings) : 950;
  const targetMin = Math.max(800, Math.round((avgSolvedRating - 50) / 50) * 50);
  const targetMax = Math.min(1950, Math.max(targetMin + 200, Math.round((maxSolvedRating + 120) / 50) * 50));

  const picks = [];
  const used = new Set();

  const addPick = (prob, reason) => {
    if (!prob || used.has(prob.code)) return;
    used.add(prob.code);
    picks.push({ ...prob, recReason: reason });
  };

  // 1. First unsolved bookmarked problem
  for (const code of bookmarksSet) {
    const p = catalog.byCode.get(code);
    if (p && !isSolvedFn(p.code)) {
      addPick(p, '⭐ Trong danh sách đã lưu');
      break;
    }
  }

  // 2. Next unsolved problem in the student's active frontier topic
  const liveTopics = SKILL_TOPICS.filter(t => t.ready && !t.isExamBoss);
  for (const t of liveTopics) {
    if (picks.length >= maxItems) break;
    const list = catalog.problemsByTopic.get(t.id) || [];
    const doneCnt = list.filter(p => isSolvedFn(p.code)).length;
    if (doneCnt > 0 && doneCnt < list.length) {
      const next = list.find(p => !isSolvedFn(p.code) && p.rating >= targetMin - 100);
      if (next) addPick(next, `Tiếp tục ${t.shortName} (${doneCnt}/${list.length} AC)`);
    }
  }

  // 3. Frontier problems matching student's current ELO band
  const bandCandidates = catalog.allProblems
    .filter(p => !isSolvedFn(p.code) && !used.has(p.code) && p.rating >= targetMin && p.rating <= targetMax)
    .sort((a, b) => Math.abs(a.rating - (targetMin + 100)) - Math.abs(b.rating - (targetMin + 100)));

  for (const p of bandCandidates) {
    if (picks.length >= maxItems) break;
    const topic = SKILL_TOPICS_MAP.get(p.primaryTopicId);
    addPick(p, `Phù hợp trình độ (~${p.rating}) · ${topic?.shortName || p.sourceLabel}`);
  }

  // 4. Fallback: earliest unsolved problems
  if (picks.length < maxItems) {
    for (const p of catalog.allProblems) {
      if (picks.length >= maxItems) break;
      if (!isSolvedFn(p.code) && !used.has(p.code)) {
        addPick(p, 'Bắt đầu chinh phục');
      }
    }
  }

  return picks.slice(0, maxItems);
}
