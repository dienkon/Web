# DkTEST - Exam Management System

DkTEST is a modern, clean, and minimalist examination system built with React, Vite, Tailwind CSS, and Firebase.

## Ứng dụng Android (APK), iOS và đề thi offline

Phiên bản hiện tại: **2.1.13**, Android `versionCode=47`. Xem [changelog](CHANGELOG.md) và [audit phiên bản](docs/audits/2.1.13.md). Bổ sung khóa học tích hợp thứ 5 — **Sinh học 12 2K9 — Thầy Trương Công Kiên (QANDA)** (`course_sinh_hoc_truong_cong_kien_2k9`, trọn bộ *Giai đoạn 1: Xuất Phát Sớm* sắp gọn **3 nhóm lớn • 12 chương • 171 bài học • 169 video Google Drive [49đ/video = 8.281đ trọn bộ] • 2 mục chỉ tài liệu PDF [0đ] • 101 lượt đính kèm từ 96 tệp PDF gốc / 82 tài liệu chuẩn hóa theo chuyên đề**, loại trừ lộ trình Cô Trà My & các khóa chưa khai giảng, `87 KB` Firestore doc, `npm run push:sinh-tck-course`), tự động đồng bộ cùng 4 khóa sẵn có trên `/admin/courses`. Sửa triệt để lỗi tải module Vite **`Failed to load module script ... MIME type of "text/html"`** sau mỗi lần deploy (chặn rewrite SPA trả `index.html` cho `/assets/*` & tệp `.js`/`.mjs`/`.css` trong `vercel.json` & `server.ts`, tắt cache HTML cũ trên `api/social-meta.ts` / `api/exam-meta.ts` cho trình duyệt người dùng, bắt `vite:preloadError` + lỗi `<script>` pha capture ngay trong `index.html` & `lazyWithRetry.ts`). Sửa triệt để lỗi trùng lặp tài liệu và sinh mục tài liệu ảo trên tab **Chỉ Tài liệu** (`15.898 → 602` tài liệu chuẩn duy nhất trên khóa V-ACT Empire): khử trùng tự động theo cả **mã file Google Drive/URL chuẩn hóa** lẫn **tên tài liệu tiếng Việt chuẩn hóa** trong seed V-ACT (`0` trùng link / `0` trùng tên trên từng bài, `321 KB` Firestore doc), trong `buildCourseOutlineAndStats` / `buildCourseHierarchy` / `saveCourseWithLessons` và ngay trên API trả bài học phía server, bổ sung nút **`✨ Dọn trùng TL`** 1 chạm trong `CourseEditor` cùng lệnh AI **`DEDUPLICATE_COURSE_MATERIALS`**. Sửa triệt để lỗi sót bài cũ chưa phân chương khi nâng cấp khóa tích hợp (tự động dọn tài liệu `lessons` thừa trên cả Server Admin SDK lẫn Client REST fallback), nâng cấp giao diện cài đặt & phân cấp 3 tầng trong `CourseEditor.tsx` (dọn sạch/chuyển toàn bộ bài chưa phân chương 1 chạm, đổi tên/sắp xếp/xóa cả Nhóm tầng 1, chuyển nhóm cho Chương bằng menu 1 chạm, tùy chọn `Xóa chương + bài`, đổi tên/xóa cả Chuyên đề & nút xóa nhanh từng bài, tất cả hỗ trợ `Ctrl+Z`), và nâng cấp **Admin AI Agent** hỗ trợ `DELETE_UNASSIGNED_LESSONS`, `BULK_DELETE_COURSE_LESSONS`, `MANAGE_COURSE_GROUP` và `MANAGE_COURSE_CHAPTER(deleteLessons: true)` kèm ngữ cảnh nén tối ưu cho khóa 600+ bài. Nâng cấp cấu trúc danh mục & giao diện danh sách bài học 3 tầng gọn thoáng, dễ bấm trên cả máy tính lẫn điện thoại (`CourseDetail.tsx`), đồng thời sắp xếp chuẩn và khử trùng lặp hoàn chỉnh khóa học tích hợp thứ 4 — **ĐGNL V-ACT 2K9 — EMPIRE TEAM (ĐHQG TP.HCM)** (`course_dgnl_vact_empire_2k9`, đúng 2 phần **KHÓA HỌC ĐGNL V-ACT 2K9 KHÓA 1** & **BỔ TRỢ KIẾN THỨC CHUNG HSA-VACT EMPIRE** gom gọn thành **7 nhóm lớn chuẩn lồng nhau • 22 chương • 631 bài học duy nhất • 603 video Google Drive [49đ/video = 29.547đ trọn bộ] • 28 mục chỉ tài liệu PDF [0đ] • 602 tài liệu chuẩn hóa theo chuyên đề**, khôi phục đủ 8/8 video Hóa học, tự động mở thẳng chương 1 chuyên đề & tự nâng cấp an toàn không ghi đè chỉnh sửa của Admin, `npm run push:dgnl-vact-course`) — đồng bộ tự động lên Firebase cùng **Vật lý 12 2K9 — Thầy Vũ Ngọc Anh (MAPSTUDY)** (`course_vat_ly_vu_ngoc_anh_2k9`, `7 phần • 48 chương • 676 bài học • 661 video Google Drive [411 video có sẵn thời lượng thực tế 206,12 giờ] • 15 mục chỉ tài liệu PDF • 538 lượt đính kèm PDF`, giá **`49đ/video`**, loại bỏ LIVE I đợt 2/3 & HSG cấp tỉnh), **Toán 12 2K9 — Thầy Đỗ Văn Đức (TENS)** (`course_toan_do_van_duc_2k9`, `11 phần • 64 chương • 522 bài học`, đã vá bù thêm +34 thời lượng thực tế không ghi đè chỉnh sửa của Admin) và **Lịch sử 12 2K9 — Cô Nguyễn Hương Sen (SANGSANG)** (`course_lich_su_huong_sen_2k9`, `5 phần • 23 chương • 134 bài học`, `49đ/video`) (`npm run push:builtin-courses`). Bổ sung tính năng **Xem trước video trả phí (mặc định 3 phút)** do Admin bật/tắt ngay trong `CourseEditor`: mọi video thu phí cho phép học sinh đã đăng nhập xem thử đúng theo thời gian thực xem (`0` Firestore reads, cắt sạch link PDF/đề bị khóa, đếm ngược trực tiếp & gỡ hoàn toàn player/iframe khi hết giờ để yêu cầu thanh toán). **Triệt tiêu hoàn toàn Firestore Read của hệ thống Thông báo (`19.740 reads → 0`)** bằng Firebase Admin RTDB + RAM cache (gỡ bỏ `onSnapshot` 24/7 & polling 35s), đồng thời tối ưu mạnh lượt đọc `deposit_requests`, `wallet_transactions`, `ai_services` và `kav_license_keys` (cache cả danh sách rỗng `[]` và giới hạn chặt truy vấn dự phòng). **Nâng cấp đồ họa HD & cơ chế Minigame**: tủ **Thả Bóng Ziczac Neon HD** (va chạm đinh phát sóng + đuôi sao chổi), tủ **Gắp Thú 3D** (càng thủy lực 3 chấu 5 pha + tia laser định vị), **Sút Luân Lưu 3D góc nhìn trên xuống** (nhân vật Cầu thủ & Thủ môn 3D top-down + quỹ đạo bóng xoáy có bóng đổ độ cao), và **Trường đua thực tế + Sơ đồ Bảng đấu loại trực tiếp chuẩn hạt giống chéo** (`Vòng Bảng → Tứ Kết → Bán Kết → Chung Kết`). Trình chỉnh sửa khóa học (`CourseEditor`) sửa triệt để lỗi chuyển ngược `Chỉ Tài liệu` → `Bài giảng Video` (tự cất & khôi phục link video), bổ sung hoàn tác/làm lại **`Ctrl+Z` / `Ctrl+Y`** (tối đa 60 bước) và **Lịch sử gần đây tự sao lưu cục bộ mỗi 2 phút** vào IndexedDB (`0` Firestore reads); trình phát bài giảng (`DkCourseVideoPlayer` & `CourseDetail`) sửa triệt để lỗi không đếm thời gian học trên các video Google Drive không có metadata tổng thời lượng với đồng hồ `Đã học MM:SS` chạy trực tiếp từng giây. Trình đọc PDF (`DkPdfViewerModal`) sử dụng offscreen canvas double-buffering khắc phục triệt để lỗi trắng trang khi cuộn ngược; cây bài giảng **mặc định đóng gọn** tối ưu trên mobile kèm tab **Chỉ Tài liệu (không cần video)**, **Kéo-thả sắp xếp Chương/Bài/Tài liệu (`@dnd-kit`)** trong `CourseEditor`, **Admin Course AI Agent** tìm mờ tiếng Việt không dấu & thao tác hàng loạt, cùng mục **Khoá học đang theo học ("Học tiếp Bài N") & Thống kê Học tập Chi tiết** (Radar 6 trục, Lịch hoạt động 17 tuần, Biểu đồ 8 tuần, `0` Firestore reads). **Tab Mua Key KAV Pro (`/student/kav-keys`, `/admin/kav-keys`, `15.000đ/key`)** hỗ trợ thanh toán Ví DkTEST ổn định trên cả Admin SDK lẫn chế độ REST fallback, tự động ghi lịch sử giao dịch Admin và hỗ trợ sinh **Key Tĩnh khóa cứng thiết bị (`KAVS-...`, 0 lượt đọc Firestore khi kích hoạt)** lẫn **Key Linh hoạt (`KAVP-...`, chỉ đọc 1 lần duy nhất khi kích hoạt)**. Xem trước lời giải chỉ nằm ở màn hình trước khi bắt đầu (cả luồng Online lẫn Offline qua `ExamIntro` / `OfflineExamSetup`), không xuất hiện trong lúc làm bài trên web/app.

Chạy `npm run android:apk` để tạo `releases/DkTEST-2.1.1-debug.apk`. Đối với **iOS (iPhone / iPad)**, người dùng có thể cài đặt ngay ứng dụng toàn màn hình qua hồ sơ Apple Web Clip 1 chạm (`/api/app-download?platform=ios`, `.mobileconfig`), chế độ Safari "Thêm vào MH chính" (PWA Standalone), hoặc đóng gói tệp `.ipa` native từ Capacitor iOS bằng workflow GitHub Actions macOS (`.github/workflows/dktest-ios-release.yml`; bản `.ipa` chưa ký Apple Developer cần AltStore / Sideloadly / TrollStore hoặc tự ký Xcode). **Thanh điều hướng dưới trên điện thoại (Mobile Bottom Bar)** sắp xếp chuẩn theo thứ tự: **Đề thi → Luyện tập → Khóa học → Lịch sử → Danh mục**. **Kho Tài Liệu & Cây Thư Mục Phân Tầng Màu Sắc (`/documents`, `/student/documents`, `/admin/documents`)** được thiết kế phân tầng màu sắc trực quan, dễ lướt, tách bạch **Tài liệu Độc quyền DkTEST**, **Thư mục Cộng đồng** và **7 Kho Nguồn Chuẩn Gốc** (**Ngân Hàng Đề Thi `nganhangdethi.org`**, **TOANMATH `toanmath.com`**, **Kho Đề Tiếng Anh `giaoandethitienganh.info`**, **Kho Đa Môn THPT `hoctai.vn` / `tailieudethi.vn` / `dethithu.net`**, **Tài Liệu Ôn Thi EDU & ORG**, **MathVN • Nguyễn Bảo Vương • THPT.Math**) với **28.000 tài liệu chuẩn hóa** & **717 thư mục phân cấp** (trọng tâm **Lớp 12, Thi Tốt nghiệp THPT QG, Đề thi thử Trường - Sở, KSCL, Đề HK1, HK2, GK1, GK2, ĐGNL HSA / V-ACT / TSA / SPT**, cùng THCS 6–9 & Thi vào 10) tối ưu **0 lượt đọc Firestore**; tự động **gộp chung các tài liệu cùng chủ đề thành 1 thư mục gọn gàng trên Web**, kèm thanh lọc 1 chạm theo kỳ thi ưu tiên và tải trọn bộ `.ZIP`, đồng thời cung cấp tab cố định **Quản lý tài liệu đã đăng** & hộp thoại **`DocumentSupplementModal`** để từng người dùng tự tạo thư mục riêng, đăng hàng loạt nhiều tệp, bổ sung thêm tệp con/đáp án hoặc ẩn/hiện tài liệu bất kỳ lúc nào trên **Cloudinary** (sửa triệt để lỗi **401 ACL PDF** qua `raw/upload` và lỗi unmount `pdfjs-dist` v6 trên **`DkPdfViewerModal`**), cùng bộ **ảnh preview chia sẻ 1200×630 tối giản, giản dị (`/images/documents/*`)** cho cả tài liệu lẫn thư mục. **Quy tắc mở khóa Tài liệu & Bài thi Khóa học** hỗ trợ bật/tắt (ON/OFF) riêng cho Tài liệu và Bài thi theo 5 phạm vi (`any_video_in_topic` mặc định 1 video/mục, `same_lesson`, `full_topic`, `full_chapter`, `full_course`) và đồng bộ kiểm tra quyền trên máy chủ (tuyệt đối không rò rỉ `videoUrl` trả phí). **Minigame Phúc lợi & Khu Tự Chơi Miễn Phí 24/7 (`0đ`)** mở rộng lên **12 trò chơi sự kiện Live** (bổ sung **Đua Vịt Vượt Thác**, **Thả Bóng Ziczac Neon (Plinko)**, **Sút Luân Lưu Siêu Cúp**, **Gắp Thú Nhân Phẩm** cùng Vòng Quay, Lật Kho Báu, Đập Hộp, Đua Ngựa, Đua Ong, Tài Xỉu, Bầu Cua, Đoán Số kèm minh họa 1200×630), kết hợp **Khu Tự Chơi 0đ 24/7 (`SoloMinigameArcade`: Toán Nhẩm 30s, Lật Hình Trí Nhớ 4×4, Đập Chuột Xả Stress, Dò Kho Báu Né Cua 5×5, Máy Nhân Phẩm Tự Do)** và **1 Kênh Chat Chung Realtime Liên Tục (`MINIGAME_UNIFIED_CHAT_ROOM = "global"`)** đồng bộ xuyên suốt các instance Serverless qua `firebase-admin/database` (`0` Firestore reads, không giật hay nhảy phiên). Toàn bộ **14 bộ ảnh preview môn học** (kèm các alias) được thiết kế lại tối giản, rực rỡ và nhận diện tức thì ở kích thước thumbnail. **Mức độ nhận thức đề thi (`NB / TH / VD / VDC`)** hoạt động đầy đủ từ soạn thảo, ma trận & lọc câu hỏi, tạo đề con theo mức độ nhận thức (`StudentSubExamConfig` / `buildSubExamAttempt`), hiển thị ở `ExamIntro`, đến biểu đồ năng lực & lọc kết quả tại `ExamResult`. **Admin AI Agent** thông minh hơn: nạp cây thư mục hiện có (gồm cả thư mục con), khớp thông minh không phân biệt dấu/tiền tố để luôn di chuyển đề vào thư mục sẵn có (không tự tạo trùng), và mở rộng điều khiển toàn hệ thống (thư mục, đề thi, mức độ nhận thức, khóa học, minigame, thông báo). **Ép buộc cập nhật phiên bản mới (Force Update)** trên cả Android lẫn Web/PWA, sửa triệt để lỗi xung đột gói Android khi cài đè APK bằng khóa ký ổn định qua GitHub Secret / CI Cache / Local Keystore (`build.gradle`, `dktest-android-release.yml`, `build-android.ps1`), và lưu bền vững thông tin đăng nhập người dùng 3 tầng (`localStorage` + `IndexedDB` + Android Keystore AES-256-GCM) để không phải đăng nhập lại sau khi cập nhật. Dạng câu hỏi **Nối bảng 2 cột (`matching`)** hiển thị & đồng bộ đầy đủ trên toàn bộ trình chỉnh sửa và khung xem trước (`Soạn câu hỏi`, `Soạn văn bản chia đôi`, `Xem trước & Sửa song song`, `Xem thử đề`, `Xem trước đề & lời giải`, xuất Word/PDF/LaTeX), hỗ trợ cấu hình **Chỉ 1 ô – 1 mạch (`one_to_one`)** hoặc **Cho phép 1 ô nối nhiều mạch (`multiple`)**, cho phép **các ô gây nhiễu không cần nối** ở cả hai cột, và tối ưu thao tác chạm trên điện thoại với thanh nối nhanh tại chỗ cùng chế độ **Ghép nhanh ĐT**. Giao diện người dùng mới luôn mặc định **chế độ Sáng (Light)** và hỗ trợ **chế độ Tối (Dark)** chuẩn tương phản toàn hệ thống (4 mức độ sâu tối). Có mạng: app mặc định ở Online với giao diện trang chủ giống website, chỉ tải 5 đề đã phát hành vừa chỉnh sửa lúc mở; nút điều hướng web được gộp chung vào một tab **Đề thi**; thanh sidebar trên di động hỗ trợ cuộn dọc mượt mà đầy đủ mọi mục; banner tải app & hộp thoại `AppInstallModal` hỗ trợ tải trực tiếp cả **iOS** lẫn **Android APK** kèm số phiên bản qua `/api/app-download`. Hệ thống **loại bỏ hoàn toàn `alert()` mặc định của trình duyệt** bằng hộp thoại popup riêng đồng bộ toàn hệ thống (`AppDialogHost`), tích hợp **Thông báo trực tiếp Web & Điện thoại Android** (`NotificationPermissionController`, `DkNotificationsPlugin`, `NotificationPollWorker`, Service Worker `/sw-notifications.js`) tự xin quyền thông báo khi lần đầu mở web/app và phát thông báo thật tới điện thoại (tối ưu chỉ tải 5 thông báo & 5 yêu cầu nạp tiền gần nhất để tiết kiệm Firestore READ). Bấm mã đề ở thông tin bài để sao chép; ô mã đề nhận cả link mời và tự mở trang thông tin đề khi dán. Trong thông tin đề, nút tải xuất hiện khi có quyền (đề trả phí phải được mua/cấp quyền). Offline: chỉ đọc đề đã tải trên máy, có thiết lập đề con, tệp đính kèm và xem trước đề gốc tương đương online trước khi bắt đầu làm bài, tự đồng bộ bài nộp khi nối mạng. Hệ thống hỗ trợ **Cửa hàng Acc AI & Quản lý Khách hàng / Công nợ** (`/student/ai-shop` chia gọn 6 nhóm dịch vụ, bắt buộc SĐT Zalo mọi đơn, bắt buộc Email nâng cấp cho Add Fam / Yt Pre / Verify Student, khách có thể **tự hủy / bật lại gia hạn gói slot theo tháng**, báo Discord Admin kèm link xử lý trực tiếp, nhận thông báo + ghi chú + ảnh/file từ Admin và xem lịch sử giao dịch; `/admin/ai-shop` đầy đủ 7 mục quản lý công nợ & nhập/xuất Excel), **Khóa học** (`/student/courses`, `/admin/courses`), **Hành trình học tập** (`/journey`), **Voucher chuẩn cơ chế Shopee** (kèm ảnh preview tối giản, hiện đại `/images/voucher-banner.jpg`), **Giới thiệu bạn bè (Ref)** (`/ref/:code`), **Bản quyền & Pháp lý chi tiết 8 điều khoản** (mở popup trực tiếp tại trang Đăng ký), và **Đấu Trường (Arena)** chạy trên Firebase Realtime Database (`rtdb`, 0 Firestore reads/writes). Xem [hướng dẫn](docs/android-offline.md) và [kế hoạch Khóa học](docs/courses-feature-plan.md). Mọi cải tiến tiếp theo cần tăng version, cập nhật changelog và có audit chi tiết theo [AGENTS.md](AGENTS.md).

Trước khi phân phối rộng, cần triển khai backend, rules/indexes và chuyển câu hỏi nhúng của đề trả phí legacy theo [audit](docs/audits/1.8.27.md#deployment-prerequisites). Các bước production này chưa thực hiện vì Firebase CLI chưa đăng nhập. Có công cụ dry-run/backup `npm run migrate:paid-content`, đã kiểm tra bằng emulator. APK hiện là bản debug; chưa kiểm thử trên điện thoại thật.

App Links Android: cài APK 1.8.30 trở lên để hệ điều hành mở link website bằng app sau khi xác minh domain/chứng chỉ. Nếu trình duyệt nhúng giữ link trong web, bấm **Mở trong app**; máy chưa cài tiếp tục web. Xem điều kiện triển khai và kiểm tra thiết bị trong [audit](docs/audits/1.8.30.md).

## JSON Format

DkTEST features a robust **JSON Exam Import/Export Engine** designed to handle full exam data, question banks, and individual sections safely and efficiently. The JSON format is considered a primary exchange format for DkTEST.

### Schema Version

The current schema version is **V3**. The system uses a strict versioning mechanism to ensure backward and forward compatibility.

```json
{
  "version": 3,
  "exportType": "exam",
  ...
}
```

### Import JSON

You can import JSON files in the following ways:
- **Admin Dashboard**: Import an entire exam (creates a new exam or updates an existing one).
- **Exam Editor**: Import a Question Bank directly into a specific section.

Features of the Import Engine:
- **Validation**: Strict validation of schemas using `zod`.
- **Normalization**: Automatic conversion of legacy formats (like `mcq`, `short`) to V3 standard (`single_choice`, `short_answer`).
- **Preview**: Displays a summary of the exam, question count, and any validation warnings before committing to the database.
- **Batched Uploads**: Questions are mapped to their respective sections and uploaded efficiently.
- **Safety**: Re-generates unique IDs for questions if importing as a new copy to avoid Firestore conflicts.

### Export JSON

Exporting is highly granular. You can export:
1. **Full Exam**: In the Exam Editor, click "Export Full JSON" to download the exam metadata, sections, and all questions.
2. **Specific Section**: In the section menu, click the download icon to export only that section and its questions.
3. **Question Bank**: Select specific questions and export them.

### Migration & Legacy Compatibility

The engine guarantees backward compatibility with older exam structures (V1 and V2).
- If you import a V2 file without sections, the system will automatically create a default "Phần I" section and place all questions there.
- Legacy `originalOptions` and `optionOrder` fields are correctly interpreted to retain the originally intended correct answers without randomizing them incorrectly.

### Example JSON

For a detailed example of the V3 Schema, please see:
- Schema Definition: `docs/schemas/exam-v3.schema.json`
- Example Data: `docs/exam-json-example.json`

## Local Development

### 1. Cài đặt Dependencies
```bash
npm install
```

### 2. Thiết lập Biến môi trường (.env)
Sao chép `.env.example` thành `.env` và điền cấu hình Firebase của bạn:
```bash
cp .env.example .env
```
Các biến cần thiết:
- **Client (Frontend)**: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, v.v.
- **Server (Backend Admin SDK)**: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.

### 3. Thiết lập Tài khoản Super Admin đầu tiên
Sử dụng script bootstrap để cấp quyền Super Admin cho tài khoản của bạn:
```bash
npm run bootstrap:admin admin@dktest.edu.vn --password=AdminSecure#2026
```
Hoặc nếu tài khoản đã đăng ký trên Firebase Auth:
```bash
npm run bootstrap:admin admin@dktest.edu.vn
```

### 4. Khởi chạy Ứng dụng
```bash
# Khởi chạy Express Backend + Vite Frontend (Cổng 3636)
npm run dev

# Nếu gặp lỗi cổng 3636 đang bận (EADDRINUSE), giải phóng cổng bằng lệnh:
npm run kill:port

# Kiểm tra kiểu dữ liệu TypeScript
npm run lint

# Build cho Production
npm run build
```

---

## Hệ thống Tài khoản & Phân quyền (Account & Auth System)

DkTEST cung cấp hệ sinh thái tài khoản toàn diện với Firebase Authentication và Firebase Admin SDK:

### 1. Vai trò Người dùng (User Roles)
- **Học sinh (`student`)**:
  - Đăng ký / Đăng nhập bằng Email/Mật khẩu hoặc Google Sign-In.
  - Tạo mã mời phụ huynh ngẫu nhiên định dạng `DK-XXXXX` (hiệu lực 7 ngày).
  - Làm bài thi trắc nghiệm & tự luận, xem lại kết quả thi, bảng thành tích cá nhân và tiến độ hoàn thiện hồ sơ.
- **Phụ huynh (`parent`)**:
  - Đăng ký / Đăng nhập, liên kết tài khoản con qua mã mời `DK-XXXXX`.
  - Theo dõi tiến độ học tập, điểm thi và lịch sử làm bài của con.
- **Quản trị viên (`admin`) / Super Admin (`super_admin`)**:
  - Đăng nhập bảo mật tại `/admin/login`.
  - **Students Management** (`/admin/students`): Danh sách học sinh với tìm kiếm debounced, bộ lọc lớp/trạng thái, sắp xếp `createdAt DESC`, bulk actions (phê duyệt/đình chỉ/xóa), xuất CSV UTF-8 BOM.
  - **Parents Management** (`/admin/parents`): Quản lý tài khoản phụ huynh và mối liên kết gia đình.
  - **User Detail** (`/admin/users/:uid`): Xem chi tiết hồ sơ đa tab: Tổng quan, Hồ sơ, Gia đình, Lịch sử thi, Nhật ký hoạt động, Cấu hình bảo mật.
  - **Data Health & Reconciliation** (`/admin/data-health`): Quét lỗi toàn vẹn dữ liệu (hồ sơ mồ côi, tài khoản treo), hỗ trợ Dry-run và Tự động sửa chữa an toàn.
  - **Audit Logs** (`/admin/audit-logs`): Lưu vết mọi hành động quản trị viên có đầy đủ IP, User-Agent và Timestamp.
  - **Classes Analytics** (`/admin/classes`): Thống kê theo lớp học và xem danh sách học sinh theo khối.
  - **System Health** (`/admin/system-health`): Giám sát trạng thái hoạt động và độ trễ của Firebase Auth, Firestore và RTDB.

### 2. Bảo mật & Quy tắc Firestore (Security Rules)
Hệ thống sử dụng quy tắc Firestore phân quyền nhiều lớp (`firestore.rules`):
- Không lưu mật khẩu dạng plain-text ở Firestore hay Client.
- Chặn người dùng tự ý thay đổi `role` hoặc `status` của chính mình.
- Bảo vệ dữ liệu bài nộp (`submissions`), chỉ học sinh sở hữu, phụ huynh liên kết hoặc quản trị viên mới có quyền xem.
- Xác thực Token ID phía server qua Middleware `requireAuth`, `requireAdmin`, `requireSuperAdmin`.

