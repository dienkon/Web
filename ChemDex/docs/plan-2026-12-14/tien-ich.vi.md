# Kiểm chứng 22 tiện ích và cách trình bày kết quả

[Quay lại kế hoạch](README.md) · [Bài thử cục bộ](probe-tools.mjs)

## Đối chiếu ngày 17/12/2026

[Kịch bản phương trình trên Edge](../../tests/browser/stoichiometry.spec.mjs) đạt 4/4 lượt có mạng và ngoại tuyến. Mỗi lượt ngoại tuyến chuẩn bị gói trong hồ sơ thử qua service worker rồi ngắt mạng trước khi mở tiện ích.

| Công cụ | Đối chiếu | Dữ liệu sai và cách sửa |
| --- | --- | --- |
| Số oxi hóa | Trong H₂O, H là +1 và O là −2. Trong H₂O₂, O là −1. | Gõ `H2(` xóa kết quả cũ và báo lỗi khi gửi. Sửa công thức để tính lại. Đổi điện tích cũng xóa kết quả. |
| Ion rút gọn | Với AgNO₃ và NaCl, kiểm Na⁺ và NO₃⁻ trong phương trình ion đầy đủ. Phương trình rút gọn chỉ còn Ag⁺ + Cl⁻ → AgCl. | Thiếu NaNO₃ ở vế phải thì dừng trước khi tách ion. Bổ sung sản phẩm và thử lại cả khi có ký hiệu pha và khi suy ra pha từ kho. |
| Tính theo phương trình | Với 2H₂ + O₂ → 2H₂O, tăng O₂ từ 1 lên 2 mol làm H₂O tăng từ 2 lên 4 mol. | Không tính với số mol âm hoặc hệ số chưa cân bằng. Khi hai ô mâu thuẫn, giữ cả hai để người học sửa. Đổi phương trình xóa bảng số liệu cũ. |

[Bài thử hàm](../../tests/stoichiometry.test.mjs) kiểm thêm phép tính ngược từ khối lượng sản phẩm, lượng rất nhỏ và công thức có nhóm nguyên tử. Kho riêng của từng tiện ích ưu tiên kết quả khớp công thức, ví dụ AgCl trước AgClO₃. [Bài thử kho](../../tests/tool-banks.test.mjs) phân biệt CO và Co.

## Hai lỗi ưu tiên cao ghi nhận ban đầu

**C1 · Kết quả pH sai trạng thái.** Trên Edge, vào `/tien-ich/hoa-ly/tinh-ph/`, chọn tính sau từng lần nhập. Ở ô nồng độ ion mạnh, nhập 0,01 M được 2,000. Thay bằng −1, 0 hoặc xóa trắng, cả ba lần kết quả 2,000 vẫn hiện. Trong tab đệm với pKa 4,76 và nồng độ axit 0,1, nhập nồng độ muối 0,1 cho 4,760. Thay muối bằng 0 cho `-Infinity`, bằng −1 cho `NaN`.

1. Tại `tien-ich/hoa-ly/tinh-ph/Page.jsx`, đánh dấu kết quả cũ hết hiệu lực ngay khi sửa dữ liệu, đổi loại ion hoặc nạp ví dụ. Yêu cầu giá trị hữu hạn và đúng miền. Nêu lỗi tại trường cụ thể, có đơn vị, cho trình đọc màn hình nhận biết.
2. Kiểm tra cả đầu ra trước khi gọi `toPrecision`. Chặn nồng độ không dương khi phải lấy log, kiểm tra hằng số phân ly, xử lý trường hợp ngoài phạm vi mô hình. Đối với đệm thiếu một thành phần, giải thích vì sao công thức đang dùng chưa áp dụng được.
3. Nhãn nhánh mạnh hiện ghi nồng độ ion H⁺ hoặc OH⁻. Với dữ liệu ion đã biết, giữ cách tính tương ứng. Nếu bổ sung nhập nồng độ phân tích của axit hoặc bazơ, tách thành lựa chọn rõ ràng, ghi giả định nhiệt độ và xét tự ion hóa nước ở miền rất loãng. [Chemistry LibreTexts giải thích sự khác biệt khi tính pH ở nồng độ rất nhỏ](https://chem.libretexts.org/Bookshelves/Physical_and_Theoretical_Chemistry_Textbook_Maps/Supplemental_Modules_%28Physical_and_Theoretical_Chemistry%29/Acids_and_Bases/Acid/Exact_pH_Calculations).
4. Nghiệm thu lại bảy lần tính trên, đổi axit sang bazơ, đổi tab và sửa giá trị lỗi thành hợp lệ. Lặp khi ngoại tuyến và sau khi tải lại. Không hiện đáp án trước đó bên cạnh đầu vào lỗi.

**C2 · OCR có thể gắn nhầm trạng thái cân bằng.** Đã thử riêng handler `server/routes/gemini/verify.ts` bằng cách giả lập dịch vụ AI lỗi. Khi chỉ có `rawOCR = H2 + O2 -> H2O`, phản hồi dự phòng giữ nguyên chuỗi chưa bảo toàn oxy ở `balancedEquation`, trả độ tin cậy 70 và ghi chú dự phòng. Trong `tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/src/App.tsx`, cả nhánh xử lý hàng loạt và nhánh thử lại đều gán `finalIsBalanced` bằng cách kiểm tra chuỗi có nội dung. Giá trị đó là true trong trường hợp trên. Chưa xác nhận mọi đường nhập từ ảnh thật đều đi tới nhánh này.

1. Tách dữ liệu văn bản OCR ban đầu, bản sửa, phương trình đề xuất và kết quả kiểm chứng. Thêm nguồn `local`, `ai` hoặc `fallback` cùng trạng thái đã kiểm, sai, chưa kiểm hoặc ngoài phạm vi. Tránh điền văn bản chưa xác minh vào trường phương trình đã cân bằng.
2. Dùng cùng một hàm kiểm tra cho kết quả máy chủ, hàng loạt, thử lại và đọc lịch sử. So nguyên tố ở hai vế, điện tích khi hỗ trợ ion, hệ số dương, chất và chiều phản ứng. Bảo toàn nguyên tố là điều kiện cần, chưa xác nhận phản ứng xảy ra.
3. Kiểm hai chỗ dùng `confidence || 80` với 0, thiếu trường và giá trị ngoài miền. Hiển thị thiếu dữ liệu khi không có cơ sở. Tách độ tin cậy nhận ký tự khỏi tính đúng phương trình. Giữ đề xuất AI bên cạnh kết quả cục bộ nếu xung đột.
4. Chạy ca API 200 hợp lệ, 200 trái điều kiện bảo toàn, phản hồi dự phòng, 429, 503, timeout, thử lại sau khi sửa đầu vào và hai phản hồi về ngược thứ tự. Chỉ phiên bản đầu vào mới nhất được cập nhật. Phiên cũ chưa có nguồn cần được kiểm tra lại trước khi gắn nhãn.
5. Khi người dùng chủ động chọn chế độ cục bộ, ghi nhận không có yêu cầu xác minh AI và vẫn có thể sửa, sao chép hoặc thử lại. Không dùng dữ liệu thật của học sinh cho bộ kiểm tra tự động.

**Lệnh tái hiện C1, một phần C2 và phép đo giao diện Q4** dùng Node 22, Edge, các gói npm và thư mục `dist` đã ghép. Chạy từ thư mục ChemDex.

```sh
node docs/plan-2026-12-14/probe-tools.mjs msedge
```

Chương trình đo, không phải bộ kiểm thử đạt/trượt. Dòng đầu là phản hồi mô phỏng của handler cùng phép chuyển sang boolean tại thời điểm kiểm kê. Khi sửa UI, bổ sung test thực thi trực tiếp hai nhánh trong `App.tsx`. Chương trình chặn API và dịch vụ ngoài khi mở trang. Các dòng cuối là kết quả bảy đầu vào pH.

## C3 · Bộ dữ liệu chuẩn để kiểm tra từng công cụ

Các dòng dưới là **ca đề xuất**. Danh mục bám thứ tự `data/features/main.json` ngày 14/12. Kết quả đã chạy được ghi riêng ở [biên bản kiểm thử](kiem-thu.vi.md). Mỗi dòng cần kiểm cả đầu vào hợp lệ và phản ví dụ, sau đó đổi từ hợp lệ sang sai trong chính phiên đang mở.

| # | Công cụ | Ca hợp lệ và điều phải thấy | Ca biên hoặc phản ví dụ |
| ---: | --- | --- | --- |
| 01 | Nhận diện phương trình | Ảnh chữ rõ, chỉ số dưới và phương trình gõ tay cho cùng danh tính chất. Chỉ đánh dấu cân bằng sau kiểm toán. | Ảnh mờ, mất chỉ số, ký tự O/0, một vế hoặc AI lỗi như C2 |
| 02 | Chuỗi phản ứng | Chọn mẫu từ kho ba bước. So ID quy tắc, sản phẩm và điều kiện từng bước với catalog. | Đổi nút giữa thành chất không có đường. Không tự bịa bước nối. |
| 03 | Số oxi hóa | H₂O cho H +1 và O −2. Xem giải thích quy tắc áp dụng. | H₂O₂ cần xử lý ngoại lệ hoặc báo giới hạn, tránh mặc định oxy luôn −2. |
| 04 | Ion rút gọn | Dùng mẫu AgNO₃ và NaCl trong kho. Kiểm tra ion khán giả, AgCl và điện tích. | Thiếu pha hoặc chất không điện ly. Không tách máy móc mọi chất. |
| 05 | Tính theo phương trình | Dùng phản ứng mẫu có hệ số khác 1. Nhân đôi mol đầu vào, kiểm sản phẩm tăng gấp đôi khi các điều kiện khác giữ nguyên. | Phương trình thiếu hệ số, mol âm, hai đầu vào mâu thuẫn |
| 06 | Chuyển đổi lượng chất | M = 18 g/mol và m = 36 g cho 2 mol. Đảo chiều rồi so với số ban đầu. | M = 0, xóa trường, nhầm g và kg, nhập công thức có chỉ số dưới |
| 07 | Dung dịch | 10 g chất tan trong 100 g dung dịch cho 10% khối lượng. Chọn trường cần tính rồi đảo lại. | Chất tan lớn hơn tổng dung dịch, mẫu số 0 |
| 08 | Hiệu suất và giới hạn | 8 g thực tế trên 10 g lý thuyết cho 80%. Hai chất vừa đủ không có chất dư. | Mẫu số 0 và số liệu vượt 100% cần giải thích, giữ dữ liệu gốc để người học sửa |
| 09 | pH | Bộ C1, thêm nhánh yếu và đổi loại ion | Xóa giá trị, số âm, muối bằng 0, hằng số không hợp lệ |
| 10 | Cân bằng hóa học | Nhập tất cả đại lượng bằng 1 và hệ số dương cho K = 1. So cách ghi Kc và Kp. | Mẫu số 0, số âm, chất rắn không tham gia biểu thức theo giả định của bài |
| 11 | Nhiệt động lực học | ΔH = 30 kJ/mol, ΔS = 100 J/(mol·K), T = 300 K cho ΔG = 0 kJ/mol | T âm, nhập nhiệt độ ngoài đơn vị, phân biệt mặc định 298,15 K và nhập 0 |
| 12 | Động hóa học | Trong biểu thức Arrhenius với Ea = 0 và T > 0, k = A | Giải ngược T khi k = A, k hoặc A không dương. Yêu cầu nêu trường hợp không xác định. |
| 13 | Điện hóa học | Q = 1, n nguyên dương cho E = E° | Q = 0, n = 0 hoặc n phân số, T âm. Kiểm thông báo và kết quả sau sửa. |
| 14 | Quang phổ | A = 1 tương ứng độ truyền qua 10%. Đổi qua lại giữa A và %T. | Độ truyền qua 0, chiều dài quang học 0, xóa trường sau khi đã tính |
| 15 | Tính tan | Đối chiếu NaCl và AgCl theo cùng điều kiện tham chiếu trong bảng | Cặp ion không hỗ trợ, hóa trị khác. Tránh suy ra lượng kết tủa chỉ từ nhãn định tính. |
| 16 | Dãy điện hóa | Chọn hai cặp đã có dữ liệu, đối chiếu thứ tự và hiệu thế chuẩn | Cùng một cặp ở hai vị trí, đổi chiều so sánh và thiếu dữ liệu |
| 17 | Màu sắc nhận biết | So tên, công thức, pha và mô tả màu bằng chữ với bản ghi đã duyệt | Hai chất có cùng màu, không kết luận danh tính chỉ dựa màu |
| 18 | Danh pháp hữu cơ | Chọn mạch 1 và 2 carbon, kiểm tra tiền tố. Mở nhóm chức và quay lại. | Cùng công thức nhưng khác nhóm chức. Không suy ra cấu trúc duy nhất. |
| 19 | Điều kiện phản ứng | Tìm phương trình mẫu có điều kiện rồi so với bản ghi nguồn và chuỗi tương ứng | Thiếu dữ liệu hoặc nhiều biến thể. Nêu phạm vi thay vì chọn ngầm. |
| 20 | Đọc danh pháp | `Co`, `CO`, `CuSO₄·5H₂O` và từ khóa tiếng Việt không dấu cho đúng đối tượng | `Na2Cl` không được gán là NaCl. `C2H6O` cần thể hiện mơ hồ đồng phân. |
| 21 | Bảo toàn electron | Dùng mẫu có sẵn, tính tay tổng electron cho và nhận từ số mol, đối chiếu từng bước | Dữ kiện thiếu hoặc số mol âm. Không suy ra đáp án duy nhất nếu hệ thiếu điều kiện. |
| 22 | Phổ IR/MS | Nhập một giá trị ở giữa vùng đã có trong bảng, kiểm đúng tập gợi ý và đơn vị | Dưới 400, trên 4.200 cm⁻¹, vùng chồng lấn và đỉnh không đủ kết luận cấu trúc |

**Quy trình thực hiện.** Cố định đầu vào, đơn vị, giá trị tham chiếu do người khác kiểm độc lập và dung sai theo số chữ số hiển thị. Lưu một ca hợp lệ, một ca biên và một chuỗi sửa dữ liệu cho mỗi tiện ích, tổng ít nhất 66 kịch bản. Chạy cả có mạng và ngoại tuyến sau khi tải gói. Với chức năng cần dịch vụ ngoài, nghiệm thu lời giải thích về giới hạn và phần vẫn dùng được. Thử thêm bàn phím, nhập dấu phẩy thập phân tiếng Việt, dấu chấm, copy Unicode và tải lại lịch sử.

**Phân chia kiểm thử.** Tính toán và phân loại kiểm ở mức hàm. DOM, trạng thái cũ, kho ví dụ, khả năng sửa và dữ liệu ngoại tuyến kiểm bằng Playwright. So kết quả với bảng chuẩn độc lập thay vì dùng chính hàm cần kiểm làm đáp án. Bài `tests/tool-banks.test.mjs` đã đối chiếu ID chuỗi với catalog. Giữ bài này và bổ sung mẫu nội dung được duyệt thủ công để có kiểm tra độc lập.
