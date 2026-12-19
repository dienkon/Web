# Tra cứu dự án ChemDex

[Chạy website](../README.md#chạy-nhanh) · [Kiến trúc theo thư mục](SOURCE_MAP.md) · [Thư viện và phiên bản](VERSIONS.md)

## Tìm một tệp

Tại thư mục ChemDex, chạy `node scripts/source-index.mjs` rồi mở `.cache/source-index.html` trong trình duyệt. Dùng ô tìm kiếm với tên tệp, đường dẫn hoặc tên hàm xuất ra, chẳng hạn `lab-3d ParticlePool`. Chọn thư mục để xem từng cấp. Bấm vào tên tệp để mở bản cục bộ. Chạy lại sau khi thêm, đổi tên hoặc xóa tệp.

Mục lục lấy các tệp Git quản lý và tệp mới chưa bị bỏ qua trong ChemDex. Mỗi thư mục cho biết số mục con trực tiếp. Với tệp nhỏ hơn 512.000 byte thuộc định dạng hỗ trợ, mục lục còn trích xuất tiêu đề, khai báo mã, đường dẫn import tương đối hoặc các trường JSON đầu tiên. Tệp biên dịch, ảnh và dữ liệu có thể xuất hiện nếu đã được đưa vào Git. Công cụ đọc tên, kích thước và một số khai báo mã nguồn. Tên xuất được nhận diện theo mẫu, có thể thiếu với cú pháp nhiều dòng. Giữ mục lục trên máy vì có thể chứa tên tệp riêng của bản làm việc.

## Chọn điểm bắt đầu

| Nhu cầu | Phân hệ | Kiểm tra từ ChemDex |
| --- | --- | --- |
| Điều hướng, trang nguyên tố | [React](../src/main.jsx) · [Thanh bên](../platform/sidebar.js) | `npm run test:platform` |
| Tính toán và nhận ảnh | [Phương trình](../tien-ich/phuong-trinh/README.md) · [OCR](../tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/README.md) · [Chuỗi](../tien-ich/phuong-trinh/chuoi-phan-ung/README.md) | `npm run test:reactions` |
| Thực hành | [Lab 2D](../lab-2d/README.md) · [Lab 3D](../lab-3d/README.md) · [An toàn](../lab-safety/README.md) | `npm --prefix lab-2d run check` · xem lệnh từng lab |
| Học liệu và thi đấu | [Trung tâm](../trung-tam/README.md) · [Đấu trường](../dau-truong/README.md) | `npm run test:library` · `npm --prefix dau-truong test` |
| API và ngoại tuyến | [Điều phối](../api/dispatch.ts) · [Máy chủ](../server/routes/) · [Service worker](../sw.js) | `npm run lint:api` · `node --test tests/offline.test.mjs` |

## Báo cáo và bằng chứng

Các báo cáo ghi nhận từng đợt khảo sát hoặc kiểm thử. Cột bên phải dẫn đến mã hoặc tài liệu để đối chiếu lại. Kết quả của một đợt chỉ có ý nghĩa trong điều kiện đã ghi.

| Tài liệu | Điểm đối chiếu |
| --- | --- |
| [Ảnh ứng dụng, đối chiếu mạng tinh thể và bố cục nguyên tố](application-crystal-review/2026-11-12/README.md) | [application-crystal-review.spec.mjs](../tests/browser/application-crystal-review.spec.mjs) |
| [Tên chất, câu chuyện và giao diện ChemDex — 14/11/2026](chemistry-polish/2026-11-14/README.md) | [chemistry-polish.spec.mjs](../tests/browser/chemistry-polish.spec.mjs) |
| [Sửa cách vẽ tinh thể và thao tác xoay](crystal-display-fix/2026-11-12/README.md) | [crystal-display.spec.mjs](../tests/browser/crystal-display.spec.mjs) |
| [Mạng hydrogen của Băng II](ice-hydrogen-network/2026-11-13/README.md) | [test_cif_hydrogen.py](../tests/test_cif_hydrogen.py) |
| [Thành phần ion, hydrate và cấu trúc tinh thể](ionic-component-fix/2026-11-12/README.md) | [ionic-components.spec.mjs](../tests/browser/ionic-components.spec.mjs) |
| [Báo Cáo Phân Tích Số Liệu Khảo Sát Thực Nghiệm ChemDex (KHKT 2026)](khao-sat-khkt-2026-11-21/README.md) | [README.md](khao-sat-khkt-50-cau/README.md) |
| [README khảo sát KHKT ChemDex — 50 câu cốt lõi và thể lệ minigame](khao-sat-khkt-50-cau/README.md) | [README.md](khao-sat-khkt-2026-11-21/README.md) |
| [Mở rộng tinh thể, video và quan sát Lab 3D](learning-expansion/2026-11-12/README.md) | [experiment-videos.spec.mjs](../tests/browser/experiment-videos.spec.mjs) |
| [Mô hình chất, tài liệu số, video và trợ lý hóa học](learning-upgrade/2026-11-12/README.md) | [learning-upgrade.spec.mjs](../tests/browser/learning-upgrade.spec.mjs) |
| [Thư viện tên chất, mạng tinh thể và ảnh mẫu tự nhiên](library-crystal-upgrade/2026-11-11/README.md) | [library-crystals.spec.mjs](../tests/browser/library-crystals.spec.mjs) |
| [Tinh thể phân tử, CIF gốc và cảnh trưng bày](molecular-crystal-upgrade/2026-11-12/README.md) | [molecular-crystals.spec.mjs](../tests/browser/molecular-crystals.spec.mjs) |
| [Đồng phân: đọc tên rồi quan sát cấu trúc](molecular-isomer-upgrade/2026-11-12/README.md) | [molecular-isomers.test.mjs](../tests/molecular-isomers.test.mjs) |
| [Tọa độ phân tử tham chiếu NIST](nist-reference-fix/2026-11-13/README.md) | [reference-geometries.test.mjs](../tests/reference-geometries.test.mjs) |
| [Kiểm duyệt toàn bộ bảng tuần hoàn ChemDex](periodic-table-audit/2026-11-11/README.md) | [periodic-review.spec.mjs](../tests/browser/periodic-review.spec.mjs) |
| [ChemDex — kế hoạch xử lý thiếu sót ngày 14/12/2026](plan-2026-12-14/README.md) | [cong-viec.csv](plan-2026-12-14/cong-viec.csv) |
| [Liên kết hydrogen từ bảng CIF công bố](published-hydrogen-network/2026-11-13/README.md) | [cif.mjs](../shared/chemistry/cif.mjs) |
| [Bài đọc thành phần, cấu trúc và phản ứng](student-guides/2026-11-13/README.md) | [student-guides.spec.mjs](../tests/browser/student-guides.spec.mjs) |
| [Hiện trọn cụm nguyên tử qua biên ô mạng](whole-crystal-clusters/2026-11-13/README.md) | [crystal-display-clusters.mjs](../shared/chemistry/crystal-display-clusters.mjs) |
| [Bằng chứng kiểm tra nhánh vật lí thử nghiệm](../lab-3d/artifacts/verified-physics/README.md) | [auditVerifiedPhysics.mjs](../lab-3d/scripts/auditVerifiedPhysics.mjs) |
| [Audit toàn bộ phương trình hiện có](../lab-3d/docs/audit/equations/README.md) | [exportEquationAudit.mjs](../lab-3d/scripts/exportEquationAudit.mjs) |
| [Bằng chứng khảo sát Lab 3D — 28/10/2026](../lab-3d/docs/research/visual-upgrade-2026-10-28/README.md) | [FrameTelemetry.tsx](../lab-3d/src/render/FrameTelemetry.tsx) |
| [ChemDex Academy upgrade](../lab-safety/docs/academy-upgrade/README.md) | [scoring.ts](../lab-safety/src/academy/core/scoring.ts) |
| [Asset studies — thư viện phòng thí nghiệm](../lab-safety/docs/asset-studies/README.md) | [assets](../lab-safety/src/components/3d/assets) |
| [Bright lab and situation campaign](../lab-safety/docs/bright-lab/README.md) | [catalog.ts](../lab-safety/src/scenarios/catalog.ts) |
| [Hiện trường dụng cụ và phản hồi thao tác](../lab-safety/docs/instrument-upgrade/README.md) | [instrumentWork.ts](../lab-safety/src/data/instrumentWork.ts) |
| [Movement and render batching checks](../lab-safety/docs/movement-batching/README.md) | [StaticRoomBatch.tsx](../lab-safety/src/components/3d/lab/StaticRoomBatch.tsx) |
| [Player, trang phục và mobile](../lab-safety/docs/player-mobile/README.md) | [PlayerModel.tsx](../lab-safety/src/components/3d/PlayerModel.tsx) |
| [Practical lab interaction update](../lab-safety/docs/practical-review/README.md) | [PracticalSimulation.tsx](../lab-safety/src/components/ui/PracticalSimulation.tsx) |
| [Nâng cấp độ mượt của phòng — 28/10/2026](../lab-safety/docs/room-upgrade/README.md) | [LabStandardRoom.tsx](../lab-safety/src/components/3d/lab/LabStandardRoom.tsx) |
| [Kết quả nâng cấp đồ họa — 27/10/2026](../lab-safety/docs/visual-gameplay/README.md) | [PlayerMotion.ts](../lab-safety/src/core/simulation/PlayerMotion.ts) |
