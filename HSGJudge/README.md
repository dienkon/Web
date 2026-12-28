# HSG·OJ — Hệ Thống Chấm Bài Online HSG Tin Học THPT (C++17 · 20 Tests)

Nền tảng luyện đề & chấm bài trực tuyến chuẩn giao diện đa trang **LQDOJ · MarisaOJ · VNOJ**, kết nối trực tiếp **Firebase Auth + Cloud Firestore** và hỗ trợ chấm đầy đủ **20 bộ test chia Subtask** cho cả **5 Đề (15 bài · 300 tests · 100 điểm)**.

- **GitHub Pages (Live):** `https://dienkon.github.io/Web/HSGJudge/`
- **Chế độ Local C++17 Judge:** Chạy `Start_HSGJudge.bat` (`http://localhost:3456`) để chấm trực tiếp bằng `D:\Dowloads\Bo_5_De_HSG_Tin_THPT\JudgeTool_Cpp17\judge.exe` trên toàn bộ 300 test lớn (kể cả $n=10^5$, lưới $1000\times 1000$).
- **Chế độ Cloud GCC (GitHub Pages):** Tự động biên dịch C++17 (`g++ 14.2 -std=c++17 -O2`) qua API công khai và chấm đủ 20 bộ test Subtask ngay trên trình duyệt.

## Tính năng chính
1. **Giao diện 6+1 trang chuẩn OJ:** Trang chủ Dashboard, Danh sách 15 bài tập (lọc theo đề / độ khó / trạng thái), Phòng thi 5 Kỳ thi (đồng hồ đếm ngược 180 phút), Trang làm bài chia 2 cột + **CodeMirror 5 tô màu cú pháp C++17** (Sáng Eclipse / Tối Dracula), Lịch sử Bài nộp realtime, Bảng xếp hạng lớp xuất CSV Excel, và Trang **Quản trị Giáo viên**.
2. **Đăng nhập đơn giản (Username + Password):** Đăng ký/đăng nhập chỉ cần tên đăng nhập & mật khẩu (tự ánh xạ an toàn sang Firebase Authentication).
3. **Khóa Đáp án bảo mật thật bằng Firebase Firestore Rules:**
   - Toàn bộ 15 Đáp án & Code từng Subtask được lưu tại Firestore `editorials/{probCode}` (KHÔNG có trong tệp tĩnh `problems.json`), mặc định **KHÓA 100%**.
   - Giáo viên đăng nhập tài khoản Quản trị (mặc định `admin` / `hsg2026`) vào mục **⚙ Quản trị Khóa** để bật/tắt khóa từng bài, mở khóa toàn bộ, bật tự mở khóa khi học sinh AC, hoặc đổi **Mã mở khóa lớp học** (mặc định `HSG2026`).
