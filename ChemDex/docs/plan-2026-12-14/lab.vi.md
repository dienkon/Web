# Lab 3D và 2D — kế hoạch kiểm chứng từng thao tác

[Quay lại kế hoạch](README.md) · L1–L7 · Thứ tự ưu tiên bắt đầu từ thao tác tay, phép đo và khả năng khôi phục phiên.

## Kiểm tra pipet ngày 19/12/2026

[Kịch bản pipet](../../lab-3d/scripts/auditPipettePresentationBrowser.mjs) đạt 13/13 điều kiện trên cả Chrome và Edge. Trong lúc tạm dừng, đổi lựa chọn sang bình B và chuyển sang nhiệt kế vẫn giữ tia ở bình A. Khi đã nhận hết 1 mL, cấp tiếp 0,12 mL thành ba giọt 0,05, 0,05 và 0,02 mL. Một lượt riêng kiểm tra đặt lại bàn khi mẫu còn đang bay.

| Trình duyệt | Nước còn trong A (mL) | Nước đã bay hơi (mL) | Trong B (mL) | Còn đang chuyển (mL) |
| --- | ---: | ---: | ---: | ---: |
| Chrome | 1,1198855383 | 0,0001144617 | 0 | 0 |
| Edge | 1,1198880525 | 0,0001119475 | 0 | 0 |

Hai điều kiện cũ chỉ cộng lượng còn trong bình và lượng đang chuyển. Bài thử mới đọc thêm `evaporated_ml` do bước nhiệt ghi nhận, kiểm riêng khối lượng và thể tích với sai số dưới 10⁻⁸, đồng thời yêu cầu không có tràn. Phép quy đổi 1 g/mL chỉ áp dụng cho mẫu nước trong bài này. Bảy tệp kiểm thử liên quan đạt 89/89 và TypeScript không báo lỗi.

## Kết quả kiểm thử ngày 17/12/2026

- [Chrome 1440 × 960](../../lab-3d/scripts/auditBuretteDeliveryBrowser.mjs) đạt 20/20 điều kiện. Với phần cuối 0,02 mL KMnO₄ 0,2 M, vòi đã hết dung dịch và 4 × 10⁻⁶ mol nằm trong giọt. Bình chưa nhận chất, chưa có điểm chuẩn độ. Khi tạm dừng và chọn bình khác, giọt vẫn hướng về bình ban đầu. Sau va chạm chỉ có một điểm. Đã kiểm hoàn tác, làm lại, tải lại trang, nạp và xả, di chuyển giá, lỗi console và cảnh báo shader.
- [Chrome cảm ứng 390 × 844](../../lab-3d/scripts/auditBuretteMobileProduction.mjs) chạy bản dựng Vite. Trong cùng lượt xử lý với nút nhả giọt, sự kiện `pagehide` lưu 49,95 mL ở nguồn, 0,05 mL trên đường đi, 0 mL ở bình và chưa có điểm. Sau va chạm, bản lưu có đúng một điểm 0,05 mL và không còn giọt đang rơi. Đã kiểm xuất 1.000 dòng, khoảng trống pH, độ dốc và tách các lượt chuẩn độ.
- Hai kịch bản đều dành chỗ cho bình nón trước khi căn dưới vòi. Bản máy tính dời cốc, bản cảm ứng dời giá. Bài thử cảm ứng dùng Chrome trên Windows. Cần đo thêm trên thiết bị thật trước khi kết luận về tốc độ khung hình.

## 1. Sai lệch ghi nhận ban đầu

| Vị trí tính từ `lab-3d/src/` | Hành vi được kiểm tra trong mã | Hậu quả cần kiểm thử trong giao diện |
| --- | --- | --- |
| `store/useAppStore.ts`, `dispenseBuretteDrop` khoảng 4752–4849 | Tạo aliquot, tính hỗn hợp, đo, cập nhật bình và `titrationHistory`, cuối cùng xếp hoạt ảnh | Có thể xem pH, điểm chuẩn độ hoặc bước thực hành đã đổi trong lúc giọt đang bay |
| `handling/instrumentOperations.ts` khoảng 95–110 và `commitPipetteTransfer` khoảng 3117 | Tính trước bình đã phản ứng rồi chuyển cho store, thông báo đã nhả xong | Mẫu có thể xuất hiện tại đích trước khi pipet đến vị trí |
| `handling/pipettePresentation.ts` | Định vị 0,25 s. Đến 0,2 mL chia giọt tối đa 0,05 mL cách nhau 0,2 s. Trên ngưỡng dùng dòng danh định 4 mL/s. | 0,20 mL có bốn lần chạm dự kiến. Nhánh dòng liên tục hiện chỉ phát sự kiện chạm lúc bắt đầu truyền. Các giá trị là quy ước hiển thị của ứng dụng. |
| `handling/instrumentState.ts` và `burettePresentation.ts` | Lúc chạm phát hiệu ứng quang học và gợn sóng. Có thể bỏ hoạt ảnh khi bình hoặc phiên đổi. Có đường xử lý giọt đã đủ tuổi ngay lúc tạo. | Nếu chuyển toàn bộ hóa học vào callback vẽ, việc bỏ một hoạt ảnh có thể làm mất vật chất. |
| `tests/burette_delivery.test.ts` khoảng 242–259 | Giọt cuối 0,02 mL được kiểm tra ở bình nhận và lịch sử ngay sau gọi lệnh, dù hàng đợi vẽ còn giọt | Phải thay kỳ vọng thời điểm và vẫn kiểm tra toàn bộ lượng cuối, số mol và đúng bình nhận |

Đây là bằng chứng về thứ tự cập nhật trong mã và kỳ vọng test. Độ chênh hình ảnh trên GPU thật cần đo trong L1. Không dùng các hằng số trên để khẳng định độ chính xác thực nghiệm.

## 2. Thiết kế đề xuất

**L1 · Ghi lại sự kiện và khóa hành vi, 1–2 ngày công.** Tạo test trước khi thay store. Ghi `operationId`, số thứ tự giọt, thời gian mô phỏng, thời gian khung hình, ID phiên, ID bình, phiên bản mẫu, khối lượng nguồn, phần đang bay, lượng nhận, lượng tràn và số điểm chuẩn độ. Chụp một lần ngay trước khi rời nguồn, một lần giữa quỹ đạo, một lần sau va chạm. Chọn mẫu trơ trước để cô lập vận chuyển. Lặp với một bài có phản ứng. Tắt render và chạy lại cùng chuỗi lệnh.

**L2 · Tách trạng thái vật chất khỏi lớp hiển thị, 3–4 ngày.** Xem lại `engine/pourTransport.ts`, `inFlightPours` và hàm xử lý các phần chất lỏng đang di chuyển trong `useAppStore.ts`. Ưu tiên dùng lại cơ chế va chạm, tràn, đổ ra bàn và phục hồi. Nếu mở rộng `PourParcel` làm mất thông tin chuẩn độ, dùng kiểu riêng có trường phân biệt nguồn và cùng hàm giải va chạm. Mỗi phần chất chỉ được một hàng đợi sở hữu.

| Giai đoạn | Thay đổi vật chất | Điều phải giữ |
| --- | --- | --- |
| Chấp nhận thao tác | Giữ chỗ cho lượng yêu cầu trong dụng cụ | Chưa nhận tại đích. Lượng đã giữ chỗ không thể được yêu cầu lần nữa. Từ chối nếu hàng đợi đầy. |
| Rời nguồn | Trừ đúng phần đã rời, tạo phần đang di chuyển cùng thành phần, nhiệt độ và trạng thái động học | Lượng còn giữ chỗ vẫn thuộc nguồn. Không cộng thêm vào tổng khối lượng. |
| Đang di chuyển | Tiến theo đồng hồ mô phỏng, giữ quỹ đạo thế giới và thời điểm tiếp xúc dự kiến | Tạm dừng đóng băng thời gian. Thay camera, FPS, tab hay mức đồ họa không được thay lượng tới đích. |
| Va chạm | Tìm đích thật ở thời điểm chạm, nhận vừa sức chứa, định tuyến phần dư | Tính phản ứng từ trạng thái đích hiện tại, cập nhật phép đo sau khi áp dụng động học thích hợp. Ghi điểm đúng một lần. |
| Kết thúc | Kết sổ phần đã nhận, bám thành, tràn, rơi xuống bàn hoặc chuyển sang ngăn vật chất khác | Hiệu ứng chỉ đọc kết quả. Dọn hoạt ảnh không xóa lượng đang bay. |

**L3 · Buret, 2–4 ngày sau L2.** Tách phép kiểm tra đầu vào, phát giọt và xử lý va chạm. Giữ `BuretteFlowClock`, dùng `initialAge_s` để giải các lần chạm trong khung hình dài. Nếu đã qua thời điểm chạm khi tạo, xử lý ngay trong cùng bước đúng một lần. Sắp theo thời điểm va chạm và số thứ tự để ổn định khi trùng giờ. Giữ thông tin thuốc thử và nồng độ lúc rời nguồn ngay cả khi dụng cụ được nạp lại.

- Tách lượng ra khỏi buret, lượng vào mẫu và lượng rơi ngoài. Xác định rõ trục hoành của đồ thị. Nếu tiếp tục dùng `volumeAdded_ml` cho lượng đã cấp từ dụng cụ, thêm lượng tích lũy thực nhận cho đánh giá bài và nhãn phân biệt trên báo cáo.
- Dùng `runId` và phiên bản mẫu, chặn nối đường cũ khi đổi nồng độ, thay mẫu, xóa đường hoặc nạp lại preset cùng ID. Xử lý chuỗi nhiều giọt đang bay trước khi điểm đầu tiên được ghi.
- Chỉ cập nhật `recordAcidBaseDelivery` cho phần thực nhận đúng bài. Nếu toàn bộ rơi ra ngoài, lưu sự cố với pH trống. Khi nhận một phần, hiển thị cả lượng nhận và lượng mất.
- Đo trên trạng thái cuối sau xử lý động học, kiểm tra trường hợp pH chưa xác định. Nếu phản ứng cần thêm thời gian, phân biệt số đo ngay sau chạm và giá trị ổn định về sau.
- Với dữ liệu mẫu trong `engine/acidBaseTitration.ts`, mốc lý thuyết là 20,00 mL theo tỉ lệ 1:1. Thử ngay trước, đúng mốc và sau mốc. Tách thời điểm người học nhận ra chỉ thị với điểm tương đương tính toán, theo [IUPAC về điểm tương đương](https://goldbook.iupac.org/terms/view/09042) và [sai số điểm cuối](https://goldbook.iupac.org/terms/view/09041).

**L4 · Pipet, 3–5 ngày sau L2.** Thay đầu vào là bình đã phản ứng bằng yêu cầu cấp mẫu kèm phiên bản nguồn. Nhánh giọt dùng từng phần thực tế, kể cả giọt cuối nhỏ. Nhánh dòng chia phần theo thời gian mô phỏng với lượng dư được giữ đến bước tiếp theo. Cho cùng kết quả ở biên 0,20 mL và ngay trên ngưỡng về tổng chất. Nhánh hút cần quy tắc riêng cho thời điểm đầu hút tiếp xúc chất lỏng. Đổi thông báo từ đã nhận sang đang chuyển cho tới khi kết thúc. Thử thêm mẫu rửa, hủy trước khi rời và mất bình nhận giữa dòng.

**L5 · Lưu phiên, lịch sử và báo cáo, 2–4 ngày sau L3 và L4.** Kiểm tra `store/persistence.ts`, `undo`, `redo`, `resetWorkbench`, `components/LabReportModal.tsx` và các bộ chấm bài. Lưu chung nguồn, phần đang bay, phiên bản mẫu, thời gian còn lại, trạng thái đã xử lý và các điểm đã ghi trong một ảnh chụp. Phiên cũ đã cộng vào bình thì mở với hàng đợi rỗng. Không diễn lại hoạt ảnh cũ thành vật chất mới. Undo một lần khôi phục cả thao tác liên tục. Redo không tạo điểm trùng. Reset loại bỏ mọi sự kiện từ phiên trước. Ghi nhãn phiên bản định dạng và vẫn đọc được bộ mẫu cũ.

### Quyết định khi bình thay đổi

- Trước khi rời nguồn, nếu điều kiện cấp không còn hợp lệ, bỏ giữ chỗ và báo lý do. Phần chưa rời vẫn nằm trong dụng cụ.
- Sau khi rời nguồn, tính va chạm bằng hình học hiện tại. Ưu tiên mặt chất lỏng, vành hoặc thành, bề mặt đỡ, rồi mặt bàn theo thời điểm giao cắt đầu tiên. Bình bị dời không kéo quỹ đạo theo. Nếu bình khác hứng được, cập nhật vật chất của bình đó và ghi sai đích, không cho điểm bài cũ.
- Nếu thay mẫu trong cùng bình, kiểm tra riêng danh tính vật lý của bình và danh tính bài. Có thể nhận vật chất nhưng phải bắt đầu hồ sơ đo phù hợp. Tràn, vỡ và thất thoát cần đi qua cơ chế hiện có, tránh tính lượng tràn hai lần.
- Không để hàng đợi hiệu ứng loại bỏ dữ liệu thật khi giảm chất lượng đồ họa. Với thao tác không còn được hỗ trợ khi có chất đang bay, nêu lý do và thời điểm có thể thử lại.

## 3. Bộ ca nghiệm thu bắt buộc cho L1–L5

| Mã | Dữ liệu hoặc thao tác | Điều kiện đạt |
| --- | --- | --- |
| D01 | Giọt buret cuối 0,02 mL ở 0,2 M như fixture hiện tại | Giữa đường có 0,02 mL đang bay và 0 điểm đo. Khi đã nhận trọn có 0,000004 mol chất tan, một điểm đo. |
| D02 | Đặt nhiệt kế hoặc chọn bình khác sau khi cấp | Không chuyển đích theo lựa chọn UI |
| D03 | Bình bị dời, bị xóa, khóa hoặc đậy trong lúc bay | Ghi rõ vật chất đi đâu, không cộng lượng vào bình đã mất |
| D04 | Đích còn chỗ 0,01 mL khi giọt 0,05 mL đã rời | Nhận tối đa 0,01 mL theo mô hình thể tích, phần dư đi đúng nhánh tràn |
| D05 | `dt=0`, tạm dừng, tiếp tục, một bước lớn đi qua nhiều va chạm | Không trôi thời gian khi dừng, số điểm và thứ tự trùng với chuỗi bước nhỏ |
| D06 | Hai giọt ra liên tiếp rồi đổi nồng độ | Dùng dữ liệu đã chụp của từng giọt, không gộp nhầm đường chuẩn độ |
| D07 | Pipet 0,02 / 0,05 / 0,12 / 0,20 / 0,21 / 1 / 10 mL | Lần lượt 1, 1, 3, 4 giọt ở bốn mức đầu, ba mức sau dùng dòng. Tổng nhận và phần dư khớp. |
| D08 | Lưu giữa chừng, tải lại hai lần, undo và redo | Khối lượng và điểm đo bằng lần chạy liền mạch ở cùng thời gian mô phỏng |
| D09 | Hàng đợi đầy, thiết bị đang rửa, thao tác lặp quá nhanh | Lệnh bị từ chối không làm thay đổi nguồn hoặc đích, lý do hiện cho người dùng |
| D10 | Bỏ khung hình, 30/60/120 FPS, tắt mọi hiệu ứng | Cùng trạng thái cuối và số điểm. Trong điều kiện render ổn định, khung đầu sau tiếp xúc phản ánh trạng thái mới. |
| D11 | Bình đang phản ứng hoặc đang được gia nhiệt | Không lấy kết quả đã tính trước từ lúc nhấn nút. Không xóa tiến độ phản ứng đang diễn ra. |
| D12 | Làm lại bài với cùng ID, xóa đường chuẩn độ giữa hai giọt | Tách thế hệ bài, không khôi phục đường đã xóa hoặc tính điểm cho mẫu cũ |
| D13 | Chuyển tab, khôi phục WebGL, đóng bảng dụng cụ | Không sinh lại giọt, không mất lượng đã rời nguồn |
| D14 | Dữ liệu phiên cũ chưa có hàng đợi và dữ liệu mới thiếu trường bắt buộc | Phiên cũ đọc đúng. Phiên mới lỗi báo rõ, giữ bản gốc để phục hồi. |

Với fixture trơ kín, so tổng khối lượng các ngăn trước và sau mỗi sự kiện. Đề xuất sai số ban đầu `max(10⁻⁸ g, 10⁻⁸ × khối lượng đầu)`, ghi cả sai số tuyệt đối và tương đối. Với phản ứng, kiểm tra tổng nguyên tố và các đường thoát khí, bay hơi, bám thành, chất thải. Không buộc số mol từng chất hay tổng thể tích bất biến khi phản ứng. Ghi sai số theo mô hình trước khi chốt ngưỡng chính thức.

Chạy trước `burette_delivery`, `burette_flow_timing`, `instrument_operations`, `instrument_rinse`, `drop_contact`, `acid_base_titration`, `lab_transfer_measurements` và `persistence_checkpoints` trong `lab-3d/tests`. Sau đó chạy cả bộ và thử bằng thao tác chuột, cảm ứng. Chỉ thay kỳ vọng đồng bộ của test sau khi đã có kiểm tra trung gian và cuối tương ứng.

## 4. Độ tin cậy khoa học và hai chế độ lab

**L6 · Hiệu chuẩn theo bằng chứng, 4–7 ngày cho vòng thí điểm.** Báo cáo `lab-3d/artifacts/science-audit/catalog-review.json` ngày 13/12 có 236 chương trình, 48 quy tắc xác định và 34 bài là tập con. Không có lỗi cân bằng được báo cáo. Trong 236 chương trình, 96 có nguồn quan sát cụ thể, 118 dùng bối cảnh họ phản ứng và 22 ghi giới hạn mô hình. Cả 236 có `quantitativeCalibration=not_validated`. Đây là trạng thái báo cáo, chưa kết luận mọi mô phỏng đều sai.

1. Chọn sáu tình huống sẵn có gồm chuẩn độ, kết tủa AgCl, kim loại bám bề mặt, kết tinh khi nguội, phản ứng có khoảng chờ và thay đổi nhiệt độ trên bếp. Mỗi tình huống có một ca đối chứng thiếu điều kiện trong mô phỏng.
2. Mỗi hồ sơ ghi nguồn, định danh, điều kiện áp dụng, nhiệt độ, hình học, cách khuấy, thời điểm bắt đầu quan sát, sai số đọc và điều kiện khiến hai mẫu không thể so được. Tận dụng quy trình video tại `lab-3d/docs/research/thermal-bench.vi.md` khi có dữ liệu phù hợp.
3. So thời điểm xuất hiện, thời gian đạt mốc, vị trí đầu tiên, thứ tự hiện tượng, nhiệt độ và điều kiện dừng. Lưu đường cong gốc và kết quả mô phỏng. Với màu, kiểm soát ánh sáng và cân bằng trắng trước khi dùng sai số màu.
4. Dùng dữ liệu khác để kiểm tra sau hiệu chỉnh. Chỉ ghi nhãn đã kiểm chứng cho đại lượng có nguồn, ngưỡng, kết quả và người xem xét. Nếu chỉ có quan sát định tính, hiển thị đúng giới hạn ngay ở bài và báo cáo.
5. Tiêu chí vòng đầu gồm 6 hồ sơ và 6 đối chứng, mỗi đại lượng có trạng thái rõ, 0 tuyên bố định lượng thiếu căn cứ. Thời gian thu thập dữ liệu ngoài dự án chưa tính vào ước lượng.

**L7 · So sánh 2D với 3D, 3–5 ngày sau L1.** Bắt đầu từ `lab-2d/src/test/fullCurriculumAndCatalogParity.test.ts`, `reactionAndPhysicsParity.test.ts`, `lab-2d/src/engine/simulationTick.ts` và danh sách bài 3D. Ghép theo chất, pha, điều kiện và thao tác được hỗ trợ. Danh sách bài, danh sách preset và số chương trình có ý nghĩa khác nhau. Không lấy chênh lệch số bài làm lỗi.

- Chọn các ca chung từ L6. Phát lại cùng đầu vào ở chế độ không giao diện, ghi chất dư, sản phẩm, nhiệt độ, dấu hiệu quan sát, điểm hoàn thành và nội dung xuất báo cáo.
- Thống nhất các kết quả có cùng giả định. Mô hình giản lược phải có lý do và nhãn trong bài. Tìm ít nhất một trường hợp không xảy ra phản ứng cho mỗi nhóm được so.
- Thử tải lại và hoàn tác sau mỗi mốc. Kiểm tra khả năng đọc báo cáo trên màn hình hẹp và bàn phím. Ghi rõ ca chỉ có trong một lab và có đường quay lại lý thuyết.

**Lùi phiên bản.** Dùng cờ triển khai cho luồng mới, chỉ chuyển chế độ khi bàn trống hoặc không có chuyển mẫu đang diễn ra. Nếu cần quay về bộ máy cũ, giữ bản lưu mới và chặn mở bằng trình đọc không hiểu phần đang bay. Khôi phục ảnh chụp tương thích gần nhất khi người dùng đồng ý.
