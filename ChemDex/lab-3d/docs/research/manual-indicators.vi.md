# Quan sát màu trên bàn thao tác 3D

Trong **Thao tác**, chọn cốc sạch 100 mL và mở **Thông tin bình → Tự làm thí nghiệm → Cận cảnh**. Giữ tốc độ 1× hoặc 2× để nhìn rõ giọt và vùng tiếp xúc. Có thể lấy hóa chất từ kệ hoặc bấm từng liều trong bảng. Cả hai cách đều đưa hóa chất vào cốc đang chọn. Mỗi nhóm bên dưới dùng cốc mới.

## Gợi ý cho học sinh trong mô phỏng

- **Indigo carmine**. Thêm lần lượt dung dịch glucose, NaOH và chất màu. Để yên, theo dõi xanh lục → nâu đỏ → đỏ → vàng. Nhấn **Khuấy bằng đũa**, chờ xanh lục trở lại, rồi **Dừng khuấy**. Thử lại trong cốc khác thiếu kiềm để đối chiếu.
- **Fe³⁺ · SCN⁻**. Lấy 20 mL nước, thêm 0,5 mL FeCl₃ và 0,5 mL KSCN. Ghi nồng độ phức màu đỏ trước và sau khi thêm 20 mL nước. Thêm tiếp 0,5 mL KSCN rồi so sánh. Với hai dung dịch gốc 0,1 M, ba giá trị dự kiến trong mô hình lần lượt xấp xỉ 0,492, 0,156 và 0,274 mmol/L.
- **Bốn chất chỉ thị**. Mỗi cốc chứa 20 mL nước và 0,1 mL một chỉ thị. Dùng các nút trong bảng để lần lượt thêm 0,5 mL HCl, 0,5 mL NaOH rồi 0,05 mL NaOH. Ghi màu sau khi trộn đều tại mỗi bước. Riêng phenolphthalein, quan sát cả điểm giọt kiềm vừa chạm mẫu acid.

| Chỉ thị | Acid | Gần pH 7 | Kiềm |
| --- | --- | --- | --- |
| Phenolphthalein | Không màu | Không màu | Hồng |
| Quỳ (Litmus) | Đỏ | Tím | Xanh lam |
| Methyl orange | Đỏ | Vàng | Vàng |
| Bromothymol blue | Vàng | Xanh lục | Xanh lam |

## Đối chiếu video

Đã giải mã 9.908 khung hình, tính chỉ số ảnh toàn cảnh và vùng quan sát cho từng khung, rồi kiểm tra bằng mắt các mốc đại diện. [Bảng số liệu](indicator-frames.json) lưu SHA-256 của tệp nguồn, vùng quan sát chuẩn hóa, thời gian và chỉ số mẫu. Cường độ RGB phụ thuộc ánh sáng, nền, vị trí tay và chuyển động của bình. Chỉ dùng để đối chiếu thứ tự biến đổi trong cùng cảnh.

| Tệp cục bộ và nguồn | Số khung | Mốc trên phim và ý nghĩa |
| --- | ---: | --- |
| [traffic.webm](https://commons.wikimedia.org/wiki/File:Chemical_traffic_light_reaction_time-lapse.webm) | 3.397 | Vàng hổ phách ở 0,57 s, đỏ ở 3 s, sẫm ở 5 s, xanh lục khoảng 7,65–8 s. Màu đỏ trở lại khoảng 17–20 s và vàng khoảng 33,6–35 s. Lần khuấy kế tiếp khoảng 38,32–45,4 s. Phim tua nhanh. |
| [pink.webm](https://commons.wikimedia.org/wiki/File:Phenolphthalein_indicator.webm) | 963 | Màu hồng nhạt dần từ 17 đến 21 s, gần như trong sau 23 s. Chênh lệch trung bình kênh đỏ trừ lục trong vùng mẫu giảm từ khoảng 95 xuống 65, 37 và 22 tại 17, 19, 21 và 24 s. |
| [titration.webm](https://commons.wikimedia.org/wiki/File:Titration.webm) | 4.912 | Hồng cục bộ khoảng 14,47–21,3 s, tan đi khoảng 24,7 s, xuất hiện lại khoảng 38,35–41,77 s. Màu hồng còn lại trên vùng rộng ở 69–72,47 s. Tách màu khi giọt chạm khỏi màu chung sau khi trộn. |
| [red.ogg](https://commons.wikimedia.org/wiki/File:92._Вештачка_крв.ogg) | 636 | Vùng tiếp xúc đỏ lên khoảng 6,64–7,68 s rồi lan rõ khoảng 8,76–10,88 s. Cảnh trên bề mặt, chỉ dùng để đối chiếu sắc đỏ cục bộ. Trong lab, phản ứng diễn ra trong cốc. |

## Phạm vi mô hình

- [Purdue](https://chemed.chem.purdue.edu/genchem/demosheets/19.2.html) và [Temple](https://sites.temple.edu/chemdemo/2024/10/24/traffic-light-reaction/) mô tả vai trò của glucose, kiềm và oxy trong chu kỳ màu. Mô hình cập nhật trạng thái màu theo nồng độ, độ khuấy và tình trạng nắp. Chọn khoảng 19 giây mô phỏng cho nhánh khử ở liều mẫu để thuận tiện quan sát. Chưa mô phỏng lượng glucose tiêu hao, oxy hòa tan hữu hạn hoặc tốc độ ngoài đời. Đậy nắp thì khuấy không bổ sung oxy từ phòng.
- [Thí nghiệm cân bằng tại Harvard](https://sciencedemonstrations.fas.harvard.edu/presentations/equilibrium-iron-iii-thiocyanate) minh họa màu thay đổi khi điều chỉnh nồng độ. Với hệ đơn giản Fe³⁺ + SCN⁻ ⇌ [FeSCN]²⁺ dùng hằng số có điều kiện 138 L/mol ở 25 °C theo [ED477268, trang 85](https://files.eric.ed.gov/fulltext/ED477268.pdf#page=85). Tính lại cân bằng từ tổng lượng Fe và SCN cùng thể tích hiện tại. Bỏ qua các phức bậc cao, thủy phân và biến thiên hoạt độ. Độ đậm là xấp xỉ thị giác.
- Phần màu chỉ thị tham khảo [Purdue](https://chemed.chem.purdue.edu/demos/demosheets/17.3.html) và [University of Wisconsin](https://www2.chem.wisc.edu/deptfiles/genchem/tables/IndicatorTable.htm). Trong bốn chỉ thị, chỉ phenolphthalein có phim riêng ở đợt này. Thời gian hiển thị vệt tiếp xúc 1,25 giây mô phỏng là lựa chọn đồ họa.

## Tái kiểm tra

Từ thư mục lab-3d, dùng Python có PyAV và NumPy. Đặt bốn tệp gốc đúng tên ở cột đầu trong cùng một thư mục ngoài kho mã. Lệnh sau ghi các tệp CSV toàn khung và vùng quan sát cạnh video, rồi tạo báo cáo rút gọn.

```powershell
python scripts/analyzeManualFrames.py <thu-muc-video> --series indicators --output docs/research/indicator-frames.json
node node_modules/vitest/vitest.mjs run tests/manual_indicator.test.ts
$env:LAB_AUDIT_ORIGIN = 'http://127.0.0.1:6801/index.source.html'
$env:STUDIES = 'traffic,iron,pink,litmus,orange,btb,shelf'
node scripts/auditManualStudies.mjs
```

Đặt LAB_AUDIT_ORIGIN theo địa chỉ bản chạy thử. Kiểm tra Chrome dùng giao diện tiếng Việt, khung nhìn 1280 × 820 và mô phỏng 5×. Kịch bản shelf lấy nước, quỳ và NaOH từ kệ, kiểm tra pH và màu trên bảng.
