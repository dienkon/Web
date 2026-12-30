# ChemDex — kế hoạch xử lý thiếu sót ngày 14/12/2026

**Nên sửa cách hiển thị đáp án pH và xác minh OCR trước khi bổ sung tính năng mới.** Cả hai có thể khiến học sinh tin vào kết quả sai. Cùng đợt đó, xử lý xung đột giữa hướng dẫn lần đầu và bài quan sát tự động. Tiếp theo bảo đảm gói ngoại tuyến vẫn dùng được khi cập nhật gián đoạn và đồng bộ vật chất với thời điểm giọt chạm bình trong Lab 3D.

Phạm vi là toàn bộ ChemDex trên nhánh `main`, gồm trang chính, 22 tiện ích, 7 ứng dụng con, dữ liệu, API và bản đóng gói. Tài liệu này đề xuất thứ tự triển khai. Mã sản phẩm chưa được sửa trong đợt nghiên cứu. Kết quả phản ánh cả thay đổi cục bộ trên nền `4ff5bbc3`. Có 769 mục trạng thái Git trong 5 nhóm thư mục trước khi thêm tài liệu, trong đó Git có thể gộp cả thư mục mới thành một mục.

## Tiến độ triển khai đến 17/12/2026

Theo quyết định ngày 17/12, trang Tiện ích không còn ô tra cứu chung và nút tải gói. Các kịch bản kiểm thử gọi service worker trong hồ sơ riêng. Việc truy cập danh mục không tự tải toàn bộ kho. [Kết quả Windows và hiệu năng](windows-performance.vi.md) nêu giới hạn của phép thử trên một máy.

Ngày 15/12, hai bản từ cùng nguồn có mã gói `96b34f7ec0b85f98940a`. Lần dựng sạch sau đó khớp với bản dùng cache trên cả 7.002 tệp. Kết quả này chỉ áp dụng cho nguồn tại thời điểm đó.

[Bảng công việc](cong-viec.csv) ghi kết quả theo mã. Các nhận xét trong tài liệu nghiên cứu mô tả thời điểm trước khi sửa. Trạng thái đã kiểm cục bộ chỉ áp dụng cho các ca nêu trong cột kết quả. Chưa có xác nhận trên thiết bị thật, CI từ xa hoặc phê duyệt của giáo viên.

[Sáu cặp mô phỏng và đối chứng](lab-observations.vi.md) có kèm số liệu thô và cách chạy lại. Các phép kiểm tra này bắt được sai khác giữa hai mô hình. Cần dữ liệu đo độc lập trước khi công nhận độ chính xác định lượng.

Trong Lab 3D, trạng thái lưu có thêm hai danh sách `buretteFlights` và `pipetteFlights`. Bản cũ thiếu hai danh sách vẫn mở được. Không mở phiên đang chuyển mẫu bằng bản ứng dụng cũ vì bản đó không đọc phần vật chất đang bay. Khi lùi bản, đợi nhận xong mẫu và giữ bản sao dữ liệu trước khi chuyển phiên bản.

Thư viện giữ danh sách chưa phân tài khoản cho khách trên trình duyệt đó. Người đăng nhập có vùng lưu riêng. Bản nháp cộng đồng chỉ phục hồi phần chữ. Cần chọn lại tệp đính kèm. Khi kiểm duyệt gián đoạn, giao diện giữ nháp và chờ người dùng thử lại.

## Chọn tài liệu theo việc cần làm

| Cần quyết định | Tài liệu và sản phẩm bàn giao |
| --- | --- |
| Phân công và theo dõi tiến độ | [41 công việc theo đợt, phụ thuộc, ước lượng và bằng chứng cần có](cong-viec.csv) |
| Lỗi nào đã tái hiện, lỗi nào nằm ở test | [Biên bản chạy, 9 nhóm lỗi Lab 3D, CI và 21 điều khiển thiếu tên](kiem-thu.vi.md) |
| Kiểm tra cách tính và trạng thái đáp án | [Hai lỗi ưu tiên và ma trận 22 tiện ích](tien-ich.vi.md) · [Chương trình tái hiện trên Edge](probe-tools.mjs) |
| Không để học sinh mất gói đang dùng khi cập nhật | [Thiết kế nâng cấp ngoại tuyến và 8 ca phát hành](offline.vi.md) · [Thử hai phiên bản ở localhost](probe-offline.mjs) |
| Thống nhất thời điểm cấp mẫu, phản ứng, hình ảnh và chấm bài | [Kế hoạch Lab, 14 ca vận chuyển và 6 ca hiệu chuẩn](lab.vi.md) |
| Chọn bài cần duyệt và tính khối lượng biên tập | [Phân tích 5 chuyên mục](thu-vien.vi.md) · [490 bài theo ID, đường dẫn và lô duyệt](bien-tap.csv) |

## Điều gì đang cản trở việc sử dụng

| Mức | Kết luận và độ chắc chắn | Hành động đầu tiên |
| --- | --- | --- |
| P0 | **Đã tái hiện trên Edge.** pH giữ đáp án cũ sau khi xóa đầu vào, tab đệm xuất `-Infinity` và `NaN`. | C1 xóa trạng thái cũ, kiểm miền và viết test chuỗi thao tác |
| P0 | **Đã thử handler với AI giả lập và đọc cả hai nhánh giao diện.** OCR có thể xem văn bản chưa bảo toàn nguyên tố là phương trình cân bằng. | C2 tách nguồn dữ liệu và kiểm toán kết quả, thử cả lô và thử lại |
| P0 | **Đã tái hiện trên Edge.** Hướng dẫn bước 1/31 chặn “Tự thực hành” khi bài AgCl đã chạy xong phía sau. | Q3 xử lý ưu tiên URL bài học và tour, kiểm hồ sơ mới trước |
| P0 | **Đã tái hiện trên worker thật với hai tệp giả.** Cập nhật hỏng cho phép đọc lẫn gói mới và lỗi dù bản cũ còn nguyên. Gói mất tệp vẫn có thể báo sẵn sàng. | O1 khóa hai ca lỗi, O2–O4 tách gói đang tải khỏi gói đã xác minh |
| P0 đối với nội dung mới | **Đã đối chiếu danh sách.** Có 238 chương trình 3D so với 236 trong báo cáo, thiếu một hồ sơ đánh giá ở mã hiện tại. | T01 đánh giá chương trình thiếu, sinh lại báo cáo và kiểm tra chênh ID trước khi quảng bá độ phủ |
| P1 | **Đã xác nhận thứ tự trong mã.** Buret ghi điểm và pipet tính phản ứng trước khi giọt tới nơi. | L1 ghi mốc nguồn, chuyển động và đích rồi làm L2–L5 |
| P1 | **Đã đo.** Có 11 lỗi Lab 3D lặp lại ở 8 tệp, thêm một ca quá thời gian chỉ trong lần chạy đầy đủ. | T02–T09 phân biệt lỗi test, giới hạn mô hình, thiếu điều kiện và vấn đề thực thi |
| P1 | **Đã đo.** 21 điều khiển trả tên truy cập trống ở 6/27 trang trên Edge 320 px. | Q4 sửa nhãn gốc và kiểm bằng bàn phím |
| P2 | **Đã kiểm kê.** 490 bài cần duyệt bằng chứng, thiếu 1.392 bài mới theo mục tiêu 500 bài mỗi nhóm. | E1–E3 thí điểm, đo năng suất trước khi dự toán dài hạn |

P0 chặn phát hành tính năng bị ảnh hưởng cho học sinh. P1 cần xử lý trước khi mở rộng sử dụng hoặc tuyên bố độ chính xác. P2 là cải tiến có kế hoạch. Đây là cách ưu tiên đề xuất. Nếu chỉ phát hành một phân hệ độc lập, xét các điều kiện có liên quan và chạy lại các luồng dùng chung.

## Lịch triển khai đề xuất

Ước tính theo ngày công gồm viết mã, test và xem xét trong từng mục. Mốc tuần giả định hai người kỹ thuật, mỗi người có bốn ngày thực hiện mỗi tuần, có người duyệt chuyên môn khi cần. Việc biên tập dài hạn tính riêng. Chưa có dữ liệu tốc độ thực của đội. Chỉ chốt lịch sau đợt đầu và điều chỉnh khi phát hiện lỗi mới.

| Đợt | Hạng mục và người phụ trách đề xuất | Phụ thuộc | Ngày công | Điều kiện kết thúc |
| --- | --- | --- | ---: | --- |
| A · Tuần 1–2 | Web làm C1, C2. Lab và QA làm Q1–Q3, T01, O1. | Bản ghi hiện trạng trong thư mục này | 9–15 | 7 thao tác pH cho kết quả đúng hoặc báo lỗi, OCR từ chối trạng thái sai, người mới xem được bài từ đầu, danh sách đánh giá khớp nguồn. Hai lỗi O1 có test tái hiện và vẫn chặn phát hành nâng gói. |
| B · Tuần 3–5 | Web làm O2–O4. Lab và QA làm T02–T09, Q5–Q6. | A, đặc biệt O1 và T01 | 14–23 | 8 ca ngoại tuyến đạt trên trình duyệt mục tiêu, 9 tệp 3D qua lại, CI chứa đầy đủ kết quả và trace khi thử gây lỗi |
| C · Tuần 6–9 | Lab làm L1–L5. Web và QA làm Q4 và C3. | T02, T06, T07 trước khi đổi cách đo. C1–C2 trước C3. | 19–32 | 14 ca chuyển mẫu, 21 tên điều khiển và 66 kịch bản tiện ích được kiểm cả đường thành công và từ chối |
| D · Tuần 10–12 | Lab và chuyên môn làm L6–L7. Web làm E4, P01–P03 bên dưới. | L1–L5, dữ liệu nguồn có thể đối chiếu | 14–24 | Có 6 bộ đối chứng, phân biệt mô hình 2D/3D, xác minh loại biểu diễn, kiểm được mất kết nối và khôi phục dữ liệu |
| E · Tuần 13–15 | QA, web và đóng gói làm P04–P08. | A–D, máy thử và bản đã ghép | 11–20 | Có hồ sơ phát hành theo từng nền tảng, quyết định phát hành hoặc hoãn có lý do |
| Song song | Biên tập và giáo viên thực hiện E1–E3 | CSV hiện trạng, xác nhận nguồn | Đo sau 20 bài cũ và 20 bài mới | Báo cáo số bài đủ bằng chứng, số trả lại, giờ công và kế hoạch lô tiếp theo |

Tổng kỹ thuật theo các khoảng trên là **67–114 ngày công**. Dành 15 tuần là lịch có dự phòng ở mức 8 ngày công/tuần. Ước lượng chưa bao gồm chờ nguồn thực nghiệm, tuyển người duyệt hay mua thiết bị. Nếu một đợt xong sớm có thể kéo việc độc lập lên trước. Không dời điều kiện nghiệm thu chỉ để khớp lịch.

Trong [bảng công việc](cong-viec.csv), 38 dòng thuộc A–E và 3 dòng BT thuộc biên tập. Mỗi dòng nêu phụ thuộc trực tiếp. Khi sắp lịch cần xét cả điều kiện kết thúc đợt. Các ô ngày công trống của BT sẽ được điền theo kết quả thí điểm. Trạng thái “Chưa triển khai” áp dụng cho việc sửa, bổ sung hoặc xác minh tiếp theo.

### Năm ngày làm việc đầu

| Ngày | Người làm web | Người làm Lab và QA | Kết quả có thể xem lại |
| --- | --- | --- | --- |
| 1 | C1 tái hiện lỗi pH, thêm ca sửa từ đúng sang sai | Q1 kiểm theo ID thật, Q2 tách kiểm điều hướng khỏi kiểm danh pháp | Test thất bại đúng nguyên nhân, bảng mẫu đầu vào |
| 2 | Hoàn tất C1, khóa ca dự phòng C2 | Q3 thử tour mới, đang dở, đã xong và URL có `observe=1` | Trace trước sửa, tiêu chí trải nghiệm người mới |
| 3 | C2 thiết kế dữ liệu nguồn và kết quả kiểm chứng | T01 so 238 ID với báo cáo, yêu cầu duyệt phần thiếu | Mẫu phản hồi và danh sách chênh cố định |
| 4 | C2 sửa luồng lô, thử lại, đọc lịch sử và tình huống mạng lỗi | Q3 kiểm điều hướng sau sửa, O1 tạo máy chủ hai phiên bản | Kết quả từng nhánh, bằng chứng trước và sau |
| 5 | Kiểm chéo C1/C2 trên bản ngoại tuyến và Edge | Chạy lại ca Q1–Q3, T01, O1. Chốt phần cần chuyển sang tuần 2. | Danh sách lỗi còn mở và dự toán cập nhật |

## Các phân hệ còn lại

Trong bảng này, việc chưa được chạy thực tế là **khoảng trống xác minh**. Chỉ xác nhận có lỗi sản phẩm sau khi tái hiện.

| Mã, mức, ngày công | Cơ sở và việc cần làm | Nghiệm thu |
| --- | --- | --- |
| P01 · P1 · 2–3 | `js/data-editor/draft-manager.js` chỉ ghi cảnh báo console khi `saveDraft` thất bại. Thử chặn lưu, hết chỗ, hai tab sửa cùng nguyên tố, mất mạng khi lưu và khôi phục bản cũ. Thêm cảnh báo nhìn thấy, giờ lưu thành công cuối và cách xuất bản nháp. | Nội dung chưa lưu vẫn xem và xuất được. Người dùng không nhận thông báo thành công sai. Mở lại đúng bản, xung đột không ghi đè âm thầm. |
| P02 · P1 · 2–3 | `js/chatbot.js` có giới hạn chờ 60 giây. `api/dispatch.ts` có nhánh 429. Dùng phản hồi giả cho lỗi mạng, giới hạn, dữ liệu sai định dạng, trả chậm, đổi nguyên tố và mất mạng giữa chừng. | Nút gửi mở lại, giữ câu hỏi, không nhân đôi tin, câu trả lời cũ không ghi vào ngữ cảnh mới. UI phân biệt nguồn và trạng thái chưa xác minh. |
| P03 · P1 · 1–3 | `trung-tam/src/pages/CongDongPage.tsx` và `TaiLieuSoPage.tsx`. Thử chuyển tài khoản, hết phiên, giữ bài đọc, lưu vị trí và phục hồi bài viết dở bằng dữ liệu giả. | Không lẫn bản nháp và tiến độ giữa hai tài khoản thử. Không tạo bài đăng trùng khi thử lại. Không đăng ra hệ thống thật trong QA. |
| P04 · P1 · 2–4 | Arena qua 50 test. `npm --prefix dau-truong run data:check` kiểm 1.558 mục trong 15 nhóm, 0 lỗi và 3 cảnh báo lặp lời giải. Đếm theo `cleanAllQuestions` cho thấy mẫu H₂O lặp 23/61/51 lần ở ba mức điền khuyết. Kiểm tra nội dung theo từng phương trình, hai trình duyệt trong môi trường thử, mất kết nối, tải lại và nộp trùng. | Lời giải nêu được dữ kiện và lý do riêng. Có báo cáo ngoại lệ được duyệt. Một lượt trả lời chỉ cộng điểm một lần, khôi phục đúng vòng. |
| P05 · P1 · 2–3 | Lab Safety qua kiểm tra lõi. Chạy các lệnh `test:navigation:browser`, `test:practical:browser`, `test:assets:browser`, `test:advanced:browser` và `test:academy:browser` trong `lab-safety`. Kiểm cảnh báo đường dẫn tài nguyên khi build CJS. | 15 tình huống có đường vào, phản hồi sai, thử lại và hoàn tất. Kiểm thao tác cảm ứng, tạm dừng, khôi phục và tải media từ bản ghép. Nội dung chuyên môn do giáo viên duyệt. |
| P06 · P1 · 2–4 | `scripts/build-rust-desktop.ps1` có thử bản portable và cài đặt. `scripts/build-android-apk.ps1` kiểm chữ ký, căn chỉnh và SHA-256. Bổ sung chạy thực tế cài mới, nâng bản, ngắt mạng, mở lần hai và khôi phục dữ liệu. | Trên Windows và thiết bị Android thực, có biên bản mở hồ sơ, OCR cục bộ, tiện ích, Lab 2D và Lab 3D hoặc giải thích giới hạn thiết bị. Giữ dữ liệu học sau nâng bản. |
| P07 · P1 · 3–5 | Đo thiết bị yếu và khả năng tiếp tục học. Chọn 1 máy có 4 GB RAM, 1 máy phổ thông, 1 điện thoại. Đo mở nguội/ấm, thời gian phản hồi, khung hình và bộ nhớ sau 10 lần đổi cảnh. | Lưu cấu hình và kết quả thô. Đề xuất 5 lần mở mỗi chế độ, 3 phiên lab dài 15 phút. Điều tra khi trung vị chậm hơn mốc gốc trên 10%, mất ngữ cảnh hoặc bộ nhớ tăng liên tục. Không suy FPS thiết bị thật từ Edge headless. |
| P08 · P2 · 2–4 | `docs/SOURCE_MAP.md` còn số 68 hồ sơ, 20 công cụ và phép cộng 5 + 20. Đếm thật có 118 JSON nguyên tố và 22 tiện ích. `docs/ROADMAP.md` còn mốc cũ. Đồng bộ chỉ mục, README và đường dẫn báo cáo CI, kiểm build sạch với build dùng cache. | Số liệu trong tài liệu có nguồn sinh và thời điểm. So tập URL, tệp và mã băm theo phiên bản. Thử quay lại bản trước, ghi rõ dữ liệu nào tương thích. |

## Quyết định phát hành theo bằng chứng

1. **Đúng dữ liệu học.** Không còn lỗi P0 ảnh hưởng phiên bản phát hành. Kiểm kết quả từ phương trình gõ tay, ảnh mẫu, kho nội bộ, đường dự phòng và lịch sử. Mỗi nội dung định lượng có giới hạn mô hình và bằng chứng tương ứng.
2. **Không mất tiến độ.** Tải lỗi, khôi phục phiên học, đổi tab, làm lại bài, lưu dở và nâng cấp phải qua bộ ca đã chỉ định. Lấy bản sao dữ liệu thử trước khi chuyển định dạng. Thử phục hồi bản cũ trong môi trường độc lập.
3. **Đúng bản chạy.** Lưu cùng một bộ mã nguồn, danh sách dữ liệu, phiên bản runtime và tệp phát hành. Chạy lại Node, Python, TypeScript, hai lab, Safety, Arena, kiểm kê thư viện và các dự án Playwright cấu hình cho hệ điều hành tương ứng. Bổ sung đo thiết bị cho nền tảng được công bố.
4. **Trách nhiệm duyệt.** Mỗi lỗi cần ID, bước tái hiện, kết quả mong đợi, kết quả thật, đường dẫn bằng chứng, người xử lý và người kiểm tra lại. Lỗi chưa thể tái hiện phải giữ điều kiện máy và lần chạy gốc. Mỗi ngoại lệ cần có giới hạn tác động và mốc đánh giá lại.
5. **Lùi phiên bản.** Giữ gói đã xác minh gần nhất, mã định dạng phiên và hướng dẫn đọc lại dữ liệu. Lỗi mất dữ liệu, kết quả học sai hoặc không mở được bài chính là lý do dừng phát hành phần liên quan.

**Giới hạn của lần rà soát.** Đã chạy các bộ và tình huống có tên trong biên bản. Chưa build sạch toàn nền tảng, chạy đủ mọi trình duyệt, thử thiết bị thật, dùng dịch vụ AI trực tiếp, chạy trận nhiều người thật hoặc xác nhận thực nghiệm toàn bộ hóa học. Các ca nghiệm thu chưa thực hiện thuộc kế hoạch triển khai. Các con số 500 bài/mục, ưu tiên, nhân lực và lịch 15 tuần là căn cứ lập kế hoạch có thể điều chỉnh.

## Đối chiếu với phiên bản hiện tại

Tra mã công việc trong bảng tiến độ trước khi chạy lại. Ghi phiên bản mã, môi trường, lệnh và đường dẫn bằng chứng mới bên cạnh kết quả cũ.

[Mở cong-viec.csv](cong-viec.csv) · [Mục lục tài liệu](../README.md)
