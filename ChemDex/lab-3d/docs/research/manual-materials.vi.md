# Đối chiếu mẫu và phản ứng thao tác tay

## Phạm vi của mô hình

Thư viện có 208 mục do `npm run curriculum:export` tạo và tám phương trình riêng cho bàn thao tác. Bảy phương trình thế dùng Ni hoặc Co với CuSO₄, CuCl₂, AgNO₃ và Mg với CuCl₂. [Bảng thế điện cực chuẩn](https://chem.libretexts.org/Bookshelves/General_Chemistry/Interactive_Chemistry_%28Moore_Zhou_and_Garand%29/06%3A_Appendix/6.14%3A_Standard_Potential) giúp kiểm tra chiều phản ứng. Thời gian mô phỏng chỉ mang tính minh họa. Mô hình giả định bề mặt sạch, không tính nhiệt cho bảy phương trình này. Màu các muối dùng mô hình hấp thụ tương đối có sẵn của phòng 3D.

Với Cu + 2HCl + H₂O₂ → CuCl₂ + 2H₂O, phép tính nhiệt dựa trên dạng ion Cu + 2H⁺ + H₂O₂ → Cu²⁺ + 2H₂O. Ở 298,15 K, lấy 2 × (−285,83) + 64,77 − (−191,17) ≈ −315,72 kJ/mol theo [bảng H₂O và H₂O₂](https://chem.libretexts.org/Bookshelves/General_Chemistry/Interactive_Chemistry_%28Moore_Zhou_and_Garand%29/06%3A_Appendix/6.13%3A_Thermodynamic) và [bảng Cu²⁺](https://chem.libretexts.org/%40api/deki/pages/113070/pdf/Standard%2BThermodynamic%2BProperties%2Bfor%2BSelected%2BSubstances.pdf#page=7). Không dùng nhiệt độ trong ứng dụng làm số đo ngoài đời. Chưa mô phỏng đầy đủ các phức chloride và phản ứng phụ của peroxide. Chỉ dùng trong mô phỏng.

Số liệu mẫu kim loại tham chiếu [RSC](https://periodic-table.rsc.org/element/79/Gold) và [PubChem](https://pubchem.ncbi.nlm.nih.gov/ptable/density/). Có mẫu trong kho không đồng nghĩa với việc đã mô phỏng mọi phản ứng của mẫu đó.

## Hình ảnh đối chiếu

Mốc dưới đây là giây phát video. Cắt dựng, độ phơi sáng, tốc độ phát và kích thước cốc đều ảnh hưởng kết quả quan sát.

| Hệ | Mốc đã xem | Chi tiết áp dụng và giới hạn |
| --- | --- | --- |
| [Đường và H₂SO₄](https://www.youtube.com/watch?v=BCGIfjl5gE4&t=10s) | 10,2 · 15,9 · 21,1 · 26,2 · 31,3 · 37 · 42,7–53,5 | Từ tinh thể sáng qua hổ phách và nâu đen, sau đó khối xốp trồi qua miệng cốc. Chiều cao và bề ngang đổi theo lượng carbon, dung tích và hình học cốc. Hệ số nở chưa hiệu chuẩn. |
| [Đinh Fe và CuSO₄](https://www.youtube.com/watch?v=1yfxsbX31v0&t=22s) | 22,7 · 35,3 · 46,7 | Lớp nâu đỏ bám vùng tiếp xúc, dung dịch xanh nhạt dần. Cảnh chuyển nhanh. SGK Kết nối tri thức Hóa 12 tr. 93 có mốc quan sát sau 5 phút. Không suy tốc độ thật từ đoạn ghép. Fe trong FeSO₄ riêng không có nguồn Cu. |
| [Cu và AgNO₃](https://www.youtube.com/watch?v=P5QlfMRvvF8&t=6s) · [cuộn dây](https://www.youtube.com/watch?v=BAOvUHoKXjM&t=2s) | 6,2 · 20 · 37,3 · 52,4 và 2,3–7,4 | Nhánh xám bạc phát triển trên dây, dung dịch chuyển xanh. Các cảnh tua nhanh chỉ cho thấy thứ tự. |
| [Al và CuSO₄](https://www.youtube.com/watch?v=3QMt_oDJJCc&t=34s) · [cảnh ghép](https://www.youtube.com/watch?v=5Ch_NCG2Whc&t=12s) | 34,8–51,7 và 12,4–20,3 | Bề mặt có thể còn sáng sau khi tiếp xúc. Video thứ hai có giọt chất lỏng chưa xác định trước cảnh đỏ nâu. Không suy ra động học phá màng oxide từ cảnh này. |
| [PbI₂](https://www.youtube.com/watch?v=VnW_fo4UY4Q&t=7s) | 7 · 13–22,1 | Vệt vàng lan xuống và còn hạt phân tán. Giới hạn kích thước hình hạt, bỏ quay đều khi không có tác động. Tua lắng tách riêng khỏi tốc độ phản ứng. |
| [Na và nước](https://www.youtube.com/watch?v=2jbAUBTzXeg&t=21s) | 21,7 · 40,5–57 | Màu hồng khi có chỉ thị. Đoạn này không xác nhận ngưỡng nổ. Trong kịch bản vỡ cốc của ứng dụng, phần Na phân tán tiếp tục được tính trong lượng tràn. |

## Kiểm tra lại

Chạy `npm test -- manual_materials stock_nail_floor contact_effects spill_sodium` trong thư mục lab-3d. Với máy chủ Vite đang chạy, đặt biến `LAB_AUDIT_ORIGIN` bằng địa chỉ máy chủ rồi chạy `node scripts/testMaterialBrowser.mjs` và `node scripts/testContactBrowser.mjs`. Hai bài thử dùng Chrome với SwiftShader, thiết lập một phần trạng thái qua kho dữ liệu của phiên thử. Chúng không đo hiệu năng GPU trên điện thoại thật.
