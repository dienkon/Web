# Quan sát phản ứng trên bàn thao tác

## Cách dùng

Trong **Thao tác**, chọn một cốc 100 mL sạch, mở **Thông tin bình → Tự làm thí nghiệm**, chọn mẫu rồi bấm **Cận cảnh**. Có thể dùng các nút định lượng hoặc thêm hóa chất từ kho. Mỗi nút chỉ thực hiện một thao tác. Khi chuyển mẫu, thành phần trong cốc vẫn được giữ nguyên. Dùng cốc riêng cho từng mẫu đối chứng.

- **AgCl, AgBr, AgI**. Tạo kết tủa trong ba cốc, thử cùng lượng NH₃ rồi quan sát phần còn lại. Với AgCl có thể thêm nhiều lần. Giá trị mmol biểu thị lượng chất rắn trong bình, kể cả phần đã lắng. Chưa mô hình hóa sự tan một phần của AgBr trong NH₃ và trường hợp NH₃ đặc.
- **Ag⁺ và F⁻**. Dùng một cốc riêng làm đối chứng trong. Trong mô hình ion, muối tan vẫn được ghi theo các chất ban đầu. Không tạo cặn AgF.
- **Glucose và Cu(II)**. So sánh phức xanh ở nhiệt độ thường với cặn Cu₂O sau khi làm ấm mẫu có kiềm. Bài này dùng Cu(OH)₂ và NaOH theo chương trình phổ thông. Video Benedict dùng thuốc thử khác, chỉ dùng để đối chiếu màu của Cu(II) và kết tủa Cu₂O. Bảng tính theo dạng phức giản lược (C₆H₁₁O₆)₂Cu. Khi hai mol phức phản ứng, một mol glucose bị oxi hóa và ba mol trở về dung dịch. Tốc độ và màu chưa hiệu chuẩn định lượng.
- **Fe trong CuSO₄ và Cu trong AgNO₃**. Để ý bề mặt kim loại, màu dung dịch và sự khác biệt giữa nhánh Ag với lớp Cu bám. Có thể xoay camera trong lúc quan sát. Số mmol là tổng lượng sản phẩm rắn tương ứng, gồm cả phần đã rơi ra.
- **CuSO₄·5H₂O**. Dùng bình khô. Thay đổi nhiệt độ ảo, quan sát phần tinh thể ngậm H₂O giảm, làm nguội rồi thêm H₂O. Tỉ lệ hiển thị tính theo số mol giữa hai dạng rắn. Đây là mô hình hai trạng thái giản lược. Nhiệt độ ảo không cho biết nhiệt độ để tách hết nước trong thí nghiệm thật. Mô hình chưa tách riêng các hydrate trung gian.

## Phim và căn cứ cho hiệu ứng

Dùng PyAV giải mã 16.702 khung hình. Đo trên toàn hình và trên một vùng cố định cho mỗi phim. Kiểm tra bằng mắt 24 ảnh đại diện mỗi phim, có chỉ số khung và mốc thời gian. Các thay đổi về ánh sáng, góc máy, tốc độ phát hoặc vị trí tay có thể làm thay đổi số đo. Bảng dùng mốc thời gian của phim, không suy ra hằng số tốc độ phản ứng từ thời gian phát.

| Phim | Số khung | Quan sát và ứng dụng |
|---|---:|---|
| [Fe và CuSO₄](https://commons.wikimedia.org/wiki/File:Reaction_of_copper_sulfate_with_iron.webm) · `iron.webm` | 7.276 | Sợi Fe vào khoảng 21,43 s. Trong đoạn tua nhanh, phần xanh của vùng đo giảm từ 84% lúc 31,55 s còn 51% lúc 97 s. Đổi góc ở cuối phim, thấy lớp nâu đỏ. Trong lab, lớp Cu nhìn sẫm hơn qua dung dịch còn nhiều CuSO₄. Hình học đinh khác sợi Fe trong phim. |
| [Cu và AgNO₃](https://commons.wikimedia.org/wiki/File:Single_Displacement_AgNO3_and_Cu.ogv) · `silver.ogv` | 1.574 | Mép dây xám dần, phần sáng trung tính tăng từ khoảng 3% lúc 11 s lên 8% lúc 34 s. Sau chuyển cảnh thấy dịch xanh nhạt. Độ sáng của nhánh Ag phụ thuộc khối lượng bám. Không dùng chỗ cắt phim làm thời điểm rơi tinh thể. |
| [AgCl trong NH₃](https://commons.wikimedia.org/wiki/File:Solubility_of_AgCl_in_ammonia_solution.webm) · `ammonia.webm` | 1.110 | Vùng sáng trung tính ở phần dưới ống tăng từ 0% lúc 6,57 s lên 39% lúc 10 s, giảm từ 26% lúc 14,27 s xuống 2% lúc 15,8 s. Dịch trong hơn ở 17,33 s. Khi hòa tan, ưu tiên độ đục từ hạt lơ lửng. Giữa các lần cập nhật hạt, dùng lượng AgCl còn lại trên thể tích. |
| [CuSO₄ ngậm nước](https://commons.wikimedia.org/wiki/File:Dehydration_of_Copper_Sulfate_pentahydrate.webm) · `dehydrate.webm` | 3.902 | Điểm ảnh xanh trong vùng tinh thể giảm từ 41% lúc 0,67 s xuống 7% lúc 47 s, tăng lên 36% lúc 62,98 s. Đoạn cuối có đổi tốc độ. Lab giữ các tinh thể xanh và vùng bột trắng riêng, loại bỏ các mặt bột có độ dày bằng 0. |
| [Độ tan của các halide bạc](https://commons.wikimedia.org/wiki/File:Solubility_of_silver_halides.webm) · `halides.webm` | 1.401 | Ống F⁻ trong ở 10,2 s. Các ống Cl⁻, Br⁻ và I⁻ lần lượt có cặn trắng, kem và vàng nhạt ở 19,93 s, 31,63 s và 41,33 s. Vị trí ống thay đổi khi được nhấc lên, dùng hình toàn cảnh để so sánh. |
| [Phép thử Benedict](https://commons.wikimedia.org/wiki/File:117._Бенедиктова_реакција.webm) · `sugar.webm` | 1.439 | Trong bể gia nhiệt, phần xanh giảm từ 68% lúc 28 s xuống 6% lúc 47 s. Phần đỏ tăng từ 0% lên 84%. Sau chuyển cảnh vẫn có các ống đối chứng xanh. Mô hình tách màu phức tan khỏi màu hạt lơ lửng. |

### Cân bằng AgCl

Kết hợp Ksp ở 25 °C trong mô hình halide hiện có và [hằng số tạo phức β₂ của OpenStax](https://chem.libretexts.org/Bookshelves/General_Chemistry/Chemistry_-_Atoms_First_2e_%28OpenStax%29/15%3A_Equilibria_of_Other_Reaction_Classes/15.04%3A_Coupled_Equilibria). Đối chiếu định tính thêm với [Royal Society of Chemistry về halide](https://edu.rsc.org/experiments/silver-and-lead-halides/1770.article) và [phản ứng thế kim loại](https://edu.rsc.org/practical/reactivity-of-metals-practical-videos-14-16-years/4012974.article).

Trong mô hình lý tưởng AgCl(s) + 2NH₃ ⇌ [Ag(NH₃)₂]⁺ + Cl⁻, tìm lượng hòa tan tiếp x thỏa (n_phức + x)(n_Cl + x) = Ksp β₂ (n_NH₃ − 2x)². Giới hạn bởi lượng AgCl rắn và NH₃ còn lại. Hai vế cùng bậc nên thể tích triệt tiêu. Có tính phần phức đã tạo và chloride dư. Mô hình chỉ xét chiều hòa tan, ở nhiệt độ tham chiếu, bỏ qua hiệu chỉnh hoạt độ và cân bằng proton của NH₃. Thời gian chuyển tiếp chỉ dùng cho quan sát.

## Tái kiểm tra

- Đặt sáu tệp nguồn với tên ở bảng trong một thư mục riêng. Từ thư mục lab-3d, chạy `python scripts/analyzeManualFrames.py <thư-mục-phim> --output docs/research/manual-frames.json` với Python có av và numpy. Tạo hai CSV cho mỗi phim trong thư mục nguồn, một cho toàn cảnh và một cho vùng đo. [Kết quả rút gọn](manual-frames.json) gồm SHA-256, mốc hình, vùng đo và các chỉ số. Hai chuỗi phải khớp chỉ số và thời gian.
- RGB 8 bit thu về 320 × 180. Phần xanh dùng B − R > 22 và G − R > 8. Phần sáng trung tính dùng trung bình RGB > 155 và khoảng cách giữa kênh lớn nhất và nhỏ nhất < 32. Chỉ số này không đo nồng độ, độ đục chuẩn hay phần trăm phản ứng.
- Kiểm thử thành phần, cân bằng, màu và hình học trong `tests/manual_reaction_study.test.ts` và `tests/manual_sugar.test.ts`. Đặt biến môi trường `LAB_AUDIT_ORIGIN` trỏ đến trang lab, rồi chạy `node scripts/auditManualStudies.mjs` để kiểm tra bằng Chrome. Biến `STUDIES` cho phép chọn các bài agcl, agbr, agi, fluoride, glucose, fe, cu, hydrate. Mặc định chạy cả tám.

