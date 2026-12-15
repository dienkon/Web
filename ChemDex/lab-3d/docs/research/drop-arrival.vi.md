# Điểm rơi và màu cục bộ trên bàn thủ công

## Bài quan sát

Chọn bài chuẩn độ acid–base, thêm phenolphthalein vào bình nhận, căn bình dưới buret rồi cho từng giọt. Chọn 0,1× khi cần phân biệt lúc giọt rơi với lúc màu xuất hiện. So sánh màu ngay tại điểm rơi và màu toàn bình sau khi trộn.

[Cerritos College, Chemistry 110, bài 12](https://www.cerritos.edu/academics/divisions/sem/chemistry/_includes/docs/chem_110/Experiments/Chem_110_Exp_12_Titration.pdf#page=3) phân biệt vùng kiềm cục bộ, ánh hồng tồn tại lâu hơn khi gần điểm cuối và màu hồng bền sau khi trộn. Trong [phim chuẩn độ](https://commons.wikimedia.org/wiki/File:Titration.webm), tín hiệu đỏ trừ lục ở phần dưới bình xuất hiện từng đợt trước khi duy trì trên một vùng rộng. Tính lại trên chuỗi 4.912 khung hình đã giải mã, cùng vùng quan sát với [nghiên cứu chỉ thị](manual-indicators.vi.md), thu được các khoảng sau.

| Khoảng trên phim | Số khung | Trung vị R − G | Cực đại R − G |
| --- | ---: | ---: | ---: |
| 0–10 s | 600 | −0,21 | 4,48 |
| 15–21 s | 360 | 5,41 | 13,69 |
| 25–32 s | 420 | −1,54 | 6,25 |
| 38–42 s | 240 | −0,92 | 15,18 |
| 60–64 s | 240 | −0,78 | 29,62 |
| 69–73 s | 240 | 27,54 | 33,58 |

Đây là chỉ số trên các kênh ảnh 8 bit. Chuyển động của tay, góc bình và ánh sáng cũng ảnh hưởng đến chỉ số. Không suy ra động học hóa học, pH hoặc nồng độ từ các giá trị trên.

## Phần đã mô phỏng

- Buret và pipet dùng chung vị trí va chạm với gợn sóng. Dấu vết màu chỉ bắt đầu khi giọt chạm mẫu. Rót từ bình khác dùng vị trí dòng hoặc điểm cuối của màng chất lỏng trên thành bình. Mẫu có một thuốc thử tan được xét màu phản ứng tại nơi tiếp xúc.
- Mỗi giọt có mã va chạm riêng. Đầu vệt lan xuống theo độ sâu, khuấy đẩy nhanh phân tán. Màu cục bộ mờ dần trong khi màu chung theo thành phần và pH. Ở mặt thoáng, một vùng nhỏ hiện màu tập trung trong phạm vi mép kính. Các giọt chồng thời gian dùng chung trường màu với điểm cấp mới nhất.
- Màu hồng nhất thời dùng thời gian minh họa phụ thuộc khoảng cách đến pH 7 và độ khuấy. Phạm vi này phù hợp với bài acid mạnh và base mạnh đang xét. Không dùng thời gian này để quyết định đạt điểm cuối.
- Bộ tính lượng mẫu vẫn ghi liều, thể tích và phép đo khi dụng cụ xác nhận xuất liều. Thành phần và các hiệu ứng khác ngoài màu có thể thay đổi trước pha chạm. Lần chạm chỉ cập nhật phần quang học, tránh cộng vật chất hai lần.
- Bộ dựng màu cập nhật ở 30 Hz mô phỏng. Phép tính xoáy dùng chung đường đi ngang cho các lớp ở cùng tọa độ. Khi một khung hình bao gồm nhiều bước, chỉ chuyển trạng thái màu cuối lên đồ họa một lần.
- Đồng hồ nhận tối đa 0,5 giây thực và 2 giây mô phỏng mỗi khung. Ở 1×, có thể theo kịp đầu vào đều 2 FPS. Ở 8× giới hạn tương ứng là 4 FPS. Khoảng trống từ 1 giây trở lên được coi là gián đoạn và giới hạn phần bù. Đây là giới hạn tích phân thời gian, không bảo đảm máy đạt một tốc độ vẽ cụ thể.
- Trong bài chuẩn độ, hai vị trí đặt bình chừa khoảng trống ở giữa cho buret. Lệnh căn kiểm tra bán kính ngoài lớn nhất của hai bình ở tư thế đứng, nên có thể từ chối một số cách xếp rất sát. Chưa giải va chạm chính xác từng mặt khi bình nghiêng.

## Màu chất rắn

Tách sắc của gel Be(OH)₂ và silica, silicat đồng, silicat cobalt và carbon xốp ra khỏi màu dung dịch mang. Cơ chế vườn hóa học có sự phát triển màng và ống, như trong [công trình trên Physical Chemistry Chemical Physics](https://pubs.rsc.org/en/content/articlehtml/2023/cp/d3cp01097j). Hình thái hạt silicat ở bản này chỉ là xấp xỉ. Carbon được mô tả bằng mảnh xốp đen theo [minh họa của University of Illinois](https://www.chemdemoroom.web.illinois.edu/demos/dehydration-of-sucrose.pdf#page=1). Bộ hiển thị hạt rắn dùng chung tên kỹ thuật precipitate cho cả carbon. Quá trình tạo carbon là sự tách nước của đường. Các hệ số vận chuyển của năm loại hạt chưa được hiệu chuẩn.

## Kiểm tra lại

Chạy từ lab-3d với máy chủ Vite ở chế độ phát triển. Kịch bản Chrome đọc trạng thái từ mô-đun Vite, đặt buret lệch tâm rồi đo ảnh sau khi giọt rơi. Trong vùng 128 × 128 quanh vị trí va chạm chiếu lên màn hình, chọn pixel có R − G ≥ 28 và B − G ≥ 6. So sánh vùng hồng trước, trong và sau khi tiếp xúc, cùng sai số tâm và trạng thái tạm dừng. Ngưỡng này chỉ dùng cho cảnh kiểm thử.

```powershell
node --import tsx scripts/benchLiquidTransport.ts
node node_modules/vitest/vitest.mjs run tests/drop_contact.test.ts tests/manual_indicator.test.ts tests/physics_request_clock.test.ts tests/physical_runtime.test.ts tests/simulation_clock_consistency.test.ts tests/lesson_runtime.test.ts tests/precipitate_phase_appearance.test.ts
$env:LAB_AUDIT_ORIGIN = 'http://127.0.0.1:6803/'
node scripts/auditDropArrival.mjs
```

Phép đo hiệu năng trên cùng máy, bảy lượt lấy trung vị sau hai lượt làm nóng, 180 khung × 0,1 giây. Thời gian tính trường màu cho dòng rót giảm từ 74,2 xuống 45,9 ms và cho dòng có xoáy từ 91,8 xuống 57,5 ms. Đo này chỉ tính phần CPU của trường màu trong Node, không gồm chi phí vẽ bằng GPU, tải ứng dụng hoặc công việc khác trên bàn.
