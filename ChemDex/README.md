<div align="center">
  <img src="assets/icon/logo.png" alt="Logo ChemDex" width="88">
  <h1>ChemDex</h1>
  <p><strong>Tra cứu hóa học · Khám phá cấu trúc · Thực hành mô phỏng</strong></p>
  <p>
    <a href="#chạy-nhanh">Chạy thử</a> ·
    <a href="#tính-năng-và-giao-diện">Khám phá</a> ·
    <a href="docs/SOURCE_MAP.md">Bản đồ mã nguồn</a> ·
    <a href="docs/VERSIONS.md">Thư viện</a>
  </p>
  <p>
    <img alt="React 19" src="https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white">
    <img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white">
    <img alt="Node.js 22" src="https://img.shields.io/badge/Node.js-22-417E38?logo=nodedotjs&logoColor=white">
  </p>
</div>

**ChemDex** giúp học sinh tra cứu hóa học bằng tiếng Việt, quan sát cấu trúc và thử nghiệm trong phòng lab ảo. Bạn có thể bắt đầu từ ký hiệu `Cu`, xem hồ sơ đồng, tìm hợp chất chứa đồng trong thư viện.

![Bản đồ nhiệt độ âm điện trên bảng tuần hoàn React của ChemDex](docs/images/react-periodic.png)

| Bảng tuần hoàn | Tiện ích | Thực hành |
| --- | --- | --- |
| [118 nguyên tố](src/periodic/Home.jsx) | [22 công cụ chuyên biệt](data/features/main.json) | [Lab 2D](lab-2d/README.md) · [Lab 3D](lab-3d/README.md) · [An toàn](lab-safety/README.md) |

> Các số liệu dưới đây lấy từ bộ dữ liệu đi kèm phiên bản mã nguồn này, đối chiếu ngày 14/12/2026. Ảnh minh họa được chụp ở nhiều lần build. Xem [phiên bản đã khóa](docs/VERSIONS.md) khi cần tái lập môi trường.

## Mục lục

[Hướng dẫn từng phân hệ và báo cáo kiểm thử](docs/README.md) · [Kiến trúc theo thư mục](docs/SOURCE_MAP.md) · [Đo hiệu năng Lab 3D](lab-3d/README.md#đo-độ-mượt-và-kiểm-tra-hiệu-ứng)

Để tìm từng tệp, chạy `node scripts/source-index.mjs` tại ChemDex rồi mở `.cache/source-index.html`. Ví dụ, tìm `lab-3d steam` để lần từ hiệu ứng hơi nước đến các tệp liên quan. Dùng `node scripts/source-index.mjs --check` để kiểm tra đường dẫn trong các README.

- [Chạy nhanh](#chạy-nhanh)
- [Tính năng và giao diện](#tính-năng-và-giao-diện)
- [Danh sách 22 công cụ chuyên biệt](#danh-sách-22-công-cụ-chuyên-biệt)
- [Phiên bản và công nghệ](#phiên-bản-và-công-nghệ)
- [Kiến trúc và thư mục](#kiến-trúc-và-thư-mục)
- [Phát triển, build và cấu hình](#phát-triển-build-và-cấu-hình)
- [API và triển khai](#api-và-triển-khai)
- [Kiểm tra và bảo trì tài liệu](#kiểm-tra-và-bảo-trì-tài-liệu)
- [Dữ liệu, đóng góp và giấy phép](#dữ-liệu-đóng-góp-và-giấy-phép)

## Chạy nhanh

Dùng **Node.js 22.12 trở lên thuộc nhánh 22** và npm. Mở terminal trong thư mục `ChemDex/` chứa [package.json](package.json). Các lệnh dưới đây dùng chung trên Windows, macOS và Linux.

### Sửa giao diện chính

```sh
npm ci
npm run dev
```

Mở [localhost cổng 5173](http://127.0.0.1:5173/). Vite cập nhật giao diện khi bạn lưu JSX và CSS. Trang chủ, tiện ích, trình xem cấu trúc và API local có thể chạy riêng. Các liên kết tới 7 ứng dụng con dùng bản đã đóng gói trong `dist/`.

### Chạy toàn bộ website

```sh
npm ci
npm run build
npm run preview
```

Truy cập [ChemDex](http://127.0.0.1:4173/), [hồ sơ đồng](http://127.0.0.1:4173/nguyen-to.html?element=Cu), [tiện ích](http://127.0.0.1:4173/tien-ich/) và [trạng thái API](http://127.0.0.1:4173/api/health). Lần đầu cần mạng để tải các gói npm. Những lần sau, dòng `[reuse]` cho biết phần được dùng lại. Windows có thể mở `run-dev.bat` hoặc `build-and-run.bat` từ thư mục gốc.

Nếu chỉ cần chạy lại bản đã ghép, dùng `npm run preview`. Sau khi thay đổi mã, chạy lại `npm run build` để cập nhật bản này. Các tính năng AI và đồng bộ tài khoản cần [cấu hình riêng](#biến-môi-trường).

## Tính năng và giao diện

### 1. Bảng tuần hoàn và hồ sơ nguyên tố

**URL:** `/`, `/nguyen-to.html?element=Cu`.

Tra 118 nguyên tố theo tên, ký hiệu và số hiệu; mở hồ sơ có cấu hình electron, tính chất, lịch sử, ứng dụng, mô hình nguyên tử/tinh thể và media tùy nội dung có sẵn. `data/manifest.json` và `data/elements/` có đủ **118 hồ sơ**, được nhập lại từ 118 tài liệu trong `DATA PERIOD TABLE` và đối chiếu ngày **11/11/2026**. Hồ sơ có bảng đồng vị, nguồn số liệu, điều kiện phương trình và media có xuất xứ. Kho 49 mô hình hình thái khoáng vật được liên kết với 79 nguyên tố; những nguyên tố không có quặng riêng được giải thích rõ. Xem [audit từng file và kết quả kiểm tra](docs/periodic-table-audit/2026-11-11/README.md), [changelog](docs/periodic-table-audit/2026-11-11/CHANGELOG.md) và [nhật ký thao tác](docs/periodic-table-audit/2026-11-11/OPERATIONS.md).

![Hồ sơ nguyên tố đồng](docs/images/element.webp)

[Home.jsx](src/periodic/Home.jsx) điều khiển tìm kiếm, bộ lọc và bản đồ nhiệt. [Table.jsx](src/periodic/Table.jsx) hiển thị bảng và thẻ. [Article.jsx](src/periodic/Article.jsx) cung cấp khung hồ sơ cho [bộ hiển thị chi tiết](js/periodic.js). Hai địa chỉ trên dùng chung một bản React.

### 2. Điều hướng chung và tìm kiếm nhanh

Sidebar kết nối các phân hệ, hỗ trợ thu gọn và menu mobile. Nhấn **Ctrl+K / Cmd+K** hoặc chọn “Tìm nhanh” để tìm nội dung và công cụ từ một chỗ.

![Hộp tìm nhanh toàn website](docs/images/search.webp)

**Source:** `platform/sidebar.js`, `sidebar.css`, `search.js`, `search-index.js`.

### 3. Tiện ích học tập

**URL:** `/tien-ich/`.

Danh mục **26 mục** gồm 22 công cụ chuyên biệt và 4 mục khám phá/thực hành: cấu trúc 3D, Lab 2D, Lab 3D, Lab Safety. Có tìm kiếm, lọc nhóm, ghim yêu thích, cân bằng phương trình nhanh và mở công cụ chuỗi phản ứng.

![Danh mục tiện ích học tập](docs/images/tools.webp)

**Source:** [Tools.jsx](src/Tools.jsx), `platform/catalog.js`, `data/features/main.json`, `tien-ich/`.

### 4. Nhận diện phương trình và giải chuỗi phản ứng

**URL:** `/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/`, `/tien-ich/phuong-trinh/chuoi-phan-ung/`.

Nhận diện phương trình từ văn bản/ảnh, hỗ trợ OCR và phân tích phản ứng. Công cụ chuỗi nhận các chất nối bằng mũi tên, tra chuyển hóa và điều kiện theo catalog cục bộ. Thao tác có dùng AI cần backend được cấu hình.

![Nhận diện phương trình từ văn bản và ảnh](docs/images/nhan-dien-pthh-thong-minh.webp)

![Tra cứu chuỗi phản ứng](docs/images/chuoi-phan-ung.webp)

Catalog phiên bản **2** có **1.300 phản ứng**, **379 phương trình ion rút gọn**, **5.740 chuỗi** và **326 loài hóa học**, theo [bảng tổng hợp phản ứng](shared/reaction-data-summary.json). Số chuỗi là số bản ghi sinh trong catalog; cần xét điều kiện và việc tách mẫu giữa các bước khi diễn giải.

**Source:** hai app trong `tien-ich/phuong-trinh/`, `shared/chemistry/`, `shared/reaction-*.generated.json`, `server/routes/gemini/`.

### 5. Cấu trúc phân tử, ion và tinh thể 3D

**URL:** `/tien-ich/cau-truc-3d/`.

Tìm theo tên, công thức hoặc CID; lọc loại cấu trúc/nhóm chất/chất trong lab. Xoay, phóng to, đổi kiểu cầu–que/que liên kết/cầu đặc, chọn nguyên tử để đo khoảng cách/góc. Có yêu thích, so sánh, tải PNG/SDF/CIF, mở hồ sơ/lab, tra PubChem và tạo mô hình thành phần từ công thức.

![Viewer mô hình phân tử nước](docs/images/structures.webp)

Kho có **508 định danh** (gồm hai hồ sơ chất tan bổ sung) trong snapshot, gồm cấu trúc tọa độ có nguồn và mô hình thành phần được sinh. Mô hình thành phần không xác lập hình học phân tử thực nghiệm; viewer ghi nguồn và giới hạn của bản ghi đang xem.

**Source:** [Structures.jsx](src/Structures.jsx), `platform/structures.js`, `platform/viewer.js`, `viewer-canvas.js`, `shared/structures/`, `shared/structure-*.json`.

### 6. Phòng thí nghiệm 2D

**URL:** `/lab-2d/`. `/thi-nghiem`, `/thi-nghiem/`, `/thi-nghiem.html` chuyển về đây.

- Bàn thực hành với dụng cụ SVG, hóa chất, định lượng và phép đo.
- **20 thí nghiệm hướng dẫn**, mô phỏng phản ứng, nhiệt và cân bằng theo engine.
- Undo/redo, lưu/khôi phục và xuất/nhập phiên thực hành.
- Báo cáo diễn biến, phương trình, số đo, ghi chú; xuất CSV/JSON và in/lưu PDF bằng trình duyệt.

![Bàn thực hành Lab 2D](docs/images/lab-2d.webp)

**Source:** `lab-2d/src/components/`, `chemistry/`, `engine/`, `store/`, `services/`. [README Lab 2D](lab-2d/README.md).

### 7. Phòng thí nghiệm 3D

**URL:** `/lab-3d/`. `/lab` và `/lab/*` là đường dẫn tương thích chuyển về Lab 3D.

Chọn/cầm/di chuyển dụng cụ, rót và quan sát chất trong bình; theo dõi nhiệt độ, pH, lượng chất và phản ứng. Có bài hướng dẫn, panel chuẩn độ, báo cáo, thông tin nguy cơ/PPE, camera và mức chất lượng đồ họa. Engine tách logic hóa học, hiện tượng vật lý và VFX.

![Không gian thao tác Lab 3D](docs/images/lab-3d.webp)

**Source:** `lab-3d/src/`, nổi bật là `components/three/`, `engine/`, `science/`, `sim/`, `simulation/`, `vfx/`, `pour/`, `handling/`. [README Lab 3D](lab-3d/README.md).

### 8. An toàn phòng thí nghiệm và học viện

**URL:** `/lab-safety/`.

Huấn luyện nhận biết nguy cơ và xử lý tình huống trong phòng 3D: bảo hộ cá nhân, tràn đổ, chất thải, cháy và thiết bị an toàn. Màn bắt đầu giới thiệu **5 chặng**, **35 nhiệm vụ thực hành**; học viện có **44 thử thách**. Có hồ sơ nhân vật, quiz, tiến độ, chứng nhận mô phỏng và điều khiển theo thiết bị.

![Màn bắt đầu huấn luyện an toàn](docs/images/lab-safety.webp)

**Source:** `lab-safety/src/academy/`, `core/`, `components/`, `scenarios/`, `systems/`, `store/`. [README Lab Safety](lab-safety/README.md). Nội dung là mô phỏng học tập; thực hành thật cần theo nội quy cơ sở và SDS hóa chất.

### 9. Tài liệu số và hồ sơ chất

**URL:** `/trung-tam/tai-lieu-so/`.

Tìm, lọc và đọc tài liệu/hồ sơ chất, lưu dấu trang và lịch sử đọc. Nội dung có công thức, bảng, dữ liệu nguồn và liên kết sang mô hình/lab. [Báo cáo liên kết](shared/library-coverage.generated.json) ghi **493 tài liệu liên kết với 506 định danh**; nhiều định danh có thể cùng một chất. Có liên kết tài liệu không có nghĩa toàn bộ nội dung đã được đối chiếu khoa học độc lập.

![Thư viện tài liệu và hồ sơ chất](docs/images/library.webp)

**Source:** `trung-tam/src/pages/TaiLieuSoPage.tsx`, `components/`, `data/`, `utils/`; generator/audit ở `scripts/build-library.mjs`, `shared/library-*.generated.json`.

### 10. Cộng đồng hóa học

**URL:** `/trung-tam/cong-dong/`.

Trao đổi bài tập, chia sẻ nội dung, bài đăng/bình luận và thao tác AI tích hợp. Ghi bài cần đăng nhập và cấu hình Firebase phù hợp; danh sách hiển thị phụ thuộc dữ liệu dịch vụ tại thời điểm truy cập.

![Giao diện cộng đồng hóa học](docs/images/community.webp)

**Source:** `trung-tam/src/community/`, `pages/CongDongPage.tsx`, `server/routes/gemini/community.ts`.

### 11. Dữ liệu cục bộ của các tiện ích

Trang `/tien-ich/` mở danh mục công cụ. Bấm **Tra kho** để tìm trong 19 kho ví dụ. Chọn kết quả để mở công cụ và bật **Tự luyện** nếu muốn tự giải trước khi xem đáp án. Chỉ truy cập danh mục sẽ không tải trước toàn bộ tiện ích.

- Trong công cụ đổi lượng chất, nhập `CuSO4·5H2O` để tính khối lượng mol. Bộ phân tích kiểm tra cú pháp và thành phần. Nó không xác nhận chất tồn tại.
- Bảng tính tan cho chọn riêng từng ion và xem phương trình minh họa.
- Gói kiểm thử gồm 22 tiện ích, mô hình 3D cục bộ và OCR Tesseract. Xác minh Gemini, tìm PubChem, đồng bộ và các ứng dụng lab nằm ngoài gói.

Để kiểm tra khả năng dùng khi ngắt mạng, chạy `npm run build` rồi `node docs/plan-2026-12-14/probe-production.mjs msedge`. Kịch bản gửi yêu cầu tải trực tiếp cho service worker trong một hồ sơ tạm, đóng máy chủ, mở lại trình duyệt và kiểm tra các công cụ. Hồ sơ thử được xóa khi kết thúc. Kịch bản không cài dữ liệu vào trình duyệt cá nhân.

#### Kho riêng trong 22 tiện ích

- **Đọc danh pháp** có 544 mục trong bản dữ liệu Git. Thử nhập `thuoc tim`, `sắt(III) clorua` hoặc `CuSO₄·5H₂O`. Với `C2H6O`, công cụ hiển thị cả ethanol và methoxymethane. Tên sản phẩm thường dùng chỉ gợi ý thành phần chính.
- **Chuỗi phản ứng** → **Kho chuỗi phản ứng** → **Mở chỉ mục chuỗi**. Lọc 5.740 chuỗi ba bước theo chất đầu, chất trung gian, chất cuối hoặc chủ đề. Mở một hàng để xem ba phương trình, điều kiện, hiện tượng, giải thích và lưu ý khi chuyển bước. Chọn **Phân tích chuỗi này** để đưa chuỗi vào bộ giải.
- **Nhận diện phương trình** → **Kho mẫu đối chiếu OCR**. Tìm theo công thức hoặc chủ đề trong 1.300 phương trình. Chọn **Nạp mẫu chưa cân bằng** để so sánh kết quả của bộ giải cục bộ với phương trình gốc. Mẫu chữ giúp kiểm tra bộ giải. Độ chính xác nhận ảnh cần kiểm tra riêng bằng ảnh.
- **19 công cụ còn lại** có nút **Kho dữ liệu ngoại tuyến**. Tìm không dấu, lọc nhóm và chuyển trang. Các máy tính hỗ trợ **Dùng mẫu này** để nạp dữ kiện. Ví dụ trong phần nhiệt động, đối chiếu kết quả ΔG với phép đổi ΔS từ J sang kJ.

Các mục trong nhiều kho có thể cùng tham chiếu một phản ứng. Các tình huống số được sinh từ công thức để luyện tính, không phải số đo thực nghiệm. Xem [nguồn dữ liệu từng công cụ](docs/SOURCE_MAP.md#kho-dữ-liệu-từng-tiện-ích).

Kiểm tra bằng `node --test tests/tool-banks.test.mjs tests/offline.test.mjs` và `npm run test:browser -- --project=edge tests/browser/offline.spec.mjs tests/browser/tool-banks.spec.mjs`. [Bộ sinh công thức](src/composition.mjs) · [Tra cứu](src/LocalIndex.jsx) · [Đóng gói](scripts/offline.mjs) · [Service worker](sw.js)

### 12. ChemDex Arena

**URL:** `/dau-truong/`.

Đăng nhập hoặc chọn khách để luyện tập. Source có dashboard, tạo/tham gia phòng, lobby/trận đấu realtime, bảng xếp hạng, hồ sơ, lịch sử, thử thách hằng ngày, ôn theo chương và sổ lỗi. Tài khoản/nhiều người chơi phụ thuộc Firebase Auth/Firestore; ảnh dưới là màn vào ứng dụng trước đăng nhập.

![Màn vào ChemDex Arena](docs/images/arena.webp)

**Source:** `dau-truong/src/pages/`, `games/`, `features/`, `services/`, `store/`. [README Arena](dau-truong/README.md).

### 13. Chatbot theo ngữ cảnh

Chatbot trong trang nguyên tố nhận ngữ cảnh đang xem, gợi ý câu hỏi và gửi tới `/api/gemini/chat/`. Gọi AI cần khóa cấu hình ở server.

![Chatbot trong hồ sơ nguyên tố](docs/images/chatbot.webp)

**Source:** `js/chatbot.js`, `data/chatbot-responses.json`, `server/routes/gemini/chat.ts`.

### 14. Biên tập dữ liệu

**URL:** `/data-editor.html`, `/edit.html`.

Visual CMS cho phép chọn nguyên tố, chỉnh trực quan hoặc JSON, xem trước, quản lý draft/diff và nhập/xuất dữ liệu. `edit.html` nhập object để dựng giao diện; `data-editor.html` là editor đầy đủ. Lưu cloud phụ thuộc tài khoản và quyền Firebase.

![Visual CMS biên tập hồ sơ nguyên tố](docs/images/editor.webp)

**Source:** `data-editor.html`, `edit.html`, `js/data-editor.js`, `js/data-editor/`.

## Danh sách 22 công cụ chuyên biệt

Các folder dưới đây nằm trong `tien-ich/`, có URL cùng cấu trúc. Mỗi đường dẫn tương ứng với một thư mục mã nguồn. Hai ứng dụng OCR và chuỗi phản ứng có cấu hình Vite riêng. 20 công cụ còn lại dùng `Page.jsx` do web chính nạp theo URL.

| Nhóm | Công cụ / folder | Công dụng | Ảnh |
| --- | --- | --- | --- |
| Phương trình | [`phuong-trinh/nhan-dien-pthh-thong-minh/`](tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/) | Nhập text/ảnh, OCR và phân tích PTHH | [Xem](docs/images/nhan-dien-pthh-thong-minh.webp) |
| Phương trình | [`phuong-trinh/chuoi-phan-ung/`](tien-ich/phuong-trinh/chuoi-phan-ung/) | Tra chuỗi chuyển hóa và điều kiện | [Xem](docs/images/chuoi-phan-ung.webp) |
| Phương trình | [`phuong-trinh/so-oxi-hoa/`](tien-ich/phuong-trinh/so-oxi-hoa/Page.jsx) | Xác định số oxi hóa | [Xem](docs/images/so-oxi-hoa.webp) |
| Phương trình | [`phuong-trinh/phuong-trinh-ion-rut-gon/`](tien-ich/phuong-trinh/phuong-trinh-ion-rut-gon/Page.jsx) | Lập phương trình ion rút gọn | [Xem](docs/images/phuong-trinh-ion-rut-gon.webp) |
| Phương trình | [`phuong-trinh/tinh-theo-phuong-trinh/`](tien-ich/phuong-trinh/tinh-theo-phuong-trinh/Page.jsx) | Tính theo hệ số PTHH | [Xem](docs/images/tinh-theo-phuong-trinh.webp) |
| Phương trình | [Bảo toàn electron](tien-ich/phuong-trinh/bao-toan-electron/Page.jsx) | Quy đổi và giải bài toán kim loại | — |
| Hóa lý | [Phổ IR và MS](tien-ich/hoa-ly/pho-ir-ms/Page.jsx) | Đối chiếu phổ và nhận diện nhóm chức | — |
| Đại cương | [`dai-cuong/chuyen-doi-luong-chat/`](tien-ich/dai-cuong/chuyen-doi-luong-chat/Page.jsx) | Đổi mol, khối lượng, thể tích, số hạt | [Xem](docs/images/chuyen-doi-luong-chat.webp) |
| Đại cương | [`dai-cuong/tinh-toan-dung-dich/`](tien-ich/dai-cuong/tinh-toan-dung-dich/Page.jsx) | Tính các đại lượng dung dịch | [Xem](docs/images/tinh-toan-dung-dich.webp) |
| Đại cương | [`dai-cuong/hieu-suat-phan-ung/`](tien-ich/dai-cuong/hieu-suat-phan-ung/Page.jsx) | Hiệu suất và chất giới hạn | [Xem](docs/images/hieu-suat-phan-ung.webp) |
| Hóa lý | [`hoa-ly/tinh-ph/`](tien-ich/hoa-ly/tinh-ph/Page.jsx) | Tính pH | [Xem](docs/images/tinh-ph.webp) |
| Hóa lý | [`hoa-ly/can-bang-hoa-hoc/`](tien-ich/hoa-ly/can-bang-hoa-hoc/Page.jsx) | Kc, Kp và cân bằng | [Xem](docs/images/can-bang-hoa-hoc.webp) |
| Hóa lý | [`hoa-ly/nhiet-dong-luc-hoc/`](tien-ich/hoa-ly/nhiet-dong-luc-hoc/Page.jsx) | Đại lượng nhiệt động | [Xem](docs/images/nhiet-dong-luc-hoc.webp) |
| Hóa lý | [`hoa-ly/dong-hoa-hoc/`](tien-ich/hoa-ly/dong-hoa-hoc/Page.jsx) | Tốc độ và động học | [Xem](docs/images/dong-hoa-hoc.webp) |
| Hóa lý | [`hoa-ly/dien-hoa-hoc/`](tien-ich/hoa-ly/dien-hoa-hoc/Page.jsx) | Phương trình Nernst | [Xem](docs/images/dien-hoa-hoc.webp) |
| Hóa lý | [`hoa-ly/quang-pho/`](tien-ich/hoa-ly/quang-pho/Page.jsx) | Định luật Beer–Lambert | [Xem](docs/images/quang-pho.webp) |
| Tra cứu | [`tra-cuu/tinh-tan/`](tien-ich/tra-cuu/tinh-tan/Page.jsx) | Bảng tính tan | [Xem](docs/images/tinh-tan.webp) |
| Tra cứu | [`tra-cuu/day-dien-hoa/`](tien-ich/tra-cuu/day-dien-hoa/Page.jsx) | Dãy điện hóa/hoạt động hóa học | [Xem](docs/images/day-dien-hoa.webp) |
| Tra cứu | [`tra-cuu/mau-sac-nhan-biet/`](tien-ich/tra-cuu/mau-sac-nhan-biet/Page.jsx) | Màu sắc và dấu hiệu nhận biết | [Xem](docs/images/mau-sac-nhan-biet.webp) |
| Tra cứu | [`tra-cuu/danh-phap-huu-co/`](tien-ich/tra-cuu/danh-phap-huu-co/Page.jsx) | Danh pháp hữu cơ | [Xem](docs/images/danh-phap-huu-co.webp) |
| Tra cứu | [`tra-cuu/dieu-kien-phan-ung/`](tien-ich/tra-cuu/dieu-kien-phan-ung/Page.jsx) | Điều kiện phản ứng | [Xem](docs/images/dieu-kien-phan-ung.webp) |
| Tra cứu | [`tra-cuu/doc-danh-phap/`](tien-ich/tra-cuu/doc-danh-phap/Page.jsx) | Đọc danh pháp, có hỗ trợ AI | [Xem](docs/images/doc-danh-phap.webp) |

## Phiên bản và công nghệ

Phiên bản lấy từ **lockfile từng phân hệ**, không suy ra từ khoảng `^`/`~` trong manifest.

| Phân hệ | Version package | React | Vite | TypeScript | Tailwind CSS | Three.js |
| --- | --- | --- | --- | --- | --- | --- |
| Web chính / API | Chưa khai báo | 19.3.1 | 6.4.6 | 5.9.3 | 3.4.19 | 0.165.0 |
| Lab 2D | 1.0.0 | 19.3.0 | 6.4.4 | 5.8.3 | 4.3.3 | — |
| Lab 3D | 0.0.0 | 19.2.7 | 6.4.3 | 5.8.3 | 4.3.2 | 0.185.1 |
| Lab Safety | 0.0.0 | 19.3.0 | 6.4.4 | 5.8.3 | 4.3.3 | 0.185.1 |
| Trung tâm | 0.0.0 | 19.2.8 | 6.4.3 | 5.8.3 | 4.3.3 | — |
| Đấu trường | 1.0.0 | 19.2.8 | 6.4.3 | 5.8.3 | 4.3.3 | — |
| Nhận diện PTHH | 0.0.0 | 19.2.8 | 6.4.3 | 5.8.3 | 4.3.3 | — |
| Chuỗi phản ứng | 0.0.0 | 19.2.8 | 6.4.3 | 5.8.3 | 4.3.3 | — |

Web gốc còn khóa **3Dmol.js 2.5.5**, **esbuild 0.28.2**, **Playwright 1.64.1**, **Google GenAI 1.52.0**. Các app con có dependency riêng: React Three Fiber/Drei, Zustand, Firebase, KaTeX, Motion, Recharts, Tesseract tùy chức năng. [VERSIONS.md](docs/VERSIONS.md) liệt kê **toàn bộ dependency trực tiếp**, nhóm runtime/dev, khoảng khai báo và phiên bản khóa. Nhãn UI cũ có thể khác `package.json`; các package `0.0.0`/`react-example` vẫn giữ tên/phiên bản mẫu trong source.

## Kiến trúc và thư mục

```mermaid
flowchart TD
  Browser[Trình duyệt] --> Static[React + Vite · web chính và 7 phân hệ]
  Static --> Data[JSON / SDF / CIF / media trong dist]
  Static --> Local[LocalStorage / IndexedDB]
  Static --> API[api/dispatch.ts]
  API --> Routes[server/routes]
  Routes --> External[Gemini / PubChem]
  Static --> Firebase[Firebase Auth / Firestore]
  Source[Source + lockfile] --> Build[scripts/build-platform.mjs]
  Build --> Output[dist: output tổng hợp]
```

| Folder | Dùng làm gì? |
| --- | --- |
| `api/`, `server/` | Entry API và xử lý phía server |
| [src/](src/) | Điểm vào React, trang học tập, bố cục và bảng tuần hoàn |
| `platform/` | Sidebar, tìm nhanh, tiện ích, viewer cấu trúc |
| `js/`, `css/` | Bảng tuần hoàn, hồ sơ, chatbot và editor |
| `data/` | Manifest, nội dung nguyên tố và danh mục tính năng |
| `shared/` | Dữ liệu/thuật toán hóa học, cấu trúc, catalog dùng chung |
| `assets/` | Ảnh, mô hình, âm thanh, font, icon, texture |
| `tien-ich/` | Công cụ chuyên biệt, cấu trúc 3D |
| `lab-2d/` | Ứng dụng thí nghiệm SVG 2D |
| `lab-3d/` | Ứng dụng thí nghiệm 3D, engine khoa học và VFX |
| `lab-safety/` | Huấn luyện an toàn 3D và học viện |
| `trung-tam/` | Tài liệu số và cộng đồng |
| `dau-truong/` | Luyện tập, phòng đấu, hồ sơ và tiến độ |
| `scripts/` | Build, preview, sinh/audit dữ liệu, công cụ tài liệu |
| `tests/` | Node tests và Playwright tests nền tảng |
| `docs/` | Tài liệu và ảnh minh họa |
| `DATA PERIOD TABLE/` | Tư liệu nội dung theo nguyên tố còn lưu trong source |
| `dist/`, `node_modules/`, `.cache/`, `artifacts/` | Output, dependency, cache và kết quả kiểm tra |

**[SOURCE_MAP.md](docs/SOURCE_MAP.md)** giải thích chi tiết từng folder con, file entry/config, nơi sửa từng chức năng và các thư mục được sinh tự động. Người mới đọc source nên bắt đầu từ tài liệu này.

## Phát triển, build và cấu hình

### Tổ chức mã React

[Điểm vào chính](src/main.jsx) chọn trang theo URL và chỉ nạp module cần dùng. [Vite](vite.config.mjs) lấy các trang từ cùng tập thư mục. Điều hướng giữa các trang vẫn dùng đường dẫn thật, nên người học có thể lưu liên kết hoặc tải lại trực tiếp.

| Muốn thay đổi | Nơi bắt đầu | Kiểm tra nhanh |
| --- | --- | --- |
| Tìm kiếm, thẻ, bản đồ nhiệt | [src/periodic/](src/periodic/) | Tìm `dong`, mở Cu, tải lại trang |
| Menu và tìm nhanh | [sidebar.js](platform/sidebar.js), [search-index.js](platform/search-index.js) | Nhấn Ctrl+K, nhập `H2O` |
| Công cụ mới | Tạo `tien-ich/<nhóm>/<tên>/index.html` và `Page.jsx` xuất component mặc định, thêm mục trong [danh mục](data/features/main.json) | Khởi động lại Vite, mở trực tiếp URL mới và tìm trong danh mục |
| Cấu trúc 3D | [Structures.jsx](src/Structures.jsx), [trình xem](platform/viewer.js) | Mở `/tien-ich/cau-truc-3d/?compound=cid-962` |
| Tài liệu | [Dữ liệu Trung tâm](trung-tam/src/data/), [script sinh bài](scripts/build-library.mjs) | Kiểm tra đường dẫn, liên kết chất và nguồn trích dẫn |

Phần hiển thị 3D, chấm bài và một số bộ tính vẫn dùng JavaScript thao tác trên DOM sau khi React gắn component. Khi thêm giao diện mới, nên quản lý trạng thái bằng React và đặt logic tính toán trong hàm độc lập. Trang biên tập, khảo sát, 404 và một số URL cũ còn dùng HTML riêng.

### Làm việc với một phân hệ

[Danh sách ứng dụng](scripts/projects.mjs) quy định thư mục và tên dùng cho cache. Mỗi phân hệ giữ lockfile riêng để tái lập đúng phiên bản Three.js, Tailwind và các thư viện chuyên biệt. Ví dụ chạy Lab 2D từ gốc dự án

```sh
npm --prefix lab-2d ci
npm --prefix lab-2d run dev
```

Lab 2D dùng cổng `5174`, Lab 3D dùng `6767`, Safety dùng `3000`. Dùng cổng `4173` khi kiểm tra kết nối giữa các phân hệ trên bản tổng hợp.

| Lệnh tại gốc | Khi nào dùng |
| --- | --- |
| `npm run build` | Kiểm tra đầu vào, build các phân hệ thay đổi, kiểm tra thư viện và ghép vào `dist/` khi cần |
| `npm run build:web` | Chỉ biên dịch các trang React chính vào `.cache/build/web/`. Cần bước ghép để xuất bản |
| `npm run build:static` hoặc `npm run copy` | Ghép web với 7 bản build con sẵn có. Bỏ qua kiểm tra thay đổi mã nguồn con |
| `npm run build:force` | Biên dịch lại cả 8 phần, bỏ qua kết quả build đã lưu |
| `npm run setup:apps` | Cài lại phụ thuộc của cả 7 phân hệ theo lockfile, dùng sau `npm ci` ở gốc |
| `npm run build-lab-2d` · `build-lab` · `build-safety` | Build riêng một trong ba phòng thực hành |
| `npm run build-trung-tam` · `build-dau-truong` | Build riêng thư viện hoặc đấu trường |
| `npm run build-pthh` · `build-chuoi-phan-ung` | Build riêng OCR hoặc chuỗi phản ứng |
| `npm run build:data` | Tạo lại catalog, chuỗi, dữ liệu ion, cấu trúc và tài liệu khi sửa nguồn dữ liệu. Lệnh này ghi vào các thư mục được Git theo dõi |

Sau khi sửa dữ liệu đầu vào, chạy `npm run build:data`, xem `git diff`, kiểm tra bằng `npm run test:platform` và build lại. Bản build thông thường đọc dữ liệu đã sinh để tránh viết lại hàng trăm hồ sơ mỗi lần sửa giao diện. Trên máy ít RAM, đặt `$env:CHEMDEX_JOBS=1` trong PowerShell trước khi build. Mặc định hai ứng dụng con được xử lý song song.

### Cache và sản phẩm build

| Trong `.cache/` | Nội dung |
| --- | --- |
| `build/` | Dấu kiểm tra đầu vào và đầu ra từng ứng dụng, bản web đã biên dịch, thư mục ghép tạm |
| `vite/<ứng dụng>/` · `dev/` | Phụ thuộc tối ưu cho Vite và gói trình xem 3D dùng khi phát triển |
| `vitest/<ứng dụng>/` · `tests/` | Cache module kiểm thử và bundle API tạm |
| `playwright/results/` · `playwright/report/` | Trace khi lỗi và báo cáo HTML |
| `api/` | Bundle server local do preview tạo khi có yêu cầu đầu tiên |
| `python/` · `logs/` | Bytecode của script dữ liệu và nhật ký cục bộ |
| `cod-research/` · `crystal-research/` · `periodic-table-review/` | Bản tải tham khảo cho các script nghiên cứu, có thể cần mạng để tạo lại |

Git bỏ qua `.cache/`. Dừng server trước khi dọn cache. Có thể xóa riêng `.cache/build/` rồi chạy lại `npm run build`. Giữ bản tải nghiên cứu nếu còn cần phát lại dữ liệu ngoại tuyến. `node_modules/` chứa gói đã cài, `dist/` chứa sản phẩm triển khai. Ghi chú, tiến độ và phiên học nằm trong bộ nhớ trình duyệt của từng người dùng.

### Biến môi trường

| Biến | Ý nghĩa |
| --- | --- |
| `GEMINI_API_KEY` hoặc `GOOGLE_API_KEY` | Khóa AI phía server |
| `GEMINI_MODEL` | Chọn model trong handler có hỗ trợ; xem mặc định/fallback trong source |
| `CHEMDEX_RELEASE_SHA` / `VERCEL_GIT_COMMIT_SHA` | Nhãn commit trong `/api/health` |
| `PORT` | Cổng preview, mặc định `4173`; server riêng có mặc định riêng |
| `VITE_FIREBASE_*` | Cấu hình client Arena; xem `.env.example` của phân hệ |
| `CHEMDEX_TEST_URL` | URL để browser test dùng server đã có |

Máy chủ local nạp `.env.local` rồi `.env`. Biến đã có trong môi trường tiến trình được ưu tiên. Đặt khóa AI phía server trong `.env.local`, tránh đưa vào biến `VITE_*` vì Vite có thể đưa chúng vào mã tải xuống trình duyệt. Xem [hướng dẫn Arena](dau-truong/README.md) cho phần Firebase.

## API và triển khai

[Bộ định tuyến API](api/dispatch.ts) chuyển yêu cầu tới các [hàm xử lý](server/routes/).

| Nhóm API | Công dụng |
| --- | --- |
| `/api/health` | Trạng thái, thời gian, release SHA |
| `/api/chemistry/search`, `/api/chemistry/structure` | Tìm kiếm/lấy cấu trúc PubChem |
| `/api/experiment/mix`, `/api/experiment/ai-query` | Phản ứng và hỗ trợ AI |
| `/api/gemini/{chat,chain,generate,verify,community}` | Các endpoint chat, chuỗi, sinh/kiểm tra nội dung, cộng đồng |
| `/api/generate-questions`, `/api/feedback` | Tạo câu hỏi, phản hồi |

Khi triển khai trên Vercel từ kho chung, chọn thư mục gốc `ChemDex`, Node 22, lệnh `npm run build` và đầu ra `dist`. `vercel.json` khai báo redirect lab, rewrite API và fallback hai route trung tâm. Host tĩnh chỉ phục vụ `dist` cần bổ sung API/rewrite tương ứng để dùng các tính năng dịch vụ.

Server riêng có thể có API development bổ sung; endpoint trong `server.ts` không mặc nhiên được đăng ký ở dispatcher production. Xem [hướng dẫn nền tảng](docs/PLATFORM_UPGRADE.md), [xác nhận release](docs/RELEASE_VALIDATION.md).

### Lỗi thường gặp

| Dấu hiệu | Cách xử lý |
| --- | --- |
| Vite mở được trang chủ nhưng vào lab gặp 404 | Chạy `npm run build` để có bản ghép, hoặc khởi chạy riêng phân hệ cần sửa |
| Lệnh ghép báo `Missing build` | Chạy `npm run build` thay cho `build:static` khi chưa có đủ 7 thư mục đầu ra |
| Bản xem trước vẫn hiện nội dung cũ | Xác nhận đang mở đúng cổng, chạy lệnh build rồi tải lại trang. Dùng `build:force` nếu đã đổi môi trường biên dịch |
| Bài viết hoặc mô hình thiếu liên kết | Xem [báo cáo cấu trúc](shared/structure-generation-report.json), chạy `npm run library:audit` và đối chiếu mã chất gốc |
| API trả 404 trên host chỉ phục vụ file | Chạy `npm run preview` để kiểm tra cục bộ và đối chiếu [cấu hình định tuyến](vercel.json) trên máy chủ |
| Máy yếu hoặc hết RAM khi build | Đặt `CHEMDEX_JOBS=1` để xử lý từng phân hệ |

## Kiểm tra và bảo trì tài liệu

Để kiểm tra nhanh phần React vừa ghép trên Windows có sẵn Edge, chạy từ gốc sau khi build

```sh
npm run test:browser -- --project=edge tests/browser/react-pages.spec.mjs
```

Bộ kiểm tra này duyệt 20 tiện ích, thử tính số mol, chuyển giữa bảng và thẻ, bật bản đồ nhiệt và kiểm tra liên kết hồ sơ. Có thể thay `edge` bằng `chromium` sau khi cài trình duyệt của Playwright.

### Kiểm tra từng phân hệ

Chọn lệnh phù hợp phần thay đổi; không có `npm test` tổng hợp tại gốc.

```sh
npm run lint:api
npm run test:platform
npm run test:reactions
npm run library:audit
npm run catalog:audit
npm --prefix lab-2d test
npm --prefix lab-3d test
npm --prefix lab-safety test
npm --prefix lab-safety run test:practical
npm --prefix dau-truong run data:check
npm --prefix dau-truong test
```

Browser tests cần output đã build và browser Playwright. Cấu hình có Chromium, Firefox, WebKit và Edge trên Windows:

```sh
npx playwright install chromium firefox webkit
npm run test:browser -- --project=chromium
# Hoặc chạy toàn bộ project đã cài:
npm run test:browser
```

Playwright tự khởi động preview nếu chưa chỉ định URL khác. Quy trình và giới hạn kiểm thử: [PLATFORM_UPGRADE.md](docs/PLATFORM_UPGRADE.md), [RELEASE_VALIDATION.md](docs/RELEASE_VALIDATION.md).

Cập nhật phiên bản và ảnh:

```sh
node scripts/generate-readme-versions.mjs 2026-12-14
# Khi preview đang chạy, dùng terminal khác:
node scripts/capture-readme.mjs
```

Đổi ngày chốt khi tạo snapshot mới. Script chụp dùng Edge headless trên Windows, Chromium trên hệ khác; viewport **1440 × 960**, riêng bảng tuần hoàn **1920 × 1080** để hiển thị đủ các cột, xuất WebP ở `docs/images/`. Có thể chụp riêng bằng `node scripts/capture-readme.mjs periodic chatbot`. Đổi server bằng `CHEMDEX_SCREENSHOT_URL`. [Manifest ảnh](docs/images/manifest.json) ghi URL, kích thước và thời điểm chụp. Ảnh ở trạng thái chưa đăng nhập; nội dung cộng đồng có thể thay đổi. Khi đổi dependency, sinh lại [VERSIONS.md](docs/VERSIONS.md) và đồng bộ bảng tóm tắt README.

Ảnh đầu trang [react-periodic.png](docs/images/react-periodic.png) chụp riêng ở kích thước 1440 × 960 với chế độ Độ âm điện.

## Dữ liệu, đóng góp và giấy phép

- Nguồn/attribution nằm trong JSON và [ghi chú dữ liệu](docs/PLATFORM_UPGRADE.md). Cần phân biệt tọa độ tham chiếu, ô mạng lý tưởng và mô hình thành phần khi dùng kết quả.
- Sửa dataset tại nguồn rồi chạy generator/audit liên quan; không sửa riêng output build.
- Quy ước Git: làm việc trên `main`; ChemDex và DkTest dùng chung repo Git cha. Chỉ stage file thuộc tác vụ.
- Repo hiện chưa có file `LICENSE` cấp dự án để xác nhận giấy phép chung. Thư viện/dataset có giấy phép riêng; build đưa attribution được cấu hình vào `dist/licenses/`.

| Tài liệu | Nội dung |
| --- | --- |
| [SOURCE_MAP.md](docs/SOURCE_MAP.md) | Bản đồ folder/file và hướng dẫn đọc source |
| [VERSIONS.md](docs/VERSIONS.md) | Version ứng dụng và toàn bộ dependency trực tiếp |
| [PLATFORM_UPGRADE.md](docs/PLATFORM_UPGRADE.md) | Build, route, dữ liệu, phiên lab, kiểm thử |
| [MAIN_WEB_UPGRADE.md](docs/MAIN_WEB_UPGRADE.md) | Giao diện web chính và tiện ích |
| [library-dossiers.vi.md](docs/library-dossiers.vi.md) | Hồ sơ chất và liên kết thư viện |
| [restored-ui-and-structures.vi.md](docs/restored-ui-and-structures.vi.md) | Giao diện và cấu trúc |
| [RELEASE_VALIDATION.md](docs/RELEASE_VALIDATION.md) | Xác nhận bản triển khai |
| [CONTRIBUTING.md](docs/CONTRIBUTING.md) | Hướng dẫn đóng góp |

Các tài liệu kiến trúc/setup/deployment cũ trong `docs/` ghi lại giai đoạn trước, có thể còn mô tả server `5500` hoặc số app cũ. Với checkout hiện tại, ưu tiên README này, scripts trong `package.json` và cấu hình build/deploy thực tế.
