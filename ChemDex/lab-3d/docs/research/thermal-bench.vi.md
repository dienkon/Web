# Từ màu xanh của phức đồng đến kết tủa Cu₂O trên bàn thủ công

## Dữ liệu quan sát

Deni Ingilizovski, [Fehling’s test](https://commons.wikimedia.org/wiki/File:116._Фелингова_реакција.webm), Wikimedia Commons. SHA-1 của bản gốc `9a97c488fb2e533065e3b322eb6c7aa0a2d1cefa`. Đã giải mã 3.672 khung hình theo thứ tự trình chiếu, 25 hình/s, 146,88 s. Bản gốc 1.920 × 1.080. Phân tích RGB ở 384 × 216.

Mỗi khung hình có một dòng số đo và thời gian trình chiếu. Chỉ so sánh trong cảnh các ống nằm trong bể gia nhiệt. Dùng hình chữ nhật x ∈ [110,212), y ∈ [151,189), gốc trên trái. Đếm xanh khi B − G > 15 và B − R > 23. Đếm đỏ cam khi R − G > 30, R − B > 34, G < 122 và R > 85. Bảng dùng trung vị của từng cửa sổ 25 khung hình liên tiếp.

| Giây đầu cửa sổ | Điểm xanh | Điểm đỏ cam |
| ---: | ---: | ---: |
| 88 | 1.385 | 7 |
| 92 | 1.258 | 135 |
| 93 | 976 | 346 |
| 96 | 531 | 568 |
| 100 | 459 | 593 |
| 110 | 292 | 804 |
| 115 | 254 | 914 |
| 130 | 223 | 974 |

Nhiều ống chồng hình. Khi người thực hiện đổi vị trí ống, một phần màu đỏ vốn bị che khuất lộ ra. Cảnh khác có dấu tua nhanh. Hai màu cùng hiện diện trong vùng đo, có thể thuộc các ống khác nhau. Không suy ra nồng độ, thời gian cảm ứng hay nhiệt độ từ diện tích điểm ảnh. Phép thử Fehling dùng tartrat. Bài glucose ở bàn dùng Cu(OH)₂ và kiềm nên chỉ so sánh màu và dạng phân tán của kết tủa.

## Mô hình trên bàn

- Cốc đặt trên bếp bằng tọa độ đáy của mô hình. Mẫu tách khỏi bếp ngừng nhận nhiệt tiếp xúc. Bếp do bài thực hành bật tự cắt điện khi mất tiếp xúc hoặc mẫu bị đậy kín.
- Công suất điện tối đa 600 W, nhiệt dung mặt bếp 400 J/K, hệ số truyền nhiệt tiếp xúc 4 W/K, thất thoát từ bếp ra phòng 1,2 W/K. Đây là các tham số minh họa. Mức 85 °C và 136 °C là giá trị cài trên bếp trong mô phỏng. Nhiệt độ mẫu được tính riêng.
- Tắt điện vẫn để vật nóng tiếp xúc. Nhấc khỏi bếp giữ nguyên nhiệt độ vừa có rồi mẫu nguội dần theo môi trường. Tốc độ mô phỏng điều chỉnh đồng hồ chung.
- Mô hình gộp nhiệt độ của toàn bộ mẫu, chỉ truyền nhiệt tiếp xúc từ bếp nóng hơn tới mẫu. Chưa mô tả phân tầng nhiệt, các bậc mất nước riêng của tinh thể hay mô phỏng một bể cách thủy như cảnh quay.

Kiểm tra bằng `tests/manual_heating.test.ts`, `tests/hot_plate.test.ts`, `tests/thermal_source_handoff.test.ts` và `scripts/auditManualStudies.mjs` với `STUDIES=glucose,hydrate`.

## Kiểm tra trên Chrome

Trong lần chạy cuối của bài CuSO₄ ở 1280 × 820, vùng bên trong đáy cốc x ∈ [359,595), y ∈ [435,616) có 6.906 điểm xanh khi còn ngậm nước, 6.884 ở ảnh chuyển tiếp, 1.921 khi nhạt màu và 7.177 sau khi thêm nước. Ngưỡng cho ảnh mô phỏng là G − R > 25, B − R > 55 và B > 130. Cần dùng ngưỡng riêng vì màu, nền và độ phân giải khác cảnh quay. Kết quả dùng để phát hiện tinh thể biến mất hoặc không đổi màu. Diện tích màu không tỉ lệ trực tiếp với số mol.

Khi chuyển cốc bằng nút đặt bếp, lịch sử vị trí trước đó đang đợi xử lý của riêng cốc được loại bỏ. Trong lúc lượng tinh thể tăng nhanh hơn dữ liệu vị trí hạt, giao diện dùng bố cục tạm theo thể tích thực của chất rắn. Các phép tính hóa học vẫn dùng lượng chất trong bình. Bài kiểm tra đọc 80,3% dạng ngậm nước sau khi thêm nước. Ảnh chụp sau đó ghi 82,9%.

## Tái lập số đo video

Chạy bằng Python 3.11 trở lên, PyAV và NumPy. Lệnh dưới đây nhận bản gốc của video Fehling và ghi một tệp CSV riêng. Chương trình kiểm tra SHA-1 trước khi dùng vùng đo cố định. Chạy lại trên cùng bản gốc cho kết quả CSV trùng từng byte.

```sh
python scripts/analyzeFehlingFrames.py fehling.webm fehling-repeat.csv
```
