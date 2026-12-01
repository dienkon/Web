# KAV Manager 0.2.0

Ứng dụng Windows độc lập để quản lý khách hàng, đơn KAV, thu tiền, hoa hồng, team và chạy trình duyệt qua worker trong phiên RDP trên cùng máy.

## Mở ứng dụng

- Bộ cài: `release-0.2.0/KAV Manager Setup 0.2.0.exe`.
- Chạy ngay không cài: mở `Mo-KAV-Manager.cmd` hoặc `release-0.2.0/win-unpacked/KAV Manager.exe`.
- Worker: mở `Mo-KAV-Worker-trong-RDP.cmd` **bên trong màn hình RDP**, hoặc chạy `KAV Manager.exe --worker`.

## Thiết lập RDP lần đầu

1. Mở app quản lý ở màn hình Windows chính. Vào **Cài đặt**, giữ chế độ **Worker trong phiên RDP**.
2. Bấm **Mở RDP**. Địa chỉ mặc định `127.0.0.2`, theo kết nối nội bộ đã có trên máy. App dùng cấu hình RDP sẵn có; không cài hay sửa RDP Wrapper, không đổi tài khoản Windows hoặc bật tự đăng nhập.
3. Trong phiên RDP, mở `Mo-KAV-Worker-trong-RDP.cmd`. Nếu RDP bỏ qua chương trình khởi chạy tự động, mở file này bằng File Explorer trong RDP.
4. Bấm **Sao chép mã ghép nối** trong worker. Quay lại app quản lý, dán vào **Cài đặt → Ghép nối worker RDP**.
5. Trong worker có thể bật **Tự mở khi đăng nhập**. Việc này áp dụng cho tài khoản Windows đang mở worker.

Sau khi ghép nối, tạo đơn, nhập tài khoản/mật khẩu KAV, chọn gói và bấm **Lưu và chạy**. App gửi công việc tới worker. Một tài khoản chạy tuần tự; các tài khoản khác nhau có thể chạy song song, mặc định hai phiên.

Với tài khoản nhập bằng email, nếu KAV chỉ trả username và chưa có định danh đã gắn, app yêu cầu kiểm tra cửa sổ KAV và bấm **Xác nhận đúng tài khoản** một lần. OTP, CAPTCHA và sai mật khẩu cũng dừng để bạn xử lý trực tiếp.

## Video và tab nền

Trình duyệt riêng được mở với các tùy chọn tắt giới hạn timer/render nền. Mỗi tài khoản có profile và cửa sổ riêng. App duy trì vòng điều khiển khi bạn chuyển sang tab khác; không giả mạo số phút hoặc tiến độ KAV. Chỉ nguồn tiến độ KAV được chấp nhận mới làm tác vụ tự hoàn tất; nhánh dự đoán hoàn tất dựa trên video kết thúc đã tắt trong bản sao extension dùng cho manager.

Đóng cửa sổ app sẽ thu xuống khay hệ thống. Chọn **Thoát hoàn toàn** ở biểu tượng khay để dừng và lưu checkpoint. Máy vẫn cần bật, có mạng và phiên Windows của worker còn đăng nhập. Chưa xác minh trên phiên RDP thật khi ngắt kết nối hoặc thu nhỏ cửa sổ RDP; không cam kết các trạng thái đó vẫn được KAV tính tiến độ.

## Excel

- Vào **Đồng bộ Excel → Xem trước dữ liệu**, rồi **Đồng bộ hai chiều**.
- Lưu và đóng workbook trước khi đồng bộ. Cần Microsoft Excel desktop cài trên tài khoản Windows chạy app quản lý.
- Lần đầu app thêm ID ẩn, mở rộng bảng KAV để bao gồm cột team và cố định mã khách/đơn. Giữ mã hiển thị hiện có và giá chốt của đơn cũ.
- Chỉ các sheet KAV được cập nhật. Không nhập mật khẩu hoặc cookie vào workbook.
- Nếu cùng trường được sửa ở hai bên, chọn bản muốn giữ trong màn hình xung đột rồi đồng bộ lại.
- File mở/khóa hoặc thay đổi trong lúc ghi sẽ làm lượt đồng bộ chờ hoặc bị hủy. Giữ tối đa 10 bản sao trước khi ghi, trong thư mục dữ liệu ứng dụng.
- Chỉ bật **Tự đồng bộ** sau khi kiểm tra lượt đầu. Mặc định tắt.

## Phạm vi hiện có

- Video lớp 6–12, bài tập theo catalog lớp 10–12; có thể tạo gói giới hạn theo chương.
- Quản lý đơn, nhiều dịch vụ tuần tự, thu từng phần, hoa hồng và chi team.
- Hồ sơ trình duyệt riêng, hàng đợi, khóa tài khoản, tạm dừng, tiếp tục, checkpoint và xác nhận danh tính.
- Ghép worker HTTPS trên loopback với chứng chỉ được tin cậy từ mã ghép nối. Không mở cổng ra mạng ngoài.
- Mật khẩu mã hóa bằng Windows DPAPI thông qua Electron safeStorage; không gửi về dịch vụ trung gian.

**Gói Time hiện chờ đối chiếu thủ công.** Chưa có bộ đọc tổng thời gian KAV máy chủ được kiểm chứng, nên không dùng đồng hồ tool để tự báo xong. App chạy tác vụ theo thời lượng vận hành rồi dừng chờ kiểm tra, không coi số phút tool là số phút KAV. Sau khi kiểm tra KAV, dùng **Đối chiếu thủ công** với ghi chú. Gói thủ công cũng dùng cách này.

Không cam kết bộ giải đúng toàn bộ câu hỏi. Chưa chạy nghiệm thu với tài khoản khách thật, chưa thử tải 10 tài khoản và chưa điều khiển phiên RDP đăng nhập thật trong quá trình phát triển. Các lỗi mạng hoặc đăng nhập đang chuyển về **Cần xử lý**, có thể bấm **Tiếp tục** để khôi phục từ checkpoint.

## Phát triển và kiểm thử

```powershell
npm ci
node node_modules/electron/install.js
npm run snapshot:extension
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD/resources/browser"
npx playwright install chromium --no-shell
npm run build
npm start
npm test
node scripts/smoke-electron.cjs
node scripts/smoke-browser.cjs
node scripts/smoke-excel.cjs
npm run dist
```

`snapshot:extension` chỉ đọc thư mục `../KAV_AUTO_TOOL`, chép các tài nguyên cần thiết sang `resources/extension` và sửa riêng bản sao để tích hợp manager. Hash nguồn ghi trong `resources/extension-snapshot.json`. Không thực thi lệnh này trong lúc worker đang chạy.

`smoke-excel.cjs` dùng **bản sao** workbook thật dưới `artifacts/`; không sửa workbook gốc. Kiểm thử Electron dùng hồ sơ dữ liệu riêng và tài khoản giả. Kiểm thử video dùng video HTML5 sinh cục bộ, không đại diện cho việc máy chủ KAV tính tiến độ.

Các tệp `artifacts/` có thể chứa bản sao dữ liệu kinh doanh, nên không đưa vào Git hoặc bộ cài. Bộ cài không chứa dữ liệu thử, thông tin ghép nối hay mật khẩu khách.


## Bản 0.2.0: RDP tự động và thống kê thu chi

- RDP vẫn là mặc định. Nút **RDP / Chrome Windows** trên thanh trên cho phép chọn chạy trực tiếp trên Windows; các việc chưa gửi có thể đổi nơi chạy.
- Vào **Cài đặt → Tài khoản RDP tự động → Tạo tài khoản RDP**. Windows hiện UAC để duyệt quyền tạo người dùng. App đặt tên KAV1, KAV2… và mật khẩu `kav` theo yêu cầu. Không đổi mật khẩu hoặc quyền của các tài khoản đang có.
- Worker mới được chép vào ProgramData và tự chạy bằng Scheduled Task khi tài khoản KAV đăng nhập. Mỗi worker có cổng riêng, chứng chỉ riêng và thư mục ghép nối giới hạn quyền truy cập. Không cần copy mã cho phiên mới.
- Trên Windows Home đang có RDP Wrapper, nếu không có nhóm Remote Desktop Users, app tạo nhóm KAV RDP Users và cấp quyền đăng nhập từ xa cho nhóm này. Không thêm người dùng KAV vào Administrators, không sửa RDP Wrapper, không tắt kiểm tra TLS.
- RDP dùng cửa sổ 960 × 640, màu 16 bit, tắt hình nền/hiệu ứng/chuyển âm thanh trong cấu hình nhẹ. Mặc định 1 tài khoản, RAM trống tối thiểu 512 MB. Worker nền không mở giao diện quản lý; có thể mở từ biểu tượng khay.
- API gửi việc trả lời ngay khi nhận việc, không chờ Chrome đăng nhập xong. Bản cũ có thể hết hạn chờ trong lúc Chrome đang khởi động.
- Nếu worker cũ 0.1 đang mở, thoát worker cũ và mở lại worker 0.2 để xuất chứng chỉ ghép tự động. Bấm **Sửa kết nối / nhận lại chứng chỉ**. App không yêu cầu cài root CA toàn hệ thống hay tắt xác minh chứng chỉ.
- Thu chi có bộ lọc 7 ngày / 30 ngày / toàn bộ; tách giá trị đơn, thực thu, thực chi và dòng tiền còn lại. Công nợ khách/team/giới thiệu được tính toàn bộ và ghi nhãn riêng. Có biểu đồ, cơ cấu dịch vụ, sổ giao dịch, chi phí vận hành và xuất CSV.
- Chi phí vận hành ngoài đơn được lưu trong app và báo cáo CSV; không tự thêm vào bảng chi trả KAV của Excel.
