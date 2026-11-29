# KAV Pro v7.3 — Auto Học Toàn Khóa Toán 12 (Mobile HUD Lớn • Auto Login/Đổi Acc • 5–15s + Mốc Nhanh • Key Firestore DkTEST 15k)

Công cụ tự động hóa toàn diện cho khóa **Toán lớp 12 (Việt Nam)** trên Khan Academy (`https://vi.khanacademy.org/math/toan-lop-12-viet-nam` — trọn bộ **91 mục**: **46 Video `/v/`, 11 Bài ôn tập `/a/`, 25 Bài luyện tập `/e/`, 5 Bài kiểm tra nhỏ `/quiz/`, 3 Bài kiểm tra chương `/test/` và 1 Thử thách khóa học**) kèm danh sách **770 Video Toán Lớp 6 → 12**.

---

## 🚀 Các nâng cấp cốt lõi ở phiên bản v7.3

1. **📱 Fix triệt để lỗi Popup quá nhỏ trên Mobile / Android APK + Fix cảnh báo trình duyệt KAV**:
   - Tự phát hiện chuẩn môi trường Mobile & Android APK (`KAVNativeAndroid`, màn hình cảm ứng + desktop viewport `980px–1360px`).
   - Tự tính tỉ lệ `zoom` động để khung HUD phủ ~94% chiều ngang màn hình điện thoại — chữ to, nút lớn dễ bấm, kéo thả mượt theo tỉ lệ zoom.
   - Nâng cấp Chrome User-Agent trong Android APK lên `Chrome/136.0.0.0`, loại bỏ hoàn toàn cảnh báo *"Khan Academy không hỗ trợ trình duyệt này"*.

2. **🔑 Auto Đăng nhập & Đăng xuất → Đổi Tài khoản KAV ngay trên Popup/HUD**:
   - Nhập **Email / Tên đăng nhập + Mật khẩu KAV**, hỗ trợ lưu nhiều tài khoản để chuyển đổi nhanh bằng 1 chạm.
   - Tích bật **⚡ Tự động đăng nhập khi chưa đăng nhập**, hoặc bấm **🔑 Đăng nhập** / **🚪 Đăng xuất & Đổi Acc**: hệ thống tự đăng xuất acc cũ, xóa sạch cache tiến độ acc cũ, tự điền form React `/login`, quay lại đúng trang đang học và tự quét lại 100% tiến độ riêng của tài khoản mới.

3. **⏱️ Thời gian suy nghĩ mặc định `5–15s` + 4 mốc chỉnh nhanh trực tiếp trên Popup & HUD**:
   - Đặt mặc định chuẩn `Min = 5s`, `Max = 15s` (schema v11).
   - Bổ sung 4 nút chọn nhanh ngay trên Tab `▶ Chạy` (HUD nổi) và Popup Extension: **⚡ 0–1s**, **🚀 5–15s**, **⏱ 15–30s**, **🐢 30–60s**.

4. **🔐 Khóa bản quyền 100% 1 Thiết bị = 1 Key liên kết trực tiếp Firestore DkTEST (15.000đ)**:
   - Mỗi thiết bị sinh mã máy cố định (`KAVD-XXXX-XXXX` dựa trên `Settings.Secure.ANDROID_ID` trên Android APK hoặc dấu vân tay phần cứng + `hwDigest` chống copy dữ liệu sang máy khác).
   - Giao dịch nguyên tử trực tiếp với Firestore `kav_license_keys/{key}` tại `https://dk-test-v3.vercel.app/api/kav-keys/activate` & `/verify`: Key gắn cứng 100% cho thiết bị đầu tiên, thiết bị thứ 2 nhập cùng Key bị từ chối ngay (`device_mismatch`). Tự kiểm tra lại định kỳ mỗi 10 phút.
   - Hỗ trợ mua Key tức thì **15.000đ/Key** ngay trong tab **Mua Key KAV (15k)** trên DkTEST (`/student/kav-keys`).

5. **💯 Giải đúng 100% cục bộ toàn bộ 25/25 bài tập Toán 12 (0 Gợi ý • 0 AI) + Cày Thời Gian**:
   - Duy trì đầy đủ thành tựu v7.2: **151/151 câu thực tế** (25/25 bài tập Toán 12) + **207/207** bộ kiểm thử Ch1/3/4, chế độ **Auto Cày Thời Gian** lặp bài Nguyên hàm gốc, tự lướt bài ôn tập & xem Video x2.

---

## 📦 Các gói cài đặt trong thư mục `dist/`
- **💻 Chrome / Edge Extension (PC):** Giải nén `dist/KAV_Auto_Extension_PC_v7.3.zip` hoặc tải trực tiếp thư mục gốc trong `chrome://extensions` (*Developer Mode* → *Load unpacked* / *Reload*).
- **📜 Userscript (Tampermonkey / Violentmonkey / Safari Userscripts):** `dist/kav_auto_study.user.js`.
- **📱 Ứng dụng Android độc lập:** `dist/KAV_Auto_Toan12_v7.3.apk`.
