# ChemDex · Nhận diện và cân bằng phương trình

[Trang chính](../../../README.md) · [Bản đồ mã nguồn](../../../docs/README.md) · [Lệnh và thư viện](package.json)

Theo dõi [ảnh và OCR](src/utils/ocrService.ts) → [sửa ký tự](src/utils/chemRepair.ts) → [phân tích](src/utils/chemParser.ts) → [cân bằng](src/utils/chemBalancer.ts) → [xác minh](src/utils/verification.ts). [Pipeline](src/utils/pipeline.ts) điều phối xử lý. [Ngân hàng phương trình](src/EquationBank.tsx) giúp kiểm tra độc lập với chất lượng ảnh.

**Ca kiểm tra nhanh.** So kết quả nhập tay và ảnh của `H2 + O2 → H2O`. Kỳ vọng hệ số 2, 1, 2. Thử tiếp ảnh nhòe dễ lẫn chữ l với số 1, kiểm tra người học có thể sửa bản nhận diện. Đối chiếu [kiểm thử trình duyệt](../../../tests/browser/ocr-verification.spec.mjs). Một phương trình cân bằng vẫn có thể sai chất so với ảnh gốc.

## Thử lần lượt từng lớp

1. Chọn ảnh, kéo thả hoặc dán bằng Ctrl+V. So văn bản thô trước khi chấp nhận gợi ý sửa ký tự. Nếu chỉ lần đầu bị chậm, kiểm tra tải worker và dữ liệu ngôn ngữ.
2. So bản đã sửa với công thức nhập tay. Kiểm tra các trường hợp như `KCI` và `KCl` bằng ảnh gốc vì thay một chữ có thể đổi cách phân tích nguyên tố.
3. Khi thiếu sản phẩm, xem [bộ suy luận](src/utils/chemInference.ts). Đánh dấu riêng phần dự đoán và phần đọc thấy trong ảnh.
4. Khi lỗi chỉ xảy ra lúc xác minh trực tuyến, xem [máy chủ](server.ts) và [API nền tảng](../../../server/routes/gemini/verify.ts). Sau khi build, dùng `npm start` để chạy máy chủ đã đóng gói với các phụ thuộc đã cài.

## Chạy riêng

Dùng Node.js 22, mở terminal tại `tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh`. Chạy `npm ci` khi thiết lập lần đầu hoặc khi lockfile thay đổi, sau đó `npm run dev`. Mở địa chỉ terminal in ra. Chạy các bước kiểm tra dưới đây trong terminal thứ hai.

```sh
npm run lint
npm run build
```

Để thử trong toàn bộ website, quay về thư mục ChemDex, chạy `npm run build` rồi `npm run preview`. Xem [cấu hình dịch vụ](../../../README.md#biến-môi-trường) khi cần chức năng trực tuyến.

## 🔬 Thuật toán sửa sai và Cân bằng cục bộ hoạt động thế nào?

Phần xử lý văn bản cục bộ có thể chạy sau khi tải mã và dữ liệu cần thiết. Kiểm tra riêng việc tải mô hình OCR và dịch vụ AI.

### Sửa lỗi OCR cục bộ
- OCR thường quét `K»CO3` thành sai lệch. Thuật toán của chúng tôi phân rã phương trình thành các chất đơn lẻ, ánh xạ các chữ lỗi đuôi `,` -> `2`, `»` -> `2`/`3`, `I` ở cuối chất halogen -> `l` (`KCI` -> `KCl`).
- Sau đó, mỗi ứng cử viên được đưa qua bộ đánh giá hóa học chuyên sâu (Chemical Scoring Matrix): kiểm tra độ khớp với danh sách nguyên tố chuẩn tuần hoàn, định vị cấu trúc ion quen thuộc như gốc sunfat `SO4`, cacbonat `CO3`, hiđroxit `OH` để chọn ra từ khóa có số điểm cao nhất.

### Cân bằng đại số tuyến tính
- Chuyển đổi phương trình hóa học thành hệ phương trình bảo toàn khối lượng các nguyên tử thành phần:
  $$\mathbf{M} \cdot \vec{x} = \vec{0}$$
- Áp dụng phép khử Gauss trên cấu trúc lớp phân số tự chế (`Fraction` class) để tránh việc làm tròn số thực của Javascript (ví dụ: `0.33333333` gây lỗi cân bằng).
- Tìm kiếm nghiệm nguyên dương nhỏ nhất bằng cách nhân chéo bội chung nhỏ nhất (LCM) của các mẫu số và thu gọn bằng ước chung lớn nhất (GCD).
