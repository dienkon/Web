# HSG·OJ — Hệ Thống Chấm Bài Online HSG Tin Học THPT (C++17 · 20 Tests)

Nền tảng luyện đề & chấm bài trực tuyến chuẩn giao diện đa trang **LQDOJ · MarisaOJ · VNOJ**, kết nối trực tiếp **Firebase Auth + Realtime Database + Cloud Firestore**, hỗ trợ chấm đầy đủ **20 bộ test chia 3 Subtask** kiểm chứng GCC C++17 cho **2.000 bài tập (40.000 tests)**:
- **Lộ trình 12 Chương · 99 Chuyên đề hoàn chỉnh (`CH01–CH12`, `L01–L99`):** 1.985 bài tập (kèm hướng dẫn chi tiết từng bước `stepGuide` & phân loại biến thể đề thi lớn) từ Nhập môn C++17 (800) đến Truy vấn nâng cao (BIT, Segment Tree + Lazy, DSU, Sparse Table), Thuật toán Xâu (KMP, Z-Function, Rolling Hash, Trie, Manacher) và Đỉnh cao VOI (Interval DP, Counting/Probability DP, Meet-in-the-Middle, DP Bitmask, Digit DP, Matrix Exponentiation).
- **Kho Đề HSG Chính Thức 63/63 Tỉnh/TP Việt Nam:** 432 bài trích từ đề thi HSG Tin học chính thức của đủ **63/63 tỉnh/thành phố** trên cả nước, phân loại đúng chuyên đề và dạng bài.
- **Bộ 5 Đề thi chuẩn cấp Tỉnh:** 15 bài (300 tests · 100 điểm) kèm chế độ **Phòng Thi Thật** chống gian lận và Giám sát trực tiếp.

- **GitHub Pages (Live):** `https://dienkon.github.io/Web/HSGJudge/`
- **Chế độ Local C++17 Judge:** Chạy `Start_HSGJudge.bat` (`http://localhost:3456`) để chấm trực tiếp bằng `g++ -std=c++17 -O2` trên toàn bộ test lớn.
- **Chế độ Cloud GCC (GitHub Pages):** Tự động biên dịch C++17 (`g++ 14.2 -std=c++17 -O2`) qua API công khai và chấm đủ 20 bộ test Subtask ngay trên trình duyệt.

## Tính năng nổi bật
1. **Giao diện đa trang chuẩn OJ & Tối ưu Mobile:** Trang chủ Dashboard, **Bản đồ Cây Kỹ Năng 19/19 nhánh**, Lộ trình 12 Chương / 99 Chuyên đề, Kho **2.000 bài tập** & **Filter Studio tìm kiếm không dấu + Khám phá 63 Tỉnh/TP**, Phòng thi 17 Kỳ thi (×3/×4/×10) + Tự ghép đề bấm giờ, IDE 3 giao diện (Web · VS Code Dark+ · Dev-C++ 5.11), Lịch sử Bài nộp realtime, **Bảng xếp hạng 14 bậc Rank · 22 Chiến giáp & Nhân vật Độc quyền · 12 Hào quang VFX · 32 Danh hiệu · 20 Banner VIP**, Hồ sơ 365 ngày chăm chỉ, và Trang **Quản trị Giáo viên**.
2. **Đăng nhập đơn giản (Username + Password):** Đăng ký/đăng nhập chỉ cần tên đăng nhập & mật khẩu (tự ánh xạ an toàn sang Firebase Authentication).
3. **Bảo mật Đáp án & Chống gian lận đa tầng:**
   - Toàn bộ lời giải C++17 mẫu được lưu trên Cloud (Firestore `editorials/{probCode}` & Firebase RTDB `/roadmap_solutions`), KHÔNG lưu code lời giải trong tệp tĩnh `CHXX.json` (chỉ có chữ ký SHA-256 `solDigest`).
   - Giáo viên đăng nhập tài khoản Quản trị vào mục **⚙ Quản trị** để bật/tắt khóa từng bài, mở khóa toàn bộ, bật tự mở khóa khi học sinh AC, hoặc quản lý tiến độ lớp học.
