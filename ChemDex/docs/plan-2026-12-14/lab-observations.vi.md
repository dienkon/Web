# Sáu cặp mô phỏng ngày 15/12/2026

[Đầu ra thô](lab-observations.json) · [Mã kiểm thử](../../lab-3d/tests/calibration_pairs.test.ts) · [Kế hoạch Lab](lab.vi.md)

**Phạm vi**. Đây là các mốc hồi quy của phần mềm. Cả sáu hồ sơ có trạng thái `not_validated` về định lượng. Hai lần chạy trên cùng máy cho tệp JSON giống từng byte. Điều này chỉ cho biết khả năng lặp lại trên máy thử. Chưa có dữ liệu thực nghiệm độc lập, sai số thiết bị, người duyệt hoặc phép kiểm tra trên tập giữ lại. Các chữ số trong JSON thể hiện phép tính máy, không biểu thị độ chính xác đo.

Các ca dùng Lab 3D, không khuấy bằng tay, không dùng thời gian thực của máy. Mốc 0 là lúc bắt đầu thao tác ở từng hàng. Để lặp lại, đặt biến môi trường `CHEMDEX_CALIBRATION_OUTPUT` trỏ tới đường dẫn tuyệt đối của tệp JSON mới, rồi chạy `npm --prefix lab-3d test -- calibration_pairs --maxWorkers=1`. Chỉ đọc đầu ra khi cả sáu ca đều qua.

| Mã và điều kiện | Đối chứng và quan sát | Giới hạn so sánh |
|---|---|---|
| [Chuẩn độ axit mạnh với bazơ mạnh](https://chem.libretexts.org/Courses/Smith_College/advanced_general_chemistry/08%3A_Acid-Base_Equilibria/8.08%3A_Acid-Base_Titrations) · Bình nhận của preset, 20 mL HCl 0,1 M ở 25 °C và 0,1 mL chỉ thị. Ghi sau mỗi mốc giọt NaOH 0,1 M đã đến bình. | Chưa cấp bazơ có pH 1,002. Giọt 399, 400, 401 cho pH 3,904, 6,991 và 10,078. | Bước 0,05 mL. Nguồn minh họa thể tích khác. Nhiệt độ mô hình tăng tới 25,52 °C. Không dùng làm phép đo điện cực. |
| [AgCl](https://edu.rsc.org/experiments/silver-and-lead-halides/1770.article) · Hai bình của preset ở 25 °C, tính từ khi chuyển 25 mL vào 25 mL mẫu. | Để riêng thu 0 g. Sau chuyển mẫu và 80 bước 0,1 s có 0,358199 g kết tủa. | Nguồn mô tả hiện tượng. Chưa đối chiếu cân khô, độ đục hoặc thời gian lắng. Không dùng bước này để chấm khuấy. |
| [Đồng trên sắt](https://www.chem.indiana.edu/outreach/chemistry-demos/) · Bình 30 mL CuSO₄ 0,1 M ở 25 °C. Đặt cùng lượng sắt của preset ở hai độ cao cục bộ rồi chạy 64 bước 0,125 s. | Ở y = 0,6 lượng bám bằng 0. Ở y = −0,85 thu 0,084098 g sau 8 s. | Tọa độ cảnh không phải mét. Cần diện tích tiếp xúc, tình trạng bề mặt và cân độc lập để so khối lượng. |
| [PbI₂](https://edu.rsc.org/experiments/silver-and-lead-halides/1770.article) · Bình 250 mL, 100 g nước và 0,2 g chất rắn. Giữ 60 s ở 20 hoặc 95 °C, lưu và đọc lại rồi giữ 2 s ở 20 °C. | Mẫu lạnh còn 0,1152 g bột. Mẫu nóng tan hết, khi hạ nhiệt có 0,05799 g dạng phiến. | Bước 0,1 s. Nhiệt độ đặt tức thì. Không mô phỏng đường nguội tự nhiên hoặc đo kích thước tinh thể. |
| [Đồng hồ iốt](https://edu.rsc.org/download?ac=17515) · Cốc 250 mL, 30 mL ở 25 °C, 0,002 mol KIO₃ và hồ tinh bột. Bắt đầu khi trộn. | Với 0,009 mol NaHSO₃ không vượt ngưỡng trong cửa sổ 180 s hoặc trước khi mô hình kết thúc. Với 0,003 mol vượt 0,00002 M iốt lúc 0,50 s. | Bước 0,05 s. Nguồn dùng biến thể axit hóa. Ngưỡng tính toán chưa quy đổi thành thời điểm mắt nhận ra màu. |
| [Truyền nhiệt](https://www.physicsclassroom.com/class/thermalP/Lesson-1/Methods-of-Heat-transfer) · Bếp tắt ở 150 °C, cốc 100 mL chứa 5 g nước ở 25 °C. | Bước đầu 0,1 s ở ngoài bếp thu 0 J. Khi tiếp xúc thu 49,985 J, điện cấp 0 J. | Chỉ kiểm sổ năng lượng. Cần đo nhiệt dung, tiếp xúc đáy và thất thoát trước khi so nhiệt độ mẫu thật. |

## So sánh Lab 2D và Lab 3D

[Kiểm thử 2D](../../lab-2d/src/test/phaseHistory.test.ts) lặp ca PbI₂ ở 30, 60 và 120 Hz với cùng mốc nhiệt. Hai mô hình cùng dùng đường độ tan xấp xỉ theo lượng nước và đáp ứng mũ. Ở 20 °C sau 2 giây cả hai cho 0,057993373 g chất rắn từ dung dịch vừa làm nguội. Kiểm tra riêng việc đưa thêm chất rắn để tránh gắn nhãn tinh thể chỉ vì nhiệt độ giảm. Mô hình này không xét hoạt độ hay tạo phức. Còn phải kiểm tra hoàn tác, báo cáo và năm nhóm còn lại trước khi đóng L7.
