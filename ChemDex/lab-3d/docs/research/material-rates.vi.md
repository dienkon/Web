# Thời gian phản ứng trên bàn 3D

## Mục tiêu và phạm vi

Giữ tốc độ tiêu thụ chất độc lập với độ dài đoạn trình diễn. Hai nhánh thủ công và tự động gọi cùng hàm advanceReaction cho các chương trình dùng bộ tính vật chất. Điều kiện hóa học, lượng chất giới hạn, mức ngập của chất rắn và ngân sách nhiệt vẫn có thể làm chậm hoặc dừng phản ứng.

Tốc độ 1× có nghĩa là chạy một giây mô phỏng trong một giây đồng hồ, trong phạm vi xử lý được mô tả ở [đồng hồ và giọt chuẩn độ](drop-arrival.vi.md). Trường halfTime_s khai báo mốc chuyển hóa một nửa của mô hình. Nhiều bài dùng giá trị minh họa. Muốn dự báo thời gian ngoài đời cần đo cùng nhiệt độ, nồng độ, hình dạng mẫu và cách trộn.

## Cách tính

Gọi p là phần đã chuyển hóa. Trong các công thức sau, t là thời gian hiệu dụng chia cho halfTime_s. Thời gian hiệu dụng chỉ bao gồm phần thỏa điều kiện, có xét mức tiếp xúc của chất rắn và hệ số khuấy nếu chương trình có khai báo. Các đường cong tính từ p hiện tại để có thể dừng, tiếp tục và chia nhỏ bước.

| Cơ chế | Mô hình dùng trong bài |
| --- | --- |
| Tiếp xúc nhanh hoặc bậc một | Phần còn lại nhân với 2⁻ᵗ. Đây là thời gian thư giãn của mô hình, gồm cả quá trình trộn chưa phân giải. |
| Bậc hai | Giả định hai đương lượng ban đầu bằng nhau. Nếu r là phần còn lại, bước kế tiếp cho r/(1 + rt). |
| Bề mặt | Với hạt cầu co đều, bán kính tương đối giảm một lượng (1 − ∛0,5)t. Thể tích còn lại tỉ lệ với lập phương bán kính. |
| Khuếch tán | Giả định trở lực tăng tuyến tính theo lượng sản phẩm. Trong một bước, p + p² tăng 0,75t. Đây là quy luật minh họa, chưa tính hệ số khuếch tán của từng cặp chất. |
| Tự xúc tác | Sau thời gian chờ, tốc độ tỉ lệ (0,04 + p)(1 − p). Hệ số 0,04 chọn để tạo dạng đường cong ban đầu. Không thêm chất vào bình. |
| Cảm ứng | Chỉ phần thời gian sau khi vượt ngưỡng chờ mới góp vào chuyển hóa. Khoảng tạm dừng và khoảng thiếu tiếp xúc không được cộng vào thời gian cảm ứng. |
| Gia nhiệt | Suất danh định không đổi theo mốc nửa chuyển hóa, bị chặn bởi nhiệt khả dụng và chất khí còn trong bình. |

[OpenStax Chemistry 2e](https://openstax.org/books/chemistry-2e/pages/12-4-integrated-rate-laws) trình bày các định luật tốc độ tích phân. [Tổng quan mô hình rắn–lưu chất](https://www.mdpi.com/2305-7084/5/3/36) phân biệt ảnh hưởng của màng khuếch tán, lớp sản phẩm và diện tích bề mặt. Các phép chuẩn hóa trên là lựa chọn trong phần mềm. Mô hình bậc một, bậc hai và tự xúc tác chuyển nốt phần dư dưới ngưỡng 0,01% qua cùng sổ vật chất.

Bài kim loại với HCl dùng bộ tích phân riêng có xét lượng acid còn lại, nhiệt độ, khuấy và diện tích. Bài natri với nước giữ thời gian phụ thuộc mẫu. Đồng hồ Landolt vẫn theo lượng các cấu tử. Khi mở lại bài sắt và CuSO₄, lượng đồng đã hình thành và lượng Fe(II) cùng xác định phần đã phản ứng. Sổ vật chất chỉ chuyển hóa tiếp phần còn lại.

## Bằng chứng và giới hạn

Chạy từ lab-3d.

```powershell
node --import tsx scripts/auditReactionFidelity.ts
node node_modules/vitest/vitest.mjs run tests/material_rate.test.ts tests/metal_acid_progress.test.ts tests/contact_kinetics.test.ts tests/heat_activated_progress.test.ts tests/manual_sugar.test.ts tests/iron_copper_practice.test.ts tests/stock_grain_consumption.test.ts
```

Trong kiểm kê trên 237 chương trình, 38 dùng luồng riêng, 199 được thử khởi tạo bằng mẫu của studio. Có 177 mẫu đủ điều kiện lúc đầu, 167 mẫu tiến triển ngay trong bước 0,1 giây. Số trường hợp thay đổi kết quả ở bước này khi nhân thời lượng trình diễn lên 10 lần giảm từ 84 xuống 0. Có 165 mẫu thay đổi tiến độ khi đổi mốc nửa chuyển hóa. Phép thử này không quan sát toàn bộ quá trình. Các bài có thời gian chờ có thể chưa tiến triển ở bước đầu.

Các kiểm thử riêng chia khoảng thời gian thành 1, 3, 30 và 240 bước, kiểm tra nửa chuyển hóa, hiệu ứng khuấy, tích lũy thời gian chờ và giới hạn lượng vật chất trên hạt còn khô. Cần tiếp tục đo từng phản ứng bằng phim có đồng hồ thật, kiểm tra bài dùng luồng riêng, hiệu chỉnh sự kiện khi đang rót thêm, và kiểm tra thời điểm ghi số đo của dụng cụ.
