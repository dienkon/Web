# Quan sát theo giai đoạn và thử khí trong Lab 3D

Ngày 13/12/2026. Mở **Tự động → Thử khí** để so sánh mẫu khí, hoặc **Tự động → Quan sát 3D → Tìm cảnh** để xem các bài mới. Dùng phím ← hoặc → để chuyển mốc. **Từng bước** tự dừng ở mốc kế tiếp. **Ẩn lời giải** che phương trình, tên, chú thích và tên mốc.

## Gợi ý cho lớp học

1. Chọn **Đố lớp**. Tên mẫu sẽ được giấu. Chọn **Diêm cháy** và bấm **Đưa vào** hoặc kéo thanh độ sâu. Bấm **Rút ra** để xem que còn cháy không. Nút mũi tên vòng thay que hoặc giọt thử.
2. Nếu diêm tắt, thử **Giọt Ca(OH)₂**. Trong bốn mẫu của bài, CO₂ và N₂ đều có thể làm diêm tắt. Chỉ mẫu giàu CO₂ làm giọt thử vẩn đục rồi trong dần. Hãy ghi nhận cả lúc mới đục, tránh chỉ nhìn màu cuối.
3. Nếu diêm vẫn cháy, so sánh **Que đóm còn tàn** trong mẫu với không khí. Chọn dự đoán rồi bấm **Đáp án**. Mỗi lượt giữ thành phần mẫu cố định để cả lớp có thể lặp lại.
4. Với bình trên bàn thao tác, chọn bình rồi mở **Thử khí** trong phần thông tin bình. Khi chạy tự động, thao tác này nằm trong thanh điều khiển. Quan sát sự khác biệt giữa mẫu khí chuẩn và khí thoát khỏi cốc hở.

Đây là bài thực hành ảo. Không dùng kết quả để xác nhận an toàn của bình thật hoặc suy ra độ tinh khiết. Mô hình chỉ phân biệt các tình huống được mô tả. Ngoài tập mẫu, dấu hiệu quan sát không xác định duy nhất một chất.

## Cơ sở hình ảnh

[Nhật ký 320 lần lấy mẫu](./gas-study-samples.json) ghi thời lượng và dấu thời gian khung hình giải mã được của 8 phim. Mỗi phim có 20 khung tổng quan, thêm 160 khung trong các đoạn chuyển tiếp và vùng cận cảnh. Giây dưới đây tính theo phim gốc. Các khoảng này có sai số do bước lấy mẫu và dựng phim. Không phân tích âm thanh.

| Phim | Khung hình đối chiếu | Điều đưa vào mô phỏng |
|---|---|---|
| [107 · Que gỗ trong O₂](https://commons.wikimedia.org/wiki/File:107._Горење_на_дрвце_во_кислород.webm) | 17,08–18,84 s đầu nhỏ đỏ. 19,32–19,84 s xuất hiện ngọn lửa ở miệng. 20,44–21,84 s lửa sáng trong bình. 40,28–45,24 s yếu dần. | Tách tàn đỏ khỏi ngọn lửa. Ngọn lửa phát triển sau khi tiếp xúc vùng giàu O₂. Không suy thành phần khí từ màu ảnh. |
| [24 · CO₂ và nước vôi](https://commons.wikimedia.org/wiki/File:24._Јаглерод_диоксид_со_варова_вода.ogv) | 5,44 s dịch trong. 9,12–16,52 s trắng đục. 20,24–29,48 s giảm đục. Máy quay chuyển cảnh. 36,88–40,56 s nhìn rõ ống dẫn. | Theo dõi độ đục tăng rồi giảm. Không gán màu cho CO₂. |
| [103 · Bùi nhùi Fe](https://commons.wikimedia.org/wiki/File:103._Горење_железна_волна_во_кислород.webm) | 1,64–2,24 s điểm nóng và tia nhỏ. 2,84–3,16 s tăng sáng dọc ống. 3,32–5,56 s sáng ở đáy. 6,16–8,56 s khói loãng dần. | Tách ánh sáng, tia rơi và khói. Cảnh cháy sáng có thể làm máy quay thay đổi phơi sáng. Không dùng phim để định lượng thành phần oxit. |
| [30 · CuO và H₂SO₄](https://commons.wikimedia.org/wiki/File:30._Реакција_на_Бакар_(II)_оксид_со_сулфурна_киселина.ogv) | 34,88–90,96 s ống nghiêng, phần dưới tối. 94,24–97,24 s mép dịch lam. 98,24–111,24 s ống thẳng, xanh rõ, đáy sẫm. | Sự biến mất của lớp bột và tăng màu lam diễn ra khác nhịp. Không gán thời gian nghiêng ống thành hằng số động học. |
| [32 · Kết tinh sodium acetate](https://commons.wikimedia.org/wiki/File:32._Кристализација_на_натриум_ацетат.ogv) | 7,12 s dịch trong. 8,64–10,64 s khối trắng tăng quanh tâm. 12,64–16,64 s lan ra gần thành bình. | Mầm xuất hiện trước, các mặt tinh thể phát triển theo khoảng cách đến tâm. Mô hình giản lược hình dạng hạt. |
| [33 · Tráng gương](https://commons.wikimedia.org/wiki/File:33._Сребрено_огледало.ogv) | 29,32–46,20 s mẫu sẫm. 63,04–79,88 s trong hơn. 85,48–103,88 s ống được lắc. 109,88–111,08 s thấy lớp phản xạ khi đặt ngang. | Tách độ đục của dung dịch và độ phủ thành ống. Glucose là ví dụ đã có trên bàn. Không nhận dạng chất khử chỉ từ phim. |
| [91 · Indigo carmine](https://commons.wikimedia.org/wiki/File:91._Семафор_од_гликоза_и_индиго_кармин.ogv) | 0,68 s vàng, 3,60 s bình chuyển động, 6,56–15,40 s lục, 24,20–38,92 s đỏ cam, 50,68–56,60 s ngả vàng. | Tách lúc lắc khỏi sự chuyển màu khi để yên. |
| [28 · Hai mẫu dung dịch](https://commons.wikimedia.org/wiki/File:28._Реакција_на_истиснување.ogv) | 16,32 s hai mẫu lam. 32,28–38,08 s một mẫu đổi sắc. Toàn cảnh có cắt dựng. | Chỉ dùng để đối chiếu màu. Chưa đủ bằng chứng nhận diện từng chất, không tạo thêm phương trình từ màu. |

## Diễn giải và giới hạn

Đối chiếu với tài liệu Royal Society of Chemistry về [que đóm và O₂](https://edu.rsc.org/experiments/the-preparation-and-properties-of-oxygen/396.article), [CO₂ và ngọn lửa](https://edu.rsc.org/exhibition-chemistry/fire-stopper/4011161.article), [CaCO₃ và CO₂ dư](https://edu.rsc.org/experiments/how-can-hardness-in-water-be-removed/1734.article), [CuO với H₂SO₄](https://edu.rsc.org/experiments/reacting-copperii-oxide-with-sulfuric-acid/1917.article), [kết tinh](https://edu.rsc.org/experiments/sodium-ethanoate-stalagmite/1771.article), [tráng gương](https://edu.rsc.org/experiments/the-silver-mirror-test-with-tollens-reagent/822.article) và [chỉ thị đổi màu](https://edu.rsc.org/experiments/the-blue-bottle-experiment/729.article).

Các cảnh tua lại dùng thời gian minh họa 10 giây. Trên bàn, mô hình ước tính thành phần khí đang đi qua miệng bình từ lưu lượng thoát mới, khoảng trống, nhiệt độ, áp suất và mức trao đổi không khí theo dạng bình. Tín hiệu này giảm khi khí khuếch tán. Khối lượng khí đã thoát từ lâu không kích hoạt phép thử. Khí giữ trong bọt cũng không được tính là khí tự do.

Đây là mô hình quan sát thụ động. Que và giọt thử không làm thay đổi lượng chất trên bàn. Thời gian cháy, mức thông khí, ngưỡng bùng lửa và độ đục của giọt là tham số minh họa, chưa hiệu chuẩn bằng số đo thực nghiệm. Mô hình chưa giải trường nồng độ từng vị trí hoặc mô phỏng đầy đủ nhiệt lượng truyền từ diêm. Các bình bị đậy, vỡ, quá nóng, quá đầy hoặc chứa khí ngoài phạm vi hỗ trợ có thể bị khóa chức năng thử.

## Kiểm tra trên Chrome

Ảnh từ bản dựng cục bộ cho thấy [diêm cháy trên bàn thao tác](./gas-study-2026-12-13/manual.jpg), [que đóm trong bài tự động](./gas-study-2026-12-13/bench-end.jpg), [que bùng lại trong mẫu giàu O₂](./gas-study-2026-12-13/oxygen.jpg) và [chế độ Đố lớp ở 390 px](./gas-study-2026-12-13/blind.jpg). Trong bài phân hủy H₂O₂ mở sẵn trên bàn tự động, dòng O₂ làm giàu vùng thử chưa đủ để que đóm bùng lại theo mô hình hiện tại. Có thể so sánh trực tiếp với bình mẫu giàu O₂. Không lấy riêng kết quả âm tính để loại trừ sự có mặt O₂.

Các ảnh còn lại ghi [CO₂ qua nước vôi](./gas-study-2026-12-13/study-30.jpg), [Fe trong O₂](./gas-study-2026-12-13/study-31.jpg), [CuO](./gas-study-2026-12-13/study-32.jpg), [kết tinh](./gas-study-2026-12-13/study-33.jpg), [tráng gương](./gas-study-2026-12-13/study-34.jpg) và [indigo carmine](./gas-study-2026-12-13/study-35.jpg).

Hai kịch bản kiểm tra dùng biến môi trường LAB_AUDIT_ORIGIN trỏ tới trang Lab. Chạy **node scripts/auditGasPractice.mjs** để thử bốn mẫu, chuyển mốc, ẩn đáp án, vào bàn tự động rồi chọn cốc bằng chuột trên bàn thao tác. Chạy **node scripts/auditObservationPlayer.mjs** để mở và tua 36 cảnh, kiểm tra khung nhìn điện thoại và chuyển sang bài Zn với HCl. Kiểm thử giao diện dùng Chrome với WebGL phần mềm. Đây không phải phép đo tốc độ trên GPU thật.
