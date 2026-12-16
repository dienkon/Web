// Comprehensive step-by-step user guides for all 31 ChemDex modules & tools.
// Consumed dynamically by platform/sidebar.js and contextual help buttons in Lab 2D / Lab 3D.

export const TOOL_GUIDES = [
  // ==================== 9 PHÂN HỆ CHÍNH ====================
  {
    id: 'periodic-table',
    href: '/',
    category: 'Phân hệ Chính',
    title: '1. Bảng Tuần Hoàn & Hồ Sơ 118 Nguyên Tố',
    badge: 'Heatmap + Audio IUPAC + Tinh thể',
    color: '#60a5fa',
    purpose: 'Tra cứu trực quan toàn bộ 118 nguyên tố hóa học theo chuẩn IUPAC, so sánh quy luật tuần hoàn bằng bản đồ nhiệt và xem cấu hình electron, đồng vị, trạng thái tồn tại và mô hình tinh thể 3D.',
    steps: [
      'Dùng thanh lọc phía trên để lọc nhanh theo nhóm nguyên tố (kim loại kiềm, halogen, khí hiếm…), chu kỳ 1–7, khối s/p/d/f hoặc trạng thái ở nhiệt độ tùy chỉnh.',
      'Chuyển chế độ Bản đồ nhiệt (Heatmap) theo Độ âm điện, Bán kính nguyên tử, Năng lượng ion hóa hoặc Khối lượng riêng để nhìn rõ xu hướng biến đổi tuần hoàn.',
      'Nhấp vào bất kỳ ô nguyên tố nào để mở Hồ sơ chi tiết gồm cấu hình electron, số oxi hóa phổ biến, năng lượng ion hóa các nấc, ứng dụng thực tế và nút Phát âm chuẩn IUPAC.',
      'Bấm nút Cấu trúc 3D hoặc Tài liệu số ngay trong thẻ nguyên tố để xem mạng tinh thể và bài đọc chuyên sâu liên kết.',
      'Bấm nút Trợ lý Hóa học (góc dưới phải) để hỏi nhanh tính chất, đồng vị hoặc so sánh hai nguyên tố.',
    ],
    example: {
      input: 'Chọn nguyên tố Fe (Z = 26) -> Bật Heatmap "Độ âm điện" -> Kéo thanh nhiệt độ lên 1600 °C',
      output: 'Fe chuyển trạng thái lỏng (T_nc = 1538 °C), hiện cấu hình [Ar] 3d⁶ 4s², số oxi hóa +2/+3 và liên kết 3D tinh thể BCC.',
    },
    formulas: [
      'Số hiệu nguyên tử Z = số proton = số electron (nguyên tử trung hòa)',
      'Số khối A = Z + N (tổng proton + neutron)',
      'Nguyên tử khối trung bình = Σ(A_i × % đồng vị_i) / 100',
    ],
    tips: [
      'Nhấn phím Ctrl + K (hoặc Cmd + K) ở bất kỳ đâu để tìm nhanh nguyên tố, hợp chất hoặc công cụ.',
      'Trên điện thoại, chạm nút "Xem dạng danh sách" nếu muốn cuộn nhanh từng nguyên tố mà không cần zoom ngang.',
    ],
  },
  {
    id: 'digital-library',
    href: '/trung-tam/tai-lieu-so/',
    category: 'Phân hệ Chính',
    title: '2. Trung Tâm Tài Liệu Số',
    badge: '1.500+ Hồ sơ chất + SGK + Quiz',
    color: '#34d399',
    purpose: 'Thư viện chuyên khảo và hồ sơ hóa chất chuẩn nguồn mở, phân theo khối lớp và 3 bộ SGK GDPT 2018 (Kết Nối Tri Thức, Chân Trời Sáng Tạo, Cánh Diều), tích hợp bài tập trắc nghiệm kiểm tra nhanh.',
    steps: [
      'Chọn bộ lọc Khối lớp (10 / 11 / 12), Chuyên đề hoặc Danh mục (Hồ sơ chất, Câu chuyện hóa học, Tiểu sử nhà khoa học).',
      'Gõ tên tiếng Việt, tiếng Anh hoặc công thức hóa học (ví dụ: H2SO4, CuSO4, Glucozo, Lavoisier) vào ô tìm kiếm.',
      'Mở bài đọc để xem phương trình phản ứng có nguồn dẫn, hình ảnh minh họa, mô hình 3D nhúng và bài tập vận dụng có giải thích.',
      'Cuộn xuống cuối mỗi bài để làm nhanh bộ câu hỏi ôn tập và hệ thống tự động lưu tiến độ đọc dở.',
    ],
    example: {
      input: 'Tìm "H2SO4" -> Mở "Hồ sơ Axit Sunfuric" -> Xem mục Phản ứng đặc trưng & Bài tập cuối bài',
      output: 'Hiển thị đầy đủ tính háo nước, tính oxi hóa của H2SO4 đặc, nút mở thẳng mô phỏng trong Lab 3D và bộ câu hỏi kiểm tra.',
    },
    formulas: [
      'Tự động liên kết công thức phân tử -> Khối lượng mol M (g/mol) -> Mô hình 3D PubChem / COD',
    ],
    tips: [
      'Các phương trình đạt chuẩn thực hành có kèm nút "Mở trong Phòng thí nghiệm" để quan sát hiện tượng trực tiếp.',
    ],
  },
  {
    id: 'community',
    href: '/trung-tam/cong-dong/',
    category: 'Phân hệ Chính',
    title: '3. Cộng Đồng Chia Sẻ Kiến Thức',
    badge: 'Hỏi đáp + Upvote + Gọi ChemAI',
    color: '#38bdf8',
    purpose: 'Diễn đàn trao đổi bài tập Hóa học THPT & Đại học, chia sẻ mẹo giải nhanh, bình chọn lời giải hay nhất và gọi Trợ lý ChemAI phân tích hướng giải trực tiếp trong bài đăng.',
    steps: [
      'Chọn thẻ chủ đề (Vô cơ, Hữu cơ, Hóa lý, Ôn thi THPT…) hoặc tìm kiếm câu hỏi tương tự đã có lời giải.',
      'Bấm "Đăng câu hỏi mới", nhập đề bài rõ dữ kiện (có thể ghi công thức H2SO4, KMnO4…) và gắn đúng thẻ chuyên mục.',
      'Trong trang chi tiết bài viết, đọc các câu trả lời hoặc bấm nút "Gọi ChemAI gợi ý" để nhận phân tích định hướng từng bước.',
      'Bình chọn (Upvote) cho lời giải chính xác, rõ ràng nhất để giúp cộng đồng dễ tìm.',
    ],
    example: {
      input: 'Đăng câu hỏi: "Cho 11,2 g Fe vào dung dịch HNO3 loãng dư thu được bao nhiêu lít NO (đkc)?" -> Gọi ChemAI',
      output: 'ChemAI hướng dẫn lập bán phản ứng bảo toàn electron: 3 × n(Fe) = 3 × n(NO) => n(NO) = 0,2 mol => V = 4,958 L.',
    },
    formulas: [
      'Mẹo: Ghi rõ điều kiện nhiệt độ, đặc/loãng, đktc (22,4 L/mol) hay đkc 25°C – 1 bar (24,79 L/mol).',
    ],
    tips: [
      'Ưu tiên tự thử giải và ghi đoạn đang vướng để cộng đồng và ChemAI chỉ ra đúng lỗi sai nhanh nhất.',
    ],
  },
  {
    id: 'tools-hub',
    href: '/tien-ich/',
    category: 'Phân hệ Chính',
    title: '4. Trung Tâm Tiện Ích Học Tập',
    badge: '22 Công cụ + Tra cứu Offline',
    color: '#60a5fa',
    purpose: 'Cổng tập trung toàn bộ 22 công cụ tính toán, cân bằng phương trình, phân tích phổ và tra cứu lý thuyết Hóa học, hoạt động mượt mà ngay cả khi mất mạng (Offline PWA).',
    steps: [
      'Gõ từ khóa công cụ cần dùng (ví dụ: "pH", "chuỗi", "bảo toàn e", "phổ IR", "tính tan") vào ô tìm kiếm nhanh phía trên.',
      'Hoặc bấm các nhóm lọc: Phương trình, Tính toán Đại cương, Hóa Lý & Phân tích, Tra cứu Lý thuyết.',
      'Dùng khung "Tra cứu chất Offline" ngay đầu trang để nhập công thức bất kỳ và kiểm tra khối lượng mol, dãy đồng đẳng, thành phần ion và các phản ứng liên quan trong kho 11.245+ phương trình.',
      'Nhấp vào thẻ công cụ tương ứng để mở giao diện tính toán chuyên biệt.',
    ],
    example: {
      input: 'Nhập "CuSO4" vào ô Tra cứu nhanh ở Trung tâm Tiện ích',
      output: 'Hiện khối lượng mol 159,61 g/mol, cặp ion Cu²⁺ + SO₄²⁻, danh sách phản ứng đặc trưng và liên kết mở mô hình 3D.',
    },
    formulas: [
      'Mọi công cụ đều cho phép mở lại hướng dẫn chi tiết riêng bằng nút dấu ? trên thanh điều hướng.',
    ],
    tips: [
      'Phân biệt chữ hoa – chữ thường khi nhập công thức: CO là cacbon monoxit, còn Co là nguyên tố Coban!',
    ],
  },
  {
    id: 'structures-3d',
    href: '/tien-ich/cau-truc-3d/',
    category: 'Phân hệ Chính',
    title: '5. Cấu Trúc 3D & Tự Lắp Ghép Phân Tử',
    badge: '1.500+ Mô hình + Orbital + Đo góc',
    color: '#34d399',
    purpose: 'Quan sát cấu trúc không gian 3D của phân tử hữu cơ, vô cơ, mạng tinh thể khoáng vật, đám mây Orbital nguyên tử và tự tay lắp ghép phân tử để kiểm tra hóa trị & hình học VSEPR.',
    steps: [
      'Chọn chất từ danh mục bên trái hoặc gõ công thức / tên tiếng Anh / tiếng Việt (ví dụ: H2O, C6H6, Glucose, NaCl crystal).',
      'Kéo chuột trái (hoặc 1 ngón tay) để xoay mô hình 360°, cuộn chuột (hoặc chụm 2 ngón) để phóng to/thu nhỏ.',
      'Chuyển kiểu hiển thị: Que & Cầu (Ball & Stick), Chiếm không gian (Space-filling / VDW), Khung dây hoặc Bề mặt tĩnh điện.',
      'Bật công cụ Đo khoảng cách / Đo góc liên kết rồi lần lượt nhấp vào 2 hoặc 3 nguyên tử trên mô hình để xem độ dài liên kết (Å) và góc (°).',
      'Chuyển sang tab "Tự lắp ghép" hoặc "Orbital 3D" để tự gắn nguyên tử C/H/O/N và xem dạng s, p, d, f trong không gian.',
    ],
    example: {
      input: 'Chọn CH4 (Methane) -> Bật công cụ Đo góc -> Chọn liên tiếp 3 nguyên tử H–C–H',
      output: 'Hiển thị góc liên kết tứ diện chuẩn 109,5° và độ dài liên kết C–H ≈ 1,09 Å.',
    },
    formulas: [
      'Hình học VSEPR: AX₂ (180° thẳng), AX₃ (120° tam giác phẳng), AX₄ (109,5° tứ diện), AX₂E₂ (H₂O ≈ 104,5°)',
    ],
    tips: [
      'Nếu cần tìm chất chưa có sẵn offline, gõ tên tiếng Anh vào ô tìm PubChem để tải trực tiếp tọa độ 3D chuẩn thực nghiệm.',
    ],
  },
  {
    id: 'lab-2d',
    href: '/lab-2d/',
    category: 'Phân hệ Chính',
    title: '6. Phòng Thí Nghiệm Ảo 2D',
    badge: '11.245+ PƯ + 131 Bài SGK + Lọ Mất Nhãn',
    color: '#38bdf8',
    purpose: 'Phòng thí nghiệm Hóa học 2D trực quan tốc độ cao với kho hơn 11.245 phương trình cân bằng chuẩn, 131 bài thực hành SGK, mô phỏng chuẩn độ pH, phổ UV-Vis, độ dẫn điện và trò chơi nhận biết Lọ mất nhãn.',
    steps: [
      'Mở Kho Hóa Chất & Dụng Cụ bên trái (trên desktop hiển thị sẵn; trên điện thoại chạm nút "Kho"). Chọn tab Dụng cụ để thêm Cốc 250 mL, Bình tam giác, Ống nghiệm, Đèn Bunsen, Bếp khuấy từ hoặc Buret lên bàn.',
      'Chuyển sang tab Hóa chất, kéo-thả (hoặc nhấp chọn bình rồi bấm "+") để rót axit, bazơ, muối, kim loại hoặc chất chỉ thị vào bình đang chọn.',
      'Dùng thanh công cụ phía dưới (Bàn tay, Pipet, Đũa khuấy, Thìa xúc, Giấy quỳ, Bọt biển) hoặc nhấp vào bình để Rót sang bình khác, Đun nóng, Khuấy, Đậy nút, Nối ống dẫn khí 2 bình.',
      'Quan sát Bảng Thông Số Bình bên phải gồm: Thể tích, Khối lượng, Nhiệt độ, pH, Độ dẫn κ, Thông số Hóa lý Toàn diện (I, γ±, a_w, P_vap, T_b, T_f, Π) và danh sách phương trình xảy ra.',
      'Bấm "Kho 11K+ PƯ" trên thanh tiêu đề để tra cứu 11.245+ phản ứng, lọc theo hiện tượng (Kết tủa, Sinh khí, Đun nóng, Xúc tác, Hữu cơ) và bấm "Chạy trên bàn 2D" để tự động pha chế!',
      'Thử thách bản thân với nút "Lọ mất nhãn" (nhỏ thuốc thử nhận biết 6 chặng vô cơ & hữu cơ) hoặc mở "Trợ lý AI" để giải thích hiện tượng.',
    ],
    example: {
      input: 'Thêm Cốc 250 mL -> Rót 25 mL AgNO3 0,1M + 25 mL NaCl 0,1M -> Xem Bảng Thông số bên phải',
      output: 'Xuất hiện kết tủa trắng vón cục AgCl↓ lắng xuống đáy cốc, hiện phương trình AgNO₃ + NaCl → AgCl↓ + NaNO₃ kèm đầy đủ thông số pH, lực ion I, độ dẫn κ và T_b/T_f.',
    },
    formulas: [
      'Bảo toàn khối lượng & nguyên tố tuyệt đối (sai số ≤ 10⁻⁹ mol)',
      'Độ dẫn Kohlrausch κ = Σ c_i λ_i, lực ion I = ½ Σ c_i z_i², hệ số hoạt độ Davies γ±',
      'Áp suất thẩm thấu Π = φ·c·R·T, độ tăng điểm sôi ΔT_b = K_b·m·φ, độ hạ điểm đông ΔT_f = K_f·m·φ',
    ],
    tips: [
      'Nhấn Ctrl+Z / Ctrl+Y để Hoàn tác / Làm lại nhanh mọi thao tác pha chế.',
      'Với phản ứng cần đun nóng (Cu + H2SO4 đặc, tráng bạc, nhiệt phân…), hãy kéo Đèn Bunsen hoặc Bếp điện đặt ngay dưới đáy bình rồi bật nhiệt!',
    ],
  },
  {
    id: 'lab-3d',
    href: '/lab-3d/',
    category: 'Phân hệ Chính',
    title: '7. Phòng Thí Nghiệm 3D Tương Tác',
    badge: 'Đồ họa 3D PBR + Giải mọi thông số',
    color: '#22d3ee',
    purpose: 'Mô phỏng phòng thí nghiệm 3D chân thực với thủy tinh borosilicate chuẩn vật lý, động lực học chất lỏng rót-trộn-sôi, thiết bị phân tích 3D (cân, pH kế, buret, sinh hàn, đèn cồn) và Bộ Giải Hóa Lý Toàn Diện tính được mọi thông số cho bất kỳ hỗn hợp nào.',
    steps: [
      'Mở bảng Dụng cụ & Hóa chất (góc trái) để đặt bình thí nghiệm (Cốc, Bình cầu, Ống nghiệm, Bình định mức, Phễu chiết, Đèn cồn, Bếp điện) lên mặt bàn 3D.',
      'Kéo lọ hóa chất thả trực tiếp vào bình hoặc nhấp vào hóa chất rồi chọn liều lượng (mL hoặc g) để thêm vào bình đang chọn.',
      'Thao tác trong không gian 3D: kéo chuột phải / 1 ngón để xoay góc nhìn, cuộn chuột để zoom. Bật chế độ "Di chuyển" để nhấc bình lại gần bình khác rồi thả (hoặc bấm chuột giữa + lăn chuột) để nghiêng rót dòng chất lỏng 3D thực tế.',
      'Nhấp vào bình bất kỳ để mở Bảng Thông Tin Bình bên phải: theo dõi Thể tích, Nhiệt độ, pH thực tế, và mở mục "Thông số Hóa lý & Nhiệt động Toàn diện" để xem đầy đủ pH/pOH, [H⁺], lực ion I, γ±, hoạt độ nước a_w, P_vap, T_b, T_f, Π, độ dẫn κ, thế oxi hóa E_h, ρ, η, C_p và TDS.',
      'Bấm nút "Truy vấn AI (Thông số & Thao tác)" trong bảng Thông tin bình để nhận giải thích cơ chế phản ứng, nhiệt động học và đặt câu hỏi chuyên sâu ngay trên hỗn hợp hiện có.',
      'Mở tab "Kho phản ứng" để tra cứu 11.245+ phương trình & 15.000 chuỗi 3 bước và bấm "Thử trên bàn 3D" hoặc chọn chế độ "Tự động" để xem thí nghiệm trình diễn chuẩn.',
    ],
    example: {
      input: 'Thêm Bình tam giác 250 mL -> Thêm 10 mL H2O + KMnO4 + H2O2 (30%) -> Mở Bảng Thông tin bình & bấm "Truy vấn AI"',
      output: 'Hệ thống giải ngay pH, hoạt độ nước a_w, T_b, T_f, áp suất thẩm thấu Π, thế oxi hóa E_h (MnO₄⁻/Mn²⁺) và trả về phương trình 2KMnO₄ + 3H₂O₂ → 2MnO₂↓ + 3O₂↑ + 2KOH + 2H₂O.',
    },
    formulas: [
      'Cân bằng điện tích tổng quát + thủy phân cation kim loại (Fe³⁺, Al³⁺, Cu²⁺…)',
      'Hoạt độ Davies–Raoult mở rộng cho dung dịch loãng & đậm đặc + dung môi bay hơi (H₂O₂, C₂H₅OH, NH₃…)',
      'Phương trình Nernst: E_h = E° + (RT/nF)·ln(Q) xác định thế oxi hóa–khử theo pH và nồng độ',
    ],
    tips: [
      'Nếu muốn đổ hóa chất chính xác đến từng giọt, chọn công cụ Pipet hoặc Buret trên thanh công cụ.',
      'Khi pha axit đặc (H2SO4 đặc), luôn rót từ từ axit vào nước — tuyệt đối không đổ ngược lại để tránh bắn hóa chất và sốc nhiệt vỡ bình!',
    ],
  },
  {
    id: 'lab-safety',
    href: '/lab-safety/',
    category: 'Phân hệ Chính',
    title: '8. An Toàn Phòng Lab & Giải Cứu 8 Màn',
    badge: 'Mini-game 8 màn + Bảng GHS + Kỵ nhau',
    color: '#10b981',
    purpose: 'Rèn luyện kỹ năng xử lý sự cố hóa chất chuẩn quy trình an toàn phòng thí nghiệm qua mini-game 8 màn, bảng tra cứu cặp hóa chất kỵ nhau và hệ thống nhãn cảnh báo GHS quốc tế.',
    steps: [
      'Đọc nhanh sơ đồ nguyên tắc an toàn cơ bản (đồ bảo hộ PPE: kính, găng tay, áo blouse, tủ hút khí độc).',
      'Vào Mini-game "Giải cứu phòng thí nghiệm" từ Màn 1 đến Màn 8: di chuyển nhân vật, chọn đúng dụng cụ ứng phó (cát khô, bình CO₂, NaHCO₃ trung hòa axit, vòi rửa mắt…) trước khi hết thời gian.',
      'Mở mục "Tra cứu Hóa chất Kỵ nhau" để chọn 2 hóa chất và kiểm tra ngay nguy cơ cháy nổ, sinh khí độc Cl₂/HCN/NO₂ khi trộn nhầm.',
      'Tra cứu ý nghĩa 9 hình tượng cảnh báo GHS (Cháy, Oxi hóa, Ăn mòn, Độc cấp tính, Nguy hại môi trường…).',
    ],
    example: {
      input: 'Tra cứu cặp kỵ nhau: "NaClO (Nước Javen)" + "HCl (Axit clohiđric)"',
      output: 'Cảnh báo ĐỎ: Giải phóng khí Clo (Cl₂) cực độc gây tổn thương hô hấp — tuyệt đối không trộn chung chất tẩy rửa!',
    },
    formulas: [
      'Quy tắc pha loãng axit: "Axit vào nước, đừng làm ngược lại" (Acid into Water)',
      'Cháy kim loại kiềm (Na, K): KHÔNG dùng nước hoặc bình CO₂ — dùng cát khô hoặc bột chữa cháy loại D!',
    ],
    tips: [
      'Hoàn thành từng màn với điểm an toàn cao để mở khóa đầy đủ 8 tình huống thực chiến.',
    ],
  },
  {
    id: 'arena',
    href: '/dau-truong/',
    category: 'Phân hệ Chính',
    title: '9. Đấu Trường Hóa Học (Arena)',
    badge: 'Solo + Phòng thi + Sổ tay câu sai',
    color: '#facc15',
    purpose: 'Luyện phản xạ trắc nghiệm Hóa học THPT theo phong cách đấu trường game: chơi Khách 1 chạm không cần đăng ký, tạo phòng thi cùng bạn bè/lớp học, chuỗi ngày Streak và ôn lại các câu từng làm sai.',
    steps: [
      'Bấm "Chơi Khách ngay" (hoặc đăng nhập để lưu bảng xếp hạng) rồi chọn chế độ: Luyện tập Solo, Thử thách hằng ngày hoặc Tạo/Vào phòng đấu.',
      'Chọn khối lớp / chuyên đề mục tiêu và độ khó câu hỏi (Cơ bản, Vận dụng, Vận dụng cao).',
      'Trả lời nhanh từng câu hỏi trong thời gian đếm ngược để nhận điểm thưởng tốc độ và giữ chuỗi Combo.',
      'Sau mỗi trận, xem giải thích chi tiết từng câu và mở "Sổ tay câu sai" để làm lại đúng những kiến thức còn yếu.',
    ],
    example: {
      input: 'Tạo phòng đấu -> Chọn chủ đề "Hóa 12 – Este & Lipit" -> 15 câu -> Gửi mã phòng cho lớp',
      output: 'Sinh bộ đề 15 câu chuẩn kiến thức kèm bảng điểm trực tiếp và thống kê tỉ lệ đúng từng câu.',
    },
    formulas: [
      'Điểm = Điểm cơ bản + Thưởng tốc độ + Hệ số chuỗi đúng liên tiếp (Combo Streak)',
    ],
    tips: [
      'Duy trì 5 phút "Thử thách hằng ngày" mỗi ngày để tích lũy Streak và ôn đều 3 khối 10–11–12.',
    ],
  },

  // ==================== 6 CÔNG CỤ PHƯƠNG TRÌNH ====================
  {
    id: 'nhan-dien-pthh-thong-minh',
    href: '/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/',
    category: 'Phương trình',
    title: '10. Nhận Diện PTHH Thông Minh (OCR & Cân Bằng)',
    badge: 'Quét ảnh + Kho 11.245+ PƯ',
    color: '#ec4899',
    purpose: 'Chụp ảnh hoặc nhập văn bản phương trình hóa học chưa cân bằng để hệ thống tự nhận diện, cân bằng chính xác bằng đại số tuyến tính (phân số nguyên tối giản), xác định chất oxi hóa – chất khử và đối chiếu với kho 11.245+ phương trình.',
    steps: [
      'Cách 1 (Nhập chữ): Gõ phương trình chưa cân bằng vào ô nhập, ví dụ: KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O (dùng -> hoặc =).',
      'Cách 2 (Quét ảnh): Tải ảnh chụp đề bài/vở ghi lên khung OCR để tự động tách phương trình hóa học.',
      'Bấm "Cân bằng & Phân tích" để nhận hệ số nguyên tối giản, kiểm tra bảo toàn từng nguyên tố, chỉ rõ chất oxi hóa, chất khử và số electron trao đổi.',
      'Mở mục "Kho mẫu đối chiếu" bên dưới để lọc trong 11.245+ phương trình chuẩn theo công thức hoặc chủ đề và bấm "Nạp mẫu chưa cân bằng" để luyện tập.',
    ],
    example: {
      input: 'Cu + HNO3 -> Cu(NO3)2 + NO + H2O',
      output: '3Cu + 8HNO₃ → 3Cu(NO₃)₂ + 2NO↑ + 4H₂O (Chất khử: Cu, Chất oxi hóa: HNO₃, trao đổi 6e).',
    },
    formulas: [
      'Giải hệ phương trình bảo toàn nguyên tố Ax = 0 trên trường số hữu tỉ ℚ (không bao giờ làm tròn sai hệ số).',
    ],
    tips: [
      'Nhập đúng chữ hoa/thường cho ký hiệu nguyên tố (Cu chứ không phải cu; Cl chứ không phải CL).',
      'Khi chụp ảnh OCR, giữ giấy phẳng, đủ sáng và chụp gọn vùng chứa phương trình để đạt độ chính xác cao nhất.',
    ],
  },
  {
    id: 'chuoi-phan-ung',
    href: '/tien-ich/phuong-trinh/chuoi-phan-ung/',
    category: 'Phương trình',
    title: '11. Phân Tích & Tạo Chuỗi Phản Ứng',
    badge: '15.000 Chuỗi 3 bước + Tìm đường',
    color: '#ec4899',
    purpose: 'Tự động viết đầy đủ phương trình, điều kiện và hiện tượng cho một sơ đồ chuyển hóa cho sẵn, HOẶC tự tìm đường chuyển hóa hóa học ngắn nhất / đủ số bước giữa hai chất bất kỳ từ kho 11.245+ phản ứng.',
    steps: [
      'Tab "Phân tích chuỗi": Nhập sơ đồ chuyển hóa cách nhau bởi dấu -> (ví dụ: Fe -> FeCl2 -> Fe(OH)2 -> Fe(OH)3 -> Fe2O3) rồi bấm Phân tích.',
      'Tab "Tạo chuỗi": Nhập Chất đầu (ví dụ: Cu), Chất cuối (ví dụ: Cu(OH)2) và Số bước tối thiểu (1–8) để hệ thống tìm đường đi có thật trong kho phản ứng.',
      'Mở "Kho chuỗi mẫu" để duyệt 15.000 chuỗi 3 bước được lọc theo chất đầu, chất trung gian, chất cuối hoặc chủ đề.',
      'Đọc kỹ từng bước: phương trình đã cân bằng, điều kiện nhiệt độ/xúc tác, lưu ý tách chất (lọc, rửa, cô cạn) và nguồn tài liệu tham khảo.',
    ],
    example: {
      input: 'Phân tích: CaCO3 -> CaO -> Ca(OH)2 -> CaCl2 -> CaCO3',
      output: 'Trả về đủ 4 phương trình cân bằng, ghi rõ bước 1 nung nóng (~900°C), bước 2 tôi vôi, bước 3 tác dụng HCl, bước 4 kết tủa với Na2CO3.',
    },
    formulas: [
      'Tìm đường trên đồ thị chuyển hóa nguyên tố có trọng số, bảo đảm mỗi mũi tên là một phản ứng thật đã kiểm chứng bảo toàn nguyên tử.',
    ],
    tips: [
      'Nếu không tìm thấy chuyển hóa trực tiếp 1 bước, hãy tăng "Số bước tối thiểu" lên 2–4 để hệ thống gợi ý chất trung gian hợp lý.',
    ],
  },
  {
    id: 'xac-dinh-so-oxi-hoa',
    href: '/tien-ich/phuong-trinh/so-oxi-hoa/',
    category: 'Phương trình',
    title: '12. Xác Định Số Oxi Hóa',
    badge: 'Phân tử + Ion đa nguyên tử',
    color: '#ec4899',
    purpose: 'Tính nhanh và trình bày chi tiết các bước xác định số oxi hóa của mọi nguyên tố trong hợp chất vô cơ, hữu cơ, muối phức hoặc ion đa nguyên tử.',
    steps: [
      'Nhập công thức hóa học của chất hoặc ion vào ô nhập (ví dụ: KMnO4, K2Cr2O7, Fe3O4, NH4NO3, SO4^2-, Cr2O7^2-).',
      'Hoặc chọn nhanh các mẫu kinh điển có sẵn bên dưới ô nhập để xem cách giải mẫu.',
      'Bấm "Xác định" để xem số oxi hóa của từng nguyên tố hiển thị phía trên ký hiệu kèm phương trình đại số giải từng bước.',
      'Kiểm tra phần ghi chú đặc biệt cho các trường hợp ngoại lệ như peoxit (H2O2: O = -1), hiđrua kim loại (NaH: H = -1), hoặc số oxi hóa trung bình (Fe3O4: Fe = +8/3).',
    ],
    example: {
      input: 'K2Cr2O7',
      output: 'K: +1, O: -2 => 2(+1) + 2x + 7(-2) = 0 => Cr = +6.',
    },
    formulas: [
      'Tổng số oxi hóa trong phân tử trung hòa = 0',
      'Tổng số oxi hóa trong ion đa nguyên tử = điện tích của ion đó',
      'Quy tắc ưu tiên: F (-1) -> Kim loại IA (+1), IIA (+2), Al (+3) -> H (+1, trừ hiđrua -1) -> O (-2, trừ peoxit -1, OF₂ +2)',
    ],
    tips: [
      'Với muối amoni như NH4NO3, hai nguyên tử N có số oxi hóa khác nhau (-3 trong NH₄⁺ và +5 trong NO₃⁻) — nhớ tách ion để tính chuẩn!',
    ],
  },
  {
    id: 'phuong-trinh-ion-rut-gon',
    href: '/tien-ich/phuong-trinh/phuong-trinh-ion-rut-gon/',
    category: 'Phương trình',
    title: '13. Phương Trình Ion Rút Gọn',
    badge: 'Tự động điện li + Khử ion đối',
    color: '#ec4899',
    purpose: 'Chuyển đổi phương trình phân tử thành phương trình ion đầy đủ và phương trình ion rút gọn, tự động nhận biết chất điện li mạnh, chất kết tủa, chất điện li yếu và chất khí.',
    steps: [
      'Nhập phương trình trao đổi ion hoặc oxi hóa–khử trong dung dịch (ví dụ: BaCl2 + Na2SO4 -> BaSO4 + NaCl hoặc CaCO3 + HCl -> CaCl2 + CO2 + H2O).',
      'Bấm "Chuyển sang ion rút gọn" (hoặc chọn từ ngân hàng phản ứng mẫu ngay bên dưới).',
      'Xem đủ 3 dòng trình bày chuẩn bài thi: (1) Phương trình phân tử cân bằng, (2) Phương trình ion đầy đủ với các ion khán giả được gạch/đánh dấu, (3) Phương trình ion rút gọn cuối cùng.',
      'Kiểm tra giải thích vì sao chất nào giữ nguyên dạng phân tử (kết tủa ↓, chất khí ↑, nước H₂O hoặc axit/bazơ yếu).',
    ],
    example: {
      input: 'Cu(OH)2 + H2SO4 -> CuSO4 + H2O',
      output: 'Ion rút gọn: Cu(OH)₂(s) + 2H⁺(aq) → Cu²⁺(aq) + 2H₂O(l) (loại bỏ ion khán giả SO₄²⁻).',
    },
    formulas: [
      'Điều kiện phản ứng trao đổi ion: tạo ít nhất 1 sản phẩm kết tủa (↓), chất khí (↑) hoặc chất điện li yếu (H₂O, CH₃COOH…).',
      'Phương trình ion rút gọn phải bảo toàn CẢ số nguyên tử CẢ tổng điện tích hai vế.',
    ],
    tips: [
      'Chất kết tủa, oxit rắn, kim loại và axit yếu (H2S, CH3COOH, H2CO3) KHÔNG được tách thành ion.',
    ],
  },
  {
    id: 'tinh-theo-phuong-trinh',
    href: '/tien-ich/phuong-trinh/tinh-theo-phuong-trinh/',
    category: 'Phương trình',
    title: '14. Tỉ Lượng Theo Phương Trình (Stoichiometry)',
    badge: 'Tính mol, gam, thể tích khí tự động',
    color: '#ec4899',
    purpose: 'Tính nhanh số mol, khối lượng (g) và thể tích khí (đktc 22,4 L/mol hoặc đkc 24,79 L/mol) của toàn bộ các chất tham gia và sản phẩm từ dữ kiện của 1 hoặc nhiều chất.',
    steps: [
      'Nhập phương trình hóa học (chưa cần tự cân bằng, công cụ sẽ tự cân bằng) hoặc chọn phản ứng mẫu.',
      'Chọn chất đã biết dữ kiện và nhập giá trị kèm đơn vị (mol, gam, hoặc Lít khí ở đkc/đktc).',
      'Nếu bài toán cho dữ kiện 2 chất tham gia trở lên, nhập cả hai để công cụ tự tìm Chất hết (chất giới hạn) và lượng chất còn dư.',
      'Đọc bảng kết quả đầy đủ cho mọi chất trong phương trình và các bước tính theo tỉ lệ hệ số.',
    ],
    example: {
      input: 'Zn + HCl -> ZnCl2 + H2; nhập m(Zn) = 6,5 g',
      output: 'n(Zn) = 0,1 mol => cần 0,2 mol HCl (7,3 g), tạo 0,1 mol ZnCl₂ (13,63 g) và 0,1 mol H₂ (2,479 L đkc / 2,24 L đktc).',
    },
    formulas: [
      'n = m / M = V_đkc / 24,79 = V_đktc / 22,4',
      'Với aA + bB → cC + dD: n_A / a = n_B / b = n_C / c = n_D / d',
    ],
    tips: [
      'Chú ý chọn đúng chuẩn thể tích khí theo đề thi: Chương trình GDPT 2018 dùng đkc (25 °C, 1 bar -> 24,79 L/mol), đề cũ dùng đktc (0 °C, 1 atm -> 22,4 L/mol).',
    ],
  },
  {
    id: 'bao-toan-electron',
    href: '/tien-ich/phuong-trinh/bao-toan-electron/',
    category: 'Phương trình',
    title: '15. Bảo Toàn Electron & Quy Đổi Hỗn Hợp',
    badge: 'Sắt/Oxide + HNO3 / H2SO4 đặc',
    color: '#ec4899',
    purpose: 'Giải chi tiết từng bước các bài toán oxi hóa–khử kinh điển THPT: kim loại hoặc hỗn hợp quy đổi (Fe, FeO, Fe₂O₃, Fe₃O₄ -> Fe + O) tác dụng với HNO₃ hoặc H₂SO₄ đặc nóng.',
    steps: [
      'Chọn dạng bài toán: Kim loại đơn / Hỗn hợp kim loại / Quy đổi hỗn hợp Sắt và Oxide sắt.',
      'Chọn axit oxi hóa (HNO₃ loãng/đặc hoặc H₂SO₄ đặc nóng) và chọn sản phẩm khử thu được (NO, NO₂, N₂O, N₂, NH₄NO₃ hoặc SO₂).',
      'Nhập khối lượng hỗn hợp ban đầu và thể tích / số mol khí sản phẩm khử.',
      'Bấm "Giải chi tiết" để xem hệ phương trình quy đổi, tổng số mol e nhường = tổng số mol e nhận, khối lượng muối tạo thành và lượng axit đã phản ứng.',
    ],
    example: {
      input: 'Quy đổi hỗn hợp 11,36 g (Fe, FeO, Fe2O3, Fe3O4) + HNO3 dư -> thu được 1,344 L NO (đktc, sản phẩm khử duy nhất)',
      output: 'Đặt n(Fe)=x, n(O)=y -> 56x + 16y = 11,36 và 3x - 2y = 3×0,06 = 0,18 => x = 0,16 mol Fe, y = 0,15 mol O => m(Fe(NO₃)₃) = 38,72 g.',
    },
    formulas: [
      'Σ n_e(nhường) = Σ n_e(nhận)',
      'Số e nhận phổ biến: NO₂ (+1e), NO (+3e), N₂O (+8e), N₂ (+10e), NH₄⁺ (+8e), SO₂ (+2e)',
      'n(HNO₃ phản ứng) = 2·n(NO₂) + 4·n(NO) + 10·n(N₂O) + 12·n(N₂) + 10·n(NH₄⁺) + 2·n(O trong oxit)',
    ],
    tips: [
      'Với kim loại mạnh (Mg, Al, Zn) tác dụng HNO₃ rất loãng, nhớ kiểm tra xem bài có tạo thêm muối NH₄NO₃ hay không!',
    ],
  },

  // ==================== 3 CÔNG CỤ ĐẠI CƯƠNG ====================
  {
    id: 'chuyen-doi-luong-chat',
    href: '/tien-ich/dai-cuong/chuyen-doi-luong-chat/',
    category: 'Tính toán Đại cương',
    title: '16. Chuyển Đổi Lượng Chất',
    badge: 'mol ↔ gam ↔ Lít ↔ Số hạt N_A',
    color: '#3b82f6',
    purpose: 'Quy đổi tức thời giữa số mol (n), khối lượng (m), thể tích khí ở đkc (24,79 L/mol), đktc (22,4 L/mol), điều kiện P–V–T bất kỳ và số nguyên tử/phân tử.',
    steps: [
      'Nhập công thức hóa học của chất (ví dụ: H2SO4, CaCO3, CO2, CuSO4·5H2O) để tự động tính khối lượng mol M (g/mol) theo chuẩn IUPAC.',
      'Nhập giá trị vào bất kỳ 1 ô đại lượng nào: Số mol (n), Khối lượng (m), Thể tích khí (V) hoặc Số hạt (N).',
      'Chọn điều kiện khí (đkc 25°C–1 bar, đktc 0°C–1 atm, hoặc nhập T và P tùy chọn theo PV = nRT).',
      'Toàn bộ các đại lượng còn lại cùng thành phần phần trăm khối lượng từng nguyên tố được tính ngay lập tức.',
    ],
    example: {
      input: 'Công thức: CO2 (M = 44,01 g/mol) -> Nhập m = 11 g -> Chọn đkc (24,79 L/mol)',
      output: 'n = 0,25 mol · V(đkc) = 6,198 L · V(đktc) = 5,60 L · N = 1,505 × 10²³ phân tử.',
    },
    formulas: [
      'n = m / M',
      'N = n × N_A (N_A = 6,022 × 10²³ mol⁻¹)',
      'Phương trình khí lý tưởng: P·V = n·R·T (R = 0,08206 L·atm·mol⁻¹·K⁻¹)',
    ],
    tips: [
      'Hỗ trợ cả muối ngậm nước như CuSO4·5H2O hoặc FeSO4.7H2O — công cụ tự cộng khối lượng phân tử nước kết tinh.',
    ],
  },
  {
    id: 'tinh-toan-dung-dich',
    href: '/tien-ich/dai-cuong/tinh-toan-dung-dich/',
    category: 'Tính toán Đại cương',
    title: '17. Tính Toán Dung Dịch (C%, CM, Pha Loãng)',
    badge: 'C% ↔ CM + Quy tắc đường chéo',
    color: '#3b82f6',
    purpose: 'Tính nồng độ phần trăm (C%), nồng độ mol (C_M), quy đổi qua lại giữa C% và C_M bằng khối lượng riêng D, tính bài toán pha loãng và trộn hai dung dịch cùng chất tan.',
    steps: [
      'Chọn tab chức năng phù hợp: Tính C%, Tính C_M, Chuyển đổi C% ↔ C_M, Pha loãng (C₁V₁ = C₂V₂) hoặc Trộn 2 dung dịch.',
      'Nhập công thức chất tan (để tự lấy M) hoặc nhập trực tiếp giá trị M, khối lượng chất tan, thể tích và khối lượng riêng D (g/mL).',
      'Bấm Tính toán để xem kết quả chi tiết kèm lượng nước cần thêm khi pha loãng hoặc tỉ lệ trộn theo sơ đồ đường chéo.',
    ],
    example: {
      input: 'Chuyển đổi: H2SO4 98%, D = 1,84 g/mL -> Tìm C_M',
      output: 'C_M = (10 × 98 × 1,84) / 98,08 ≈ 18,38 M.',
    },
    formulas: [
      'C% = (m_ct / m_dd) × 100%  |  C_M = n / V (L)',
      'Liên hệ: C_M = (10 × D × C%) / M',
      'Pha loãng: C₁·V₁ = C₂·V₂  (bảo toàn số mol chất tan)',
    ],
    tips: [
      'Đơn vị thể tích trong C_M luôn đổi sang Lít (1 L = 1000 mL); khối lượng riêng D nhập theo g/mL (tương đương kg/L).',
    ],
  },
  {
    id: 'hieu-suat-phan-ung',
    href: '/tien-ich/dai-cuong/hieu-suat-phan-ung/',
    category: 'Tính toán Đại cương',
    title: '18. Hiệu Suất & Chất Giới Hạn',
    badge: 'Tìm chất hết/dư + Hiệu suất nhiều bước',
    color: '#3b82f6',
    purpose: 'Xác định chính xác chất phản ứng hết (chất giới hạn), tính lượng chất dư, tính hiệu suất H% của phản ứng 1 giai đoạn hoặc hiệu suất tổng hợp của cả chuỗi nhiều giai đoạn.',
    steps: [
      'Chọn chế độ: "Chất giới hạn & Hiệu suất 1 bước" hoặc "Hiệu suất chuỗi nhiều bước".',
      'Với 1 bước: nhập hệ số tỉ lượng và số mol (hoặc khối lượng) của hai chất tham gia + lượng sản phẩm thực tế thu được.',
      'Công cụ tự so sánh tỉ lệ n_A / a và n_B / b để xác định chất hết, tính lượng sản phẩm lý thuyết và hiệu suất H%.',
      'Với nhiều bước (ví dụ điều chế H2SO4 từ FeS2 qua 3 giai đoạn H₁, H₂, H₃): nhập hiệu suất từng bước để tính hiệu suất tổng và lượng nguyên liệu cần dùng.',
    ],
    example: {
      input: 'N2 + 3H2 ⇌ 2NH3: cho 1 mol N2 và 2,4 mol H2, thu được 0,6 mol NH3',
      output: 'So sánh 1/1 > 2,4/3 (=0,8) => H₂ là chất hết. n(NH₃ lý thuyết) = 1,6 mol => H% = (0,6 / 1,6) × 100% = 37,5%.',
    },
    formulas: [
      'H% = (Lượng thực tế / Lượng lý thuyết) × 100% (tính theo sản phẩm)',
      'H% = (Lượng phản ứng / Lượng ban đầu) × 100% (tính theo chất hết)',
      'Hiệu suất tổng n giai đoạn: H_tổng = H₁ × H₂ × … × H_n',
    ],
    tips: [
      'Hiệu suất phản ứng LUÔN phải tính theo chất phản ứng hết (tỉ số n/hệ số nhỏ hơn), tuyệt đối không tính theo chất dư!',
    ],
  },

  // ==================== 7 CÔNG CỤ HÓA LÝ & PHÂN TÍCH ====================
  {
    id: 'tinh-ph',
    href: '/tien-ich/hoa-ly/tinh-ph/',
    category: 'Hóa Lý & Phân tích',
    title: '19. Máy Tính pH & Dung Dịch Đệm Toàn Diện',
    badge: 'Mạnh / Yếu / Đệm / Trộn axit-bazơ',
    color: '#f59e0b',
    purpose: 'Tính chính xác pH, pOH, [H⁺], [OH⁻] và độ điện li α cho axit mạnh, bazơ mạnh, axit/bazơ yếu (giải phương trình bậc 2 chính xác), dung dịch đệm Henderson–Hasselbalch và trộn axit với bazơ.',
    steps: [
      'Chọn loại hệ dung dịch: Axit mạnh, Bazơ mạnh, Axit yếu (Ka/pKa), Bazơ yếu (Kb/pKb), Dung dịch đệm hoặc Trộn Axit + Bazơ.',
      'Nhập nồng độ mol C_M (có thể chọn nhanh chất mẫu như HCl, H2SO4, CH3COOH, NH3, đệm CH3COOH/CH3COONa).',
      'Bấm Tính toán để xem pH, pOH, [H⁺], [OH⁻], độ điện li α (%) và thanh màu chỉ thị vạn năng tương ứng.',
    ],
    example: {
      input: 'Axit yếu CH3COOH 0,1 M, Ka = 1,8 × 10⁻⁵',
      output: '[H⁺] ≈ 1,33 × 10⁻³ M · pH = 2,88 · pOH = 11,12 · độ điện li α = 1,33%.',
    },
    formulas: [
      'pH = -log₁₀[H⁺]  |  pH + pOH = 14 (ở 25 °C)',
      'Axit yếu: [H⁺]² + Ka·[H⁺] - Ka·C = 0',
      'Đệm Henderson–Hasselbalch: pH = pKa + log₁₀([A⁻] / [HA])',
    ],
    tips: [
      'Khi pha loãng axit cực loãng (ví dụ HCl 10⁻⁸ M), cần tính cả sự tự điện li của nước (pH ≈ 6,98 chứ không thể > 7!).',
    ],
  },
  {
    id: 'can-bang-hoa-hoc',
    href: '/tien-ich/hoa-ly/can-bang-hoa-hoc/',
    category: 'Hóa Lý & Phân tích',
    title: '20. Hằng Số Cân Bằng (Kc, Kp & Bảng ICE)',
    badge: 'Kc ↔ Kp + Thương số phản ứng Q',
    color: '#f59e0b',
    purpose: 'Tính hằng số cân bằng theo nồng độ (K_c), theo áp suất riêng phần (K_p), chuyển đổi giữa K_c và K_p, so sánh Q với K để dự đoán chiều dịch chuyển cân bằng và giải nồng độ cân bằng theo bảng ICE.',
    steps: [
      'Chọn chế độ: Tính K_c / K_p từ nồng độ cân bằng, Quy đổi K_c ↔ K_p theo Δn khí, hoặc Dự đoán chiều bằng Q vs K.',
      'Nhập các hệ số tỉ lượng và nồng độ (hoặc áp suất riêng phần) của chất tham gia và sản phẩm.',
      'Xem kết quả K_c, K_p, chiều diễn biến (thuận / nghịch / đang cân bằng) và nguyên lý chuyển dịch Le Chatelier tương ứng.',
    ],
    example: {
      input: 'N2(g) + 3H2(g) ⇌ 2NH3(g), K_c = 0,5 ở 400 °C (673 K), Δn = 2 - 4 = -2',
      output: 'K_p = K_c × (R·T)^Δn = 0,5 × (0,08206 × 673)⁻² ≈ 1,64 × 10⁻⁴.',
    },
    formulas: [
      'K_c = ([C]^c · [D]^d) / ([A]^a · [B]^b)  (không đưa chất rắn và chất lỏng nguyên chất vào biểu thức K)',
      'K_p = K_c · (R·T)^Δn  với Δn = Σ n_khí(sản phẩm) - Σ n_khí(tham gia)',
      'Q < K: dịch chuyển thuận · Q > K: dịch chuyển nghịch · Q = K: cân bằng',
    ],
    tips: [
      'Hằng số cân bằng K CHỈ phụ thuộc vào nhiệt độ T và bản chất phản ứng — thay đổi nồng độ, áp suất hay thêm xúc tác không làm đổi K.',
    ],
  },
  {
    id: 'nhiet-dong-luc-hoc',
    href: '/tien-ich/hoa-ly/nhiet-dong-luc-hoc/',
    category: 'Hóa Lý & Phân tích',
    title: '21. Nhiệt Động Lực Học (ΔH, ΔS, ΔG)',
    badge: 'Gibbs ΔG + Tự diễn biến + Hằng số K',
    color: '#f59e0b',
    purpose: 'Tính biến thiên Enthalpy (ΔH), Entropy (ΔS), Năng lượng tự do Gibbs (ΔG = ΔH - TΔS), nhiệt độ đảo chiều tự diễn biến và liên hệ hằng số cân bằng K.',
    steps: [
      'Nhập ΔH° (kJ/mol), ΔS° (J/mol·K — công cụ tự quy đổi sang kJ/mol·K!) và nhiệt độ T (K hoặc °C).',
      'Hoặc chọn tab tính ΔrH° từ nhiệt tạo thành chuẩn ΔfH°₂₉₈ hay năng lượng liên kết E_b.',
      'Xem kết luận phản ứng Tỏa nhiệt / Thu nhiệt, Tự diễn biến (ΔG < 0) hay Không tự diễn biến (ΔG > 0) và khoảng nhiệt độ thuận lợi.',
    ],
    example: {
      input: 'ΔH° = -92,2 kJ/mol, ΔS° = -198,7 J/mol·K ở T = 298,15 K',
      output: 'ΔG° = -92,2 - 298,15 × (-0,1987) = -32,96 kJ/mol (< 0 -> tự diễn biến ở 25 °C; đảo chiều ở T > 464 K).',
    },
    formulas: [
      'ΔG = ΔH - T·ΔS  (chú ý đơn vị: ΔH tính bằng kJ, ΔS thường cho bằng J/K nên chia 1000!)',
      'ΔG° = -R·T·ln(K)  =>  K = exp(-ΔG° / RT)',
      'ΔrH° = Σ ΔfH°(sản phẩm) - Σ ΔfH°(tham gia) = Σ E_b(tham gia) - Σ E_b(sản phẩm)',
    ],
    tips: [
      'Lỗi sai kinh điển nhất trong bài tập Nhiệt động là quên chia ΔS cho 1000 khi trừ từ ΔH (kJ) — công cụ đã tự đồng bộ đơn vị cho bạn!',
    ],
  },
  {
    id: 'dong-hoa-hoc',
    href: '/tien-ich/hoa-ly/dong-hoa-hoc/',
    category: 'Hóa Lý & Phân tích',
    title: '22. Động Hóa Học (Arrhenius & Bậc Phản Ứng)',
    badge: 'Phương trình Arrhenius + t₁/₂ + Van’t Hoff',
    color: '#f59e0b',
    purpose: 'Tính hằng số tốc độ k theo phương trình Arrhenius, năng lượng hoạt hóa E_a từ 2 mức nhiệt độ, hệ số nhiệt độ Van’t Hoff γ và chu kỳ bán hủy t₁/₂ cho phản ứng bậc 0, 1, 2.',
    steps: [
      'Chọn chế độ tính: Phương trình Arrhenius (k = A·e^(-Ea/RT)), So sánh 2 nhiệt độ (k₁, T₁, k₂, T₂ -> Ea), Quy tắc Van’t Hoff hoặc Chu kỳ bán hủy t₁/₂.',
      'Nhập các đại lượng đã biết (chú ý đơn vị E_a là kJ/mol, T theo K hoặc °C).',
      'Bấm Tính để xem kết quả, tỉ lệ tăng tốc độ phản ứng khi tăng nhiệt độ và giải thích tác dụng hạ E_a của chất xúc tác.',
    ],
    example: {
      input: 'Quy tắc Van’t Hoff: γ = 2, tăng nhiệt độ từ 20 °C lên 50 °C',
      output: 'v₂ / v₁ = γ^((50 - 20)/10) = 2³ = 8 lần (tốc độ tăng gấp 8 lần).',
    },
    formulas: [
      'Arrhenius: k = A · exp(-E_a / (R·T))  |  ln(k₂ / k₁) = (E_a / R)·(1/T₁ - 1/T₂)',
      'Van’t Hoff: v₂ / v₁ = γ^((T₂ - T₁) / 10)',
      'Chu kỳ bán hủy bậc 1: t₁/₂ = ln(2) / k ≈ 0,693 / k  (không phụ thuộc nồng độ đầu!)',
    ],
    tips: [
      'Với phản ứng phóng xạ hoặc phân hủy bậc 1, sau mỗi khoảng thời gian t₁/₂ lượng chất còn lại giảm đi đúng một nửa.',
    ],
  },
  {
    id: 'dien-hoa-hoc',
    href: '/tien-ich/hoa-ly/dien-hoa-hoc/',
    category: 'Hóa Lý & Phân tích',
    title: '23. Điện Hóa Học & Phương Trình Nernst',
    badge: 'Pin Galvani + E_pin + Định luật Faraday',
    color: '#f59e0b',
    purpose: 'Tính sức điện động chuẩn E°_pin, sức điện động thực tế ở nồng độ bất kỳ bằng phương trình Nernst, năng lượng Gibbs điện hóa ΔG = -nFE và khối lượng chất thoát ra khi điện phân (Faraday).',
    steps: [
      'Chọn cặp điện cực Anode (bị oxi hóa, thế nhỏ hơn) và Cathode (bị khử, thế lớn hơn) hoặc nhập trực tiếp E°_catot, E°_anot.',
      'Nhập số electron trao đổi n, nồng độ các ion (hoặc thương số phản ứng Q) và nhiệt độ T (mặc định 298,15 K).',
      'Xem kết quả E°_pin, E_pin thực tế, phương trình phản ứng trong pin và kiểm tra xem pin có tự phát dòng điện (E > 0) hay không.',
      'Nếu giải bài điện phân, nhập cường độ dòng điện I (A) và thời gian t (giây) để tính khối lượng kim loại/thể tích khí theo công thức Faraday.',
    ],
    example: {
      input: 'Pin Zn–Cu: E°(Cu²⁺/Cu) = +0,34 V, E°(Zn²⁺/Zn) = -0,76 V; [Cu²⁺] = 1,0 M, [Zn²⁺] = 0,01 M ở 25 °C',
      output: 'E°_pin = 1,10 V · E_pin = 1,10 - (0,05916 / 2)·log(0,01 / 1,0) = 1,159 V.',
    },
    formulas: [
      'E°_pin = E°(cathode) - E°(anode)',
      'Nernst (25 °C): E = E° - (0,05916 / n) · log₁₀(Q)',
      'Faraday: m = (A · I · t) / (n · F)  với F = 96.485 C/mol',
    ],
    tips: [
      'Luôn nhớ câu thần chú: "Anode – Oxi hóa" (nguyên âm đi với nguyên âm), "Cathode – Khử" (phụ âm đi với phụ âm).',
    ],
  },
  {
    id: 'quang-pho',
    href: '/tien-ich/hoa-ly/quang-pho/',
    category: 'Hóa Lý & Phân tích',
    title: '24. Đo Quang Phổ (Định Luật Beer–Lambert)',
    badge: 'Độ hấp thụ A ↔ Độ truyền qua T%',
    color: '#f59e0b',
    purpose: 'Tính độ hấp thụ quang (A), độ truyền qua (T%), hệ số hấp thụ mol (ε), nồng độ dung dịch màu (c) hoặc bề dày cuvet (l) theo định luật Beer–Lambert và tra cứu màu bổ sung theo bước sóng λ.',
    steps: [
      'Chọn đại lượng cần tìm: Độ hấp thụ A, Nồng độ c (mol/L), Hệ số hấp thụ mol ε (L·mol⁻¹·cm⁻¹) hoặc Bề dày cuvet l (cm, chuẩn là 1 cm).',
      'Nhập các thông số đã biết hoặc nhập trực tiếp Độ truyền qua T% để đổi sang A = -log₁₀(T).',
      'Xem bảng đối chiếu bước sóng hấp thụ cực đại λ_max (nm) với màu dung dịch quan sát được bằng mắt thường (màu bổ sung).',
    ],
    example: {
      input: 'Dung dịch KMnO4 ở λ = 525 nm: ε = 2400 L·mol⁻¹·cm⁻¹, l = 1 cm, A = 0,48',
      output: 'c = A / (ε·l) = 0,0002 M (0,2 mM) · Độ truyền qua T = 10^(-0,48) = 33,1%.',
    },
    formulas: [
      'A = ε · l · c',
      'A = -log₁₀(T) = 2 - log₁₀(%T)',
    ],
    tips: [
      'Định luật Beer–Lambert tuyến tính tốt nhất khi độ hấp thụ nằm trong khoảng A = 0,1 – 1,0 (tương ứng %T từ 10% đến 80%).',
    ],
  },
  {
    id: 'pho-ir-ms',
    href: '/tien-ich/hoa-ly/pho-ir-ms/',
    category: 'Hóa Lý & Phân tích',
    title: '25. Phân Tích Phổ Hồng Ngoại (IR) & Khối Phổ (MS)',
    badge: 'Hóa 11 GDPT 2018 + Dự đoán nhóm chức',
    color: '#f59e0b',
    purpose: 'Nhận diện nhóm chức hữu cơ (-OH, -COOH, -CHO, >C=O, -NH₂, -C≡C-…) từ số sóng hấp thụ hồng ngoại IR (cm⁻¹) và tìm khối lượng phân tử M / công thức phân tử từ pic ion phân tử [M⁺] trên phổ khối lượng MS.',
    steps: [
      'Phần Phổ IR: Nhập các số sóng đỉnh hấp thụ đặc trưng (ví dụ: 3300 cm⁻¹ tù rộng, 1715 cm⁻¹ mạnh nhọn) hoặc chọn trực tiếp trên bảng nhóm chức.',
      'Phần Phổ MS: Nhập giá trị m/z lớn nhất (pic ion phân tử [M⁺]) và các mảnh vỡ nổi bật (nếu có) cùng phần trăm khối lượng %C, %H, %O.',
      'Bấm "Phân tích" để nhận danh sách nhóm chức phù hợp, độ bất bão hòa k và các công thức cấu tạo ứng viên khớp cả IR lẫn MS.',
    ],
    example: {
      input: 'IR có đỉnh mạnh ở 1715 cm⁻¹ và vùng rộng 2500–3300 cm⁻¹; MS có pic [M⁺] ở m/z = 60',
      output: 'Có nhóm cacboxyl -COOH (C=O + O-H axit) và M = 60 => Axit axetic (CH₃COOH).',
    },
    formulas: [
      'Đỉnh IR chuẩn SGK 11: O–H ancol (3200–3600 tù), O–H axit (2500–3300 rất rộng), C=O (1670–1750 mạnh nhọn), C–H anđehit (2700–2850)',
      'Độ bất bão hòa: k = (2C + 2 + N - H - X) / 2',
    ],
    tips: [
      'Quy tắc Nitơ trên phổ MS: Phân tử chứa số lẻ nguyên tử N sẽ có M (m/z [M⁺]) là số lẻ; chứa 0 hoặc số chẵn nguyên tử N có M là số chẵn.',
    ],
  },

  // ==================== 6 CÔNG CỤ TRA CỨU LÝ THUYẾT ====================
  {
    id: 'tinh-tan',
    href: '/tien-ich/tra-cuu/tinh-tan/',
    category: 'Tra cứu Lý thuyết',
    title: '26. Bảng Tính Tan & Tra Cứu Cặp Ion',
    badge: 'Bảng màu trực quan + Tra cặp Cation/Anion',
    color: '#10b981',
    purpose: 'Tra cứu tức thì độ tan trong nước của các muối, bazơ và axit (Tan, Ít tan, Không tan/Kết tủa, Thủy phân) kèm màu sắc kết tủa và phương trình tạo kết tủa mẫu từ kho 11.245+ phản ứng.',
    steps: [
      'Dùng bộ chọn nhanh Cation (Ag⁺, Ba²⁺, Cu²⁺, Fe³⁺, Pb²⁺…) và Anion (Cl⁻, SO₄²⁻, CO₃²⁻, OH⁻, S²⁻…) để kiểm tra ngay độ tan và phương trình minh họa.',
      'Hoặc tra trực tiếp trên Bảng ma trận tính tan (T = tan, I = ít tan, K = kết tủa, — = không tồn tại/thủy phân).',
      'Xem phần Quy tắc ghi nhớ nhanh (mọi muối Na⁺, K⁺, NH₄⁺, NO₃⁻ đều tan; muối Cl⁻ trừ AgCl, PbCl₂; muối SO₄²⁻ trừ BaSO₄, PbSO₄…).',
    ],
    example: {
      input: 'Chọn Cation = Ba (+2), Anion = SO4 (-2)',
      output: 'BaSO₄ (233,39 g/mol) — Kết tủa trắng không tan cả trong axit mạnh; kèm phương trình BaCl₂ + Na₂SO₄ → BaSO₄↓ + 2NaCl.',
    },
    formulas: [
      'Điều kiện kết tủa: Tích số ion Q_sp > Tích số tan K_sp',
    ],
    tips: [
      'Nhớ nhóm "Bất tử trong axit mạnh": BaSO₄, AgCl, AgBr, AgI, CuS, PbS, HgS, Ag₂S không tan trong HCl/HNO₃ loãng!',
    ],
  },
  {
    id: 'day-dien-hoa',
    href: '/tien-ich/tra-cuu/day-dien-hoa/',
    category: 'Tra cứu Lý thuyết',
    title: '27. Dãy Điện Hóa & Dãy Hoạt Động Hóa Học',
    badge: 'Quy tắc Alpha (α) + Thế chuẩn E°',
    color: '#10b981',
    purpose: 'Tra cứu thứ tự thế điện cực chuẩn E°(Mⁿ⁺/M), dự đoán chiều phản ứng oxi hóa–khử theo quy tắc Alpha (α) và kiểm tra khả năng kim loại tác dụng với nước, axit HCl/H₂SO₄ loãng hoặc muối.',
    steps: [
      'Xem dãy cặp oxi hóa–khử sắp xếp từ trái sang phải (tính khử kim loại giảm dần, tính oxi hóa ion tăng dần).',
      'Chọn 2 cặp oxi hóa–khử bất kỳ để hệ thống tự áp dụng Quy tắc Alpha (α) và viết phương trình phản ứng xảy ra.',
      'Kiểm tra mốc H⁺/H₂ (E° = 0,00 V): kim loại đứng trước H đẩy được H₂ khỏi HCl/H₂SO₄ loãng; đứng sau H (Cu, Ag, Hg, Pt, Au) thì không.',
    ],
    example: {
      input: 'Chọn cặp Fe³⁺/Fe²⁺ (+0,77 V) và Cu²⁺/Cu (+0,34 V)',
      output: 'Theo quy tắc α: 2Fe³⁺ + Cu → 2Fe²⁺ + Cu²⁺ (Cu tan được trong dung dịch FeCl₃ dù đứng sau H!).',
    },
    formulas: [
      'Quy tắc α: Chất oxi hóa mạnh hơn + Chất khử mạnh hơn → Chất khử yếu hơn + Chất oxi hóa yếu hơn',
      'Mẹo nhớ: Khi Nào Bạn Cần May Áo Giáp Sắt Nhớ Sang Phố Hỏi Cửa Hàng Á Phi Âu',
    ],
    tips: [
      'Chú ý đặc biệt vị trí cặp Fe³⁺/Fe²⁺ (+0,77 V) nằm giữa Cu²⁺/Cu (+0,34 V) và Ag⁺/Ag (+0,80 V) — rất hay ra trong đề thi THPT!',
    ],
  },
  {
    id: 'mau-sac-nhan-biet',
    href: '/tien-ich/tra-cuu/mau-sac-nhan-biet/',
    category: 'Tra cứu Lý thuyết',
    title: '28. Màu Sắc Nhận Biết (Kết Tủa, Dung Dịch & Ngọn Lửa)',
    badge: 'Thử màu ngọn lửa + Nhận biết ion',
    color: '#10b981',
    purpose: 'Cẩm nang trực quan tra cứu màu sắc đặc trưng của các kết tủa vô cơ, dung dịch ion kim loại chuyển tiếp, chất khí có màu/mùi và quang phổ màu ngọn lửa kim loại kiềm/kiềm thổ.',
    steps: [
      'Lọc theo nhóm: Màu kết tủa, Màu dung dịch ion, Màu khí & mùi, hoặc Màu ngọn lửa.',
      'Gõ tên chất, màu sắc (ví dụ: "nâu đỏ", "xanh lam", "vàng tươi", "tím") vào ô tìm nhanh để truy ngược danh sách chất phù hợp.',
      'Đọc thuốc thử đặc trưng đi kèm (ví dụ: BaCl₂ nhận SO₄²⁻, AgNO₃ nhận Cl⁻/Br⁻/I⁻, KSCN nhận Fe³⁺ màu đỏ máu).',
    ],
    example: {
      input: 'Tìm "đỏ nâu" hoặc chọn Ngọn lửa "Na⁺ / K⁺ / Cu²⁺"',
      output: 'Kết tủa nâu đỏ Fe(OH)₃↓, khí nâu đỏ NO₂↑; Ngọn lửa: Na⁺ (vàng tươi), K⁺ (tím hoa cà qua kính coban), Cu²⁺ (xanh lục).',
    },
    formulas: [
      'AgCl (trắng) -> AgBr (vàng nhạt) -> AgI (vàng đậm)',
      'Fe(OH)₂ (trắng xanh -> hóa nâu đỏ ngoài không khí thành Fe(OH)₃)',
    ],
    tips: [
      'Khi luyện bài tập "Nhận biết dung dịch mất nhãn", kết hợp công cụ này với trò chơi "Lọ mất nhãn" trong Lab 2D để nhớ cực lâu!',
    ],
  },
  {
    id: 'danh-phap-huu-co',
    href: '/tien-ich/tra-cuu/danh-phap-huu-co/',
    category: 'Tra cứu Lý thuyết',
    title: '29. Danh Pháp Hữu Cơ IUPAC',
    badge: 'Mạch C1–C20 + Thứ tự ưu tiên nhóm chức',
    color: '#10b981',
    purpose: 'Hướng dẫn gọi tên hợp chất hữu cơ theo chuẩn IUPAC mới nhất (GDPT 2018): tiền tố số lượng, mạch chính C1–C20, thứ tự ưu tiên nhóm chức (axit > este > anđehit > xeton > ancol > amin…) và đồng phân cis/trans.',
    steps: [
      'Tra bảng tên mạch chính theo số nguyên tử C (meth-, eth-, prop-, but-, pent-, hex-…) và các gốc hiđrocacbon thông dụng (methyl, ethyl, isopropyl, vinyl, allyl, phenyl, benzyl).',
      'Kiểm tra Bảng thứ tự ưu tiên nhóm chức để biết nhóm nào viết ở đuôi (hậu tố) và nhóm nào viết ở đầu (tiền tố).',
      'Thực hành quy tắc 4 bước: (1) Chọn mạch chính dài nhất chứa nhóm chức ưu tiên -> (2) Đánh số ưu tiên gần nhóm chức/liên kết bội -> (3) Gọi nhánh theo bảng chữ cái alphabet -> (4) Ghép vị trí + đuôi chức.',
    ],
    example: {
      input: 'CH3-CH(CH3)-CH2-OH',
      output: 'Mạch chính 3 C chứa -OH ở C1, nhánh methyl ở C2 => 2-methylpropan-1-ol.',
    },
    formulas: [
      'Cấu trúc tên IUPAC: [Vị trí + Tên nhánh] + [Tên mạch chính] + [Vị trí + Đuôi bội (-an/-en/-yn)] + [Vị trí + Đuôi nhóm chức chính]',
    ],
    tips: [
      'Chú ý thứ tự chữ cái alphabet khi xếp tên nhánh không tính tiền tố số lượng di-, tri-, tetra- (ví dụ: ethyl đứng trước dimethyl!).',
    ],
  },
  {
    id: 'dieu-kien-phan-ung',
    href: '/tien-ich/tra-cuu/dieu-kien-phan-ung/',
    category: 'Tra cứu Lý thuyết',
    title: '30. Bảng Điều Kiện Phản Ứng',
    badge: 'Nhiệt độ + Xúc tác + Ánh sáng + Điện phân',
    color: '#10b981',
    purpose: 'Tra cứu nhanh các điều kiện bắt buộc để phản ứng xảy ra: nhiệt độ nung, chất xúc tác đặc trưng (MnO₂, Fe, V₂O₅, Ni, H₂SO₄ đặc, men), ánh sáng khuếch tán (hν) và điều kiện điện phân dung dịch/nóng chảy.',
    steps: [
      'Lọc theo loại điều kiện: Đun nóng / Nung, Chất xúc tác, Ánh sáng (hν), Điện phân hoặc Môi trường axit/kiềm.',
      'Gõ tên chất hoặc chất xúc tác (ví dụ: "MnO2", "V2O5", "Ni", "H2SO4 đặc") để xem toàn bộ các phương trình kinh điển dùng điều kiện đó.',
      'Đối chiếu các cặp phản ứng thay đổi sản phẩm khi đổi điều kiện (như C₂H₅OH ở 140°C tạo ete, còn 170°C tạo anken C₂H₄!).',
    ],
    example: {
      input: 'Tìm xúc tác "V2O5" hoặc "H2SO4 đặc"',
      output: '2SO₂ + O₂ ⇌ 2SO₃ (V₂O₅, 450–500 °C) · Phản ứng este hóa & tách nước ancol dùng H₂SO₄ đặc.',
    },
    formulas: [
      'Đổi điều kiện = Đổi sản phẩm: Cu + HNO₃ đặc (NO₂) ≠ loãng (NO) · Cl₂ + KOH loãng nguội (KClO) ≠ đặc nóng (KClO₃)',
    ],
    tips: [
      'Rất nhiều bài thi tự luận trừ điểm nếu viết đúng hệ số nhưng thiếu điều kiện t°, xúc tác hoặc mũi tên ⇌!',
    ],
  },
  {
    id: 'doc-danh-phap',
    href: '/tien-ich/tra-cuu/doc-danh-phap/',
    category: 'Tra cứu Lý thuyết',
    title: '31. Đọc Danh Pháp Hóa Học (IUPAC & Tên Thường)',
    badge: 'Từ điển Offline + Trợ lý AI + Audio',
    color: '#10b981',
    purpose: 'Đọc chuẩn tên IUPAC tiếng Anh (GDPT 2018), tên tiếng Việt và tên thường của bất kỳ hợp chất vô cơ hoặc hữu cơ nào — tra nhanh từ từ điển cục bộ hoặc hỏi AI với hợp chất phức tạp.',
    steps: [
      'Nhập công thức hóa học (ví dụ: Fe2(SO4)3, NaHCO3, CH3COOC2H5, KMnO4) hoặc nhập tên gọi để tìm ngược công thức.',
      'Xem ngay tên IUPAC chuẩn tiếng Anh (iron(III) sulfate, sodium hydrogencarbonate, ethyl ethanoate…), phiên âm cách đọc và tên thường/tên thương mại.',
      'Bấm nút Loa (Audio) để nghe phát âm tiếng Anh chuẩn hóa học.',
      'Nếu là hợp chất hữu cơ phức tạp chưa có trong từ điển offline, bấm "Hỏi AI đọc danh pháp" để phân tích tên hệ thống chi tiết.',
    ],
    example: {
      input: 'Nhập "NaHCO3" hoặc "CH3COOC2H5"',
      output: 'NaHCO₃: Sodium hydrogencarbonate (Baking soda) · CH₃COOC₂H₅: Ethyl ethanoate / Ethyl acetate.',
    },
    formulas: [
      'Oxit/Muối kim loại nhiều hóa trị ghi kèm số La Mã trong ngoặc: FeCl₂ = iron(II) chloride, FeCl₃ = iron(III) chloride',
      'Đuôi anion chuẩn IUPAC: -ide (-ua), -ite (-it), -ate (-at)',
    ],
    tips: [
      'Theo chương trình GDPT 2018, tên nguyên tố và hợp chất viết theo tiếng Anh IUPAC (sodium, potassium, iron, copper, sulfuric acid…).',
    ],
  },
];

export function normalizeGuideRoute(pathname) {
  let clean = String(pathname || '/').split('?')[0].split('#')[0];
  clean = clean.replace(/index\.html$/, '');
  if (!clean.startsWith('/')) clean = '/' + clean;
  if (clean.length > 1 && !clean.endsWith('/')) clean += '/';
  return clean;
}

export function findGuideForRoute(pathname) {
  const norm = normalizeGuideRoute(pathname);
  // Exact match first
  const exact = TOOL_GUIDES.find((g) => normalizeGuideRoute(g.href) === norm);
  if (exact) return exact;
  // Longest prefix match (e.g., /trung-tam/tai-lieu-so/nuoc-h2o/ -> /trung-tam/tai-lieu-so/)
  const prefixMatches = TOOL_GUIDES
    .filter((g) => g.href !== '/' && norm.startsWith(normalizeGuideRoute(g.href)))
    .sort((a, b) => b.href.length - a.href.length);
  return prefixMatches[0] || TOOL_GUIDES[0];
}
