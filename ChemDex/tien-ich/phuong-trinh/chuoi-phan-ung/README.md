# ChemDex · Chuỗi phản ứng

[Trang chính](../../../README.md) · [Bản đồ mã nguồn](../../../docs/README.md) · [Lệnh và thư viện](package.json)

[Giao diện](src/App.tsx) dùng [ngân hàng chuỗi](src/ChainBank.tsx) và [bộ tra cục bộ](src/localCatalog.ts). Lần tra đầu tải [danh mục chung](../../../shared/chemistry/catalog-loader.mjs) rồi lập chỉ mục. Nếu tải thất bại, lần yêu cầu sau có thể thử lại. [Bộ giải](../../../shared/chemistry/reaction-catalog.mjs) nhận yêu cầu phân tích chuỗi hoặc tìm đường đi giữa chất đầu và chất cuối.

**Ca kiểm tra nhanh.** Mở một ví dụ có sẵn, đối chiếu từng chất trung gian rồi thay chất cuối bằng công thức không có trong kho. Phân biệt lỗi tải dữ liệu với trường hợp chưa tìm được đường đi. Kiểm tra lại sau khi ngắt mạng với dữ liệu đã tải. Từ ChemDex chạy `npm run catalog:audit` và `npm run test:reactions`.

## Chạy riêng

Dùng Node.js 22, mở terminal tại `tien-ich/phuong-trinh/chuoi-phan-ung`. Chạy `npm ci` khi thiết lập lần đầu hoặc khi lockfile thay đổi, sau đó `npm run dev`. Mở địa chỉ terminal in ra. Chạy các bước kiểm tra dưới đây trong terminal thứ hai.

```sh
npm run lint
npm run build
```

Để thử trong toàn bộ website, quay về thư mục ChemDex, chạy `npm run build` rồi `npm run preview`. Xem [cấu hình dịch vụ](../../../README.md#biến-môi-trường) khi cần chức năng trực tuyến.
