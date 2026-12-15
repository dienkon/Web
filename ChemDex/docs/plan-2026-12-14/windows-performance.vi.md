# Kiểm tra bản Windows và hiệu năng ngày 15/12/2026

## P06 · Windows 2.0.0

[Biên bản WebView2 và SHA-256](windows-smoke.json) ghi lại ba lượt mở bằng WebView2 158.0.4370.61. Bản thử đóng gói 5.385 tệp từ thư mục làm việc. Có thể tái hiện bằng `./scripts/build-rust-desktop.ps1` trên Windows với bộ công cụ Rust và WebView2. Không dùng `-SkipWebBuild` nếu chưa có bản web mới.

| Bản chạy | Thời gian đến khi có WebGL2 | Dữ liệu kiểm tra |
|---|---:|---|
| Portable, hồ sơ mới | 3.053 ms | 118 nguyên tố, pH 2,000, Lab 3D |
| Cài im lặng vào thư mục tạm | 4.678 ms | Hồ sơ mới, 118 nguyên tố, pH và Lab 3D |
| Mở lại bản cài | 2.512 ms | Đọc lại dấu kiểm localStorage, cùng origin, pH và Lab 3D |

Cả ba lượt có canvas Three.js r185 với ngữ cảnh WebGL2 còn hoạt động. Thời gian gồm điều hướng và khoảng chờ của kịch bản. Chưa đo thời gian khởi động thuần hay xác nhận nội dung từng khung hình. Dấu kiểm chỉ chứng minh dữ liệu trình duyệt tồn tại qua hai lần mở. Chưa kiểm nâng từ một phiên bản cũ có hồ sơ học thực, OCR và Lab 2D trong WebView2, hoặc Android.

Trình gỡ chỉ xóa tệp ứng dụng và tệp gỡ cài đặt trong thư mục đích. Bản cài thử bỏ qua shortcut và đăng ký hệ thống. Khi gỡ bản có đăng ký, chỉ xử lý mục hệ thống nếu đường dẫn đăng ký trùng đích. Kiểm thử giữ lại tệp ghi chú trong thư mục cài, từ chối gỡ khi thiếu tệp gỡ và thử riêng đường dẫn có dấu tiếng Việt, dấu cách và ký tự &. Chưa thử xóa đăng ký của bản cài thật.

## P07 · Đo trên máy phát triển

[Đầu ra thô](profile-edge.json) từ `node scripts/profile-study.mjs profile.json msedge` với bản web đã dựng. Windows, Core i5-12450HX, RAM hệ thống khoảng 11,7 GiB, Edge 159.0.4402.55 headless. Năm lượt tạo ngữ cảnh mới và năm lượt tải lại cùng ngữ cảnh. Trình duyệt dùng chung tiến trình và bộ đệm đĩa của hệ điều hành.

- Trung vị từ khi điều hướng trang pH tới khi thấy ô nhập là 193 ms ở ngữ cảnh mới và 158 ms khi tải lại. Thao tác nhập, bấm tính và chờ đáp án có trung vị 66 ms, gồm cả chi phí tự động hóa.
- Mười lần chuyển giữa tinh thể NaCl và sơ đồ thành phần có trung vị 57 ms. Không ghi nhận mất ngữ cảnh WebGL hay lỗi trang. Bộ nhớ heap JavaScript dao động từ 6,95 đến 10,48 MB. Chưa đo bộ nhớ GPU hoặc loại trừ rò rỉ trong phiên dài.
- Khoảng cách giữa các lần gọi requestAnimationFrame không đại diện cho FPS hiển thị trên thiết bị. Chưa đủ ba cấu hình, phiên lab 15 phút hoặc đường cơ sở để tính mức thay đổi 10%.
