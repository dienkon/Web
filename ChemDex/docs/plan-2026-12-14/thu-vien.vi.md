# Thư viện và dữ liệu hóa học

[Quay lại kế hoạch](README.md) · [Danh sách 490 bài theo từng lô](bien-tap.csv)

## 1. Hai con số cần quản lý riêng

Mốc 500 bài khác nhau mỗi chuyên mục đến từ [kế hoạch biên tập ngày 15/11](../library-editorial-progress-2026-11-15.vi.md). Đề xuất tiếp tục dùng mốc đó để dự toán, tách khỏi điều kiện phát hành bản sửa kỹ thuật. Kết quả ngày 14/12 lấy từ `auditLibraryEditorial()` trên các tệp hiện có, bao gồm dữ liệu chưa commit.

| Chuyên mục | Bài hợp lệ | Đủ bằng chứng theo máy | Cần duyệt lại | Còn thiếu bài mới | Lô duyệt |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tiểu sử | 204 | 125 | 79 | 296 | 8 |
| Nguyên tố | 172 | 159 | 13 | 328 | 2 |
| Khái niệm hóa học | 115 | 115 | 0 | 385 | 0 |
| Phản ứng | 117 | 117 | 0 | 383 | 0 |
| Câu chuyện các chất | 510 | 112 | 398 | 0 | 40 |
| **Tổng** | **1.118** | **628** | **490** | **1.392** | **50** |

Cả 1.118 bài khai báo tiếng Việt. Kiểm kê trả 0 lỗi cấu trúc và 1.118 mục duy nhất. Điều kiện `documented` đòi có bằng chứng về câu chuyện, ứng dụng và nguồn trong hồ sơ. Vẫn cần đọc bài để phát hiện nguồn trích sai, câu chuyện trùng ý hoặc bản dịch thiếu tự nhiên.

- 79 tiểu sử và 13 bài nguyên tố đã có câu chuyện. Ứng dụng đang ở mức `context-only`. Kiểm tra liên hệ giữa phát hiện, chất hoặc công trình và ứng dụng cụ thể. Nếu bằng chứng chỉ gián tiếp, giữ nhãn và viết rõ giới hạn.
- 398 bài ở nhóm chất thiếu cả hai mục bằng chứng trong kiểm kê. Đọc bài gốc trước khi quyết định bổ sung metadata hay biên soạn thêm. Ưu tiên sửa ở dữ liệu nguồn nếu chỉ mục được sinh tự động.
- Số bài mới tính bằng tổng phần thiếu của từng mục. Mười bài vượt mục tiêu ở nhóm chất không bù cho mục khác. Nếu giữ nguyên kho và thêm đủ bài, tổng sẽ là 2.510. Bài bị loại sau thẩm định làm tăng số cần thay thế tương ứng.
- 172 bài nguyên tố là số **bài viết** trong chuyên mục. 118 là số **hồ sơ nguyên tố** ở `data/elements`. Một bài chủ đề chuyên sâu cần câu hỏi và nguồn riêng, tránh tạo thêm hồ sơ trùng cho cùng nguyên tố.

## 2. Quy trình theo lô

**E1 · Thí điểm 20 bài cũ.** Mở `bien-tap.csv` bằng UTF-8, giữ ID làm khóa. Chọn 5 dòng đầu ở `tieusu-01`, 5 ở `nguyento-01` và 10 ở `hopchat-01`. Đọc tài liệu tại `trung-tam/src/data/` nối với cột tệp. Ghi trạng thái riêng cho mỗi bài và người duyệt. Giữ nguyên CSV ngày 14/12 làm mốc, lưu tiến độ trong bản làm việc riêng.

| Tình huống | Việc biên tập | Điều kiện đóng |
| --- | --- | --- |
| Nội dung đủ nhưng thiếu khai báo | Chỉ ra đề mục chứa thông tin và URL đang dẫn trong văn bản | Kiểm tra tự động nhận đủ cả hai trường, người đọc rà lại câu được chứng minh |
| Có câu chuyện, ứng dụng chỉ liên quan lĩnh vực | Xác định đối tượng của từng tuyên bố. Tìm tài liệu về ứng dụng thật hoặc giải thích rõ giới hạn chưa có ứng dụng | Không gán công dụng của chất tương tự, đồng vị khác hoặc cả họ chất cho đối tượng đang viết |
| Chưa đủ nội dung | Soạn câu chuyện bằng tiếng Việt, giữ mốc thời gian, đối tượng, bối cảnh và nguồn. Tách đoạn ứng dụng có bằng chứng | Một người khác mở nguồn đối chiếu và đọc bài hoàn chỉnh trên trang |
| Khó chứng minh, nguồn mâu thuẫn | Ghi các điểm bất đồng, để chờ duyệt chuyên môn | Chưa nâng trạng thái chỉ vì đủ số lượng |
| Trùng ý với bài khác | So sánh câu hỏi trung tâm, dữ kiện và luận điểm. Gộp khi cần, giữ chuyển hướng URL cũ | Liên kết từ tìm kiếm, cấu trúc, bookmark và bài liên quan vẫn mở đúng |

**E2 · Thí điểm 20 bài mới.** Đề xuất 5 tiểu sử, 5 chuyên đề nguyên tố, 5 khái niệm và 5 phản ứng. Chọn đề tài bằng khoảng trống kiến thức đã kiểm tra trong chỉ mục hiện hành. Với mỗi đề cương ghi câu hỏi, ID liên quan, các bài dễ trùng, luận điểm khác biệt, nguồn dự kiến và liên kết đích. Chỉ đưa bài vào thống kê sau khi được duyệt và tích hợp vào đúng danh mục.

**E3 · Mở rộng sau khi có tốc độ thực.** Mỗi lô tối đa 10 bài cũ, bài mới tách theo chuyên mục. Người biên tập và người duyệt độc lập ghi số giờ nghiên cứu, số giờ viết, số giờ thẩm tra, tỷ lệ trả lại và nguyên nhân. Trừ 20 bài cũ đã xử lý khỏi các lô còn lại theo ID. Đánh giá lại sau mỗi 5 lô, ưu tiên nhóm có tỷ lệ lỗi nội dung cao nhất. Chỉ tính những bài đã qua duyệt.

| Kịch bản minh họa cho cả đội | Bài cũ hoàn tất/tuần | Bài mới hoàn tất/tuần | Tuần cho 490 bài cũ | Tuần cho 1.392 bài mới |
| --- | ---: | ---: | ---: | ---: |
| Nhóm nhỏ | 20 | 10 | 25 | 140 |
| Hai nhóm chuyên trách | 40 | 25 | 13 | 56 |
| Mở rộng sau thí điểm | 80 | 50 | 7 | 28 |

Các cột thời gian được làm tròn lên độc lập. Nếu dùng chung người, phải phân bổ năng lực giữa hai luồng. Đây là phép tính kịch bản, chưa có dữ liệu đủ để cam kết tiến độ. Khi có năng suất thực, tính lại cho từng nhóm bằng số bài còn lại chia số bài được duyệt mỗi tuần.

## 3. Nghiệm thu nội dung

1. Kiểm tra ID, slug, tệp, tiêu đề, đường dẫn ảnh, quyền sử dụng media, ngôn ngữ và cấu trúc dữ liệu. Kiểm tra trùng nguyên văn và người duyệt rà lại trùng ngữ nghĩa.
2. Với mỗi tuyên bố quan trọng, lưu đoạn bài liên quan, nguồn trực tiếp, ngày kiểm tra và nhận xét về phạm vi. Không biến nguồn cho một họ phản ứng thành bằng chứng định lượng cho một trường hợp.
3. Kiểm tra tên Việt, tên quốc tế, công thức, chỉ số, điện tích, pha và điều kiện. Ví dụ kiểm tra riêng `CO` và `Co`, các đồng phân của `C2H6O`, dạng hydrate và công thức có chỉ số Unicode.
4. Mở trên thiết bị hẹp và desktop. Chọn từ kết quả tìm kiếm, quay lại giữ bộ lọc, thử mục lục và lưu vị trí đọc. Kiểm tra liên kết tới mô hình và bài lab đúng đối tượng.
5. Chạy `npm run test:library`. Đối với lần kiểm kê chỉ đọc, dùng lệnh dưới. Các lệnh `library:audit-editorial` và `library:target` có ghi báo cáo sinh tự động, chỉ dùng trong đợt cập nhật dữ liệu có kiểm soát.

```sh
node --input-type=module -e "import {auditLibraryEditorial} from './scripts/audit-library-editorial.mjs'; const a=auditLibraryEditorial(); console.table(a.categories.map(c=>[c.id,c.uniqueDocumentCount,c.documentedArticleCount,c.remaining])); console.log(a.errors.length,a.targetReached)"
```

Khi chạy lại, lọc từng `article` có `story.status` hoặc `application.status` khác `documented`. Nhóm theo `category`, sắp ID bằng `localeCompare(..., 'vi')`, chia lô 10 và đối chiếu ID với CSV. Bài không còn trong kết quả cần kiểm tra xem đã hoàn tất, bị xóa hay đổi ID.

## 4. Tránh hiểu nhầm độ phủ cấu trúc

**E4 · Chuẩn hóa ý nghĩa nhãn, 2–3 ngày công.** `shared/lab-structure-coverage.json` có 95 định danh với 14 `available`, 25 `components` và 56 `unavailable`. Đối chiếu 56 mục cuối với `shared/structure-catalog.generated.json` theo `chemicalId` cho ra 30 biểu diễn thành phần ion, 23 biểu diễn thành phần nguyên tố và 3 biểu diễn phân tử. Cả 95 có mục trong catalog sinh. Cần phân biệt khả năng tìm thấy, loại biểu diễn và độ tin cậy tọa độ.

- Đối chiếu `scripts/prepare-catalog.mjs`, `scripts/generate-structure-catalog.mjs`, `platform/structures.js` và `platform/viewer.js`. Với mỗi ID ghi loại dữ liệu, nguồn, tọa độ đo hoặc sinh, pha và mức cho phép đo hình học.
- Phân lớp hiển thị cho mô hình có nguồn, tọa độ xấp xỉ, thành phần ion, sơ đồ thành phần và vật liệu minh họa. Giữ thông tin trong ảnh xuất và dữ liệu tải xuống khi định dạng cho phép. Khi không có hình học đáng tin, giải thích giới hạn ngay cạnh nút đo.
- Chạy `tests/structure-generation.test.mjs`, `reference-geometries.test.mjs`, `molecular-isomers.test.mjs` và `npm run test:crystals`. Thử mở từ lab, thư viện và URL trực tiếp. Kiểm tra không nhầm công thức trùng giữa nhiều đồng phân.
- Báo cáo `shared/library-coverage.generated.json` ghi 644 định danh có liên kết qua 624 tài liệu. Đây là tập tài liệu gắn với cấu trúc. Tách chỉ số này khỏi số bài biên tập và khỏi số mô hình xác thực.

## Cập nhật ngày 15/12/2026

[Phiếu sơ bộ](duyet-thu.csv) có 20 bài cũ. [Đề cương](de-cuong.csv) có 20 ý tưởng, mỗi nhóm cần bổ sung có 5 ý tưởng. Các dòng này chưa phải bài đã duyệt. Cột giờ trống nghĩa là chưa đo. Bổ sung phiếu theo ID trong [danh sách gốc](bien-tap.csv), ghi giờ thực và bằng chứng riêng cho mỗi bài. Khi gộp bài, dùng ID còn tồn tại ở cột chuyển hướng.

Chạy `python -B scripts/editorial-batches.py` từ thư mục ChemDex để tạo lại [lô công việc](lo-bien-tap.csv). Trình kiểm kê đọc bốn chỉ mục thư viện hiện có, từ chối ID trùng và chỉ giảm số bài cần duyệt khi trạng thái là “Đã duyệt”, người biên tập và người duyệt khác nhau và có bằng chứng. Cần người duyệt kiểm tra nội dung bằng chứng và nguồn. Số lượng bài cần bổ sung tính từ các chỉ mục, chưa tính đề cương chưa xuất bản.

Lần chạy đầu có 490 bài cần duyệt lại, 1.392 bài cần bổ sung và 191 lô tối đa 10 bài. Kiểm thử bằng `python -B -m unittest discover -s tests -p test_editorial_batches.py`.
