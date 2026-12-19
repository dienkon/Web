# ChemDex · An toàn phòng thí nghiệm

[Trang chính](../README.md) · [Bản đồ mã nguồn](../docs/README.md) · [Lệnh và thư viện](package.json)

Có hai luồng cần kiểm tra riêng. Trong [phòng 3D](src/components/3d/lab/LabStandardRoom.tsx), đối chiếu [di chuyển](src/core/simulation/PlayerMotion.ts) với va chạm và điểm tương tác. Khi ghép mesh tĩnh, kiểm tra lại [hình học](src/components/3d/lab/staticGeometryBatch.ts) và bóng ở cửa phòng. Trong [học viện](src/academy/AcademyHub.tsx), theo dõi [tình huống](src/academy/data/cases.ts) qua [chấm điểm](src/academy/core/scoring.ts) và [hồ sơ](src/academy/core/profile.ts).

**Ca kiểm tra nhanh.** Hoàn thành một lượt, mở lại màn kết quả rồi tải lại trang. Kiểm tra tiến độ và điểm chỉ được ghi một lần. Thử thao tác cảm ứng ở màn hình hẹp. `npm test` kiểm tra phần lõi học viện, cần mở trình duyệt để đánh giá hình ảnh.

## Từ chuyển động đến phản hồi

- Nếu người chơi đứng đúng vị trí nhưng không thao tác được, kiểm tra [va chạm](src/core/simulation/CollisionSystem.ts), [chọn đối tượng](src/core/focus/FocusResolver.ts) và [tương tác](src/core/InteractionSystem.ts).
- Nếu thao tác đã nhận nhưng nhiệm vụ đứng yên, đối chiếu [giai đoạn](src/core/PhaseEngine.ts), [danh sách nhiệm vụ](src/core/TaskRegistry.ts) và [lỗi thao tác](src/core/MistakeRegistry.ts).
- Để sửa bài học, tìm mã trong [danh mục](src/scenarios/catalog.ts) hoặc [chương học](src/academy/data/chapters.ts). Kiểm tra cả màn [ôn tập](src/academy/core/review.ts) sau khi đổi tiêu chí chấm.

## Chạy riêng

Dùng Node.js 22, mở terminal tại `lab-safety`. Chạy `npm ci` khi thiết lập lần đầu hoặc khi lockfile thay đổi, sau đó `npm run dev`. Mở địa chỉ terminal in ra. Chạy các bước kiểm tra dưới đây trong terminal thứ hai.

```sh
npm run lint
npm test
npm run build
```

Để thử trong toàn bộ website, quay về thư mục ChemDex, chạy `npm run build` rồi `npm run preview`. Xem [cấu hình dịch vụ](../README.md#biến-môi-trường) khi cần chức năng trực tuyến.

## Hệ thống hình ảnh
- Màn chào dạng mission briefing đặt trên cảnh 3D chạy thật, có responsive mobile/desktop.
- HUD kính tối tương phản cao, waypoint, trạng thái an toàn và phản hồi điểm theo thời gian thực.
- Nhân vật procedural nhận trực tiếp hồ sơ đã lưu (màu da, tóc, áo, 5 kiểu tóc) và có preview 3D trong trình tạo nhân vật.
- Bụi sáng, halo, bloom, vignette và chỉ dẫn sàn tự giảm/tắt theo cấu hình hiệu năng và Reduce Motion.

## Hạn chế Nội dung
Các nội dung an toàn trong mô phỏng (quấn băng, trung hòa, chữa cháy) chỉ mang tính minh họa học tập. **KHÔNG** dùng làm quy trình đào tạo chính thức cho cơ sở thực tế (Cần đối chiếu nội quy nhà trường và phiếu an toàn SDS của hóa chất).
