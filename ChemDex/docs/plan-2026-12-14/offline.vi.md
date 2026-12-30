# Duy trì gói học ngoại tuyến khi cập nhật

[Quay lại kế hoạch](README.md) · O1–O4 · Phụ trách đề xuất gồm lập trình viên web và QA trình duyệt.

## Trạng thái ngày 17/12/2026

Trang Tiện ích đã bỏ ô tra cứu chung và nút tải gói theo quyết định của chủ dự án. Mỗi tiện ích vẫn có kho riêng. Mở danh mục không tự tải toàn bộ kho. Khi kiểm thử, `prepareOfflineTools` trong [offline-journey.mjs](../../tests/browser/offline-journey.mjs) xác nhận giao diện và trạng thái ban đầu, sau đó chủ động gửi lệnh `tools-download` đến service worker trong hồ sơ riêng. Kết quả dưới đây chỉ xác nhận hoạt động của gói đã được chuẩn bị theo cách này.

- Chrome, Edge, Firefox và WebKit đều qua thử nghiệm sửa tệp khi đóng tab khởi tạo, lỗi hạn mức, sai MIME và khởi động lại ngoại tuyến với bộ dữ liệu thử.
- WebKit 27.2 tải gói thật `d841c4ce0451cbfadca0` gồm 561 URL, 81.300.489 byte trong 619,779 giây. Sau khi tắt máy chủ và mở lại trình duyệt, kiểm tra 22 tiện ích, trình xem 3D và OCR đều đạt. Bài thử dùng thời gian chờ tính từ lần có tiến độ gần nhất.
- Sau thay đổi xếp hạng tra cứu, `verify-release.mjs` kiểm tra 7.984 tệp của bản `5761b64d26e9ec8ee8e8`, gồm 561 URL ngoại tuyến và 81.301.061 byte. Hai mã gói trên thuộc hai bản dựng khác nhau. Vẫn cần kiểm tra thiết bị Android thật.

### Bản ghép sau khi sửa tiện ích phương trình

Cả bốn trình duyệt đã kiểm cùng phiên bản `094aa2d8823e475a9942` gồm 563 URL và 81.305.698 byte. Mỗi lượt dùng hồ sơ mới, tắt máy chủ sau khi tải rồi mở lại trình duyệt với hồ sơ vừa tạo. Sau khi khởi động lại, cả bốn lượt đều mở được 22 tiện ích, trình xem 3D, OCR và phần sửa kết quả bằng tay.

| Trình duyệt | Tải và xác minh (giây) | Cả lượt (giây) |
| --- | ---: | ---: |
| Chrome | 5,179 | 19,858 |
| Edge | 10,679 | 45,569 |
| Firefox | 19,556 | 107,992 |
| WebKit | 601,321 | 614,084 |

Đây là một lần chạy mỗi trình duyệt trên máy chủ cục bộ. Số liệu không dự báo thời gian tải qua mạng lớp học. Chạy lại bằng `node docs/plan-2026-12-14/probe-production.mjs msedge` rồi thay `msedge` bằng `chrome`, `firefox` hoặc `webkit`.

## 1. Điều đã tái hiện ngày 14/12/2026

Bản ghép đang có tại `dist/sw.js` khai báo phiên bản `68978604e382da883c11`, 553 URL, 55.719.418 byte trước nén truyền tải. Đây là kích thước tệp cộng dồn, chưa đo dung lượng trình duyệt thực cấp. Phạm vi theo `src/OfflineTools.jsx` gồm 22 tiện ích, tra cứu và cấu trúc cục bộ. AI, Lab và dịch vụ từ xa có yêu cầu riêng.

Chạy từ thư mục ChemDex trên máy có Edge và các gói npm của dự án.

```sh
node docs/plan-2026-12-14/probe-offline.mjs msedge
```

[Chương trình tái hiện](probe-offline.mjs) dùng chính `sw.js`, máy chủ loopback cổng ngẫu nhiên và hồ sơ trình duyệt mới. Hai tệp văn bản mỗi tệp một byte đại diện cho cùng hai đường dẫn qua hai phiên bản. Bài thử buộc tệp thứ hai trả 503 lúc cập nhật rồi mô phỏng thiếu tệp bằng cách xóa một mục trong cache thử. Mô phỏng này không xác định tần suất sự cố trong lớp học.

| Thời điểm | Kết quả Edge đã đo khi ngắt mạng | Kỳ vọng sau sửa |
| --- | --- | --- |
| Tải A thành công | `ready=true`, đọc A và A | A và A |
| B được kích hoạt, tải tệp thứ hai lỗi | A vẫn có tệp thứ hai. Lần đọc trả B và lỗi | Phiên dùng A đọc A và A. Báo cập nhật B chưa xong |
| Thử lại B thành công | `ready=true`, đọc B và B | Phiên mới đọc B và B |
| Xóa tệp thứ hai của B | `ready=true`, đọc B và lỗi | Hiển thị gói thiếu, cho sửa và xác minh lại |

Sau khi triển khai, chương trình kiểm tra tự động cả hai phiên bản, lỗi mã băm và hai yêu cầu sửa đồng thời. Bảng trên giữ số liệu trước sửa. Khi thay giao thức kích hoạt hoặc cách đặt tên cache, cập nhật phần tạo tình huống của bài thử cùng lúc. Giữ nguyên yêu cầu về kết quả người học quan sát được.

## 2. Vì sao xảy ra

1. `scripts/offline.mjs` băm cả đường dẫn, nội dung tệp và worker để đặt phiên bản. Worker mới dùng `skipWaiting()` và `clients.claim()`. Trang mở từ bản trước có thể chuyển sang worker mới khi vẫn giữ mã JavaScript cũ. Xem [vòng đời service worker](https://web.dev/articles/service-worker-lifecycle).
2. `sw.js` ghi tuần tự theo từng tác vụ vào cache mang khóa của bản mới, tối đa sáu tác vụ song song. Trình xử lý fetch chỉ mở cache theo khóa hiện tại và cho phép đọc từng tệp trước khi có dấu hoàn thành. A còn tồn tại sau lỗi nhưng không được chọn.
3. `tools-status` chỉ kiểm tra `/__tools_ready__`. Dấu này được ghi sau khi tải xong. Nó không phát hiện tệp mất sau đó. Cùng lúc, tải lại cùng phiên bản có thể ghi trực tiếp vào gói đang dùng.
4. `src/OfflineTools.jsx` có thời gian chờ 12 giây cho trạng thái và 240 giây cho tải. Hết chờ trên giao diện không đồng nghĩa worker đã dừng. Có thể xuất hiện hai yêu cầu đồng thời từ hai tab.

## 3. Thứ tự triển khai

| Mã | Ngày công dự kiến | Công việc cụ thể | Bằng chứng hoàn tất |
| --- | ---: | --- | --- |
| O1 | 1–2 | Đưa bốn tình huống trên vào Playwright với máy chủ thử độc lập. Thêm hai trang HTML A/B tham chiếu các tên tệp có hash khác nhau, tab cũ tải mô-đun trễ. | Trước khi sửa, hai lỗi đều tái hiện. Kiểm tra dùng nội dung, trạng thái và phiên bản thay vì chỉ đếm yêu cầu. |
| O2 | 3–5 | Tạo manifest gồm phiên bản, URL chuẩn hóa, loại nội dung, kích thước và mã băm. Ghi vào cache tạm riêng từng lượt tải. Kiểm tra đủ tệp và băm trước khi đánh dấu hoàn tất. Ghi con trỏ tới phiên bản đã xác minh trong một giao dịch IndexedDB. | Ngắt tải ở tệp đầu, giữa và cuối đều không đổi phiên bản đã dùng. Dừng worker giữa ghi tệp và đổi con trỏ rồi mở lại vẫn dùng gói hợp lệ. |
| O3 | 2–3 | Chọn gói cho từng phiên, giữ manifest A để phân giải cả URL đã biến mất ở B. Với tab A còn mở, thông báo đã có B và đề nghị tải lại. Dọn gói cũ sau khi không còn phiên dùng nó. | Không trộn HTML A với mô-đun B. Hai tab cũ, mới đều mở được tính năng tải trễ khi mất mạng. Phiên mới sau khi đóng tất cả tab dùng B. |
| O4 | 2–3 | Thêm trạng thái chưa tải, đang tải, đang kiểm tra, sẵn sàng, thiếu tệp, cập nhật lỗi. Hiện tiến độ theo số byte và tệp. Hỗ trợ sửa phần thiếu, hủy và thử lại. | Khi thiếu một tệp, trạng thái chuyển sang cần sửa. Sửa xong chạy được OCR và tiện ích chưa mở lần nào. Hủy không làm mất gói trước. |

**Thiết kế cần chốt trước O2.** Cache Storage và IndexedDB có vòng đời riêng. Đặt thứ tự ghi sao cho mất điện chỉ để lại cache tạm hoặc con trỏ cũ. Khi khởi động lại, kiểm tra con trỏ còn trỏ tới gói dùng được. Nếu cả hai bản đều thiếu, báo rõ phải kết nối lại. Với bản cũ chỉ có dấu hoàn thành, cần bản chuyển tiếp lưu manifest A trước khi áp dụng cơ chế mới. Nếu không xác định được phiên bản đang chạy trong tab, đề nghị tải lại có chủ đích khi có mạng.

**Kiểm soát dung lượng.** Dùng `navigator.storage.estimate()` khi có, cho người dùng biết dung lượng dự kiến và phần trống ước tính. Bắt `QuotaExceededError` khi ghi thực tế. Giữ lịch sử, bản nháp, tiến độ và gói tốt gần nhất. Có thể cho người dùng tự xóa gói cũ sau cảnh báo. [MDN mô tả giới hạn lưu trữ, ước lượng và xử lý khi hết chỗ](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).

**Cách kiểm tra gói.** Sau tải, đối chiếu từng nội dung. Lúc mở trang, so danh sách khóa với manifest đã xác minh, kiểm tra tệp khởi động và kiểm tra lại tệp lỗi khi đọc. Có nút kiểm tra toàn bộ theo yêu cầu. Đo chi phí trên điện thoại trước khi quyết định tần suất băm lại. Khi nhận HTTP 404 hay 503 cho điều hướng thuộc gói, thử phiên bản đã ghim và ghi rõ đang dùng bản lưu. Giữ nguyên lỗi API, chỉ xử lý GET tĩnh trong manifest.

## 4. Ma trận thử nghiệm phát hành

| Ca | Thao tác | Kết quả cần lưu |
| --- | --- | --- |
| O-T1 | Cài mới, mạng ngắt ở 0%, 50%, sát cuối | Không báo sẵn sàng sai, lần tiếp theo khôi phục được |
| O-T2 | A đã đủ, B lỗi, tải lại, đóng trình duyệt và khởi động khi ngoại tuyến | URL thuộc A vẫn dùng được, ghi tên phiên bản thực |
| O-T3 | B đổi tên chunk và bỏ một URL, tab A mở sẵn | Tab A tiếp tục dùng A, tab B không phụ thuộc vào tệp A |
| O-T4 | Gọi tải đồng thời, đóng một tab, giả lập hết dung lượng | Một lượt ghi hợp lệ, tab còn lại nhận trạng thái cuối, dữ liệu học vẫn còn |
| O-T5 | Mất một tệp, trả HTML thay wasm, trả JSON sai nội dung hoặc sai hash | Phát hiện thiếu hoặc sai, không kích hoạt bản lỗi |
| O-T6 | Truy cập trực tiếp bằng đường dẫn có query, `index.html`, dấu gạch cuối | Cùng tài nguyên tĩnh khi hợp lệ, giữ tham số công thức trong trang |
| O-T7 | Ngắt mạng rồi dùng 22 tiện ích và viewer | Chạy lại `tests/browser/offline.spec.mjs` và `tool-banks.spec.mjs`. OCR phải đọc được mẫu chuẩn và cho sửa ký tự sai. |
| O-T8 | Nâng bản trên Chrome/Edge, Firefox, WebKit rồi thử Android thật | Lưu phiên bản trình duyệt, thời gian kiểm tra, số tệp tải lại và dung lượng trước/sau |

**Dung lượng cần điều tra sau khi ổn định.** Trong bản ghép này JSON catalog chiếm 6.058.560 byte. Hai tệp JavaScript chứa tên catalog ở web chính và chuỗi phản ứng lần lượt chiếm 3.893.849 và 3.902.277 byte. Đối chiếu dữ liệu thực được nhập trước khi tách phần chung. Tính phần tiết kiệm bằng kết quả đóng gói mới, đo cả thời gian mở tính năng đầu tiên, chi phí giải mã và RAM. Không lấy tổng ba kích thước làm mức tiết kiệm dự kiến.

**Phương án lùi.** Duy trì trình đọc manifest cũ trong ít nhất đợt chuyển tiếp. Khi gặp hồi quy, dừng quảng bá bản B, giữ gói hoàn chỉnh đã xác minh và phục hồi đường đọc tương thích. Chạy O-T2 và O-T3 sau khi lùi. Không xóa toàn bộ dữ liệu của origin.

## Kiểm tra lại tệp trước khi phát hành

Chạy các lệnh sau từ thư mục ChemDex trên cùng phiên bản mã nguồn và cùng bộ đầu vào. Chọn tên báo cáo mới cho mỗi đợt vì trình kiểm không ghi đè kết quả cũ.

```powershell
npm run build -- --force
node scripts/verify-release.mjs .cache/release-clean.json
npm run build
node scripts/verify-release.mjs .cache/release-cached.json .cache/release-clean.json
```

Lần đầu buộc biên dịch lại với các phụ thuộc đang có. CI bắt đầu bằng checkout mới và `npm ci`. Lần thứ hai cho phép dùng cache. Trình đối chiếu kiểm SHA-256 của từng URL ngoại tuyến, tổng byte, phiên bản gói và danh sách băm của toàn bộ tệp trong `dist`. Sai khác trả mã lỗi và giữ cả hai báo cáo để truy vết. Kiểm tra thêm nhật ký `[reuse]` để biết bước nào thực sự dùng cache. Các tệp JSON không chứa bản sao ứng dụng hoặc dữ liệu người học.

Giữ riêng gói phát hành trước, bản kiểm kê tương ứng và bản sao dữ liệu thử. Khi lùi, phục vụ gói trước từ cùng đường dẫn trong môi trường thử, kiểm lại manifest với báo cáo gốc, chạy O-T2, O-T3 rồi kiểm bài đang học và bản nháp. Với Lab 3D, phải đợi mẫu đang chuyển đến nơi trước khi xuất phiên cho ứng dụng cũ. Không dùng kết quả khớp tệp để kết luận đã phục hồi được dữ liệu.
