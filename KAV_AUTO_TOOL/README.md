# KAV Pro v7.4 — Auto Học Toàn Khóa Toán 12 (Song Song Đa Luồng • Tùy Chỉnh Size HUD • Key Tĩnh 0-Read)

Công cụ tự động hóa toàn diện cho khóa **Toán lớp 12 (Việt Nam)** trên Khan Academy (`https://vi.khanacademy.org/math/toan-lop-12-viet-nam` — trọn bộ **91 mục**: **46 Video `/v/`, 11 Bài ôn tập `/a/`, 25 Bài luyện tập `/e/`, 5 Bài kiểm tra nhỏ `/quiz/`, 3 Bài kiểm tra chương `/test/` và 1 Thử thách khóa học**) kèm danh sách **770 Video Toán Lớp 6 → 12**.

---

## 🚀 Các nâng cấp cốt lõi ở phiên bản v7.4

1. **🖥️ Fix triệt để lỗi UI quá to trên PC (Laptop cảm ứng) + Tùy chỉnh kích thước Popup linh hoạt**:
   - Sửa chuẩn bộ nhận diện PC vs Mobile: Windows / macOS / Linux laptop có màn hình cảm ứng **không bao giờ bị kích hoạt zoom Mobile**, luôn hiển thị gọn đẹp `405px` góc phải dưới.
   - Bổ sung **nút `A−` / `A+` ngay trên thanh tiêu đề**, **góc kéo chỉnh chiều rộng tự do (`↘`, `320px–720px`)**, cùng bảng chọn nhanh **S (85%) / M (100%) / L (115%) / XL (130%)** và thanh kéo độ rộng đồng bộ giữa Popup Extension và HUD nổi.
   - Khi thu gọn (`−`) ẩn gọn luôn cả khung kích hoạt Key.

2. **⚡ Chạy Song Song Đa Luồng (Làm Bài tập song song + Xem Video song song + Tự đảo tab hiện lên màn ảnh)**:
   - Bổ sung Tab **⚡ Luồng / ⚡ Song song** ngay trên HUD nổi và Popup Extension PC (`background.js` Multi-Tab Orchestrator):
     - **🚀 Hỗn hợp**: chạy cùng lúc nhiều tab Bài tập (`1–6` tab) và nhiều tab Video (`1–6` tab) không trùng bài, tự bỏ qua các bài/video đã đạt 100% trên KAV.
     - **👁️ Tự đảo tab Video hiện lên màn ảnh**: tự động xoay vòng đưa từng tab Video lên foreground định kỳ (`4–25s`, mặc định `8s`) và ưu tiên ngay tab video sắp hoàn thành (`≥85%` hoặc bị tạm dừng do ẩn tab) để Khan Academy ghi nhận đủ 100% từng video.

3. **🔐 Tối ưu Key Bản quyền: Key Tĩnh 0-Read (`KAVS-...`) & Key 1-Read (`KAVP-...`), KHÔNG Spam Firestore Read**:
   - **Key Tĩnh khóa cứng thiết bị (`KAVS-XXXX-XXXX-XXXX-XXXX`)**: khi bấm **🛒 Mua Key (15.000đ)** từ Tool, hệ thống tự điền sẵn `?deviceId=KAVD-...` sang DkTEST; DkTEST trừ Ví & lưu lịch sử giao dịch cho Admin, trả về Key Tĩnh mở khóa **tức thì 100% cục bộ (0 lượt đọc Firestore mãi mãi)** nhưng vẫn khóa cứng 100% đúng mã máy đó.
   - **Key Linh hoạt (`KAVP-XXXX-XXXX-XXXX`)**: chỉ đọc Firestore **đúng 1 lần duy nhất khi kích hoạt**, sau đó lưu bền vững trên máy (**loại bỏ hoàn toàn polling đọc lại định kỳ**, 0 spam read!).

4. **📱 Mobile/APK tối ưu + 🔑 Auto Đăng nhập/Đổi Acc + ⏱️ Mặc định `5–15s` + 💯 Giải 100% Toán 12 (0 Gợi ý)**:
   - Duy trì toàn bộ tính năng v7.2–v7.3: Mobile APK tự zoom vừa màn hình & Chrome UA 136, Auto Đăng nhập / Đăng xuất đổi Acc tự nạp tiến độ riêng, 4 mốc thời gian chỉnh nhanh (`0–1s`, `5–15s`, `15–30s`, `30–60s`), giải cục bộ 151/151 câu thực tế Toán 12 (0 Gợi ý).

---

## 📦 Các gói cài đặt trong thư mục `dist/`
- **💻 Chrome / Edge Extension (PC — Hỗ trợ đầy đủ Đa Luồng Song Song):** Giải nén `dist/KAV_Auto_Extension_PC_v7.4.zip` hoặc tải thư mục gốc trong `chrome://extensions` (*Developer Mode* → *Load unpacked* / *Reload*).
- **📜 Userscript (Tampermonkey / Violentmonkey / Safari Userscripts):** `dist/kav_auto_study.user.js`.
- **📱 Ứng dụng Android độc lập:** `dist/KAV_Auto_Toan12_v7.4.apk`.
