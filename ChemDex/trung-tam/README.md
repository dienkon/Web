# ChemDex · Tài liệu số và cộng đồng

[Trang chính](../README.md) · [Bản đồ mã nguồn](../docs/README.md) · [Lệnh và thư viện](package.json)

[App](src/App.tsx) là điểm vào để lần theo điều hướng. [Trang tài liệu](src/pages/TaiLieuSoPage.tsx) dùng [nội dung bài học](src/data/docs/). [Trang cộng đồng](src/pages/CongDongPage.tsx) mở [giao diện thảo luận](src/community/Community.tsx). Phân biệt thư mục bài học này với tài liệu phát triển ở gốc dự án.

**Sửa bài học.** Đối chiếu [trình dựng thư viện](../scripts/build-library.mjs) trước khi sửa tệp sinh tự động. Từ ChemDex chạy `npm run library:audit` và `npm run test:library`. Mở bài từ danh sách, tải lại đường dẫn trực tiếp, theo liên kết phương trình rồi quay lại. Kiểm tra tiêu đề, công thức và vị trí đọc.

**Lỗi dịch vụ.** Khi trang mở được nhưng thao tác trực tuyến thất bại, kiểm tra yêu cầu mạng và [máy chủ phát triển](server.ts). [Cấu hình nền tảng](../README.md#biến-môi-trường) mô tả dịch vụ dùng chung. Không đưa khóa riêng vào mã React.

## Chạy riêng

Dùng Node.js 22, mở terminal tại `trung-tam`. Chạy `npm ci` khi thiết lập lần đầu hoặc khi lockfile thay đổi, sau đó `npm run dev`. Mở địa chỉ terminal in ra. Chạy các bước kiểm tra dưới đây trong terminal thứ hai.

```sh
npm run lint
npm run build
```

Để thử trong toàn bộ website, quay về thư mục ChemDex, chạy `npm run build` rồi `npm run preview`. Xem [cấu hình dịch vụ](../README.md#biến-môi-trường) khi cần chức năng trực tuyến.
