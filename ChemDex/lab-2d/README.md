# ChemDex · Phòng thí nghiệm 2D

[Trang chính](../README.md) · [Bản đồ mã nguồn](../docs/README.md) · [Lệnh và thư viện](package.json)

[App](src/App.tsx) nối giao diện SVG với [kho trạng thái](src/store/useLabStore.ts). Khi một lần chuyển mẫu sai, kiểm tra lần lượt [lệnh chuyển](src/store/slices/transferSlice.ts), [cập nhật mô phỏng](src/store/slices/simulationSlice.ts), [quy tắc phản ứng](src/chemistry/reactions/) và [hình dụng cụ](src/components/equipment/EquipmentRenderer.tsx).

**Ca kiểm tra nhanh.** Tạo hai bình, chuyển một phần nước, ghi lại lượng ở cả hai bình rồi hoàn tác. Lưu phiên, tải lại và đối chiếu lựa chọn, thể tích, trạng thái tạm dừng. Nếu sai sau hoàn tác, xem [lịch sử](src/store/slices/historySlice.ts). Dùng `npm run check` trước khi ghép ứng dụng vào ChemDex.

## Tìm đúng lớp khi kết quả khác dự kiến

| Dấu hiệu | Tệp cần đọc | Cách khoanh vùng |
| --- | --- | --- |
| Hệ số bất thường | [Đọc công thức](src/chemistry/core/formula.ts) · [Cân bằng](src/chemistry/core/equationBalancer.ts) | So số nguyên tử và điện tích trước khi tính lượng chất. Thử cả nhóm có ngoặc và muối ngậm nước. |
| pH nhảy khi đổi nhiệt độ | [Cân bằng dung dịch](src/chemistry/equilibrium/aqueous/aqueousEquilibrium.ts) · [Nhiệt độ](src/chemistry/equilibrium/aqueous/aqueousTemperature.ts) | Giữ thành phần cố định, đổi một tham số mỗi lần và ghi lại điều kiện. |
| Đường chuẩn độ bị đứt | [Chuẩn độ](src/chemistry/equilibrium/titrationEngine.ts) · [Đại lượng đo](src/chemistry/equilibrium/analyticalTelemetry.ts) | So thể tích tích lũy với các điểm trên đồ thị và bản CSV. |
| Bài học không chuyển bước | [Bài cơ bản](src/data/experiments.ts) · [Bài nâng cao](src/data/advancedExperiments.ts) · [Câu hỏi](src/data/experimentQuizzes.ts) | Kiểm tra mã bài và trạng thái bàn ngay trước thao tác. |
| Phản ứng thiếu sau khi tải lại | [Kho cốt lõi](src/data/curriculum/curriculumCore.json) · [Nạp kho mở rộng](src/data/reactionCatalogLoader.ts) | Tách trường hợp chưa nạp xong khỏi trường hợp công thức chưa có trong danh mục. |

Trong chế độ tự do, thử kéo dụng cụ, dùng phím mũi tên để điều chỉnh và Escape để thoát thao tác. Với bài có hướng dẫn, so tiến độ, nhật ký và báo cáo trước khi đặt lại bàn. Xem giới hạn mô hình trong tài liệu bên dưới khi diễn giải kết quả.

## Chạy riêng

Dùng Node.js 22, mở terminal tại `lab-2d`. Chạy `npm ci` khi thiết lập lần đầu hoặc khi lockfile thay đổi, sau đó `npm run dev`. Mở địa chỉ terminal in ra. Chạy các bước kiểm tra dưới đây trong terminal thứ hai.

```sh
npm run lint
npm test
npm run build
```

Để thử trong toàn bộ website, quay về thư mục ChemDex, chạy `npm run build` rồi `npm run preview`. Xem [cấu hình dịch vụ](../README.md#biến-môi-trường) khi cần chức năng trực tuyến.

## 📚 Documentation

- [Source Audit & Reverse Engineering Report](docs/SOURCE_AUDIT.md)
- [Scientific Validation & Benchmark Cases](docs/SCIENTIFIC_VALIDATION.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Known Limitations & Physical Bounds](docs/KNOWN_LIMITATIONS.md)
- [Implementation Progress Dashboard](IMPLEMENTATION_PROGRESS.md)
