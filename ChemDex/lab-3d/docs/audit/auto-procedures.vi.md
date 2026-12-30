# Lab 3D · Sổ đối chiếu các bài tự động

Các mục dưới đây được trích từ dữ liệu và trình tự khởi tạo của 343 bài mô phỏng. Dùng để kiểm tra phần mềm. Thời gian, lượng mẫu, gia nhiệt và thao tác ảo chưa được hiệu chuẩn cho thực hành ngoài đời. Mô tả dự kiến không chứng minh hiệu ứng đã xuất hiện.

Chạy lần lượt `npx tsx scripts/auditAutoStages.ts` và `npx tsx scripts/exportAutoProcedures.ts` trong lab-3d để tạo lại sổ. Nhật ký dùng đồng hồ mô phỏng. Phép kiểm tra chạy bộ tính hóa học, chỉ bật mô phỏng hạt cho bài Mưa vàng vì bước lắng phụ thuộc vào chuyển động hạt. Khoảng nhiệt độ lấy mẫu mỗi 0,1 giây khi bình có chất.

Số bài chỉ ghi nhận chuyển chất là 0. Có mốc quan sát không đồng nghĩa với việc đã kiểm chứng bằng thực nghiệm.

Biểu đồ mmol đọc từ kiểm kê trong bình theo pha. Khi rót, lượng chất ban đầu trong bình có thể tăng ngay cả khi phản ứng đã bắt đầu. Mốc 1 µmol và mốc 50% theo tỉ lượng dùng để so sánh tiến trình mô hình. Đây không phải ngưỡng đổi màu hoặc điểm kết thúc chuẩn độ.

## Các điểm đã đối chiếu với tài liệu

- [RSC · Dấu chữ thập](https://edu.rsc.org/experiments/the-effect-of-concentration-on-reaction-rate/743.article) — Bấm giờ khi axit tiếp xúc thiosunfat, nhìn qua mẫu từ trên xuống. Phần mềm dùng độ tương phản minh họa exp(−4m/V), m là lượng S rắn tính bằng mg và V là thể tích mL. Đồng hồ dừng khi độ tương phản còn 10%. Ngưỡng này chưa hiệu chuẩn quang học.
- [RSC · Đồng hồ iốt](https://edu.rsc.org/experiments/iodine-clock-reaction-demonstration-method/744.article) — Dùng nền trắng và ghi thời điểm xanh đen đầu tiên. Hệ iodat và bisulfit trong bài khác công thức thuốc thử của tài liệu.
- [Auburn High School · Đo độ giảm khối lượng](https://sites.google.com/education.vic.gov.au/ahschemistry/senior-chemistry-practical-manual/07-reaction-kinetics/measuring-the-effect-of-temperature-on-rate-of-reaction) — Theo dõi CO₂ thoát ra khi đá vôi gặp HCl. Cân mô phỏng trừ bì bình rỗng, đọc khối lượng mẫu hiện có. Trong khi cấp chất, khối lượng tăng do dòng vào. Lượng khí thoát lấy riêng từ kiểm kê.
- [RSC · Phản ứng thế kim loại](https://edu.rsc.org/experiments/displacement-reactions-between-metals-and-their-salts/720.article) — Đối chiếu bề mặt kim loại và màu dung dịch. Vòng sáng hỗ trợ quan sát trong cảnh 3D. Khối lượng kim loại mới tính cả phần không bám.
- [RSC · Gia nhiệt gián tiếp](https://edu.rsc.org/experiments/microscale-preparation-of-ethyl-benzoate/561.article) — Tham khảo nguyên tắc cách thủy, không dùng lượng mẫu hay nhiệt độ của bài benzoat cho bài axetat. Bể và đèn báo minh họa giai đoạn cấp nhiệt. Đầu dò đọc nhiệt độ mẫu từ mô hình, chưa mô phỏng riêng trao đổi nhiệt giữa nước bể và bình.
- Điện cực hiển thị pH tính ở 25 °C. Chưa mô phỏng hiệu chuẩn bằng dung dịch đệm hoặc thời gian đáp ứng của cảm biến.

- [Đại học Colorado Boulder · Al(OH)₃ lưỡng tính](https://www.colorado.edu/lab/lecture-demo-manual/e760-acid-base-amphoterism-aluminum-hydroxide) — Khi thêm kiềm vào dung dịch muối nhôm, keo xuất hiện rồi tan khi kiềm dư. Hai bài aluminat trực tiếp mô phỏng thứ tự ngược lại với giả thiết trộn đều, chưa tính đám keo cục bộ.
- [AUST · Fe(II) và thuốc tím](https://www.aust.edu/lab_manuals/MPE/ME/me_chem_1108.pdf#page=11) — Axit hóa mẫu trước khi thêm thuốc tím. Bài dùng một lượng hữu hạn, không tự tạo màu hồng bền của thuốc thử dư.
- [RSC · Phản ứng thế halogen](https://edu.rsc.org/download?ac=512210) — Thêm dung dịch halogen vào mẫu halogenua. Số đọc sau từng giọt dùng kiểm kê mô phỏng, không suy ra nồng độ từ màu.
- [Đại học Wisconsin–Madison · Oxi hóa oxalat](https://demolab.chem.wisc.edu/kinetics-the-reaction-between-oxalate-ion-and-permanganate/) — Mẫu natri oxalat trong môi trường axit được làm ấm trước khi cấp thuốc tím từ buret. Mô phỏng ấn định lượng cấp và chưa xác định điểm cuối bằng màu hồng bền.
- [RSC · Theo dõi pH khi chuẩn độ](https://edu.rsc.org/download?ac=500862#page=16) — Mô hình theo dõi pH của mẫu đã trộn ở 25 °C. Buret cấp theo thể tích đặt trước và giảm tốc cuối lượt. Không giả định pH luôn bằng 7 hay mô phỏng sai số điện cực.
- [RSC · Phản ứng thế kim loại](https://edu.rsc.org/experiments/displacement-reactions-between-metals-and-their-salts/720.article) — Đối chiếu kim loại ban đầu, lớp bám và dung dịch sau phản ứng.
- [RSC · CuO và axit sulfuric](https://edu.rsc.org/experiments/reacting-copperii-oxide-with-sulfuric-acid/1917.article) — Làm ấm, thêm từng phần CuO, khuấy đến khi có chất rắn dư rồi lọc. Mốc 45 °C và ba phần CuO là tham số mô phỏng. Phép lọc lý tưởng bỏ qua dung dịch giữ trong giấy và hao hụt khi rót.
- [RSC · Cô cách thủy](https://edu.rsc.org/ideas/how-to-teach-practical-planning-skills/4016878.article) và [Teixeira và cộng sự · Bảng 2 về độ tan](https://www.ic.unicamp.br/~stolfi/EXPORT/projects/wikipedia/popol_vuh/00-DOCS/teixeira-crystal-growing.pdf#page=17) — Từ dịch lọc, cô đến bão hòa ở 60 °C rồi để nguội đến 25 °C. Nội suy tỉ lệ khối lượng CuSO₄ khan trên khối lượng nước ở 20, 30 và 60 °C. Mỗi mol tinh thể lấy khỏi dung dịch một mol muối và năm mol nước. Giả định cân bằng tức thời, bỏ qua ảnh hưởng của axit vết, nhiệt kết tinh và bay hơi khi nguội. Thời gian, thể tích và hình thái tinh thể chỉ minh họa.
- [RSC · Este hóa](https://edu.rsc.org/experiments/making-esters-from-alcohols-and-acids/1743.article) — Bài este hóa tự động có H₂SO₄ đặc mô phỏng gia nhiệt gián tiếp và dừng trước khâu xử lý hỗn hợp. Mức chuyển hóa 65% là giả định của phần mềm.
- [Purdue · Đồng hồ Landolt](https://www.chem.purdue.edu/bcce/Landolt_Iodine_Clock_Rxn.pdf) — Chuẩn bị chỉ thị trước khi trộn, tính thời gian đến khi xanh đen. Mô hình rót liên tục nên kết quả phụ thuộc cả tốc độ thêm chất.
- [RSC · Hiđroxit](https://edu.rsc.org/download?ac=509117) — Đối chiếu màu của Cu(OH)₂, Fe(OH)₃ và Al(OH)₃. Phân biệt bài nhôm tạo keo với bài dùng dư kiềm.
- [RSC · Phức chất trong dung dịch](https://edu.rsc.org/download?ac=532013) — Phân biệt keo ban đầu khi nhỏ NH₃ vào CuSO₄ với phức xanh đậm khi NH₃ dư.
- [RSC · Bạc clorua](https://edu.rsc.org/experiments/making-a-photographic-print-using-silver-chloride/454.article) — Phân biệt tạo AgCl với quá trình lắng tiếp theo. Không dùng tốc độ lắng minh họa để suy ra kích thước hạt.
- [RSC · Phản ứng thế](https://edu.rsc.org/download?ac=12440) — Theo dõi tinh thể Ag bám lên Cu riêng với sự thay đổi màu dung dịch.

- [OpenStax · Tích ion và độ tan](https://openstax.org/books/chemistry-2e/pages/15-1-precipitation-and-dissolution) — Với mô hình dung dịch lý tưởng, chỉ cho kết tủa mới khi Q vượt Ksp. Nồng độ tính từ thể tích đã vào bình.
- [Đại học Wisconsin · Ksp](https://www2.chem.wisc.edu/deptfiles/genchem/tables/KspTable.htm) và [Texas A&M · SrF₂](https://www.chem.tamu.edu/class/majors/chem102h/chem/Topic_6I%20-%20Solubility%20Equilibria.pdf) — Hằng số tham chiếu 25 °C. Phép tính cho nhóm so sánh ion chỉ xét chiều kết tủa từ hai muối đã chọn, bỏ qua hiệu chỉnh hoạt độ và thay đổi Ksp theo nhiệt độ.
- [NTU · Oxalat](https://teaching.ch.ntu.edu.tw/gclab/eng/wp-content/uploads/E-A05_Solubility-Product-Constants.pdf), [OpenStax · Sunfua](https://openstax.org/books/chemistry-atoms-first-2e/pages/j-solubility-products) và [hằng số axit](https://openstax.org/books/chemistry/pages/h-ionization-constants-of-weak-acids) — Ksp phụ thuộc dạng rắn. Màu và dạng hạt chỉ minh họa.
- [WATEQ4F](https://github.com/phreeqc-dev/phreeqc3/blob/master/database/wateq4f.dat) và [MINTEQ](https://github.com/phreeqc-dev/phreeqc3/blob/master/database/minteq.v4.dat) — Với hiđroxit, cacbonat, oxalat và sunfua, ước tính ion tự do qua cân bằng axit–bazơ và thủy phân kim loại. Các cặp còn lại dùng nồng độ phân tích. Bỏ qua trao đổi khí, tạo phức khác và phản ứng phụ của ion đi kèm.
- [Wisconsin · Khoảng chuyển màu](https://www2.chem.wisc.edu/deptfiles/genchem/tables/IndicatorTable.htm) và [Purdue · Chỉ thị](https://chemed.chem.purdue.edu/genchem/demosheets/17.3.html) — So sánh màu chỉ thị trước và sau từng giọt. Dùng dung dịch chỉ thị pha loãng trong mô phỏng. Bỏ qua ảnh hưởng của lượng vết chỉ thị lên pH.
- [Đại học Colorado · Sắt(III) và thiocyanat](https://www.colorado.edu/lab/lecture-demo-manual/e710-prep-notes) — Nồng độ phức tăng làm màu đỏ đậm hơn. Mô hình 1∶1 không xét mọi phức và tác động của môi trường ion.
- [OpenStax · Đường cong pH](https://openstax.org/books/chemistry-2e/pages/14-7-acid-base-titrations) — So sánh trung hòa axit mạnh và axit yếu. Đồ thị ở 25 °C dùng thể tích thực nhận trong mô phỏng, không giả định mọi muối đều cho pH bằng 7.
- [Oklahoma State · Chất thải chì](https://intro.chem.okstate.edu/ChemSource/rocks/demonst.htm) và [phiếu an toàn PbI₂](https://www.geneseo.edu/wp-content/uploads/2025/11/LeadII-iodide.pdf) — Cảnh báo cho cả chất rắn và dung dịch chứa chì.
- [ACS · Nhiệt độ khi hòa tan](https://www.acs.org/middleschoolchemistry/lessonplans/chapter5/lesson9.html) — Đo nhiệt độ ban đầu trước khi thêm chất rắn và đối chiếu biến thiên nhiệt độ khi chất tan dần. Giá trị ΔT trong bài có cả trao đổi nhiệt với môi trường.
- [RSC · Mưa vàng](https://edu.rsc.org/exhibition-chemistry/golden-rain/2000048.article) — Đối chiếu trình tự tạo PbI₂, hòa tan khi nóng và tái kết tinh khi nguội. Lượng mẫu và mức gia nhiệt trong phần mềm khác ví dụ RSC.
- [RSC · Thử màu ngọn lửa](https://edu.rsc.org/experiments/testing-salts-for-anions-and-cations/464.article) — Dùng vòng dây nichrome sạch và đối chiếu màu nền. Mô phỏng dùng đèn cồn thay cho đèn Bunsen, không mô hình hóa nhiệt độ ngọn lửa hay phổ phát xạ.
- [Penn EHRS · Chất ăn mòn](https://ehrs.upenn.edu/health-safety/lab-safety/chemical-hygiene-plan/standard-operating-procedures/sop-corrosives) — Pha loãng bằng cách thêm từ từ axit vào nước và khuấy. Không đảo thứ tự.
- [RSC · Nhỏ thuốc thử vào các dung dịch ion](https://edu.rsc.org/experiments/microscale-reactions-of-positive-ions-with-sodium-hydroxide/757.article) — So sánh trước và sau khi thêm thuốc thử. Bốn giọt đầu trong phần mềm là lựa chọn minh họa theo dung tích pipet ảo.

Các nguồn trên chỉ hỗ trợ những điểm đã nêu. Các bài khác cần đối chiếu nguồn thực hành riêng. Nhật ký trong ứng dụng ghi thời điểm theo đồng hồ mô phỏng.

## 1. HCl + NaOH · hcl_naoh

Trung hòa · HCl(aq) + NaOH(aq) -> NaCl(aq) + H2O(l)

**Cảnh báo trong bài** Phản ứng tỏa nhiệt trung hòa axit mạnh - bazơ mạnh.

**Dạng ion** H+(aq) + OH-(aq) -> H2O(l)

**Lượt chạy** 42.6 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 16.25 s · Trước khi thêm bazơ · 0.000 mL · pH ở 25 °C ≈ 1.46
- 19.15 s · Tiếp nhận NaOH
- 22.25 s · Khoảng nửa lượng bazơ · 0.504 mL · pH ở 25 °C ≈ 1.77
- 25.10 s · Chuyển sang nhỏ giọt · 0.960 mL · pH ≈ 2.87
- 25.95 s · Giọt tinh chỉnh 1 · 0.970 mL · pH ≈ 3.00
- 26.78 s · Giọt tinh chỉnh 2 · 0.980 mL · pH ≈ 3.17
- 27.62 s · Giọt tinh chỉnh 3 · 0.990 mL · pH ≈ 3.48
- 28.47 s · Đã thêm hết bazơ · 1.000 mL · pH ở 25 °C ≈ 7.00

1. Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy · Kiểm tra buret thẳng đứng, đầu đã đầy dung dịch và khóa đang đóng — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.94 mL · 25.0 °C
3. Rót dung dịch HCl · 1.00 mL — 16.2 s · 28.94 mL · 25.0 °C
4. Ghi pH ban đầu của axit và thể tích đầu của buret — 18.3 s · 28.94 mL · 25.0 °C · pH ≈ 1.46
5. Định lượng bằng buret NaOH · 1.00 mL — 25.3 s · 29.90 mL · 25.3 °C · NaOH đã vào bình 96.0% · pH ≈ 2.87
6. Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH — 28.3 s · 29.93 mL · 25.3 °C · NaOH đã vào bình 99.0% · pH ≈ 3.48
7. Đóng khóa và ghi thể tích đã nhận trong bình — 30.5 s · 29.94 mL · 25.3 °C · pH ≈ 7.00
8. Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7. — 34.5 s · 29.94 mL · 25.3 °C · pH ≈ 7.00
9. Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ — 36.5 s · 29.94 mL · 25.3 °C · pH ≈ 7.00
10. Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình — 39.3 s · 29.94 mL · 25.3 °C · pH ≈ 7.00
11. So pH cuối với đường cong theo thể tích thực nhận · Đọc thể tích cuối ở ngang tầm mắt. So sánh pH tính được với pH trung tính ở 25 °C — 42.3 s · 29.94 mL · 25.3 °C · pH ≈ 7.00

**Dự kiến** Dung dịch trong suốt, nhiệt độ tăng nhẹ do tỏa nhiệt.

**Giải thích** Ion H+ và OH- kết hợp tạo thành phân tử nước ổn định.

## 2. H2SO4 + NaOH · h2so4_naoh

Trung hòa · H2SO4(aq) + 2NaOH(aq) -> Na2SO4(aq) + 2H2O(l)

**Dạng ion** 2H+(aq) + 2OH-(aq) -> 2H2O(l)

**Lượt chạy** 42.6 s · 25.0–25.7 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4
- 16.25 s · Trước khi thêm bazơ · 0.000 mL · pH ở 25 °C ≈ 1.36
- 19.15 s · Tiếp nhận NaOH
- 22.25 s · Khoảng nửa lượng bazơ · 1.008 mL · pH ở 25 °C ≈ 1.82
- 25.10 s · Chuyển sang nhỏ giọt · 1.920 mL · pH ≈ 3.13
- 25.95 s · Giọt tinh chỉnh 1 · 1.940 mL · pH ≈ 3.26
- 26.78 s · Giọt tinh chỉnh 2 · 1.960 mL · pH ≈ 3.44
- 27.62 s · Giọt tinh chỉnh 3 · 1.980 mL · pH ≈ 3.75
- 28.47 s · Đã thêm hết bazơ · 2.000 mL · pH ở 25 °C ≈ 7.29

1. Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy · Kiểm tra buret thẳng đứng, đầu đã đầy dung dịch và khóa đang đóng — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.9 mL — 8.9 s · 26.86 mL · 25.0 °C
3. Rót dung dịch H2SO4 · 1.00 mL — 16.2 s · 27.86 mL · 25.0 °C
4. Ghi pH ban đầu của axit và thể tích đầu của buret — 18.3 s · 27.86 mL · 25.0 °C · pH ≈ 1.36
5. Định lượng bằng buret NaOH · 2.00 mL — 25.3 s · 29.78 mL · 25.6 °C · NaOH đã vào bình 96.0% · pH ≈ 3.13
6. Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH — 28.3 s · 29.84 mL · 25.7 °C · NaOH đã vào bình 99.0% · pH ≈ 3.75
7. Đóng khóa và ghi thể tích đã nhận trong bình — 30.5 s · 29.86 mL · 25.7 °C · pH ≈ 7.29
8. Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7. — 34.5 s · 29.86 mL · 25.7 °C · pH ≈ 7.29
9. Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ — 36.5 s · 29.86 mL · 25.7 °C · pH ≈ 7.29
10. Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình — 39.3 s · 29.86 mL · 25.7 °C · pH ≈ 7.29
11. So pH cuối với đường cong theo thể tích thực nhận · Đọc thể tích cuối ở ngang tầm mắt. So sánh pH tính được với pH trung tính ở 25 °C — 42.3 s · 29.86 mL · 25.7 °C · pH ≈ 7.29

**Dự kiến** Dung dịch vẫn trong; nhiệt độ tăng tùy nồng độ và lượng chất. Không mặc định có sương trắng hay sủi khí.

**Giải thích** Phản ứng trung hòa bậc hai tỏa nhiệt mạnh.

## 3. HNO3 + KOH · hno3_koh

Trung hòa · HNO3(aq) + KOH(aq) -> KNO3(aq) + H2O(l)

**Dạng ion** H+(aq) + OH-(aq) -> H2O(l)

**Lượt chạy** 40.9 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận HNO3
- 14.50 s · Trước khi thêm bazơ · 0.000 mL · pH ở 25 °C ≈ 1.46
- 17.40 s · Tiếp nhận KOH
- 20.50 s · Khoảng nửa lượng bazơ · 0.504 mL · pH ở 25 °C ≈ 1.77
- 23.35 s · Chuyển sang nhỏ giọt · 0.960 mL · pH ≈ 2.87
- 24.20 s · Giọt tinh chỉnh 1 · 0.970 mL · pH ≈ 3.00
- 25.03 s · Giọt tinh chỉnh 2 · 0.980 mL · pH ≈ 3.17
- 25.87 s · Giọt tinh chỉnh 3 · 0.990 mL · pH ≈ 3.48
- 26.72 s · Đã thêm hết bazơ · 1.000 mL · pH ở 25 °C ≈ 7.00

1. Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy · Kiểm tra buret thẳng đứng, đầu đã đầy dung dịch và khóa đang đóng — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.9 mL — 8.9 s · 28.86 mL · 25.0 °C
3. Nhỏ bằng pipet HNO3 · 0.0667 mL — 14.4 s · 28.92 mL · 25.0 °C
4. Ghi pH ban đầu của axit và thể tích đầu của buret — 16.5 s · 28.92 mL · 25.0 °C · pH ≈ 1.46
5. Định lượng bằng buret KOH · 1.00 mL — 23.5 s · 29.88 mL · 25.3 °C · KOH đã vào bình 96.0% · pH ≈ 2.87
6. Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH — 26.5 s · 29.91 mL · 25.3 °C · KOH đã vào bình 99.0% · pH ≈ 3.48
7. Đóng khóa và ghi thể tích đã nhận trong bình — 28.7 s · 29.92 mL · 25.3 °C · pH ≈ 7.00
8. Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7. — 32.8 s · 29.92 mL · 25.3 °C · pH ≈ 7.00
9. Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ — 34.8 s · 29.92 mL · 25.3 °C · pH ≈ 7.00
10. Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình — 37.6 s · 29.92 mL · 25.3 °C · pH ≈ 7.00
11. So pH cuối với đường cong theo thể tích thực nhận · Đọc thể tích cuối ở ngang tầm mắt. So sánh pH tính được với pH trung tính ở 25 °C — 40.6 s · 29.92 mL · 25.3 °C · pH ≈ 7.00

**Dự kiến** Dung dịch trong suốt không màu, tỏa nhiệt nhẹ.

**Giải thích** Tạo muối tan kali nitrat và nước.

## 4. CH3COOH + NaOH · ch3cooh_naoh

Trung hòa · CH3COOH(aq) + NaOH(aq) -> CH3COONa(aq) + H2O(l)

**Dạng ion** CH3COOH(aq) + OH-(aq) -> CH3COO-(aq) + H2O(l)

**Lượt chạy** 42.6 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3COOH
- 16.25 s · Trước khi thêm bazơ · 0.000 mL · pH ở 25 °C ≈ 3.11
- 19.15 s · Tiếp nhận NaOH
- 22.25 s · Khoảng nửa lượng bazơ · 0.504 mL · pH ở 25 °C ≈ 4.75
- 25.10 s · Chuyển sang nhỏ giọt · 0.960 mL · pH ≈ 6.13
- 25.95 s · Giọt tinh chỉnh 1 · 0.970 mL · pH ≈ 6.25
- 26.78 s · Giọt tinh chỉnh 2 · 0.980 mL · pH ≈ 6.44
- 27.62 s · Giọt tinh chỉnh 3 · 0.990 mL · pH ≈ 6.74
- 28.47 s · Đã thêm hết bazơ · 1.000 mL · pH ở 25 °C ≈ 8.63

1. Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy · Chuẩn bị mẫu axit yếu và buret chứa kiềm mạnh — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.0 mL — 8.9 s · 18.96 mL · 25.0 °C
3. Rót dung dịch CH3COOH · 10.0 mL — 16.2 s · 28.96 mL · 25.0 °C
4. Đọc pH trước khi mở khóa. Theo dõi vùng đệm axit axetic và axetat — 18.3 s · 28.96 mL · 25.0 °C · pH ≈ 3.11
5. Định lượng bằng buret NaOH · 1.00 mL — 25.3 s · 29.92 mL · 25.3 °C · NaOH đã vào bình 96.0% · pH ≈ 6.13
6. Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH — 28.3 s · 29.95 mL · 25.3 °C · NaOH đã vào bình 99.0% · pH ≈ 6.74
7. Đóng khóa và ghi thể tích đã nhận trong bình — 30.5 s · 29.96 mL · 25.3 °C · pH ≈ 8.63
8. Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7. — 34.5 s · 29.96 mL · 25.3 °C · pH ≈ 8.63
9. Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ — 36.5 s · 29.96 mL · 25.3 °C · pH ≈ 8.63
10. Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình — 39.3 s · 29.96 mL · 25.3 °C · pH ≈ 8.63
11. So pH cuối với đường cong theo thể tích thực nhận · So sánh pH tại nửa lượng kiềm với pH cuối. Ion axetat thủy phân làm dung dịch có tính bazơ — 42.3 s · 29.96 mL · 25.3 °C · pH ≈ 8.63

**Dự kiến** Dung dịch vẫn trong, có thể ấm lên; pH tăng theo lượng kiềm. Nếu có chỉ thị phù hợp, màu đổi gần điểm kết thúc.

**Giải thích** OH− chuyển axit axetic thành axetat và nước. Lượng kiềm quyết định vùng đệm, điểm tương đương hoặc kiềm dư; muối axetat thủy phân làm điểm tương đương có pH lớn hơn 7.

## 5. NH3 + HCl · nh3_hcl

Biến đổi khác · NH3(g) + HCl(g) -> NH4Cl(s)

**Lượt chạy** 28.3 s · 25.0–30.3 °C.

- 4.47 s · Tiếp nhận NH3
- 11.78 s · Tiếp nhận HCl
- 11.80 s · Xuất hiện NH4Cl · 0.00124 mg pha rắn

1. Đối chiếu hai nguồn khí trong buồng mô phỏng kín — 1.5 s · Bình nhận chưa có mẫu
2. Dẫn NH3 · 24.5 mL — 8.9 s · 25.0 °C
3. Theo dõi vùng hai khí gặp nhau — 10.9 s · 25.0 °C
4. Dẫn HCl · 24.5 mL — 14.0 s · 29.9 °C · HCl đã vào bình 97.4% · NH4Cl 49.8 mg
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 30.2 °C · NH4Cl 53.5 mg
6. Mẫu ở nhiệt độ thường. — 20.3 s · 30.1 °C · NH4Cl 53.5 mg
7. Theo dõi sự hình thành NH4Cl (rắn) — 22.3 s · 30.1 °C · NH4Cl 53.5 mg
8. Phân biệt hạt NH₄Cl rắn lơ lửng với chất khí ban đầu — 28.0 s · 29.9 °C · NH4Cl 53.5 mg

**Dự kiến** Khói trắng NH4Cl hình thành tại nơi NH3 và HCl tiếp xúc, rồi lan dần trong khoảng khí của bình.

**Giải thích** Khí NH3 và HCl phản ứng tạo tinh thể muối rắn NH4Cl lơ lửng như khói.

## 6. H2SO4 + NH3 · h2so4_nh3

Biến đổi khác · H2SO4(aq) + 2NH3(aq) -> (NH4)2SO4(aq)

**Lượt chạy** 42.6 s · 25.0–25.6 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4
- 16.25 s · Trước khi thêm bazơ · 0.000 mL · pH ở 25 °C ≈ 1.37
- 19.15 s · Tiếp nhận NH3
- 22.25 s · Khoảng nửa lượng bazơ · 0.504 mL · pH ở 25 °C ≈ 1.83
- 25.10 s · Chuyển sang nhỏ giọt · 0.960 mL · pH ≈ 3.13
- 25.95 s · Giọt tinh chỉnh 1 · 0.970 mL · pH ≈ 3.26
- 26.78 s · Giọt tinh chỉnh 2 · 0.980 mL · pH ≈ 3.44
- 27.62 s · Giọt tinh chỉnh 3 · 0.990 mL · pH ≈ 3.75
- 28.47 s · Đã thêm hết bazơ · 1.000 mL · pH ở 25 °C ≈ 5.50

1. Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy · Kiểm tra nhãn dung dịch amoniac và thể tích ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch H2SO4 · 1.00 mL — 16.2 s · 28.96 mL · 25.0 °C
4. Theo dõi pH khi NH₃ nhận proton — 18.3 s · 28.96 mL · 25.0 °C · pH ≈ 1.37
5. Định lượng bằng buret NH3 · 1.00 mL — 25.3 s · 29.92 mL · 25.6 °C · NH3 đã vào bình 96.0% · pH ≈ 3.13
6. Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH — 28.3 s · 29.95 mL · 25.6 °C · NH3 đã vào bình 99.0% · pH ≈ 3.75
7. Đóng khóa và ghi thể tích đã nhận trong bình — 30.5 s · 29.96 mL · 25.6 °C · pH ≈ 5.50
8. Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7. — 34.5 s · 29.96 mL · 25.6 °C · pH ≈ 5.50
9. Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ — 36.5 s · 29.96 mL · 25.6 °C · pH ≈ 5.50
10. Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình — 39.3 s · 29.96 mL · 25.6 °C · pH ≈ 5.50
11. So pH cuối với đường cong theo thể tích thực nhận · Xét sự thủy phân NH₄⁺ khi giải thích pH cuối — 42.3 s · 29.96 mL · 25.6 °C · pH ≈ 5.50

**Dự kiến** Dung dịch tỏa nhiệt, mùi khai amoniac biến mất.

**Giải thích** Tạo muối amoni sunfat tan trong nước.

## 7. H3PO4 + NaOH · h3po4_naoh

Trung hòa · H3PO4(aq) + 3NaOH(aq) -> Na3PO4(aq) + 3H2O(l)

**Lượt chạy** 42.6 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H3PO4
- 16.25 s · Trước khi thêm bazơ · 0.000 mL · pH ở 25 °C ≈ 1.87
- 19.15 s · Tiếp nhận NaOH
- 21.20 s · Gần nấc 1 · 1.008 mL · pH ≈ 5.17
- 22.25 s · Khoảng nửa lượng bazơ · 1.512 mL · pH ở 25 °C ≈ 7.23
- 23.30 s · Gần nấc 2 · 2.016 mL · pH ≈ 10.37
- 25.10 s · Chuyển sang nhỏ giọt · 2.880 mL · pH ≈ 12.21
- 25.95 s · Giọt tinh chỉnh 1 · 2.910 mL · pH ≈ 12.22
- 26.78 s · Giọt tinh chỉnh 2 · 2.940 mL · pH ≈ 12.24
- 27.62 s · Giọt tinh chỉnh 3 · 2.970 mL · pH ≈ 12.26
- 28.47 s · Đã thêm hết bazơ · 3.000 mL · pH ở 25 °C ≈ 12.27

1. Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy · Chuẩn bị axit ba nấc và buret kiềm — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.83 mL · 25.0 °C
3. Rót dung dịch H3PO4 · 1.00 mL — 16.2 s · 26.83 mL · 25.0 °C
4. Đối chiếu pH tại một phần ba và hai phần ba thể tích cấp — 18.3 s · 26.83 mL · 25.0 °C · pH ≈ 1.87
5. Định lượng bằng buret NaOH · 3.00 mL — 25.3 s · 29.71 mL · 25.9 °C · NaOH đã vào bình 96.0% · pH ≈ 12.21
6. Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH — 28.3 s · 29.80 mL · 25.9 °C · NaOH đã vào bình 99.0% · pH ≈ 12.26
7. Đóng khóa và ghi thể tích đã nhận trong bình — 30.5 s · 29.83 mL · 25.9 °C · pH ≈ 12.27
8. Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7. — 34.5 s · 29.83 mL · 25.9 °C · pH ≈ 12.27
9. Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ — 36.5 s · 29.83 mL · 25.9 °C · pH ≈ 12.27
10. Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình — 39.3 s · 29.83 mL · 25.9 °C · pH ≈ 12.27
11. So pH cuối với đường cong theo thể tích thực nhận · Phân biệt các nấc phân li. Nấc thứ ba không nhất thiết cho bước nhảy pH rõ — 42.3 s · 29.83 mL · 25.9 °C · pH ≈ 12.27

**Dự kiến** Dung dịch vẫn trong, nhiệt độ tăng. Theo dõi pH qua ba nấc phân li.

**Giải thích** H₃PO₄ nhường proton theo ba nấc. Khi thêm đủ ba đương lượng kiềm, sự thủy phân của ion photphat làm dung dịch có tính bazơ.

## 8. HCl + Ca(OH)2 · hcl_caoh2

Trung hòa · 2HCl(aq) + Ca(OH)2(aq) -> CaCl2(aq) + 2H2O(l)

**Lượt chạy** 42.6 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 16.25 s · Trước khi thêm bazơ · 0.000 mL · pH ở 25 °C ≈ 1.40
- 19.15 s · Tiếp nhận Ca(OH)2
- 22.15 s · Khoảng nửa lượng bazơ · 10.065 mL · pH ở 25 °C ≈ 2.00
- 25.10 s · Chuyển sang nhỏ giọt · 19.800 mL · pH ≈ 3.87
- 25.95 s · Giọt tinh chỉnh 1 · 19.850 mL · pH ≈ 4.00
- 26.78 s · Giọt tinh chỉnh 2 · 19.900 mL · pH ≈ 4.17
- 27.62 s · Giọt tinh chỉnh 3 · 19.950 mL · pH ≈ 4.48
- 28.47 s · Đã thêm hết bazơ · 20.000 mL · pH ở 25 °C ≈ 7.00

1. Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy · Kiểm tra buret thẳng đứng, đầu đã đầy dung dịch và khóa đang đóng — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.59 mL — 8.9 s · 9.59 mL · 25.0 °C
3. Rót dung dịch HCl · 0.400 mL — 16.2 s · 9.99 mL · 25.0 °C
4. Ghi pH ban đầu của axit và thể tích đầu của buret — 18.3 s · 9.99 mL · 25.0 °C · pH ≈ 1.40
5. Định lượng bằng buret Ca(OH)2 · 20.0 mL — 25.3 s · 29.79 mL · 25.1 °C · Ca(OH)2 đã vào bình 99.0% · pH ≈ 3.87
6. Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH — 28.3 s · 29.94 mL · 25.1 °C · Ca(OH)2 đã vào bình 99.7% · pH ≈ 4.48
7. Đóng khóa và ghi thể tích đã nhận trong bình — 30.5 s · 29.99 mL · 25.1 °C · pH ≈ 7.00
8. Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7. — 34.5 s · 29.99 mL · 25.1 °C · pH ≈ 7.00
9. Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ — 36.5 s · 29.99 mL · 25.1 °C · pH ≈ 7.00
10. Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình — 39.3 s · 29.99 mL · 25.1 °C · pH ≈ 7.00
11. So pH cuối với đường cong theo thể tích thực nhận · Đọc thể tích cuối ở ngang tầm mắt. So sánh pH tính được với pH trung tính ở 25 °C — 42.3 s · 29.99 mL · 25.1 °C · pH ≈ 7.00

**Dự kiến** Nước vôi trong phản ứng với axit tạo dung dịch canxi clorua trong suốt.

**Giải thích** Bazơ canxi hidroxit bị trung hòa thành muối tan.

## 9. H2SO4 + Ba(OH)2 · h2so4_baoh2

Kết tủa · H2SO4(aq) + Ba(OH)2(aq) -> BaSO4(s) + 2H2O(l)

**Dạng ion** 2H+(aq) + SO4(2-)(aq) + Ba(2+)(aq) + 2OH-(aq) -> BaSO4(s) + 2H2O(l)

**Lượt chạy** 45.4 s · 25.0–25.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4
- 19.15 s · Tiếp nhận Ba(OH)2
- 19.15 s · Xuất hiện BaSO4 · 0.0865 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 4.56 mg kết tủa.
- 28.88 s · Tiếp nhận Ba(OH)2

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.06 |
| 2 | 19.75 | 0.10 | 2.22 |
| 3 | 20.35 | 0.15 | 3.39 |
| 4 | 20.95 | 0.20 | 4.56 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Ba(OH)2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 18.7 mL — 8.9 s · 18.74 mL · 25.0 °C
3. Rót dung dịch H2SO4 · 1.00 mL — 16.2 s · 19.74 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 19.74 mL · 25.0 °C
5. Nhỏ bằng pipet Ba(OH)2 · 0.200 mL — 20.8 s · 19.89 mL · 25.0 °C · Ba(OH)2 đã vào bình 75.0% · Pha rắn 3.33 mg
6. Dừng cấp Ba(OH)2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.94 mL · 25.0 °C · Pha rắn 4.67 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Ba(OH)2 — 28.0 s · 19.94 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Ba(OH)2 · 9.80 mL — 31.0 s · 29.49 mL · 25.7 °C · Ba(OH)2 đã vào bình 97.4% · Pha rắn 210 mg
9. Ngừng thêm Ba(OH)2 và quan sát mẫu sau khi trộn — 33.3 s · 29.74 mL · 25.8 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.74 mL · 25.8 °C · Pha rắn 233 mg
11. Theo dõi sự hình thành BaSO4 (rắn) — 39.4 s · 29.74 mL · 25.8 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.74 mL · 25.8 °C · Pha rắn 233 mg

**Dự kiến** Vừa tỏa nhiệt vừa tạo kết tủa trắng đục như sữa; độ dẫn điện của dung dịch giảm gần bằng 0 tại điểm tương đương.

**Giải thích** Cả hai ion H+ và OH- kết hợp thành H2O, đồng thời Ba2+ và SO4(2-) tạo kết tủa BaSO4 không tan.

## 10. HNO3 + NaOH · hno3_naoh

Trung hòa · HNO3(aq) + NaOH(aq) -> NaNO3(aq) + H2O(l)

**Lượt chạy** 40.9 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận HNO3
- 14.50 s · Trước khi thêm bazơ · 0.000 mL · pH ở 25 °C ≈ 1.46
- 17.40 s · Tiếp nhận NaOH
- 20.50 s · Khoảng nửa lượng bazơ · 0.504 mL · pH ở 25 °C ≈ 1.77
- 23.35 s · Chuyển sang nhỏ giọt · 0.960 mL · pH ≈ 2.87
- 24.20 s · Giọt tinh chỉnh 1 · 0.970 mL · pH ≈ 3.00
- 25.03 s · Giọt tinh chỉnh 2 · 0.980 mL · pH ≈ 3.17
- 25.87 s · Giọt tinh chỉnh 3 · 0.990 mL · pH ≈ 3.48
- 26.72 s · Đã thêm hết bazơ · 1.000 mL · pH ở 25 °C ≈ 7.00

1. Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy · Kiểm tra buret thẳng đứng, đầu đã đầy dung dịch và khóa đang đóng — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.9 mL — 8.9 s · 28.87 mL · 25.0 °C
3. Nhỏ bằng pipet HNO3 · 0.0667 mL — 14.4 s · 28.93 mL · 25.0 °C
4. Ghi pH ban đầu của axit và thể tích đầu của buret — 16.5 s · 28.93 mL · 25.0 °C · pH ≈ 1.46
5. Định lượng bằng buret NaOH · 1.00 mL — 23.5 s · 29.89 mL · 25.3 °C · NaOH đã vào bình 96.0% · pH ≈ 2.87
6. Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH — 26.5 s · 29.92 mL · 25.3 °C · NaOH đã vào bình 99.0% · pH ≈ 3.48
7. Đóng khóa và ghi thể tích đã nhận trong bình — 28.7 s · 29.93 mL · 25.3 °C · pH ≈ 7.00
8. Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7. — 32.8 s · 29.93 mL · 25.3 °C · pH ≈ 7.00
9. Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ — 34.8 s · 29.93 mL · 25.3 °C · pH ≈ 7.00
10. Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình — 37.6 s · 29.93 mL · 25.3 °C · pH ≈ 7.00
11. So pH cuối với đường cong theo thể tích thực nhận · Đọc thể tích cuối ở ngang tầm mắt. So sánh pH tính được với pH trung tính ở 25 °C — 40.6 s · 29.93 mL · 25.3 °C · pH ≈ 7.00

**Dự kiến** Dung dịch trong suốt, tỏa nhiệt trung hòa.

**Giải thích** Tạo natri nitrat và nước.

## 11. Phenolphthalein + NaOH · phenolphthalein_naoh

Biến đổi khác · HIn(colorless) + OH-(aq) -> In-(magenta) + H2O(l)

**Lượt chạy** 33.3 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận Phenolphthalein
- 14.50 s · Trước khi thêm NaOH · pH ≈ 7.00 · không màu
- 17.40 s · Tiếp nhận NaOH
- 17.40 s · Giọt 1 · pH ≈ 10.53 · hồng
- 18.00 s · Giọt 2 · pH ≈ 10.83 · hồng
- 18.60 s · Giọt 3 · pH ≈ 11.00 · hồng
- 19.20 s · Giọt 4 · pH ≈ 11.13 · hồng

1. Kiểm tra màu chỉ thị trong mẫu đối chứng trước khi thêm NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.7 mL — 8.9 s · 29.70 mL · 25.0 °C
3. Nhỏ bằng pipet Phenolphthalein · 0.100 mL — 14.4 s · 29.80 mL · 25.0 °C
4. Ghi riêng màu và pH trước mỗi lần đổi màu — 16.5 s · 29.80 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 19.0 s · 29.95 mL · 25.0 °C · NaOH đã vào bình 75.0%
6. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 21.2 s · 30.00 mL · 25.0 °C
7. So sánh màu chỉ thị trước và sau từng giọt thuốc thử. Màu trung gian có thể bị bỏ qua nếu pH thay đổi nhanh. — 25.3 s · 30.00 mL · 25.0 °C
8. Đối chiếu màu chỉ thị với pH của mẫu — 27.3 s · 30.00 mL · 25.0 °C
9. Đối chiếu màu sau giọt cuối với khoảng chuyển màu của chỉ thị — 33.0 s · 30.00 mL · 25.0 °C

**Dự kiến** So sánh mẫu không màu ban đầu với màu hồng sau khi thêm kiềm.

**Giải thích** Phenolphthalein mất proton trong môi trường kiềm (pH > 8.2), tạo hệ liên hợp mở vòng hút ánh sáng.

## 12. Metyl da cam + HCl · methyl_orange_hcl

Biến đổi khác · In-(yellow) + H+(aq) -> HIn(red)

**Lượt chạy** 33.3 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận Methyl_Orange
- 14.50 s · Trước khi thêm HCl · pH ≈ 7.00 · vàng
- 17.40 s · Tiếp nhận HCl
- 17.40 s · Giọt 1 · pH ≈ 3.47 · da cam
- 18.00 s · Giọt 2 · pH ≈ 3.17 · da cam
- 18.60 s · Giọt 3 · pH ≈ 3.00 · đỏ
- 19.20 s · Giọt 4 · pH ≈ 2.87 · đỏ

1. Kiểm tra màu chỉ thị trong mẫu đối chứng trước khi thêm HCl — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.7 mL — 8.9 s · 29.70 mL · 25.0 °C
3. Nhỏ bằng pipet Methyl_Orange · 0.100 mL — 14.4 s · 29.79 mL · 25.0 °C
4. Ghi riêng màu và pH trước mỗi lần đổi màu — 16.5 s · 29.79 mL · 25.0 °C
5. Nhỏ bằng pipet HCl · 0.200 mL — 19.0 s · 29.94 mL · 25.0 °C · HCl đã vào bình 75.0%
6. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 21.2 s · 29.99 mL · 25.0 °C
7. So sánh màu chỉ thị trước và sau từng giọt thuốc thử. Màu trung gian có thể bị bỏ qua nếu pH thay đổi nhanh. — 25.3 s · 29.99 mL · 25.0 °C
8. Đối chiếu màu chỉ thị với pH của mẫu — 27.3 s · 29.99 mL · 25.0 °C
9. Đối chiếu màu sau giọt cuối với khoảng chuyển màu của chỉ thị — 33.0 s · 29.99 mL · 25.0 °C

**Dự kiến** Mẫu ban đầu màu vàng. Khi thêm axit, màu đi qua vùng da cam rồi chuyển đỏ.

**Giải thích** Dạng nhận proton có màu đỏ, dạng mất proton có màu vàng. Hai dạng cùng góp màu trong khoảng pH 3,1–4,4.

## 13. Xanh bromothymol trong môi trường bazơ · bromothymol_blue_base

Biến đổi khác · HIn(yellow/green) + OH-(aq) -> In-(deep blue) + H2O(l)

**Lượt chạy** 33.3 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận Bromothymol_Blue
- 14.50 s · Trước khi thêm NaOH · pH ≈ 7.00 · xanh lục
- 17.40 s · Tiếp nhận NaOH
- 17.40 s · Giọt 1 · pH ≈ 10.53 · xanh lam
- 18.00 s · Giọt 2 · pH ≈ 10.83 · xanh lam
- 18.60 s · Giọt 3 · pH ≈ 11.00 · xanh lam
- 19.20 s · Giọt 4 · pH ≈ 11.13 · xanh lam

1. Kiểm tra màu chỉ thị trong mẫu đối chứng trước khi thêm NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.7 mL — 8.9 s · 29.69 mL · 25.0 °C
3. Nhỏ bằng pipet Bromothymol_Blue · 0.100 mL — 14.4 s · 29.79 mL · 25.0 °C
4. Ghi riêng màu và pH trước mỗi lần đổi màu — 16.5 s · 29.79 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 19.0 s · 29.94 mL · 25.0 °C · NaOH đã vào bình 75.0%
6. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 21.2 s · 29.99 mL · 25.0 °C
7. So sánh màu chỉ thị trước và sau từng giọt thuốc thử. Màu trung gian có thể bị bỏ qua nếu pH thay đổi nhanh. — 25.3 s · 29.99 mL · 25.0 °C
8. Đối chiếu màu chỉ thị với pH của mẫu — 27.3 s · 29.99 mL · 25.0 °C
9. Đối chiếu màu sau giọt cuối với khoảng chuyển màu của chỉ thị — 33.0 s · 29.99 mL · 25.0 °C

**Dự kiến** Mẫu gần trung tính màu xanh lục, chuyển xanh lam khi thêm kiềm.

**Giải thích** Trong vùng chuyển màu khoảng pH 6,2–7,6, dạng axit màu vàng và dạng bazơ màu lam cùng góp màu.

## 14. BaCl2 + Na2SO4 · bacl2_na2so4

Kết tủa · BaCl2(aq) + Na2SO4(aq) -> BaSO4(s) + 2NaCl(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Lượt chạy** 45.4 s · 24.9–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận Na2SO4
- 19.15 s · Xuất hiện BaSO4 · 0.173 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.12 mg kết tủa.
- 28.88 s · Tiếp nhận Na2SO4

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.12 |
| 2 | 19.75 | 0.10 | 4.44 |
| 3 | 20.35 | 0.15 | 6.77 |
| 4 | 20.95 | 0.20 | 9.12 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2SO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.7 mL — 8.9 s · 19.70 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 24.70 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.70 mL · 25.0 °C
5. Nhỏ bằng pipet Na2SO4 · 0.200 mL — 20.8 s · 24.85 mL · 25.0 °C · Na2SO4 đã vào bình 75.0% · Pha rắn 6.67 mg
6. Dừng cấp Na2SO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.90 mL · 25.0 °C · Pha rắn 9.34 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2SO4 — 28.0 s · 24.90 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2SO4 · 4.80 mL — 31.0 s · 29.57 mL · 25.1 °C · Na2SO4 đã vào bình 97.4% · Pha rắn 211 mg
9. Ngừng thêm Na2SO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.70 mL · 25.1 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.69 mL · 25.1 °C · Pha rắn 233 mg
11. Theo dõi sự hình thành BaSO4 (rắn) — 39.4 s · 29.69 mL · 25.1 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.69 mL · 25.1 °C · Pha rắn 233 mg

**Dự kiến** Xuất hiện kết tủa trắng mịn như sữa ngay khi nhỏ vào nhau, không tan trong axit dư.

**Giải thích** Tích số tan BaSO4 cực nhỏ (Ksp = 1.1 x 10^-10), muối kết tinh dạng vi tinh thể huyền phù.

## 15. BaCl2 + H2SO4 · bacl2_h2so4

Kết tủa · BaCl2(aq) + H2SO4(aq) -> BaSO4(s) + 2HCl(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận H2SO4
- 19.15 s · Xuất hiện BaSO4 · 0.865 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 45.6 mg kết tủa.
- 28.88 s · Tiếp nhận H2SO4

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 10.6 |
| 2 | 19.75 | 0.10 | 22.2 |
| 3 | 20.35 | 0.15 | 33.9 |
| 4 | 20.95 | 0.20 | 45.6 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho H2SO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.79 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 28.79 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 28.79 mL · 25.0 °C
5. Nhỏ bằng pipet H2SO4 · 0.200 mL — 20.8 s · 28.94 mL · 25.0 °C · H2SO4 đã vào bình 75.0% · Pha rắn 33.3 mg
6. Dừng cấp H2SO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.99 mL · 25.0 °C · Pha rắn 46.7 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp H2SO4 — 28.0 s · 28.99 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch H2SO4 · 0.800 mL — 31.0 s · 29.77 mL · 25.1 °C · H2SO4 đã vào bình 97.4% · Pha rắn 215 mg
9. Ngừng thêm H2SO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.79 mL · 25.1 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.79 mL · 25.1 °C · Pha rắn 233 mg
11. Theo dõi sự hình thành BaSO4 (rắn) — 39.4 s · 29.79 mL · 25.1 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.79 mL · 25.1 °C · Pha rắn 233 mg

**Dự kiến** Kết tủa trắng đục sữa hình thành ngay lập tức.

**Giải thích** Phản ứng nhận biết gốc sunfat bằng bari clorua.

## 16. AgNO3 + NaCl · agno3_nacl

Kết tủa · AgNO3(aq) + NaCl(aq) -> AgCl(s) + NaNO3(aq)

**Dạng ion** Ag+(aq) + Cl-(aq) -> AgCl(s)

**Lượt chạy** 38.1 s · 24.9–25.3 °C.

- 4.47 s · Tiếp nhận AgNO3
- 11.83 s · Tiếp nhận NaCl
- 11.83 s · Xuất hiện AgCl trắng, dạng bông · 0.0350 mg pha rắn
- 14.13 s · Sau phần nhỏ giọt đầu · 1.27 mg kết tủa.
- 21.57 s · Tiếp nhận NaCl

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 11.83 | 0.05 | 0.312 |
| 2 | 12.43 | 0.10 | 0.632 |
| 3 | 13.03 | 0.15 | 0.952 |
| 4 | 13.63 | 0.20 | 1.27 |

1. Dùng mẫu riêng và pipet sạch cho từng halogenua, tránh lẫn ion clorua — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch AgNO3 · 7.49 mL — 8.9 s · 7.49 mL · 25.0 °C
3. So màu kết tủa mới tạo dưới ánh sáng tán xạ — 10.9 s · 7.49 mL · 25.0 °C
4. Nhỏ bằng pipet NaCl · 0.200 mL — 13.5 s · 7.64 mL · 25.0 °C · NaCl đã vào bình 75.0% · Pha rắn 0.945 mg
5. Dừng cấp NaCl · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 18.6 s · 7.69 mL · 24.9 °C · Pha rắn 1.28 mg
6. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaCl — 20.7 s · 7.69 mL · 24.9 °C
7. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaCl · 22.2 mL — 23.7 s · 29.28 mL · 25.3 °C · NaCl đã vào bình 97.4% · Pha rắn 133 mg
8. Ngừng thêm NaCl và quan sát mẫu sau khi trộn — 26.0 s · 29.85 mL · 25.3 °C · Pha rắn 143 mg
9. Mẫu ở nhiệt độ thường. — 30.0 s · 29.85 mL · 25.3 °C · Pha rắn 143 mg
10. Tìm dấu hiệu tạo AgCl trắng, dạng bông — 32.0 s · 29.85 mL · 25.3 °C · Pha rắn 143 mg
11. Ghi màu ban đầu trước khi ánh sáng có thể làm sẫm muối bạc — 37.8 s · 29.84 mL · 25.3 °C · Pha rắn 143 mg

**Dự kiến** Kết tủa trắng vón cục dạng phô mai (curdy), lắng nhanh để lại dung dịch trong phía trên.

**Giải thích** AgCl có Ksp = 1.8 x 10^-10, ion Ag+ và Cl- keo tụ thành mảng vón cục lớn.

## 17. AgNO3 + KBr · agno3_kbr

Kết tủa · AgNO3(aq) + KBr(aq) -> AgBr(s) + KNO3(aq)

**Dạng ion** Ag+(aq) + Br-(aq) -> AgBr(s)

**Lượt chạy** 45.4 s · 25.0–25.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận KBr
- 19.15 s · Xuất hiện AgBr · 0.512 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 18.7 mg kết tủa.
- 28.88 s · Tiếp nhận KBr

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 4.56 |
| 2 | 19.75 | 0.10 | 9.26 |
| 3 | 20.35 | 0.15 | 14.0 |
| 4 | 20.95 | 0.20 | 18.7 |

1. Dùng mẫu riêng và pipet sạch cho từng halogenua, tránh lẫn ion clorua — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.72 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 10.0 mL — 16.2 s · 27.72 mL · 25.0 °C
4. So màu kết tủa mới tạo dưới ánh sáng tán xạ — 18.3 s · 27.72 mL · 25.0 °C
5. Nhỏ bằng pipet KBr · 0.200 mL — 20.8 s · 27.87 mL · 25.0 °C · KBr đã vào bình 75.0% · Pha rắn 13.8 mg
6. Dừng cấp KBr · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.92 mL · 25.0 °C · Pha rắn 18.8 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KBr — 28.0 s · 27.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KBr · 1.80 mL — 31.0 s · 29.67 mL · 25.4 °C · KBr đã vào bình 97.4% · Pha rắn 176 mg
9. Ngừng thêm KBr và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.5 °C · Pha rắn 188 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.71 mL · 25.4 °C · Pha rắn 188 mg
11. Theo dõi sự hình thành AgBr (rắn) — 39.4 s · 29.71 mL · 25.4 °C · Pha rắn 188 mg
12. Ghi màu ban đầu trước khi ánh sáng có thể làm sẫm muối bạc — 45.1 s · 29.71 mL · 25.4 °C · Pha rắn 188 mg

**Dự kiến** Kết tủa màu vàng nhạt (kem), vón cục, nhạy sáng.

**Giải thích** AgBr có độ tan bé hơn AgCl (Ksp = 5.4 x 10^-13), tinh thể có màu vàng ngà đặc trưng.

## 18. AgNO3 + KI · agno3_ki

Kết tủa · AgNO3(aq) + KI(aq) -> AgI(s) + KNO3(aq)

**Dạng ion** Ag+(aq) + I-(aq) -> AgI(s)

**Lượt chạy** 45.4 s · 25.0–25.6 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận KI
- 19.15 s · Xuất hiện AgI · 0.789 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 23.4 mg kết tủa.
- 28.88 s · Tiếp nhận KI

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 5.80 |
| 2 | 19.75 | 0.10 | 11.7 |
| 3 | 20.35 | 0.15 | 17.5 |
| 4 | 20.95 | 0.20 | 23.4 |

1. Dùng mẫu riêng và pipet sạch cho từng halogenua, tránh lẫn ion clorua — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.70 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 10.0 mL — 16.2 s · 27.70 mL · 25.0 °C
4. So màu kết tủa mới tạo dưới ánh sáng tán xạ — 18.3 s · 27.70 mL · 25.0 °C
5. Nhỏ bằng pipet KI · 0.200 mL — 20.8 s · 27.85 mL · 25.0 °C · KI đã vào bình 75.0% · Pha rắn 17.5 mg
6. Dừng cấp KI · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.90 mL · 25.0 °C · Pha rắn 23.5 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KI — 28.0 s · 27.90 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KI · 1.80 mL — 31.0 s · 29.65 mL · 25.6 °C · KI đã vào bình 97.4% · Pha rắn 222 mg
9. Ngừng thêm KI và quan sát mẫu sau khi trộn — 33.3 s · 29.70 mL · 25.6 °C · Pha rắn 235 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.69 mL · 25.6 °C · Pha rắn 235 mg
11. Theo dõi sự hình thành AgI (rắn) — 39.4 s · 29.69 mL · 25.6 °C · Pha rắn 235 mg
12. Ghi màu ban đầu trước khi ánh sáng có thể làm sẫm muối bạc — 45.1 s · 29.69 mL · 25.6 °C · Pha rắn 235 mg

**Dự kiến** Kết tủa màu vàng đậm vón cục (curd), không tan trong axit và amoniac.

**Giải thích** AgI có Ksp cực bé (8.5 x 10^-17), liên kết đồng hóa trị cao tạo màu vàng đậm.

## 19. Pb(NO3)2 + KI · pbno32_ki

Kết tủa · Pb(NO3)2(aq) + 2KI(aq) -> PbI2(s) + 2KNO3(aq)

**Cảnh báo trong bài** Hợp chất chì độc. Không thực hiện tại nhà. Cả phần rắn và dung dịch còn lại đều phải được thu gom như chất thải chứa chì.

**Dạng ion** Pb(2+)(aq) + 2I-(aq) -> PbI2(s)

**Lượt chạy** 45.4 s · 25.0–25.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận KI
- 19.15 s · Xuất hiện PbI2 · 0.317 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.96 mg kết tủa.
- 28.88 s · Tiếp nhận KI

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 3.24 |
| 2 | 19.75 | 0.10 | 5.34 |
| 3 | 20.35 | 0.15 | 6.43 |
| 4 | 20.95 | 0.20 | 6.96 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KI — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 20.6 mL — 8.9 s · 20.60 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 25.60 mL · 25.0 °C
4. Tìm PbI2 tại vùng giọt chạm mẫu — 18.3 s · 25.60 mL · 25.0 °C
5. Nhỏ bằng pipet KI · 0.200 mL — 20.8 s · 25.75 mL · 25.0 °C · KI đã vào bình 75.0% · Pha rắn 6.73 mg
6. Dừng cấp KI · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.80 mL · 25.0 °C · Pha rắn 0.0385 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KI — 28.0 s · 25.80 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KI · 3.80 mL — 31.0 s · 29.50 mL · 25.3 °C · KI đã vào bình 97.4% · Pha rắn 375 mg
9. Ngừng thêm KI và quan sát mẫu sau khi trộn — 33.3 s · 29.60 mL · 25.4 °C · Pha rắn 432 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.60 mL · 25.4 °C · Pha rắn 432 mg
11. Theo dõi sự hình thành PbI2 (rắn) — 39.4 s · 29.60 mL · 25.4 °C · Pha rắn 432 mg
12. So sánh lượng PbI2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.60 mL · 25.4 °C · Pha rắn 432 mg

**Dự kiến** Khi trộn ở nhiệt độ phòng, kết tủa PbI2 vàng mịn xuất hiện tại vùng tiếp xúc rồi phân tán trong dung dịch.

**Giải thích** Pb2+ kết hợp I− tạo PbI2 ít tan. Phiến lục giác lớn lấp lánh (mưa vàng) cần hòa tan trong nước nóng rồi tái kết tinh khi nguội; trộn lạnh không tự tạo hiệu ứng đó.

## 20. CaCl2 + Na2CO3 · cacl2_na2co3

Kết tủa · CaCl2(aq) + Na2CO3(aq) -> CaCO3(s) + 2NaCl(aq)

**Dạng ion** Ca(2+)(aq) + CO3(2-)(aq) -> CaCO3(s)

**Lượt chạy** 45.4 s · 24.8–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CaCl2
- 19.15 s · Tiếp nhận Na2CO3
- 19.15 s · Xuất hiện CaCO3 · 0.140 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.56 mg kết tủa.
- 28.88 s · Tiếp nhận Na2CO3

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.08 |
| 2 | 19.75 | 0.10 | 4.53 |
| 3 | 20.35 | 0.15 | 7.03 |
| 4 | 20.95 | 0.20 | 9.56 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.82 mL · 25.0 °C
3. Rót dung dịch CaCl2 · 5.00 mL — 16.2 s · 27.82 mL · 25.0 °C
4. Tìm CaCO3 tại vùng giọt chạm mẫu — 18.3 s · 27.82 mL · 25.0 °C
5. Nhỏ bằng pipet Na2CO3 · 0.200 mL — 20.8 s · 27.97 mL · 25.0 °C · Na2CO3 đã vào bình 75.0% · Pha rắn 6.87 mg
6. Dừng cấp Na2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.02 mL · 24.9 °C · Pha rắn 10.0 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2CO3 — 28.0 s · 28.02 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2CO3 · 1.80 mL — 31.0 s · 29.77 mL · 24.9 °C · Na2CO3 đã vào bình 97.4% · Pha rắn 88.0 mg
9. Ngừng thêm Na2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 24.9 °C · Pha rắn 100 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.81 mL · 24.8 °C · Pha rắn 100 mg
11. Theo dõi sự hình thành CaCO3 (rắn) — 39.4 s · 29.81 mL · 24.8 °C · Pha rắn 99.9 mg
12. So sánh lượng CaCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.81 mL · 24.8 °C · Pha rắn 99.8 mg

**Dự kiến** Dung dịch chuyển đục màu phấn trắng, lắng dần tạo cặn canxi cacbonat ở đáy. Hoàn toàn không có bọt khí.

**Giải thích** Ca2+ và CO3(2-) tạo canxi cacbonat ít tan (Ksp = 3.3 x 10^-9).

## 21. Ca(OH)2 + CO2 · caoh2_co2

Kết tủa · Ca(OH)2(aq) + CO2(g) -> CaCO3(s) + H2O(l)

**Lượt chạy** 33.1 s · 25.0–25.6 °C.

- 4.47 s · Tiếp nhận Ca(OH)2
- 11.78 s · Tiếp nhận CO2
- 11.83 s · Xuất hiện CaCO3 · 0.00163 mg pha rắn

1. Kiểm tra độ trong của dung dịch trước khi cấp khí — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch Ca(OH)2 · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Phân biệt bọt từ đầu ống với chất rắn phân tán — 10.9 s · 30.00 mL · 25.0 °C
4. Dẫn CO2 · 24.5 mL — 14.0 s · 30.00 mL · 25.2 °C · CO2 đã vào bình 97.4% · CaCO3 31.8 mg
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 30.00 mL · 25.4 °C · CaCO3 73.2 mg
6. Mẫu ở nhiệt độ thường. — 20.3 s · 30.00 mL · 25.6 °C · CaCO3 95.1 mg
7. Theo dõi sự hình thành CaCO3 (rắn) — 27.0 s · 29.94 mL · 25.6 °C · CaCO3 99.9 mg
8. Dừng cấp khí rồi quan sát độ đục. Không giả định có khí dư — 32.8 s · 29.94 mL · 25.6 °C · CaCO3 99.8 mg

**Dự kiến** Nước vôi trong dần hóa đục như nước vo gạo khi sục khí CO2 vào.

**Giải thích** Khí CO2 hấp thụ vào dung dịch kiềm Ca(OH)2 tạo hạt CaCO3 mịn phân tán đều.

## 22. CuSO4 + NaOH · cuso4_naoh

Kết tủa · CuSO4(aq) + 2NaOH(aq) -> Cu(OH)2(s) + Na2SO4(aq)

**Dạng ion** Cu(2+)(aq) + 2OH-(aq) -> Cu(OH)2(s)

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Cu(OH)₂ xanh lam, dạng keo · 0.178 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.50 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.18 |
| 2 | 19.75 | 0.10 | 4.60 |
| 3 | 20.35 | 0.15 | 7.04 |
| 4 | 20.95 | 0.20 | 9.50 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.82 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 2.00 mL — 16.2 s · 27.82 mL · 25.0 °C
4. Tìm Cu(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.82 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.97 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 6.93 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.02 mL · 25.0 °C · Pha rắn 9.72 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 28.02 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.77 mL · 25.3 °C · NaOH đã vào bình 97.4% · Pha rắn 88.7 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 25.3 °C · Pha rắn 97.5 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.81 mL · 25.3 °C · Pha rắn 97.5 mg
11. Tìm dấu hiệu tạo Cu(OH)₂ xanh lam, dạng keo — 39.4 s · 29.81 mL · 25.3 °C · Pha rắn 97.5 mg
12. So sánh lượng Cu(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.81 mL · 25.2 °C · Pha rắn 97.5 mg

**Dự kiến** Xuất hiện kết tủa dạng keo màu xanh lam sáng đặc trưng, chiếm thể tích lớn.

**Giải thích** Ion Cu2+ liên kết với OH- tạo mạng lưới polymer đồng(II) hidroxit ngậm nước.

## 23. FeCl3 + NaOH · fecl3_naoh

Kết tủa · FeCl3(aq) + 3NaOH(aq) -> Fe(OH)3(s) + 3NaCl(aq)

**Dạng ion** Fe(3+)(aq) + 3OH-(aq) -> Fe(OH)3(s)

**Lượt chạy** 45.4 s · 24.9–25.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl3
- 19.15 s · Tiếp nhận NaOH
- 21.45 s · Sau phần nhỏ giọt đầu · 0.00 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH
- 29.15 s · Xuất hiện Fe(OH)₃ nâu đỏ · 0.321 mg pha rắn

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.00 |
| 2 | 19.75 | 0.10 | 0.00 |
| 3 | 20.35 | 0.15 | 0.00 |
| 4 | 20.95 | 0.20 | 0.00 |

1. Đối chiếu số oxi hóa của ion kim loại trên nhãn mẫu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 16.6 mL — 8.9 s · 16.58 mL · 25.0 °C
3. Rót dung dịch FeCl3 · 10.0 mL — 16.2 s · 26.58 mL · 25.0 °C
4. Quan sát màu hiđroxit ngay sau giọt đầu — 18.3 s · 26.58 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 26.73 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 0.00 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.78 mL · 24.9 °C · Pha rắn 0.00 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 26.78 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 2.80 mL — 31.0 s · 29.50 mL · 25.4 °C · NaOH đã vào bình 97.4% · Pha rắn 100 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.58 mL · 25.5 °C · Pha rắn 107 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.57 mL · 25.4 °C · Pha rắn 107 mg
11. Tìm dấu hiệu tạo Fe(OH)₃ nâu đỏ — 39.4 s · 29.57 mL · 25.4 °C · Pha rắn 107 mg
12. So sánh màu lúc mới tạo với lúc để yên, không suy ra mức oxi hóa chỉ từ màu — 45.1 s · 29.57 mL · 25.4 °C · Pha rắn 107 mg

**Dự kiến** Kết tủa dạng bông cặn màu nâu đỏ (màu gỉ sắt) lắng xuống đáy cốc.

**Giải thích** Sắt(III) hidroxit là bazơ không tan màu nâu đỏ có Ksp = 2.8 x 10^-39 cực kỳ nhỏ.

## 24. FeSO4 + NaOH · feso4_naoh

Kết tủa · FeSO4(aq) + 2NaOH(aq) -> Fe(OH)2(s) + Na2SO4(aq)

**Dạng ion** Fe(2+)(aq) + 2OH-(aq) -> Fe(OH)2(s)

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeSO4
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Fe(OH)2 · 0.126 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.58 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.87 |
| 2 | 19.75 | 0.10 | 4.07 |
| 3 | 20.35 | 0.15 | 6.31 |
| 4 | 20.95 | 0.20 | 8.58 |

1. Đối chiếu số oxi hóa của ion kim loại trên nhãn mẫu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.77 mL · 25.0 °C
3. Rót dung dịch FeSO4 · 5.00 mL — 16.2 s · 27.77 mL · 25.0 °C
4. Quan sát màu hiđroxit ngay sau giọt đầu — 18.3 s · 27.77 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.92 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 6.17 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.97 mL · 25.0 °C · Pha rắn 8.99 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 27.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.72 mL · 25.0 °C · NaOH đã vào bình 97.4% · Pha rắn 79.0 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.1 °C · Pha rắn 89.9 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.76 mL · 25.0 °C · Pha rắn 89.9 mg
11. Theo dõi sự hình thành Fe(OH)2 (rắn) — 39.4 s · 29.76 mL · 25.0 °C · Pha rắn 89.9 mg
12. So sánh màu lúc mới tạo với lúc để yên, không suy ra mức oxi hóa chỉ từ màu — 45.1 s · 29.76 mL · 25.0 °C · Pha rắn 89.9 mg

**Dự kiến** Kết tủa màu trắng xanh / xanh rêu bẩn (dirty green), khi để lâu trong không khí sẽ chuyển dần sang nâu đỏ.

**Giải thích** Fe(OH)2 có màu trắng xanh, dễ bị oxi hòa tan trong nước oxi hóa thành Fe(OH)3.

## 25. AlCl3 + NaOH · alcl3_naoh

Kết tủa · AlCl3(aq) + 3NaOH(aq) -> Al(OH)3(s) + 3NaCl(aq)

**Dạng ion** Al(3+)(aq) + 3OH-(aq) -> Al(OH)3(s)

**Lượt chạy** 43.1 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận AlCl3
- 18.60 s · Tiếp nhận NaOH
- 18.60 s · Xuất hiện Al(OH)₃ trắng, dạng keo · 0.0397 mg pha rắn
- 20.90 s · Sau phần nhỏ giọt đầu · 4.63 mg kết tủa.
- 28.38 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 18.60 | 0.05 | 0.486 |
| 2 | 19.20 | 0.10 | 1.80 |
| 3 | 19.80 | 0.15 | 3.20 |
| 4 | 20.40 | 0.20 | 4.63 |

1. Phân biệt bài tạo hiđroxit với bài cho dư kiềm — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.5 mL — 8.9 s · 29.48 mL · 25.0 °C
3. Nhỏ bằng pipet AlCl3 · 0.200 mL — 15.7 s · 29.68 mL · 25.0 °C
4. Theo dõi phần keo đầu tiên khi thuốc thử tiếp xúc muối — 17.7 s · 29.68 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.2 s · 29.83 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 3.14 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.4 s · 29.87 mL · 25.0 °C · Pha rắn 4.76 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 27.5 s · 29.87 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Nhỏ bằng pipet NaOH · 0.100 mL — 28.7 s · 29.92 mL · 25.0 °C · NaOH đã vào bình 50.0% · Pha rắn 5.96 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 31.0 s · 29.97 mL · 25.0 °C · Pha rắn 7.79 mg
10. Mẫu ở nhiệt độ thường. — 35.0 s · 29.97 mL · 25.0 °C · Pha rắn 7.79 mg
11. Tìm dấu hiệu tạo Al(OH)₃ trắng, dạng keo — 37.1 s · 29.97 mL · 25.0 °C · Pha rắn 7.79 mg
12. Ghi phần rắn cuối. Không suy ra keo đã tan khi chưa cấp đủ thuốc thử — 42.8 s · 29.97 mL · 24.9 °C · Pha rắn 7.79 mg

**Dự kiến** Kết tủa keo trắng Al(OH)3 xuất hiện, nếu thêm dư NaOH kết tủa sẽ tan.

**Giải thích** Nhôm hidroxit là bazơ lưỡng tính không tan trong nước.

## 26. Na2S + CuSO4 · na2s_cuso4

Kết tủa · Na2S(aq) + CuSO4(aq) -> CuS(s) + Na2SO4(aq)

**Dạng ion** Cu(2+)(aq) + S(2-)(aq) -> CuS(s)

**Lượt chạy** 45.4 s · 25.0–26.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2S
- 19.15 s · Tiếp nhận CuSO4
- 19.15 s · Xuất hiện CuS · 0.493 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.56 mg kết tủa.
- 28.88 s · Tiếp nhận CuSO4

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.39 |
| 2 | 19.75 | 0.10 | 4.78 |
| 3 | 20.35 | 0.15 | 7.17 |
| 4 | 20.95 | 0.20 | 9.56 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho CuSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.82 mL · 25.0 °C
3. Rót dung dịch Na2S · 2.00 mL — 16.2 s · 27.82 mL · 25.0 °C
4. Tìm CuS tại vùng giọt chạm mẫu — 18.3 s · 27.82 mL · 25.0 °C
5. Nhỏ bằng pipet CuSO4 · 0.200 mL — 20.8 s · 27.97 mL · 25.1 °C · CuSO4 đã vào bình 75.0% · Pha rắn 7.16 mg
6. Dừng cấp CuSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.02 mL · 25.1 °C · Pha rắn 9.56 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp CuSO4 — 28.0 s · 28.02 mL · 25.1 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch CuSO4 · 1.80 mL — 31.0 s · 29.77 mL · 25.9 °C · CuSO4 đã vào bình 97.4% · Pha rắn 91.9 mg
9. Ngừng thêm CuSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 26.0 °C · Pha rắn 95.6 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.82 mL · 26.0 °C · Pha rắn 95.6 mg
11. Theo dõi sự hình thành CuS (rắn) — 39.4 s · 29.82 mL · 26.0 °C · Pha rắn 95.6 mg
12. So sánh lượng CuS sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.82 mL · 26.0 °C · Pha rắn 95.6 mg

**Dự kiến** Lập tức xuất hiện vệt đen tuyền và kết tủa đen đặc CuS, dung dịch mất màu xanh.

**Giải thích** Đồng(II) sunfua có Ksp = 6 x 10^-36 cực kỳ nhỏ, không tan cả trong axit loãng.

## 27. Na2S + Pb(NO3)2 · na2s_pbno32

Kết tủa · Na2S(aq) + Pb(NO3)2(aq) -> PbS(s) + 2NaNO3(aq)

**Dạng ion** Pb(2+)(aq) + S(2-)(aq) -> PbS(s)

**Lượt chạy** 45.4 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2S
- 19.15 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Xuất hiện PbS · 0.494 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.57 mg kết tủa.
- 28.88 s · Tiếp nhận Pb(NO3)2

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.39 |
| 2 | 19.75 | 0.10 | 4.78 |
| 3 | 20.35 | 0.15 | 7.18 |
| 4 | 20.95 | 0.20 | 9.57 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Pb(NO3)2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.72 mL · 25.0 °C
3. Rót dung dịch Na2S · 2.00 mL — 16.2 s · 24.72 mL · 25.0 °C
4. Tìm PbS tại vùng giọt chạm mẫu — 18.3 s · 24.72 mL · 25.0 °C
5. Nhỏ bằng pipet Pb(NO3)2 · 0.200 mL — 20.8 s · 24.87 mL · 25.0 °C · Pb(NO3)2 đã vào bình 75.0% · Pha rắn 7.17 mg
6. Dừng cấp Pb(NO3)2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.92 mL · 25.0 °C · Pha rắn 9.57 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Pb(NO3)2 — 28.0 s · 24.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Pb(NO3)2 · 4.80 mL — 31.0 s · 29.60 mL · 25.8 °C · Pb(NO3)2 đã vào bình 97.4% · Pha rắn 229 mg
9. Ngừng thêm Pb(NO3)2 và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.9 °C · Pha rắn 239 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.8 °C · Pha rắn 239 mg
11. Theo dõi sự hình thành PbS (rắn) — 39.4 s · 29.72 mL · 25.8 °C · Pha rắn 239 mg
12. So sánh lượng PbS sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.8 °C · Pha rắn 239 mg

**Dự kiến** Kết tủa đen kịt tạo thành lập tức (phản ứng nhận biết ion chì hoặc sunfua).

**Giải thích** PbS có độ tan cực thấp (Ksp = 3 x 10^-28).

## 28. K2CrO4 + BaCl2 · k2cro4_bacl2

Kết tủa · K2CrO4(aq) + BaCl2(aq) -> BaCrO4(s) + 2KCl(aq)

**Dạng ion** Ba(2+)(aq) + CrO4(2-)(aq) -> BaCrO4(s)

**Lượt chạy** 45.4 s · 25.0–25.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận K2CrO4
- 19.15 s · Tiếp nhận BaCl2
- 19.15 s · Xuất hiện BaCrO4 · 0.188 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.90 mg kết tủa.
- 28.88 s · Tiếp nhận BaCl2

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.30 |
| 2 | 19.75 | 0.10 | 4.82 |
| 3 | 20.35 | 0.15 | 7.35 |
| 4 | 20.95 | 0.20 | 9.90 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho BaCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.7 mL — 8.9 s · 19.70 mL · 25.0 °C
3. Rót dung dịch K2CrO4 · 5.00 mL — 16.2 s · 24.70 mL · 25.0 °C
4. Tìm BaCrO4 tại vùng giọt chạm mẫu — 18.3 s · 24.70 mL · 25.0 °C
5. Nhỏ bằng pipet BaCl2 · 0.200 mL — 20.8 s · 24.85 mL · 25.0 °C · BaCl2 đã vào bình 75.0% · Pha rắn 7.23 mg
6. Dừng cấp BaCl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.90 mL · 25.0 °C · Pha rắn 10.1 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp BaCl2 — 28.0 s · 24.90 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch BaCl2 · 4.80 mL — 31.0 s · 29.58 mL · 25.1 °C · BaCl2 đã vào bình 97.4% · Pha rắn 229 mg
9. Ngừng thêm BaCl2 và quan sát mẫu sau khi trộn — 33.3 s · 29.70 mL · 25.2 °C · Pha rắn 253 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.70 mL · 25.2 °C · Pha rắn 253 mg
11. Theo dõi sự hình thành BaCrO4 (rắn) — 39.4 s · 29.70 mL · 25.2 °C · Pha rắn 253 mg
12. So sánh lượng BaCrO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.70 mL · 25.2 °C · Pha rắn 253 mg

**Dự kiến** Kết tủa màu vàng chanh tươi sáng xuất hiện nhanh chóng.

**Giải thích** Bari cromat ít tan (Ksp = 1.2 x 10^-10), kết tinh màu vàng chanh đặc trưng.

## 29. K2CrO4 + AgNO3 · k2cro4_agno3

Kết tủa · K2CrO4(aq) + 2AgNO3(aq) -> Ag2CrO4(s) + 2KNO3(aq)

**Dạng ion** 2Ag+(aq) + CrO4(2-)(aq) -> Ag2CrO4(s)

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận K2CrO4
- 19.15 s · Tiếp nhận AgNO3
- 19.15 s · Xuất hiện Ag2CrO4 · 0.0905 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 3.30 mg kết tủa.
- 28.88 s · Tiếp nhận AgNO3

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.806 |
| 2 | 19.75 | 0.10 | 1.64 |
| 3 | 20.35 | 0.15 | 2.46 |
| 4 | 20.95 | 0.20 | 3.30 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho AgNO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 4.45 mL — 8.9 s · 4.45 mL · 25.0 °C
3. Rót dung dịch K2CrO4 · 5.00 mL — 16.2 s · 9.45 mL · 25.0 °C
4. Tìm Ag2CrO4 tại vùng giọt chạm mẫu — 18.3 s · 9.45 mL · 25.0 °C
5. Nhỏ bằng pipet AgNO3 · 0.200 mL — 20.8 s · 9.60 mL · 25.0 °C · AgNO3 đã vào bình 75.0% · Pha rắn 2.45 mg
6. Dừng cấp AgNO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 9.65 mL · 25.0 °C · Pha rắn 3.32 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp AgNO3 — 28.0 s · 9.65 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch AgNO3 · 19.8 mL — 31.0 s · 28.94 mL · 25.3 °C · AgNO3 đã vào bình 97.4% · Pha rắn 309 mg
9. Ngừng thêm AgNO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.45 mL · 25.3 °C · Pha rắn 332 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.45 mL · 25.3 °C · Pha rắn 332 mg
11. Theo dõi sự hình thành Ag2CrO4 (rắn) — 39.4 s · 29.45 mL · 25.3 °C · Pha rắn 332 mg
12. So sánh lượng Ag2CrO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.45 mL · 25.3 °C · Pha rắn 332 mg

**Dự kiến** Kết tủa màu đỏ gạch (brick-red) hình thành ngay lập tức (phương pháp Mohr chuẩn độ Cl-).

**Giải thích** Bạc cromat có Ksp = 1.1 x 10^-12, có màu đỏ gạch tương phản rõ nét với kết tủa trắng AgCl.

## 30. CaCO3 + HCl · caco3_hcl

Tạo khí / khói · CaCO3(s) + 2HCl(aq) -> CaCl2(aq) + H2O(l) + CO2(g)

**Lượt chạy** 45.1 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận CaCO3
- 18.98 s · Bắt đầu sinh khí CO2

1. Đặt bình rỗng lên cân và trừ bì. Giữ đường thoát CO₂ thông thoáng · Kiểm tra đường thoát khí và trạng thái ban đầu của cacbonat — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Theo dõi nơi bọt CO₂ xuất hiện khi axit tiếp xúc mẫu — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn CaCO3 · 0.100 g — 21.3 s · 29.96 mL · 25.0 °C · CaCO3 đã vào bình 96.4% · CaCO3 68.3 mg · CO2 tự do đã sinh ≈ 0.281 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.96 mL · 25.0 °C · CaCO3 38.1 mg · CO2 tự do đã sinh ≈ 0.619 mmol
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.96 mL · 25.1 °C · CaCO3 10.8 mg · CO2 tự do đã sinh ≈ 0.892 mmol
8. Theo dõi sự hình thành CO2 (khí) — 38.9 s · 29.96 mL · 25.1 °C · CO2 tự do đã sinh ≈ 1.00 mmol
9. Đọc khối lượng còn trên cân sau khi ngừng cấp chất — 41.8 s · 29.96 mL · 25.1 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 30.0541 g · CO2 đã thoát 44.01 mg
10. So khối lượng đã cấp với số cân và lượng CO₂ thoát ra. CO₂ còn hòa tan vẫn nằm trong mẫu · Đối chiếu lượng khí sinh ra với mẫu còn lại. Khí hòa tan và khí thoát ra là hai phần khác nhau — 44.8 s · 29.96 mL · 25.1 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 30.0536 g · CO2 đã thoát 44.01 mg

**Dự kiến** Đá vôi sủi bọt mạnh mẽ, sinh khí CO2 không màu, viên đá vôi mòn dần.

**Giải thích** Axit mạnh đẩy axit yếu H2CO3 không bền ra khỏi muối, phân hủy thành CO2 bay lên.

## 31. Na2CO3 + HCl · na2co3_hcl

Tạo khí / khói · Na2CO3(aq) + 2HCl(aq) -> 2NaCl(aq) + H2O(l) + CO2(g)

**Lượt chạy** 35.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2CO3
- 19.10 s · Tiếp nhận HCl
- 19.10 s · Bắt đầu sinh khí CO2

1. Đặt bình rỗng lên cân và trừ bì. Giữ đường thoát CO₂ thông thoáng · Kiểm tra đường thoát khí và trạng thái ban đầu của cacbonat — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.9 mL — 8.9 s · 25.88 mL · 25.0 °C
3. Rót dung dịch Na2CO3 · 2.00 mL — 16.2 s · 27.88 mL · 25.0 °C
4. Theo dõi nơi bọt CO₂ xuất hiện khi axit tiếp xúc mẫu — 18.3 s · 27.88 mL · 25.0 °C
5. Rót dung dịch HCl · 2.00 mL — 21.3 s · 29.83 mL · 25.0 °C · HCl đã vào bình 97.4% · CO2 tự do đã sinh ≈ 0.727 mmol
6. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 23.5 s · 29.88 mL · 25.0 °C · CO2 tự do đã sinh ≈ 0.994 mmol
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.88 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol
8. Theo dõi sự hình thành CO2 (khí) — 29.6 s · 29.88 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol
9. Đọc khối lượng còn trên cân sau khi ngừng cấp chất — 32.3 s · 29.88 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 29.9536 g · CO2 đã thoát 44.00 mg
10. So khối lượng đã cấp với số cân và lượng CO₂ thoát ra. CO₂ còn hòa tan vẫn nằm trong mẫu · Đối chiếu lượng khí sinh ra với mẫu còn lại. Khí hòa tan và khí thoát ra là hai phần khác nhau — 35.3 s · 29.88 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 29.9536 g · CO2 đã thoát 44.00 mg

**Dự kiến** Sủi bọt tức thì rất mạnh, khí CO2 thoát ra cuồn cuộn.

**Giải thích** Phản ứng đồng pha giữa hai dung dịch diễn ra với tốc độ cực nhanh.

## 32. NaHCO3 + HCl · nahco3_hcl

Tạo khí / khói · NaHCO3(s) + HCl(aq) -> NaCl(aq) + H2O(l) + CO2(g)

**Lượt chạy** 35.4 s · 24.8–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận NaHCO3
- 18.98 s · Bắt đầu sinh khí CO2

1. Đặt bình rỗng lên cân và trừ bì. Giữ đường thoát CO₂ thông thoáng · Kiểm tra đường thoát khí và trạng thái ban đầu của cacbonat — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.0 mL — 8.9 s · 28.98 mL · 25.0 °C
3. Rót dung dịch HCl · 1.00 mL — 16.2 s · 29.98 mL · 25.0 °C
4. Theo dõi nơi bọt CO₂ xuất hiện khi axit tiếp xúc mẫu — 18.3 s · 29.98 mL · 25.0 °C
5. Chuyển chất rắn NaHCO3 · 0.0840 g — 21.3 s · 29.98 mL · 24.9 °C · NaHCO3 đã vào bình 96.4% · NaHCO3 23.4 mg · CO2 tự do đã sinh ≈ 0.686 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.98 mL · 24.8 °C · NaHCO3 1.54 mg · CO2 tự do đã sinh ≈ 0.982 mmol
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.98 mL · 24.8 °C · NaHCO3 0.00832 mg · CO2 tự do đã sinh ≈ 1.00 mmol
8. Theo dõi sự hình thành CO2 (khí) — 29.4 s · 29.98 mL · 24.8 °C · NaHCO3 0.00832 mg · CO2 tự do đã sinh ≈ 1.00 mmol
9. Đọc khối lượng còn trên cân sau khi ngừng cấp chất — 32.1 s · 29.98 mL · 24.8 °C · NaHCO3 0.00832 mg · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 30.0388 g · CO2 đã thoát 44.00 mg
10. So khối lượng đã cấp với số cân và lượng CO₂ thoát ra. CO₂ còn hòa tan vẫn nằm trong mẫu · Đối chiếu lượng khí sinh ra với mẫu còn lại. Khí hòa tan và khí thoát ra là hai phần khác nhau — 35.1 s · 29.98 mL · 24.8 °C · NaHCO3 0.00832 mg · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 30.0388 g · CO2 đã thoát 44.00 mg

**Dự kiến** Bột sủi bọt mạnh, dung dịch cảm giác mát lạnh hơn một chút do thu nhiệt nhẹ.

**Giải thích** Natri bicacbonat phản ứng 1:1 với axit, quá trình hòa tan và phân ly thu nhiệt.

## 33. Zn + HCl · zn_hcl

Tạo khí / khói · Zn(s) + 2HCl(aq) -> ZnCl2(aq) + H2(g)

**Lượt chạy** 47.6 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 19.00 s · Tiếp nhận Zn
- 19.00 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Zn — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn Zn · 0.0654 g — 21.3 s · 29.96 mL · 25.0 °C · Zn đã vào bình 95.5% · Zn 61.1 mg · H2 tự do đã sinh ≈ 0.0208 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.96 mL · 25.0 °C · Zn 62.1 mg · H2 tự do đã sinh ≈ 0.0503 mmol
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.96 mL · 25.1 °C · Zn 58.5 mg · H2 tự do đã sinh ≈ 0.105 mmol
8. Theo dõi sự hình thành H2 (khí) — 41.4 s · 29.96 mL · 25.9 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 47.3 s · 29.96 mL · 25.9 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Bọt khí không màu H2 thoát ra đều đặn từ bề mặt viên kẽm, viên kẽm mòn dần, dung dịch ấm lên.

**Giải thích** Kẽm đứng trước hiđro trong dãy điện hóa, khử ion H+ thành khí H2.

## 34. Mg + HCl · mg_hcl

Tạo khí / khói · Mg(s) + 2HCl(aq) -> MgCl2(aq) + H2(g)

**Lượt chạy** 39.0 s · 25.0–27.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 19.33 s · Tiếp nhận Mg
- 19.33 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Mg — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn Mg · 0.0243 g — 20.8 s · 29.96 mL · 25.1 °C · Mg đã vào bình 66.7% · Mg 14.9 mg · H2 tự do đã sinh ≈ 0.0556 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.9 s · 29.96 mL · 25.5 °C · Mg 20.1 mg · H2 tự do đã sinh ≈ 0.175 mmol
7. Mẫu ở nhiệt độ thường. Tiếp xúc Mg với axit loãng; lớp oxit và diện tích bề mặt ảnh hưởng tốc độ, không cần mồi cháy. — 27.0 s · 29.96 mL · 26.0 °C · Mg 15.9 mg · H2 tự do đã sinh ≈ 0.346 mmol
8. Theo dõi sự hình thành H2 (khí) — 32.8 s · 29.96 mL · 27.9 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 38.7 s · 29.96 mL · 27.8 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Dải magie mòn dần và sinh bọt H2 không màu; mức ấm lên phụ thuộc lượng phản ứng, nhiệt dung và thất thoát nhiệt.

**Giải thích** Mg khử H+ thành H2. Lượng khí, lượng kim loại còn lại và nhiệt được tính từ mức tiến triển theo chất giới hạn.

## 35. Fe + HCl · fe_hcl

Tạo khí / khói · Fe(s) + 2HCl(aq) -> FeCl2(aq) + H2(g)

**Lượt chạy** 59.7 s · 25.0–25.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận Fe
- 18.98 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Fe — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn Fe · 0.0558 g — 21.3 s · 29.96 mL · 25.0 °C · Fe đã vào bình 96.4% · Fe 53.2 mg · H2 tự do đã sinh ≈ 0.0111 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.96 mL · 25.0 °C · Fe 54.3 mg · H2 tự do đã sinh ≈ 0.0271 mmol
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.96 mL · 25.0 °C · Fe 52.6 mg · H2 tự do đã sinh ≈ 0.0578 mmol
8. Theo dõi sự hình thành H2 (khí) — 53.4 s · 29.96 mL · 25.5 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 59.4 s · 29.96 mL · 25.5 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Đinh sắt sủi bọt khí chậm rãi, dung dịch dần nhuốm màu xanh nhạt của ion Fe2+.

**Giải thích** Sắt có thế điện cực âm (-0.44V) phản ứng vừa phải với axit loãng.

## 36. Al + HCl · al_hcl

Tạo khí / khói · 2Al(s) + 6HCl(aq) -> 2AlCl3(aq) + 3H2(g)

**Lượt chạy** 54.8 s · 25.0–31.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 19.53 s · Tiếp nhận Al
- 22.52 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.9 mL — 8.9 s · 23.88 mL · 25.0 °C
3. Rót dung dịch HCl · 6.00 mL — 16.2 s · 29.88 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Al — 18.3 s · 29.88 mL · 25.0 °C
5. Chuyển chất rắn Al · 0.0540 g — 20.5 s · 29.88 mL · 25.0 °C · Al đã vào bình 50.0% · Al 27.0 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.7 s · 29.88 mL · 25.7 °C · Al 48.4 mg · H2 tự do đã sinh ≈ 0.307 mmol
7. Mẫu ở nhiệt độ thường. — 26.8 s · 29.88 mL · 30.7 °C · Al 7.40 mg · H2 tự do đã sinh ≈ 2.59 mmol
8. Theo dõi sự hình thành H2 (khí) — 48.6 s · 29.88 mL · 31.3 °C · H2 tự do đã sinh ≈ 3.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 54.5 s · 29.88 mL · 31.2 °C · H2 tự do đã sinh ≈ 3.00 mmol

**Dự kiến** Ban đầu phản ứng chậm do màng oxit Al2O3 bảo vệ; sau vài giây sủi bọt bùng nổ dữ dội và cốc rất nóng.

**Giải thích** Sau khi lớp màng Al2O3 bị phá hủy, kim loại Al tiếp xúc trực tiếp giải phóng năng lượng cực lớn.

## 37. Na2SO3 + HCl · na2so3_hcl

Tạo khí / khói · Na2SO3(aq) + 2HCl(aq) -> 2NaCl(aq) + H2O(l) + SO2(g)

**Cảnh báo trong bài** Khí SO2 có mùi hắc nồng nặc (mùi diêm sinh cháy), gây co thắt đường hô hấp.

**Lượt chạy** 35.6 s · 24.7–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2SO3
- 19.10 s · Tiếp nhận HCl
- 19.10 s · Bắt đầu sinh khí SO2

1. Phân biệt khí đầu vào với khí sản phẩm SO2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.9 mL — 8.9 s · 25.86 mL · 25.0 °C
3. Rót dung dịch Na2SO3 · 2.00 mL — 16.2 s · 27.86 mL · 25.0 °C
4. Theo dõi sự hình thành SO2 (khí) — 18.3 s · 27.86 mL · 25.0 °C
5. Rót dung dịch HCl · 2.00 mL — 21.3 s · 29.81 mL · 24.7 °C · HCl đã vào bình 97.4% · SO2 tự do đã sinh ≈ 0.795 mmol
6. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 23.5 s · 29.86 mL · 24.7 °C · SO2 tự do đã sinh ≈ 0.999 mmol
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.86 mL · 24.7 °C · SO2 tự do đã sinh ≈ 1.00 mmol
8. Theo dõi sự hình thành SO2 (khí) — 29.6 s · 29.86 mL · 24.7 °C · SO2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh SO2 với thời điểm nguồn khí giảm — 35.3 s · 29.86 mL · 24.7 °C · SO2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Sủi bọt sinh khí SO2 không màu, có mùi hắc nồng nặc của que diêm quẹt cháy.

**Giải thích** Axit sunfurơ H2SO3 kém bền phân hủy tức thì giải phóng khí SO2.

## 38. FeS + HCl · fes_hcl

Tạo khí / khói · FeS(s) + 2HCl(aq) -> FeCl2(aq) + H2S(g)

**Cảnh báo trong bài** Khí H2S cực kỳ độc, có mùi trứng thối nồng nặc. Cần thao tác trong tủ hút.

**Lượt chạy** 50.0 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 19.00 s · Tiếp nhận FeS
- 19.00 s · Bắt đầu sinh khí H2S

1. Phân biệt khí đầu vào với khí sản phẩm H2S trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Theo dõi sự hình thành H2S (khí) — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn FeS · 0.0879 g — 21.3 s · 29.96 mL · 25.0 °C · FeS đã vào bình 95.5% · FeS 66.2 mg · H2S tự do đã sinh ≈ 0.202 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.96 mL · 25.0 °C · FeS 46.1 mg · H2S tự do đã sinh ≈ 0.475 mmol
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.96 mL · 25.0 °C · FeS 19.9 mg · H2S tự do đã sinh ≈ 0.773 mmol
8. Theo dõi sự hình thành H2S (khí) — 43.9 s · 29.96 mL · 25.0 °C · H2S tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2S với thời điểm nguồn khí giảm — 49.7 s · 29.96 mL · 25.0 °C · H2S tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Hạt quặng FeS đen tan dần, sủi bọt khí H2S có mùi trứng thối nồng nặc.

**Giải thích** HCl hòa tan quặng sunfua kim loại giải phóng khí hiđro sunfua.

## 39. NH4Cl + NaOH · nh4cl_naoh

Tạo khí / khói · NH4Cl(aq) + NaOH(aq) -> NaCl(aq) + H2O(l) + NH3(g)

**Lượt chạy** 51.6 s · 24.8–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NH4Cl
- 19.10 s · Tiếp nhận NaOH
- 19.10 s · Bắt đầu sinh khí NH3

1. Xác định muối amoni và bazơ trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.0 mL — 8.9 s · 18.96 mL · 25.0 °C
3. Rót dung dịch NH4Cl · 10.0 mL — 16.2 s · 28.96 mL · 25.0 °C
4. Theo dõi lượng NH₃ sinh ra, không nhận biết bằng mùi — 18.3 s · 28.96 mL · 25.0 °C
5. Rót dung dịch NaOH · 1.00 mL — 21.3 s · 29.93 mL · 24.9 °C · NaOH đã vào bình 97.4% · NH3 tự do đã sinh ≈ 0.405 mmol
6. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 23.5 s · 29.96 mL · 24.8 °C · NH3 tự do đã sinh ≈ 0.837 mmol
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.96 mL · 24.8 °C · NH3 tự do đã sinh ≈ 0.984 mmol
8. Theo dõi sự hình thành NH3 (khí) — 45.3 s · 29.96 mL · 24.8 °C · NH3 tự do đã sinh ≈ 1.00 mmol
9. Phân biệt NH₃ hòa tan và phần thoát khỏi dung dịch — 51.3 s · 29.96 mL · 24.8 °C · NH3 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Dung dịch bốc mùi khai nồng nặc đặc trưng của amoniac, làm xanh giấy quỳ đỏ ẩm.

**Giải thích** Bazơ mạnh đẩy bazơ yếu NH3 dễ bay hơi ra khỏi muối amoni.

## 40. H2O2 · h2o2_mno2

Tạo khí / khói · 2H2O2(aq) -> 2H2O(l) + O2(g)

**Lượt chạy** 48.7 s · 25.0–26.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2O2
- 18.98 s · Tiếp nhận MnO2
- 18.98 s · Bắt đầu sinh khí O2

1. Trừ bì bình rỗng trên cân. Để khí thoát khỏi bình ảo · Kiểm tra khoảng trống của bình ảo trước khi phản ứng sinh khí — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.8 mL — 8.9 s · 29.77 mL · 25.0 °C
3. Rót dung dịch H2O2 · 0.204 mL — 16.2 s · 29.98 mL · 25.0 °C
4. Ghi lúc xúc tác tiếp xúc với dung dịch — 18.3 s · 29.98 mL · 25.0 °C
5. Chuyển chất rắn MnO2 · 0.000869 g — 21.3 s · 29.98 mL · 25.9 °C · MnO2 đã vào bình 96.4% · MnO2 0.838 mg · O2 tự do đã sinh ≈ 0.797 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.98 mL · 26.1 °C · MnO2 0.869 mg · O2 tự do đã sinh ≈ 0.951 mmol
7. Mẫu ở nhiệt độ thường. Xác nhận xúc tác MnO2. MnO2 xúc tác phân hủy ở nhiệt độ thường; nhiệt độ và diện tích xúc tác ảnh hưởng tốc độ. — 27.4 s · 29.98 mL · 26.2 °C · MnO2 0.869 mg · O2 tự do đã sinh ≈ 0.997 mmol
8. Theo dõi sự hình thành O2 (khí) — 42.6 s · 29.97 mL · 26.1 °C · MnO2 0.869 mg · O2 tự do đã sinh ≈ 1.00 mmol
9. Ghi độ giảm khối lượng liên quan đến O₂ thoát ra — 45.4 s · 29.97 mL · 26.1 °C · MnO2 0.869 mg · O2 tự do đã sinh ≈ 1.00 mmol · Cân 29.9668 g · O2 đã thoát 32.00 mg
10. Đối chiếu MnO₂ còn trong bình với lượng O₂ đã thoát · Phân biệt khí sinh ra với thể tích bọt. Xúc tác không phải khí sản phẩm — 48.4 s · 29.97 mL · 26.1 °C · MnO2 0.869 mg · O2 tự do đã sinh ≈ 1.00 mmol · Cân 29.9662 g · O2 đã thoát 32.00 mg

**Dự kiến** Sủi bọt mãnh liệt sinh khí oxi duy trì sự cháy, tỏa nhiệt ấm, bột đen MnO2 đóng vai trò xúc tác không bị tiêu hao.

**Giải thích** MnO2 hạ thấp năng lượng hoạt hóa của phản ứng phân hủy hiđro peoxit.

## 41. Cu + HNO3 · cu_hno3_conc

Tạo khí / khói · Cu(s) + 4HNO3(conc) -> Cu(NO3)2(aq) + 2NO2(g) + 2H2O(l)

**Cảnh báo trong bài** Khí NO2 màu nâu đỏ cực kỳ độc, mùi hắc gắt gây bỏng phổi. Bắt buộc làm trong tủ hút!

**Lượt chạy** 33.9 s · 25.0–44.3 °C.

- 4.47 s · Tiếp nhận HNO3 (conc)
- 11.73 s · Tiếp nhận Cu
- 11.73 s · Bắt đầu sinh khí NO2

1. Chỉ quan sát mô hình kín. Phân biệt nồng độ axit ghi trên nhãn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch HNO3 (conc) · 5.91 mL — 8.9 s · 5.91 mL · 25.0 °C
3. Theo dõi bề mặt kim loại và sản phẩm khí trong mô hình — 10.9 s · 5.91 mL · 25.0 °C
4. Chuyển chất rắn Cu · 0.635 g — 13.7 s · 5.91 mL · 31.7 °C · Cu đã vào bình 83.3% · Cu 316 mg · NO2 tự do đã sinh ≈ 6.72 mmol
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 15.9 s · 5.91 mL · 40.7 °C · Cu 134 mg · NO2 tự do đã sinh ≈ 15.8 mmol
6. Mẫu ở nhiệt độ thường. Đồng phản ứng với HNO3 đặc khi tiếp xúc; không cần bật đèn để bắt đầu. — 20.0 s · 5.91 mL · 44.1 °C · Cu 16.4 mg · NO2 tự do đã sinh ≈ 19.5 mmol
7. Theo dõi sự hình thành NO2 (khí) — 27.8 s · 5.91 mL · 43.8 °C · NO2 tự do đã sinh ≈ 20.0 mmol
8. Xác định khí theo phương trình của bài. Không dùng màu khí để suy ra toàn bộ thành phần — 33.6 s · 5.91 mL · 43.3 °C · NO2 tự do đã sinh ≈ 20.0 mmol

**Dự kiến** Dung dịch sủi bọt dữ dội và chuyển dần sang màu xanh lam đậm; luồng khí màu nâu đỏ đặc quánh cuộn tràn qua miệng bình.

**Giải thích** Đồng bị axit nitric đặc oxi hóa mạnh sinh ion Cu2+ màu xanh và khí nitơ đioxit NO2 màu nâu đỏ nặng hơn không khí.

## 42. Cu + HNO3 · cu_hno3_dil

Tạo khí / khói · 3Cu(s) + 8HNO3(dil) -> 3Cu(NO3)2(aq) + 2NO(g) + 4H2O(l)

**Lượt chạy** 52.3 s · 25.0–27.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HNO3 (dil)
- 19.03 s · Tiếp nhận Cu
- 19.03 s · Bắt đầu sinh khí NO

1. Chỉ quan sát mô hình kín. Phân biệt nồng độ axit ghi trên nhãn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.7 mL — 8.9 s · 25.72 mL · 25.0 °C
3. Rót dung dịch HNO3 (dil) · 4.00 mL — 16.2 s · 29.72 mL · 25.0 °C
4. Theo dõi bề mặt kim loại và sản phẩm khí trong mô hình — 18.3 s · 29.72 mL · 25.0 °C
5. Chuyển chất rắn Cu · 0.191 g — 21.0 s · 29.72 mL · 25.3 °C · Cu đã vào bình 83.3% · Cu 131 mg · NO tự do đã sinh ≈ 0.288 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.2 s · 29.72 mL · 25.9 °C · Cu 110 mg · NO tự do đã sinh ≈ 0.843 mmol
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.72 mL · 26.6 °C · Cu 53.7 mg · NO tự do đã sinh ≈ 1.44 mmol
8. Theo dõi sự hình thành NO (khí) — 46.1 s · 29.72 mL · 27.1 °C · NO tự do đã sinh ≈ 2.00 mmol
9. Xác định khí theo phương trình của bài. Không dùng màu khí để suy ra toàn bộ thành phần — 52.0 s · 29.72 mL · 27.1 °C · NO tự do đã sinh ≈ 2.00 mmol

**Dự kiến** Khí thoát ra trong lòng chất lỏng không màu, nhưng khi lên đến miệng bình tiếp xúc không khí lập tức hóa nâu đỏ.

**Giải thích** Khí NO không màu tự phát kết hợp với oxi không khí (2NO + O2 -> 2NO2) tạo NO2 màu nâu đỏ.

## 43. Fe + CuSO4 · fe_cuso4

Tạo kim loại · Fe(s) + CuSO4(aq) -> FeSO4(aq) + Cu(s)

**Dạng ion** Fe(s) + Cu(2+)(aq) -> Fe(2+)(aq) + Cu(s)

**Lượt chạy** 47.4 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 18.98 s · Tiếp nhận Fe
- 18.98 s · Xuất hiện đồng đỏ trên bề mặt sắt · 0.00629 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Fe trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.90 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 2.00 mL — 16.2 s · 29.90 mL · 25.0 °C
4. Quan sát vị trí Cu bám trên Fe — 18.3 s · 29.90 mL · 25.0 °C
5. Chuyển chất rắn Fe · 0.0558 g — 21.3 s · 29.90 mL · 25.1 °C · Fe đã vào bình 96.4% · Fe 44.5 mg · Cu 10.6 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.90 mL · 25.3 °C · Fe 33.1 mg · Cu 25.9 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.90 mL · 25.6 °C · Fe 16.8 mg · Cu 44.4 mg
8. Tìm dấu hiệu tạo đồng đỏ trên bề mặt sắt — 41.4 s · 29.89 mL · 25.8 °C · Cu 63.5 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 44.1 s · 29.89 mL · 25.8 °C · Cu 63.5 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Cu mới bám với màu của dung dịch còn lại — 47.1 s · 29.89 mL · 25.8 °C · Cu 63.5 mg

**Dự kiến** Phần đinh sắt ngập trong dung dịch được phủ một lớp mạ đồng mịn màu đỏ hồng/đỏ gạch satin bám khít (vi tinh thể <1 µm), màu xanh lam của dung dịch nhạt dần chuyển sang xanh lục rất nhạt.

**Giải thích** Chênh lệch thế điện cực vừa phải (ΔE° = +0.78 V) và ion SO₄²⁻ không gây ăn mòn lỗ cục bộ giúp nguyên tử Cu có thời gian sắp xếp thành lớp mạ đồng đều bám sát bề mặt Fe.

## 44. Zn + CuSO4 · zn_cuso4

Tạo kim loại · Zn(s) + CuSO4(aq) -> ZnSO4(aq) + Cu(s)

**Dạng ion** Zn(s) + Cu(2+)(aq) -> Zn(2+)(aq) + Cu(s)

**Lượt chạy** 45.1 s · 25.0–26.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.00 s · Tiếp nhận Zn
- 19.00 s · Xuất hiện Cu · 0.0149 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Zn trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.90 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 2.00 mL — 16.2 s · 29.90 mL · 25.0 °C
4. Quan sát vị trí Cu bám trên Zn — 18.3 s · 29.90 mL · 25.0 °C
5. Chuyển chất rắn Zn · 0.0654 g — 21.3 s · 29.90 mL · 25.3 °C · Zn đã vào bình 95.5% · Zn 44.0 mg · Cu 17.9 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.90 mL · 25.8 °C · Zn 25.0 mg · Cu 39.2 mg
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.90 mL · 26.2 °C · Zn 7.10 mg · Cu 56.6 mg
8. Theo dõi sự hình thành Cu (rắn) — 38.9 s · 29.89 mL · 26.2 °C · Cu 63.5 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 41.8 s · 29.89 mL · 26.2 °C · Cu 63.5 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Cu mới bám với màu của dung dịch còn lại — 44.8 s · 29.89 mL · 26.2 °C · Cu 63.5 mg

**Dự kiến** Kẽm tan nhanh, bề mặt lập tức sẫm đen rồi phủ lớp đồng rêu xốp (spongy moss) màu nâu đen bẫy ánh sáng dễ bong; dung dịch xanh lam nhạt dần thành không màu.

**Giải thích** Kẽm có thế điện cực chuẩn rất âm (-0.76 V) so với Cu (+0.34 V, ΔE° = 1.10 V): tốc độ tạo mầm quá nhanh tạo cấu trúc xốp siêu nhỏ hấp thụ ánh sáng nên có màu nâu đen thay vì đỏ hồng mịn như trên sắt.

## 45. Cu + AgNO3 · cu_agno3

Tạo kim loại · Cu(s) + 2AgNO3(aq) -> Cu(NO3)2(aq) + 2Ag(s)

**Dạng ion** Cu(s) + 2Ag+(aq) -> Cu(2+)(aq) + 2Ag(s)

**Lượt chạy** 48.7 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.05 s · Tiếp nhận Cu
- 19.05 s · Xuất hiện tinh thể bạc trên bề mặt đồng · 0.0448 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Cu trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.60 mL — 8.9 s · 9.60 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 29.60 mL · 25.0 °C
4. Quan sát vị trí Ag bám trên Cu — 18.3 s · 29.60 mL · 25.0 °C
5. Chuyển chất rắn Cu · 0.0635 g — 21.0 s · 29.60 mL · 25.1 °C · Cu đã vào bình 83.3% · Cu 45.1 mg · Ag 26.6 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.2 s · 29.60 mL · 25.3 °C · Cu 39.9 mg · Ag 80.2 mg
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.60 mL · 25.6 °C · Cu 21.7 mg · Ag 142 mg
8. Tìm dấu hiệu tạo tinh thể bạc trên bề mặt đồng — 42.6 s · 29.60 mL · 25.9 °C · Ag 216 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 45.4 s · 29.60 mL · 25.9 °C · Ag 216 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Ag mới bám với màu của dung dịch còn lại — 48.4 s · 29.60 mL · 25.9 °C · Ag 216 mg

**Dự kiến** Cành cây bạc lấp lánh (dendrite) mọc tủa gai trên dây đồng, dung dịch từ không màu dần chuyển sang màu xanh lam ngọc.

**Giải thích** Đồng khử Ag+ thành các tinh thể bạc hình nhánh cây; ion Cu2+ sinh ra làm dung dịch hóa xanh.

## 46. KMnO4 + H2C2O4 + H2SO4 · kmno4_oxalic

Tạo khí / khói · 2KMnO4(aq) + 5H2C2O4(aq) + 3H2SO4(aq) -> K2SO4(aq) + 2MnSO4(aq) + 10CO2(g) + 8H2O(l)

**Lượt chạy** 45.1 s · 25.0–34.3 °C.

- 4.47 s · Tiếp nhận H2C2O4
- 11.78 s · Tiếp nhận H2SO4
- 19.10 s · Tiếp nhận KMnO4
- 21.10 s · Bắt đầu sinh khí CO2

1. Xác định màu của permanganat và môi trường phản ứng trong bài — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2C2O4 · 15.9 mL — 8.9 s · 15.86 mL · 25.0 °C
3. Rót dung dịch H2SO4 · 1.12 mL — 16.2 s · 16.99 mL · 25.0 °C
4. Quan sát màu tím tại vùng tiếp xúc rồi đối chiếu với toàn mẫu — 18.3 s · 16.99 mL · 25.0 °C
5. Rót dung dịch KMnO4 · 12.7 mL — 21.3 s · 29.32 mL · 25.1 °C · KMnO4 đã vào bình 97.4% · CO2 tự do đã sinh ≈ 0.0890 mmol
6. Ngừng thêm KMnO4 và quan sát mẫu sau khi trộn — 23.5 s · 29.65 mL · 26.1 °C · CO2 tự do đã sinh ≈ 1.17 mmol
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.65 mL · 27.6 °C · CO2 tự do đã sinh ≈ 2.83 mmol
8. Theo dõi sự hình thành CO2 (khí) — 38.8 s · 29.65 mL · 34.2 °C · CO2 tự do đã sinh ≈ 10.0 mmol
9. Kiểm tra lượng permanganat còn lại trước khi kết luận chất nào dư — 44.8 s · 29.65 mL · 34.1 °C · CO2 tự do đã sinh ≈ 10.0 mmol

**Dự kiến** Màu tím đậm của KMnO4 thoạt đầu mất rất chậm (giai đoạn cảm ứng), sau đó bỗng nhiên mất màu rất nhanh thành dung dịch không màu kèm bọt khí CO2.

**Giải thích** Phản ứng tự xúc tác: ion Mn2+ sinh ra hoạt động như một chất xúc tác cực mạnh thúc đẩy phản ứng.

## 47. K2Cr2O7 + FeSO4 + H2SO4 · k2cr2o7_feso4

Biến đổi khác · K2Cr2O7(aq) + 6FeSO4(aq) + 7H2SO4(aq) -> K2SO4(aq) + Cr2(SO4)3(aq) + 3Fe2(SO4)3(aq) + 7H2O(l)

**Lượt chạy** 49.4 s · 25.0–29.8 °C.

- 4.47 s · Tiếp nhận FeSO4
- 11.78 s · Tiếp nhận H2SO4
- 19.15 s · Tiếp nhận K2Cr2O7
- 19.27 s · Mốc 1 µmol · Cr2(SO4)3 tạo thành 0,00101 mmol
- 19.65 s · Sau giọt 1 K2Cr2O7 khoảng 0,5 s · K2Cr2O7 trong bình 0,00488 mmol · Cr2(SO4)3 tạo thành 0,00326 mmol
- 20.25 s · Sau giọt 2 K2Cr2O7 khoảng 0,5 s · K2Cr2O7 trong bình 0,00757 mmol · Cr2(SO4)3 tạo thành 0,00871 mmol
- 20.85 s · Sau giọt 3 K2Cr2O7 khoảng 0,5 s · K2Cr2O7 trong bình 0,00905 mmol · Cr2(SO4)3 tạo thành 0,0154 mmol
- 21.45 s · Sau giọt 4 K2Cr2O7 khoảng 0,5 s · K2Cr2O7 trong bình 0,00971 mmol · Cr2(SO4)3 tạo thành 0,0229 mmol
- 25.87 s · Tiếp nhận K2Cr2O7
- 27.85 s · Đạt ít nhất một nửa lượng theo tỉ lượng · K2Cr2O7 trong bình 0,418 mmol · Cr2(SO4)3 tạo thành 0,506 mmol
- 41.37 s · Kết quả mô hình · K2Cr2O7 trong bình <0,001 mmol · Cr2(SO4)3 tạo thành 1 mmol

1. Đối chiếu mẫu và môi trường axit trước khi đưa chất oxi hóa vào — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch FeSO4 · 18.4 mL — 8.9 s · 18.44 mL · 25.0 °C
3. Rót dung dịch H2SO4 · 4.48 mL — 16.2 s · 22.91 mL · 25.0 °C
4. Theo dõi sự mất màu của từng phần chất oxi hóa — 18.3 s · 22.91 mL · 25.0 °C
5. Nhỏ bằng pipet K2Cr2O7 · 0.200 mL — 20.8 s · 23.06 mL · 25.1 °C · K2Cr2O7 đã vào bình 75.0%
6. Dừng cấp K2Cr2O7 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 22.9 s · 23.11 mL · 25.2 °C
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2Cr2O7 — 25.0 s · 23.11 mL · 25.2 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2Cr2O7 · 5.94 mL — 28.0 s · 28.90 mL · 27.8 °C · K2Cr2O7 đã vào bình 97.4%
9. Ngừng thêm K2Cr2O7 và quan sát mẫu sau khi trộn — 30.3 s · 29.05 mL · 29.6 °C
10. Mẫu ở nhiệt độ thường. — 34.3 s · 29.05 mL · 29.8 °C
11. Theo dõi màu da cam giảm khi Cr(VI) chuyển thành Cr(III) — 43.3 s · 29.05 mL · 29.7 °C
12. Phân biệt màu thoáng qua với lượng thuốc thử dư bền sau khi trộn — 49.1 s · 29.05 mL · 29.6 °C

**Dự kiến** Dung dịch màu da cam rực rỡ của đicromat chuyển nhanh chóng sang màu xanh lục thẫm của ion Cr3+.

**Giải thích** Crom(VI) bị ion sắt(II) khử xuống crom(III) trong môi trường axit.

## 48. FeCl3 + KI · fecl3_ki

Biến đổi khác · 2FeCl3(aq) + 2KI(aq) -> 2FeCl2(aq) + 2KCl(aq) + I2(aq)

**Lượt chạy** 66.0 s · 24.7–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl3
- 19.10 s · Tiếp nhận KI
- 19.30 s · Mốc 1 µmol · I2 tạo thành 0,00124 mmol
- 21.25 s · Đạt ít nhất một nửa lượng theo tỉ lượng · FeCl3 trong bình 0,991 mmol · I2 tạo thành 0,505 mmol
- 57.97 s · Kết quả mô hình · FeCl3 trong bình <0,001 mmol · I2 tạo thành 1 mmol

1. Ghi màu dung dịch ban đầu trong mô hình kín — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 5.20 mL — 8.9 s · 5.20 mL · 25.0 °C
3. Rót dung dịch FeCl3 · 20.0 mL — 16.2 s · 25.20 mL · 25.0 °C
4. Đối chiếu màu ở vùng tiếp xúc với màu sau khi trộn đều — 18.3 s · 25.20 mL · 25.0 °C
5. Rót dung dịch KI · 4.00 mL — 21.3 s · 29.09 mL · 24.8 °C · KI đã vào bình 97.4%
6. Ngừng thêm KI và quan sát mẫu sau khi trộn — 23.5 s · 29.20 mL · 24.7 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.20 mL · 24.7 °C
8. Đối chiếu sự hình thành iốt với lượng Fe(III) còn lại — 59.8 s · 29.20 mL · 24.7 °C
9. Xác định cặp halogen và ion halogenua đã chuyển hóa theo phương trình — 65.7 s · 29.20 mL · 24.7 °C

**Dự kiến** Dung dịch màu vàng nâu nhạt nhanh chóng sẫm lại thành màu nâu đen của iot tự do tan trong KI (ion I3-).

**Giải thích** Fe3+ oxi hóa I- thành I2 tự do.

## 49. Cl2 + KBr · cl2_kbr

Biến đổi khác · Cl2(aq) + 2KBr(aq) -> 2KCl(aq) + Br2(aq)

**Lượt chạy** 42.4 s · 24.9–25.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận KBr
- 19.15 s · Tiếp nhận Cl2
- 19.22 s · Mốc 1 µmol · Br2 tạo thành 0,0011 mmol
- 19.65 s · Sau giọt 1 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · Br2 tạo thành 0,00243 mmol
- 20.25 s · Sau giọt 2 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · Br2 tạo thành 0,00493 mmol
- 20.85 s · Sau giọt 3 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · Br2 tạo thành 0,00743 mmol
- 21.45 s · Sau giọt 4 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · Br2 tạo thành 0,00994 mmol
- 25.87 s · Tiếp nhận Cl2
- 27.20 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cl2 trong bình 0,083 mmol · Br2 tạo thành 0,506 mmol
- 34.35 s · Kết quả mô hình · Cl2 trong bình <0,001 mmol · Br2 tạo thành 1 mmol

1. Ghi màu dung dịch ban đầu trong mô hình kín — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 5.84 mL — 8.9 s · 5.84 mL · 25.0 °C
3. Rót dung dịch KBr · 4.00 mL — 16.2 s · 9.84 mL · 25.0 °C
4. Đối chiếu màu ở vùng tiếp xúc với màu sau khi trộn đều — 18.3 s · 9.84 mL · 24.9 °C
5. Nhỏ bằng pipet Cl2 · 0.200 mL — 20.8 s · 9.99 mL · 24.9 °C · Cl2 đã vào bình 75.0%
6. Dừng cấp Cl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 22.9 s · 10.04 mL · 25.0 °C
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Cl2 — 25.0 s · 10.04 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Cl2 · 19.8 mL — 28.0 s · 29.33 mL · 25.4 °C · Cl2 đã vào bình 97.4%
9. Ngừng thêm Cl2 và quan sát mẫu sau khi trộn — 30.3 s · 29.84 mL · 25.4 °C
10. Mẫu ở nhiệt độ thường. — 34.3 s · 29.84 mL · 25.4 °C
11. Quan sát màu da cam của brom khi bromua bị oxi hóa — 36.3 s · 29.84 mL · 25.4 °C
12. Xác định cặp halogen và ion halogenua đã chuyển hóa theo phương trình — 42.1 s · 29.84 mL · 25.4 °C

**Dự kiến** Dung dịch không màu lập tức chuyển sang màu vàng cam rồi đỏ nâu của brom lỏng tan.

**Giải thích** Clo có tính oxi hóa mạnh hơn brom, đẩy brom ra khỏi dung dịch muối bromua.

## 50. KIO3 + NaHSO3 · iodine_clock

Biến đổi khác · IO3-(aq) + 3HSO3-(aq) -> I-(aq) + 3SO4(2-)(aq) + 3H+(aq); IO3-(aq) + 5I-(aq) + 6H+(aq) -> 3I2(aq) + 3H2O(l); I2(aq) + HSO3-(aq) + H2O(l) -> 2I-(aq) + SO4(2-)(aq) + 3H+(aq)

**Lượt chạy** 234.5 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận NaHSO3
- 11.83 s · Tiếp nhận Starch
- 17.95 s · Tiếp nhận KIO3
- 20.07 s · Mẫu chuyển xanh đen sau 2.12 s kể từ lúc iodat tiếp xúc bisulfit.

1. Đặt bình trên nền trắng và đưa đồng hồ về 0 · Chuẩn bị cùng nền quan sát, xác định lúc bắt đầu theo dõi — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch NaHSO3 · 17.6 mL — 8.9 s · 17.55 mL · 25.0 °C
3. Nhỏ bằng pipet Starch · 0.117 mL — 14.9 s · 17.67 mL · 25.0 °C
4. Lấy thời điểm chất cuối chạm mẫu làm mốc — 17.1 s · 17.67 mL · 25.0 °C
5. Rót dung dịch KIO3 · 11.7 mL — 20.1 s · 29.11 mL · 25.0 °C · KIO3 đã vào bình 97.4%
6. Ngừng thêm KIO3 và quan sát mẫu sau khi trộn — 22.4 s · 29.41 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 26.4 s · 29.41 mL · 25.0 °C
8. Đo từ lúc iodat tiếp xúc bisulfit đến khi mẫu xanh đen — 228.4 s · 29.41 mL · 25.0 °C
9. Đọc mốc xanh đen đầu tiên kể từ khi iodat chạm mẫu — 231.2 s · 29.41 mL · 25.0 °C · Xanh đen · 2.12 s
10. Phân biệt thời gian cảm ứng với thời gian phản ứng tiếp tục sau đổi màu · Phân biệt thời gian chờ với thời gian mẫu đổi màu hoặc đục lên — 234.2 s · 29.41 mL · 25.0 °C · Xanh đen · 2.12 s

**Dự kiến** Iodat, iodua và sulfite biến đổi ngay trong khoảng còn trong. Iốt tích tụ khi chất khử cạn; có tinh bột thì xanh đen, thiếu tinh bột thì nâu. Thời điểm đổi màu phụ thuộc nồng độ và pH, không phải một độ trễ cố định.

**Giải thích** Ba bước redox dùng lượng chất hữu hạn, cân bằng axit–bazơ và I2/I3−. Hằng số tốc độ tham chiếu 25 °C theo Liu–Taylor (2022); chưa hiệu chỉnh nhiệt độ, trao đổi oxy hoặc sức chứa liên kết của tinh bột.

## 51. FeCl3 + KSCN · fecl3_kscn

Biến đổi khác · FeCl3(aq) + KSCN(aq) <-> [Fe(SCN)]Cl2(aq) + KCl(aq)

**Dạng ion** Fe(3+)(aq) + SCN-(aq) <-> [Fe(SCN)](2+)(aq)

**Lượt chạy** 42.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl3
- 19.15 s · Tiếp nhận KSCN
- 19.65 s · Giọt 1 (+0,5 s) · [FeSCN]²⁺ ≈ 0.032 mmol/L
- 20.25 s · Giọt 2 (+0,5 s) · [FeSCN]²⁺ ≈ 0.062 mmol/L
- 20.85 s · Giọt 3 (+0,5 s) · [FeSCN]²⁺ ≈ 0.091 mmol/L
- 21.45 s · Giọt 4 (+0,5 s) · [FeSCN]²⁺ ≈ 0.120 mmol/L
- 25.87 s · Tiếp nhận KSCN
- 28.77 s · Sau phần KSCN còn lại (+0,5 s) · [FeSCN]²⁺ ≈ 0.270 mmol/L

1. Đối chiếu màu mẫu ban đầu dưới cùng nguồn sáng — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.0 mL — 8.9 s · 28.97 mL · 25.0 °C
3. Rót dung dịch FeCl3 · 0.500 mL — 16.2 s · 29.47 mL · 25.0 °C
4. Quan sát sự thay đổi màu khi cân bằng tạo phức dịch chuyển — 18.3 s · 29.47 mL · 25.0 °C
5. Nhỏ bằng pipet KSCN · 0.200 mL — 20.8 s · 29.62 mL · 25.0 °C · KSCN đã vào bình 75.0%
6. Dừng cấp KSCN · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 22.9 s · 29.67 mL · 25.0 °C
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KSCN — 25.0 s · 29.67 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KSCN · 0.300 mL — 28.0 s · 29.96 mL · 25.0 °C · KSCN đã vào bình 97.4%
9. Ngừng thêm KSCN và quan sát mẫu sau khi trộn — 30.3 s · 29.97 mL · 25.0 °C
10. Mẫu ở nhiệt độ thường. — 34.3 s · 29.97 mL · 25.0 °C
11. So sánh màu dung dịch FeCl₃ với màu sau từng lần thêm SCN⁻ — 36.3 s · 29.97 mL · 25.0 °C
12. Phân biệt sự thay đổi nồng độ phức với hiện tượng pha loãng — 42.1 s · 29.97 mL · 25.0 °C

**Dự kiến** Sau khi thêm KSCN, dung dịch chuyển từ vàng nhạt sang đỏ. So sánh độ đậm màu sau từng giọt.

**Giải thích** Fe³⁺ kết hợp thuận nghịch với SCN⁻. Mô hình chỉ xét phức 1∶1 ở 25 °C. Độ đậm màu phụ thuộc nồng độ phức trong dung dịch.

## 52. CuSO4 + NH3 · cuso4_nh3

Biến đổi khác · CuSO4(aq) + 4NH3(aq) ⇌ [Cu(NH3)4]SO4(aq)

**Dạng ion** Cu(2+)(aq) + 4NH3(aq) ⇌ [Cu(NH3)4](2+)(aq)

**Lượt chạy** 40.4 s · 25.0–25.5 °C.

- 4.47 s · Tiếp nhận CuSO4
- 11.83 s · Tiếp nhận NH3
- 11.85 s · Xuất hiện Cu(OH)₂ xanh nhạt · 0.413 mg pha rắn
- 18.55 s · Tiếp nhận NH3
- 26.30 s · Keo tan, dung dịch phức đồng(II) xanh đậm.

1. So màu dung dịch đồng(II) với mẫu sau khi thêm ít amoniac — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch CuSO4 · 1.91 mL — 8.9 s · 1.91 mL · 25.0 °C
3. Tìm keo xanh nhạt trước khi thêm tiếp NH₃ — 10.9 s · 1.91 mL · 25.0 °C
4. Nhỏ bằng pipet NH3 · 0.200 mL — 13.5 s · 2.06 mL · 25.1 °C · NH3 đã vào bình 75.0% · Cu(OH)2 11.6 mg
5. Dừng cấp NH3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 15.6 s · 2.11 mL · 25.2 °C · Cu(OH)2 19.9 mg
6. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NH3 — 17.7 s · 2.11 mL · 25.2 °C · Cu(OH)2 19.9 mg
7. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NH3 · 28.4 mL — 20.7 s · 29.74 mL · 25.3 °C · NH3 đã vào bình 97.4% · Cu(OH)2 1.57 mg
8. Ngừng thêm NH3 và quan sát mẫu sau khi trộn — 22.9 s · 30.48 mL · 25.3 °C · Cu(OH)2 0.0318 mg
9. Mẫu ở nhiệt độ thường. — 27.0 s · 30.48 mL · 25.3 °C
10. So sánh lượng keo trước và sau khi thêm NH₃ dư — 34.3 s · 30.48 mL · 25.3 °C
11. So lượng keo còn lại với màu phức đồng(II) trong dung dịch — 40.1 s · 30.48 mL · 25.3 °C

**Dự kiến** NH3 mới thêm có thể tạo keo Cu(OH)2 xanh nhạt. Thêm đủ NH3 làm tăng lượng phức xanh đậm và có thể hòa tan hết keo; lượng còn lại phụ thuộc nồng độ, pH và nhiệt độ.

**Giải thích** Bộ giải xét NH3/NH4+, phức Cu(II) có 1–4 NH3 và các phức chứa cả NH3/OH−, thủy phân, sulfate và độ tan Cu(OH)2. Phương trình tetraammine là một cân bằng trong hệ, không bảo đảm chuyển hóa hoàn toàn ở tỉ lệ 4:1.

## 53. K2Cr2O7 + NaOH · k2cr2o7_naoh

Biến đổi khác · K2Cr2O7(aq) + 2NaOH(aq) <-> K2CrO4(aq) + Na2CrO4(aq) + H2O(l)

**Dạng ion** Cr2O7(2-)(orange) + 2OH-(aq) <-> 2CrO4(2-)(yellow) + H2O(l)

**Lượt chạy** 37.0 s · 25.0–25.6 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận K2Cr2O7
- 19.10 s · Tiếp nhận NaOH
- 27.60 s · Mốc 1 µmol · K2CrO4 tạo thành 0,109 mmol
- 27.70 s · Đạt ít nhất một nửa lượng theo tỉ lượng · K2Cr2O7 trong bình 0,445 mmol · K2CrO4 tạo thành 0,555 mmol
- 28.92 s · Kết quả mô hình · K2Cr2O7 trong bình 0 mmol · K2CrO4 tạo thành 1 mmol

1. Mẫu crom(VI) chỉ dùng trong mô phỏng. Ghi màu trước khi đổi môi trường — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.72 mL · 25.0 °C
3. Rót dung dịch K2Cr2O7 · 10.0 mL — 16.2 s · 27.72 mL · 25.0 °C
4. Theo dõi chiều đổi màu khi thêm axit hoặc bazơ — 18.3 s · 27.72 mL · 25.0 °C
5. Rót dung dịch NaOH · 2.00 mL — 21.3 s · 29.67 mL · 25.0 °C · NaOH đã vào bình 97.4%
6. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 23.5 s · 29.72 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.72 mL · 25.0 °C
8. So sánh màu da cam và màu vàng khi thêm kiềm — 30.8 s · 29.72 mL · 25.6 °C
9. Phân biệt màu vàng của cromat với màu da cam của đicromat. Số oxi hóa của crom không đổi — 36.7 s · 29.72 mL · 25.6 °C

**Dự kiến** Dung dịch màu cam rực rỡ của ion đicromat lập tức chuyển sang màu vàng tươi chanh của ion cromat.

**Giải thích** Môi trường kiềm làm dịch chuyển cân bằng theo nguyên lý Le Chatelier từ Cr2O7(2-) sang CrO4(2-).

## 54. K2CrO4 + H2SO4 · k2cro4_h2so4

Biến đổi khác · 2K2CrO4(aq) + H2SO4(aq) <-> K2Cr2O7(aq) + K2SO4(aq) + H2O(l)

**Dạng ion** 2CrO4(2-)(yellow) + 2H+(aq) <-> Cr2O7(2-)(orange) + H2O(l)

**Lượt chạy** 35.6 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận K2CrO4
- 19.10 s · Tiếp nhận H2SO4
- 19.20 s · Mốc 1 µmol · K2Cr2O7 tạo thành 0,00135 mmol
- 20.43 s · Đạt ít nhất một nửa lượng theo tỉ lượng · K2CrO4 trong bình 0,998 mmol · K2Cr2O7 tạo thành 0,501 mmol
- 27.58 s · Kết quả mô hình · K2CrO4 trong bình <0,001 mmol · K2Cr2O7 tạo thành 1 mmol

1. Mẫu crom(VI) chỉ dùng trong mô phỏng. Ghi màu trước khi đổi môi trường — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 18.6 mL — 8.9 s · 18.64 mL · 25.0 °C
3. Rót dung dịch K2CrO4 · 10.0 mL — 16.2 s · 28.64 mL · 25.0 °C
4. Theo dõi chiều đổi màu khi thêm axit hoặc bazơ — 18.3 s · 28.64 mL · 25.0 °C
5. Rót dung dịch H2SO4 · 1.00 mL — 21.3 s · 29.61 mL · 25.1 °C · H2SO4 đã vào bình 97.4%
6. Ngừng thêm H2SO4 và quan sát mẫu sau khi trộn — 23.5 s · 29.64 mL · 25.1 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.64 mL · 25.1 °C
8. Theo dõi sự chuyển từ vàng sang da cam khi axit hóa — 29.6 s · 29.64 mL · 25.1 °C
9. Phân biệt màu vàng của cromat với màu da cam của đicromat. Số oxi hóa của crom không đổi — 35.3 s · 29.64 mL · 25.1 °C

**Dự kiến** Dung dịch màu vàng chanh lập tức đổi ngược lại thành màu da cam rực rỡ.

**Giải thích** Tăng nồng độ ion H+ làm dịch chuyển cân bằng tái tạo ion đicromat Cr2O7(2-).

## 55. Al(OH)3 + NaOH · aloh3_naoh

Biến đổi khác · Al(OH)3(s) + NaOH(aq) -> Na[Al(OH)4](aq)

**Dạng ion** Al(OH)3(s) + OH-(aq) -> [Al(OH)4]-(aq)

**Lượt chạy** 50.8 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận NaOH
- 18.43 s · Tiếp nhận Al(OH)3
- 18.43 s · Al(OH)3 trong bình 0,00354 mmol (0,276 mg rắn)
- 18.68 s · Mốc 1 µmol · Na[Al(OH)4] tạo thành 0,00107 mmol
- 20.90 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Al(OH)3 trong bình 0,0499 mmol (3,89 mg rắn) · Na[Al(OH)4] tạo thành 0,0501 mmol
- 42.78 s · Kết quả mô hình · Al(OH)3 trong bình 0 mmol (0 mg rắn) · Na[Al(OH)4] tạo thành 0,1 mmol

1. Đối chiếu lượng kiềm với lượng nhôm trong mẫu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.8 mL — 8.9 s · 29.79 mL · 25.0 °C
3. Nhỏ bằng pipet NaOH · 0.200 mL — 15.7 s · 29.99 mL · 25.0 °C
4. Quan sát phần keo trắng trước khi xét tác dụng của kiềm dư — 17.7 s · 29.99 mL · 25.0 °C
5. Chuyển chất rắn Al(OH)3 · 0.00780 g — 20.7 s · 29.99 mL · 25.0 °C · Al(OH)3 đã vào bình 96.4% · Al(OH)3 4.09 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.7 s · 29.99 mL · 25.0 °C · Al(OH)3 1.34 mg
7. Mẫu ở nhiệt độ thường. — 26.8 s · 29.99 mL · 25.0 °C · Al(OH)3 0.128 mg
8. Theo dõi keo trắng tan trong kiềm và lượng aluminat tạo thành — 44.6 s · 29.99 mL · 25.0 °C
9. Đối chiếu lượng Al(OH)₃ còn lại với lượng aluminat tan. Độ trong không cho biết nồng độ — 50.5 s · 29.99 mL · 25.0 °C

**Dự kiến** Keo trắng giảm khi thêm kiềm; chỉ trong hoàn toàn nếu lượng rắn đã hòa tan hết.

**Giải thích** Nhôm hidroxit lưỡng tính tan trong kiềm mạnh tạo ion phức tan tetrahydroxoaluminat.

## 56. Mg + O2 · mg_o2_burn

Cháy sáng · 2Mg(s) + O2(g) -> 2MgO(s)

**Lượt chạy** 29.4 s · 25.0–61.1 °C.

- 4.72 s · Tiếp nhận Mg
- 11.23 s · Tiếp nhận O2
- 19.73 s · Xuất hiện MgO · 0.840 mg pha rắn

1. Quan sát từ ngoài buồng phản ứng ảo, xác định chất cháy và chất oxi hóa — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn Mg · 0.0486 g — 8.4 s · 25.0 °C
3. Xác định vị trí mồi và vùng vật liệu chưa phản ứng — 10.4 s · 25.0 °C · Mg 48.6 mg
4. Dẫn O2 · 24.5 mL — 13.4 s · 25.0 °C · O2 đã vào bình 97.4% · Mg 48.6 mg
5. Đóng van, kiểm tra khí còn trong ống — 15.6 s · 25.0 °C · Mg 48.6 mg
6. Mẫu ở nhiệt độ thường. Cần mồi cháy; không suy ra trạng thái đã mồi chỉ từ nhiệt độ trung bình của bình. Đưa nguồn mồi vào mẫu. — 19.7 s · 25.0 °C · Mg 48.6 mg
7. Theo dõi sự hình thành MgO (rắn) — 23.2 s · 60.7 °C · MgO 80.6 mg
8. Quan sát sản phẩm sau khi tín hiệu cháy ngừng · Theo dõi sự hình thành MgO (rắn) — 29.1 s · 59.6 °C · MgO 80.6 mg

**Dự kiến** Magie cháy bùng lên phát ra ánh sáng trắng chói lòa (3100 K) và khói trắng dày đặc của bột magie oxit.

**Giải thích** Phản ứng giải phóng năng lượng cực lớn biến hạt rắn MgO thành nguồn phát bức xạ vật đen nhiệt độ cao.

## 57. Na + H2O · na_h2o

Tạo khí / khói · 2Na(s) + 2H2O(l) -> 2NaOH(aq) + H2(g)

**Cảnh báo trong bài** Mô phỏng biểu diễn Na với nước. Thí nghiệm thật cần người được đào tạo, kẹp khô, bảo vệ mắt và tấm chắn theo quy trình cơ sở. NaOH ăn mòn; H2 dễ cháy. Không gia nhiệt hoặc đậy kín bình.

**Lượt chạy** 30.1 s · 25.0–27.2 °C.

- 4.47 s · Tiếp nhận H2O
- 12.82 s · Tiếp nhận Na
- 12.82 s · Bắt đầu sinh khí H2

1. Chỉ quan sát từ ngoài buồng ảo. Ghi trạng thái kim loại ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Đối chiếu bọt khí với vị trí kim loại tiếp xúc nước — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn Na · 0.0460 g — 12.7 s · 30.00 mL · 25.0 °C · Na đã vào bình 0.0%
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 14.8 s · 30.00 mL · 25.7 °C · Na 30.6 mg · H2 tự do đã sinh ≈ 0.334 mmol
6. Mẫu ở nhiệt độ thường. Na phản ứng với nước khi tiếp xúc; cháy H2 hoặc bùng nổ là diễn biến riêng, không là điều kiện bắt đầu. — 18.9 s · 30.00 mL · 26.7 °C · Na 10.6 mg · H2 tự do đã sinh ≈ 0.769 mmol
7. Theo dõi sự hình thành H2 (khí) — 23.9 s · 30.00 mL · 27.2 °C · H2 tự do đã sinh ≈ 1.00 mmol
8. So sánh lượng kim loại còn lại với lượng H₂ đã sinh ra — 29.8 s · 30.00 mL · 27.2 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Mẩu natri nóng chảy vo tròn thành viên bi bạc lướt nhanh trên mặt nước, giải phóng H2 không màu, tạo NaOH. Chỉ thị phenolphthalein nếu có chuyển hồng; cháy vàng phụ thuộc điều kiện.

**Giải thích** Nhiệt tỏa ra làm nóng chảy natri (nóng chảy ở 97.8 °C); khí thoát bất đối xứng góp phần làm viên Na di chuyển. Mô hình chuyển động là xấp xỉ định tính.

## 58. K + H2O · k_h2o

Tạo khí / khói · 2K(s) + 2H2O(l) -> 2KOH(aq) + H2(g)

**Lượt chạy** 29.4 s · 25.0–27.4 °C.

- 4.47 s · Tiếp nhận H2O
- 12.82 s · Tiếp nhận K
- 12.82 s · Bắt đầu sinh khí H2

1. Chỉ quan sát từ ngoài buồng ảo. Ghi trạng thái kim loại ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Đối chiếu bọt khí với vị trí kim loại tiếp xúc nước — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn K · 0.0782 g — 12.7 s · 30.00 mL · 25.0 °C · K đã vào bình 0.0%
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 14.8 s · 30.00 mL · 27.2 °C · K 6.26 mg · H2 tự do đã sinh ≈ 0.920 mmol
6. Mẫu ở nhiệt độ thường. K phản ứng với nước khi tiếp xúc; không cần nguồn mồi bên ngoài cho bước kim loại–nước. — 18.9 s · 30.00 mL · 27.4 °C · K 0.0401 mg · H2 tự do đã sinh ≈ 0.999 mmol
7. Theo dõi sự hình thành H2 (khí) — 23.1 s · 30.00 mL · 27.4 °C · H2 tự do đã sinh ≈ 1.00 mmol
8. So sánh lượng kim loại còn lại với lượng H₂ đã sinh ra — 29.1 s · 30.00 mL · 27.3 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Kali bốc cháy ngay lập tức với ngọn lửa màu tím hoa cà (lilac) rực rỡ, phản ứng dữ dội và kết thúc bằng tiếng nổ tách đanh gọn.

**Giải thích** Kali có bán kính nguyên tử lớn hơn natri, năng lượng ion hóa thấp hơn, tự bốc cháy gần như tức thì với nước.

## 59. Phép thử ngọn lửa · CuCl2 · flame_cu

Màu ngọn lửa · Cu* -> Cu + hν

**Lượt chạy** 19.1 s.

- 0.02 s · Vòng dây sạch · Màu nền của ngọn lửa
- 5.33 s · Vòng dây đã lấy mẫu CuCl2
- 8.07 s · Màu phát xạ · Xanh lục–lam
- 14.07 s · Đã tắt đèn và kết thúc phát xạ

1. Kiểm tra màu nền với vòng dây nichrome sạch
2. Rút vòng dây khỏi lửa và đưa về đĩa mẫu
3. Lấy một ít CuCl2 trên vòng dây
4. Đưa vòng dây mang mẫu vào vùng lửa
5. So sánh màu phát xạ với màu nền
6. Tắt đèn và đối chiếu màu đã ghi nhận

**Dự kiến** So với màu nền, vùng lửa quanh mẫu đồng có màu xanh lục pha lam.

**Giải thích** Sơ đồ chỉ minh họa sự phát xạ. Với muối đồng clorua, các tiểu phân phân tử cũng góp phần tạo màu xanh lục pha lam.

## 60. Phép thử ngọn lửa · NaCl · flame_na

Màu ngọn lửa · Na* -> Na + hν

**Lượt chạy** 19.1 s.

- 0.02 s · Vòng dây sạch · Màu nền của ngọn lửa
- 5.33 s · Vòng dây đã lấy mẫu NaCl
- 8.07 s · Màu phát xạ · Vàng rực
- 14.07 s · Đã tắt đèn và kết thúc phát xạ

1. Kiểm tra màu nền với vòng dây nichrome sạch
2. Rút vòng dây khỏi lửa và đưa về đĩa mẫu
3. Lấy một ít NaCl trên vòng dây
4. Đưa vòng dây mang mẫu vào vùng lửa
5. So sánh màu phát xạ với màu nền
6. Tắt đèn và đối chiếu màu đã ghi nhận

**Dự kiến** Mẫu natri cho màu vàng sáng. Vết natri trên dây thử có thể che màu yếu của mẫu khác.

**Giải thích** Vạch phát xạ kép Natri D (589.0 nm và 589.6 nm) có cường độ phát quang cực mạnh.

## 61. Phép thử ngọn lửa · KCl · flame_k

Màu ngọn lửa · K* -> K + hν

**Lượt chạy** 19.1 s.

- 0.02 s · Vòng dây sạch · Màu nền của ngọn lửa
- 5.33 s · Vòng dây đã lấy mẫu KCl
- 8.07 s · Màu phát xạ · Tím nhạt
- 14.07 s · Đã tắt đèn và kết thúc phát xạ

1. Kiểm tra màu nền với vòng dây nichrome sạch
2. Rút vòng dây khỏi lửa và đưa về đĩa mẫu
3. Lấy một ít KCl trên vòng dây
4. Đưa vòng dây mang mẫu vào vùng lửa
5. So sánh màu phát xạ với màu nền
6. Tắt đèn và đối chiếu màu đã ghi nhận

**Dự kiến** Kali cho màu tím hoa cà nhạt, dễ bị màu vàng của tạp chất natri che lấp.

**Giải thích** Màu quan sát do nhiều vạch phát xạ. Các vạch tím góp phần tạo màu hoa cà, các vạch gần hồng ngoại khó nhìn thấy.

## 62. Cu(OH)2 · cuoh2_decomp

Kết tủa · Cu(OH)2(s) -> CuO(s) + H2O(l)

**Lượt chạy** 24.8 s · 25.0–61.2 °C.

- 4.37 s · Tiếp nhận Cu(OH)2
- 12.77 s · Xuất hiện CuO · 0.331 mg pha rắn

1. Xác nhận màu của Cu(OH)₂ trước khi gia nhiệt ảo — 1.5 s · Bình nhận chưa có mẫu
2. Theo dõi vùng chuyển từ xanh sang đen — 3.6 s · Bình nhận chưa có mẫu
3. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 6.6 s · 25.0 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 94.1 mg
4. Đặt thìa về khay và kiểm tra phần rắn trong bình — 8.7 s · 25.0 °C · Cu(OH)2 97.6 mg
5. Gia nhiệt ảo đến 60 °C. — 12.7 s · 61.1 °C · Cu(OH)2 97.6 mg
6. Theo dõi sự hình thành CuO (rắn) — 18.8 s · 0.01 mL · 60.5 °C · CuO 79.5 mg
7. Đối chiếu CuO màu đen với lượng Cu(OH)₂ chưa chuyển hóa — 24.5 s · 58.9 °C · CuO 79.5 mg

**Dự kiến** Khi đun nóng trên 60 °C, kết tủa keo màu xanh lam Cu(OH)2 chuyển dần sang màu nâu rồi hóa thành bột oxit đồng(II) màu đen tuyền.

**Giải thích** Đồng(II) hidroxit không bền nhiệt, mất nước tạo đồng(II) oxit CuO màu đen.

## 63. NaHCO3 · nahco3_heat

Tạo khí / khói · 2NaHCO3(s) -> Na2CO3(s) + H2O(g) + CO2(g)

**Lượt chạy** 27.4 s · 25.0–86.2 °C.

- 4.37 s · Tiếp nhận NaHCO3
- 13.32 s · Xuất hiện Na2CO3 · 0.294 mg pha rắn
- 13.32 s · Bắt đầu sinh khí CO2

1. Chỉ xem mô phỏng nhiệt phân. Ghi trạng thái chất rắn ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Ghi thời điểm mô hình bắt đầu sinh khí — 3.6 s · Bình nhận chưa có mẫu
3. Chuyển chất rắn NaHCO3 · 0.168 g — 6.6 s · 25.0 °C · NaHCO3 đã vào bình 96.4% · NaHCO3 162 mg
4. Đặt thìa về khay và kiểm tra phần rắn trong bình — 8.7 s · 25.0 °C · NaHCO3 168 mg
5. Gia nhiệt ảo đến 85 °C. — 13.2 s · 84.3 °C · NaHCO3 168 mg
6. Theo dõi sự hình thành Na2CO3 (rắn), H2O (khí), CO2 (khí) — 21.3 s · 85.5 °C · Na2CO3 106 mg · CO2 tự do đã sinh ≈ 1.00 mmol
7. So sánh lượng chất rắn trước và sau khi khí thoát ra — 27.1 s · 83.6 °C · Na2CO3 106 mg · CO2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Bột natri bicacbonat giải phóng hơi nước đọng thành giọt trên thành ống nghiệm và thoát khí CO2.

**Giải thích** Muối axit bicacbonat bị nhiệt phân hủy thành muối trung hòa cacbonat bền nhiệt hơn.

## 64. I2 · i2_sublimation

Tạo khí / khói · I2(s) + heat -> I2(g)

**Lượt chạy** 24.8 s · 25.0–51.2 °C.

- 4.37 s · Tiếp nhận I2
- 12.77 s · Bắt đầu sinh khí I2

1. Xác định vùng nóng và bề mặt lạnh trong mô hình kín — 1.5 s · Bình nhận chưa có mẫu
2. Đối chiếu vị trí tinh thể ban đầu với hơi iốt — 3.6 s · Bình nhận chưa có mẫu
3. Chuyển chất rắn I2 · 0.254 g — 6.6 s · 25.0 °C · I2 đã vào bình 95.5% · I2 242 mg
4. Đặt thìa về khay và kiểm tra phần rắn trong bình — 8.7 s · 25.0 °C · I2 254 mg
5. Gia nhiệt ảo đến 50 °C. — 12.7 s · 51.0 °C · I2 254 mg
6. Theo dõi sự hình thành I2 (khí) — 18.8 s · I2 tự do đã sinh ≈ 1.00 mmol
7. Tìm tinh thể tái bám trên vùng lạnh — 24.5 s · I2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Các tinh thể iot màu tím đen thăng hoa trực tiếp thành luồng hơi màu tím biếc lãng mạn lơ lửng trong bình mà không qua trạng thái lỏng.

**Giải thích** Iot có áp suất hơi bão hòa cao ở nhiệt độ phòng, dễ thăng hoa phá vỡ liên kết van der Waals.

## 65. An toàn · Vì sao không đổ nước vào H₂SO₄ đặc? · water_into_h2so4

Biến đổi khác · H2SO4(conc) + H2O(l) -> H2SO4(aq) + H2O(l)

**Cảnh báo trong bài** CỰC KỲ NGUY HIỂM! Không bao giờ đổ nước vào axit đặc! Luôn rót từ từ axit vào nước!

**Lượt chạy** 27.8 s · 25.0–26.8 °C.

- 4.47 s · Tiếp nhận H2O
- 9.75 s · Nước trước khi thêm axit · 24.99 °C
- 11.83 s · Tiếp nhận H2SO4 (conc)
- 11.83 s · Giọt axit 1 · 25.52 °C
- 12.43 s · Giọt axit 2 · 26.05 °C
- 13.03 s · Giọt axit 3 · 26.59 °C
- 13.63 s · Giọt axit 4 · 26.76 °C

1. Giữ đầu dò ngập trong nước, cách đáy và thành bình · Kiểm tra thứ tự an toàn · Nước vào bình trước, axit thêm sau — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 29.99 mL · 25.0 °C
3. Bắt đầu khuấy trước khi nhỏ axit vào nước — 10.9 s · 29.99 mL · 25.0 °C
4. Khuấy nhẹ và thêm từ từ axit vào nước bằng pipet ảo — 13.5 s · 30.14 mL · 26.6 °C · H2SO4 (conc) đã vào bình 90.0%
5. Ngừng thêm H2SO4 (conc) và quan sát mẫu sau khi trộn — 15.6 s · 30.16 mL · 26.8 °C
6. Duy trì khuấy nhẹ, theo dõi nhiệt độ trung bình của dung dịch. — 19.7 s · 30.16 mL · 26.7 °C
7. So sánh nhiệt độ và thể tích trước và sau khi pha loãng — 21.7 s · 30.16 mL · 26.7 °C
8. Đọc nhiệt độ cực trị so với nước ban đầu — 24.5 s · 30.16 mL · 26.7 °C · Nước 24.99 °C · ΔT cực trị 1.77 °C
9. Đối chiếu nhiệt độ cuối với cực trị và xét trao đổi nhiệt với môi trường · Đọc nhiệt độ cực đại và nhiệt độ sau trao đổi nhiệt — 27.5 s · 30.16 mL · 26.7 °C · Nước 24.99 °C · ΔT cực trị 1.77 °C

**Dự kiến** Pha loãng axit tỏa nhiệt. Đổ nước vào axit đặc có nguy cơ nóng cục bộ và bắn axit; mức độ phụ thuộc lượng, nồng độ, tốc độ trộn và tản nhiệt, không mặc định nổ.

**Giải thích** Nhiệt hiđrat hóa và trộn dung dịch làm tăng nhiệt độ; chỉ phát hiệu ứng sôi khi trạng thái nhiệt trong mô hình đạt điều kiện. Luôn theo quy trình rót axit vào nước.

## 66. NaClO + HCl · naclo_hcl_chlorine

Tạo khí / khói · NaClO(aq) + 2HCl(aq) -> NaCl(aq) + H2O(l) + Cl2(g)

**Cảnh báo trong bài** NGUY HIỂM TỬ VONG! Trộn thuốc tẩy javel với axit sinh khí Clo (Cl2) màu vàng lục cực độc!

**Lượt chạy** 35.6 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaClO
- 19.10 s · Tiếp nhận HCl
- 19.10 s · Bắt đầu sinh khí Cl2

1. Phân biệt khí đầu vào với khí sản phẩm Cl2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.84 mL · 25.0 °C
3. Rót dung dịch NaClO · 2.00 mL — 16.2 s · 27.84 mL · 25.0 °C
4. Theo dõi sự hình thành Cl2 (khí) — 18.3 s · 27.84 mL · 25.0 °C
5. Rót dung dịch HCl · 2.00 mL — 21.3 s · 29.79 mL · 25.0 °C · HCl đã vào bình 97.4% · Cl2 tự do đã sinh ≈ 0.795 mmol
6. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 23.5 s · 29.84 mL · 25.1 °C · Cl2 tự do đã sinh ≈ 0.999 mmol
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.84 mL · 25.1 °C · Cl2 tự do đã sinh ≈ 1.00 mmol
8. Theo dõi sự hình thành Cl2 (khí) — 29.6 s · 29.84 mL · 25.1 °C · Cl2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh Cl2 với thời điểm nguồn khí giảm — 35.3 s · 29.84 mL · 25.1 °C · Cl2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Sủi bọt dữ dội, giải phóng luồng khí màu vàng lục (yellow-green) nặng hơn không khí, có mùi hắc nồng nặc gây co thắt phế quản.

**Giải thích** Phản ứng comproporation giữa ion ClO- và Cl- trong môi trường axit sinh khí clo tự do Cl2.

## 67. CoCl2 + HCl · cocl2_hcl

Biến đổi khác · [Co(H2O)6]2+(aq) + 4Cl-(aq) <-> [CoCl4]2-(aq) + 6H2O(l)

**Dạng ion** [Co(H2O)6]2+ + 4Cl- <-> [CoCl4]2- + 6H2O

**Lượt chạy** 35.6 s · 24.7–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CoCl2
- 19.10 s · Tiếp nhận HCl
- 19.25 s · Mốc 1 µmol · H2[CoCl4] tạo thành 0,00114 mmol
- 20.82 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CoCl2 trong bình 0,494 mmol · H2[CoCl4] tạo thành 0,506 mmol
- 27.58 s · Kết quả mô hình · CoCl2 trong bình <0,001 mmol · H2[CoCl4] tạo thành 1 mmol

1. Ghi trạng thái ban đầu của CoCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.8 mL — 8.9 s · 17.76 mL · 25.0 °C
3. Rót dung dịch CoCl2 · 10.0 mL — 16.2 s · 27.76 mL · 25.0 °C
4. Theo dõi chuyển màu của phức coban khi thêm clorua — 18.3 s · 27.76 mL · 25.0 °C
5. Rót dung dịch HCl · 2.00 mL — 21.3 s · 29.71 mL · 24.8 °C · HCl đã vào bình 97.4%
6. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 23.5 s · 29.76 mL · 24.7 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.76 mL · 24.7 °C
8. Theo dõi chuyển màu của phức coban khi thêm clorua — 29.6 s · 29.76 mL · 24.7 °C
9. So sánh lượng CoCl2 còn lại với H2[CoCl4] tạo thành — 35.3 s · 29.76 mL · 24.7 °C

**Dự kiến** Dung dịch chuyển từ màu hồng cánh sen sang màu xanh lam đậm coban đặc trưng.

**Giải thích** Sự thay đổi cấu hình từ bát diện d2sp3 (hồng) sang tứ diện sp3 (lam) làm thay đổi năng lượng tách trường phối tử Delta.

## 68. NiSO4 + NH3 · niso4_nh3

Biến đổi khác · NiSO4(aq) + 6NH3(aq) -> [Ni(NH3)6]SO4(aq)

**Dạng ion** [Ni(H2O)6]2+ + 6NH3 -> [Ni(NH3)6]2+ + 6H2O

**Lượt chạy** 43.6 s · 25.0–25.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NiSO4
- 19.10 s · Tiếp nhận NH3
- 19.27 s · Mốc 1 µmol · [Ni(NH3)6]SO4 tạo thành 0,00104 mmol
- 21.02 s · Đạt ít nhất một nửa lượng theo tỉ lượng · NiSO4 trong bình 0,498 mmol · [Ni(NH3)6]SO4 tạo thành 0,502 mmol
- 35.57 s · Kết quả mô hình · NiSO4 trong bình 0 mmol · [Ni(NH3)6]SO4 tạo thành 1 mmol

1. Ghi trạng thái ban đầu của NiSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 16.9 mL — 8.9 s · 16.86 mL · 25.0 °C
3. Rót dung dịch NiSO4 · 10.0 mL — 16.2 s · 26.86 mL · 25.0 °C
4. Đối chiếu màu ban đầu với màu của phức ammin niken — 18.3 s · 26.86 mL · 25.0 °C
5. Rót dung dịch NH3 · 3.00 mL — 21.3 s · 29.78 mL · 25.3 °C · NH3 đã vào bình 97.4%
6. Ngừng thêm NH3 và quan sát mẫu sau khi trộn — 23.5 s · 29.86 mL · 25.5 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.86 mL · 25.5 °C
8. Đối chiếu màu ban đầu với màu của phức ammin niken — 37.3 s · 29.86 mL · 25.5 °C
9. So sánh lượng NiSO4 còn lại với [Ni(NH3)6]SO4 tạo thành — 43.3 s · 29.86 mL · 25.5 °C

**Dự kiến** Dung dịch niken màu xanh lục bảo chuyển thành phức chất màu xanh tím đậm đà.

**Giải thích** Phối tử NH3 có trường tinh thể mạnh hơn H2O trong dãy quang phổ hóa học, làm tăng năng lượng Delta_o.

## 69. FeCl3 + KSCN · fecl3_3kscn

Biến đổi khác · FeCl3(aq) + 3KSCN(aq) <-> Fe(SCN)3(aq) + 3KCl(aq)

**Dạng ion** Fe(3+)(aq) + 3SCN-(aq) <-> Fe(SCN)3(aq)

**Lượt chạy** 28.3 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận FeCl3
- 11.78 s · Tiếp nhận KSCN
- 11.88 s · Mốc 1 µmol · Fe(SCN)3 tạo thành 0,00135 mmol
- 13.12 s · Đạt ít nhất một nửa lượng theo tỉ lượng · FeCl3 trong bình 0,499 mmol · Fe(SCN)3 tạo thành 0,501 mmol
- 20.27 s · Kết quả mô hình · FeCl3 trong bình <0,001 mmol · Fe(SCN)3 tạo thành 1 mmol

1. Đối chiếu màu mẫu ban đầu dưới cùng nguồn sáng — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch FeCl3 · 7.35 mL — 8.9 s · 7.35 mL · 25.0 °C
3. Quan sát sự thay đổi màu khi cân bằng tạo phức dịch chuyển — 10.9 s · 7.35 mL · 25.0 °C
4. Rót dung dịch KSCN · 22.0 mL — 14.0 s · 28.77 mL · 25.1 °C · KSCN đã vào bình 97.4%
5. Ngừng thêm KSCN và quan sát mẫu sau khi trộn — 16.2 s · 29.34 mL · 25.1 °C
6. Mẫu ở nhiệt độ thường. — 20.3 s · 29.34 mL · 25.1 °C
7. Theo dõi màu đỏ của hệ thiocyanat theo phương trình giản lược — 22.3 s · 29.34 mL · 25.1 °C
8. Phân biệt sự thay đổi nồng độ phức với hiện tượng pha loãng — 28.0 s · 29.34 mL · 25.1 °C

**Dự kiến** Dung dịch lập tức chuyển sang màu đỏ máu đậm (blood-red) cực kỳ nhạy.

**Giải thích** Phản ứng tạo phức chuyển điện tích phối tử-kim loại (LMCT) giữa Fe3+ và anion SCN-.

## 70. FeCl3 + K4[Fe(CN)6] · fecl3_k4fecn6

Kết tủa · FeCl3(aq) + K4[Fe(CN)6](aq) -> KFe[Fe(CN)6](s) + 3KCl(aq)

**Dạng ion** Fe(3+)(aq) + K+(aq) + [Fe(CN)6](4-)(aq) -> KFe[Fe(CN)6](s)

**Lượt chạy** 45.4 s · 25.0–25.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl3
- 19.15 s · Tiếp nhận K4[Fe(CN)6]
- 19.15 s · Xuất hiện KFe[Fe(CN)6] · 0.167 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.10 mg kết tủa.
- 28.88 s · Tiếp nhận K4[Fe(CN)6]

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.49 |
| 2 | 19.75 | 0.10 | 3.03 |
| 3 | 20.35 | 0.15 | 4.56 |
| 4 | 20.95 | 0.20 | 6.10 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K4[Fe(CN)6] — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.50 mL — 8.9 s · 9.50 mL · 25.0 °C
3. Rót dung dịch FeCl3 · 10.0 mL — 16.2 s · 19.50 mL · 25.0 °C
4. Tìm KFe[Fe(CN)6] tại vùng giọt chạm mẫu — 18.3 s · 19.50 mL · 25.0 °C
5. Nhỏ bằng pipet K4[Fe(CN)6] · 0.200 mL — 20.8 s · 19.65 mL · 25.0 °C · K4[Fe(CN)6] đã vào bình 75.0% · Pha rắn 4.53 mg
6. Dừng cấp K4[Fe(CN)6] · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.70 mL · 25.0 °C · Pha rắn 6.14 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K4[Fe(CN)6] — 28.0 s · 19.70 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K4[Fe(CN)6] · 9.80 mL — 31.0 s · 29.24 mL · 25.2 °C · K4[Fe(CN)6] đã vào bình 97.4% · Pha rắn 286 mg
9. Ngừng thêm K4[Fe(CN)6] và quan sát mẫu sau khi trộn — 33.3 s · 29.50 mL · 25.2 °C · Pha rắn 307 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.50 mL · 25.2 °C · Pha rắn 307 mg
11. Theo dõi sự hình thành KFe[Fe(CN)6] (rắn) — 39.4 s · 29.50 mL · 25.2 °C · Pha rắn 307 mg
12. So sánh lượng KFe[Fe(CN)6] sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.50 mL · 25.2 °C · Pha rắn 307 mg

**Dự kiến** Tạo huyền phù kết tủa keo màu xanh Phổ (Prussian blue) đậm tuyệt đẹp.

**Giải thích** Tạo phức polyme phối trí hỗn hợp hóa trị Fe(II)-CN-Fe(III) với hiện tượng truyền điện tích ion.

## 71. FeSO4 + K3[Fe(CN)6] · feso4_k3fecn6

Kết tủa · FeSO4(aq) + K3[Fe(CN)6](aq) -> KFe[Fe(CN)6](s) + K2SO4(aq)

**Dạng ion** Fe(2+)(aq) + K+(aq) + [Fe(CN)6](3-)(aq) -> KFe[Fe(CN)6](s)

**Lượt chạy** 45.4 s · 25.0–25.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeSO4
- 19.15 s · Tiếp nhận K3[Fe(CN)6]
- 19.15 s · Xuất hiện KFe[Fe(CN)6] · 0.114 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.00 mg kết tủa.
- 28.88 s · Tiếp nhận K3[Fe(CN)6]

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.39 |
| 2 | 19.75 | 0.10 | 2.92 |
| 3 | 20.35 | 0.15 | 4.45 |
| 4 | 20.95 | 0.20 | 6.00 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K3[Fe(CN)6] — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 14.6 mL — 8.9 s · 14.65 mL · 25.0 °C
3. Rót dung dịch FeSO4 · 5.00 mL — 16.2 s · 19.65 mL · 25.0 °C
4. Tìm KFe[Fe(CN)6] tại vùng giọt chạm mẫu — 18.3 s · 19.65 mL · 25.0 °C
5. Nhỏ bằng pipet K3[Fe(CN)6] · 0.200 mL — 20.8 s · 19.80 mL · 25.0 °C · K3[Fe(CN)6] đã vào bình 75.0% · Pha rắn 4.38 mg
6. Dừng cấp K3[Fe(CN)6] · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.85 mL · 25.0 °C · Pha rắn 6.14 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K3[Fe(CN)6] — 28.0 s · 19.85 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K3[Fe(CN)6] · 9.80 mL — 31.0 s · 29.39 mL · 25.2 °C · K3[Fe(CN)6] đã vào bình 97.4% · Pha rắn 277 mg
9. Ngừng thêm K3[Fe(CN)6] và quan sát mẫu sau khi trộn — 33.3 s · 29.65 mL · 25.2 °C · Pha rắn 307 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.65 mL · 25.2 °C · Pha rắn 307 mg
11. Theo dõi sự hình thành KFe[Fe(CN)6] (rắn) — 39.4 s · 29.65 mL · 25.2 °C · Pha rắn 307 mg
12. So sánh lượng KFe[Fe(CN)6] sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.65 mL · 25.2 °C · Pha rắn 307 mg

**Dự kiến** Tạo kết tủa xanh Turnbull (Turnbull blue) tương đương cấu trúc với xanh Phổ.

**Giải thích** Fe(2+) chuyển nhanh electron cho [Fe(CN)6]3- tạo mạng tinh thể polyme phối trí đồng nhất.

## 72. CuSO4 + K4[Fe(CN)6] · cuso4_k4fecn6

Kết tủa · 2CuSO4(aq) + K4[Fe(CN)6](aq) -> Cu2[Fe(CN)6](s) + 2K2SO4(aq)

**Dạng ion** 2Cu(2+)(aq) + [Fe(CN)6](4-)(aq) -> Cu2[Fe(CN)6](s)

**Lượt chạy** 45.4 s · 25.0–25.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.15 s · Tiếp nhận K4[Fe(CN)6]
- 19.15 s · Xuất hiện Cu2[Fe(CN)6] · 0.0951 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.48 mg kết tủa.
- 28.88 s · Tiếp nhận K4[Fe(CN)6]

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.41 |
| 2 | 19.75 | 0.10 | 3.07 |
| 3 | 20.35 | 0.15 | 4.76 |
| 4 | 20.95 | 0.20 | 6.48 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K4[Fe(CN)6] — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 15.6 mL — 8.9 s · 15.60 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 4.00 mL — 16.2 s · 19.60 mL · 25.0 °C
4. Tìm Cu2[Fe(CN)6] tại vùng giọt chạm mẫu — 18.3 s · 19.60 mL · 25.0 °C
5. Nhỏ bằng pipet K4[Fe(CN)6] · 0.200 mL — 20.8 s · 19.75 mL · 25.0 °C · K4[Fe(CN)6] đã vào bình 75.0% · Pha rắn 4.66 mg
6. Dừng cấp K4[Fe(CN)6] · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.80 mL · 25.0 °C · Pha rắn 6.78 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K4[Fe(CN)6] — 28.0 s · 19.80 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K4[Fe(CN)6] · 9.80 mL — 31.0 s · 29.34 mL · 25.2 °C · K4[Fe(CN)6] đã vào bình 97.4% · Pha rắn 294 mg
9. Ngừng thêm K4[Fe(CN)6] và quan sát mẫu sau khi trộn — 33.3 s · 29.60 mL · 25.2 °C · Pha rắn 339 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.60 mL · 25.2 °C · Pha rắn 339 mg
11. Theo dõi sự hình thành Cu2[Fe(CN)6] (rắn) — 39.4 s · 29.60 mL · 25.2 °C · Pha rắn 339 mg
12. So sánh lượng Cu2[Fe(CN)6] sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.60 mL · 25.2 °C · Pha rắn 339 mg

**Dự kiến** Tạo kết tủa màu nâu đỏ sô-cô-la đặc trưng (Hatchett brown), thuốc thử định tính Cu2+ cực nhạy.

**Giải thích** Ion Cu2+ liên kết bền vững với cầu xyanua tạo màng bán thấm đồng ferroxianua nổi tiếng.

## 73. AgCl + NH3 · agcl_nh3

Biến đổi khác · AgCl(s) + 2NH3(aq) -> [Ag(NH3)2]Cl(aq)

**Dạng ion** AgCl(s) + 2NH3(aq) -> [Ag(NH3)2]+(aq) + Cl-(aq)

**Lượt chạy** 41.3 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NH3
- 18.98 s · Tiếp nhận AgCl
- 18.98 s · AgCl trong bình 0,0354 mmol (5,07 mg rắn)
- 19.03 s · Mốc 1 µmol · [Ag(NH3)2]Cl tạo thành 0,00121 mmol
- 21.58 s · Đạt ít nhất một nửa lượng theo tỉ lượng · AgCl trong bình 0,498 mmol (71,3 mg rắn) · [Ag(NH3)2]Cl tạo thành 0,502 mmol
- 33.20 s · Kết quả mô hình · AgCl trong bình 0 mmol (0 mg rắn) · [Ag(NH3)2]Cl tạo thành 1 mmol

1. Ghi màu muối bạc ít tan trong mẫu ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 18.2 mL — 8.9 s · 18.24 mL · 25.0 °C
3. Rót dung dịch NH3 · 12.0 mL — 16.2 s · 30.24 mL · 25.0 °C
4. Theo dõi hạt rắn khi phối tử tiếp xúc mẫu — 18.3 s · 30.24 mL · 25.0 °C
5. Chuyển chất rắn AgCl · 0.143 g — 21.3 s · 30.24 mL · 25.0 °C · AgCl đã vào bình 96.4% · AgCl 79.6 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 30.24 mL · 24.9 °C · AgCl 29.4 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 30.24 mL · 24.9 °C · AgCl 3.60 mg
8. Theo dõi AgCl trắng còn lại khi tạo phức bạc với amoniac — 35.1 s · 30.24 mL · 24.9 °C
9. Đối chiếu phần muối bạc còn lại với lượng phức bạc tan trong mô hình — 41.0 s · 30.24 mL · 24.9 °C

**Dự kiến** Kết tủa trắng AgCl tan dần. Dung dịch trong trở lại khi có đủ NH₃ tự do.

**Giải thích** Phức điamminbạc(I) có hằng số bền Kf rất lớn (1.7 x 10^7), hòa tan kết tủa AgCl.

## 74. AgI + Na2S2O3 · agi_na2s2o3

Biến đổi khác · AgI(s) + 2Na2S2O3(aq) -> Na3[Ag(S2O3)2](aq) + NaI(aq)

**Dạng ion** AgI(s) + 2S2O3(2-)(aq) -> [Ag(S2O3)2](3-)(aq) + I-(aq)

**Lượt chạy** 42.7 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2S2O3
- 18.98 s · Tiếp nhận AgI
- 18.98 s · AgI trong bình 0,0355 mmol (8,33 mg rắn)
- 19.05 s · Mốc 1 µmol · Na3[Ag(S2O3)2] tạo thành 0,00121 mmol
- 21.90 s · Đạt ít nhất một nửa lượng theo tỉ lượng · AgI trong bình 0,497 mmol (117 mg rắn) · Na3[Ag(S2O3)2] tạo thành 0,503 mmol
- 34.67 s · Kết quả mô hình · AgI trong bình <0,001 mmol (<0,001 mg rắn) · Na3[Ag(S2O3)2] tạo thành 1 mmol

1. Ghi màu muối bạc ít tan trong mẫu ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.60 mL — 8.9 s · 9.60 mL · 25.0 °C
3. Rót dung dịch Na2S2O3 · 20.0 mL — 16.2 s · 29.60 mL · 25.0 °C
4. Theo dõi hạt rắn khi phối tử tiếp xúc mẫu — 18.3 s · 29.60 mL · 25.0 °C
5. Chuyển chất rắn AgI · 0.235 g — 21.3 s · 29.60 mL · 24.9 °C · AgI đã vào bình 96.4% · AgI 144 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.60 mL · 24.9 °C · AgI 65.5 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.60 mL · 24.9 °C · AgI 12.2 mg
8. Đối chiếu lượng AgI vàng với lượng phức bạc tạo thành — 36.6 s · 29.60 mL · 24.9 °C
9. Đối chiếu phần muối bạc còn lại với lượng phức bạc tan trong mô hình — 42.4 s · 29.60 mL · 24.9 °C

**Dự kiến** Kết tủa vàng AgI tan dần trong dung dịch thiosunfat, cơ sở của quá trình định hình phim ảnh.

**Giải thích** Phối tử thiosunfat tạo phức bis(thiosulfato)argentate(I) cực bền với Kf = 2.9 x 10^13.

## 75. NiSO4 + NaOH · niso4_naoh

Kết tủa · NiSO4(aq) + 2NaOH(aq) -> Ni(OH)2(s) + Na2SO4(aq)

**Dạng ion** Ni(2+)(aq) + 2OH-(aq) -> Ni(OH)2(s)

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NiSO4
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Ni(OH)2 · 0.130 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.85 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.93 |
| 2 | 19.75 | 0.10 | 4.20 |
| 3 | 20.35 | 0.15 | 6.51 |
| 4 | 20.95 | 0.20 | 8.85 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.72 mL · 25.0 °C
3. Rót dung dịch NiSO4 · 10.0 mL — 16.2 s · 27.72 mL · 25.0 °C
4. Tìm Ni(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.72 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.87 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 6.36 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.92 mL · 25.0 °C · Pha rắn 9.27 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 27.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.67 mL · 25.0 °C · NaOH đã vào bình 97.4% · Pha rắn 81.5 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 92.7 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 92.7 mg
11. Theo dõi sự hình thành Ni(OH)2 (rắn) — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 92.7 mg
12. So sánh lượng Ni(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 92.7 mg

**Dự kiến** Tạo kết tủa keo màu xanh lục táo (apple green) không tan trong kiềm dư.

**Giải thích** Ni2+ tạo hydroxit kết tủa có Ksp = 5.5 x 10^-16, không có tính lưỡng tính.

## 76. CoCl2 + NaOH · cocl2_naoh

Kết tủa · CoCl2(aq) + 2NaOH(aq) -> Co(OH)2(s) + 2NaCl(aq)

**Dạng ion** Co(2+)(aq) + 2OH-(aq) -> Co(OH)2(s)

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CoCl2
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Co(OH)2 · 0.0531 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 7.40 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.19 |
| 2 | 19.75 | 0.10 | 3.02 |
| 3 | 20.35 | 0.15 | 5.13 |
| 4 | 20.95 | 0.20 | 7.40 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.72 mL · 25.0 °C
3. Rót dung dịch CoCl2 · 10.0 mL — 16.2 s · 27.72 mL · 25.0 °C
4. Tìm Co(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.72 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.87 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 4.90 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.92 mL · 25.0 °C · Pha rắn 9.29 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 27.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.67 mL · 25.0 °C · NaOH đã vào bình 97.4% · Pha rắn 65.0 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.1 °C · Pha rắn 91.7 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.1 °C · Pha rắn 92.9 mg
11. Theo dõi sự hình thành Co(OH)2 (rắn) — 39.4 s · 29.72 mL · 25.1 °C · Pha rắn 92.9 mg
12. So sánh lượng Co(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.1 °C · Pha rắn 92.9 mg

**Dự kiến** Mô hình hiện tạo Co(OH)2 hồng. Giai đoạn muối bazơ xanh có thể xuất hiện trong thực nghiệm nhưng chưa có bước trung gian định lượng riêng.

**Giải thích** OH− kết tủa Co(II). Chuyển dạng, muối bazơ và oxy hóa cần trạng thái hóa học riêng, không chỉ đổi màu theo thời gian.

## 77. ZnSO4 + NaOH · znso4_naoh

Kết tủa · ZnSO4(aq) + 2NaOH(aq) -> Zn(OH)2(s) + Na2SO4(aq)

**Dạng ion** Zn(2+)(aq) + 2OH-(aq) -> Zn(OH)2(s)

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận ZnSO4
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Zn(OH)2 · 0.139 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.49 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.07 |
| 2 | 19.75 | 0.10 | 4.50 |
| 3 | 20.35 | 0.15 | 6.98 |
| 4 | 20.95 | 0.20 | 9.49 |

1. Phân biệt bài tạo hiđroxit với bài cho dư kiềm — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.78 mL · 25.0 °C
3. Rót dung dịch ZnSO4 · 2.00 mL — 16.2 s · 27.78 mL · 25.0 °C
4. Theo dõi phần keo đầu tiên khi thuốc thử tiếp xúc muối — 18.3 s · 27.78 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.93 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 6.82 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.98 mL · 25.0 °C · Pha rắn 9.94 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 27.98 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.73 mL · 25.1 °C · NaOH đã vào bình 97.4% · Pha rắn 87.4 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.78 mL · 25.1 °C · Pha rắn 99.4 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.1 °C · Pha rắn 99.4 mg
11. Theo dõi sự hình thành Zn(OH)2 (rắn) — 39.4 s · 29.77 mL · 25.1 °C · Pha rắn 99.4 mg
12. Ghi phần rắn cuối. Không suy ra keo đã tan khi chưa cấp đủ thuốc thử — 45.1 s · 29.77 mL · 25.1 °C · Pha rắn 99.4 mg

**Dự kiến** Tạo kết tủa keo trắng Zn(OH)2 đặc trưng, tan được trong kiềm dư tạo dung dịch trong suốt.

**Giải thích** Zn(OH)2 là hydroxit lưỡng tính kinh điển, tan trong kiềm dư tạo phức tetrahidroxozincat.

## 78. MgCl2 + NaOH · mgcl2_naoh

Kết tủa · MgCl2(aq) + 2NaOH(aq) -> Mg(OH)2(s) + 2NaCl(aq)

**Dạng ion** Mg(2+)(aq) + 2OH-(aq) -> Mg(OH)2(s)

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận MgCl2
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Mg(OH)2 · 0.0651 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 5.41 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.10 |
| 2 | 19.75 | 0.10 | 2.49 |
| 3 | 20.35 | 0.15 | 3.93 |
| 4 | 20.95 | 0.20 | 5.41 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.84 mL · 25.0 °C
3. Rót dung dịch MgCl2 · 2.00 mL — 16.2 s · 27.84 mL · 25.0 °C
4. Tìm Mg(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.84 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.99 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 3.82 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.04 mL · 24.9 °C · Pha rắn 5.82 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 28.04 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.79 mL · 24.9 °C · NaOH đã vào bình 97.4% · Pha rắn 49.3 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.84 mL · 24.9 °C · Pha rắn 58.0 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.83 mL · 24.9 °C · Pha rắn 58.1 mg
11. Theo dõi sự hình thành Mg(OH)2 (rắn) — 39.4 s · 29.83 mL · 24.9 °C · Pha rắn 58.1 mg
12. So sánh lượng Mg(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.83 mL · 24.9 °C · Pha rắn 58.1 mg

**Dự kiến** Tạo huyền phù kết tủa trắng đục (sữa magie - milk of magnesia) không tan trong kiềm dư.

**Giải thích** Tích số tan Ksp = 5.6 x 10^-12, ion Mg2+ không có tính lưỡng tính.

## 79. MnSO4 + NaOH · mnso4_naoh

Kết tủa · MnSO4(aq) + 2NaOH(aq) -> Mn(OH)2(s) + Na2SO4(aq)

**Dạng ion** Mn(2+)(aq) + 2OH-(aq) -> Mn(OH)2(s)

**Lượt chạy** 56.1 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận MnSO4
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Mn(OH)2 · 0.0319 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 5.87 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.803 |
| 2 | 19.75 | 0.10 | 2.18 |
| 3 | 20.35 | 0.15 | 3.90 |
| 4 | 20.95 | 0.20 | 5.87 |

1. Đối chiếu số oxi hóa của ion kim loại trên nhãn mẫu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.80 mL · 25.0 °C
3. Rót dung dịch MnSO4 · 2.00 mL — 16.2 s · 27.80 mL · 25.0 °C
4. Quan sát màu hiđroxit ngay sau giọt đầu — 18.3 s · 27.80 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.95 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 3.70 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.00 mL · 25.0 °C · Pha rắn 8.83 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 28.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.75 mL · 25.0 °C · NaOH đã vào bình 97.4% · Pha rắn 50.9 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.1 °C · Pha rắn 83.5 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.80 mL · 25.1 °C · Pha rắn 88.8 mg
11. Theo dõi sự hình thành Mn(OH)2 (rắn) — 49.9 s · 29.80 mL · 25.1 °C · Pha rắn 89.0 mg
12. So sánh màu lúc mới tạo với lúc để yên, không suy ra mức oxi hóa chỉ từ màu — 55.8 s · 29.80 mL · 25.1 °C · Pha rắn 89.0 mg

**Dự kiến** Mn(OH)2 mới kết tủa có màu rất nhạt. Trong không khí, kết tủa có thể sẫm nâu dần do quá trình oxy hóa tiếp theo; mô hình hiện chỉ ghi nhận giai đoạn kết tủa ban đầu.

**Giải thích** OH− kết tủa Mn(II). Sự sẫm màu do O2 cần một bước oxy hóa riêng, không tự đổi công thức sản phẩm của phương trình này.

## 80. Bi(NO3)3 + KI · bino33_ki

Kết tủa · Bi(NO3)3(aq) + 3KI(aq) -> BiI3(s) + 3KNO3(aq)

**Dạng ion** Bi(3+)(aq) + 3I-(aq) -> BiI3(s)

**Lượt chạy** 38.1 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận Bi(NO3)3
- 11.83 s · Tiếp nhận KI
- 11.83 s · Xuất hiện BiI3 · 0.330 mg pha rắn
- 14.13 s · Sau phần nhỏ giọt đầu · 22.5 mg kết tủa.
- 21.57 s · Tiếp nhận KI

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 11.83 | 0.05 | 4.90 |
| 2 | 12.43 | 0.10 | 10.7 |
| 3 | 13.03 | 0.15 | 16.5 |
| 4 | 13.63 | 0.20 | 22.5 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KI — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch Bi(NO3)3 · 24.7 mL — 8.9 s · 24.73 mL · 25.0 °C
3. Tìm BiI3 tại vùng giọt chạm mẫu — 10.9 s · 24.73 mL · 25.0 °C
4. Nhỏ bằng pipet KI · 0.200 mL — 13.5 s · 24.88 mL · 25.0 °C · KI đã vào bình 75.0% · Pha rắn 16.1 mg
5. Dừng cấp KI · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 18.6 s · 24.93 mL · 25.0 °C · Pha rắn 23.5 mg
6. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KI — 20.7 s · 24.93 mL · 25.0 °C
7. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KI · 4.82 mL — 23.7 s · 29.62 mL · 25.2 °C · KI đã vào bình 97.4% · Pha rắn 514 mg
8. Ngừng thêm KI và quan sát mẫu sau khi trộn — 26.0 s · 29.75 mL · 25.3 °C · Pha rắn 590 mg
9. Mẫu ở nhiệt độ thường. — 30.0 s · 29.75 mL · 25.3 °C · Pha rắn 590 mg
10. Theo dõi sự hình thành BiI3 (rắn) — 32.0 s · 29.75 mL · 25.3 °C · Pha rắn 590 mg
11. So sánh lượng BiI3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 37.8 s · 29.75 mL · 25.3 °C · Pha rắn 590 mg

**Dự kiến** Tạo kết tủa màu nâu đen đặc trưng của bismut(III) iotua BiI3.

**Giải thích** Tích số tan Ksp = 7.7 x 10^-19 rất nhỏ, tan trong KI dư tạo phức [BiI4]- màu vàng cam.

## 81. ZnSO4 + Na2S · znso4_na2s

Kết tủa · ZnSO4(aq) + Na2S(aq) -> ZnS(s) + Na2SO4(aq)

**Dạng ion** Zn(2+)(aq) + S(2-)(aq) -> ZnS(s)

**Lượt chạy** 45.4 s · 25.0–25.6 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận ZnSO4
- 19.15 s · Tiếp nhận Na2S
- 19.15 s · Xuất hiện ZnS · 0.181 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.52 mg kết tủa.
- 28.88 s · Tiếp nhận Na2S

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.21 |
| 2 | 19.75 | 0.10 | 4.63 |
| 3 | 20.35 | 0.15 | 7.07 |
| 4 | 20.95 | 0.20 | 9.52 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.78 mL · 25.0 °C
3. Rót dung dịch ZnSO4 · 2.00 mL — 16.2 s · 27.78 mL · 25.0 °C
4. Tìm ZnS tại vùng giọt chạm mẫu — 18.3 s · 27.78 mL · 25.0 °C
5. Nhỏ bằng pipet Na2S · 0.200 mL — 20.8 s · 27.93 mL · 25.0 °C · Na2S đã vào bình 75.0% · Pha rắn 6.96 mg
6. Dừng cấp Na2S · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.98 mL · 25.0 °C · Pha rắn 9.74 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2S — 28.0 s · 27.98 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2S · 1.80 mL — 31.0 s · 29.73 mL · 25.5 °C · Na2S đã vào bình 97.4% · Pha rắn 88.6 mg
9. Ngừng thêm Na2S và quan sát mẫu sau khi trộn — 33.3 s · 29.78 mL · 25.6 °C · Pha rắn 97.4 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.78 mL · 25.5 °C · Pha rắn 97.4 mg
11. Theo dõi sự hình thành ZnS (rắn) — 39.4 s · 29.78 mL · 25.5 °C · Pha rắn 97.4 mg
12. So sánh lượng ZnS sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.78 mL · 25.5 °C · Pha rắn 97.4 mg

**Dự kiến** Tạo kết tủa trắng của kẽm sunfua ZnS (muối sunfua duy nhất của kim loại chuyển tiếp có màu trắng).

**Giải thích** Zn2+ phản ứng với ion sunfua S 2- tạo kết tủa ZnS có Ksp = 1.6 x 10^-24.

## 82. AgNO3 + K2CrO4 · agno3_k2cro4

Kết tủa · 2AgNO3(aq) + K2CrO4(aq) -> Ag2CrO4(s) + 2KNO3(aq)

**Dạng ion** 2Ag+(aq) + CrO4(2-)(aq) -> Ag2CrO4(s)

**Lượt chạy** 45.4 s · 25.0–25.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận K2CrO4
- 19.15 s · Xuất hiện Ag2CrO4 · 0.246 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 13.0 mg kết tủa.
- 28.88 s · Tiếp nhận K2CrO4

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 3.01 |
| 2 | 19.75 | 0.10 | 6.31 |
| 3 | 20.35 | 0.15 | 9.63 |
| 4 | 20.95 | 0.20 | 13.0 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CrO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 4.45 mL — 8.9 s · 4.45 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 24.45 mL · 25.0 °C
4. Tìm Ag2CrO4 tại vùng giọt chạm mẫu — 18.3 s · 24.45 mL · 25.0 °C
5. Nhỏ bằng pipet K2CrO4 · 0.200 mL — 20.8 s · 24.60 mL · 25.0 °C · K2CrO4 đã vào bình 75.0% · Pha rắn 9.47 mg
6. Dừng cấp K2CrO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.65 mL · 25.0 °C · Pha rắn 13.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CrO4 — 28.0 s · 24.65 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CrO4 · 4.80 mL — 31.0 s · 29.32 mL · 25.3 °C · K2CrO4 đã vào bình 97.4% · Pha rắn 300 mg
9. Ngừng thêm K2CrO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.45 mL · 25.4 °C · Pha rắn 332 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.45 mL · 25.4 °C · Pha rắn 332 mg
11. Theo dõi sự hình thành Ag2CrO4 (rắn) — 39.4 s · 29.45 mL · 25.4 °C · Pha rắn 332 mg
12. So sánh lượng Ag2CrO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.45 mL · 25.3 °C · Pha rắn 332 mg

**Dự kiến** Tạo kết tủa màu đỏ gạch (brick-red) đặc trưng của bạc cromat, chỉ thị phương pháp chuẩn độ Mohr.

**Giải thích** Tích số tan Ksp = 1.1 x 10^-12, kết tủa đỏ gạch xuất hiện ngay sau khi toàn bộ ion halogen kết tủa.

## 83. BaCl2 + K2CrO4 · bacl2_k2cro4

Kết tủa · BaCl2(aq) + K2CrO4(aq) -> BaCrO4(s) + 2KCl(aq)

**Dạng ion** Ba(2+)(aq) + CrO4(2-)(aq) -> BaCrO4(s)

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận K2CrO4
- 19.15 s · Xuất hiện BaCrO4 · 0.142 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.68 mg kết tủa.
- 28.88 s · Tiếp nhận K2CrO4

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.11 |
| 2 | 19.75 | 0.10 | 4.59 |
| 3 | 20.35 | 0.15 | 7.12 |
| 4 | 20.95 | 0.20 | 9.68 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CrO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.7 mL — 8.9 s · 19.70 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 24.70 mL · 25.0 °C
4. Tìm BaCrO4 tại vùng giọt chạm mẫu — 18.3 s · 24.70 mL · 25.0 °C
5. Nhỏ bằng pipet K2CrO4 · 0.200 mL — 20.8 s · 24.85 mL · 25.0 °C · K2CrO4 đã vào bình 75.0% · Pha rắn 6.96 mg
6. Dừng cấp K2CrO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.90 mL · 25.0 °C · Pha rắn 10.1 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CrO4 — 28.0 s · 24.90 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CrO4 · 4.80 mL — 31.0 s · 29.57 mL · 25.1 °C · K2CrO4 đã vào bình 97.4% · Pha rắn 221 mg
9. Ngừng thêm K2CrO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.70 mL · 25.1 °C · Pha rắn 253 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.70 mL · 25.1 °C · Pha rắn 253 mg
11. Theo dõi sự hình thành BaCrO4 (rắn) — 39.4 s · 29.70 mL · 25.1 °C · Pha rắn 253 mg
12. So sánh lượng BaCrO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.70 mL · 25.1 °C · Pha rắn 253 mg

**Dự kiến** Tạo kết tủa màu vàng chanh mịn của bari cromat, không tan trong axit axetic.

**Giải thích** Ksp = 1.2 x 10^-10 cho phép phân biệt Ba2+ với Sr2+ và Ca2+ trong phân tích định tính.

## 84. Pb(NO3)2 + K2CrO4 · pbno32_k2cro4

Kết tủa · Pb(NO3)2(aq) + K2CrO4(aq) -> PbCrO4(s) + 2KNO3(aq)

**Dạng ion** Pb(2+)(aq) + CrO4(2-)(aq) -> PbCrO4(s)

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận K2CrO4
- 19.15 s · Xuất hiện PbCrO4 · 0.240 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 12.6 mg kết tủa.
- 28.88 s · Tiếp nhận K2CrO4

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.94 |
| 2 | 19.75 | 0.10 | 6.15 |
| 3 | 20.35 | 0.15 | 9.38 |
| 4 | 20.95 | 0.20 | 12.6 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CrO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.6 mL — 8.9 s · 19.65 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 24.65 mL · 25.0 °C
4. Tìm PbCrO4 tại vùng giọt chạm mẫu — 18.3 s · 24.65 mL · 25.0 °C
5. Nhỏ bằng pipet K2CrO4 · 0.200 mL — 20.8 s · 24.80 mL · 25.0 °C · K2CrO4 đã vào bình 75.0% · Pha rắn 9.23 mg
6. Dừng cấp K2CrO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.85 mL · 25.0 °C · Pha rắn 12.9 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CrO4 — 28.0 s · 24.85 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CrO4 · 4.80 mL — 31.0 s · 29.52 mL · 25.2 °C · K2CrO4 đã vào bình 97.4% · Pha rắn 292 mg
9. Ngừng thêm K2CrO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.65 mL · 25.3 °C · Pha rắn 323 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.65 mL · 25.3 °C · Pha rắn 323 mg
11. Theo dõi sự hình thành PbCrO4 (rắn) — 39.4 s · 29.65 mL · 25.3 °C · Pha rắn 323 mg
12. So sánh lượng PbCrO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.65 mL · 25.3 °C · Pha rắn 323 mg

**Dự kiến** Tạo kết tủa màu vàng tươi rực rỡ (vàng crom - chrome yellow), phẩm màu họa sĩ cổ điển.

**Giải thích** Tích số tan Ksp = 2.8 x 10^-13 cực nhỏ, tan trong kiềm đặc do tính lưỡng tính.

## 85. Pb(NO3)2 + Na2SO4 · pbno32_na2so4

Kết tủa · Pb(NO3)2(aq) + Na2SO4(aq) -> PbSO4(s) + 2NaNO3(aq)

**Dạng ion** Pb(2+)(aq) + SO4(2-)(aq) -> PbSO4(s)

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận Na2SO4
- 19.15 s · Xuất hiện PbSO4 · 0.170 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 11.6 mg kết tủa.
- 28.88 s · Tiếp nhận Na2SO4

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.53 |
| 2 | 19.75 | 0.10 | 5.50 |
| 3 | 20.35 | 0.15 | 8.52 |
| 4 | 20.95 | 0.20 | 11.6 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2SO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.6 mL — 8.9 s · 19.65 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 24.65 mL · 25.0 °C
4. Tìm PbSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.65 mL · 25.0 °C
5. Nhỏ bằng pipet Na2SO4 · 0.200 mL — 20.8 s · 24.80 mL · 25.0 °C · Na2SO4 đã vào bình 75.0% · Pha rắn 8.33 mg
6. Dừng cấp Na2SO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.85 mL · 24.9 °C · Pha rắn 12.1 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2SO4 — 28.0 s · 24.85 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2SO4 · 4.80 mL — 31.0 s · 29.52 mL · 25.0 °C · Na2SO4 đã vào bình 97.4% · Pha rắn 264 mg
9. Ngừng thêm Na2SO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.65 mL · 25.0 °C · Pha rắn 303 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.64 mL · 25.0 °C · Pha rắn 303 mg
11. Theo dõi sự hình thành PbSO4 (rắn) — 39.4 s · 29.64 mL · 25.0 °C · Pha rắn 303 mg
12. So sánh lượng PbSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.64 mL · 25.0 °C · Pha rắn 303 mg

**Dự kiến** Tạo kết tủa trắng nặng của chì sunfat, tan trong amoni axetat đặc.

**Giải thích** Tích số tan Ksp = 1.6 x 10^-8, chì sunfat là chất điện cực trong ắc quy chì-axit.

## 86. CuSO4 + KI · cuso4_ki

Kết tủa · 2CuSO4(aq) + 4KI(aq) -> 2CuI(s) + I2(aq) + 2K2SO4(aq)

**Dạng ion** 2Cu(2+)(aq) + 4I-(aq) -> 2CuI(s) + I2(aq)

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.15 s · Tiếp nhận KI
- 19.15 s · Xuất hiện CuI · 0.134 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.09 mg kết tủa.
- 28.88 s · Tiếp nhận KI

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.98 |
| 2 | 19.75 | 0.10 | 4.31 |
| 3 | 20.35 | 0.15 | 6.69 |
| 4 | 20.95 | 0.20 | 9.09 |

1. Kiểm tra màu mẫu đồng(II) và dung dịch iodua riêng biệt — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.4 mL — 8.9 s · 17.40 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 4.00 mL — 16.2 s · 21.40 mL · 25.0 °C
4. Phân biệt CuI rắn với màu iốt trong dung dịch — 18.3 s · 21.40 mL · 25.0 °C
5. Nhỏ bằng pipet KI · 0.200 mL — 20.8 s · 21.55 mL · 25.0 °C · KI đã vào bình 75.0% · Pha rắn 6.54 mg
6. Dừng cấp KI · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 21.60 mL · 25.0 °C · Pha rắn 9.52 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KI — 28.0 s · 21.60 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KI · 7.80 mL — 31.0 s · 29.20 mL · 25.1 °C · KI đã vào bình 97.4% · Pha rắn 331 mg
9. Ngừng thêm KI và quan sát mẫu sau khi trộn — 33.3 s · 29.40 mL · 25.1 °C · Pha rắn 381 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.40 mL · 25.1 °C · Pha rắn 381 mg
11. Theo dõi sự hình thành CuI (rắn) — 39.4 s · 29.40 mL · 25.1 °C · Pha rắn 381 mg
12. Đối chiếu cả hai sản phẩm của quá trình oxi hóa–khử — 45.1 s · 29.40 mL · 25.1 °C · Pha rắn 381 mg

**Dự kiến** Dung dịch màu xanh lam lập tức chuyển thành huyền phù màu nâu thẫm gồm kết tủa trắng ngà CuI lẫn trong dung dịch iot I2.

**Giải thích** Cu2+ oxy hóa I- thành I2 tự do đồng thời bị khử thành kết tủa đồng(I) iotua CuI không tan.

## 87. Zn + AgNO3 · zn_agno3

Tạo kim loại · Zn(s) + 2AgNO3(aq) -> Zn(NO3)2(aq) + 2Ag(s)

**Dạng ion** Zn(s) + 2Ag+(aq) -> Zn(2+)(aq) + 2Ag(s)

**Lượt chạy** 42.7 s · 25.0–27.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.00 s · Tiếp nhận Zn
- 19.00 s · Xuất hiện Ag · 0.0673 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Zn trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.60 mL — 8.9 s · 9.60 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 29.60 mL · 25.0 °C
4. Quan sát vị trí Ag bám trên Zn — 18.3 s · 29.60 mL · 25.0 °C
5. Chuyển chất rắn Zn · 0.0654 g — 21.3 s · 29.60 mL · 25.8 °C · Zn đã vào bình 95.5% · Zn 39.5 mg · Ag 75.5 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.60 mL · 26.6 °C · Zn 18.3 mg · Ag 155 mg
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.60 mL · 27.1 °C · Zn 3.42 mg · Ag 204 mg
8. Theo dõi sự hình thành Ag (rắn) — 36.6 s · 29.60 mL · 27.2 °C · Ag 216 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 39.4 s · 29.60 mL · 27.2 °C · Ag 216 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Ag mới bám với màu của dung dịch còn lại — 42.4 s · 29.60 mL · 27.2 °C · Ag 216 mg

**Dự kiến** Trên bề mặt kẽm mọc nhanh các bụi tinh thể bạc dạng lông chim rẽ nhánh rậm rạp màu xám sáng đến trắng bạc dễ gãy (dày và tơi hơn cây bạc trên đồng).

**Giải thích** Zn (-0.76 V) có thế khử chuẩn âm hơn nhiều so với Ag+ (+0.80 V, ΔE° = +1.56 V): quá thế cao thúc đẩy khuếch tán hạn chế tạo bụi nhánh lông chim rậm thay vì kim đơn dài như trên Cu.

## 88. KMnO4 + Na2C2O4 + H2SO4 · kmno4_na2c2o4_titration

Tạo khí / khói · 2KMnO4(aq) + 5Na2C2O4(aq) + 8H2SO4(aq) -> K2SO4(aq) + 2MnSO4(aq) + 5Na2SO4(aq) + 10CO2(g) + 8H2O(l)

**Dạng ion** 2MnO4-(aq) + 5C2O4(2-)(aq) + 16H+(aq) -> 2Mn(2+)(aq) + 10CO2(g) + 8H2O(l)

**Lượt chạy** 80.1 s · 25.0–60.0 °C.

- 4.47 s · Tiếp nhận Na2C2O4
- 11.78 s · Tiếp nhận H2SO4
- 50.68 s · Mẫu oxalat đã làm ấm · 60.0 °C · Mở buret sau khi tắt đế điện
- 53.58 s · Tiếp nhận KMnO4
- 53.58 s · Bắt đầu sinh khí CO2

1. Đối chiếu mẫu và môi trường axit trước khi đưa chất oxi hóa vào — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch Na2C2O4 · 8.75 mL — 8.9 s · 8.75 mL · 25.0 °C
3. Rót dung dịch H2SO4 · 3.78 mL — 16.2 s · 12.52 mL · 25.0 °C
4. Làm ấm oxalat trong môi trường axit rồi tắt gia nhiệt — 50.5 s · 12.52 mL · 59.8 °C
5. Theo dõi sự mất màu của từng phần chất oxi hóa — 52.7 s · 12.52 mL · 59.7 °C
6. Định lượng bằng buret KMnO4 · 16.9 mL — 59.7 s · 29.23 mL · 43.0 °C · KMnO4 đã vào bình 98.8% · CO2 tự do đã sinh ≈ 3.75 mmol
7. Giảm tốc, so màu sau từng giọt KMnO₄ — 62.7 s · 29.38 mL · 45.0 °C · KMnO4 đã vào bình 99.7% · CO2 tự do đã sinh ≈ 6.16 mmol
8. Đóng khóa và ghi thể tích đã nhận trong bình — 64.9 s · 29.43 mL · 45.9 °C · CO2 tự do đã sinh ≈ 7.32 mmol
9. Theo dõi màu tím còn lại và bọt khí CO₂. Bài cấp lượng hữu hạn, không ép xuất hiện màu hồng bền. — 69.0 s · 29.43 mL · 46.9 °C · CO2 tự do đã sinh ≈ 8.62 mmol
10. Theo dõi sự hình thành CO2 (khí) — 74.0 s · 29.43 mL · 47.9 °C · CO2 tự do đã sinh ≈ 10.0 mmol
11. Phân biệt màu thoáng qua với lượng thuốc thử dư bền sau khi trộn — 79.8 s · 29.43 mL · 47.7 °C · CO2 tự do đã sinh ≈ 10.0 mmol

**Dự kiến** Màu tím sẫm của KMnO4 mất màu dần khi chuẩn độ trong dung dịch axit nóng, đồng thời sinh bọt khí CO2 li ti.

**Giải thích** Phương pháp chuẩn độ pemanganat kinh điển chuẩn hóa nồng độ dung dịch KMnO4 bằng chất chuẩn gốc natri oxalat.

## 89. Mg + CuSO4 · mg_cuso4

Tạo kim loại · Mg(s) + CuSO4(aq) -> MgSO4(aq) + Cu(s)

**Dạng ion** Mg(s) + Cu(2+)(aq) -> Mg(2+)(aq) + Cu(s)

**Lượt chạy** 39.0 s · 25.0–28.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.33 s · Tiếp nhận Mg
- 19.33 s · Xuất hiện Cu · 0.272 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Mg trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.90 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 2.00 mL — 16.2 s · 29.90 mL · 25.0 °C
4. Quan sát vị trí Cu bám trên Mg — 18.3 s · 29.90 mL · 25.0 °C
5. Chuyển chất rắn Mg · 0.0243 g — 20.8 s · 29.90 mL · 26.2 °C · Mg đã vào bình 66.7% · Mg 7.53 mg · Cu 22.7 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.9 s · 29.90 mL · 27.9 °C · Mg 3.06 mg · Cu 55.5 mg
7. Mẫu ở nhiệt độ thường. Mg đẩy Cu khỏi dung dịch CuSO4 khi tiếp xúc; màng bề mặt ảnh hưởng tốc độ. — 27.0 s · 29.90 mL · 28.2 °C · Mg 0.131 mg · Cu 63.2 mg
8. Theo dõi sự hình thành Cu (rắn) — 32.8 s · 29.89 mL · 28.2 °C · Cu 63.5 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 35.7 s · 29.89 mL · 28.2 °C · Cu 63.5 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Cu mới bám với màu của dung dịch còn lại — 38.7 s · 29.89 mL · 28.1 °C · Cu 63.5 mg

**Dự kiến** Bề mặt magie sủi bọt khí H₂ phụ mạnh, tỏa nhiệt nóng cốc và lập tức phủ lớp đồng bột xốp màu nâu đen/bồ hóng bám tơi trong khi dung dịch mất màu xanh lam.

**Giải thích** Mg có thế điện cực cực âm (-2.37 V, ΔE° = +2.71 V, −536 kJ/mol): tạo mầm cực nhanh kèm khí H₂ từ Mg + H₂O làm đồng kết tủa dạng bột siêu mịn tối màu thay vì màng đỏ mịn.

## 90. KI + Cl2 · ki_cl2

Biến đổi khác · 2KI(aq) + Cl2(aq) -> 2KCl(aq) + I2(aq)

**Dạng ion** 2I-(aq) + Cl2(aq) -> 2Cl-(aq) + I2(aq)

**Lượt chạy** 42.4 s · 24.9–26.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận KI
- 19.15 s · Tiếp nhận Cl2
- 19.22 s · Mốc 1 µmol · I2 tạo thành 0,0011 mmol
- 19.65 s · Sau giọt 1 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · I2 tạo thành 0,00243 mmol
- 20.25 s · Sau giọt 2 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · I2 tạo thành 0,00493 mmol
- 20.85 s · Sau giọt 3 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · I2 tạo thành 0,00743 mmol
- 21.45 s · Sau giọt 4 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · I2 tạo thành 0,00994 mmol
- 25.87 s · Tiếp nhận Cl2
- 27.20 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cl2 trong bình 0,083 mmol · I2 tạo thành 0,506 mmol
- 34.35 s · Kết quả mô hình · Cl2 trong bình <0,001 mmol · I2 tạo thành 1 mmol

1. Ghi màu dung dịch ban đầu trong mô hình kín — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 5.80 mL — 8.9 s · 5.80 mL · 25.0 °C
3. Rót dung dịch KI · 4.00 mL — 16.2 s · 9.80 mL · 25.0 °C
4. Đối chiếu màu ở vùng tiếp xúc với màu sau khi trộn đều — 18.3 s · 9.80 mL · 24.9 °C
5. Nhỏ bằng pipet Cl2 · 0.200 mL — 20.8 s · 9.95 mL · 25.0 °C · Cl2 đã vào bình 75.0%
6. Dừng cấp Cl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 22.9 s · 10.00 mL · 25.0 °C
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Cl2 — 25.0 s · 10.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Cl2 · 19.8 mL — 28.0 s · 29.29 mL · 25.9 °C · Cl2 đã vào bình 97.4%
9. Ngừng thêm Cl2 và quan sát mẫu sau khi trộn — 30.3 s · 29.80 mL · 26.0 °C
10. Mẫu ở nhiệt độ thường. — 34.3 s · 29.80 mL · 26.0 °C
11. Theo dõi màu nâu khi clor oxi hóa iodua — 36.3 s · 29.80 mL · 26.0 °C
12. Xác định cặp halogen và ion halogenua đã chuyển hóa theo phương trình — 42.1 s · 29.80 mL · 26.0 °C

**Dự kiến** Dung dịch không màu lập tức đổi sang màu nâu đỏ thẫm do giải phóng iot tự do (tạo phức I3-).

**Giải thích** Clo có độ âm điện và thế oxy hóa (+1.36V) cao hơn iot (+0.54V), đẩy iot ra khỏi muối.

## 91. KBr + Cl2 · kbr_cl2

Biến đổi khác · 2KBr(aq) + Cl2(aq) -> 2KCl(aq) + Br2(aq)

**Dạng ion** 2Br-(aq) + Cl2(aq) -> 2Cl-(aq) + Br2(aq)

**Lượt chạy** 42.4 s · 24.9–25.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận KBr
- 19.15 s · Tiếp nhận Cl2
- 19.25 s · Mốc 1 µmol · Br2 tạo thành 0,00104 mmol
- 19.65 s · Sau giọt 1 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · Br2 tạo thành 0,00227 mmol
- 20.25 s · Sau giọt 2 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · Br2 tạo thành 0,00476 mmol
- 20.85 s · Sau giọt 3 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · Br2 tạo thành 0,00726 mmol
- 21.45 s · Sau giọt 4 Cl2 khoảng 0,5 s · Cl2 trong bình <0,001 mmol · Br2 tạo thành 0,00977 mmol
- 25.87 s · Tiếp nhận Cl2
- 27.27 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cl2 trong bình 0,125 mmol · Br2 tạo thành 0,505 mmol
- 34.35 s · Kết quả mô hình · Cl2 trong bình <0,001 mmol · Br2 tạo thành 1 mmol

1. Ghi màu dung dịch ban đầu trong mô hình kín — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 5.84 mL — 8.9 s · 5.84 mL · 25.0 °C
3. Rót dung dịch KBr · 4.00 mL — 16.2 s · 9.84 mL · 25.0 °C
4. Đối chiếu màu ở vùng tiếp xúc với màu sau khi trộn đều — 18.3 s · 9.84 mL · 24.9 °C
5. Nhỏ bằng pipet Cl2 · 0.200 mL — 20.8 s · 9.99 mL · 24.9 °C · Cl2 đã vào bình 75.0%
6. Dừng cấp Cl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 22.9 s · 10.04 mL · 25.0 °C
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Cl2 — 25.0 s · 10.04 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Cl2 · 19.8 mL — 28.0 s · 29.33 mL · 25.4 °C · Cl2 đã vào bình 97.4%
9. Ngừng thêm Cl2 và quan sát mẫu sau khi trộn — 30.3 s · 29.84 mL · 25.4 °C
10. Mẫu ở nhiệt độ thường. — 34.3 s · 29.84 mL · 25.4 °C
11. Quan sát màu da cam của brom khi bromua bị oxi hóa — 36.3 s · 29.84 mL · 25.4 °C
12. Xác định cặp halogen và ion halogenua đã chuyển hóa theo phương trình — 42.1 s · 29.84 mL · 25.4 °C

**Dự kiến** Dung dịch lập tức chuyển sang màu vàng cam hổ phách đặc trưng của nước brom.

**Giải thích** Clo đẩy brom ra khỏi dung dịch muối bromua theo quy luật tính phi kim halogen giảm dần.

## 92. Na2S2O3 + I2 · na2s2o3_i2

Biến đổi khác · 2Na2S2O3(aq) + I2(aq) -> Na2S4O6(aq) + 2NaI(aq)

**Dạng ion** 2S2O3(2-)(aq) + I2(aq) -> S4O6(2-)(aq) + 2I-(aq)

**Lượt chạy** 35.1 s · 25.0–25.4 °C.

- 4.47 s · Tiếp nhận I2
- 11.83 s · Tiếp nhận Na2S2O3
- 11.87 s · Mốc 1 µmol · Na2S4O6 tạo thành 0,00123 mmol
- 12.33 s · Sau giọt 1 Na2S2O3 khoảng 0,5 s · I2 trong bình 0,996 mmol · Na2S4O6 tạo thành 0,00407 mmol
- 12.93 s · Sau giọt 2 Na2S2O3 khoảng 0,5 s · I2 trong bình 0,992 mmol · Na2S4O6 tạo thành 0,00826 mmol
- 13.53 s · Sau giọt 3 Na2S2O3 khoảng 0,5 s · I2 trong bình 0,988 mmol · Na2S4O6 tạo thành 0,0124 mmol
- 14.13 s · Sau giọt 4 Na2S2O3 khoảng 0,5 s · I2 trong bình 0,983 mmol · Na2S4O6 tạo thành 0,0166 mmol
- 18.55 s · Tiếp nhận Na2S2O3
- 19.88 s · Đạt ít nhất một nửa lượng theo tỉ lượng · I2 trong bình 0,49 mmol · Na2S4O6 tạo thành 0,51 mmol
- 27.03 s · Kết quả mô hình · I2 trong bình <0,001 mmol · Na2S4O6 tạo thành 1 mmol

1. Ghi màu dung dịch ban đầu trong mô hình kín — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch I2 · 17.8 mL — 8.9 s · 17.82 mL · 25.0 °C
3. Đối chiếu màu ở vùng tiếp xúc với màu sau khi trộn đều — 10.9 s · 17.82 mL · 25.0 °C
4. Nhỏ bằng pipet Na2S2O3 · 0.200 mL — 13.5 s · 17.97 mL · 25.0 °C · Na2S2O3 đã vào bình 75.0%
5. Dừng cấp Na2S2O3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 15.6 s · 18.02 mL · 25.0 °C
6. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2S2O3 — 17.7 s · 18.02 mL · 25.0 °C
7. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2S2O3 · 11.7 mL — 20.7 s · 29.46 mL · 25.3 °C · Na2S2O3 đã vào bình 97.4%
8. Ngừng thêm Na2S2O3 và quan sát mẫu sau khi trộn — 22.9 s · 29.76 mL · 25.4 °C
9. Mẫu ở nhiệt độ thường. — 27.0 s · 29.76 mL · 25.4 °C
10. Theo dõi lượng iốt còn lại khi thiosunfat chuyển thành tetrathionat — 29.0 s · 29.76 mL · 25.4 °C
11. Xác định cặp halogen và ion halogenua đã chuyển hóa theo phương trình — 34.8 s · 29.76 mL · 25.3 °C

**Dự kiến** Màu nâu đỏ của iot bị mất màu nhanh chóng, dung dịch trở nên hoàn toàn trong suốt không màu.

**Giải thích** Thiosunfat khử định lượng iot thành iotua không màu, bản thân bị oxy hóa thành tetrationat S4O6 2-.

## 93. H2O2 + KI + H2SO4 · h2o2_ki_h2so4

Biến đổi khác · H2O2(aq) + 2KI(aq) + H2SO4(aq) -> I2(aq) + K2SO4(aq) + 2H2O(l)

**Dạng ion** H2O2 + 2I- + 2H+ -> I2 + 2H2O

**Lượt chạy** 72.2 s · 25.0–26.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận H2O2
- 17.95 s · Tiếp nhận KI
- 25.27 s · Tiếp nhận H2SO4
- 25.47 s · Mốc 1 µmol · I2 tạo thành 0,00124 mmol
- 27.42 s · Đạt ít nhất một nửa lượng theo tỉ lượng · KI trong bình 0,991 mmol · I2 tạo thành 0,505 mmol
- 64.13 s · Kết quả mô hình · KI trong bình <0,001 mmol · I2 tạo thành 1 mmol

1. Ghi trạng thái ban đầu của KI — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 24.6 mL — 8.9 s · 24.63 mL · 25.0 °C
3. Nhỏ bằng pipet H2O2 · 0.102 mL — 14.9 s · 24.73 mL · 25.0 °C
4. Rót dung dịch KI · 4.00 mL — 22.4 s · 28.73 mL · 25.0 °C
5. Theo dõi lượng iốt khi iodua bị oxi hóa trong môi trường axit — 24.4 s · 28.73 mL · 25.0 °C
6. Rót dung dịch H2SO4 · 1.00 mL — 27.4 s · 29.70 mL · 25.8 °C · H2SO4 đã vào bình 97.4%
7. Ngừng thêm H2SO4 và quan sát mẫu sau khi trộn — 29.7 s · 29.73 mL · 26.4 °C
8. Mẫu ở nhiệt độ thường. — 33.7 s · 29.73 mL · 26.5 °C
9. Theo dõi lượng iốt khi iodua bị oxi hóa trong môi trường axit — 66.0 s · 29.73 mL · 26.4 °C
10. So sánh lượng KI còn lại với I2 tạo thành — 71.9 s · 29.73 mL · 26.4 °C

**Dự kiến** Dung dịch không màu dần dần chuyển sang màu vàng rồi đậm dần thành nâu thẫm của iot tự do.

**Giải thích** Hiđro peoxit trong môi trường axit là chất oxy hóa mạnh (E = +1.77V), oxy hóa chậm I- thành I2.

## 94. FeSO4 + KMnO4 + H2SO4 · feso4_kmno4_h2so4

Biến đổi khác · 10FeSO4(aq) + 2KMnO4(aq) + 8H2SO4(aq) -> 5Fe2(SO4)3(aq) + 2MnSO4(aq) + K2SO4(aq) + 8H2O(l)

**Dạng ion** 5Fe(2+) + MnO4- + 8H+ -> 5Fe(3+) + Mn(2+) + 4H2O

**Lượt chạy** 42.4 s · 25.0–32.5 °C.

- 4.47 s · Tiếp nhận FeSO4
- 11.78 s · Tiếp nhận H2SO4
- 19.15 s · Tiếp nhận KMnO4
- 19.18 s · Mốc 1 µmol · MnSO4 tạo thành 0,00139 mmol
- 19.65 s · Sau giọt 1 KMnO4 khoảng 0,5 s · KMnO4 trong bình 0,00146 mmol · MnSO4 tạo thành 0,00729 mmol
- 20.25 s · Sau giọt 2 KMnO4 khoảng 0,5 s · KMnO4 trong bình 0,00164 mmol · MnSO4 tạo thành 0,0159 mmol
- 20.85 s · Sau giọt 3 KMnO4 khoảng 0,5 s · KMnO4 trong bình 0,00167 mmol · MnSO4 tạo thành 0,0246 mmol
- 21.45 s · Sau giọt 4 KMnO4 khoảng 0,5 s · KMnO4 trong bình 0,00157 mmol · MnSO4 tạo thành 0,0334 mmol
- 25.87 s · Tiếp nhận KMnO4
- 27.33 s · Đạt ít nhất một nửa lượng theo tỉ lượng · KMnO4 trong bình 0,326 mmol · MnSO4 tạo thành 1,02 mmol
- 34.35 s · Kết quả mô hình · KMnO4 trong bình <0,001 mmol · MnSO4 tạo thành 2 mmol

1. Xác định màu của permanganat và môi trường phản ứng trong bài — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch FeSO4 · 15.1 mL — 8.9 s · 15.07 mL · 25.0 °C
3. Rót dung dịch H2SO4 · 2.77 mL — 16.2 s · 17.84 mL · 25.0 °C
4. Quan sát màu tím tại vùng tiếp xúc rồi đối chiếu với toàn mẫu — 18.3 s · 17.84 mL · 25.0 °C
5. Nhỏ bằng pipet KMnO4 · 0.200 mL — 20.8 s · 17.99 mL · 25.1 °C · KMnO4 đã vào bình 75.0%
6. Dừng cấp KMnO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 22.9 s · 18.04 mL · 25.2 °C
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KMnO4 — 25.0 s · 18.04 mL · 25.2 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KMnO4 · 11.2 mL — 28.0 s · 28.98 mL · 31.5 °C · KMnO4 đã vào bình 97.4%
9. Ngừng thêm KMnO4 và quan sát mẫu sau khi trộn — 30.3 s · 29.27 mL · 32.5 °C
10. Mẫu ở nhiệt độ thường. — 34.3 s · 29.27 mL · 32.4 °C
11. Theo dõi lượng thuốc tím còn lại và sự hình thành Mn(II) — 36.3 s · 29.27 mL · 32.4 °C
12. Kiểm tra lượng permanganat còn lại trước khi kết luận chất nào dư — 42.1 s · 29.27 mL · 32.3 °C

**Dự kiến** Màu tím đặc trưng của thuốc tím KMnO4 bị mất màu ngay khi nhỏ vào, chuyển thành màu vàng rơm nhạt của Fe3+.

**Giải thích** Fe2+ khử ion MnO4- trong môi trường axit về Mn2+ không màu, bản thân chuyển thành Fe3+ màu vàng.

## 95. K2Cr2O7 + C2H5OH + H2SO4 · k2cr2o7_c2h5oh_h2so4

Biến đổi khác · K2Cr2O7(aq) + 3C2H5OH(aq) + 4H2SO4(aq) -> Cr2(SO4)3(aq) + 3CH3CHO(aq) + K2SO4(aq) + 7H2O(l)

**Dạng ion** Cr2O7(2-) + 3CH3CH2OH + 8H+ -> 2Cr(3+) + 3CH3CHO + 7H2O

**Lượt chạy** 55.7 s · 25.0–29.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận K2Cr2O7
- 19.15 s · Tiếp nhận C2H5OH
- 25.87 s · Tiếp nhận H2SO4
- 26.07 s · Mốc 1 µmol · Cr2(SO4)3 tạo thành 0,00105 mmol
- 28.17 s · Đạt ít nhất một nửa lượng theo tỉ lượng · K2Cr2O7 trong bình 0,495 mmol · Cr2(SO4)3 tạo thành 0,505 mmol
- 47.65 s · Kết quả mô hình · K2Cr2O7 trong bình 0 mmol · Cr2(SO4)3 tạo thành 1 mmol

1. Ghi trạng thái ban đầu của K2Cr2O7 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 15.4 mL — 8.9 s · 15.41 mL · 25.0 °C
3. Rót dung dịch K2Cr2O7 · 10.0 mL — 16.2 s · 25.41 mL · 25.0 °C
4. Nhỏ bằng pipet C2H5OH · 0.182 mL — 23.0 s · 25.60 mL · 25.0 °C
5. Theo dõi màu da cam giảm khi Cr(VI) chuyển thành Cr(III) — 25.0 s · 25.60 mL · 25.0 °C
6. Rót dung dịch H2SO4 · 4.00 mL — 28.0 s · 29.49 mL · 27.3 °C · H2SO4 đã vào bình 97.4%
7. Ngừng thêm H2SO4 và quan sát mẫu sau khi trộn — 30.3 s · 29.60 mL · 29.4 °C
8. Mẫu ở nhiệt độ thường. — 34.3 s · 29.60 mL · 29.9 °C
9. Theo dõi màu da cam giảm khi Cr(VI) chuyển thành Cr(III) — 49.6 s · 29.60 mL · 29.7 °C
10. So sánh lượng K2Cr2O7 còn lại với Cr2(SO4)3 tạo thành — 55.4 s · 29.60 mL · 29.7 °C

**Dự kiến** Dung dịch màu cam đỏ đicromat chuyển sang màu xanh lục ngọc của ion crom(III) Cr3+, tỏa mùi aldehyde đặc trưng.

**Giải thích** Cồn etanol bị đicromat oxy hóa thành axetanđehit, Cr(VI) màu cam bị khử về Cr(III) màu lục.

## 96. H2O2 + KMnO4 · h2o2_kmno4

Tạo khí / khói · 3H2O2(aq) + 2KMnO4(aq) -> 2MnO2(s) + 2KOH(aq) + 3O2(g) + 2H2O(l)

**Dạng ion** 3H2O2 + 2MnO4- -> 2MnO2(s) + 2OH- + 3O2(g) + 2H2O

**Lượt chạy** 30.6 s · 25.0–27.5 °C.

- 4.47 s · Tiếp nhận H2O2
- 11.78 s · Tiếp nhận KMnO4
- 11.78 s · Bắt đầu sinh khí O2
- 11.83 s · Xuất hiện MnO2 · 0.00151 mg pha rắn

1. Xác định màu của permanganat và môi trường phản ứng trong bài — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O2 · 0.249 mL — 8.9 s · 0.25 mL · 25.0 °C
3. Quan sát màu tím tại vùng tiếp xúc rồi đối chiếu với toàn mẫu — 10.9 s · 0.25 mL · 25.0 °C
4. Rót dung dịch KMnO4 · 29.4 mL — 14.0 s · 28.92 mL · 25.4 °C · KMnO4 đã vào bình 97.4% · MnO2 32.9 mg · O2 tự do đã sinh ≈ 0.567 mmol
5. Ngừng thêm KMnO4 và quan sát mẫu sau khi trộn — 16.2 s · 29.68 mL · 26.3 °C · MnO2 88.0 mg · O2 tự do đã sinh ≈ 1.52 mmol
6. Mẫu ở nhiệt độ thường. — 20.3 s · 29.68 mL · 27.0 °C · MnO2 139 mg · O2 tự do đã sinh ≈ 2.40 mmol
7. Theo dõi sự hình thành MnO2 (rắn), O2 (khí) — 24.5 s · 29.68 mL · 27.5 °C · MnO2 174 mg · O2 tự do đã sinh ≈ 3.00 mmol
8. Kiểm tra lượng permanganat còn lại trước khi kết luận chất nào dư — 30.3 s · 29.68 mL · 27.5 °C · MnO2 174 mg · O2 tự do đã sinh ≈ 3.00 mmol

**Dự kiến** Sủi bọt khí O2 dữ dội, dâng bọt khí cuồn cuộn và xuất hiện bột màu nâu đen MnO2.

**Giải thích** Hiđro peoxit đóng vai trò chất khử đối với KMnO4, giải phóng O2 và MnO2 tự xúc tác.

## 97. Zn + H2SO4 · zn_h2so4_dilute

Tạo khí / khói · Zn(s) + H2SO4(aq) -> ZnSO4(aq) + H2(g)

**Dạng ion** Zn(s) + 2H+(aq) -> Zn(2+)(aq) + H2(g)

**Lượt chạy** 42.7 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4 (dil)
- 19.00 s · Tiếp nhận Zn
- 19.00 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.9 mL — 8.9 s · 28.94 mL · 25.0 °C
3. Rót dung dịch H2SO4 (dil) · 1.00 mL — 16.2 s · 29.94 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Zn — 18.3 s · 29.94 mL · 25.0 °C
5. Chuyển chất rắn Zn · 0.0654 g — 21.3 s · 29.94 mL · 25.3 °C · Zn đã vào bình 95.5% · Zn 39.5 mg · H2 tự do đã sinh ≈ 0.350 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.94 mL · 25.7 °C · Zn 18.3 mg · H2 tự do đã sinh ≈ 0.719 mmol
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.94 mL · 25.9 °C · Zn 3.42 mg · H2 tự do đã sinh ≈ 0.948 mmol
8. Theo dõi sự hình thành H2 (khí) — 36.6 s · 29.94 mL · 25.9 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 42.4 s · 29.94 mL · 25.9 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Hạt kẽm tan dần, sủi bọt khí hiđro H2 đều đặn và liên tục từ bề mặt hạt kim loại.

**Giải thích** Kẽm khử ion H+ của axit sunfuric loãng giải phóng khí H2 trong bình Kipp.

## 98. CaCO3 + HNO3 · caco3_hno3

Tạo khí / khói · CaCO3(s) + 2HNO3(aq) -> Ca(NO3)2(aq) + H2O(l) + CO2(g)

**Dạng ion** CaCO3(s) + 2H+(aq) -> Ca(2+)(aq) + H2O(l) + CO2(g)

**Lượt chạy** 34.3 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận HNO3
- 17.83 s · Tiếp nhận CaCO3
- 17.83 s · Bắt đầu sinh khí CO2

1. Đặt bình rỗng lên cân và trừ bì. Giữ đường thoát CO₂ thông thoáng · Kiểm tra đường thoát khí và trạng thái ban đầu của cacbonat — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.8 mL — 8.9 s · 29.81 mL · 25.0 °C
3. Nhỏ bằng pipet HNO3 · 0.133 mL — 14.9 s · 29.94 mL · 25.0 °C
4. Theo dõi nơi bọt CO₂ xuất hiện khi axit tiếp xúc mẫu — 17.1 s · 29.94 mL · 25.0 °C
5. Chuyển chất rắn CaCO3 · 0.100 g — 20.1 s · 29.94 mL · 25.1 °C · CaCO3 đã vào bình 96.4% · CaCO3 22.6 mg · CO2 tự do đã sinh ≈ 0.739 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.2 s · 29.94 mL · 25.1 °C · CaCO3 0.753 mg · CO2 tự do đã sinh ≈ 0.992 mmol
7. Mẫu ở nhiệt độ thường. — 26.2 s · 29.94 mL · 25.1 °C · CaCO3 0.00989 mg · CO2 tự do đã sinh ≈ 1.00 mmol
8. Theo dõi sự hình thành CO2 (khí) — 28.2 s · 29.94 mL · 25.1 °C · CaCO3 0.00989 mg · CO2 tự do đã sinh ≈ 1.00 mmol
9. Đọc khối lượng còn trên cân sau khi ngừng cấp chất — 31.0 s · 29.94 mL · 25.1 °C · CaCO3 0.00989 mg · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 30.0549 g · CO2 đã thoát 44.00 mg
10. So khối lượng đã cấp với số cân và lượng CO₂ thoát ra. CO₂ còn hòa tan vẫn nằm trong mẫu · Đối chiếu lượng khí sinh ra với mẫu còn lại. Khí hòa tan và khí thoát ra là hai phần khác nhau — 34.0 s · 29.94 mL · 25.1 °C · CaCO3 0.00989 mg · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 30.0549 g · CO2 đã thoát 44.00 mg

**Dự kiến** Mẩu đá vôi tan mạnh, sủi bọt khí cacbonic CO2 nhanh chóng làm đục nước vôi trong.

**Giải thích** Axit nitric mạnh đẩy axit cacbonic yếu ra khỏi muối, sinh khí CO2 và muối tan canxi nitrat.

## 99. Cu + H2SO4 · cu_conc_h2so4

Tạo khí / khói · Cu(s) + 2H2SO4(aq) -> CuSO4(aq) + 2H2O(l) + SO2(g)

**Dạng ion** Cu(s) + 4H+(aq) + 2SO4(2-)(aq) -> Cu(2+)(aq) + SO4(2-)(aq) + 2H2O(l) + SO2(g)

**Lượt chạy** 65.9 s · 25.0–69.5 °C.

- 4.47 s · Tiếp nhận H2SO4 (conc)
- 11.73 s · Tiếp nhận Cu
- 20.03 s · Bắt đầu sinh khí SO2

1. Chỉ quan sát mô hình kín. Phân biệt nồng độ axit ghi trên nhãn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2SO4 (conc) · 1.09 mL — 8.9 s · 1.09 mL · 25.0 °C
3. Theo dõi bề mặt kim loại và sản phẩm khí trong mô hình — 10.9 s · 1.09 mL · 25.0 °C
4. Chuyển chất rắn Cu · 0.635 g — 13.7 s · 1.09 mL · 25.0 °C · Cu đã vào bình 83.3% · Cu 530 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 15.9 s · 1.09 mL · 25.0 °C · Cu 635 mg
6. Gia nhiệt ảo đến 65 °C. — 20.0 s · 1.09 mL · 66.2 °C · Cu 635 mg
7. Theo dõi sự hình thành SO2 (khí) — 59.8 s · 1.09 mL · 68.8 °C · SO2 tự do đã sinh ≈ 10.0 mmol
8. Xác định khí theo phương trình của bài. Không dùng màu khí để suy ra toàn bộ thành phần — 65.6 s · 1.09 mL · 66.7 °C · SO2 tự do đã sinh ≈ 10.0 mmol

**Dự kiến** Khi đun nóng, phôi đồng tan dần, sủi bọt khí SO2 mùi hắc và dung dịch chuyển sang màu xanh lam ngọc.

**Giải thích** Axit sunfuric đặc nóng thể hiện tính oxi hóa mạnh, oxi hóa Cu kim loại lên Cu2+ và sinh SO2.

## 100. (NH4)2SO4 + NaOH · nh42so4_naoh

Tạo khí / khói · (NH4)2SO4(aq) + 2NaOH(aq) -> Na2SO4(aq) + 2H2O(l) + 2NH3(g)

**Dạng ion** 2NH4+(aq) + 2OH-(aq) -> 2NH3(g) + 2H2O(l)

**Lượt chạy** 35.6 s · 24.6–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận (NH4)2SO4
- 19.10 s · Tiếp nhận NaOH
- 19.10 s · Bắt đầu sinh khí NH3

1. Xác định muối amoni và bazơ trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.84 mL · 25.0 °C
3. Rót dung dịch (NH4)2SO4 · 2.00 mL — 16.2 s · 27.84 mL · 25.0 °C
4. Theo dõi lượng NH₃ sinh ra, không nhận biết bằng mùi — 18.3 s · 27.84 mL · 25.0 °C
5. Rót dung dịch NaOH · 2.00 mL — 21.3 s · 29.79 mL · 24.7 °C · NaOH đã vào bình 97.4% · NH3 tự do đã sinh ≈ 1.45 mmol
6. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 23.5 s · 29.84 mL · 24.6 °C · NH3 tự do đã sinh ≈ 1.99 mmol
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.84 mL · 24.6 °C · NH3 tự do đã sinh ≈ 2.00 mmol
8. Theo dõi sự hình thành NH3 (khí) — 29.6 s · 29.84 mL · 24.6 °C · NH3 tự do đã sinh ≈ 2.00 mmol
9. Phân biệt NH₃ hòa tan và phần thoát khỏi dung dịch — 35.3 s · 29.84 mL · 24.6 °C · NH3 tự do đã sinh ≈ 2.00 mmol

**Dự kiến** Tỏa khí amoniac NH3 mùi khai mạnh, khói mỏng bốc lên từ bề mặt khi để gần đũa thủy tinh nhúng HCl đặc.

**Giải thích** Phản ứng đặc trưng dùng để nhận biết ion amoni trong phân bón đạm sunfat.

## 101. CaC2 + H2O · cac2_h2o

Tạo khí / khói · CaC2(s) + 2H2O(l) -> Ca(OH)2(s) + C2H2(g)

**Dạng ion** CaC2(s) + 2H2O(l) -> Ca(OH)2(s) + C2H2(g)

**Lượt chạy** 30.5 s · 25.0–25.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.68 s · Tiếp nhận CaC2
- 11.68 s · Xuất hiện Ca(OH)2 · 0.0690 mg pha rắn
- 11.68 s · Bắt đầu sinh khí C2H2

1. Phân biệt khí đầu vào với khí sản phẩm C2H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Theo dõi sự hình thành Ca(OH)2 (rắn), C2H2 (khí) — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn CaC2 · 0.0641 g — 14.0 s · 29.97 mL · 25.5 °C · CaC2 đã vào bình 95.5% · CaC2 19.0 mg · Ca(OH)2 48.7 mg · C2H2 tự do đã sinh ≈ 0.658 mmol
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 16.0 s · 29.96 mL · 25.7 °C · CaC2 1.76 mg · Ca(OH)2 72.1 mg · C2H2 tự do đã sinh ≈ 0.973 mmol
6. Mẫu ở nhiệt độ thường. Thủy phân khi CaC2 tiếp xúc nước; tạo C2H2 khác với bước mồi đốt khí. — 20.0 s · 29.96 mL · 25.7 °C · CaC2 0.0112 mg · Ca(OH)2 74.1 mg · C2H2 tự do đã sinh ≈ 1.00 mmol
7. Theo dõi sự hình thành Ca(OH)2 (rắn), C2H2 (khí) — 24.3 s · 29.96 mL · 25.7 °C · Ca(OH)2 63.1 mg · C2H2 tự do đã sinh ≈ 1.00 mmol
8. Đối chiếu thời điểm sinh C2H2 với thời điểm nguồn khí giảm — 30.2 s · 29.96 mL · 25.7 °C · Ca(OH)2 50.9 mg · C2H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Mẩu đất đèn CaC2 sủi bọt khí axetilen C2H2 cực kỳ dữ dội, tỏa nhiệt nóng và để lại vôi tôi Ca(OH)2 trắng đục.

**Giải thích** Muối cacbua kim loại bị thủy phân mạnh mẽ tạo khí hidrocacbon không no axetilen.

## 102. Al + NaOH + H2O · al_naoh_h2

Tạo khí / khói · 2Al(s) + 2NaOH(aq) + 2H2O(l) -> 2NaAlO2(aq) + 3H2(g)

**Dạng ion** 2Al(s) + 2OH-(aq) + 2H2O(l) -> 2AlO2-(aq) + 3H2(g)

**Lượt chạy** 50.8 s · 25.0–30.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaOH
- 19.53 s · Tiếp nhận Al
- 19.53 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.92 mL · 25.0 °C
3. Rót dung dịch NaOH · 2.00 mL — 16.2 s · 29.92 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Al — 18.3 s · 29.92 mL · 25.0 °C
5. Chuyển chất rắn Al · 0.0540 g — 20.5 s · 29.92 mL · 26.1 °C · Al đã vào bình 50.0% · Al 15.1 mg · H2 tự do đã sinh ≈ 0.658 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.7 s · 29.92 mL · 29.0 °C · Al 12.5 mg · H2 tự do đã sinh ≈ 2.30 mmol
7. Mẫu ở nhiệt độ thường. Kiềm hòa tan lớp oxit bảo vệ rồi Al phản ứng; thời gian cảm ứng phụ thuộc bề mặt và nồng độ. — 26.8 s · 29.92 mL · 30.0 °C · Al 1.19 mg · H2 tự do đã sinh ≈ 2.93 mmol
8. Theo dõi sự hình thành H2 (khí) — 44.6 s · 29.92 mL · 29.9 °C · H2 tự do đã sinh ≈ 3.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 50.5 s · 29.92 mL · 29.9 °C · H2 tự do đã sinh ≈ 3.00 mmol

**Dự kiến** Nhôm tan mạnh trong dung dịch kiềm nóng, sủi bọt khí H2 dữ dội và dung dịch nóng lên rất nhanh.

**Giải thích** Nhôm có tính khử mạnh và tính lưỡng tính, tan được cả trong axit lẫn bazơ mạnh giải phóng khí H2.

## 103. KCl + H2SO4 · kcl_conc_h2so4

Tạo khí / khói · KCl(s) + H2SO4(aq) -> KHSO4(aq) + HCl(g)

**Dạng ion** Cl-(s) + H2SO4(l) -> HSO4-(aq) + HCl(g)

**Lượt chạy** 35.4 s · 25.0–27.0 °C.

- 4.47 s · Tiếp nhận H2SO4 (conc)
- 11.68 s · Tiếp nhận KCl
- 11.68 s · Bắt đầu sinh khí HCl

1. Phân biệt khí đầu vào với khí sản phẩm HCl trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2SO4 (conc) · 4.35 mL — 8.9 s · 4.35 mL · 25.0 °C
3. Theo dõi sự hình thành HCl (khí) — 10.9 s · 4.35 mL · 25.0 °C
4. Chuyển chất rắn KCl · 0.745 g — 14.0 s · 4.35 mL · 25.7 °C · KCl đã vào bình 95.5% · KCl 451 mg · HCl tự do đã sinh ≈ 3.49 mmol
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 16.0 s · 4.35 mL · 26.5 °C · KCl 208 mg · HCl tự do đã sinh ≈ 7.21 mmol
6. Mẫu ở nhiệt độ thường. Axit đặc đẩy HCl khỏi muối clorua; gia nhiệt có thể tăng tốc thoát khí, không phải mồi cháy. — 20.1 s · 4.35 mL · 26.9 °C · KCl 38.8 mg · HCl tự do đã sinh ≈ 9.48 mmol
7. Theo dõi sự hình thành HCl (khí) — 29.3 s · 4.35 mL · 26.9 °C · HCl tự do đã sinh ≈ 10.0 mmol
8. Đối chiếu thời điểm sinh HCl với thời điểm nguồn khí giảm — 35.1 s · 4.35 mL · 26.9 °C · HCl tự do đã sinh ≈ 10.0 mmol

**Dự kiến** Muối KCl phản ứng với H2SO4 đặc tạo khói trắng mờ đục của khí hiđro clorua HCl bốc nghi ngút trong không khí ẩm.

**Giải thích** Phương pháp sunfat điều chế khí hiđro clorua khô: axit khó bay hơi đẩy axit dễ bay hơi ra khỏi muối.

## 104. NaNO2 + NH4Cl · nano2_nh4cl

Tạo khí / khói · NaNO2(aq) + NH4Cl(aq) -> NaCl(aq) + 2H2O(l) + N2(g)

**Dạng ion** NO2-(aq) + NH4+(aq) -> N2(g) + 2H2O(l)

**Lượt chạy** 43.1 s · 25.0–52.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaNO2
- 19.10 s · Tiếp nhận NH4Cl
- 32.65 s · Bắt đầu sinh khí N2

1. Phân biệt khí đầu vào với khí sản phẩm N2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.9 mL — 8.9 s · 17.94 mL · 25.0 °C
3. Rót dung dịch NaNO2 · 2.00 mL — 16.2 s · 19.94 mL · 25.0 °C
4. Theo dõi sự hình thành N2 (khí) — 18.3 s · 19.94 mL · 25.0 °C
5. Rót dung dịch NH4Cl · 10.0 mL — 21.3 s · 29.68 mL · 25.0 °C · NH4Cl đã vào bình 97.4%
6. Ngừng thêm NH4Cl và quan sát mẫu sau khi trộn — 23.5 s · 29.94 mL · 25.0 °C
7. Gia nhiệt ảo đến 50 °C. — 32.6 s · 29.94 mL · 49.8 °C
8. Theo dõi sự hình thành N2 (khí) — 36.9 s · 29.94 mL · 52.6 °C · N2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh N2 với thời điểm nguồn khí giảm — 42.8 s · 29.93 mL · 52.2 °C · N2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Khi đun nhẹ, xuất hiện bọt khí nitơ N2 li ti sủi đều khắp toàn bộ thể tích dung dịch.

**Giải thích** Phân hủy amoni nitrit NH4NO2 tạo khí nitơ tinh khiết dùng trong phòng thí nghiệm.

## 105. Cu + HNO3 · cu_hno3_dilute

Tạo khí / khói · 3Cu(s) + 8HNO3(aq) -> 3Cu(NO3)2(aq) + 2NO(g) + 4H2O(l)

**Dạng ion** 3Cu(s) + 8H+ + 2NO3- -> 3Cu(2+) + 2NO(g) + 4H2O

**Lượt chạy** 43.1 s · 25.0–27.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HNO3 (dil)
- 19.03 s · Tiếp nhận Cu
- 19.03 s · Bắt đầu sinh khí NO

1. Chỉ quan sát mô hình kín. Phân biệt nồng độ axit ghi trên nhãn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.7 mL — 8.9 s · 25.72 mL · 25.0 °C
3. Rót dung dịch HNO3 (dil) · 4.00 mL — 16.2 s · 29.72 mL · 25.0 °C
4. Theo dõi bề mặt kim loại và sản phẩm khí trong mô hình — 18.3 s · 29.72 mL · 25.0 °C
5. Chuyển chất rắn Cu · 0.191 g — 21.0 s · 29.72 mL · 25.6 °C · Cu đã vào bình 83.3% · Cu 106 mg · NO tự do đã sinh ≈ 0.551 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.2 s · 29.72 mL · 26.5 °C · Cu 58.7 mg · NO tự do đã sinh ≈ 1.38 mmol
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.72 mL · 27.1 °C · Cu 12.2 mg · NO tự do đã sinh ≈ 1.87 mmol
8. Theo dõi sự hình thành NO (khí) — 37.1 s · 29.72 mL · 27.2 °C · NO tự do đã sinh ≈ 2.00 mmol
9. Xác định khí theo phương trình của bài. Không dùng màu khí để suy ra toàn bộ thành phần — 42.8 s · 29.72 mL · 27.1 °C · NO tự do đã sinh ≈ 2.00 mmol

**Dự kiến** Đồng tan sinh khí không màu NO, khi chạm không khí ở miệng bình lập tức hóa màu nâu đỏ NO2, dung dịch chuyển xanh lam.

**Giải thích** Axit nitric loãng oxy hóa Cu sinh khí NO; khí NO phản ứng với O2 không khí tạo NO2 nâu đỏ.

## 106. KMnO4 + HCl · kmno4_hcl

Tạo khí / khói · 2KMnO4(s) + 16HCl(aq) -> 2KCl(aq) + 2MnCl2(aq) + 5Cl2(g) + 8H2O(l)

**Dạng ion** 2MnO4- + 10Cl- + 16H+ -> 2Mn(2+) + 5Cl2(g) + 8H2O

**Lượt chạy** 43.4 s · 24.3–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 19.00 s · Tiếp nhận KMnO4
- 19.00 s · Bắt đầu sinh khí Cl2

1. Phân biệt khí đầu vào với khí sản phẩm Cl2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 13.7 mL — 8.9 s · 13.68 mL · 25.0 °C
3. Rót dung dịch HCl · 16.0 mL — 16.2 s · 29.68 mL · 25.0 °C
4. Theo dõi sự hình thành Cl2 (khí) — 18.3 s · 29.68 mL · 25.0 °C
5. Chuyển chất rắn KMnO4 · 0.316 g — 21.3 s · 29.68 mL · 24.5 °C · KMnO4 đã vào bình 95.5% · KMnO4 99.8 mg · Cl2 tự do đã sinh ≈ 3.19 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.68 mL · 24.3 °C · KMnO4 10.9 mg · Cl2 tự do đã sinh ≈ 4.83 mmol
7. Mẫu ở nhiệt độ thường. Phản ứng oxi hóa khử trong axit; không gắn nhãn cần mồi cháy hoặc tự thêm ngưỡng nhiệt. — 27.3 s · 29.68 mL · 24.3 °C · KMnO4 0.0993 mg · Cl2 tự do đã sinh ≈ 5.00 mmol
8. Theo dõi sự hình thành Cl2 (khí) — 37.1 s · 29.68 mL · 24.3 °C · Cl2 tự do đã sinh ≈ 5.00 mmol
9. Đối chiếu thời điểm sinh Cl2 với thời điểm nguồn khí giảm — 43.1 s · 29.68 mL · 24.3 °C · Cl2 tự do đã sinh ≈ 5.00 mmol

**Dự kiến** Sủi bọt dữ dội, thoát ra dòng khí màu vàng lục Cl2 mùi hắc nồng cực độc, dung dịch mất màu tím thuốc tím.

**Giải thích** Thuốc tím KMnO4 oxy hóa mạnh mẽ ion clorua Cl- trong axit đặc tạo khí clo tự do.

## 107. NH4NO3 · nh4no3_dissolution

Biến đổi khác · NH4NO3(s) -> NH4NO3(aq)

**Lượt chạy** 40.2 s · 24.8–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 8.93 s · Trước khi thêm chất rắn · 24.99 °C
- 11.68 s · Tiếp nhận NH4NO3
- 15.65 s · Đã tan ít nhất một nửa · 40.03 mg đã tan · 24.90 °C · ΔT -0.09 °C.
- 32.17 s · Sau khi khuấy · 80.04 mg đã tan · 24.81 °C · ΔT -0.18 °C.

1. Giữ đầu dò ngập trong nước, cách đáy và thành bình · Đọc nhiệt độ nước trước khi hòa tan NH4NO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Quan sát từng phần NH4NO3 đi vào nước khi khuấy — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn NH4NO3 · 0.0800 g — 14.0 s · 30.00 mL · 24.9 °C · NH4NO3 đã vào bình 95.5% · NH4NO3 57.6 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 16.0 s · 30.00 mL · 24.9 °C · NH4NO3 37.0 mg
6. So sánh nhiệt độ khi khuấy với nhiệt độ trước lúc thêm chất rắn. — 20.0 s · 30.00 mL · 24.8 °C · NH4NO3 13.5 mg
7. Theo dõi phần rắn còn lại và độ thay đổi nhiệt độ — 34.0 s · 30.00 mL · 24.8 °C
8. Đọc nhiệt độ cực trị so với nước ban đầu — 36.9 s · 30.00 mL · 24.8 °C · Nước 24.99 °C · ΔT cực trị -0.18 °C
9. Đối chiếu nhiệt độ cuối với cực trị và xét trao đổi nhiệt với môi trường · Đọc biến thiên nhiệt độ và kiểm tra phần chất tan còn rắn — 39.9 s · 30.00 mL · 24.8 °C · Nước 24.99 °C · ΔT cực trị -0.18 °C

**Dự kiến** Tinh thể NH₄NO₃ tan dần. So với lúc trước khi thêm muối, nhiệt độ dung dịch giảm nhẹ.

**Giải thích** Quá trình phá vỡ mạng tinh thể ion thu nhiệt nhiều hơn năng lượng solvat hóa (ΔH_sol = +25.7 kJ/mol).

## 108. NaOH · naoh_dissolution

Biến đổi khác · NaOH(s) -> NaOH(aq)

**Lượt chạy** 37.6 s · 25.0–25.2 °C.

- 4.47 s · Tiếp nhận H2O
- 8.93 s · Trước khi thêm chất rắn · 24.99 °C
- 11.87 s · Tiếp nhận NaOH
- 15.12 s · Đã tan ít nhất một nửa · 20.09 mg đã tan · 25.11 °C · ΔT +0.12 °C.
- 29.57 s · Sau khi khuấy · 40.00 mg đã tan · 25.21 °C · ΔT +0.22 °C.

1. Giữ đầu dò ngập trong nước, cách đáy và thành bình · Đọc nhiệt độ nước trước khi hòa tan NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Quan sát từng phần NaOH đi vào nước khi khuấy — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn NaOH · 0.0400 g — 13.7 s · 30.00 mL · 25.0 °C · NaOH đã vào bình 80.0% · NaOH 22.9 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 15.8 s · 30.00 mL · 25.1 °C · NaOH 16.2 mg
6. So sánh nhiệt độ khi khuấy với nhiệt độ trước lúc thêm chất rắn. — 19.9 s · 30.00 mL · 25.2 °C · NaOH 4.60 mg
7. Theo dõi phần rắn còn lại và độ thay đổi nhiệt độ — 31.4 s · 30.00 mL · 25.2 °C
8. Đọc nhiệt độ cực trị so với nước ban đầu — 34.3 s · 30.00 mL · 25.2 °C · Nước 24.99 °C · ΔT cực trị 0.23 °C
9. Đối chiếu nhiệt độ cuối với cực trị và xét trao đổi nhiệt với môi trường · Đọc biến thiên nhiệt độ và kiểm tra phần chất tan còn rắn — 37.3 s · 29.99 mL · 25.2 °C · Nước 24.99 °C · ΔT cực trị 0.23 °C

**Dự kiến** NaOH tan và tỏa nhiệt. Đối chiếu độ tăng nhiệt với lượng chất đã tan.

**Giải thích** Sự hiđrat hóa Na⁺ và OH⁻ giải phóng nhiều năng lượng hơn mức cần để tách mạng tinh thể.

## 109. CaCl2 · cacl2_dissolution

Biến đổi khác · CaCl2(s) -> CaCl2(aq)

**Lượt chạy** 36.9 s · 25.0–25.4 °C.

- 4.47 s · Tiếp nhận H2O
- 8.93 s · Trước khi thêm chất rắn · 24.99 °C
- 11.67 s · Tiếp nhận CaCl2
- 14.90 s · Đã tan ít nhất một nửa · 55.70 mg đã tan · 25.23 °C · ΔT +0.24 °C.
- 28.80 s · Sau khi khuấy · 110.98 mg đã tan · 25.44 °C · ΔT +0.45 °C.

1. Giữ đầu dò ngập trong nước, cách đáy và thành bình · Đọc nhiệt độ nước trước khi hòa tan CaCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Quan sát từng phần CaCl2 đi vào nước khi khuấy — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn CaCl2 · 0.111 g — 14.0 s · 30.00 mL · 25.1 °C · CaCl2 đã vào bình 96.4% · CaCl2 73.1 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 16.0 s · 30.00 mL · 25.3 °C · CaCl2 38.1 mg
6. So sánh nhiệt độ khi khuấy với nhiệt độ trước lúc thêm chất rắn. — 20.1 s · 30.00 mL · 25.4 °C · CaCl2 9.39 mg
7. Theo dõi phần rắn còn lại và độ thay đổi nhiệt độ — 30.6 s · 30.00 mL · 25.4 °C
8. Đọc nhiệt độ cực trị so với nước ban đầu — 33.6 s · 30.00 mL · 25.4 °C · Nước 24.99 °C · ΔT cực trị 0.46 °C
9. Đối chiếu nhiệt độ cuối với cực trị và xét trao đổi nhiệt với môi trường · Đọc biến thiên nhiệt độ và kiểm tra phần chất tan còn rắn — 36.6 s · 29.99 mL · 25.4 °C · Nước 24.99 °C · ΔT cực trị 0.46 °C

**Dự kiến** CaCl₂ khan tan dần và tỏa nhiệt. Mức tăng nhiệt phụ thuộc lượng muối, lượng nước và trao đổi nhiệt với môi trường.

**Giải thích** Năng lượng giải phóng khi hiđrat hóa các ion lớn hơn năng lượng cần để tách mạng tinh thể CaCl₂ khan.

## 110. Pha loãng H₂SO₄ · Theo dõi nhiệt độ · h2so4_dilution

Biến đổi khác · H2SO4(l) + H2O(l) -> H2SO4(aq) + H2O(l)

**Cảnh báo trong bài** Axit ăn mòn, pha loãng tỏa nhiệt. Thêm từ từ axit vào nước và khuấy nhẹ. Không đổ nước vào axit đặc.

**Lượt chạy** 27.8 s · 25.0–26.8 °C.

- 4.47 s · Tiếp nhận H2O
- 9.75 s · Nước trước khi thêm axit · 24.99 °C
- 11.83 s · Tiếp nhận H2SO4 (conc)
- 11.83 s · Giọt axit 1 · 25.52 °C
- 12.43 s · Giọt axit 2 · 26.05 °C
- 13.03 s · Giọt axit 3 · 26.59 °C
- 13.63 s · Giọt axit 4 · 26.76 °C

1. Giữ đầu dò ngập trong nước, cách đáy và thành bình · Kiểm tra thứ tự an toàn · Nước vào bình trước, axit thêm sau — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 29.99 mL · 25.0 °C
3. Bắt đầu khuấy trước khi nhỏ axit vào nước — 10.9 s · 29.99 mL · 25.0 °C
4. Khuấy nhẹ và thêm từ từ axit vào nước bằng pipet ảo — 13.5 s · 30.14 mL · 26.6 °C · H2SO4 (conc) đã vào bình 90.0%
5. Ngừng thêm H2SO4 (conc) và quan sát mẫu sau khi trộn — 15.6 s · 30.16 mL · 26.8 °C
6. Duy trì khuấy nhẹ, theo dõi nhiệt độ trung bình của dung dịch. — 19.7 s · 30.16 mL · 26.7 °C
7. So sánh nhiệt độ và thể tích trước và sau khi pha loãng — 21.7 s · 30.16 mL · 26.7 °C
8. Đọc nhiệt độ cực trị so với nước ban đầu — 24.5 s · 30.16 mL · 26.7 °C · Nước 24.99 °C · ΔT cực trị 1.77 °C
9. Đối chiếu nhiệt độ cuối với cực trị và xét trao đổi nhiệt với môi trường · Đọc nhiệt độ cực đại và nhiệt độ sau trao đổi nhiệt — 27.5 s · 30.16 mL · 26.7 °C · Nước 24.99 °C · ΔT cực trị 1.77 °C

**Dự kiến** Theo dõi nhiệt độ tăng khi axit hòa vào nước. Dung dịch vẫn trong, không có sản phẩm khí.

**Giải thích** Sự hiđrat hóa ion tỏa nhiệt. Mức tăng nhiệt phụ thuộc nồng độ, lượng nước và sự tản nhiệt. Mô hình dùng nhiệt pha loãng gần đúng.

## 111. Etilen làm mất màu nước brom · ethene_bromine

Bài học · C2H4 + Br2 -> C2H4Br2

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.9 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Br2
- 19.10 s · Tiếp nhận C2H4
- 27.60 s · Mốc 1 µmol · C2H4Br2 tạo thành 0,00111 mmol
- 35.80 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Br2 trong bình 0,499 mmol · C2H4Br2 tạo thành 0,501 mmol
- 45.83 s · Kết quả mô hình · Br2 trong bình 0 mmol · C2H4Br2 tạo thành 1 mmol

1. So sánh mẫu nước brom vàng nâu với mẫu etilen không màu. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.8 mL — 8.9 s · 29.76 mL · 25.0 °C
3. Rót dung dịch Br2 · 20.0 mL — 16.2 s · 49.76 mL · 25.0 °C
4. Cho hai pha tiếp xúc và khuấy nhẹ trong mô hình. — 18.3 s · 49.76 mL · 25.0 °C
5. Dẫn C2H4 · 24.5 mL — 21.3 s · 49.76 mL · 25.0 °C · C2H4 đã vào bình 97.4%
6. Đóng van, kiểm tra khí còn trong ống — 23.5 s · 49.76 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 49.76 mL · 25.0 °C
8. Theo dõi màu nước brom nhạt dần từ vùng tiếp xúc. — 47.8 s · 49.76 mL · 25.0 °C
9. Khi etilen đủ, brom hết; nếu brom dư, phải còn sắc vàng nâu. — 53.6 s · 49.76 mL · 25.0 °C

**Dự kiến** Nước brom nhạt màu khi liên kết đôi tham gia cộng.

**Giải thích** Liên kết pi của C=C được thay bằng các liên kết sigma với brom.

## 112. Hiđro hóa etilen · ethene_hydrogen

Tạo khí / khói · C2H4 + H2 -> C2H6

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 44.1 s · 25.0–100.0 °C.

- 4.47 s · Tiếp nhận C2H4
- 11.78 s · Tiếp nhận H2
- 20.28 s · Bắt đầu sinh khí C2H6

1. Chế độ mô hình thiết bị công nghiệp. Giá trị đặt không phải điều kiện cho cốc thủy tinh — 1.5 s · Bình nhận chưa có mẫu
2. Dẫn C2H4 · 24.5 mL — 8.9 s · 25.0 °C
3. Đối chiếu trạng thái chất đầu và điều kiện hoạt hóa của mô hình — 10.9 s · 25.0 °C
4. Dẫn H2 · 24.5 mL — 14.0 s · 25.0 °C · H2 đã vào bình 97.4%
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 25.0 °C
6. Gia nhiệt ảo đến 100 °C. Xác nhận xúc tác Ni. Cần xúc tác Ni. Đạt ít nhất 100 °C trong mô hình. — 20.3 s · 25.0 °C
7. Theo dõi etilen, hiđro giảm đồng thời; etan tăng theo tỉ lệ 1:1. — 38.0 s · 100.0 °C · C2H6 tự do đã sinh ≈ 1.00 mmol
8. Đọc chuyển hóa mô hình. Không đồng nhất với hiệu suất thực tế sau tách sản phẩm — 43.8 s · 100.0 °C · C2H6 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Không có biến đổi màu đặc trưng; bảng số mol thể hiện sự cộng H2.

**Giải thích** Xúc tác cho phép phản ứng hiđro hóa diễn ra với điều kiện thích hợp.

## 113. Hiđrat hóa etilen tạo etanol · ethene_water

Bài học · C2H4 + H2O -> C2H5OH

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 44.1 s · 25.0–280.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C2H4
- 20.30 s · Mốc 1 µmol · C2H5OH tạo thành 0,00148 mmol
- 28.58 s · Đạt ít nhất một nửa lượng theo tỉ lượng · C2H4 trong bình 0,5 mmol · C2H5OH tạo thành 0,5 mmol
- 36.08 s · Kết quả mô hình · C2H4 trong bình 0 mmol · C2H5OH tạo thành 1 mmol

1. Chế độ mô hình thiết bị công nghiệp. Giá trị đặt không phải điều kiện cho cốc thủy tinh — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 50.0 mL — 8.9 s · 50.02 mL · 25.0 °C
3. Đối chiếu trạng thái chất đầu và điều kiện hoạt hóa của mô hình — 10.9 s · 50.02 mL · 25.0 °C
4. Dẫn C2H4 · 24.5 mL — 14.0 s · 50.02 mL · 25.0 °C · C2H4 đã vào bình 97.4%
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 50.02 mL · 25.0 °C
6. Gia nhiệt ảo đến 280 °C. Xác nhận xúc tác H3PO4. Cần môi trường axit. Cần xúc tác H3PO4. Giữ trong khoảng 280–320 °C trong mô hình. Áp suất công nghiệp điển hình khoảng 60–70 bar; kịch bản giản lược. Chọn kịch bản điều kiện công nghiệp giản lược. — 20.3 s · 50.02 mL · 25.0 °C
7. Quan sát bảng lượng etanol tăng, etilen và nước giảm. — 38.0 s · 50.02 mL · 280.0 °C
8. Đọc chuyển hóa mô hình. Không đồng nhất với hiệu suất thực tế sau tách sản phẩm — 43.8 s · 50.02 mL · 280.0 °C

**Dự kiến** Hệ không đổi màu; mô hình theo dõi sự tạo etanol bằng lượng chất.

**Giải thích** Nước cộng vào liên kết đôi khi có xúc tác và điều kiện thích hợp.

## 114. Axetilen cộng brom dư · ethyne_bromine

Bài học · C2H2 + 2Br2 -> C2H2Br4

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.9 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Br2
- 19.10 s · Tiếp nhận C2H2
- 27.60 s · Mốc 1 µmol · C2H2Br4 tạo thành 0,00111 mmol
- 35.80 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Br2 trong bình 0,998 mmol · C2H2Br4 tạo thành 0,501 mmol
- 45.83 s · Kết quả mô hình · Br2 trong bình 0 mmol · C2H2Br4 tạo thành 1 mmol

1. So sánh mẫu axetilen và nước brom, đặt lượng brom theo hệ số hai. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.52 mL — 8.9 s · 9.52 mL · 25.0 °C
3. Rót dung dịch Br2 · 40.0 mL — 16.2 s · 49.52 mL · 25.0 °C
4. Cho các pha tiếp xúc trong mô phỏng, theo dõi chất giới hạn. — 18.3 s · 49.52 mL · 25.0 °C
5. Dẫn C2H2 · 24.5 mL — 21.3 s · 49.52 mL · 25.0 °C · C2H2 đã vào bình 97.4%
6. Đóng van, kiểm tra khí còn trong ống — 23.5 s · 49.52 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 49.52 mL · 25.0 °C
8. Màu brom giảm khi lượng brom bị tiêu thụ tăng. — 47.8 s · 49.52 mL · 25.0 °C
9. Phương trình tổng mô tả cộng hoàn toàn; trung gian cộng một mol không được hiển thị như sản phẩm cuối. — 53.6 s · 49.52 mL · 25.0 °C

**Dự kiến** Brom mất màu khi được tiêu thụ bởi phản ứng cộng.

**Giải thích** Liên kết ba chứa hai liên kết pi có thể tham gia các giai đoạn cộng.

## 115. Etilen cháy hoàn toàn · ethene_combustion

Tạo khí / khói · C2H4 + 3O2 -> 2CO2 + 2H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 46.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận C2H4
- 11.78 s · Tiếp nhận O2
- 20.28 s · Bắt đầu sinh khí CO2

1. Chuẩn bị lượng etilen và O2 theo phương trình cháy hoàn toàn. — 1.5 s · Bình nhận chưa có mẫu
2. Dẫn C2H4 · 24.5 mL — 8.9 s · 25.0 °C
3. Bật nguồn mồi ảo; khi chưa có mồi, mô hình không tự cháy. — 10.9 s · 25.0 °C
4. Dẫn O2 · 73.4 mL — 14.0 s · 25.0 °C · O2 đã vào bình 97.4%
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 25.0 °C
6. Mẫu ở nhiệt độ thường. Cần nguồn mồi ảo. Cần nguồn O2 cho cháy hoàn toàn. — 20.3 s · 25.0 °C
7. Ngọn lửa xuất hiện khi lượng chất đang phản ứng tăng. — 40.5 s · 25.0 °C · CO2 tự do đã sinh ≈ 2.00 mmol
8. Khi hết chất giới hạn, lửa tắt; sản phẩm theo phương trình là CO2 và nước. — 46.3 s · 25.0 °C · CO2 tự do đã sinh ≈ 2.00 mmol

**Dự kiến** Lửa sáng, không mặc định có khói muội trong mô hình cháy hoàn toàn.

**Giải thích** Oxi hóa các nguyên tử C thành CO2 và H thành H2O.

## 116. Metan cháy trong oxi · methane_combustion

Tạo khí / khói · CH4 + 2O2 -> CO2 + 2H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 46.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận CH4
- 11.78 s · Tiếp nhận O2
- 20.28 s · Bắt đầu sinh khí CO2

1. Nhận diện metan và O2 là hai khí không màu. — 1.5 s · Bình nhận chưa có mẫu
2. Dẫn CH4 · 24.5 mL — 8.9 s · 25.0 °C
3. Thiết lập nguồn oxi và mồi cháy trong mô phỏng. — 10.9 s · 25.0 °C
4. Dẫn O2 · 48.9 mL — 14.0 s · 25.0 °C · O2 đã vào bình 97.4%
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 25.0 °C
6. Mẫu ở nhiệt độ thường. Cần nguồn mồi ảo. Cần nguồn O2 cho cháy hoàn toàn. — 20.3 s · 25.0 °C
7. Theo dõi lửa xanh, đồng thời đọc số mol CO2 và H2O tạo thành. — 40.5 s · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol
8. Tắt khi chất giới hạn hết; không giữ lửa sau khi không còn tốc độ phản ứng. — 46.3 s · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Lửa xanh trong kịch bản cháy hoàn toàn, sản phẩm khí không tự có màu.

**Giải thích** Mỗi mol metan cần hai mol O2 và tạo một mol CO2.

## 117. Axetilen cháy hoàn toàn · ethyne_combustion

Tạo khí / khói · 2C2H2 + 5O2 -> 4CO2 + 2H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 46.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận C2H2
- 11.78 s · Tiếp nhận O2
- 20.28 s · Bắt đầu sinh khí CO2

1. Chuẩn bị hệ số hai axetilen và năm O2 trên bảng lượng chất. — 1.5 s · Bình nhận chưa có mẫu
2. Dẫn C2H2 · 48.9 mL — 8.9 s · 25.0 °C
3. Bật mồi cháy và chọn điều kiện đủ oxi của bài học. — 10.9 s · 25.0 °C
4. Dẫn O2 · 122 mL — 14.0 s · 25.0 °C · O2 đã vào bình 97.4%
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 25.0 °C
6. Mẫu ở nhiệt độ thường. Cần nguồn mồi ảo. Cần nguồn O2 cho cháy hoàn toàn. — 20.3 s · 25.0 °C
7. Ngọn lửa sáng đi cùng tốc độ tiêu thụ chất đầu. — 40.5 s · 25.0 °C · CO2 tự do đã sinh ≈ 4.00 mmol
8. Không sinh thêm muội khi chưa chọn một mô hình cháy thiếu oxi khác. — 46.3 s · 25.0 °C · CO2 tự do đã sinh ≈ 4.00 mmol

**Dự kiến** Cháy sáng; mô hình không trộn sản phẩm cháy hoàn toàn với thiếu oxi.

**Giải thích** Tỉ lệ số mol CO2:H2O bằng 2:1 cho axetilen.

## 118. Etanol cháy · ethanol_combustion

Tạo khí / khói · C2H5OH + 3O2 -> 2CO2 + 3H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 52.1 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận C2H5OH
- 17.35 s · Tiếp nhận O2
- 25.85 s · Bắt đầu sinh khí CO2

1. So sánh mẫu etanol không màu với trạng thái chưa mồi cháy. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 50.0 mL — 8.9 s · 50.00 mL · 25.0 °C
3. Nhỏ bằng pipet C2H5OH · 0.0576 mL — 14.4 s · 50.06 mL · 25.0 °C
4. Chọn O2 và bật nguồn mồi ảo. — 16.5 s · 50.06 mL · 25.0 °C
5. Dẫn O2 · 73.4 mL — 19.5 s · 50.06 mL · 25.0 °C · O2 đã vào bình 97.4%
6. Đóng van, kiểm tra khí còn trong ống — 21.8 s · 50.06 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. Cần nguồn mồi ảo. Cần nguồn O2 cho cháy hoàn toàn. — 25.8 s · 50.06 mL · 25.0 °C
8. Quan sát lửa xanh nhạt và lượng sản phẩm tăng. — 46.1 s · 50.06 mL · 25.0 °C · CO2 tự do đã sinh ≈ 2.00 mmol
9. Lửa giảm rồi tắt khi chất giới hạn hết; không dùng độ sáng làm phép đo nhiệt lượng. — 51.8 s · 50.06 mL · 25.0 °C · CO2 tự do đã sinh ≈ 2.00 mmol

**Dự kiến** Lửa xanh nhạt; màu và kích thước chỉ là mô hình quan sát.

**Giải thích** Oxi có sẵn trong phân tử etanol cũng tham gia cân bằng nguyên tố.

## 119. Etanol khan phản ứng với natri · ethanol_sodium

Tạo khí / khói · 2C2H5OH + 2Na -> 2C2H5ONa + H2

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 48.7 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận C2H5OH
- 18.98 s · Tiếp nhận Na
- 25.08 s · Bắt đầu sinh khí H2

1. Chọn mẫu etanol khan và Na ảo; không thêm nước vào hệ mẫu này. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 50.0 mL — 8.9 s · 50.00 mL · 25.0 °C
3. Nhỏ bằng pipet C2H5OH · 0.115 mL — 14.9 s · 50.12 mL · 25.0 °C
4. Cho etanol tiếp xúc Na, quan sát bề mặt kim loại. — 17.1 s · 50.12 mL · 25.0 °C
5. Chuyển chất rắn Na · 0.0460 g — 18.9 s · 50.12 mL · 25.0 °C · Na đã vào bình 0.0%
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 21.0 s · 50.12 mL · 25.0 °C · Na 46.0 mg
7. Mẫu ở nhiệt độ thường. — 25.0 s · 50.12 mL · 25.0 °C · Na 46.0 mg
8. Bọt H2 tăng và Na giảm; không tự mồi cháy khí. — 42.6 s · 50.12 mL · 25.0 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Tỉ lệ hai mol etanol tạo một mol H2 theo phương trình. — 48.4 s · 50.12 mL · 25.0 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Bọt khí không màu hình thành tại mặt kim loại, Na mòn dần.

**Giải thích** H của nhóm OH được thay bằng Na, tạo natri etoxit.

## 120. Etanol khử CuO khi đun nóng · ethanol_cuo

Tạo kim loại · C2H5OH + CuO -> CH3CHO + Cu + H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 49.5 s · 25.0–150.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận C2H5OH
- 17.23 s · Tiếp nhận CuO
- 17.23 s · CuO trong bình 0,0357 mmol (2,84 mg rắn)
- 25.67 s · Mốc 1 µmol · Cu tạo thành 0,00148 mmol
- 33.95 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CuO trong bình 0,5 mmol (39,8 mg rắn) · Cu tạo thành 0,5 mmol
- 41.45 s · Kết quả mô hình · CuO trong bình 0 mmol (0 mg rắn) · Cu tạo thành 1 mmol

1. Quan sát CuO đen và mẫu etanol riêng trước khi gia nhiệt. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 50.0 mL — 8.9 s · 50.00 mL · 25.0 °C
3. Nhỏ bằng pipet C2H5OH · 0.0576 mL — 14.4 s · 50.06 mL · 25.0 °C
4. Thiết lập nhiệt độ ảo đủ cho kịch bản và cho tiếp xúc. — 16.5 s · 50.06 mL · 25.0 °C
5. Chuyển chất rắn CuO · 0.0795 g — 19.5 s · 50.06 mL · 25.0 °C · CuO đã vào bình 96.4% · CuO 76.7 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 21.6 s · 50.06 mL · 25.0 °C · CuO 79.5 mg
7. Gia nhiệt ảo đến 150 °C. Đạt ít nhất 150 °C trong mô hình. — 25.6 s · 50.06 mL · 25.0 °C · CuO 79.5 mg
8. Đồng đỏ hình thành ở nơi CuO đang bị khử. — 43.4 s · 50.06 mL · 150.0 °C · Cu 63.5 mg
9. Etanal là sản phẩm hữu cơ theo phương trình; không dùng mùi làm phép nhận biết. — 49.2 s · 50.06 mL · 150.0 °C · Cu 63.5 mg

**Dự kiến** Màu chất rắn chuyển từ đen sang đỏ đồng.

**Giải thích** Etanol bị oxi hóa thành etanal; Cu(II) bị khử thành Cu.

## 121. Tách nước etanol tạo etilen · ethanol_dehydration

Tạo khí / khói · C2H5OH -> C2H4 + H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 42.4 s · 25.0–165.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận C2H5OH
- 18.53 s · Bắt đầu sinh khí C2H4

1. Chế độ mô hình thiết bị công nghiệp. Giá trị đặt không phải điều kiện cho cốc thủy tinh — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 50.0 mL — 8.9 s · 50.00 mL · 25.0 °C
3. Đối chiếu trạng thái chất đầu và điều kiện hoạt hóa của mô hình — 10.9 s · 50.00 mL · 25.0 °C
4. Nhỏ bằng pipet C2H5OH · 0.0576 mL — 12.2 s · 50.05 mL · 25.0 °C · C2H5OH đã vào bình 86.8%
5. Ngừng thêm C2H5OH và quan sát mẫu sau khi trộn — 14.4 s · 50.06 mL · 25.0 °C
6. Gia nhiệt ảo đến 165 °C. Xác nhận xúc tác H2SO4 đặc. Giữ trong khoảng 165–180 °C trong mô hình. Chọn H2SO4 đặc làm xúc tác trong kịch bản ảo. — 18.5 s · 50.06 mL · 25.0 °C
7. Etilen tăng trong bảng chất và có bọt khí không màu. — 36.3 s · 50.06 mL · 165.0 °C · C2H4 tự do đã sinh ≈ 1.00 mmol
8. Đọc chuyển hóa mô hình. Không đồng nhất với hiệu suất thực tế sau tách sản phẩm — 42.1 s · 50.06 mL · 165.0 °C · C2H4 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Khí etilen không màu hình thành, không có màu đặc trưng trong dung dịch.

**Giải thích** Loại một phân tử nước khỏi etanol tạo liên kết đôi.

## 122. Glycerol hòa tan Cu(OH)2 · glycerol_cuoh2

Bài học · 2C3H8O3 + Cu(OH)2 -> Cu(C3H7O3)2 + 2H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.7 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C3H8O3
- 18.98 s · Tiếp nhận Cu(OH)2
- 18.98 s · Cu(OH)2 trong bình 0,0357 mmol (3,48 mg rắn)
- 27.40 s · Mốc 1 µmol · Cu(C3H7O3)2 tạo thành 0,00111 mmol
- 35.60 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu(OH)2 trong bình 0,499 mmol (48,7 mg rắn) · Cu(C3H7O3)2 tạo thành 0,501 mmol
- 45.63 s · Kết quả mô hình · Cu(OH)2 trong bình 0 mmol (0 mg rắn) · Cu(C3H7O3)2 tạo thành 1 mmol

1. Xác nhận mẫu Cu(OH)₂ ban đầu ở nhiệt độ thường — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.2 mL — 8.9 s · 30.18 mL · 25.0 °C
3. Rót dung dịch C3H8O3 · 20.0 mL — 16.2 s · 50.18 mL · 25.0 °C
4. Quan sát lượng keo giảm khi phức tan hình thành — 18.3 s · 50.18 mL · 25.0 °C
5. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 21.3 s · 50.18 mL · 25.0 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 94.1 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 50.18 mL · 25.0 °C · Cu(OH)2 97.6 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 50.18 mL · 25.0 °C · Cu(OH)2 97.6 mg
8. Hạt xanh nhạt giảm và màu xanh lam đậm lan khắp dung dịch. — 47.6 s · 50.18 mL · 25.0 °C
9. Phân biệt phức xanh với Cu₂O tạo thành ở bài khử có gia nhiệt — 53.4 s · 50.18 mL · 25.0 °C

**Dự kiến** Kết tủa xanh nhạt tan, dung dịch chuyển xanh đậm.

**Giải thích** Các nhóm OH kề nhau phối trí với Cu(II).

## 123. Phenol phản ứng với NaOH · phenol_naoh

Bài học · C6H5OH + NaOH -> C6H5ONa + H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.9 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C6H5OH
- 19.10 s · Tiếp nhận NaOH
- 27.60 s · Mốc 1 µmol · C6H5ONa tạo thành 0,00111 mmol
- 35.80 s · Đạt ít nhất một nửa lượng theo tỉ lượng · C6H5OH trong bình 0,499 mmol · C6H5ONa tạo thành 0,501 mmol
- 45.83 s · Kết quả mô hình · C6H5OH trong bình 0 mmol · C6H5ONa tạo thành 1 mmol

1. Chọn mẫu phenol và dung dịch NaOH riêng trong mô phỏng. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 47.1 mL — 8.9 s · 47.05 mL · 25.0 °C
3. Rót dung dịch C6H5OH · 2.00 mL — 16.2 s · 49.05 mL · 25.0 °C
4. Cho tiếp xúc, ghi rõ đây là kiềm mạnh chứ không chỉ nước. — 18.3 s · 49.05 mL · 25.0 °C
5. Rót dung dịch NaOH · 1.00 mL — 21.3 s · 50.03 mL · 25.0 °C · NaOH đã vào bình 97.4%
6. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 23.5 s · 50.05 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 50.05 mL · 25.0 °C
8. Natri phenolat tăng khi phenol bị tiêu thụ. — 47.8 s · 50.05 mL · 25.0 °C
9. Độ tan có thể thay đổi nhưng không tạo màu hồng nếu chưa có chỉ thị. — 53.6 s · 50.05 mL · 25.0 °C

**Dự kiến** Không có màu đặc trưng; phenol có thể tan tốt hơn khi tạo muối.

**Giải thích** Phenol thể hiện tính axit yếu khi phản ứng với kiềm mạnh.

## 124. Phenol với nước brom · phenol_bromine

Kết tủa · C6H5OH + 3Br2 -> C6H2Br3OH + 3HBr

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 46.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận C6H5OH
- 11.78 s · Tiếp nhận Br2
- 20.28 s · Pha rắn ghi nhận trong mẫu · 0.368 mg

1. So sánh mẫu phenol với nước brom vàng nâu trước khi trộn. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch C6H5OH · 1.61 mL — 8.9 s · 1.61 mL · 25.0 °C
3. Cho hai mẫu tiếp xúc trong mô hình, không cần mồi lửa. — 10.9 s · 1.61 mL · 25.0 °C
4. Rót dung dịch Br2 · 48.0 mL — 14.0 s · 48.34 mL · 25.0 °C · Br2 đã vào bình 97.4%
5. Ngừng thêm Br2 và quan sát mẫu sau khi trộn — 16.2 s · 49.58 mL · 25.0 °C
6. Mẫu ở nhiệt độ thường. — 20.3 s · 49.58 mL · 25.0 °C
7. Brom nhạt màu đồng thời có hạt trắng hình thành. — 40.5 s · 49.58 mL · 25.0 °C · C6H2Br3OH 331 mg
8. Phân biệt phản ứng thế ở vòng với phản ứng cộng của etilen. — 46.3 s · 49.58 mL · 25.0 °C · C6H2Br3OH 331 mg

**Dự kiến** Nước brom mất màu và xuất hiện kết tủa trắng.

**Giải thích** Nhóm OH hoạt hóa vòng thơm, ưu tiên các vị trí 2,4,6.

## 125. Giấm và natri cacbonat · acetic_carbonate

Tạo khí / khói · 2CH3COOH + Na2CO3 -> 2CH3COONa + CO2 + H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.9 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3COOH
- 19.10 s · Tiếp nhận Na2CO3
- 27.60 s · Bắt đầu sinh khí CO2

1. Đặt bình rỗng lên cân và trừ bì. Giữ đường thoát CO₂ thông thoáng · Kiểm tra đường thoát khí và trạng thái ban đầu của cacbonat — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.1 mL — 8.9 s · 28.15 mL · 25.0 °C
3. Rót dung dịch CH3COOH · 20.0 mL — 16.2 s · 48.15 mL · 25.0 °C
4. Theo dõi nơi bọt CO₂ xuất hiện khi axit tiếp xúc mẫu — 18.3 s · 48.15 mL · 25.0 °C
5. Rót dung dịch Na2CO3 · 2.00 mL — 21.3 s · 50.09 mL · 25.0 °C · Na2CO3 đã vào bình 97.4%
6. Ngừng thêm Na2CO3 và quan sát mẫu sau khi trộn — 23.5 s · 50.15 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 50.15 mL · 25.0 °C
8. Bọt CO2 xuất hiện khi axit tiêu thụ cacbonat. — 47.8 s · 50.15 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol
9. Đọc khối lượng còn trên cân sau khi ngừng cấp chất — 50.6 s · 50.15 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 50.1830 g · CO2 đã thoát 43.05 mg
10. So khối lượng đã cấp với số cân và lượng CO₂ thoát ra. CO₂ còn hòa tan vẫn nằm trong mẫu · Đối chiếu lượng khí sinh ra với mẫu còn lại. Khí hòa tan và khí thoát ra là hai phần khác nhau — 53.6 s · 50.15 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 50.1830 g · CO2 đã thoát 43.05 mg

**Dự kiến** Sủi bọt CO2 không màu, không tự có lớp bọt xà phòng dày.

**Giải thích** Axit chuyển cacbonat thành CO2 và nước.

## 126. Giấm và muối nở · acetic_bicarbonate

Tạo khí / khói · CH3COOH + NaHCO3 -> CH3COONa + CO2 + H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 51.0 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3COOH
- 18.98 s · Tiếp nhận NaHCO3
- 27.40 s · Bắt đầu sinh khí CO2

1. Đặt bình rỗng lên cân và trừ bì. Giữ đường thoát CO₂ thông thoáng · Kiểm tra đường thoát khí và trạng thái ban đầu của cacbonat — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 40.1 mL — 8.9 s · 40.06 mL · 25.0 °C
3. Rót dung dịch CH3COOH · 10.0 mL — 16.2 s · 50.06 mL · 25.0 °C
4. Theo dõi nơi bọt CO₂ xuất hiện khi axit tiếp xúc mẫu — 18.3 s · 50.06 mL · 25.0 °C
5. Chuyển chất rắn NaHCO3 · 0.0840 g — 21.3 s · 50.06 mL · 25.0 °C · NaHCO3 đã vào bình 96.4% · NaHCO3 81.0 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 50.06 mL · 25.0 °C · NaHCO3 84.0 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 50.06 mL · 25.0 °C · NaHCO3 84.0 mg
8. Bọt khí thoát và hạt bột giảm; nếu giấm thiếu, bột phải còn. — 44.9 s · 50.06 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol
9. Đọc khối lượng còn trên cân sau khi ngừng cấp chất — 47.7 s · 50.06 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 50.1010 g · CO2 đã thoát 43.02 mg
10. So khối lượng đã cấp với số cân và lượng CO₂ thoát ra. CO₂ còn hòa tan vẫn nằm trong mẫu · Đối chiếu lượng khí sinh ra với mẫu còn lại. Khí hòa tan và khí thoát ra là hai phần khác nhau — 50.7 s · 50.06 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 50.1010 g · CO2 đã thoát 43.02 mg

**Dự kiến** Sủi khí CO2, bột muối nở tan và phản ứng dần.

**Giải thích** HCO3− nhận proton rồi chuyển thành CO2 và nước.

## 127. Este hóa axit axetic và etanol · ethyl_acetate_synthesis

Bài học · CH3COOH + C2H5OH <-> CH3COOC2H5 + H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 48.1 s · 25.0–55.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3COOH
- 19.15 s · Tiếp nhận C2H5OH
- 25.87 s · Mốc 1 µmol · CH3COOC2H5 tạo thành 0,00148 mmol
- 34.15 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CH3COOH trong bình 0,5 mmol · CH3COOC2H5 tạo thành 0,5 mmol
- 40.08 s · Kết quả mô hình · CH3COOH trong bình 0,35 mmol · CH3COOC2H5 tạo thành 0,65 mmol

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Dùng gia nhiệt gián tiếp trong mô hình este hóa — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 40.1 mL — 8.9 s · 40.06 mL · 25.0 °C
3. Rót dung dịch CH3COOH · 10.0 mL — 16.2 s · 50.06 mL · 25.0 °C
4. Phân biệt xúc tác với hai chất tham gia phản ứng — 18.3 s · 50.06 mL · 25.0 °C
5. Nhỏ bằng pipet C2H5OH · 0.0576 mL — 19.5 s · 50.11 mL · 25.0 °C · C2H5OH đã vào bình 86.8%
6. Ngừng thêm C2H5OH và quan sát mẫu sau khi trộn — 21.8 s · 50.12 mL · 25.0 °C
7. Gia nhiệt ảo đến 55 °C. Xác nhận xúc tác H2SO4. Giữ trong khoảng 55–85 °C trong mô hình. Cần môi trường axit. Cần xúc tác H2SO4. — 25.8 s · 50.12 mL · 25.0 °C
8. Theo dõi sản phẩm tăng, chất đầu không tự biến mất hoàn toàn. — 42.1 s · 50.12 mL · 55.0 °C
9. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 44.8 s · 50.12 mL · 55.0 °C
10. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Đối chiếu axit còn lại với este. Bài dừng trước khi tách sản phẩm — 47.8 s · 50.12 mL · 55.0 °C

**Dự kiến** Không có màu đặc trưng; mô hình có thể hiện lớp este sau xử lý giản lược.

**Giải thích** Axit cacboxylic phản ứng với alcohol tạo este và nước.

## 128. Thủy phân etyl axetat trong kiềm · ethyl_acetate_saponification

Bài học · CH3COOC2H5 + NaOH -> CH3COONa + C2H5OH

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 49.7 s · 25.0–55.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaOH
- 19.15 s · Tiếp nhận CH3COOC2H5
- 25.87 s · Mốc 1 µmol · C2H5OH tạo thành 0,00148 mmol
- 34.15 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CH3COOC2H5 trong bình 0,5 mmol · C2H5OH tạo thành 0,5 mmol
- 41.65 s · Kết quả mô hình · CH3COOC2H5 trong bình 0 mmol · C2H5OH tạo thành 1 mmol

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Quan sát mẫu este và dung dịch NaOH tách biệt. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 49.0 mL — 8.9 s · 49.00 mL · 25.0 °C
3. Rót dung dịch NaOH · 1.00 mL — 16.2 s · 50.00 mL · 25.0 °C
4. Thiết lập kiềm và làm ấm, sau đó cho các pha tiếp xúc. — 18.3 s · 50.00 mL · 25.0 °C
5. Nhỏ bằng pipet CH3COOC2H5 · 0.0881 mL — 19.5 s · 50.05 mL · 25.0 °C · CH3COOC2H5 đã vào bình 56.7%
6. Ngừng thêm CH3COOC2H5 và quan sát mẫu sau khi trộn — 21.8 s · 50.09 mL · 25.0 °C
7. Gia nhiệt ảo đến 55 °C. Cần môi trường kiềm. Giữ trong khoảng 55–95 °C trong mô hình. — 25.8 s · 50.09 mL · 25.0 °C
8. Lượng este giảm khi số mol muối và etanol tăng. — 43.6 s · 50.09 mL · 55.0 °C
9. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 46.4 s · 50.09 mL · 55.0 °C
10. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Đối chiếu một mol este cần một mol NaOH; chất dư phải còn. — 49.4 s · 50.09 mL · 55.0 °C

**Dự kiến** Lớp este giảm trong kịch bản; không tạo kết tủa màu đặc trưng.

**Giải thích** Thủy phân trong kiềm tạo muối cacboxylat, kéo phản ứng về phía sản phẩm.

## 129. Thủy phân metyl axetat trong kiềm · methyl_acetate_saponification

Bài học · CH3COOCH3 + NaOH -> CH3COONa + CH3OH

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 49.7 s · 25.0–50.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaOH
- 19.15 s · Tiếp nhận CH3COOCH3
- 25.87 s · Mốc 1 µmol · CH3OH tạo thành 0,00148 mmol
- 34.15 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CH3COOCH3 trong bình 0,5 mmol · CH3OH tạo thành 0,5 mmol
- 41.65 s · Kết quả mô hình · CH3COOCH3 trong bình 0 mmol · CH3OH tạo thành 1 mmol

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Chọn đúng metyl axetat, không thay bằng etyl axetat. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 49.0 mL — 8.9 s · 49.00 mL · 25.0 °C
3. Rót dung dịch NaOH · 1.00 mL — 16.2 s · 50.00 mL · 25.0 °C
4. Cho tiếp xúc NaOH trong điều kiện làm ấm của mô hình. — 18.3 s · 50.00 mL · 25.0 °C
5. Nhỏ bằng pipet CH3COOCH3 · 0.0741 mL — 19.5 s · 50.05 mL · 25.0 °C · CH3COOCH3 đã vào bình 67.5%
6. Ngừng thêm CH3COOCH3 và quan sát mẫu sau khi trộn — 21.8 s · 50.07 mL · 25.0 °C
7. Gia nhiệt ảo đến 50 °C. Cần môi trường kiềm. Giữ trong khoảng 50–90 °C trong mô hình. — 25.8 s · 50.07 mL · 25.0 °C
8. Đọc bảng lượng chất để theo dõi metanol và natri axetat tăng. — 43.6 s · 50.07 mL · 50.0 °C
9. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 46.4 s · 50.07 mL · 50.0 °C
10. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Không tự thêm bọt khí hoặc màu để biểu diễn một phản ứng không có dấu hiệu thị giác đặc trưng. — 49.4 s · 50.07 mL · 50.0 °C

**Dự kiến** Không có biến đổi màu đặc trưng.

**Giải thích** Nhóm metoxy của este cho metanol trong phản ứng thủy phân.

## 130. Glucose và Cu(OH)2 ở nhiệt độ thường · glucose_cuoh2_cold

Bài học · 2C6H12O6 + Cu(OH)2 -> Cu(C6H11O6)2 + 2H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.7 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C6H12O6
- 18.98 s · Tiếp nhận Cu(OH)2
- 18.98 s · Cu(OH)2 trong bình 0,0357 mmol (3,48 mg rắn)
- 27.40 s · Mốc 1 µmol · Cu(C6H11O6)2 tạo thành 0,00111 mmol
- 35.60 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu(OH)2 trong bình 0,499 mmol (48,7 mg rắn) · Cu(C6H11O6)2 tạo thành 0,501 mmol
- 45.63 s · Kết quả mô hình · Cu(OH)2 trong bình 0 mmol (0 mg rắn) · Cu(C6H11O6)2 tạo thành 1 mmol

1. Xác nhận mẫu Cu(OH)₂ ban đầu ở nhiệt độ thường — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 40.2 mL — 8.9 s · 40.22 mL · 25.0 °C
3. Rót dung dịch C6H12O6 · 10.0 mL — 16.2 s · 50.22 mL · 25.0 °C
4. Quan sát lượng keo giảm khi phức tan hình thành — 18.3 s · 50.22 mL · 25.0 °C
5. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 21.3 s · 50.22 mL · 25.0 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 94.1 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 50.22 mL · 25.0 °C · Cu(OH)2 97.6 mg
7. Mẫu ở nhiệt độ thường. Giữ mẫu ở nhiệt độ thường của kịch bản. — 27.4 s · 50.22 mL · 25.0 °C · Cu(OH)2 97.6 mg
8. Kết tủa tan, dung dịch xanh lam đậm xuất hiện. — 47.6 s · 50.22 mL · 25.0 °C
9. Phân biệt phức xanh với Cu₂O tạo thành ở bài khử có gia nhiệt — 53.4 s · 50.22 mL · 25.0 °C

**Dự kiến** Dung dịch xanh đậm tạo thành khi kết tủa xanh nhạt tan.

**Giải thích** Glucose có các nhóm OH kề nhau tham gia phối trí với Cu(II).

## 131. Glucose khử Cu(II) khi đun trong kiềm · glucose_cuoh2_hot

Kết tủa · C6H12O6 + 2Cu(OH)2 + NaOH -> C6H11O7Na + Cu2O + 3H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 58.6 s · 25.0–65.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C6H12O6
- 19.10 s · Tiếp nhận NaOH
- 26.30 s · Tiếp nhận Cu(OH)2
- 34.72 s · Pha rắn ghi nhận trong mẫu · 0.106 mg

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Chuẩn bị glucose, hợp chất Cu(II) và kiềm theo mô hình. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 44.1 mL — 8.9 s · 44.11 mL · 25.0 °C
3. Rót dung dịch C6H12O6 · 5.00 mL — 16.2 s · 49.11 mL · 25.0 °C
4. Rót dung dịch NaOH · 1.00 mL — 23.5 s · 50.11 mL · 25.0 °C
5. Thiết lập môi trường kiềm và làm ấm; mẫu lạnh không tự sinh Cu2O. — 25.6 s · 50.11 mL · 25.0 °C
6. Chuyển chất rắn Cu(OH)2 · 0.195 g — 28.6 s · 50.11 mL · 25.0 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 188 mg
7. Đặt thìa về khay và kiểm tra phần rắn trong bình — 30.6 s · 50.11 mL · 25.0 °C · Cu(OH)2 195 mg
8. Gia nhiệt ảo đến 65 °C. Cần môi trường kiềm. Giữ trong khoảng 65–98 °C trong mô hình. — 34.7 s · 50.11 mL · 25.0 °C · Cu(OH)2 195 mg
9. Các hạt đỏ gạch hình thành, màu xanh giảm. — 52.4 s · 50.11 mL · 65.0 °C · Cu2O 143 mg
10. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 55.3 s · 50.11 mL · 65.0 °C · Cu2O 143 mg
11. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Cặn đỏ là Cu2O, không phải đồng kim loại của bài etanol–CuO. — 58.3 s · 50.11 mL · 65.0 °C · Cu2O 143 mg

**Dự kiến** Kết tủa Cu2O đỏ gạch hình thành khi đủ điều kiện.

**Giải thích** Nhóm chức khử của glucose bị oxi hóa thành gluconat trong kiềm.

## 132. Thủy phân saccarozơ · sucrose_hydrolysis

Bài học · C12H22O11 + H2O -> C6H12O6 + C6H12O6

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 44.1 s · 25.0–55.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C12H22O11
- 20.28 s · Mốc 1 µmol · Glucose + fructose tạo thành 0,00148 mmol
- 28.58 s · Đạt ít nhất một nửa lượng theo tỉ lượng · C12H22O11 trong bình 0,5 mmol · Glucose + fructose tạo thành 1 mmol
- 36.08 s · Kết quả mô hình · C12H22O11 trong bình 0 mmol · Glucose + fructose tạo thành 2 mmol

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Kiểm tra chất nền và điều kiện xúc tác trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 48.2 mL — 8.9 s · 48.24 mL · 25.0 °C
3. Theo dõi chuyển hóa của chất nền — 10.9 s · 48.24 mL · 25.0 °C
4. Rót dung dịch C12H22O11 · 2.00 mL — 14.0 s · 50.19 mL · 25.0 °C · C12H22O11 đã vào bình 97.4%
5. Ngừng thêm C12H22O11 và quan sát mẫu sau khi trộn — 16.2 s · 50.24 mL · 25.0 °C
6. Gia nhiệt ảo đến 55 °C. Cần môi trường axit. Giữ trong khoảng 55–95 °C trong mô hình. — 20.3 s · 50.24 mL · 25.0 °C
7. Theo dõi hai dòng sản phẩm glucose và fructose tăng bằng nhau. — 38.0 s · 50.24 mL · 55.0 °C
8. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 40.8 s · 50.24 mL · 55.0 °C
9. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Đối chiếu hệ số phương trình với số mol sản phẩm, thời gian đã rút ngắn — 43.8 s · 50.24 mL · 55.0 °C

**Dự kiến** Không có màu đặc trưng; tạo hai monosaccarit khác nhau.

**Giải thích** Một mol saccarozơ thủy phân tạo một mol glucose và một mol fructose.

## 133. Thủy phân tinh bột theo mắt xích · starch_hydrolysis

Bài học · (C6H10O5)n + nH2O -> nC6H12O6

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 44.1 s · 25.0–65.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C6H10O5
- 20.30 s · Mốc 1 µmol · C6H12O6 tạo thành 0,00148 mmol
- 28.58 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Mắt xích C₆H₁₀O₅ trong bình 0,5 mmol · C6H12O6 tạo thành 0,5 mmol
- 36.08 s · Kết quả mô hình · Mắt xích C₆H₁₀O₅ trong bình 0 mmol · C6H12O6 tạo thành 1 mmol

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Kiểm tra chất nền và điều kiện xúc tác trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 40.2 mL — 8.9 s · 40.18 mL · 25.0 °C
3. Theo dõi chuyển hóa của chất nền — 10.9 s · 40.18 mL · 25.0 °C
4. Rót dung dịch C6H10O5 · 10.0 mL — 14.0 s · 49.92 mL · 25.0 °C · C6H10O5 đã vào bình 97.4%
5. Ngừng thêm C6H10O5 và quan sát mẫu sau khi trộn — 16.2 s · 50.18 mL · 25.0 °C
6. Gia nhiệt ảo đến 65 °C. Cần môi trường axit. Giữ trong khoảng 65–98 °C trong mô hình. — 20.3 s · 50.18 mL · 25.0 °C
7. Mol mắt xích giảm, mol glucose tăng; mô hình tổng không mô tả chi tiết các dextrin trung gian. — 38.0 s · 50.18 mL · 65.0 °C
8. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 40.8 s · 50.18 mL · 65.0 °C
9. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Đối chiếu hệ số phương trình với số mol sản phẩm, thời gian đã rút ngắn — 43.8 s · 50.18 mL · 65.0 °C

**Dự kiến** Mô hình tổng thể hiện chuyển mắt xích thành glucose, không tạo khí.

**Giải thích** Mỗi mắt xích dùng một phân tử nước khi thủy phân hoàn toàn.

## 134. Lên men glucose tạo etanol · glucose_fermentation

Tạo khí / khói · C6H12O6 -> 2C2H5OH + 2CO2

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 76.9 s · 25.0–30.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C6H12O6
- 20.28 s · Bắt đầu sinh khí CO2

1. Kiểm tra chất nền và điều kiện xúc tác trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 45.1 mL — 8.9 s · 45.11 mL · 25.0 °C
3. Theo dõi chuyển hóa của chất nền — 10.9 s · 45.11 mL · 25.0 °C
4. Rót dung dịch C6H12O6 · 5.00 mL — 14.0 s · 49.98 mL · 25.0 °C · C6H12O6 đã vào bình 97.4%
5. Ngừng thêm C6H12O6 và quan sát mẫu sau khi trộn — 16.2 s · 50.11 mL · 25.0 °C
6. Gia nhiệt ảo đến 30 °C. Giữ trong khoảng 30–35 °C trong mô hình. Chọn enzym của men rượu trong mô hình. — 20.3 s · 50.11 mL · 25.0 °C
7. Bọt CO2 tăng chậm trong mô hình, etanol tăng trong bảng chất. — 70.8 s · 50.11 mL · 30.0 °C · CO2 tự do đã sinh ≈ 2.00 mmol
8. Đối chiếu hệ số phương trình với số mol sản phẩm, thời gian đã rút ngắn — 76.6 s · 50.11 mL · 30.0 °C · CO2 tự do đã sinh ≈ 2.00 mmol

**Dự kiến** Khí CO2 xuất hiện; dung dịch không tự chuyển sang màu đặc trưng.

**Giải thích** Enzym xúc tác phân giải glucose tạo etanol và CO2.

## 135. Metylamin nhận proton từ HCl · methylamine_hcl

Bài học · CH3NH2 + HCl -> CH3NH3Cl

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.9 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3NH2
- 19.10 s · Tiếp nhận HCl
- 27.60 s · Mốc 1 µmol · CH3NH3Cl tạo thành 0,00111 mmol
- 35.80 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CH3NH2 trong bình 0,499 mmol · CH3NH3Cl tạo thành 0,501 mmol
- 45.83 s · Kết quả mô hình · CH3NH2 trong bình 0 mmol · CH3NH3Cl tạo thành 1 mmol

1. Chọn dung dịch metylamin và HCl riêng; không dùng mùi để nhận biết. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 48.1 mL — 8.9 s · 48.07 mL · 25.0 °C
3. Rót dung dịch CH3NH2 · 1.00 mL — 16.2 s · 49.07 mL · 25.0 °C
4. Cho các mẫu tiếp xúc theo lượng đã chọn. — 18.3 s · 49.07 mL · 25.0 °C
5. Rót dung dịch HCl · 1.00 mL — 21.3 s · 50.04 mL · 25.0 °C · HCl đã vào bình 97.4%
6. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 23.5 s · 50.07 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 50.07 mL · 25.0 °C
8. Muối metylamoni tăng, metylamin và HCl giảm theo tỉ lệ 1:1. — 47.8 s · 50.07 mL · 25.0 °C
9. Đối chiếu tính bazơ của amin, không tự gán khói trắng cho hai dung dịch loãng. — 53.6 s · 50.07 mL · 25.0 °C

**Dự kiến** Không có hiện tượng màu đặc trưng trong dung dịch.

**Giải thích** Cặp electron tự do trên N giúp amin nhận proton.

## 136. Anilin và nước brom · aniline_bromine

Kết tủa · C6H5NH2 + 3Br2 -> C6H2Br3NH2 + 3HBr

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 46.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận C6H5NH2
- 11.78 s · Tiếp nhận Br2
- 20.28 s · Pha rắn ghi nhận trong mẫu · 0.366 mg

1. Chọn mẫu anilin và nước brom trong bài mô phỏng. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch C6H5NH2 · 0.828 mL — 8.9 s · 0.83 mL · 25.0 °C
3. Cho các mẫu tiếp xúc, không cần tự bổ sung một nguồn mồi lửa. — 10.9 s · 0.83 mL · 25.0 °C
4. Rót dung dịch Br2 · 48.8 mL — 14.0 s · 48.32 mL · 25.0 °C · Br2 đã vào bình 97.4%
5. Ngừng thêm Br2 và quan sát mẫu sau khi trộn — 16.2 s · 49.58 mL · 25.0 °C
6. Mẫu ở nhiệt độ thường. — 20.3 s · 49.58 mL · 25.0 °C
7. Màu brom giảm, hạt trắng hình thành. — 40.5 s · 49.58 mL · 25.0 °C · C6H2Br3NH2 330 mg
8. Gắn hiện tượng với phản ứng thế ở vòng thơm được nhóm NH2 hoạt hóa. — 46.3 s · 49.58 mL · 25.0 °C · C6H2Br3NH2 330 mg

**Dự kiến** Mất màu nước brom và xuất hiện kết tủa trắng.

**Giải thích** Nhóm NH2 hoạt hóa vòng thơm, phản ứng tạo 2,4,6-tribromoanilin.

## 137. Glycine phản ứng với axit · glycine_hcl

Bài học · NH2CH2COOH + HCl -> ClH3NCH2COOH

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.9 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NH2CH2COOH
- 19.10 s · Tiếp nhận HCl
- 27.60 s · Mốc 1 µmol · ClH3NCH2COOH tạo thành 0,00111 mmol
- 35.80 s · Đạt ít nhất một nửa lượng theo tỉ lượng · NH2CH2COOH trong bình 0,499 mmol · ClH3NCH2COOH tạo thành 0,501 mmol
- 45.83 s · Kết quả mô hình · NH2CH2COOH trong bình 0 mmol · ClH3NCH2COOH tạo thành 1 mmol

1. Chuẩn bị mẫu glycine và HCl riêng. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 47.1 mL — 8.9 s · 47.05 mL · 25.0 °C
3. Rót dung dịch NH2CH2COOH · 2.00 mL — 16.2 s · 49.05 mL · 25.0 °C
4. Cho tiếp xúc và theo dõi lượng proton được biểu diễn trong phương trình. — 18.3 s · 49.05 mL · 25.0 °C
5. Rót dung dịch HCl · 1.00 mL — 21.3 s · 50.03 mL · 25.0 °C · HCl đã vào bình 97.4%
6. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 23.5 s · 50.05 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 50.05 mL · 25.0 °C
8. Muối của nhóm amino đã nhận proton tăng lên. — 47.8 s · 50.05 mL · 25.0 °C
9. So sánh với bài glycine–NaOH để thấy tính lưỡng tính. — 53.6 s · 50.05 mL · 25.0 °C

**Dự kiến** Không có khí hoặc kết tủa đặc trưng.

**Giải thích** Nhóm amino của glycine nhận proton từ axit.

## 138. Glycine phản ứng với kiềm · glycine_naoh

Bài học · NH2CH2COOH + NaOH -> NH2CH2COONa + H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.9 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NH2CH2COOH
- 19.10 s · Tiếp nhận NaOH
- 27.60 s · Mốc 1 µmol · NH2CH2COONa tạo thành 0,00111 mmol
- 35.80 s · Đạt ít nhất một nửa lượng theo tỉ lượng · NH2CH2COOH trong bình 0,499 mmol · NH2CH2COONa tạo thành 0,501 mmol
- 45.83 s · Kết quả mô hình · NH2CH2COOH trong bình 0 mmol · NH2CH2COONa tạo thành 1 mmol

1. Chuẩn bị glycine và NaOH trong mô phỏng. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 47.0 mL — 8.9 s · 47.04 mL · 25.0 °C
3. Rót dung dịch NH2CH2COOH · 2.00 mL — 16.2 s · 49.04 mL · 25.0 °C
4. Cho tiếp xúc theo tỉ lệ lượng chất đã chọn. — 18.3 s · 49.04 mL · 25.0 °C
5. Rót dung dịch NaOH · 1.00 mL — 21.3 s · 50.01 mL · 25.0 °C · NaOH đã vào bình 97.4%
6. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 23.5 s · 50.04 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 50.04 mL · 25.0 °C
8. Nhóm COOH được trung hòa, muối glycinat tăng. — 47.8 s · 50.04 mL · 25.0 °C
9. Đối chiếu khả năng phản ứng cả với axit lẫn bazơ của glycine. — 53.6 s · 50.04 mL · 25.0 °C

**Dự kiến** Không có biến đổi màu đặc trưng.

**Giải thích** Nhóm cacboxyl của glycine thể hiện tính axit với kiềm.

## 139. CuO tan trong HCl · cuo_hcl

Bài học · CuO + 2HCl -> CuCl2 + H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 51.0 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận CuO
- 18.98 s · CuO trong bình 0,0357 mmol (2,84 mg rắn)
- 27.40 s · Mốc 1 µmol · CuCl2 tạo thành 0,00125 mmol
- 34.42 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CuO trong bình 0,499 mmol (39,7 mg rắn) · CuCl2 tạo thành 0,501 mmol
- 42.93 s · Kết quả mô hình · CuO trong bình 0 mmol (0 mg rắn) · CuCl2 tạo thành 1 mmol

1. Kiểm tra màu oxit và độ trong của dung dịch axit — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 48.0 mL — 8.9 s · 48.03 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 50.03 mL · 25.0 °C
4. Theo dõi mép hạt oxit khi tiếp xúc axit — 18.3 s · 50.03 mL · 25.0 °C
5. Chuyển chất rắn CuO · 0.0795 g — 21.3 s · 50.03 mL · 25.0 °C · CuO đã vào bình 96.4% · CuO 76.7 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 50.03 mL · 25.0 °C · CuO 79.5 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 50.03 mL · 25.0 °C · CuO 79.5 mg
8. Chất rắn tan dần, màu xanh trong dung dịch tăng. — 44.9 s · 50.03 mL · 25.0 °C
9. So sánh lượng oxit chưa tan với màu dung dịch muối. Phương trình không sinh khí — 50.7 s · 50.03 mL · 25.0 °C

**Dự kiến** CuO đen tan dần; dung dịch Cu(II) chuyển xanh.

**Giải thích** Oxit bazơ phản ứng với axit tạo muối và nước.

## 140. Fe2O3 tan trong HCl · fe2o3_hcl

Bài học · Fe2O3 + 6HCl -> 2FeCl3 + 3H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 51.0 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận Fe2O3
- 18.98 s · Fe2O3 trong bình 0,0357 mmol (5,7 mg rắn)
- 27.40 s · Mốc 1 µmol · FeCl3 tạo thành 0,0025 mmol
- 34.42 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Fe2O3 trong bình 0,499 mmol (79,7 mg rắn) · FeCl3 tạo thành 1 mmol
- 42.93 s · Kết quả mô hình · Fe2O3 trong bình 0 mmol (0 mg rắn) · FeCl3 tạo thành 2 mmol

1. Kiểm tra màu oxit và độ trong của dung dịch axit — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 44.1 mL — 8.9 s · 44.10 mL · 25.0 °C
3. Rót dung dịch HCl · 6.00 mL — 16.2 s · 50.10 mL · 25.0 °C
4. Theo dõi mép hạt oxit khi tiếp xúc axit — 18.3 s · 50.10 mL · 25.0 °C
5. Chuyển chất rắn Fe2O3 · 0.160 g — 21.3 s · 50.10 mL · 25.0 °C · Fe2O3 đã vào bình 96.4% · Fe2O3 154 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 50.10 mL · 25.0 °C · Fe2O3 160 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 50.10 mL · 25.0 °C · Fe2O3 160 mg
8. Màu rắn giảm, dung dịch Fe(III) ngả vàng. — 44.9 s · 50.10 mL · 25.0 °C
9. So sánh lượng oxit chưa tan với màu dung dịch muối. Phương trình không sinh khí — 50.7 s · 50.10 mL · 25.0 °C

**Dự kiến** Chất rắn nâu đỏ tan, dung dịch vàng xuất hiện.

**Giải thích** Axit tiêu thụ oxit, tạo muối Fe(III) tan.

## 141. Vôi sống phản ứng với nước · cao_water

Kết tủa · CaO + H2O -> Ca(OH)2

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 43.7 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.67 s · Tiếp nhận CaO
- 20.08 s · Pha rắn ghi nhận trong mẫu · 0.0926 mg

1. Nhận diện vôi sống CaO, khác nước vôi trong Ca(OH)2. — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 50.0 mL — 8.9 s · 50.02 mL · 25.0 °C
3. Cho nước tiếp xúc mẫu vôi ảo. — 10.9 s · 50.02 mL · 25.0 °C
4. Chuyển chất rắn CaO · 0.0561 g — 14.0 s · 50.02 mL · 25.0 °C · CaO đã vào bình 96.4% · CaO 54.1 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 16.0 s · 50.02 mL · 25.0 °C · CaO 56.1 mg
6. Mẫu ở nhiệt độ thường. — 20.1 s · 50.02 mL · 25.0 °C · CaO 56.1 mg
7. Sản phẩm trắng tạo thành; phản ứng thực tỏa nhiệt nhưng bài này không giả số đo nhiệt lượng. — 37.6 s · 50.02 mL · 25.0 °C · Ca(OH)2 54.9 mg
8. Mức đục phụ thuộc lượng Ca(OH)2 vượt độ tan; hình ảnh là giản lược. — 43.4 s · 50.02 mL · 25.0 °C · Ca(OH)2 35.1 mg

**Dự kiến** Tạo sản phẩm trắng; có thể thấy huyền phù khi vượt độ tan.

**Giải thích** CaO hydrat hóa tạo Ca(OH)2.

## 142. Nung đá vôi · caco3_heat

Tạo khí / khói · CaCO3 -> CaO + CO2

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 36.6 s · 25.0–850.0 °C.

- 4.37 s · Tiếp nhận CaCO3
- 12.77 s · Bắt đầu sinh khí CO2

1. Chế độ mô hình thiết bị công nghiệp. Giá trị đặt không phải điều kiện cho cốc thủy tinh — 1.5 s · Bình nhận chưa có mẫu
2. Đối chiếu trạng thái chất đầu và điều kiện hoạt hóa của mô hình — 3.6 s · Bình nhận chưa có mẫu
3. Chuyển chất rắn CaCO3 · 0.100 g — 6.6 s · 25.0 °C · CaCO3 đã vào bình 96.4% · CaCO3 96.5 mg
4. Đặt thìa về khay và kiểm tra phần rắn trong bình — 8.7 s · 25.0 °C · CaCO3 100 mg
5. Gia nhiệt ảo đến 850 °C. Đạt ít nhất 850 °C trong mô hình. — 12.7 s · 25.0 °C · CaCO3 100 mg
6. CO2 tăng, CaO rắn được tạo thành và vẫn có màu trắng. — 30.5 s · 850.0 °C · CaO 56.1 mg · CO2 tự do đã sinh ≈ 1.00 mmol
7. Đọc chuyển hóa mô hình. Không đồng nhất với hiệu suất thực tế sau tách sản phẩm — 36.3 s · 850.0 °C · CaO 56.1 mg · CO2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** CO2 không màu thoát ra, chất rắn trắng còn lại.

**Giải thích** CaCO3 phân hủy nhiệt tạo CaO và CO2.

## 143. Cu(OH)2 tan trong axit · cuoh2_hcl

Bài học · Cu(OH)2 + 2HCl -> CuCl2 + 2H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.7 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận Cu(OH)2
- 18.98 s · Cu(OH)2 trong bình 0,0357 mmol (3,48 mg rắn)
- 27.40 s · Mốc 1 µmol · CuCl2 tạo thành 0,00111 mmol
- 35.60 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu(OH)2 trong bình 0,499 mmol (48,7 mg rắn) · CuCl2 tạo thành 0,501 mmol
- 45.63 s · Kết quả mô hình · Cu(OH)2 trong bình 0 mmol (0 mg rắn) · CuCl2 tạo thành 1 mmol

1. Xác định màu và lượng hiđroxit rắn trước khi trộn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 48.0 mL — 8.9 s · 48.03 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 50.03 mL · 25.0 °C
4. Quan sát ranh giới giữa phần rắn và dung dịch khi axit tiếp xúc hiđroxit — 18.3 s · 50.03 mL · 25.0 °C
5. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 21.3 s · 50.03 mL · 25.0 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 94.1 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 50.03 mL · 25.0 °C · Cu(OH)2 97.6 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 50.03 mL · 25.0 °C · Cu(OH)2 97.6 mg
8. Kết tủa xanh nhạt tan, pha lỏng trong hơn. — 47.6 s · 50.03 mL · 25.0 °C
9. Phân biệt cặn lắng xuống với hiđroxit tan do trung hòa — 53.4 s · 50.03 mL · 25.0 °C

**Dự kiến** Kết tủa tan, dung dịch Cu(II) còn màu xanh.

**Giải thích** Axit tiêu thụ OH, kéo cân bằng hòa tan hydroxide.

## 144. Al(OH)3 tan trong axit · aloh3_hcl

Bài học · Al(OH)3 + 3HCl -> AlCl3 + 3H2O

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 53.7 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận Al(OH)3
- 18.98 s · Al(OH)3 trong bình 0,0357 mmol (2,79 mg rắn)
- 27.40 s · Mốc 1 µmol · AlCl3 tạo thành 0,00111 mmol
- 35.60 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Al(OH)3 trong bình 0,499 mmol (38,9 mg rắn) · AlCl3 tạo thành 0,501 mmol
- 45.63 s · Kết quả mô hình · Al(OH)3 trong bình 0 mmol (0 mg rắn) · AlCl3 tạo thành 1 mmol

1. Xác định màu và lượng hiđroxit rắn trước khi trộn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 47.0 mL — 8.9 s · 47.05 mL · 25.0 °C
3. Rót dung dịch HCl · 3.00 mL — 16.2 s · 50.05 mL · 25.0 °C
4. Quan sát ranh giới giữa phần rắn và dung dịch khi axit tiếp xúc hiđroxit — 18.3 s · 50.05 mL · 25.0 °C
5. Chuyển chất rắn Al(OH)3 · 0.0780 g — 21.3 s · 50.05 mL · 25.0 °C · Al(OH)3 đã vào bình 96.4% · Al(OH)3 75.2 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 50.05 mL · 25.0 °C · Al(OH)3 78.0 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 50.05 mL · 25.0 °C · Al(OH)3 78.0 mg
8. Lượng keo trắng giảm, pha lỏng trở lại trong. — 47.6 s · 50.05 mL · 25.0 °C
9. Phân biệt cặn lắng xuống với hiđroxit tan do trung hòa — 53.4 s · 50.05 mL · 25.0 °C

**Dự kiến** Keo trắng tan thành dung dịch không màu.

**Giải thích** Al(OH)3 phản ứng được với axit nhờ các nhóm hydroxide.

## 145. (C6H11O6)2Cu + NaOH + H2O · glucose_complex_alkaline

Kết tủa · 2(C6H11O6)2Cu + NaOH + H2O -> C6H11O7Na + Cu2O + 3C6H12O6

**Cảnh báo trong bài** Mẫu và điều kiện trong bài này chỉ dùng cho mô phỏng; không thay thế quy trình thực hành do giáo viên thẩm định.

**Lượt chạy** 56.9 s · 25.0–66.0 °C.

- 4.47 s · Tiếp nhận (C6H11O6)2Cu
- 11.78 s · Tiếp nhận NaOH
- 30.85 s · Xuất hiện Cu2O · 0.132 mg pha rắn

1. Đối chiếu nhãn và trạng thái của (C6H11O6)2Cu, NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch (C6H11O6)2Cu · 29.0 mL — 8.9 s · 28.99 mL · 25.0 °C
3. Theo dõi sự hình thành Cu2O (rắn) — 10.9 s · 28.99 mL · 25.0 °C
4. Rót dung dịch NaOH · 0.967 mL — 14.0 s · 29.94 mL · 25.0 °C · NaOH đã vào bình 97.4%
5. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 16.2 s · 29.96 mL · 25.0 °C
6. Gia nhiệt ảo đến 65 °C. — 30.7 s · 29.96 mL · 64.8 °C
7. Theo dõi sự hình thành Cu2O (rắn) — 50.8 s · 29.96 mL · 65.9 °C · Cu2O 143 mg
8. Kiểm tra mẫu sau khi ngừng cấp NaOH · Theo dõi sự hình thành Cu2O (rắn) — 56.6 s · 29.96 mL · 65.3 °C · Cu2O 143 mg

**Dự kiến** Kết tủa Cu2O đỏ gạch hình thành khi đủ điều kiện.

**Giải thích** Nhóm chức khử của glucose bị oxi hóa thành gluconat trong kiềm.

## 146. Na2S2O3 + HCl · thiosulfate_acid_clock

Tạo khí / khói · Na2S2O3(aq) + 2HCl(aq) -> 2NaCl(aq) + SO2(g) + S(s) + H2O(l)

**Cảnh báo trong bài** Mô phỏng sinh SO2 độc, không nhận biết bằng ngửi khí.

**Dạng ion** S2O3(2-)(aq) + 2H+(aq) -> SO2(g) + S(s) + H2O(l)

**Lượt chạy** 75.5 s · 24.6–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2S2O3
- 19.10 s · Tiếp nhận HCl
- 19.10 s · Bắt đầu sinh khí SO2
- 19.18 s · Xuất hiện S · 0.00107 mg pha rắn

1. Đặt dấu × bên dưới bình. Quan sát từ trên trong mô hình có thoát khí · Chuẩn bị cùng nền quan sát, xác định lúc bắt đầu theo dõi — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.8 mL — 8.9 s · 17.76 mL · 25.0 °C
3. Rót dung dịch Na2S2O3 · 10.0 mL — 16.2 s · 27.76 mL · 25.0 °C
4. Lấy thời điểm chất cuối chạm mẫu làm mốc — 18.3 s · 27.76 mL · 25.0 °C
5. Rót dung dịch HCl · 2.00 mL — 21.3 s · 29.71 mL · 24.9 °C · HCl đã vào bình 97.4% · S 6.30 mg · SO2 tự do đã sinh ≈ 0.197 mmol
6. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 23.5 s · 29.76 mL · 24.8 °C · S 16.7 mg · SO2 tự do đã sinh ≈ 0.522 mmol
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.76 mL · 24.7 °C · S 26.1 mg · SO2 tự do đã sinh ≈ 0.813 mmol
8. Theo dõi sự hình thành SO2 (khí), S (rắn) — 69.3 s · 29.76 mL · 24.6 °C · S 32.1 mg · SO2 tự do đã sinh ≈ 1.00 mmol
9. Đọc đồng hồ ở ngưỡng mất tương phản của dấu × — 72.2 s · 29.76 mL · 24.6 °C · S 32.1 mg · SO2 tự do đã sinh ≈ 1.00 mmol · Tương phản ≤ 10% · 4.52 s
10. Lưu huỳnh làm mẫu đục. Ngưỡng nhìn chỉ minh họa, không dùng để suy ra hằng số tốc độ · Phân biệt thời gian chờ với thời gian mẫu đổi màu hoặc đục lên — 75.2 s · 29.76 mL · 24.6 °C · S 32.1 mg · SO2 tự do đã sinh ≈ 1.00 mmol · Tương phản ≤ 10% · 4.52 s

**Dự kiến** Lưu huỳnh keo làm dịch đục dần; SO2 sinh ra không màu, không phải khói trắng.

**Giải thích** Thiosulfate phân hủy trong axit, khác đồng hồ iot–tinh bột. Lượng S và SO2 bị chặn theo chất giới hạn; thời gian là minh họa.

## 147. Fe(OH)3 + HCl · feoh3_hcl

Biến đổi khác · Fe(OH)3(s) + 3HCl(aq) -> FeCl3(aq) + 3H2O(l)

**Dạng ion** Fe(OH)3(s) + 3H+(aq) -> Fe(3+)(aq) + 3H2O(l)

**Lượt chạy** 51.4 s · 25.0–25.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận Fe(OH)3
- 18.98 s · Fe(OH)3 trong bình 0,0354 mmol (3,78 mg rắn)
- 19.02 s · Mốc 1 µmol · FeCl3 tạo thành 0,00102 mmol
- 21.45 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Fe(OH)3 trong bình 0,499 mmol (53,3 mg rắn) · FeCl3 tạo thành 0,501 mmol
- 43.33 s · Kết quả mô hình · Fe(OH)3 trong bình <0,001 mmol (<0,001 mg rắn) · FeCl3 tạo thành 1 mmol

1. Xác định màu và lượng hiđroxit rắn trước khi trộn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.9 mL — 8.9 s · 26.94 mL · 25.0 °C
3. Rót dung dịch HCl · 3.00 mL — 16.2 s · 29.94 mL · 25.0 °C
4. Quan sát ranh giới giữa phần rắn và dung dịch khi axit tiếp xúc hiđroxit — 18.3 s · 29.94 mL · 25.0 °C
5. Chuyển chất rắn Fe(OH)3 · 0.107 g — 21.3 s · 29.94 mL · 25.2 °C · Fe(OH)3 đã vào bình 96.4% · Fe(OH)3 56.0 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.94 mL · 25.4 °C · Fe(OH)3 18.3 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.94 mL · 25.5 °C · Fe(OH)3 1.75 mg
8. Kiểm tra phần hiđroxit nâu đỏ còn lại sau khi tiếp xúc với axit — 45.1 s · 29.94 mL · 25.5 °C
9. Phân biệt cặn lắng xuống với hiđroxit tan do trung hòa — 51.1 s · 29.94 mL · 25.5 °C

**Dự kiến** Bông Fe(OH)₃ nâu giảm khi thêm HCl. Nếu acid thiếu hoặc dung dịch đạt bão hòa, vẫn còn kết tủa; không sinh khí.

**Giải thích** Acid tiêu thụ theo lượng chất rắn thực sự hòa tan. Bộ tính xét thủy phân, phức chloride và độ bão hòa của pha vô định hình; thời gian hoạt ảnh chưa hiệu chuẩn thực nghiệm.

## 148. Al2(SO4)3 + NaOH · al2so43_naoh

Kết tủa · Al2(SO4)3(aq) + 6NaOH(aq) -> 2Al(OH)3(s) + 3Na2SO4(aq)

**Dạng ion** Al(3+)(aq) + 3OH-(aq) -> Al(OH)3(s)

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Al2(SO4)3
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Al(OH)3 · 0.0747 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 4.87 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.916 |
| 2 | 19.75 | 0.10 | 2.21 |
| 3 | 20.35 | 0.15 | 3.54 |
| 4 | 20.95 | 0.20 | 4.87 |

1. Phân biệt bài tạo hiđroxit với bài cho dư kiềm — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.3 mL — 8.9 s · 28.35 mL · 25.0 °C
3. Rót dung dịch Al2(SO4)3 · 1.00 mL — 16.2 s · 29.34 mL · 25.0 °C
4. Theo dõi phần keo đầu tiên khi thuốc thử tiếp xúc muối — 18.3 s · 29.34 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 29.49 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 3.48 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 29.54 mL · 25.0 °C · Pha rắn 4.99 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 29.54 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 0.400 mL — 31.0 s · 29.93 mL · 25.0 °C · NaOH đã vào bình 97.4% · Pha rắn 14.5 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.94 mL · 25.0 °C · Pha rắn 15.6 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.94 mL · 25.0 °C · Pha rắn 15.6 mg
11. Theo dõi sự hình thành Al(OH)3 (rắn) — 39.4 s · 29.94 mL · 25.0 °C · Pha rắn 15.6 mg
12. Ghi phần rắn cuối. Không suy ra keo đã tan khi chưa cấp đủ thuốc thử — 45.1 s · 29.94 mL · 25.0 °C · Pha rắn 15.6 mg

**Dự kiến** Keo Al(OH)3 trắng xuất hiện khi dung dịch quá bão hòa. Lượng keo phụ thuộc pH và thuốc thử; kiềm dư có thể làm giảm phần rắn.

**Giải thích** Sulfate vừa là ion nền vừa tạo phức nhôm hòa tan; phải tính phân bố ion trước khi xác định lượng kết tủa.

## 149. AlCl3 + NaOH · alcl3_naoh_excess

Biến đổi khác · AlCl3(aq) + 4NaOH(aq) -> Na[Al(OH)4](aq) + 3NaCl(aq)

**Dạng ion** Al(3+)(aq) + 4OH-(aq) -> [Al(OH)4]-(aq)

**Lượt chạy** 35.1 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaOH
- 19.15 s · Tiếp nhận AlCl3
- 19.15 s · Muối nhôm vào dung dịch kiềm đang khuấy · NaOH còn 0.593 mmol
- 19.15 s · Mốc 1 µmol · Na[Al(OH)4] tạo thành 0,00185 mmol
- 20.35 s · Đạt ít nhất một nửa lượng theo tỉ lượng · AlCl3 trong bình 0,0247 mmol · Na[Al(OH)4] tạo thành 0,0503 mmol
- 27.03 s · Kết quả mô hình · AlCl3 trong bình <0,001 mmol · Na[Al(OH)4] tạo thành 0,1 mmol

1. Đối chiếu lượng kiềm với lượng nhôm trong mẫu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.2 mL — 8.9 s · 29.17 mL · 25.0 °C
3. Rót dung dịch NaOH · 0.600 mL — 16.2 s · 29.76 mL · 25.0 °C
4. Quan sát phần keo trắng trước khi xét tác dụng của kiềm dư — 18.3 s · 29.76 mL · 25.0 °C
5. Nhỏ bằng pipet AlCl3 · 0.200 mL — 20.8 s · 29.91 mL · 25.0 °C · AlCl3 đã vào bình 75.0%
6. Ngừng thêm AlCl3 và quan sát mẫu sau khi trộn — 22.9 s · 29.96 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.0 s · 29.96 mL · 25.0 °C
8. Theo dõi lượng aluminat hòa tan khi kiềm dư — 29.0 s · 29.96 mL · 25.0 °C
9. Đối chiếu lượng Al(OH)₃ còn lại với lượng aluminat tan. Độ trong không cho biết nồng độ — 34.8 s · 29.96 mL · 25.0 °C

**Dự kiến** Khi kiềm đủ dư, nhôm tồn tại chủ yếu dưới dạng aluminate hòa tan. Không tự tạo đám keo trắng hoặc bọt khí.

**Giải thích** Lượng aluminate được giới hạn theo cân bằng nhôm và pH. Nếu còn quá bão hòa Al(OH)3, cần xét phần keo còn lại trước.

## 150. Al2(SO4)3 + NaOH · al2so43_naoh_excess

Biến đổi khác · Al2(SO4)3(aq) + 8NaOH(aq) -> 2Na[Al(OH)4](aq) + 3Na2SO4(aq)

**Dạng ion** Al(3+)(aq) + 4OH-(aq) -> [Al(OH)4]-(aq)

**Lượt chạy** 35.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaOH
- 19.10 s · Tiếp nhận Al2(SO4)3
- 19.10 s · Muối nhôm vào dung dịch kiềm đang khuấy · NaOH còn 1.20 mmol
- 19.30 s · Mốc 1 µmol · Na[Al(OH)4] tạo thành 0,00115 mmol
- 20.52 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Al2(SO4)3 trong bình 0,0126 mmol · Na[Al(OH)4] tạo thành 0,102 mmol
- 27.58 s · Kết quả mô hình · Al2(SO4)3 trong bình <0,001 mmol · Na[Al(OH)4] tạo thành 0,2 mmol

1. Đối chiếu lượng kiềm với lượng nhôm trong mẫu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.7 mL — 8.9 s · 27.72 mL · 25.0 °C
3. Rót dung dịch NaOH · 1.20 mL — 16.2 s · 28.92 mL · 25.0 °C
4. Quan sát phần keo trắng trước khi xét tác dụng của kiềm dư — 18.3 s · 28.92 mL · 25.0 °C
5. Rót dung dịch Al2(SO4)3 · 1.00 mL — 21.3 s · 29.89 mL · 25.0 °C · Al2(SO4)3 đã vào bình 97.4%
6. Ngừng thêm Al2(SO4)3 và quan sát mẫu sau khi trộn — 23.5 s · 29.92 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.92 mL · 25.0 °C
8. Đối chiếu hai mol aluminat trên một mol muối nhôm sunfat — 29.6 s · 29.92 mL · 25.0 °C
9. Đối chiếu lượng Al(OH)₃ còn lại với lượng aluminat tan. Độ trong không cho biết nồng độ — 35.3 s · 29.92 mL · 25.0 °C

**Dự kiến** Khi kiềm đủ dư, nhôm tồn tại chủ yếu dưới dạng aluminate hòa tan. Không tự tạo đám keo trắng hoặc bọt khí.

**Giải thích** Lượng aluminate được giới hạn theo cân bằng nhôm và pH. Nếu còn quá bão hòa Al(OH)3, cần xét phần keo còn lại trước.

## 151. Fe + AgNO3 · fe_agno3

Tạo kim loại · Fe(s) + 2AgNO3(aq) -> Fe(NO3)2(aq) + 2Ag(s)

**Dạng ion** Fe(s) + 2Ag+(aq) -> Fe(2+)(aq) + 2Ag(s)

**Lượt chạy** 46.1 s · 25.0–26.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 18.98 s · Tiếp nhận Fe
- 18.98 s · Xuất hiện Ag · 0.0240 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Fe trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.60 mL — 8.9 s · 9.60 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 29.60 mL · 25.0 °C
4. Quan sát vị trí Ag bám trên Fe — 18.3 s · 29.60 mL · 25.0 °C
5. Chuyển chất rắn Fe · 0.0558 g — 21.3 s · 29.60 mL · 25.3 °C · Fe đã vào bình 96.4% · Fe 43.5 mg · Ag 40.0 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.60 mL · 25.8 °C · Fe 31.0 mg · Ag 96.0 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.60 mL · 26.4 °C · Fe 14.5 mg · Ag 160 mg
8. Theo dõi sự hình thành Ag (rắn) — 39.9 s · 29.60 mL · 26.8 °C · Ag 216 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 42.8 s · 29.60 mL · 26.8 °C · Ag 216 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Ag mới bám với màu của dung dịch còn lại — 45.8 s · 29.60 mL · 26.8 °C · Ag 216 mg

**Dự kiến** Lớp rêu bạc mịn màu xám bạc mờ (dạng lông tơ dày ngắn) phủ quanh phần sắt ngập dung dịch, khác với nhánh kim dài lấp lánh trên đồng; dung dịch chuyển xanh lục rất nhạt.

**Giải thích** Sắt khử Ag⁺ với ΔE° = +1.24 V mạnh hơn đồng (+0.46 V), tốc độ tạo mầm nhanh tạo các sợi bạc mảnh dày dạng rêu xốp thay vì tinh thể kim lớn sắc cạnh.

## 152. Fe + CuCl2 · fe_cucl2

Tạo kim loại · Fe(s) + CuCl2(aq) -> FeCl2(aq) + Cu(s)

**Dạng ion** Fe(s) + Cu(2+)(aq) -> Fe(2+)(aq) + Cu(s)

**Lượt chạy** 45.6 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuCl2
- 18.98 s · Tiếp nhận Fe
- 18.98 s · Xuất hiện Cu · 0.00744 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Fe trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 24.8 mL — 8.9 s · 24.85 mL · 25.0 °C
3. Rót dung dịch CuCl2 · 5.00 mL — 16.2 s · 29.85 mL · 25.0 °C
4. Quan sát vị trí Cu bám trên Fe — 18.3 s · 29.85 mL · 25.0 °C
5. Chuyển chất rắn Fe · 0.0558 g — 21.3 s · 29.85 mL · 25.2 °C · Fe đã vào bình 96.4% · Fe 43.0 mg · Cu 12.3 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.85 mL · 25.4 °C · Fe 30.1 mg · Cu 29.3 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.85 mL · 25.7 °C · Fe 13.5 mg · Cu 48.2 mg
8. Theo dõi sự hình thành Cu (rắn) — 39.4 s · 29.85 mL · 25.9 °C · Cu 63.5 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 42.3 s · 29.85 mL · 25.9 °C · Cu 63.5 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Cu mới bám với màu của dung dịch còn lại — 45.3 s · 29.85 mL · 25.9 °C · Cu 63.5 mg

**Dự kiến** Lớp đồng sần hạt thô (nodular) màu đỏ nâu sẫm bám dày và xốp hơn rõ rệt so với trong CuSO₄; dung dịch xanh ngọc CuCl₂ nhạt dần sang xanh lục nhạt.

**Giải thích** Ion Cl⁻ kích thước nhỏ phá vỡ nhanh màng oxit sắt và gây ăn mòn lỗ vi pin điện hóa, đẩy mạnh tốc độ tạo mầm tạo vỏ đồng hạt thô xốp dễ bong hơn môi trường sunfat.

## 153. Al + CuSO4 · al_cuso4

Tạo kim loại · 2Al(s) + 3CuSO4(aq) -> Al2(SO4)3(aq) + 3Cu(s)

**Dạng ion** 2Al(s) + 3Cu(2+)(aq) -> 2Al(3+)(aq) + 3Cu(s)

**Lượt chạy** 90.7 s · 25.0–32.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.53 s · Tiếp nhận Al
- 20.73 s · Xuất hiện Cu · 1.05 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Al trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.7 mL — 8.9 s · 23.70 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 6.00 mL — 16.2 s · 29.70 mL · 25.0 °C
4. Quan sát vị trí Cu bám trên Al — 18.3 s · 29.70 mL · 25.0 °C
5. Chuyển chất rắn Al · 0.0540 g — 20.5 s · 29.70 mL · 25.0 °C · Al đã vào bình 50.0% · Al 27.0 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.7 s · 29.70 mL · 27.2 °C · Al 38.6 mg · Cu 54.3 mg
7. Mẫu ở nhiệt độ thường. — 26.8 s · 29.70 mL · 29.9 °C · Al 19.7 mg · Cu 121 mg
8. Theo dõi sự hình thành Cu (rắn) — 84.6 s · 29.68 mL · 31.7 °C · Cu 191 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 87.4 s · 29.68 mL · 31.6 °C · Cu 191 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Cu mới bám với màu của dung dịch còn lại — 90.4 s · 29.68 mL · 31.5 °C · Cu 191 mg

**Dự kiến** Do màng thụ động Al₂O₃ bền trong môi trường sunfat, đồng chỉ kết tinh cục bộ tại các điểm xước/mép lá nhôm thành cụm hạt cầu (globular) màu đỏ nâu thay vì phủ đều toàn bộ bề mặt.

**Giải thích** Ion SO₄²⁻ khó xuyên thủng lớp oxit bảo vệ Al₂O₃ (khác hẳn ion Cl⁻ trong CuCl₂), nên phản ứng bị kìm hãm mạnh và chỉ mọc cụm hạt cầu tại vi khuyết tật.

## 154. Al + CuCl2 · al_cucl2

Tạo kim loại · 2Al(s) + 3CuCl2(aq) -> 2AlCl3(aq) + 3Cu(s)

**Dạng ion** 2Al(s) + 3Cu(2+)(aq) -> 2Al(3+)(aq) + 3Cu(s)

**Lượt chạy** 46.5 s · 25.0–32.7 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuCl2
- 19.53 s · Tiếp nhận Al
- 19.53 s · Xuất hiện Cu · 0.409 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Al trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 14.5 mL — 8.9 s · 14.55 mL · 25.0 °C
3. Rót dung dịch CuCl2 · 15.0 mL — 16.2 s · 29.55 mL · 25.0 °C
4. Quan sát vị trí Cu bám trên Al — 18.3 s · 29.55 mL · 25.0 °C
5. Chuyển chất rắn Al · 0.0540 g — 20.5 s · 29.55 mL · 25.9 °C · Al đã vào bình 50.0% · Al 20.8 mg · Cu 21.7 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.7 s · 29.55 mL · 28.8 °C · Al 27.7 mg · Cu 92.9 mg
7. Mẫu ở nhiệt độ thường. — 26.8 s · 29.55 mL · 31.4 °C · Al 9.69 mg · Cu 156 mg
8. Theo dõi sự hình thành Cu (rắn) — 40.3 s · 29.55 mL · 32.6 °C · Cu 191 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 43.2 s · 29.55 mL · 32.6 °C · Cu 191 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Cu mới bám với màu của dung dịch còn lại — 46.2 s · 29.55 mL · 32.5 °C · Cu 191 mg

**Dự kiến** Lá nhôm phản ứng cực nhanh, tỏa nhiệt mạnh kèm sủi bọt khí H₂ phụ; đồng xốp dạng san hô/bông màu đỏ gạch (coral sponge) mọc phồng dày đặc khi dung dịch xanh ngọc mất màu.

**Giải thích** Ion Cl⁻ xuyên thủng nhanh màng Al₂O₃ giải phóng ΔE° = +2.00 V tại các vi pin điện hóa dày đặc, làm đồng kết tủa xốp dạng san hô phồng thể tích và kèm phản ứng phụ Al với nước sinh H₂.

## 155. Al + AgNO3 · al_agno3

Tạo kim loại · Al(s) + 3AgNO3(aq) -> Al(NO3)3(aq) + 3Ag(s)

**Dạng ion** Al(s) + 3Ag+(aq) -> Al(3+)(aq) + 3Ag(s)

**Lượt chạy** 80.7 s · 25.0–30.0 °C.

- 4.47 s · Tiếp nhận AgNO3
- 12.22 s · Tiếp nhận Al
- 13.22 s · Xuất hiện Ag · 0.467 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Al trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch AgNO3 · 29.4 mL — 8.9 s · 29.41 mL · 25.0 °C
3. Quan sát vị trí Ag bám trên Al — 10.9 s · 29.41 mL · 25.0 °C
4. Chuyển chất rắn Al · 0.0270 g — 13.2 s · 29.41 mL · 25.0 °C · Al đã vào bình 50.0% · Al 13.5 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 15.4 s · 29.41 mL · 26.6 °C · Al 18.6 mg · Ag 100 mg
6. Mẫu ở nhiệt độ thường. — 19.5 s · 29.41 mL · 28.5 °C · Al 9.22 mg · Ag 213 mg
7. Theo dõi sự hình thành Ag (rắn) — 74.5 s · 29.41 mL · 29.7 °C · Ag 324 mg
8. Quan sát cận cảnh vùng kim loại mới hình thành — 77.4 s · 29.41 mL · 29.7 °C · Ag 324 mg
9. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Ag mới bám với màu của dung dịch còn lại — 80.4 s · 29.41 mL · 29.7 °C · Ag 324 mg

**Dự kiến** Tại các vết phá màng Al₂O₃ xuất hiện từng cụm bột xốp bạc màu xám sẫm mờ kèm vi bọt khí H₂; dung dịch Al(NO₃)₃ giữ trong suốt không màu.

**Giải thích** Khi màng Al₂O₃ bị phá cục bộ, hiệu thế lớn (ΔE° = +2.46 V) cùng bọt H₂ gây xáo trộn khiến bạc kết tủa dạng cụm bột xốp xám thay vì nhánh cây sắc nét.

## 156. Zn + CuCl2 · zn_cucl2

Tạo kim loại · Zn(s) + CuCl2(aq) -> ZnCl2(aq) + Cu(s)

**Dạng ion** Zn(s) + Cu(2+)(aq) -> Zn(2+)(aq) + Cu(s)

**Lượt chạy** 46.1 s · 25.0–26.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuCl2
- 19.00 s · Tiếp nhận Zn
- 19.00 s · Xuất hiện Cu · 0.0135 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Zn trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 24.8 mL — 8.9 s · 24.85 mL · 25.0 °C
3. Rót dung dịch CuCl2 · 5.00 mL — 16.2 s · 29.85 mL · 25.0 °C
4. Quan sát vị trí Cu bám trên Zn — 18.3 s · 29.85 mL · 25.0 °C
5. Chuyển chất rắn Zn · 0.0654 g — 21.3 s · 29.85 mL · 25.3 °C · Zn đã vào bình 95.5% · Zn 45.4 mg · Cu 16.6 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.85 mL · 25.8 °C · Zn 27.3 mg · Cu 37.0 mg
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.85 mL · 26.2 °C · Zn 8.68 mg · Cu 55.1 mg
8. Theo dõi sự hình thành Cu (rắn) — 39.9 s · 29.85 mL · 26.3 °C · Cu 63.5 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 42.8 s · 29.85 mL · 26.3 °C · Cu 63.5 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Cu mới bám với màu của dung dịch còn lại — 45.8 s · 29.85 mL · 26.3 °C · Cu 63.5 mg

**Dự kiến** Kẽm phủ lớp đồng xốp nâu đỏ nhanh chóng, dung dịch xanh lục lam của CuCl₂ mất màu dần thành không màu.

**Giải thích** Kẽm đẩy đồng ra khỏi dung dịch CuCl₂ tạo muối kẽm clorua tan không màu và đồng kim loại.

## 157. Zn + FeSO4 · zn_feso4

Tạo kim loại · Zn(s) + FeSO4(aq) -> ZnSO4(aq) + Fe(s)

**Dạng ion** Zn(s) + Fe(2+)(aq) -> Zn(2+)(aq) + Fe(s)

**Lượt chạy** 48.8 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeSO4
- 19.00 s · Tiếp nhận Zn
- 19.00 s · Xuất hiện Fe · 0.00633 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Zn trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 24.9 mL — 8.9 s · 24.85 mL · 25.0 °C
3. Rót dung dịch FeSO4 · 5.00 mL — 16.2 s · 29.85 mL · 25.0 °C
4. Quan sát vị trí Fe bám trên Zn — 18.3 s · 29.85 mL · 25.0 °C
5. Chuyển chất rắn Zn · 0.0654 g — 21.3 s · 29.85 mL · 25.0 °C · Zn đã vào bình 95.5% · Zn 52.4 mg · Fe 8.52 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.85 mL · 25.1 °C · Zn 40.9 mg · Fe 20.9 mg
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.85 mL · 25.2 °C · Zn 22.2 mg · Fe 36.9 mg
8. Theo dõi sự hình thành Fe (rắn) — 42.6 s · 29.84 mL · 25.3 °C · Fe 55.8 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 45.5 s · 29.84 mL · 25.3 °C · Fe 55.8 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Fe mới bám với màu của dung dịch còn lại — 48.5 s · 29.84 mL · 25.3 °C · Fe 55.8 mg

**Dự kiến** Một lớp sắt mịn màu xám sẫm bám trên bề mặt hạt kẽm, sắc xanh lục rất nhạt của dung dịch FeSO₄ nhạt dần.

**Giải thích** Kẽm hoạt động mạnh hơn sắt (E° Zn²⁺/Zn = -0.76 V < Fe²⁺/Fe = -0.44 V) nên khử được ion Fe²⁺.

## 158. Mg + FeSO4 · mg_feso4

Tạo kim loại · Mg(s) + FeSO4(aq) -> MgSO4(aq) + Fe(s)

**Dạng ion** Mg(s) + Fe(2+)(aq) -> Mg(2+)(aq) + Fe(s)

**Lượt chạy** 49.6 s · 25.0–27.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeSO4
- 19.33 s · Tiếp nhận Mg
- 19.33 s · Xuất hiện Fe · 0.0639 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Mg trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 24.9 mL — 8.9 s · 24.85 mL · 25.0 °C
3. Rót dung dịch FeSO4 · 5.00 mL — 16.2 s · 29.85 mL · 25.0 °C
4. Quan sát vị trí Fe bám trên Mg — 18.3 s · 29.85 mL · 25.0 °C
5. Chuyển chất rắn Mg · 0.0243 g — 20.8 s · 29.85 mL · 25.3 °C · Mg đã vào bình 66.7% · Mg 13.1 mg · Fe 7.15 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.9 s · 29.85 mL · 26.0 °C · Mg 13.7 mg · Fe 24.4 mg
7. Mẫu ở nhiệt độ thường. — 27.0 s · 29.85 mL · 26.7 °C · Mg 5.90 mg · Fe 42.3 mg
8. Theo dõi sự hình thành Fe (rắn) — 43.5 s · 29.84 mL · 27.2 °C · Fe 55.8 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 46.3 s · 29.84 mL · 27.2 °C · Fe 55.8 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Fe mới bám với màu của dung dịch còn lại — 49.3 s · 29.84 mL · 27.1 °C · Fe 55.8 mg

**Dự kiến** Dải magie bị phủ lớp sắt bột màu xám đen, dung dịch FeSO₄ mất sắc xanh lục nhạt.

**Giải thích** Magie là kim loại hoạt động mạnh, khử nhanh ion Fe²⁺ thành sắt kim loại.

## 159. Mg + AgNO3 · mg_agno3

Tạo kim loại · Mg(s) + 2AgNO3(aq) -> Mg(NO3)2(aq) + 2Ag(s)

**Dạng ion** Mg(s) + 2Ag+(aq) -> Mg(2+)(aq) + 2Ag(s)

**Lượt chạy** 47.2 s · 25.0–29.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.33 s · Tiếp nhận Mg
- 19.33 s · Xuất hiện Ag · 0.296 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Mg trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.60 mL — 8.9 s · 9.60 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 29.60 mL · 25.0 °C
4. Quan sát vị trí Ag bám trên Mg — 18.3 s · 29.60 mL · 25.0 °C
5. Chuyển chất rắn Mg · 0.0243 g — 20.8 s · 29.60 mL · 25.6 °C · Mg đã vào bình 66.7% · Mg 12.6 mg · Ag 32.4 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.9 s · 29.60 mL · 27.1 °C · Mg 12.2 mg · Ag 107 mg
7. Mẫu ở nhiệt độ thường. — 27.0 s · 29.60 mL · 28.4 °C · Mg 4.46 mg · Ag 176 mg
8. Theo dõi sự hình thành Ag (rắn) — 41.0 s · 29.60 mL · 29.1 °C · Ag 216 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 43.9 s · 29.60 mL · 29.1 °C · Ag 216 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Ag mới bám với màu của dung dịch còn lại — 46.9 s · 29.60 mL · 29.0 °C · Ag 216 mg

**Dự kiến** Phản ứng xảy ra cực mạnh, tỏa nhiệt và sủi bọt khí H₂ phụ: bạc tách ra dạng khối bột xốp màu xám than mờ bám tơi quanh magie thay vì tinh thể kim trắng.

**Giải thích** Hiệu thế khổng lồ giữa Mg (-2.37 V) và Ag (+0.80 V, ΔE° = +3.17 V) kết hợp bọt H₂ phá vỡ hoàn toàn đối xứng tăng trưởng tinh thể, tạo hạt bạc siêu mịn tối màu.

## 160. Zn + Pb(NO3)2 · zn_pbno32

Tạo kim loại · Zn(s) + Pb(NO3)2(aq) -> Zn(NO3)2(aq) + Pb(s)

**Dạng ion** Zn(s) + Pb(2+)(aq) -> Zn(2+)(aq) + Pb(s)

**Lượt chạy** 47.4 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.00 s · Tiếp nhận Zn
- 19.00 s · Xuất hiện Pb · 0.0261 mg pha rắn

1. Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng · Ghi màu dung dịch và bề mặt Zn trước khi tiếp xúc — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 24.8 mL — 8.9 s · 24.80 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 29.80 mL · 25.0 °C
4. Quan sát vị trí Pb bám trên Zn — 18.3 s · 29.80 mL · 25.0 °C
5. Chuyển chất rắn Zn · 0.0654 g — 21.3 s · 29.80 mL · 25.1 °C · Zn đã vào bình 95.5% · Zn 51.5 mg · Pb 34.7 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.80 mL · 25.4 °C · Zn 38.8 mg · Pb 84.2 mg
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.80 mL · 25.6 °C · Zn 19.7 mg · Pb 145 mg
8. Theo dõi sự hình thành Pb (rắn) — 41.4 s · 29.80 mL · 25.9 °C · Pb 207 mg
9. Quan sát cận cảnh vùng kim loại mới hình thành — 44.1 s · 29.80 mL · 25.9 °C · Pb 207 mg
10. So lượng kim loại rắn trước và sau phản ứng · So sánh lớp Pb mới bám với màu của dung dịch còn lại — 47.1 s · 29.80 mL · 25.9 °C · Pb 207 mg

**Dự kiến** Các phiến lá tinh thể chì mỏng phẳng ánh kim xám xanh dạng lá dương xỉ răng cưa (Cây Chì / Arbor Saturni) mọc tỏa đẹp mắt trên kẽm — bản dẹt rộng khác hẳn tinh thể kim của bạc.

**Giải thích** Kẽm khử ion Pb²⁺ (ΔE° = +0.63 V); chì kết tinh mạng FCC ưu tiên phát triển mặt phẳng năng lượng thấp tạo các phiến lá 2D hình lá dương xỉ sáng ánh kim.

## 161. Fe + FeCl3 · fe_fecl3

Biến đổi khác · Fe(s) + 2FeCl3(aq) -> 3FeCl2(aq)

**Dạng ion** Fe(s) + 2Fe(3+)(aq) -> 3Fe(2+)(aq)

**Lượt chạy** 52.4 s · 25.0–26.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl3
- 18.98 s · Tiếp nhận Fe
- 18.98 s · Fe trong bình 0,0356 mmol (1,99 mg rắn)
- 19.03 s · Mốc 1 µmol · FeCl2 tạo thành 0,00126 mmol
- 24.08 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Fe trong bình 0,499 mmol (27,9 mg rắn) · FeCl2 tạo thành 1,5 mmol
- 44.35 s · Kết quả mô hình · Fe trong bình <0,001 mmol (<0,001 mg rắn) · FeCl2 tạo thành 3 mmol

1. Ghi trạng thái ban đầu của Fe — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.40 mL — 8.9 s · 9.40 mL · 25.0 °C
3. Rót dung dịch FeCl3 · 20.0 mL — 16.2 s · 29.40 mL · 25.0 °C
4. Quan sát phần sắt còn lại khi Fe(III) chuyển thành Fe(II) — 18.3 s · 29.40 mL · 25.0 °C
5. Chuyển chất rắn Fe · 0.0558 g — 21.3 s · 29.40 mL · 25.2 °C · Fe đã vào bình 96.4% · Fe 44.0 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.40 mL · 25.4 °C · Fe 32.0 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.40 mL · 25.7 °C · Fe 15.6 mg
8. Quan sát phần sắt còn lại khi Fe(III) chuyển thành Fe(II) — 46.1 s · 29.39 mL · 25.9 °C
9. So sánh lượng Fe còn lại với FeCl2 tạo thành — 52.1 s · 29.39 mL · 25.9 °C

**Dự kiến** Sắt tan dần không sủi bọt khí, dung dịch màu vàng nâu hổ phách của FeCl₃ chuyển dần sang xanh lục nhạt của FeCl₂.

**Giải thích** Ion Fe³⁺ oxi hóa sắt kim loại thành ion Fe²⁺ theo quy tắc alpha trong dãy điện hóa (Hóa 12).

## 162. Cu + FeCl3 · cu_fecl3

Biến đổi khác · Cu(s) + 2FeCl3(aq) -> CuCl2(aq) + 2FeCl2(aq)

**Dạng ion** Cu(s) + 2Fe(3+)(aq) -> Cu(2+)(aq) + 2Fe(2+)(aq)

**Lượt chạy** 55.7 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl3
- 19.05 s · Tiếp nhận Cu
- 19.05 s · Cu trong bình 0,0831 mmol (5,28 mg rắn)
- 19.12 s · Mốc 1 µmol · CuCl2 tạo thành 0,00102 mmol
- 24.85 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu trong bình 0,5 mmol (31,8 mg rắn) · CuCl2 tạo thành 0,5 mmol
- 47.68 s · Kết quả mô hình · Cu trong bình <0,001 mmol (<0,001 mg rắn) · CuCl2 tạo thành 1 mmol

1. Ghi trạng thái ban đầu của Cu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.40 mL — 8.9 s · 9.40 mL · 25.0 °C
3. Rót dung dịch FeCl3 · 20.0 mL — 16.2 s · 29.40 mL · 25.0 °C
4. Theo dõi lượng đồng kim loại bị hòa tan bởi Fe(III) — 18.3 s · 29.40 mL · 25.0 °C
5. Chuyển chất rắn Cu · 0.0635 g — 21.0 s · 29.40 mL · 25.0 °C · Cu đã vào bình 83.3% · Cu 45.2 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.2 s · 29.40 mL · 25.0 °C · Cu 40.2 mg
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.40 mL · 25.0 °C · Cu 22.1 mg
8. Theo dõi lượng đồng kim loại bị hòa tan bởi Fe(III) — 49.6 s · 29.40 mL · 25.1 °C
9. So sánh lượng Cu còn lại với CuCl2 tạo thành — 55.4 s · 29.40 mL · 25.1 °C

**Dự kiến** Đồng kim loại tan dần không sủi bọt, dung dịch màu vàng nâu FeCl₃ chuyển sang màu xanh ngọc lục bảo đặc trưng (ứng dụng ăn mòn mạch in PCB).

**Giải thích** Cặp Fe³⁺/Fe²⁺ (+0.77 V) có tính oxi hóa mạnh hơn Cu²⁺/Cu (+0.34 V) nên FeCl₃ hòa tan được đồng kim loại.

## 163. Li + H2O · li_h2o

Tạo khí / khói · 2Li(s) + 2H2O(l) -> 2LiOH(aq) + H2(g)

**Dạng ion** 2Li(s) + 2H2O(l) -> 2Li+(aq) + 2OH-(aq) + H2(g)

**Lượt chạy** 38.6 s · 25.0–27.7 °C.

- 4.47 s · Tiếp nhận H2O
- 12.83 s · Tiếp nhận Li
- 12.83 s · Bắt đầu sinh khí H2

1. Chỉ quan sát từ ngoài buồng ảo. Ghi trạng thái kim loại ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Đối chiếu bọt khí với vị trí kim loại tiếp xúc nước — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn Li · 0.0139 g — 12.7 s · 30.00 mL · 25.0 °C · Li đã vào bình 0.0%
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 14.8 s · 30.00 mL · 26.1 °C · Li 8.21 mg · H2 tự do đã sinh ≈ 0.408 mmol
6. Mẫu ở nhiệt độ thường. — 18.9 s · 30.00 mL · 27.2 °C · Li 2.88 mg · H2 tự do đã sinh ≈ 0.793 mmol
7. Theo dõi sự hình thành H2 (khí) — 32.4 s · 29.99 mL · 27.6 °C · H2 tự do đã sinh ≈ 1.00 mmol
8. So sánh lượng kim loại còn lại với lượng H₂ đã sinh ra — 38.3 s · 29.99 mL · 27.6 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Viên liti nổi và lướt nhẹ trên mặt nước, sủi bọt khí H₂ đều đặn và tan dần tạo dung dịch kiềm LiOH (không bùng lửa như K).

**Giải thích** Liti nhẹ hơn nước (0.53 g/cm³) và là kim loại kiềm hoạt động mạnh nhưng êm dịu hơn Na và K.

## 164. Ca + H2O · ca_h2o

Tạo khí / khói · Ca(s) + 2H2O(l) -> Ca(OH)2(s) + H2(g)

**Lượt chạy** 41.7 s · 25.0–27.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.68 s · Tiếp nhận Ca
- 11.68 s · Xuất hiện Ca(OH)2 · 0.0124 mg pha rắn
- 11.68 s · Bắt đầu sinh khí H2

1. Chỉ quan sát từ ngoài buồng ảo. Ghi trạng thái kim loại ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Đối chiếu bọt khí với vị trí kim loại tiếp xúc nước — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn Ca · 0.0401 g — 14.0 s · 29.99 mL · 25.5 °C · Ca đã vào bình 95.5% · Ca 29.7 mg · Ca(OH)2 15.8 mg · H2 tự do đã sinh ≈ 0.214 mmol
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 16.0 s · 29.98 mL · 26.3 °C · Ca 20.1 mg · Ca(OH)2 36.9 mg · H2 tự do đã sinh ≈ 0.499 mmol
6. Mẫu ở nhiệt độ thường. — 20.0 s · 29.97 mL · 27.0 °C · Ca 8.17 mg · Ca(OH)2 59.0 mg · H2 tự do đã sinh ≈ 0.796 mmol
7. Theo dõi sự hình thành Ca(OH)2 (rắn), H2 (khí) — 35.5 s · 29.96 mL · 27.4 °C · Ca(OH)2 62.9 mg · H2 tự do đã sinh ≈ 1.00 mmol
8. So sánh lượng kim loại còn lại với lượng H₂ đã sinh ra — 41.4 s · 29.96 mL · 27.4 °C · Ca(OH)2 51.2 mg · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Hạt canxi chìm xuống đáy, sủi bọt khí H₂ mạnh mẽ kéo theo luồng vẩn đục trắng sữa Ca(OH)₂ lan khắp bình và tỏa nhiệt.

**Giải thích** Canxi phản ứng ngay với nước lạnh tạo khí H₂ và Ca(OH)₂ ít tan nên làm đục dung dịch.

## 165. CaO + H2O · cao_h2o_slaking

Kết tủa · CaO(s) + H2O(l) -> Ca(OH)2(s)

**Lượt chạy** 38.8 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.67 s · Tiếp nhận CaO
- 11.67 s · Xuất hiện Ca(OH)2 · 0.0124 mg pha rắn

1. Đối chiếu nhãn và trạng thái của H2O, CaO — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Theo dõi sự hình thành Ca(OH)2 (rắn) — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn CaO · 0.0561 g — 14.0 s · 29.99 mL · 25.1 °C · CaO đã vào bình 96.4% · CaO 39.4 mg · Ca(OH)2 19.3 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 16.0 s · 29.99 mL · 25.2 °C · CaO 23.3 mg · Ca(OH)2 43.3 mg
6. Mẫu ở nhiệt độ thường. — 20.1 s · 29.98 mL · 25.3 °C · CaO 7.41 mg · Ca(OH)2 64.3 mg
7. Theo dõi sự hình thành Ca(OH)2 (rắn) — 32.6 s · 29.98 mL · 25.3 °C · Ca(OH)2 63.1 mg
8. Kiểm tra mẫu sau khi ngừng cấp CaO · Theo dõi sự hình thành Ca(OH)2 (rắn) — 38.5 s · 29.98 mL · 25.3 °C · Ca(OH)2 50.8 mg

**Dự kiến** Vôi sống (CaO) phản ứng tỏa nhiệt rất mạnh làm nóng bình, bốc hơi nước nghi ngút và tạo hỗn hợp nước vôi trắng đục Ca(OH)₂.

**Giải thích** Phản ứng tôi vôi CaO + H₂O -> Ca(OH)₂ tỏa nhiệt mạnh (ΔH ≈ -65 kJ/mol) và tạo bazơ ít tan màu trắng.

## 166. CuO + HCl · cuo_hcl_dissolve

Biến đổi khác · CuO(s) + 2HCl(aq) -> CuCl2(aq) + H2O(l)

**Dạng ion** CuO(s) + 2H+(aq) -> Cu(2+)(aq) + H2O(l)

**Lượt chạy** 51.9 s · 25.0–25.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận CuO
- 18.98 s · CuO trong bình 0,0356 mmol (2,83 mg rắn)
- 19.10 s · Mốc 1 µmol · CuCl2 tạo thành 0,00118 mmol
- 23.97 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CuO trong bình 0,499 mmol (39,7 mg rắn) · CuCl2 tạo thành 0,501 mmol
- 43.87 s · Kết quả mô hình · CuO trong bình <0,001 mmol (<0,001 mg rắn) · CuCl2 tạo thành 1 mmol

1. Kiểm tra màu oxit và độ trong của dung dịch axit — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Theo dõi mép hạt oxit khi tiếp xúc axit — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn CuO · 0.0795 g — 21.3 s · 29.96 mL · 25.1 °C · CuO đã vào bình 96.4% · CuO 62.3 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.96 mL · 25.2 °C · CuO 44.8 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.96 mL · 25.3 °C · CuO 21.4 mg
8. So sánh lượng CuO đen còn lại với màu dung dịch đồng(II) — 45.6 s · 29.96 mL · 25.4 °C
9. So sánh lượng oxit chưa tan với màu dung dịch muối. Phương trình không sinh khí — 51.6 s · 29.96 mL · 25.4 °C

**Dự kiến** Bột CuO màu đen tan dần không sủi bọt, từng dải màu xanh ngọc bích lan tỏa từ đáy tạo thành dung dịch CuCl₂ trong suốt.

**Giải thích** Oxit bazơ CuO phản ứng với axit HCl tạo muối đồng(II) clorua màu xanh lục lam và nước.

## 167. CuO + H2SO4 · cuo_h2so4_dissolve

Biến đổi khác · CuO(s) + H2SO4(aq) -> CuSO4(aq) + H2O(l)

**Dạng ion** CuO(s) + 2H+(aq) -> Cu(2+)(aq) + H2O(l)

**Lượt chạy** 213.4 s · 25.0–60.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4
- 16.25 s · Bắt đầu làm ấm dung dịch axit
- 51.00 s · Tắt đế điện ở 45.0 °C · Bắt đầu khuấy
- 53.73 s · Tiếp nhận CuO
- 53.73 s · CuO trong bình 0,0142 mmol (1,13 mg rắn)
- 53.88 s · Mốc 1 µmol · CuSO4 tạo thành 0,00111 mmol
- 80.28 s · Phần 1 đã tan gần hết · CuO còn dưới 0,01 mg
- 83.02 s · Tiếp nhận CuO
- 85.13 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CuO trong bình 0,256 mmol (20,4 mg rắn) · CuSO4 tạo thành 0,501 mmol
- 109.57 s · Phần 2 đã tan gần hết · CuO còn dưới 0,01 mg
- 112.30 s · Tiếp nhận CuO
- 136.95 s · Bột đen còn dư sau khi khuấy · CuO trong bình 0,1 mmol (7,96 mg rắn)
- 150.95 s · Lọc lý tưởng · Giấy giữ 7.96 mg CuO đen · Dịch lọc xanh
- 154.97 s · Chuyển dịch lọc vào chén cô cách thủy · Không đun cạn
- 179.15 s · Đạt bão hòa ở 60 °C · Tắt nhiệt · Đã bay hơi 29.52 g nước
- 179.18 s · Tinh thể xanh đạt 1 mg trong mô hình · 59.7 °C
- 205.37 s · CuSO₄·5H₂O 122.9 mg · CuSO₄ còn tan 0.508 mmol · Nước trong tinh thể 44.3 mg
- 205.37 s · Kết quả mô hình · CuO trong bình 0 mmol (0 mg rắn) · CuSO4 tạo thành 1 mmol

1. Chuẩn bị bình và đế gia nhiệt điện
2. Rót dung dịch H2O · 28.9 mL
3. Rót dung dịch H2SO4 · 1.00 mL
4. Làm ấm dung dịch rồi tắt đế điện
5. Khuấy và thêm phần CuO thứ 1 · 31.82 mg
6. Khuấy và thêm phần CuO thứ 2 · 31.82 mg
7. Khuấy và thêm phần CuO thứ 3 · 23.86 mg
8. Kiểm tra phần bột đen còn dư sau khi khuấy
9. Lọc giữ CuO trên giấy
10. Đối chiếu dịch lọc xanh và phần rắn đen
11. Cô cách thủy dịch lọc đến bão hòa, không cô cạn
12. Tắt nhiệt và để nguội cho tinh thể ngậm nước phát triển
13. So sánh lượng tinh thể và lượng muối còn tan

**Dự kiến** Bột đen CuO tan dần, làn màu xanh lam tươi lan từ đáy lên tạo dung dịch CuSO₄ màu xanh lam đặc trưng.

**Giải thích** CuO phản ứng với H₂SO₄ loãng tạo muối CuSO₄ chứa phức [Cu(H₂O)₆]²⁺ màu xanh lam và nước.

## 168. Fe2O3 + HCl · fe2o3_hcl_dissolve

Biến đổi khác · Fe2O3(s) + 6HCl(aq) -> 2FeCl3(aq) + 3H2O(l)

**Dạng ion** Fe2O3(s) + 6H+(aq) -> 2Fe(3+)(aq) + 3H2O(l)

**Lượt chạy** 54.8 s · 25.0–25.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận Fe2O3
- 18.98 s · Fe2O3 trong bình 0,0356 mmol (5,69 mg rắn)
- 19.07 s · Mốc 1 µmol · FeCl3 tạo thành 0,00128 mmol
- 24.63 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Fe2O3 trong bình 0,499 mmol (79,7 mg rắn) · FeCl3 tạo thành 1 mmol
- 46.77 s · Kết quả mô hình · Fe2O3 trong bình <0,001 mmol (<0,001 mg rắn) · FeCl3 tạo thành 2 mmol

1. Kiểm tra màu oxit và độ trong của dung dịch axit — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.9 mL — 8.9 s · 23.88 mL · 25.0 °C
3. Rót dung dịch HCl · 6.00 mL — 16.2 s · 29.88 mL · 25.0 °C
4. Theo dõi mép hạt oxit khi tiếp xúc axit — 18.3 s · 29.88 mL · 25.0 °C
5. Chuyển chất rắn Fe2O3 · 0.160 g — 21.3 s · 29.88 mL · 25.1 °C · Fe2O3 đã vào bình 96.4% · Fe2O3 129 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.88 mL · 25.3 °C · Fe2O3 98.0 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.88 mL · 25.5 °C · Fe2O3 52.2 mg
8. Phân biệt oxit đỏ nâu còn lại với màu của dung dịch sắt(III) — 48.6 s · 29.88 mL · 25.8 °C
9. So sánh lượng oxit chưa tan với màu dung dịch muối. Phương trình không sinh khí — 54.5 s · 29.88 mL · 25.7 °C

**Dự kiến** Bột sắt(III) oxit màu đỏ nâu tan dần, dung dịch chuyển sang màu vàng hổ phách đặc trưng của FeCl₃ (không sinh khí).

**Giải thích** Oxit sắt(III) tác dụng với axit HCl tạo muối sắt(III) clorua tan màu vàng nâu và nước.

## 169. Fe2O3 + H2SO4 · fe2o3_h2so4_dissolve

Biến đổi khác · Fe2O3(s) + 3H2SO4(aq) -> Fe2(SO4)3(aq) + 3H2O(l)

**Dạng ion** Fe2O3(s) + 6H+(aq) -> 2Fe(3+)(aq) + 3H2O(l)

**Lượt chạy** 55.8 s · 25.0–25.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4
- 18.98 s · Tiếp nhận Fe2O3
- 18.98 s · Fe2O3 trong bình 0,0356 mmol (5,69 mg rắn)
- 19.12 s · Mốc 1 µmol · Fe2(SO4)3 tạo thành 0,00113 mmol
- 24.85 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Fe2O3 trong bình 0,5 mmol (79,8 mg rắn) · Fe2(SO4)3 tạo thành 0,5 mmol
- 47.73 s · Kết quả mô hình · Fe2O3 trong bình 0 mmol (0 mg rắn) · Fe2(SO4)3 tạo thành 1 mmol

1. Kiểm tra màu oxit và độ trong của dung dịch axit — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.8 mL — 8.9 s · 26.82 mL · 25.0 °C
3. Rót dung dịch H2SO4 · 3.00 mL — 16.2 s · 29.82 mL · 25.0 °C
4. Theo dõi mép hạt oxit khi tiếp xúc axit — 18.3 s · 29.82 mL · 25.0 °C
5. Chuyển chất rắn Fe2O3 · 0.160 g — 21.3 s · 29.82 mL · 25.1 °C · Fe2O3 đã vào bình 96.4% · Fe2O3 130 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.82 mL · 25.3 °C · Fe2O3 100 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.82 mL · 25.5 °C · Fe2O3 55.1 mg
8. Theo dõi Fe₂O₃ còn lại khi tạo muối sunfat — 49.6 s · 29.82 mL · 25.8 °C
9. So sánh lượng oxit chưa tan với màu dung dịch muối. Phương trình không sinh khí — 55.5 s · 29.82 mL · 25.8 °C

**Dự kiến** Bột đỏ nâu Fe₂O₃ tan dần tạo dung dịch màu vàng nhạt của muối Fe₂(SO₄)₃.

**Giải thích** Fe₂O₃ phản ứng với H₂SO₄ loãng tạo muối sắt(III) sunfat và nước.

## 170. MgO + HCl · mgo_hcl

Biến đổi khác · MgO(s) + 2HCl(aq) -> MgCl2(aq) + H2O(l)

**Dạng ion** MgO(s) + 2H+(aq) -> Mg(2+)(aq) + H2O(l)

**Lượt chạy** 49.0 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận MgO
- 18.98 s · MgO trong bình 0,0356 mmol (1,43 mg rắn)
- 19.08 s · Mốc 1 µmol · MgCl2 tạo thành 0,00117 mmol
- 23.30 s · Đạt ít nhất một nửa lượng theo tỉ lượng · MgO trong bình 0,5 mmol (20,1 mg rắn) · MgCl2 tạo thành 0,5 mmol
- 40.95 s · Kết quả mô hình · MgO trong bình <0,001 mmol (<0,001 mg rắn) · MgCl2 tạo thành 1 mmol

1. Kiểm tra màu oxit và độ trong của dung dịch axit — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Theo dõi mép hạt oxit khi tiếp xúc axit — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn MgO · 0.0403 g — 21.3 s · 29.96 mL · 25.2 °C · MgO đã vào bình 96.4% · MgO 30.2 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.96 mL · 25.5 °C · MgO 20.1 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.96 mL · 25.7 °C · MgO 8.19 mg
8. Quan sát bột trắng giảm dần trong dung dịch không màu — 42.9 s · 29.96 mL · 25.9 °C
9. So sánh lượng oxit chưa tan với màu dung dịch muối. Phương trình không sinh khí — 48.7 s · 29.96 mL · 25.9 °C

**Dự kiến** Bột MgO trắng tan hết tạo dung dịch trong suốt không màu kèm gợn khúc xạ tỏa nhiệt nhẹ.

**Giải thích** Oxit bazơ MgO bị axit HCl hòa tan tạo muối MgCl₂ tan và nước.

## 171. Cu(OH)2 + HCl · cuoh2_hcl_dissolve

Biến đổi khác · Cu(OH)2(s) + 2HCl(aq) -> CuCl2(aq) + 2H2O(l)

**Dạng ion** Cu(OH)2(s) + 2H+(aq) -> Cu(2+)(aq) + 2H2O(l)

**Lượt chạy** 46.1 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận Cu(OH)2
- 18.98 s · Cu(OH)2 trong bình 0,0355 mmol (3,47 mg rắn)
- 19.07 s · Mốc 1 µmol · CuCl2 tạo thành 0,00116 mmol
- 22.65 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu(OH)2 trong bình 0,498 mmol (48,6 mg rắn) · CuCl2 tạo thành 0,502 mmol
- 38.05 s · Kết quả mô hình · Cu(OH)2 trong bình <0,001 mmol (<0,001 mg rắn) · CuCl2 tạo thành 1 mmol

1. Xác định màu và lượng hiđroxit rắn trước khi trộn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Quan sát ranh giới giữa phần rắn và dung dịch khi axit tiếp xúc hiđroxit — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 21.3 s · 29.96 mL · 25.1 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 68.6 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.96 mL · 25.2 °C · Cu(OH)2 40.5 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.96 mL · 25.3 °C · Cu(OH)2 12.9 mg
8. Phân biệt keo xanh với màu của dung dịch đồng(II) sau khi keo tan — 39.9 s · 29.96 mL · 25.3 °C
9. Phân biệt cặn lắng xuống với hiđroxit tan do trung hòa — 45.8 s · 29.96 mL · 25.3 °C

**Dự kiến** Kết tủa xanh lam nhạt Cu(OH)₂ tan nhanh thành dung dịch màu xanh ngọc trong suốt của CuCl₂.

**Giải thích** Phản ứng trung hòa giữa bazơ không tan Cu(OH)₂ và axit HCl tạo muối tan và nước.

## 172. Cu(OH)2 + H2SO4 · cuoh2_h2so4_dissolve

Biến đổi khác · Cu(OH)2(s) + H2SO4(aq) -> CuSO4(aq) + 2H2O(l)

**Dạng ion** Cu(OH)2(s) + 2H+(aq) -> Cu(2+)(aq) + 2H2O(l)

**Lượt chạy** 46.1 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4
- 18.98 s · Tiếp nhận Cu(OH)2
- 18.98 s · Cu(OH)2 trong bình 0,0355 mmol (3,47 mg rắn)
- 19.07 s · Mốc 1 µmol · CuSO4 tạo thành 0,00116 mmol
- 22.65 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu(OH)2 trong bình 0,498 mmol (48,6 mg rắn) · CuSO4 tạo thành 0,502 mmol
- 38.05 s · Kết quả mô hình · Cu(OH)2 trong bình <0,001 mmol (<0,001 mg rắn) · CuSO4 tạo thành 1 mmol

1. Xác định màu và lượng hiđroxit rắn trước khi trộn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.9 mL — 8.9 s · 28.94 mL · 25.0 °C
3. Rót dung dịch H2SO4 · 1.00 mL — 16.2 s · 29.94 mL · 25.0 °C
4. Quan sát ranh giới giữa phần rắn và dung dịch khi axit tiếp xúc hiđroxit — 18.3 s · 29.94 mL · 25.0 °C
5. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 21.3 s · 29.94 mL · 25.1 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 68.6 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.94 mL · 25.2 °C · Cu(OH)2 40.5 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.94 mL · 25.3 °C · Cu(OH)2 12.9 mg
8. Theo dõi keo Cu(OH)₂ tan và màu của dung dịch sunfat — 39.9 s · 29.94 mL · 25.3 °C
9. Phân biệt cặn lắng xuống với hiđroxit tan do trung hòa — 45.8 s · 29.94 mL · 25.3 °C

**Dự kiến** Kết tủa Cu(OH)₂ tan ngay tạo dung dịch màu xanh lam trong suốt của đồng(II) sunfat.

**Giải thích** Axit H₂SO₄ trung hòa bazơ không tan Cu(OH)₂ tạo dung dịch muối CuSO₄ tan và nước.

## 173. Al(OH)3 + HCl · aloh3_hcl_dissolve

Biến đổi khác · Al(OH)3(s) + 3HCl(aq) -> AlCl3(aq) + 3H2O(l)

**Dạng ion** Al(OH)3(s) + 3H+(aq) -> Al(3+)(aq) + 3H2O(l)

**Lượt chạy** 46.1 s · 25.0–25.7 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 18.98 s · Tiếp nhận Al(OH)3
- 18.98 s · Al(OH)3 trong bình 0,0355 mmol (2,77 mg rắn)
- 19.07 s · Mốc 1 µmol · AlCl3 tạo thành 0,00116 mmol
- 22.65 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Al(OH)3 trong bình 0,498 mmol (38,9 mg rắn) · AlCl3 tạo thành 0,502 mmol
- 38.05 s · Kết quả mô hình · Al(OH)3 trong bình <0,001 mmol (<0,001 mg rắn) · AlCl3 tạo thành 1 mmol

1. Xác định màu và lượng hiđroxit rắn trước khi trộn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.9 mL — 8.9 s · 26.94 mL · 25.0 °C
3. Rót dung dịch HCl · 3.00 mL — 16.2 s · 29.94 mL · 25.0 °C
4. Quan sát ranh giới giữa phần rắn và dung dịch khi axit tiếp xúc hiđroxit — 18.3 s · 29.94 mL · 25.0 °C
5. Chuyển chất rắn Al(OH)3 · 0.0780 g — 21.3 s · 29.94 mL · 25.2 °C · Al(OH)3 đã vào bình 96.4% · Al(OH)3 54.9 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.94 mL · 25.4 °C · Al(OH)3 32.4 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.94 mL · 25.6 °C · Al(OH)3 10.3 mg
8. Theo dõi keo trắng Al(OH)₃ tan trong axit — 39.9 s · 29.94 mL · 25.7 °C
9. Phân biệt cặn lắng xuống với hiđroxit tan do trung hòa — 45.8 s · 29.94 mL · 25.6 °C

**Dự kiến** Kết tủa keo trắng Al(OH)₃ tan hoàn toàn trong axit HCl tạo dung dịch AlCl₃ trong suốt không màu.

**Giải thích** Al(OH)₃ là hiđroxit lưỡng tính, thể hiện tính bazơ khi tan trong axit mạnh như HCl.

## 174. Fe + H2SO4 (dil) · fe_h2so4_dil

Tạo khí / khói · Fe(s) + H2SO4(aq) -> FeSO4(aq) + H2(g)

**Dạng ion** Fe(s) + 2H+(aq) -> Fe(2+)(aq) + H2(g)

**Lượt chạy** 54.8 s · 25.0–25.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4 (dil)
- 18.98 s · Tiếp nhận Fe
- 18.98 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.9 mL — 8.9 s · 28.94 mL · 25.0 °C
3. Rót dung dịch H2SO4 (dil) · 1.00 mL — 16.2 s · 29.94 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Fe — 18.3 s · 29.94 mL · 25.0 °C
5. Chuyển chất rắn Fe · 0.0558 g — 21.3 s · 29.94 mL · 25.1 °C · Fe đã vào bình 96.4% · Fe 45.1 mg · H2 tự do đã sinh ≈ 0.157 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.94 mL · 25.2 °C · Fe 34.3 mg · H2 tự do đã sinh ≈ 0.386 mmol
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.94 mL · 25.4 °C · Fe 18.3 mg · H2 tự do đã sinh ≈ 0.673 mmol
8. Theo dõi sự hình thành H2 (khí) — 48.6 s · 29.94 mL · 25.5 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 54.5 s · 29.94 mL · 25.5 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Sắt tan từ từ, sủi bọt khí H₂ không màu đều đặn và dung dịch chuyển dần sang xanh lục rất nhạt của FeSO₄.

**Giải thích** H₂SO₄ loãng oxi hóa sắt lên số oxi hóa +2 (FeSO₄) và giải phóng khí hiđro.

## 175. Mg + H2SO4 (dil) · mg_h2so4_dil

Tạo khí / khói · Mg(s) + H2SO4(aq) -> MgSO4(aq) + H2(g)

**Dạng ion** Mg(s) + 2H+(aq) -> Mg(2+)(aq) + H2(g)

**Lượt chạy** 44.8 s · 25.0–27.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4 (dil)
- 19.33 s · Tiếp nhận Mg
- 19.33 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.9 mL — 8.9 s · 28.94 mL · 25.0 °C
3. Rót dung dịch H2SO4 (dil) · 1.00 mL — 16.2 s · 29.94 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Mg — 18.3 s · 29.94 mL · 25.0 °C
5. Chuyển chất rắn Mg · 0.0243 g — 20.8 s · 29.94 mL · 25.5 °C · Mg đã vào bình 66.7% · Mg 11.8 mg · H2 tự do đã sinh ≈ 0.181 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.9 s · 29.94 mL · 26.7 °C · Mg 10.3 mg · H2 tự do đã sinh ≈ 0.576 mmol
7. Mẫu ở nhiệt độ thường. — 27.0 s · 29.94 mL · 27.5 °C · Mg 2.93 mg · H2 tự do đã sinh ≈ 0.880 mmol
8. Theo dõi sự hình thành H2 (khí) — 38.5 s · 29.94 mL · 27.8 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 44.5 s · 29.94 mL · 27.8 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Magie tan rất nhanh kèm sủi bọt khí H₂ dày đặc và tỏa nhiệt mạnh, thu được dung dịch MgSO₄ không màu.

**Giải thích** Magie đứng đầu nhóm kim loại phổ thông hoạt động mạnh với axit loãng, phản ứng tỏa nhiệt lớn.

## 176. Al + H2SO4 (dil) · al_h2so4_dil

Tạo khí / khói · 2Al(s) + 3H2SO4(aq) -> Al2(SO4)3(aq) + 3H2(g)

**Dạng ion** 2Al(s) + 6H+(aq) -> 2Al(3+)(aq) + 3H2(g)

**Lượt chạy** 74.7 s · 25.0–31.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2SO4 (dil)
- 19.53 s · Tiếp nhận Al
- 20.92 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.8 mL — 8.9 s · 26.82 mL · 25.0 °C
3. Rót dung dịch H2SO4 (dil) · 3.00 mL — 16.2 s · 29.82 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Al — 18.3 s · 29.82 mL · 25.0 °C
5. Chuyển chất rắn Al · 0.0540 g — 20.5 s · 29.82 mL · 25.0 °C · Al đã vào bình 50.0% · Al 27.0 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.7 s · 29.82 mL · 27.3 °C · Al 35.3 mg · H2 tự do đã sinh ≈ 1.04 mmol
7. Mẫu ở nhiệt độ thường. — 26.8 s · 29.82 mL · 29.9 °C · Al 13.8 mg · H2 tự do đã sinh ≈ 2.23 mmol
8. Theo dõi sự hình thành H2 (khí) — 68.6 s · 29.82 mL · 31.1 °C · H2 tự do đã sinh ≈ 3.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 74.4 s · 29.82 mL · 31.0 °C · H2 tự do đã sinh ≈ 3.00 mmol

**Dự kiến** Ban đầu phản ứng chậm do lớp màng Al₂O₃, sau đó bùng phát sủi bọt H₂ mãnh liệt và tỏa nhiệt tạo dung dịch Al₂(SO₄)₃ trong suốt.

**Giải thích** Khi màng oxit bảo vệ Al₂O₃ bị axit phá vỡ, nhôm phản ứng rất mạnh với H₂SO₄ loãng.

## 177. Fe + HNO3 (dil) · fe_hno3_dil

Tạo khí / khói · Fe(s) + 4HNO3(aq) -> Fe(NO3)3(aq) + NO(g) + 2H2O(l)

**Dạng ion** Fe(s) + 4H+(aq) + NO3-(aq) -> Fe(3+)(aq) + NO(g) + 2H2O(l)

**Lượt chạy** 51.0 s · 25.0–27.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HNO3 (dil)
- 18.98 s · Tiếp nhận Fe
- 18.98 s · Bắt đầu sinh khí NO

1. Chỉ quan sát mô hình kín. Phân biệt nồng độ axit ghi trên nhãn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.86 mL · 25.0 °C
3. Rót dung dịch HNO3 (dil) · 2.00 mL — 16.2 s · 29.86 mL · 25.0 °C
4. Theo dõi bề mặt kim loại và sản phẩm khí trong mô hình — 18.3 s · 29.86 mL · 25.0 °C
5. Chuyển chất rắn Fe · 0.0558 g — 21.3 s · 29.86 mL · 25.4 °C · Fe đã vào bình 96.4% · Fe 43.2 mg · NO tự do đã sinh ≈ 0.191 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.86 mL · 25.9 °C · Fe 30.4 mg · NO tự do đã sinh ≈ 0.456 mmol
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.86 mL · 26.5 °C · Fe 13.8 mg · NO tự do đã sinh ≈ 0.752 mmol
8. Theo dõi sự hình thành NO (khí) — 44.9 s · 29.86 mL · 26.9 °C · NO tự do đã sinh ≈ 1.00 mmol
9. Xác định khí theo phương trình của bài. Không dùng màu khí để suy ra toàn bộ thành phần — 50.7 s · 29.86 mL · 26.9 °C · NO tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Sắt tan mạnh, sủi bọt khí NO không màu (hóa nâu đỏ nhẹ tại miệng bình khi gặp O₂ không khí) và dung dịch chuyển sang màu vàng hổ phách của Fe(NO₃)₃.

**Giải thích** HNO₃ loãng oxi hóa sắt lên mức +3 cao nhất và khử N⁺⁵ xuống khí NO.

## 178. Zn + NaOH + H2O · zn_naoh_h2

Tạo khí / khói · Zn(s) + 2NaOH(aq) + 2H2O(l) -> Na2[Zn(OH)4](aq) + H2(g)

**Dạng ion** Zn(s) + 2OH-(aq) + 2H2O(l) -> [Zn(OH)4](2-)(aq) + H2(g)

**Lượt chạy** 57.2 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaOH
- 19.00 s · Tiếp nhận Zn
- 19.00 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.92 mL · 25.0 °C
3. Rót dung dịch NaOH · 2.00 mL — 16.2 s · 29.92 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Zn — 18.3 s · 29.92 mL · 25.0 °C
5. Chuyển chất rắn Zn · 0.0654 g — 21.3 s · 29.92 mL · 25.0 °C · Zn đã vào bình 95.5% · Zn 53.2 mg · H2 tự do đã sinh ≈ 0.141 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.92 mL · 25.0 °C · Zn 42.4 mg · H2 tự do đã sinh ≈ 0.351 mmol
7. Mẫu ở nhiệt độ thường. — 27.3 s · 29.92 mL · 25.0 °C · Zn 24.3 mg · H2 tự do đã sinh ≈ 0.629 mmol
8. Theo dõi sự hình thành H2 (khí) — 51.1 s · 29.92 mL · 25.0 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 56.9 s · 29.92 mL · 25.0 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Kẽm tan dần trong dung dịch kiềm mạnh NaOH kèm bọt khí H₂ mịn thoát ra liên tục tạo dung dịch phức zincat không màu.

**Giải thích** Tương tự nhôm, kẽm tan trong dung dịch kiềm mạnh tạo phức tan [Zn(OH)₄]²⁻ và giải phóng khí H₂.

## 179. Mg + CH3COOH · ch3cooh_mg

Tạo khí / khói · Mg(s) + 2CH3COOH(aq) -> (CH3COO)2Mg(aq) + H2(g)

**Lượt chạy** 51.6 s · 25.0–27.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3COOH
- 19.33 s · Tiếp nhận Mg
- 19.33 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 10.0 mL — 8.9 s · 10.00 mL · 25.0 °C
3. Rót dung dịch CH3COOH · 20.0 mL — 16.2 s · 30.00 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Mg — 18.3 s · 30.00 mL · 25.0 °C
5. Chuyển chất rắn Mg · 0.0243 g — 20.8 s · 30.00 mL · 25.3 °C · Mg đã vào bình 66.7% · Mg 13.4 mg · H2 tự do đã sinh ≈ 0.115 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.9 s · 30.00 mL · 26.2 °C · Mg 14.6 mg · H2 tự do đã sinh ≈ 0.399 mmol
7. Mẫu ở nhiệt độ thường. — 27.0 s · 30.00 mL · 27.1 °C · Mg 6.97 mg · H2 tự do đã sinh ≈ 0.713 mmol
8. Theo dõi sự hình thành H2 (khí) — 45.3 s · 30.00 mL · 27.8 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 51.3 s · 30.00 mL · 27.8 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Dải magie sủi bọt khí H₂ đều đặn trong axit axetic (chậm hơn so với HCl cùng nồng độ do axit yếu).

**Giải thích** Axit axetic là axit hữu cơ yếu nhưng vẫn tác dụng với kim loại hoạt động tạo muối axetat và khí H₂.

## 180. Zn + CH3COOH · ch3cooh_zn

Tạo khí / khói · Zn(s) + 2CH3COOH(aq) -> (CH3COO)2Zn(aq) + H2(g)

**Lượt chạy** 57.2 s · 25.0–25.9 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3COOH
- 19.00 s · Tiếp nhận Zn
- 19.00 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 10.0 mL — 8.9 s · 10.00 mL · 25.0 °C
3. Rót dung dịch CH3COOH · 20.0 mL — 16.2 s · 30.00 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Zn — 18.3 s · 30.00 mL · 25.0 °C
5. Chuyển chất rắn Zn · 0.0654 g — 21.3 s · 30.00 mL · 25.1 °C · Zn đã vào bình 95.5% · Zn 53.2 mg · H2 tự do đã sinh ≈ 0.141 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 30.00 mL · 25.3 °C · Zn 42.4 mg · H2 tự do đã sinh ≈ 0.351 mmol
7. Mẫu ở nhiệt độ thường. — 27.3 s · 30.00 mL · 25.6 °C · Zn 24.3 mg · H2 tự do đã sinh ≈ 0.629 mmol
8. Theo dõi sự hình thành H2 (khí) — 51.1 s · 30.00 mL · 25.9 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 56.9 s · 30.00 mL · 25.9 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Bọt khí H₂ nhỏ li ti bám quanh hạt kẽm và nổi lên đều đặn trong dung dịch axit axetic.

**Giải thích** Kẽm phản ứng từ từ với axit hữu cơ yếu CH₃COOH giải phóng khí H₂ và tạo muối kẽm axetat tan.

## 181. Cu(OH)2 + CH3COOH · ch3cooh_cuoh2

Biến đổi khác · Cu(OH)2(s) + 2CH3COOH(aq) -> (CH3COO)2Cu(aq) + 2H2O(l)

**Lượt chạy** 49.0 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3COOH
- 18.98 s · Tiếp nhận Cu(OH)2
- 18.98 s · Cu(OH)2 trong bình 0,0356 mmol (3,47 mg rắn)
- 19.08 s · Mốc 1 µmol · (CH3COO)2Cu tạo thành 0,00117 mmol
- 23.30 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu(OH)2 trong bình 0,5 mmol (48,7 mg rắn) · (CH3COO)2Cu tạo thành 0,5 mmol
- 40.95 s · Kết quả mô hình · Cu(OH)2 trong bình <0,001 mmol (<0,001 mg rắn) · (CH3COO)2Cu tạo thành 1 mmol

1. Xác định màu và lượng hiđroxit rắn trước khi trộn — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 10.0 mL — 8.9 s · 10.00 mL · 25.0 °C
3. Rót dung dịch CH3COOH · 20.0 mL — 16.2 s · 30.00 mL · 25.0 °C
4. Quan sát ranh giới giữa phần rắn và dung dịch khi axit tiếp xúc hiđroxit — 18.3 s · 30.00 mL · 25.0 °C
5. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 21.3 s · 30.00 mL · 25.1 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 73.2 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 30.00 mL · 25.2 °C · Cu(OH)2 48.7 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 30.00 mL · 25.3 °C · Cu(OH)2 19.8 mg
8. So sánh lượng keo xanh còn lại với lượng muối axetat — 42.9 s · 30.00 mL · 25.3 °C
9. Phân biệt cặn lắng xuống với hiđroxit tan do trung hòa — 48.7 s · 30.00 mL · 25.3 °C

**Dự kiến** Kết tủa Cu(OH)₂ xanh nhạt tan dần trong axit axetic tạo dung dịch màu xanh lam đặc trưng của đồng(II) axetat.

**Giải thích** Axit cacboxylic CH₃COOH hòa tan được bazơ không tan Cu(OH)₂ tạo muối tan và nước.

## 182. CH3COOH + KOH · ch3cooh_koh

Trung hòa · CH3COOH(aq) + KOH(aq) -> CH3COOK(aq) + H2O(l)

**Dạng ion** CH3COOH(aq) + OH-(aq) -> CH3COO-(aq) + H2O(l)

**Lượt chạy** 42.6 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3COOH
- 16.25 s · Trước khi thêm bazơ · 0.000 mL · pH ở 25 °C ≈ 3.11
- 19.15 s · Tiếp nhận KOH
- 22.25 s · Khoảng nửa lượng bazơ · 0.504 mL · pH ở 25 °C ≈ 4.75
- 25.10 s · Chuyển sang nhỏ giọt · 0.960 mL · pH ≈ 6.13
- 25.95 s · Giọt tinh chỉnh 1 · 0.970 mL · pH ≈ 6.25
- 26.78 s · Giọt tinh chỉnh 2 · 0.980 mL · pH ≈ 6.44
- 27.62 s · Giọt tinh chỉnh 3 · 0.990 mL · pH ≈ 6.74
- 28.47 s · Đã thêm hết bazơ · 1.000 mL · pH ở 25 °C ≈ 8.63

1. Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy · Chuẩn bị mẫu axit yếu và buret chứa kiềm mạnh — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 18.9 mL — 8.9 s · 18.95 mL · 25.0 °C
3. Rót dung dịch CH3COOH · 10.0 mL — 16.2 s · 28.95 mL · 25.0 °C
4. Đọc pH trước khi mở khóa. Theo dõi vùng đệm axit axetic và axetat — 18.3 s · 28.95 mL · 25.0 °C · pH ≈ 3.11
5. Định lượng bằng buret KOH · 1.00 mL — 25.3 s · 29.91 mL · 25.3 °C · KOH đã vào bình 96.0% · pH ≈ 6.13
6. Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH — 28.3 s · 29.94 mL · 25.3 °C · KOH đã vào bình 99.0% · pH ≈ 6.74
7. Đóng khóa và ghi thể tích đã nhận trong bình — 30.5 s · 29.95 mL · 25.3 °C · pH ≈ 8.63
8. Theo dõi pH và nhiệt độ khi trộn. Thêm đủ lượng bazơ theo phương trình không luôn cho pH bằng 7. — 34.5 s · 29.95 mL · 25.3 °C · pH ≈ 8.63
9. Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ — 36.5 s · 29.95 mL · 25.3 °C · pH ≈ 8.63
10. Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình — 39.3 s · 29.95 mL · 25.3 °C · pH ≈ 8.63
11. So pH cuối với đường cong theo thể tích thực nhận · So sánh pH tại nửa lượng kiềm với pH cuối. Ion axetat thủy phân làm dung dịch có tính bazơ — 42.3 s · 29.95 mL · 25.3 °C · pH ≈ 8.63

**Dự kiến** Hai dung dịch không màu trung hòa ngay lập tức, tỏa nhiệt nhẹ kèm gợn khúc xạ Schlieren tạo muối CH₃COOK tan.

**Giải thích** Phản ứng trung hòa giữa axit yếu CH₃COOH và kiềm mạnh KOH tạo dung dịch đệm/muối có pH > 7 tại điểm tương đương.

## 183. CuSO4 + BaCl2 · cuso4_bacl2

Kết tủa · CuSO4(aq) + BaCl2(aq) -> BaSO4(s) + CuCl2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.15 s · Tiếp nhận BaCl2
- 19.15 s · Xuất hiện BaSO4 · 0.0758 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.18 mg kết tủa.
- 28.88 s · Tiếp nhận BaCl2

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.49 |
| 2 | 19.75 | 0.10 | 3.57 |
| 3 | 20.35 | 0.15 | 5.83 |
| 4 | 20.95 | 0.20 | 8.18 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho BaCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.75 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 2.00 mL — 16.2 s · 24.75 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.75 mL · 25.0 °C
5. Nhỏ bằng pipet BaCl2 · 0.200 mL — 20.8 s · 24.90 mL · 25.0 °C · BaCl2 đã vào bình 75.0% · Pha rắn 5.62 mg
6. Dừng cấp BaCl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.95 mL · 25.0 °C · Pha rắn 9.34 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp BaCl2 — 28.0 s · 24.95 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch BaCl2 · 4.80 mL — 31.0 s · 29.62 mL · 25.1 °C · BaCl2 đã vào bình 97.4% · Pha rắn 180 mg
9. Ngừng thêm BaCl2 và quan sát mẫu sau khi trộn — 33.3 s · 29.75 mL · 25.1 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.75 mL · 25.1 °C · Pha rắn 233 mg
11. Theo dõi sự hình thành BaSO4 (rắn) — 39.4 s · 29.75 mL · 25.1 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.75 mL · 25.1 °C · Pha rắn 233 mg

**Dự kiến** Xuất hiện ngay kết tủa trắng mịn BaSO₄ lơ lửng trong nền dung dịch vẫn giữ màu xanh lam tươi của ion Cu²⁺.

**Giải thích** Ion Ba²⁺ kết hợp SO₄²⁻ tạo kết tủa trắng bền BaSO₄, còn ion Cu²⁺ vẫn ở lại trong dung dịch.

## 184. AgNO3 + HCl · agno3_hcl

Kết tủa · AgNO3(aq) + HCl(aq) -> AgCl(s) + HNO3(aq)

**Dạng ion** Ag+(aq) + Cl-(aq) -> AgCl(s)

**Lượt chạy** 45.4 s · 25.0–25.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận HCl
- 19.15 s · Xuất hiện AgCl · 0.271 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 25.9 mg kết tủa.
- 28.88 s · Tiếp nhận HCl

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 4.99 |
| 2 | 19.75 | 0.10 | 11.6 |
| 3 | 20.35 | 0.15 | 18.6 |
| 4 | 20.95 | 0.20 | 25.9 |

1. Dùng mẫu riêng và pipet sạch cho từng halogenua, tránh lẫn ion clorua — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 18.8 mL — 8.9 s · 18.78 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 10.0 mL — 16.2 s · 28.78 mL · 25.0 °C
4. So màu kết tủa mới tạo dưới ánh sáng tán xạ — 18.3 s · 28.78 mL · 25.0 °C
5. Nhỏ bằng pipet HCl · 0.200 mL — 20.8 s · 28.93 mL · 25.0 °C · HCl đã vào bình 75.0% · Pha rắn 18.0 mg
6. Dừng cấp HCl · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.98 mL · 25.1 °C · Pha rắn 28.7 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp HCl — 28.0 s · 28.98 mL · 25.1 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch HCl · 0.800 mL — 31.0 s · 29.76 mL · 25.3 °C · HCl đã vào bình 97.4% · Pha rắn 120 mg
9. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 33.3 s · 29.78 mL · 25.4 °C · Pha rắn 143 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.78 mL · 25.4 °C · Pha rắn 143 mg
11. Theo dõi sự hình thành AgCl (rắn) — 39.4 s · 29.78 mL · 25.4 °C · Pha rắn 143 mg
12. Ghi màu ban đầu trước khi ánh sáng có thể làm sẫm muối bạc — 45.1 s · 29.78 mL · 25.4 °C · Pha rắn 143 mg

**Dự kiến** Lập tức tạo kết tủa trắng vón đặc trưng của AgCl không tan trong axit HNO₃.

**Giải thích** Phản ứng đặc trưng nhận biết axit HCl và gốc clorua Cl⁻ bằng dung dịch AgNO₃.

## 185. AgNO3 + FeCl3 · agno3_fecl3

Kết tủa · 3AgNO3(aq) + FeCl3(aq) -> 3AgCl(s) + Fe(NO3)3(aq)

**Dạng ion** Ag+(aq) + Cl-(aq) -> AgCl(s)

**Lượt chạy** 38.1 s · 25.0–26.2 °C.

- 4.47 s · Tiếp nhận AgNO3
- 11.83 s · Tiếp nhận FeCl3
- 11.83 s · Xuất hiện AgCl · 0.0952 mg pha rắn
- 14.13 s · Sau phần nhỏ giọt đầu · 10.3 mg kết tủa.
- 21.57 s · Tiếp nhận FeCl3

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 11.83 | 0.05 | 1.88 |
| 2 | 12.43 | 0.10 | 4.49 |
| 3 | 13.03 | 0.15 | 7.32 |
| 4 | 13.63 | 0.20 | 10.3 |

1. Dùng mẫu riêng và pipet sạch cho từng halogenua, tránh lẫn ion clorua — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch AgNO3 · 22.0 mL — 8.9 s · 22.01 mL · 25.0 °C
3. So màu kết tủa mới tạo dưới ánh sáng tán xạ — 10.9 s · 22.01 mL · 25.0 °C
4. Nhỏ bằng pipet FeCl3 · 0.200 mL — 13.5 s · 22.16 mL · 25.0 °C · FeCl3 đã vào bình 75.0% · Pha rắn 7.06 mg
5. Dừng cấp FeCl3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 18.6 s · 22.21 mL · 25.0 °C · Pha rắn 11.7 mg
6. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp FeCl3 — 20.7 s · 22.21 mL · 25.0 °C
7. Sau khi quan sát, thêm phần còn lại · Rót dung dịch FeCl3 · 7.13 mL — 23.7 s · 29.15 mL · 25.9 °C · FeCl3 đã vào bình 97.4% · Pha rắn 330 mg
8. Ngừng thêm FeCl3 và quan sát mẫu sau khi trộn — 26.0 s · 29.34 mL · 26.2 °C · Pha rắn 429 mg
9. Mẫu ở nhiệt độ thường. — 30.0 s · 29.34 mL · 26.2 °C · Pha rắn 430 mg
10. Theo dõi sự hình thành AgCl (rắn) — 32.0 s · 29.34 mL · 26.2 °C · Pha rắn 430 mg
11. Ghi màu ban đầu trước khi ánh sáng có thể làm sẫm muối bạc — 37.8 s · 29.34 mL · 26.2 °C · Pha rắn 430 mg

**Dự kiến** Kết tủa trắng vón AgCl xuất hiện dày đặc trong dung dịch ánh vàng nhạt của Fe(NO₃)₃.

**Giải thích** Mỗi mol FeCl₃ cung cấp 3 mol ion Cl⁻ kết tủa với Ag⁺ tạo AgCl trắng.

## 186. FeCl3 + NH3 + H2O · fecl3_nh3

Kết tủa · FeCl3(aq) + 3NH3(aq) + 3H2O(l) -> Fe(OH)3(s) + 3NH4Cl(aq)

**Dạng ion** Fe(3+)(aq) + 3NH3(aq) + 3H2O(l) -> Fe(OH)3(s) + 3NH4+(aq)

**Lượt chạy** 45.4 s · 25.0–25.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl3
- 19.15 s · Tiếp nhận NH3
- 19.15 s · Xuất hiện Fe(OH)3 · 0.0903 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 11.7 mg kết tủa.
- 28.88 s · Tiếp nhận NH3

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.95 |
| 2 | 19.75 | 0.10 | 4.88 |
| 3 | 20.35 | 0.15 | 8.19 |
| 4 | 20.95 | 0.20 | 11.7 |

1. Đối chiếu số oxi hóa của ion kim loại trên nhãn mẫu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 18.2 mL — 8.9 s · 18.23 mL · 25.0 °C
3. Rót dung dịch FeCl3 · 10.0 mL — 16.2 s · 28.23 mL · 25.0 °C
4. Quan sát màu hiđroxit ngay sau giọt đầu — 18.3 s · 28.23 mL · 25.0 °C
5. Nhỏ bằng pipet NH3 · 0.200 mL — 20.8 s · 28.38 mL · 25.0 °C · NH3 đã vào bình 75.0% · Pha rắn 7.85 mg
6. Dừng cấp NH3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.43 mL · 25.0 °C · Pha rắn 14.2 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NH3 — 28.0 s · 28.43 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NH3 · 1.30 mL — 31.0 s · 29.69 mL · 25.3 °C · NH3 đã vào bình 97.4% · Pha rắn 78.7 mg
9. Ngừng thêm NH3 và quan sát mẫu sau khi trộn — 33.3 s · 29.73 mL · 25.4 °C · Pha rắn 106 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.73 mL · 25.4 °C · Pha rắn 107 mg
11. Theo dõi sự hình thành Fe(OH)3 (rắn) — 39.4 s · 29.73 mL · 25.4 °C · Pha rắn 107 mg
12. So sánh màu lúc mới tạo với lúc để yên, không suy ra mức oxi hóa chỉ từ màu — 45.1 s · 29.73 mL · 25.4 °C · Pha rắn 107 mg

**Dự kiến** Xuất hiện kết tủa bông màu nâu đỏ đặc trưng của Fe(OH)₃ không tan trong dung dịch NH₃ dư.

**Giải thích** Dung dịch NH₃ có tính bazơ yếu tạo OH⁻ kết tủa hoàn toàn Fe³⁺ thành Fe(OH)₃ nâu đỏ.

## 187. AlCl3 + NH3 + H2O · alcl3_nh3

Kết tủa · AlCl3(aq) + 3NH3(aq) + 3H2O(l) -> Al(OH)3(s) + 3NH4Cl(aq)

**Dạng ion** Al(3+)(aq) + 3NH3(aq) + 3H2O(l) -> Al(OH)3(s) + 3NH4+(aq)

**Lượt chạy** 45.4 s · 25.0–25.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AlCl3
- 19.15 s · Tiếp nhận NH3
- 19.15 s · Xuất hiện Al(OH)3 · 0.0594 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.28 mg kết tủa.
- 28.88 s · Tiếp nhận NH3

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.33 |
| 2 | 19.75 | 0.10 | 3.38 |
| 3 | 20.35 | 0.15 | 5.74 |
| 4 | 20.95 | 0.20 | 8.28 |

1. Phân biệt bài tạo hiđroxit với bài cho dư kiềm — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.4 mL — 8.9 s · 26.43 mL · 25.0 °C
3. Rót dung dịch AlCl3 · 2.00 mL — 16.2 s · 28.43 mL · 25.0 °C
4. Theo dõi phần keo đầu tiên khi thuốc thử tiếp xúc muối — 18.3 s · 28.43 mL · 25.0 °C
5. Nhỏ bằng pipet NH3 · 0.200 mL — 20.8 s · 28.58 mL · 25.0 °C · NH3 đã vào bình 75.0% · Pha rắn 5.48 mg
6. Dừng cấp NH3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.63 mL · 25.0 °C · Pha rắn 10.4 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NH3 — 28.0 s · 28.63 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NH3 · 1.30 mL — 31.0 s · 29.89 mL · 25.2 °C · NH3 đã vào bình 97.4% · Pha rắn 55.4 mg
9. Ngừng thêm NH3 và quan sát mẫu sau khi trộn — 33.3 s · 29.93 mL · 25.2 °C · Pha rắn 77.0 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.93 mL · 25.2 °C · Pha rắn 78.0 mg
11. Theo dõi sự hình thành Al(OH)3 (rắn) — 39.4 s · 29.93 mL · 25.2 °C · Pha rắn 78.0 mg
12. Ghi phần rắn cuối. Không suy ra keo đã tan khi chưa cấp đủ thuốc thử — 45.1 s · 29.93 mL · 25.2 °C · Pha rắn 78.0 mg

**Dự kiến** Tạo kết tủa keo trắng Al(OH)₃ bền vững, KHÔNG bị hòa tan ngay cả khi thêm dư dung dịch NH₃ (khác với NaOH!).

**Giải thích** NH₃ là bazơ yếu, nồng độ OH⁻ không đủ lớn để hòa tan hiđroxit lưỡng tính Al(OH)₃ (kinh điển Hóa 12).

## 188. Iốt + hồ tinh bột · i2_starch

Biến đổi khác · I2(aq) + Starch(aq) <-> [I2·Starch](aq)

**Lượt chạy** 34.3 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận I2
- 11.78 s · Tiếp nhận Starch
- 11.78 s · Iốt tiếp xúc hồ tinh bột · Mẫu chuyển xanh đen

1. Chuẩn bị cùng nền quan sát, xác định lúc bắt đầu theo dõi — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch I2 · 18.0 mL — 8.9 s · 18.00 mL · 25.0 °C
3. Lấy thời điểm chất cuối chạm mẫu làm mốc — 10.9 s · 18.00 mL · 25.0 °C
4. Rót dung dịch Starch · 12.0 mL — 14.0 s · 29.69 mL · 25.0 °C · Starch đã vào bình 97.4%
5. Ngừng thêm Starch và quan sát mẫu sau khi trộn — 16.2 s · 30.00 mL · 25.0 °C
6. Mẫu ở nhiệt độ thường. — 20.3 s · 30.00 mL · 25.0 °C
7. Theo dõi màu phức iốt với hồ tinh bột — 28.0 s · 30.00 mL · 25.0 °C
8. Phân biệt thời gian chờ với thời gian mẫu đổi màu hoặc đục lên — 34.0 s · 30.00 mL · 25.0 °C

**Dự kiến** Dung dịch lập tức chuyển sang màu xanh tím đậm cực kỳ sắc nét (phản ứng nhận biết hồ tinh bột kinh điển).

**Giải thích** Chuỗi polyiodide I₃⁻/I₅⁻ chui vào trong cấu trúc xoắn ốc của amylozơ tạo phức hấp thụ ánh sáng màu xanh tím thẫm.

## 189. KClO3 · kclo3_decomp

Tạo khí / khói · 2KClO3(s) -> 2KCl(s) + 3O2(g)

**Lượt chạy** 42.9 s · 25.0–181.2 °C.

- 4.37 s · Tiếp nhận KClO3
- 11.48 s · Tiếp nhận MnO2
- 27.88 s · Xuất hiện KCl · 0.355 mg pha rắn
- 27.88 s · Bắt đầu sinh khí O2

1. Chỉ xem mô phỏng nhiệt phân. Ghi trạng thái chất rắn ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn KClO3 · 0.245 g — 8.6 s · 25.0 °C
3. Ghi thời điểm mô hình bắt đầu sinh khí — 10.7 s · 25.0 °C · KClO3 245 mg
4. Chuyển chất rắn MnO2 · 0.000869 g — 13.8 s · 25.0 °C · MnO2 đã vào bình 96.4% · KClO3 245 mg · MnO2 0.838 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 15.8 s · 25.0 °C · KClO3 245 mg · MnO2 0.869 mg
6. Gia nhiệt ảo đến 180 °C. Xác nhận xúc tác MnO2. Đun nóng trên đèn cồn (≥ 180 °C) với xúc tác MnO₂. — 27.8 s · 179.9 °C · KClO3 245 mg · MnO2 0.869 mg
7. Theo dõi sự hình thành KCl (rắn), O2 (khí) — 36.9 s · 179.4 °C · MnO2 0.869 mg · KCl 149 mg · O2 tự do đã sinh ≈ 3.00 mmol
8. So sánh lượng chất rắn trước và sau khi khí thoát ra — 42.6 s · 174.6 °C · MnO2 0.869 mg · KCl 149 mg · O2 tự do đã sinh ≈ 3.00 mmol

**Dự kiến** Khi đun nóng có xúc tác MnO₂, tinh thể KClO₃ nóng chảy và phân hủy mạnh giải phóng khí oxi O₂ không màu.

**Giải thích** Xúc tác MnO₂ hạ thấp nhiệt độ nhiệt phân KClO₃ từ ~400 °C xuống ~180–200 °C (điều chế O₂ trong PTN Hóa 8/10).

## 190. (NH4)2Cr2O7 · nh42cr2o7_volcano

Tạo khí / khói · (NH4)2Cr2O7(s) -> Cr2O3(s) + N2(g) + 4H2O(g)

**Lượt chạy** 34.8 s · 25.0–188.6 °C.

- 4.37 s · Tiếp nhận (NH4)2Cr2O7
- 20.77 s · Xuất hiện Cr2O3 · 0.422 mg pha rắn
- 20.77 s · Bắt đầu sinh khí N2

1. Chỉ xem mô phỏng nhiệt phân. Ghi trạng thái chất rắn ban đầu — 1.5 s · Bình nhận chưa có mẫu
2. Ghi thời điểm mô hình bắt đầu sinh khí — 3.6 s · Bình nhận chưa có mẫu
3. Chuyển chất rắn (NH4)2Cr2O7 · 0.252 g — 6.6 s · 25.0 °C · (NH4)2Cr2O7 đã vào bình 95.5% · (NH4)2Cr2O7 241 mg
4. Đặt thìa về khay và kiểm tra phần rắn trong bình — 8.7 s · 25.0 °C · (NH4)2Cr2O7 252 mg
5. Gia nhiệt ảo đến 180 °C. Đun nóng tinh thể màu cam (≥ 180 °C) để kích hoạt phản ứng núi lửa. — 20.7 s · 179.9 °C · (NH4)2Cr2O7 252 mg
6. Theo dõi sự hình thành Cr2O3 (rắn), N2 (khí), H2O (khí) — 28.7 s · 186.9 °C · Cr2O3 152 mg · N2 tự do đã sinh ≈ 1.00 mmol
7. So sánh lượng chất rắn trước và sau khi khí thoát ra — 34.5 s · 181.9 °C · Cr2O3 152 mg · N2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Tinh thể cam rực bùng lên tia lửa cam như miệng núi lửa phun trào, phun khí N₂, hơi nước và nở phồng thành đống tro xốp Cr₂O₃ màu xanh rêu đậm!

**Giải thích** Phản ứng tự oxi hóa - khử nội phân tử cực kỳ tỏa nhiệt: ion NH₄⁺ khử Cr(VI) thành Cr₂O₃ xanh lục và khí N₂.

## 191. KMnO4 + Na2SO3 + H2SO4 · kmno4_na2so3_h2so4

Biến đổi khác · 2KMnO4(aq) + 5Na2SO3(aq) + 3H2SO4(aq) -> K2SO4(aq) + 2MnSO4(aq) + 5Na2SO4(aq) + 3H2O(l)

**Dạng ion** 2MnO4-(aq) + 5SO3(2-)(aq) + 6H+(aq) -> 2Mn(2+)(aq) + 5SO4(2-)(aq) + 3H2O(l)

**Lượt chạy** 35.6 s · 25.0–34.8 °C.

- 4.47 s · Tiếp nhận KMnO4
- 11.78 s · Tiếp nhận Na2SO3
- 19.10 s · Tiếp nhận H2SO4
- 19.23 s · Mốc 1 µmol · MnSO4 tạo thành 0,00135 mmol
- 20.92 s · Đạt ít nhất một nửa lượng theo tỉ lượng · KMnO4 trong bình 0,994 mmol · MnSO4 tạo thành 1,01 mmol
- 27.58 s · Kết quả mô hình · KMnO4 trong bình <0,001 mmol · MnSO4 tạo thành 2 mmol

1. Xác định màu của permanganat và môi trường phản ứng trong bài — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch KMnO4 · 21.9 mL — 8.9 s · 21.91 mL · 25.0 °C
3. Rót dung dịch Na2SO3 · 5.72 mL — 16.2 s · 27.63 mL · 25.0 °C
4. Quan sát màu tím tại vùng tiếp xúc rồi đối chiếu với toàn mẫu — 18.3 s · 27.63 mL · 25.0 °C
5. Rót dung dịch H2SO4 · 1.76 mL — 21.3 s · 29.34 mL · 31.6 °C · H2SO4 đã vào bình 97.4%
6. Ngừng thêm H2SO4 và quan sát mẫu sau khi trộn — 23.5 s · 29.39 mL · 34.8 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.39 mL · 34.8 °C
8. Theo dõi lượng thuốc tím còn lại và sự hình thành Mn(II) — 29.6 s · 29.39 mL · 34.8 °C
9. Kiểm tra lượng permanganat còn lại trước khi kết luận chất nào dư — 35.3 s · 29.39 mL · 34.6 °C

**Dự kiến** Màu tím đậm của KMnO₄ biến mất gần như tức thì thành dung dịch trong suốt không màu (khác với phản ứng oxalat có giai đoạn cảm ứng).

**Giải thích** Ion SO₃²⁻ có tính khử mạnh khử nhanh MnO₄⁻ thành Mn²⁺ không màu trong môi trường axit H₂SO₄.

## 192. Na2CO3 + Ca(OH)2 · na2co3_caoh2

Kết tủa · Na2CO3(aq) + Ca(OH)2(aq) -> CaCO3(s) + 2NaOH(aq)

**Dạng ion** Ca(2+)(aq) + CO3(2-)(aq) -> CaCO3(s)

**Lượt chạy** 38.1 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận Na2CO3
- 11.83 s · Tiếp nhận Ca(OH)2
- 11.83 s · Xuất hiện CaCO3 · 0.00495 mg pha rắn
- 14.13 s · Sau phần nhỏ giọt đầu · 0.591 mg kết tủa.
- 21.57 s · Tiếp nhận Ca(OH)2

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 11.83 | 0.05 | 0.103 |
| 2 | 12.43 | 0.10 | 0.252 |
| 3 | 13.03 | 0.15 | 0.417 |
| 4 | 13.63 | 0.20 | 0.591 |

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Ca(OH)2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch Na2CO3 · 1.19 mL — 8.9 s · 1.19 mL · 25.0 °C
3. Tìm CaCO3 tại vùng giọt chạm mẫu — 10.9 s · 1.19 mL · 25.0 °C
4. Nhỏ bằng pipet Ca(OH)2 · 0.200 mL — 13.5 s · 1.34 mL · 25.0 °C · Ca(OH)2 đã vào bình 75.0% · Pha rắn 0.401 mg
5. Dừng cấp Ca(OH)2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 18.6 s · 1.39 mL · 25.0 °C · Pha rắn 0.696 mg
6. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Ca(OH)2 — 20.7 s · 1.39 mL · 25.0 °C
7. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Ca(OH)2 · 28.6 mL — 23.7 s · 29.22 mL · 24.9 °C · Ca(OH)2 đã vào bình 97.4% · Pha rắn 73.0 mg
8. Ngừng thêm Ca(OH)2 và quan sát mẫu sau khi trộn — 26.0 s · 29.95 mL · 24.9 °C · Pha rắn 99.5 mg
9. Mẫu ở nhiệt độ thường. — 30.0 s · 29.95 mL · 24.9 °C · Pha rắn 100 mg
10. Theo dõi sự hình thành CaCO3 (rắn) — 32.0 s · 29.95 mL · 24.9 °C · Pha rắn 100 mg
11. So sánh lượng CaCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 37.8 s · 29.95 mL · 24.9 °C · Pha rắn 99.9 mg

**Dự kiến** Dung dịch hóa trắng đục ngay lập tức do tạo kết tủa mịn CaCO₃ và dung dịch kiềm NaOH.

**Giải thích** Phản ứng xút hóa kinh điển: ion Ca²⁺ và CO₃²⁻ tạo kết tủa CaCO₃ trắng mịn.

## 193. Na2CO3 + H2SO4 · na2co3_h2so4

Tạo khí / khói · Na2CO3(aq) + H2SO4(aq) -> Na2SO4(aq) + H2O(l) + CO2(g)

**Dạng ion** CO3(2-)(aq) + 2H+(aq) -> H2O(l) + CO2(g)

**Lượt chạy** 46.3 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2CO3
- 19.10 s · Tiếp nhận H2SO4
- 19.10 s · Bắt đầu sinh khí CO2

1. Đặt bình rỗng lên cân và trừ bì. Giữ đường thoát CO₂ thông thoáng · Kiểm tra đường thoát khí và trạng thái ban đầu của cacbonat — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.9 mL — 8.9 s · 26.86 mL · 25.0 °C
3. Rót dung dịch Na2CO3 · 2.00 mL — 16.2 s · 28.86 mL · 25.0 °C
4. Theo dõi nơi bọt CO₂ xuất hiện khi axit tiếp xúc mẫu — 18.3 s · 28.86 mL · 25.0 °C
5. Rót dung dịch H2SO4 · 1.00 mL — 21.3 s · 29.83 mL · 25.0 °C · H2SO4 đã vào bình 97.4% · CO2 tự do đã sinh ≈ 0.525 mmol
6. Ngừng thêm H2SO4 và quan sát mẫu sau khi trộn — 23.5 s · 29.86 mL · 25.0 °C · CO2 tự do đã sinh ≈ 0.932 mmol
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.86 mL · 25.0 °C · CO2 tự do đã sinh ≈ 0.998 mmol
8. Theo dõi sự hình thành CO2 (khí) — 40.1 s · 29.86 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol
9. Đọc khối lượng còn trên cân sau khi ngừng cấp chất — 43.0 s · 29.86 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 29.9536 g · CO2 đã thoát 44.01 mg
10. So khối lượng đã cấp với số cân và lượng CO₂ thoát ra. CO₂ còn hòa tan vẫn nằm trong mẫu · Đối chiếu lượng khí sinh ra với mẫu còn lại. Khí hòa tan và khí thoát ra là hai phần khác nhau — 46.0 s · 29.86 mL · 25.0 °C · CO2 tự do đã sinh ≈ 1.00 mmol · Cân 29.9536 g · CO2 đã thoát 44.01 mg

**Dự kiến** Sủi bọt khí CO₂ không màu cực mạnh ngay khi hai dung dịch tiếp xúc nhau.

**Giải thích** Axit mạnh H₂SO₄ đẩy axit yếu không bền H₂CO₃ phân hủy ngay thành H₂O và khí CO₂.

## 194. C6H12O6 + AgNO3 + NH3 + H2O · glucose_tollens_mirror

Tạo kim loại · C6H12O6(aq) + 2AgNO3(aq) + 3NH3(aq) + H2O(l) -> C6H11O7NH4(aq) + 2Ag(s) + 2NH4NO3(aq)

**Lượt chạy** 57.5 s · 24.9–56.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C6H12O6
- 19.10 s · Tiếp nhận AgNO3
- 26.42 s · Tiếp nhận NH3
- 41.82 s · Xuất hiện Ag · 0.473 mg pha rắn

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Mô phỏng tráng bạc trên thành sạch. Thuốc thử chỉ được biểu diễn bằng thành phần quy đổi — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 3.06 mL — 8.9 s · 3.06 mL · 25.0 °C
3. Rót dung dịch C6H12O6 · 5.00 mL — 16.2 s · 8.06 mL · 25.0 °C
4. Rót dung dịch AgNO3 · 20.0 mL — 23.5 s · 28.06 mL · 25.0 °C
5. Theo dõi thành bình khi hoạt hóa nhiệt ảo — 25.6 s · 28.06 mL · 25.0 °C
6. Rót dung dịch NH3 · 1.50 mL — 28.6 s · 29.52 mL · 25.0 °C · NH3 đã vào bình 97.4%
7. Ngừng thêm NH3 và quan sát mẫu sau khi trộn — 30.8 s · 29.56 mL · 25.0 °C
8. Gia nhiệt ảo đến 55 °C. Đun nóng nhẹ (55–70 °C) để lớp gương bạc bám sáng bóng lên thành bình. — 41.6 s · 29.56 mL · 54.6 °C
9. Theo dõi sự hình thành Ag (rắn) — 51.3 s · 29.56 mL · 55.9 °C · Ag 216 mg
10. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 54.2 s · 29.56 mL · 55.7 °C · Ag 216 mg
11. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Phân biệt bạc bám thành và bạc phân tán. Không lưu giữ thuốc thử bạc amoniac — 57.2 s · 29.56 mL · 55.5 °C · Ag 216 mg

**Dự kiến** Khi đun ấm nhẹ, một lớp bạc kim loại sáng loáng như gương phủ kín mặt trong thành ống nghiệm/cốc thủy tinh!

**Giải thích** Nhóm chức -CHO của glucozơ khử phức bạc amoniac [Ag(NH₃)₂]⁺ thành bạc kim loại bám đều lên thành thủy tinh (Hóa 12).

## 195. CH3CHO + AgNO3 + NH3 + H2O · ch3cho_tollens_mirror

Tạo kim loại · CH3CHO(aq) + 2AgNO3(aq) + 3NH3(aq) + H2O(l) -> CH3COONH4(aq) + 2Ag(s) + 2NH4NO3(aq)

**Lượt chạy** 54.4 s · 25.0–51.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CH3CHO
- 19.10 s · Tiếp nhận AgNO3
- 26.42 s · Tiếp nhận NH3
- 39.97 s · Xuất hiện Ag · 0.562 mg pha rắn

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Mô phỏng tráng bạc trên thành sạch. Thuốc thử chỉ được biểu diễn bằng thành phần quy đổi — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 7.14 mL — 8.9 s · 7.14 mL · 25.0 °C
3. Rót dung dịch CH3CHO · 1.00 mL — 16.2 s · 8.14 mL · 25.0 °C
4. Rót dung dịch AgNO3 · 20.0 mL — 23.5 s · 28.14 mL · 25.0 °C
5. Theo dõi thành bình khi hoạt hóa nhiệt ảo — 25.6 s · 28.14 mL · 25.0 °C
6. Rót dung dịch NH3 · 1.50 mL — 28.6 s · 29.60 mL · 25.0 °C · NH3 đã vào bình 97.4%
7. Ngừng thêm NH3 và quan sát mẫu sau khi trộn — 30.8 s · 29.64 mL · 25.0 °C
8. Gia nhiệt ảo đến 50 °C. Đun nóng nhẹ (50–65 °C) tạo lớp gương bạc sáng bóng. — 39.9 s · 29.64 mL · 49.8 °C
9. Theo dõi sự hình thành Ag (rắn) — 48.2 s · 29.64 mL · 50.9 °C · Ag 216 mg
10. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 51.1 s · 29.64 mL · 50.7 °C · Ag 216 mg
11. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Phân biệt bạc bám thành và bạc phân tán. Không lưu giữ thuốc thử bạc amoniac — 54.1 s · 29.64 mL · 50.6 °C · Ag 216 mg

**Dự kiến** Lớp bạc sáng bóng như gương phủ nhanh lên mặt trong thành thủy tinh khi đun nhẹ dung dịch anđehit axetic với AgNO₃/NH₃.

**Giải thích** Phản ứng đặc trưng nhận biết anđehit (Hóa 11 GDPT 2018): CH₃CHO bị oxi hóa thành amoni axetat và giải phóng 2 mol Ag.

## 196. HCHO + AgNO3 + NH3 + H2O · hcho_tollens_mirror

Tạo kim loại · HCHO(aq) + 4AgNO3(aq) + 6NH3(aq) + 2H2O(l) -> (NH4)2CO3(aq) + 4Ag(s) + 4NH4NO3(aq)

**Lượt chạy** 44.5 s · 25.0–46.0 °C.

- 4.47 s · Tiếp nhận HCHO
- 11.78 s · Tiếp nhận AgNO3
- 19.10 s · Tiếp nhận NH3
- 30.82 s · Xuất hiện Ag · 1.28 mg pha rắn

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Mô phỏng tráng bạc trên thành sạch. Thuốc thử chỉ được biểu diễn bằng thành phần quy đổi — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch HCHO · 0.674 mL — 8.9 s · 0.67 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 26.8 mL — 16.2 s · 27.47 mL · 25.0 °C
4. Theo dõi thành bình khi hoạt hóa nhiệt ảo — 18.3 s · 27.47 mL · 25.0 °C
5. Rót dung dịch NH3 · 2.03 mL — 21.3 s · 29.45 mL · 25.0 °C · NH3 đã vào bình 97.4%
6. Ngừng thêm NH3 và quan sát mẫu sau khi trộn — 23.5 s · 29.50 mL · 25.0 °C
7. Gia nhiệt ảo đến 45 °C. Đun nóng nhẹ (≥ 45 °C): 1 mol HCHO tạo tới 4 mol Ag! — 30.6 s · 29.50 mL · 44.4 °C
8. Theo dõi sự hình thành Ag (rắn) — 38.3 s · 29.50 mL · 45.9 °C · Ag 431 mg
9. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 41.2 s · 29.50 mL · 45.8 °C · Ag 431 mg
10. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Phân biệt bạc bám thành và bạc phân tán. Không lưu giữ thuốc thử bạc amoniac — 44.2 s · 29.50 mL · 45.6 °C · Ag 431 mg

**Dự kiến** Lớp gương bạc cực dày và sáng bóng hình thành nhanh chóng trên thành thủy tinh (tỉ lệ đặc biệt 1 HCHO : 4 Ag).

**Giải thích** HCHO có 2 nguyên tử H đính trực tiếp vào nhóm carbonyl nên bị oxi hóa hoàn toàn đến muối cacbonat, cho 4 mol Ag.

## 197. C6H12O6 + Cu(OH)2 · glucose_cuoh2_complex

Biến đổi khác · 2C6H12O6(aq) + Cu(OH)2(s) -> (C6H11O6)2Cu(aq) + 2H2O(l)

**Lượt chạy** 47.1 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C6H12O6
- 18.98 s · Tiếp nhận Cu(OH)2
- 18.98 s · Cu(OH)2 trong bình 0,0356 mmol (3,47 mg rắn)
- 19.07 s · Mốc 1 µmol · (C6H11O6)2Cu tạo thành 0,00106 mmol
- 22.87 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu(OH)2 trong bình 0,499 mmol (48,7 mg rắn) · (C6H11O6)2Cu tạo thành 0,501 mmol
- 39.02 s · Kết quả mô hình · Cu(OH)2 trong bình <0,001 mmol (<0,001 mg rắn) · (C6H11O6)2Cu tạo thành 1 mmol

1. Xác nhận mẫu Cu(OH)₂ ban đầu ở nhiệt độ thường — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.9 mL — 8.9 s · 19.86 mL · 25.0 °C
3. Rót dung dịch C6H12O6 · 10.0 mL — 16.2 s · 29.86 mL · 25.0 °C
4. Quan sát lượng keo giảm khi phức tan hình thành — 18.3 s · 29.86 mL · 25.0 °C
5. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 21.3 s · 29.86 mL · 25.0 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 70.4 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.86 mL · 25.0 °C · Cu(OH)2 43.5 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.86 mL · 25.0 °C · Cu(OH)2 15.2 mg
8. Theo dõi phần keo chuyển vào dung dịch phức glucose — 40.9 s · 29.86 mL · 25.0 °C
9. Phân biệt phức xanh với Cu₂O tạo thành ở bài khử có gia nhiệt — 46.8 s · 29.86 mL · 25.0 °C

**Dự kiến** Kết tủa xanh nhạt Cu(OH)₂ bị hòa tan hoàn toàn tạo dung dịch phức đồng–glucozơ màu xanh lam thẫm tuyệt đẹp ở nhiệt độ thường!

**Giải thích** Glucozơ có nhiều nhóm -OH liền kề nên hòa tan Cu(OH)₂ tạo phức chất tan màu xanh lam đậm (Hóa 12).

## 198. C3H5(OH)3 + Cu(OH)2 · glycerol_cuoh2_complex

Biến đổi khác · 2C3H5(OH)3(l) + Cu(OH)2(s) -> (C3H7O3)2Cu(aq) + 2H2O(l)

**Lượt chạy** 45.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.83 s · Tiếp nhận C3H5(OH)3
- 18.43 s · Tiếp nhận Cu(OH)2
- 18.43 s · Cu(OH)2 trong bình 0,0355 mmol (3,47 mg rắn)
- 18.52 s · Mốc 1 µmol · (C3H7O3)2Cu tạo thành 0,00116 mmol
- 22.10 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu(OH)2 trong bình 0,498 mmol (48,6 mg rắn) · (C3H7O3)2Cu tạo thành 0,502 mmol
- 37.50 s · Kết quả mô hình · Cu(OH)2 trong bình <0,001 mmol (<0,001 mg rắn) · (C3H7O3)2Cu tạo thành 1 mmol

1. Xác nhận mẫu Cu(OH)₂ ban đầu ở nhiệt độ thường — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 29.8 mL — 8.9 s · 29.82 mL · 25.0 °C
3. Nhỏ bằng pipet C3H5(OH)3 · 0.184 mL — 15.7 s · 30.00 mL · 25.0 °C
4. Quan sát lượng keo giảm khi phức tan hình thành — 17.7 s · 30.00 mL · 25.0 °C
5. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 20.7 s · 30.00 mL · 25.0 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 68.6 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 22.7 s · 30.00 mL · 25.0 °C · Cu(OH)2 40.5 mg
7. Mẫu ở nhiệt độ thường. — 26.8 s · 30.00 mL · 25.0 °C · Cu(OH)2 12.9 mg
8. Theo dõi keo tan khi hình thành phức glycerol — 39.3 s · 30.00 mL · 25.0 °C
9. Phân biệt phức xanh với Cu₂O tạo thành ở bài khử có gia nhiệt — 45.3 s · 30.00 mL · 25.0 °C

**Dự kiến** Kết tủa Cu(OH)₂ tan nhanh tạo dung dịch phức đồng(II) glixerat màu xanh lam thẫm trong suốt (phản ứng nhận biết ancol đa chức Hóa 11).

**Giải thích** Glixerol có 3 nhóm -OH liền kề tạo phức càng cua bền với ion Cu²⁺, phân biệt với ancol đơn chức như etanol.

## 199. C12H22O11 + Cu(OH)2 · saccharose_cuoh2_complex

Biến đổi khác · 2C12H22O11(aq) + Cu(OH)2(s) -> (C12H21O11)2Cu(aq) + 2H2O(l)

**Lượt chạy** 47.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C12H22O11
- 18.98 s · Tiếp nhận Cu(OH)2
- 18.98 s · Cu(OH)2 trong bình 0,0356 mmol (3,47 mg rắn)
- 19.07 s · Mốc 1 µmol · (C12H21O11)2Cu tạo thành 0,00102 mmol
- 22.98 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cu(OH)2 trong bình 0,498 mmol (48,6 mg rắn) · (C12H21O11)2Cu tạo thành 0,502 mmol
- 39.50 s · Kết quả mô hình · Cu(OH)2 trong bình <0,001 mmol (<0,001 mg rắn) · (C12H21O11)2Cu tạo thành 1 mmol

1. Xác nhận mẫu Cu(OH)₂ ban đầu ở nhiệt độ thường — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.76 mL · 25.0 °C
3. Rót dung dịch C12H22O11 · 4.00 mL — 16.2 s · 29.76 mL · 25.0 °C
4. Quan sát lượng keo giảm khi phức tan hình thành — 18.3 s · 29.76 mL · 25.0 °C
5. Chuyển chất rắn Cu(OH)2 · 0.0976 g — 21.3 s · 29.76 mL · 25.0 °C · Cu(OH)2 đã vào bình 96.4% · Cu(OH)2 71.1 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.76 mL · 25.0 °C · Cu(OH)2 44.9 mg
7. Mẫu ở nhiệt độ thường. — 27.4 s · 29.76 mL · 25.0 °C · Cu(OH)2 16.4 mg
8. Theo dõi phức xanh của saccarozơ ở nhiệt độ thường — 41.4 s · 29.76 mL · 25.0 °C
9. Phân biệt phức xanh với Cu₂O tạo thành ở bài khử có gia nhiệt — 47.3 s · 29.76 mL · 25.0 °C

**Dự kiến** Dung dịch saccarozơ hòa tan hoàn toàn kết tủa Cu(OH)₂ tạo phức chất màu xanh lam thẫm trong suốt.

**Giải thích** Phân tử saccarozơ có nhiều nhóm -OH liền kề tạo phức xanh lam với Cu(OH)₂ (nhưng không có nhóm -CHO nên không tráng bạc).

## 200. C2H5OH + Na · ethanol_na_sandbox

Tạo khí / khói · 2C2H5OH(l) + 2Na(s) -> 2C2H5ONa(aq) + H2(g)

**Lượt chạy** 44.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận C2H5OH
- 12.83 s · Tiếp nhận Na
- 12.83 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch C2H5OH · 14.4 mL — 8.9 s · 14.40 mL · 25.0 °C
3. Theo dõi khí ở bề mặt Na — 10.9 s · 14.40 mL · 25.0 °C
4. Chuyển chất rắn Na · 0.0460 g — 12.7 s · 14.40 mL · 25.0 °C · Na đã vào bình 0.0%
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 14.8 s · 14.40 mL · 25.0 °C · Na 32.4 mg · H2 tự do đã sinh ≈ 0.295 mmol
6. Mẫu ở nhiệt độ thường. — 18.9 s · 14.40 mL · 25.0 °C · Na 16.1 mg · H2 tự do đã sinh ≈ 0.650 mmol
7. Theo dõi sự hình thành H2 (khí) — 38.2 s · 14.40 mL · 25.0 °C · H2 tự do đã sinh ≈ 1.00 mmol
8. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 44.1 s · 14.40 mL · 25.0 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Mẩu natri chìm trong etanol (khối lượng riêng Na > C₂H₅OH), sủi bọt khí H₂ êm dịu đều đặn và không bốc cháy như với nước.

**Giải thích** Nguyên tử H linh động trong nhóm -OH của ancol bị Na thế tạo natri etylat C₂H₅ONa và khí H₂.

## 201. CH3COOH + C2H5OH · esterification_ethyl_acetate_sandbox

Biến đổi khác · CH3COOH(l) + C2H5OH(l) <-> CH3COOC2H5(l) + H2O(l)

**Lượt chạy** 68.8 s · 25.0–66.1 °C.

- 4.52 s · Tiếp nhận H2SO4 (conc)
- 9.48 s · Tiếp nhận CH3COOH
- 15.05 s · Tiếp nhận C2H5OH
- 51.72 s · Mẫu đạt 65.0 °C · Mức chuyển hóa minh họa 65%
- 51.73 s · Mốc 1 µmol · CH3COOC2H5 tạo thành 0,0012 mmol
- 58.65 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CH3COOH trong bình 0,499 mmol · CH3COOC2H5 tạo thành 0,501 mmol
- 60.72 s · Kết quả mô hình · CH3COOH trong bình 0,35 mmol · CH3COOC2H5 tạo thành 0,65 mmol

1. Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu · Dùng gia nhiệt gián tiếp trong mô hình este hóa — 1.5 s · Bình nhận chưa có mẫu
2. Nhỏ bằng pipet H2SO4 (conc) · 0.000533 mL — 6.4 s · 25.0 °C
3. Nhỏ bằng pipet CH3COOH · 0.0601 mL — 12.1 s · 0.06 mL · 25.0 °C
4. Phân biệt xúc tác với hai chất tham gia phản ứng — 14.2 s · 0.06 mL · 25.0 °C
5. Nhỏ bằng pipet C2H5OH · 0.0576 mL — 15.4 s · 0.11 mL · 25.0 °C · C2H5OH đã vào bình 86.8%
6. Ngừng thêm C2H5OH và quan sát mẫu sau khi trộn — 17.7 s · 0.12 mL · 25.0 °C
7. Gia nhiệt gián tiếp bằng bể điều nhiệt ảo. Theo dõi nhiệt độ mẫu trước khi tính chuyển hóa. — 51.5 s · 0.12 mL · 64.9 °C
8. Đối chiếu lượng este và axit còn lại trong mô hình — 62.7 s · 0.12 mL · 65.7 °C
9. Ngừng cấp nhiệt và đọc nhiệt độ mẫu — 65.5 s · 0.12 mL · 65.1 °C
10. Đối chiếu sản phẩm sau gia nhiệt gián tiếp · Đối chiếu axit còn lại với este. Bài dừng trước khi tách sản phẩm — 68.5 s · 0.12 mL · 64.4 °C

**Dự kiến** Mẫu vẫn trong. Theo dõi lượng este tạo thành và axit còn lại. Bài dừng trước bước xử lý hỗn hợp và tách sản phẩm.

**Giải thích** Este hóa là phản ứng thuận nghịch. Xúc tác axit làm phản ứng nhanh hơn. Lượng este tạo thành chưa đủ để kết luận có hai pha lỏng.

## 202. C6H5OH + Br2 · phenol_br2_sandbox

Kết tủa · C6H5OH(aq) + 3Br2(aq) -> C6H2Br3OH(s) + 3HBr(aq)

**Lượt chạy** 28.3 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận C6H5OH
- 11.78 s · Tiếp nhận Br2
- 11.80 s · Xuất hiện C6H2Br3OH · 0.00178 mg pha rắn

1. Đối chiếu nhãn và trạng thái của C6H5OH, Br2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch C6H5OH · 0.988 mL — 8.9 s · 0.99 mL · 25.0 °C
3. Theo dõi sự hình thành C6H2Br3OH (rắn) — 10.9 s · 0.99 mL · 25.0 °C
4. Rót dung dịch Br2 · 28.4 mL — 14.0 s · 28.68 mL · 25.0 °C · Br2 đã vào bình 97.4% · C6H2Br3OH 230 mg
5. Ngừng thêm Br2 và quan sát mẫu sau khi trộn — 16.2 s · 29.41 mL · 25.0 °C · C6H2Br3OH 328 mg
6. Mẫu ở nhiệt độ thường. — 20.3 s · 29.41 mL · 25.0 °C · C6H2Br3OH 331 mg
7. Theo dõi sự hình thành C6H2Br3OH (rắn) — 22.3 s · 29.41 mL · 25.0 °C · C6H2Br3OH 331 mg
8. Kiểm tra mẫu sau khi ngừng cấp Br2 · Theo dõi sự hình thành C6H2Br3OH (rắn) — 28.0 s · 29.41 mL · 25.0 °C · C6H2Br3OH 331 mg

**Dự kiến** Nước brom màu nâu cam bị mất màu ngay lập tức và xuất hiện kết tủa trắng mịn 2,4,6-tribromphenol cực rõ nét!

**Giải thích** Nhóm -OH hoạt hóa mạnh vòng benzen ở vị trí ortho/para khiến phenol thế dễ dàng cả 3 nguyên tử Br mà không cần xúc tác.

## 203. Br2 + KI · br2_ki

Biến đổi khác · Br2(aq) + 2KI(aq) -> 2KBr(aq) + I2(aq)

**Dạng ion** Br2(aq) + 2I-(aq) -> 2Br-(aq) + I2(aq)

**Lượt chạy** 42.4 s · 24.9–25.6 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận KI
- 19.15 s · Tiếp nhận Br2
- 19.47 s · Mốc 1 µmol · I2 tạo thành 0,001 mmol
- 19.65 s · Sau giọt 1 Br2 khoảng 0,5 s · Br2 trong bình 0,00113 mmol · I2 tạo thành 0,00137 mmol
- 20.25 s · Sau giọt 2 Br2 khoảng 0,5 s · Br2 trong bình 0,00158 mmol · I2 tạo thành 0,00342 mmol
- 20.85 s · Sau giọt 3 Br2 khoảng 0,5 s · Br2 trong bình 0,00175 mmol · I2 tạo thành 0,00575 mmol
- 21.45 s · Sau giọt 4 Br2 khoảng 0,5 s · Br2 trong bình 0,00178 mmol · I2 tạo thành 0,00822 mmol
- 25.87 s · Tiếp nhận Br2
- 27.62 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Br2 trong bình 0,322 mmol · I2 tạo thành 0,501 mmol
- 34.35 s · Kết quả mô hình · Br2 trong bình <0,001 mmol · I2 tạo thành 1 mmol

1. Ghi màu dung dịch ban đầu trong mô hình kín — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 5.40 mL — 8.9 s · 5.40 mL · 25.0 °C
3. Rót dung dịch KI · 4.00 mL — 16.2 s · 9.40 mL · 25.0 °C
4. Đối chiếu màu ở vùng tiếp xúc với màu sau khi trộn đều — 18.3 s · 9.40 mL · 24.9 °C
5. Nhỏ bằng pipet Br2 · 0.200 mL — 20.8 s · 9.55 mL · 24.9 °C · Br2 đã vào bình 75.0%
6. Dừng cấp Br2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 22.9 s · 9.60 mL · 25.0 °C
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Br2 — 25.0 s · 9.60 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Br2 · 19.8 mL — 28.0 s · 28.89 mL · 25.4 °C · Br2 đã vào bình 97.4%
9. Ngừng thêm Br2 và quan sát mẫu sau khi trộn — 30.3 s · 29.40 mL · 25.6 °C
10. Mẫu ở nhiệt độ thường. — 34.3 s · 29.40 mL · 25.6 °C
11. So sánh màu của brom ban đầu với màu của iốt tạo thành — 36.3 s · 29.40 mL · 25.6 °C
12. Xác định cặp halogen và ion halogenua đã chuyển hóa theo phương trình — 42.1 s · 29.40 mL · 25.6 °C

**Dự kiến** Dung dịch chuyển nhanh sang màu vàng nâu sẫm đặc trưng của iot I₂ sinh ra (nếu có hồ tinh bột sẽ hóa xanh tím ngay).

**Giải thích** Brom có tính oxi hóa mạnh hơn iot nên đẩy được I₂ ra khỏi dung dịch muối KI (Hóa 10 GDPT 2018).

## 204. Br2 + Na2SO3 + H2O · br2_na2so3

Biến đổi khác · Br2(aq) + Na2SO3(aq) + H2O(l) -> 2HBr(aq) + Na2SO4(aq)

**Dạng ion** Br2(aq) + SO3(2-)(aq) + H2O(l) -> 2Br-(aq) + SO4(2-)(aq) + 2H+(aq)

**Lượt chạy** 35.6 s · 25.0–26.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Br2
- 19.10 s · Tiếp nhận Na2SO3
- 19.25 s · Mốc 1 µmol · Na2SO4 tạo thành 0,00102 mmol
- 20.87 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Br2 trong bình 0,496 mmol · Na2SO4 tạo thành 0,504 mmol
- 27.58 s · Kết quả mô hình · Br2 trong bình <0,001 mmol · Na2SO4 tạo thành 1 mmol

1. Ghi trạng thái ban đầu của Br2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 7.50 mL — 8.9 s · 7.50 mL · 25.0 °C
3. Rót dung dịch Br2 · 20.0 mL — 16.2 s · 27.50 mL · 25.0 °C
4. So sánh sự mất màu brom với lượng sunfat tạo thành — 18.3 s · 27.50 mL · 25.0 °C
5. Rót dung dịch Na2SO3 · 2.00 mL — 21.3 s · 29.45 mL · 26.0 °C · Na2SO3 đã vào bình 97.4%
6. Ngừng thêm Na2SO3 và quan sát mẫu sau khi trộn — 23.5 s · 29.50 mL · 26.4 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.50 mL · 26.4 °C
8. So sánh sự mất màu brom với lượng sunfat tạo thành — 29.6 s · 29.50 mL · 26.4 °C
9. So sánh lượng Br2 còn lại với Na2SO4 tạo thành — 35.3 s · 29.50 mL · 26.4 °C

**Dự kiến** Dung dịch nước brom màu nâu cam bị mất màu hoàn toàn thành dung dịch trong suốt.

**Giải thích** Nước brom oxi hóa nhanh ion sunfit SO₃²⁻ thành sunfat SO₄²⁻ và bị khử về ion Br⁻ không màu.

## 205. C6H12O6 + Br2 + H2O · glucose_br2

Biến đổi khác · C6H12O6(aq) + Br2(aq) + H2O(l) -> C6H12O7(aq) + 2HBr(aq)

**Lượt chạy** 70.2 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận C6H12O6
- 19.10 s · Tiếp nhận Br2
- 19.38 s · Mốc 1 µmol · C6H12O7 tạo thành 0,00109 mmol
- 22.92 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Br2 trong bình 0,499 mmol · C6H12O7 tạo thành 0,501 mmol
- 62.13 s · Kết quả mô hình · Br2 trong bình <0,001 mmol · C6H12O7 tạo thành 1 mmol

1. Ghi trạng thái ban đầu của Br2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 4.53 mL — 8.9 s · 4.53 mL · 25.0 °C
3. Rót dung dịch C6H12O6 · 5.00 mL — 16.2 s · 9.53 mL · 25.0 °C
4. Theo dõi brom bị tiêu thụ khi glucose bị oxi hóa — 18.3 s · 9.53 mL · 24.9 °C
5. Rót dung dịch Br2 · 20.0 mL — 21.3 s · 29.01 mL · 25.0 °C · Br2 đã vào bình 97.4%
6. Ngừng thêm Br2 và quan sát mẫu sau khi trộn — 23.5 s · 29.53 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.53 mL · 25.0 °C
8. Theo dõi brom bị tiêu thụ khi glucose bị oxi hóa — 64.1 s · 29.53 mL · 25.0 °C
9. So sánh lượng Br2 còn lại với C6H12O7 tạo thành — 69.9 s · 29.53 mL · 25.0 °C

**Dự kiến** Dung dịch nước brom màu nâu cam nhạt dần rồi mất màu hoàn toàn thành trong suốt (phân biệt glucozơ với fructozơ!).

**Giải thích** Nhóm chức anđehit -CHO của glucozơ bị nước brom oxi hóa thành axit gluconic C₆H₁₂O₇ (Hóa 12 GDPT 2018).

## 206. Cl2 + NaOH · cl2_naoh

Biến đổi khác · Cl2(g) + 2NaOH(aq) -> NaCl(aq) + NaClO(aq) + H2O(l)

**Dạng ion** Cl2(g) + 2OH-(aq) -> Cl-(aq) + ClO-(aq) + H2O(l)

**Lượt chạy** 35.6 s · 25.0–25.6 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaOH
- 19.10 s · Tiếp nhận Cl2
- 19.25 s · Mốc 1 µmol · NaClO tạo thành 0,00102 mmol
- 20.87 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Cl2 trong bình 0,325 mmol · NaClO tạo thành 0,504 mmol
- 27.58 s · Kết quả mô hình · Cl2 trong bình <0,001 mmol · NaClO tạo thành 1 mmol

1. Ghi trạng thái ban đầu của Cl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.92 mL · 25.0 °C
3. Rót dung dịch NaOH · 2.00 mL — 16.2 s · 29.92 mL · 25.0 °C
4. Đối chiếu lượng khí trong bình kín với lượng hipoclorit — 18.3 s · 29.92 mL · 25.0 °C
5. Dẫn Cl2 · 24.5 mL — 21.3 s · 29.92 mL · 25.4 °C · Cl2 đã vào bình 97.4%
6. Đóng van, kiểm tra khí còn trong ống — 23.5 s · 29.92 mL · 25.6 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.92 mL · 25.6 °C
8. Đối chiếu lượng khí trong bình kín với lượng hipoclorit — 29.6 s · 29.92 mL · 25.6 °C
9. So sánh lượng Cl2 còn lại với NaClO tạo thành — 35.3 s · 29.92 mL · 25.6 °C

**Dự kiến** Khí clo màu vàng lục bị hấp thụ nhanh vào dung dịch NaOH, tạo dung dịch nước Javen ánh vàng nhạt có tính tẩy màu mạnh.

**Giải thích** Clo tự oxi hóa – khử trong dung dịch kiềm loãng ở nhiệt độ thường tạo hỗn hợp muối NaCl và NaClO (Hóa 10 GDPT 2018).

## 207. H2S + CuSO4 · h2s_cuso4

Kết tủa · H2S(g) + CuSO4(aq) -> CuS(s) + H2SO4(aq)

**Dạng ion** H2S(g) + Cu(2+)(aq) -> CuS(s) + 2H+(aq)

**Lượt chạy** 35.6 s · 25.0–25.6 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.10 s · Tiếp nhận H2S
- 19.13 s · Xuất hiện CuS · 0.00279 mg pha rắn

1. Đối chiếu nhãn và trạng thái của H2O, CuSO4, H2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.90 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 2.00 mL — 16.2 s · 29.90 mL · 25.0 °C
4. Theo dõi sự hình thành CuS (rắn) — 18.3 s · 29.90 mL · 25.0 °C
5. Dẫn H2S · 24.5 mL — 21.3 s · 29.90 mL · 25.4 °C · H2S đã vào bình 97.4% · CuS 72.7 mg
6. Đóng van, kiểm tra khí còn trong ống — 23.5 s · 29.90 mL · 25.6 °C · CuS 95.3 mg
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.90 mL · 25.6 °C · CuS 95.6 mg
8. Theo dõi sự hình thành CuS (rắn) — 29.6 s · 29.90 mL · 25.6 °C · CuS 95.6 mg
9. Kiểm tra mẫu sau khi ngừng cấp H2S · Theo dõi sự hình thành CuS (rắn) — 35.3 s · 29.90 mL · 25.6 °C · CuS 95.6 mg

**Dự kiến** Sục khí H₂S vào dung dịch CuSO₄ xanh lam lập tức xuất hiện kết tủa đen đặc CuS không tan trong axit mạnh.

**Giải thích** Tích số tan của CuS cực nhỏ (Ksp ≈ 10⁻³⁶), cho phép axit yếu H₂S đẩy được axit mạnh H₂SO₄.

## 208. H2S + Pb(NO3)2 · h2s_pbno32

Kết tủa · H2S(g) + Pb(NO3)2(aq) -> PbS(s) + 2HNO3(aq)

**Dạng ion** H2S(g) + Pb(2+)(aq) -> PbS(s) + 2H+(aq)

**Lượt chạy** 35.6 s · 25.0–25.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.10 s · Tiếp nhận H2S
- 19.12 s · Xuất hiện PbS · 0.00192 mg pha rắn

1. Đối chiếu nhãn và trạng thái của H2O, Pb(NO3)2, H2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 24.8 mL — 8.9 s · 24.80 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 29.80 mL · 25.0 °C
4. Theo dõi sự hình thành PbS (rắn) — 18.3 s · 29.80 mL · 25.0 °C
5. Dẫn H2S · 24.5 mL — 21.3 s · 29.80 mL · 25.4 °C · H2S đã vào bình 97.4% · PbS 190 mg
6. Đóng van, kiểm tra khí còn trong ống — 23.5 s · 29.80 mL · 25.5 °C · PbS 239 mg
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.80 mL · 25.5 °C · PbS 239 mg
8. Theo dõi sự hình thành PbS (rắn) — 29.6 s · 29.80 mL · 25.5 °C · PbS 239 mg
9. Kiểm tra mẫu sau khi ngừng cấp H2S · Theo dõi sự hình thành PbS (rắn) — 35.3 s · 29.80 mL · 25.4 °C · PbS 239 mg

**Dự kiến** Dung dịch Pb(NO₃)₂ trong suốt lập tức hóa đen kịt do tạo kết tủa PbS rất bền (phản ứng đặc trưng nhận biết H₂S).

**Giải thích** PbS có tích số tan rất nhỏ, được dùng làm thuốc thử nhạy nhận biết khí H₂S trong phòng thí nghiệm.

## 209. H2S + AgNO3 · h2s_agno3

Kết tủa · H2S(g) + 2AgNO3(aq) -> Ag2S(s) + 2HNO3(aq)

**Dạng ion** H2S(g) + 2Ag+(aq) -> Ag2S(s) + 2H+(aq)

**Lượt chạy** 35.6 s · 25.0–26.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.10 s · Tiếp nhận H2S
- 19.12 s · Xuất hiện Ag2S · 0.00199 mg pha rắn

1. Đối chiếu nhãn và trạng thái của H2O, AgNO3, H2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.60 mL — 8.9 s · 9.60 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 29.60 mL · 25.0 °C
4. Theo dõi sự hình thành Ag2S (rắn) — 18.3 s · 29.60 mL · 25.0 °C
5. Dẫn H2S · 24.5 mL — 21.3 s · 29.60 mL · 26.1 °C · H2S đã vào bình 97.4% · Ag2S 197 mg
6. Đóng van, kiểm tra khí còn trong ống — 23.5 s · 29.60 mL · 26.4 °C · Ag2S 248 mg
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.60 mL · 26.4 °C · Ag2S 248 mg
8. Theo dõi sự hình thành Ag2S (rắn) — 29.6 s · 29.60 mL · 26.4 °C · Ag2S 248 mg
9. Kiểm tra mẫu sau khi ngừng cấp H2S · Theo dõi sự hình thành Ag2S (rắn) — 35.3 s · 29.60 mL · 26.3 °C · Ag2S 248 mg

**Dự kiến** Sục H₂S qua dung dịch AgNO₃ tạo ngay kết tủa đen sẫm Ag₂S (cùng bản chất làm đen đồ trang sức bạc khi gặp khí H₂S).

**Giải thích** Ag₂S là một trong các muối sunfua khó tan nhất (Ksp ≈ 10⁻⁵⁰), hình thành ngay khi Ag⁺ gặp H₂S.

## 210. SO2 + Br2 + H2O · so2_br2

Biến đổi khác · SO2(g) + Br2(aq) + 2H2O(l) -> H2SO4(aq) + 2HBr(aq)

**Dạng ion** SO2(g) + Br2(aq) + 2H2O(l) -> SO4(2-)(aq) + 2Br-(aq) + 4H+(aq)

**Lượt chạy** 35.6 s · 25.0–26.7 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Br2
- 19.10 s · Tiếp nhận SO2
- 19.25 s · Mốc 1 µmol · H2SO4 tạo thành 0,00102 mmol
- 20.87 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Br2 trong bình 0,496 mmol · H2SO4 tạo thành 0,504 mmol
- 27.58 s · Kết quả mô hình · Br2 trong bình <0,001 mmol · H2SO4 tạo thành 1 mmol

1. Ghi trạng thái ban đầu của Br2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.60 mL — 8.9 s · 9.60 mL · 25.0 °C
3. Rót dung dịch Br2 · 20.0 mL — 16.2 s · 29.60 mL · 25.0 °C
4. Theo dõi sự nhạt màu brom khi khí tiếp xúc dung dịch — 18.3 s · 29.60 mL · 25.0 °C
5. Dẫn SO2 · 24.5 mL — 21.3 s · 29.60 mL · 26.2 °C · SO2 đã vào bình 97.4%
6. Đóng van, kiểm tra khí còn trong ống — 23.5 s · 29.60 mL · 26.7 °C
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.60 mL · 26.7 °C
8. Theo dõi sự nhạt màu brom khi khí tiếp xúc dung dịch — 29.6 s · 29.60 mL · 26.7 °C
9. So sánh lượng Br2 còn lại với H2SO4 tạo thành — 35.3 s · 29.60 mL · 26.7 °C

**Dự kiến** Sục khí SO₂ vào nước brom làm màu nâu cam biến mất rất nhanh, dung dịch trở nên trong suốt hoàn toàn.

**Giải thích** SO₂ thể hiện tính khử, bị nước brom oxi hóa từ S(+4) lên S(+6) trong H₂SO₄ (phân biệt SO₂ với CO₂!).

## 211. SO2 + KMnO4 + H2O · so2_kmno4

Biến đổi khác · 5SO2(g) + 2KMnO4(aq) + 2H2O(l) -> K2SO4(aq) + 2MnSO4(aq) + 2H2SO4(aq)

**Dạng ion** 5SO2(g) + 2MnO4-(aq) + 2H2O(l) -> 5SO4(2-)(aq) + 2Mn(2+)(aq) + 4H+(aq)

**Lượt chạy** 35.6 s · 25.0–36.5 °C.

- 4.47 s · Tiếp nhận KMnO4
- 11.78 s · Tiếp nhận SO2
- 11.92 s · Mốc 1 µmol · MnSO4 tạo thành 0,00123 mmol
- 13.65 s · Đạt ít nhất một nửa lượng theo tỉ lượng · KMnO4 trong bình 0,996 mmol · MnSO4 tạo thành 1 mmol
- 27.58 s · Kết quả mô hình · KMnO4 trong bình <0,001 mmol · MnSO4 tạo thành 2 mmol

1. Xác định màu của permanganat và môi trường phản ứng trong bài — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch KMnO4 · 29.7 mL — 8.9 s · 29.70 mL · 25.0 °C
3. Quan sát màu tím tại vùng tiếp xúc rồi đối chiếu với toàn mẫu — 10.9 s · 29.70 mL · 25.0 °C
4. Dẫn SO2 · 122 mL — 14.0 s · 29.70 mL · 32.4 °C · SO2 đã vào bình 97.4%
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 29.70 mL · 36.3 °C
6. Mẫu ở nhiệt độ thường. — 20.3 s · 29.70 mL · 36.4 °C
7. Theo dõi lượng thuốc tím còn lại và sự hình thành Mn(II) — 29.5 s · 29.70 mL · 36.2 °C
8. Kiểm tra lượng permanganat còn lại trước khi kết luận chất nào dư — 35.3 s · 29.70 mL · 36.1 °C

**Dự kiến** Dung dịch thuốc tím KMnO₄ màu tím đậm nhạt dần rồi mất màu hoàn toàn thành trong suốt khi sục khí SO₂.

**Giải thích** SO₂ khử mạnh ion MnO₄⁻ (+7, màu tím) về ion Mn²⁺ (+2, không màu) và bị oxi hóa lên SO₄²⁻.

## 212. SO2 + Ca(OH)2 · so2_caoh2

Kết tủa · SO2(g) + Ca(OH)2(aq) -> CaSO3(s) + H2O(l)

**Dạng ion** SO2(g) + Ca(2+)(aq) + 2OH-(aq) -> CaSO3(s) + H2O(l)

**Lượt chạy** 28.3 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận Ca(OH)2
- 11.78 s · Tiếp nhận SO2
- 11.82 s · Xuất hiện CaSO3 · 0.00274 mg pha rắn

1. Kiểm tra độ trong của dung dịch trước khi cấp khí — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch Ca(OH)2 · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Phân biệt bọt từ đầu ống với chất rắn phân tán — 10.9 s · 30.00 mL · 25.0 °C
4. Dẫn SO2 · 24.5 mL — 14.0 s · 30.00 mL · 25.0 °C · SO2 đã vào bình 97.4% · CaSO3 83.6 mg
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 30.00 mL · 25.0 °C · CaSO3 119 mg
6. Mẫu ở nhiệt độ thường. — 20.3 s · 30.00 mL · 25.0 °C · CaSO3 120 mg
7. Theo dõi sự hình thành CaSO3 (rắn) — 22.3 s · 30.00 mL · 25.0 °C · CaSO3 120 mg
8. Dừng cấp khí rồi quan sát độ đục. Không giả định có khí dư — 28.0 s · 30.00 mL · 25.0 °C · CaSO3 120 mg

**Dự kiến** Sục khí SO₂ vào nước vôi trong Ca(OH)₂ làm dung dịch đục trắng như sữa do tạo kết tủa CaSO₃.

**Giải thích** SO₂ là oxit axit tác dụng với bazơ Ca(OH)₂ tạo muối sunfit không tan CaSO₃ (giống CO₂ nhưng khác ở tính khử với Br₂/KMnO₄).

## 213. CO2 + Ba(OH)2 · co2_baoh2

Kết tủa · CO2(g) + Ba(OH)2(aq) -> BaCO3(s) + H2O(l)

**Dạng ion** CO2(g) + Ba(2+)(aq) + 2OH-(aq) -> BaCO3(s) + H2O(l)

**Lượt chạy** 35.6 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(OH)2
- 19.10 s · Tiếp nhận CO2
- 19.12 s · Xuất hiện BaCO3 · 0.00120 mg pha rắn

1. Kiểm tra độ trong của dung dịch trước khi cấp khí — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.8 mL — 8.9 s · 19.80 mL · 25.0 °C
3. Rót dung dịch Ba(OH)2 · 10.0 mL — 16.2 s · 29.80 mL · 25.0 °C
4. Phân biệt bọt từ đầu ống với chất rắn phân tán — 18.3 s · 29.80 mL · 25.0 °C
5. Dẫn CO2 · 24.5 mL — 21.3 s · 29.80 mL · 25.0 °C · CO2 đã vào bình 97.4% · BaCO3 144 mg
6. Đóng van, kiểm tra khí còn trong ống — 23.5 s · 29.80 mL · 25.0 °C · BaCO3 196 mg
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.80 mL · 25.0 °C · BaCO3 197 mg
8. Theo dõi sự hình thành BaCO3 (rắn) — 29.6 s · 29.80 mL · 25.0 °C · BaCO3 197 mg
9. Dừng cấp khí rồi quan sát độ đục. Không giả định có khí dư — 35.3 s · 29.80 mL · 25.0 °C · BaCO3 197 mg

**Dự kiến** Sục khí CO₂ vào dung dịch nước barit Ba(OH)₂ tạo kết tủa trắng mịn dày đặc BaCO₃.

**Giải thích** Oxit axit CO₂ phản ứng với dung dịch Ba(OH)₂ tạo muối bari cacbonat kết tủa trắng.

## 214. H2 + O2 · h2_o2_pop_test

Cháy sáng · 2H2(g) + O2(g) -> 2H2O(g)

**Lượt chạy** 28.8 s · 25.0–39.5 °C.

- 4.47 s · Tiếp nhận H2
- 11.78 s · Tiếp nhận O2
- 20.28 s · Mốc 1 µmol · H2O tạo thành 0,0667 mmol
- 20.53 s · Đạt ít nhất một nửa lượng theo tỉ lượng · H2 trong bình 0,933 mmol · H2O tạo thành 1,07 mmol
- 20.77 s · Kết quả mô hình · H2 trong bình 0 mmol · H2O tạo thành 2 mmol

1. Quan sát từ ngoài buồng phản ứng ảo, xác định chất cháy và chất oxi hóa — 1.5 s · Bình nhận chưa có mẫu
2. Dẫn H2 · 48.9 mL — 8.9 s · 25.0 °C
3. Xác định vị trí mồi và vùng vật liệu chưa phản ứng — 10.9 s · 25.0 °C
4. Dẫn O2 · 24.5 mL — 14.0 s · 25.0 °C · O2 đã vào bình 97.4%
5. Đóng van, kiểm tra khí còn trong ống — 16.2 s · 25.0 °C
6. Mẫu ở nhiệt độ thường. Cần tia lửa hoặc que đóm/bật lửa mồi cháy hỗn hợp khí H₂ và O₂ (thử độ tinh khiết H₂ hoặc đốt bọt xà phòng H₂). Đưa nguồn mồi vào mẫu. — 20.3 s · 25.0 °C
7. Theo dõi lượng hiđro và hơi nước trong buồng ảo — 22.8 s · 39.4 °C
8. Quan sát sản phẩm sau khi tín hiệu cháy ngừng · Theo dõi lượng hiđro và hơi nước trong buồng ảo — 28.5 s · 38.9 °C

**Dự kiến** Có thể thấy ánh chớp ngắn và nghe tiếng pốc. Trên kính nguội có thể đọng giọt nước, không có muội đen.

**Giải thích** Phản ứng tỏa nhiệt lớn (-483.6 kJ/mol) tạo hơi nước tinh khiết ngưng tụ ngay trên thành bình nguội.

## 215. Li + O2 · li_o2_crimson_burn

Cháy sáng · 4Li(s) + O2(g) -> 2Li2O(s)

**Lượt chạy** 29.2 s · 25.0–60.8 °C.

- 5.52 s · Tiếp nhận Li
- 10.43 s · Tiếp nhận O2
- 18.93 s · Xuất hiện Li2O · 0.453 mg pha rắn

1. Quan sát từ ngoài buồng phản ứng ảo, xác định chất cháy và chất oxi hóa — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn Li · 0.0278 g — 7.4 s · 25.0 °C
3. Xác định vị trí mồi và vùng vật liệu chưa phản ứng — 9.6 s · 25.0 °C · Li 27.8 mg
4. Dẫn O2 · 24.5 mL — 12.6 s · 25.0 °C · O2 đã vào bình 97.4% · Li 27.8 mg
5. Đóng van, kiểm tra khí còn trong ống — 14.8 s · 25.0 °C · Li 27.8 mg
6. Mẫu ở nhiệt độ thường. Cần đốt mồi kim loại liti trong oxi/không khí. Đưa nguồn mồi vào mẫu. — 18.9 s · 25.0 °C · Li 27.8 mg
7. Theo dõi sự hình thành Li2O (rắn) — 22.9 s · 60.5 °C · Li2O 59.8 mg
8. Quan sát sản phẩm sau khi tín hiệu cháy ngừng · Theo dõi sự hình thành Li2O (rắn) — 28.9 s · 59.3 °C · Li2O 59.8 mg

**Dự kiến** Kim loại Liti cháy rực với ngọn lửa màu đỏ son chói lọi (vạch phổ 670.8 nm) và khói trắng mịn của Li₂O.

**Giải thích** Nguyên tử Li bị kích thích nhiệt phát xạ mạnh vạch cộng hưởng đỏ son ở 670.8 nm khi tạo oxit Li₂O.

## 216. Be + HCl · be_hcl_passivated

Tạo khí / khói · Be(s) + 2HCl(aq) -> BeCl2(aq) + H2(g)

**Dạng ion** Be(s) + 2H+(aq) -> Be2+(aq) + H2(g)

**Lượt chạy** 83.3 s · 25.0–27.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HCl
- 19.00 s · Tiếp nhận Be
- 20.80 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HCl · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Be — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn Be · 0.00901 g — 21.3 s · 29.96 mL · 25.2 °C · Be đã vào bình 95.5% · Be 7.90 mg · H2 tự do đã sinh ≈ 0.0777 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.96 mL · 25.9 °C · Be 5.62 mg · H2 tự do đã sinh ≈ 0.376 mmol
7. Mẫu ở nhiệt độ thường. Dung dịch HCl loãng; độ trễ phụ thuộc trạng thái màng oxit BeO. — 27.3 s · 29.96 mL · 26.7 °C · Be 2.57 mg · H2 tự do đã sinh ≈ 0.715 mmol
8. Theo dõi sự hình thành H2 (khí) — 77.1 s · 29.96 mL · 27.1 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 83.0 s · 29.96 mL · 27.1 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Ban đầu mảnh beri có thể ít biến đổi do lớp màng oxit BeO rất bền; sau khi axit hòa tan màng, bọt khí H₂ mịn bắt đầu sủi đều quanh bề mặt kim loại.

**Giải thích** Màng oxit BeO mỏng bảo vệ bề mặt kim loại giống Al₂O₃; khi bị HCl hòa tan, Be khử H⁺ sinh H₂ (lưu ý muối Beri rất độc).

## 217. Be + NaOH + H2O · be_naoh_amphoteric

Tạo khí / khói · Be(s) + 2NaOH(aq) + 2H2O(l) -> Na2Be(OH)4(aq) + H2(g)

**Dạng ion** Be(s) + 2OH-(aq) + 2H2O(l) -> Be(OH)4(2-)(aq) + H2(g)

**Lượt chạy** 88.6 s · 25.0–27.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaOH
- 19.00 s · Tiếp nhận Be
- 20.50 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.92 mL · 25.0 °C
3. Rót dung dịch NaOH · 2.00 mL — 16.2 s · 29.92 mL · 25.0 °C
4. Theo dõi khí ở bề mặt Be — 18.3 s · 29.92 mL · 25.0 °C
5. Chuyển chất rắn Be · 0.00901 g — 21.3 s · 29.92 mL · 25.2 °C · Be đã vào bình 95.5% · Be 7.67 mg · H2 tự do đã sinh ≈ 0.103 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.92 mL · 25.8 °C · Be 5.68 mg · H2 tự do đã sinh ≈ 0.370 mmol
7. Mẫu ở nhiệt độ thường. Tính lưỡng tính đặc trưng giống Nhôm (quan hệ đường chéo Be–Al). — 27.3 s · 29.92 mL · 26.4 °C · Be 2.81 mg · H2 tự do đã sinh ≈ 0.688 mmol
8. Theo dõi sự hình thành H2 (khí) — 82.4 s · 29.92 mL · 26.9 °C · H2 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 88.3 s · 29.92 mL · 26.8 °C · H2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Khác với Mg và Ca, mảnh Beri tan được trong dung dịch kiềm mạnh NaOH kèm bọt khí H₂ nhỏ nổi đều (tính lưỡng tính đường chéo giống Al).

**Giải thích** Beri có bán kính ion rất nhỏ và mật độ điện tích lớn nên tạo phức hiđroxo tan [Be(OH)₄]²⁻ trong kiềm.

## 218. BeCl2 + NaOH · becl2_naoh_gel

Kết tủa · BeCl2(aq) + 2NaOH(aq) -> Be(OH)2(s) + 2NaCl(aq)

**Dạng ion** Be2+(aq) + 2OH-(aq) -> Be(OH)2(s)

**Lượt chạy** 53.4 s · 25.0–25.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BeCl2
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Be(OH)2 · 0.0205 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 3.21 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Kiểm tra trước khi cấp phần còn lại** · Rắn trong mẫu sau mỗi giọt 0,5 giây mô phỏng.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Rắn (mg) |
|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.483 |
| 2 | 19.75 | 0.10 | 1.26 |
| 3 | 20.35 | 0.15 | 2.19 |
| 4 | 20.95 | 0.20 | 3.21 |

1. Phân biệt bài tạo hiđroxit với bài cho dư kiềm — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.82 mL · 25.0 °C
3. Rót dung dịch BeCl2 · 5.00 mL — 16.2 s · 27.82 mL · 25.0 °C
4. Theo dõi phần keo đầu tiên khi thuốc thử tiếp xúc muối — 18.3 s · 27.82 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.97 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 2.09 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.02 mL · 25.0 °C · Pha rắn 4.30 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 28.02 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.77 mL · 25.2 °C · NaOH đã vào bình 97.4% · Pha rắn 28.0 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 25.2 °C · Pha rắn 41.9 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.82 mL · 25.2 °C · Pha rắn 43.0 mg
11. Theo dõi sự hình thành Be(OH)2 (rắn) — 47.1 s · 29.82 mL · 25.2 °C · Pha rắn 43.0 mg
12. Ghi phần rắn cuối. Không suy ra keo đã tan khi chưa cấp đủ thuốc thử — 53.1 s · 29.82 mL · 25.2 °C · Pha rắn 43.0 mg

**Dự kiến** Xuất hiện kết tủa keo trắng bán trong suốt Be(OH)₂ dạng đám mây mềm giống Al(OH)₃ (tan lại nếu nhỏ dư NaOH).

**Giải thích** Be(OH)₂ ít tan trong nước trung tính nhưng có tính lưỡng tính rõ rệt.

## 219. H3BO3 + CH3OH · boron_methanol_green_flame

Biến đổi khác · H3BO3(s) + 3CH3OH(l) -> B(OCH3)3(l) + 3H2O(l)

**Lượt chạy** 31.4 s · 25.0–56.1 °C.

- 4.37 s · Tiếp nhận H3BO3
- 4.37 s · H3BO3 trong bình 0,0357 mmol (2,21 mg rắn)
- 11.58 s · Tiếp nhận CH3OH
- 20.08 s · Mốc 1 µmol · B(OCH3)3 tạo thành 0,00446 mmol
- 21.85 s · Đạt ít nhất một nửa lượng theo tỉ lượng · H3BO3 trong bình 0,498 mmol (30,8 mg rắn) · B(OCH3)3 tạo thành 0,502 mmol
- 23.35 s · Kết quả mô hình · H3BO3 trong bình 0 mmol (0 mg rắn) · B(OCH3)3 tạo thành 1 mmol

1. Ghi trạng thái ban đầu của H3BO3 — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn H3BO3 · 0.0618 g — 8.6 s · 25.0 °C
3. Phân biệt lượng este trong mô hình với màu phát xạ minh họa — 10.7 s · 25.0 °C · H3BO3 61.8 mg
4. Rót dung dịch CH3OH · 4.81 mL — 13.8 s · 4.68 mL · 25.0 °C · CH3OH đã vào bình 97.4% · H3BO3 61.8 mg
5. Ngừng thêm CH3OH và quan sát mẫu sau khi trộn — 16.0 s · 4.81 mL · 25.0 °C · H3BO3 61.8 mg
6. Gia nhiệt ảo đến 55 °C. Đun ấm hoặc châm lửa hỗn hợp H₃BO₃ + CH₃OH tạo hơi trimetyl borat cháy màu xanh lục ngọc bích rực rỡ. — 20.1 s · 4.81 mL · 56.1 °C · H3BO3 61.8 mg
7. Phân biệt lượng este trong mô hình với màu phát xạ minh họa — 25.3 s · 4.81 mL · 55.7 °C
8. So sánh lượng H3BO3 còn lại với B(OCH3)3 tạo thành — 31.1 s · 4.81 mL · 54.5 °C

**Dự kiến** Toàn bộ mặt thoáng bùng lên ngọn lửa xanh lục ngọc lục bảo (546 nm) trong vắt, uốn lượn mềm mại và không hề có khói muội đen — dấu hiệu nhận biết kinh điển của nguyên tố Bo!

**Giải thích** Hơi trimetyl borat B(OCH₃)₃ cháy sinh gốc kích thích BO₂* phát xạ mạnh trong vùng lục 518–548 nm.

## 220. C12H22O11 · carbon_snake_sucrose

Tạo khí / khói · C12H22O11(s) -> 12C(s) + 11H2O(g)

**Lượt chạy** 74.6 s · 25.0–35.3 °C.

- 4.47 s · Tiếp nhận H2SO4 (conc)
- 11.68 s · Tiếp nhận C12H22O11
- 14.07 s · Xuất hiện C · 0.475 mg pha rắn

1. Phân biệt khí đầu vào với khí sản phẩm H2O trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2SO4 (conc) · 0.533 mL — 8.9 s · 0.53 mL · 25.0 °C
3. Theo dõi sự hình thành C (rắn), H2O (khí) — 10.9 s · 0.53 mL · 25.0 °C
4. Chuyển chất rắn C12H22O11 · 0.342 g — 14.0 s · 0.53 mL · 25.0 °C · C12H22O11 đã vào bình 96.4% · C12H22O11 330 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 16.0 s · 0.53 mL · 28.6 °C · C12H22O11 233 mg · C 45.8 mg
6. Mẫu ở nhiệt độ thường. Xác nhận xúc tác H2SO4 (conc). H₂SO₄ đặc hút nước mãnh liệt từ đường saccarozơ (thực hiện trong tủ hút). — 20.1 s · 0.53 mL · 32.7 °C · C12H22O11 104 mg · C 100 mg
7. Theo dõi sự hình thành C (rắn), H2O (khí) — 68.6 s · 0.56 mL · 33.9 °C · C 144 mg
8. Đối chiếu thời điểm sinh H2O với thời điểm nguồn khí giảm — 74.3 s · 0.56 mL · 33.6 °C · C 144 mg

**Dự kiến** Đường trắng hóa vàng rơm → hổ phách → đen kịt sau ~2–3 giây cảm ứng, rồi sôi bốc hơi nước nóng nghi ngút và đùn vọt lên cột than đen xốp ("Rắn Carbon") cao quá miệng cốc!

**Giải thích** H₂SO₄ đặc rút nước cực mạnh, tỏa nhiệt lớn làm hơi nước và khí CO₂/SO₂ phụ thổi phồng khối cacbon thành cột xốp cứng.

## 221. C + O2 · c_o2_ember_burn

Cháy sáng · C(s) + O2(g) -> CO2(g)

**Lượt chạy** 32.5 s · 25.0–36.7 °C.

- 4.37 s · Tiếp nhận C
- 11.58 s · Tiếp nhận O2
- 20.08 s · Bắt đầu sinh khí CO2

1. Quan sát từ ngoài buồng phản ứng ảo, xác định chất cháy và chất oxi hóa — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn C · 0.0120 g — 8.6 s · 25.0 °C
3. Xác định vị trí mồi và vùng vật liệu chưa phản ứng — 10.7 s · 25.0 °C · C 12.0 mg
4. Dẫn O2 · 24.5 mL — 13.8 s · 25.0 °C · O2 đã vào bình 97.4% · C 12.0 mg
5. Đóng van, kiểm tra khí còn trong ống — 16.0 s · 25.0 °C · C 12.0 mg
6. Mẫu ở nhiệt độ thường. Đốt nóng đỏ mẩu than rồi đưa vào khí O₂ tinh khiết. Đưa nguồn mồi vào mẫu. — 20.1 s · 25.0 °C · C 12.0 mg
7. Theo dõi sự hình thành CO2 (khí) — 26.3 s · 36.6 °C · CO2 tự do đã sinh ≈ 1.00 mmol
8. Quan sát sản phẩm sau khi tín hiệu cháy ngừng · Theo dõi sự hình thành CO2 (khí) — 32.2 s · 36.2 °C · CO2 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Mẩu than đỏ rực ở bề mặt và tiêu hao dần. Khí CO₂ không màu.

**Giải thích** Nồng độ O₂ cao tăng mạnh tốc độ oxi hóa bề mặt cacbon, tỏa -393.5 kJ/mol.

## 222. Luminol · Phát quang hóa học · luminol_chemiluminescence

Phát quang · C8H7N3O2(aq) + 2H2O2(aq) + 2OH-(aq) -> C8H5NO4(2-)(aq) + N2(g) + 4H2O(l) + hν (425 nm)

**Lượt chạy** 42.8 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Luminol
- 19.15 s · Tiếp nhận H2O2
- 25.25 s · Bắt đầu phát sáng xanh trong mô phỏng
- 25.52 s · Ánh sáng vượt 80% thang hiển thị
- 34.67 s · Ánh sáng đã tắt theo ngưỡng hiển thị

1. Ghi nền tối trước khi phát sáng — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 59.0 mL — 8.9 s · 58.99 mL · 25.0 °C
3. Rót dung dịch Luminol · 1.00 mL — 16.2 s · 59.99 mL · 25.0 °C
4. Theo dõi tín hiệu xanh sau khi các thành phần gặp nhau — 18.3 s · 59.99 mL · 25.0 °C
5. Nhỏ bằng pipet H2O2 · 0.00204 mL — 19.0 s · 59.99 mL · 25.0 °C · H2O2 đã vào bình 0.0%
6. Ngừng thêm H2O2 và quan sát mẫu sau khi trộn — 21.2 s · 59.99 mL · 25.0 °C
7. Mẫu ở nhiệt độ thường. Môi trường kiềm nhẹ + vết xúc tác ion Fe/Cu; phát quang lạnh không tỏa nhiệt mạnh. Quan sát ánh sáng xanh trong dung dịch. — 25.2 s · 59.99 mL · 25.0 °C
8. Theo dõi ánh sáng xanh xuất hiện và tắt dần — 36.7 s · 59.99 mL · 25.0 °C
9. So sánh lúc sáng nhất với lúc tắt. Cường độ chỉ minh họa — 42.5 s · 59.99 mL · 25.0 °C

**Dự kiến** Dung dịch lập tức bừng phát ánh sáng xanh lam neon lạnh rực rỡ (425 nm) lan tỏa theo xoáy trộn và dịu dần theo thời gian, mô phỏng riêng phần phát sáng.

**Giải thích** Trạng thái kích thích của ion 3-aminophtalat giải phóng năng lượng trực tiếp dưới dạng photon xanh lam 425 nm thay vì nhiệt.

## 223. H2O2 · elephant_toothpaste_3d

Tạo khí / khói · 2H2O2(aq) -> 2H2O(l) + O2(g)

**Lượt chạy** 44.0 s · 25.0–33.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận H2O2
- 19.10 s · Tiếp nhận SDS
- 26.47 s · Tiếp nhận KI
- 26.47 s · Bắt đầu sinh khí O2

1. Kiểm tra khoảng trống của bình ảo trước khi phản ứng sinh khí — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.7 mL — 8.9 s · 26.66 mL · 25.0 °C
3. Rót dung dịch H2O2 · 1.43 mL — 16.2 s · 28.09 mL · 25.0 °C
4. Rót dung dịch SDS · 1.71 mL — 23.5 s · 29.80 mL · 25.0 °C
5. Ghi lúc xúc tác tiếp xúc với dung dịch — 25.6 s · 29.80 mL · 25.0 °C
6. Nhỏ bằng pipet KI · 0.0200 mL — 26.3 s · 29.80 mL · 25.0 °C · KI đã vào bình 0.0%
7. Ngừng thêm KI và quan sát mẫu sau khi trộn — 28.5 s · 29.82 mL · 27.1 °C · O2 tự do đã sinh ≈ 1.79 mmol
8. Mẫu ở nhiệt độ thường. Xác nhận xúc tác KI. Ion I⁻ xúc tác phân hủy H₂O₂ cực nhanh; chất hoạt động bề mặt SDS giữ khí O₂ thành cột bọt lớn nóng ấm. — 32.5 s · 29.82 mL · 29.9 °C · O2 tự do đã sinh ≈ 4.11 mmol
9. Theo dõi sự hình thành O2 (khí) — 37.8 s · 29.82 mL · 33.3 °C · O2 tự do đã sinh ≈ 7.00 mmol
10. Phân biệt khí sinh ra với thể tích bọt. Xúc tác không phải khí sản phẩm — 43.7 s · 29.82 mL · 33.2 °C · O2 tự do đã sinh ≈ 7.00 mmol

**Dự kiến** Cột bọt dày mịn màu kem-vàng nhạt (vết I₂) phun trào mạnh vượt khỏi miệng bình kèm làn hơi nước ấm bốc nghi ngút!

**Giải thích** Xúc tác I⁻ phân hủy H₂O₂ tỏa -196.2 kJ/mol, khí O₂ thoát ồ ạt bị bẫy trong màng xà phòng SDS.

## 224. F2 + H2O · f2_water_hypergolic

Tạo khí / khói · 2F2(g) + 2H2O(l) -> 4HF(aq) + O2(g)

**Lượt chạy** 32.0 s · 25.0–45.3 °C.

- 4.52 s · Tiếp nhận H2O
- 9.43 s · Tiếp nhận F2
- 9.43 s · Bắt đầu sinh khí O2

1. Phân biệt khí đầu vào với khí sản phẩm O2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Nhỏ bằng pipet H2O · 0.0360 mL — 6.4 s · 0.04 mL · 25.0 °C
3. Theo dõi sự hình thành O2 (khí) — 8.6 s · 0.04 mL · 25.0 °C
4. Dẫn F2 · 48.9 mL — 11.6 s · 0.04 mL · 39.6 °C · F2 đã vào bình 97.4% · O2 tự do đã sinh ≈ 0.696 mmol
5. Đóng van, kiểm tra khí còn trong ống — 13.8 s · 0.04 mL · 45.2 °C · O2 tự do đã sinh ≈ 0.973 mmol
6. Mẫu ở nhiệt độ thường. Khí F₂ oxi hóa nước mãnh liệt ngay ở nhiệt độ phòng — phản ứng cực kỳ nguy hiểm chỉ mô phỏng an toàn. — 17.9 s · 0.04 mL · 45.0 °C · O2 tự do đã sinh ≈ 0.981 mmol
7. Theo dõi sự hình thành O2 (khí) — 25.7 s · 0.04 mL · 44.2 °C · O2 tự do đã sinh ≈ 0.981 mmol
8. Đối chiếu thời điểm sinh O2 với thời điểm nguồn khí giảm — 31.7 s · 0.04 mL · 43.6 °C · O2 tự do đã sinh ≈ 0.981 mmol

**Dự kiến** Ngay khi dòng khí Flo (F₂) chạm mặt nước, tia lửa cam-trắng lóe bùng lên ("nước bốc cháy"), sủi bọt khí O₂ dữ dội và tỏa làn sương trắng HF cay nồng ăn mòn mờ thành thủy tinh!

**Giải thích** Flo có độ âm điện lớn nhất (3.98), mạnh hơn cả O₂ nên cướp electron trực tiếp từ nguyên tử O trong H₂O.

## 225. SiO2 + HF · hf_glass_etching

Tạo khí / khói · SiO2(s) + 4HF(aq) -> SiF4(g) + 2H2O(l)

**Lượt chạy** 50.0 s · 25.0–25.6 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận HF
- 18.98 s · Tiếp nhận SiO2
- 18.98 s · Bắt đầu sinh khí SiF4

1. Phân biệt khí đầu vào với khí sản phẩm SiF4 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 28.0 mL — 8.9 s · 27.96 mL · 25.0 °C
3. Rót dung dịch HF · 2.00 mL — 16.2 s · 29.96 mL · 25.0 °C
4. Theo dõi sự hình thành SiF4 (khí) — 18.3 s · 29.96 mL · 25.0 °C
5. Chuyển chất rắn SiO2 · 0.0601 g — 21.3 s · 29.96 mL · 25.1 °C · SiO2 đã vào bình 96.4% · SiO2 45.8 mg · SiF4 tự do đã sinh ≈ 0.202 mmol
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.96 mL · 25.3 °C · SiO2 31.4 mg · SiF4 tự do đã sinh ≈ 0.477 mmol
7. Mẫu ở nhiệt độ thường. Phản ứng đặc trưng dùng khắc mờ thủy tinh; thực tế phải chứa HF trong bình nhựa PTFE/PE. — 27.4 s · 29.96 mL · 25.5 °C · SiO2 13.6 mg · SiF4 tự do đã sinh ≈ 0.774 mmol
8. Theo dõi sự hình thành SiF4 (khí) — 43.9 s · 29.95 mL · 25.6 °C · SiF4 tự do đã sinh ≈ 1.00 mmol
9. Đối chiếu thời điểm sinh SiF4 với thời điểm nguồn khí giảm — 49.7 s · 29.95 mL · 25.6 °C · SiF4 tự do đã sinh ≈ 1.00 mmol

**Dự kiến** Bột cát thạch anh SiO₂ tan dần, thành bình thủy tinh chuyển mờ nhám đục vĩnh viễn kèm sương trắng khí SiF₄ bốc lên.

**Giải thích** Liên kết Si–F cực bền giúp axit yếu HF phá vỡ mạng tinh thể SiO₂ mà ngay cả HCl/H₂SO₄ đặc cũng không làm được.

## 226. Fe(SCN)3 + NaF · fescn3_naf_bleach

Biến đổi khác · Fe(SCN)3(aq) + 6NaF(aq) -> Na3[FeF6](aq) + 3NaSCN(aq)

**Dạng ion** Fe(SCN)3(aq) + 6F-(aq) -> FeF6(3-)(aq) + 3SCN-(aq)

**Lượt chạy** 28.3 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận Fe(SCN)3
- 11.78 s · Tiếp nhận NaF
- 11.93 s · Mốc 1 µmol · Na3[FeF6] tạo thành 0,00114 mmol
- 13.50 s · Đạt ít nhất một nửa lượng theo tỉ lượng · Fe(SCN)3 trong bình 0,494 mmol · Na3[FeF6] tạo thành 0,506 mmol
- 20.27 s · Kết quả mô hình · Fe(SCN)3 trong bình <0,001 mmol · Na3[FeF6] tạo thành 1 mmol

1. Đối chiếu màu mẫu ban đầu dưới cùng nguồn sáng — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch Fe(SCN)3 · 21.3 mL — 8.9 s · 21.27 mL · 25.0 °C
3. Quan sát sự thay đổi màu khi cân bằng tạo phức dịch chuyển — 10.9 s · 21.27 mL · 25.0 °C
4. Rót dung dịch NaF · 8.55 mL — 14.0 s · 29.61 mL · 25.2 °C · NaF đã vào bình 97.4%
5. Ngừng thêm NaF và quan sát mẫu sau khi trộn — 16.2 s · 29.83 mL · 25.3 °C
6. Mẫu ở nhiệt độ thường. — 20.3 s · 29.83 mL · 25.3 °C
7. Theo dõi sự nhạt màu đỏ khi phối tử thay đổi — 22.3 s · 29.83 mL · 25.3 °C
8. Phân biệt sự thay đổi nồng độ phức với hiện tượng pha loãng — 28.0 s · 29.83 mL · 25.3 °C

**Dự kiến** Dung dịch phức sắt(III) thioxianat màu đỏ máu đậm lập tức mất màu hoàn toàn, trở lại trong suốt như nước khi nhỏ NaF!

**Giải thích** Ion F⁻ tạo phức bát diện không màu [FeF₆]³⁻ bền hơn nhiều so với phức đỏ [Fe(SCN)]²⁺.

## 227. Na + Cl2 · na_cl2_synthesis

Biến đổi khác · 2Na(s) + Cl2(g) -> 2NaCl(s)

**Lượt chạy** 30.0 s · 25.0–119.7 °C.

- 5.52 s · Tiếp nhận Na
- 10.43 s · Tiếp nhận Cl2
- 20.25 s · Xuất hiện NaCl · 1.15 mg pha rắn

1. Đối chiếu nhãn và trạng thái của Na, Cl2 — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn Na · 0.0460 g — 7.4 s · 25.0 °C
3. Theo dõi sự hình thành NaCl (rắn) — 9.6 s · 25.0 °C · Na 46.0 mg
4. Dẫn Cl2 · 24.5 mL — 12.6 s · 25.0 °C · Cl2 đã vào bình 97.4% · Na 46.0 mg
5. Đóng van, kiểm tra khí còn trong ống — 14.8 s · 25.0 °C · Na 46.0 mg
6. Gia nhiệt ảo đến 95 °C. Đun nóng chảy mẩu Na rồi đưa vào bình khí Cl₂ màu vàng lục. — 20.2 s · 94.0 °C · Na 46.0 mg
7. Theo dõi sự hình thành NaCl (rắn) — 23.7 s · 118.8 °C · NaCl 117 mg
8. Kiểm tra mẫu sau khi ngừng cấp Cl2 · Theo dõi sự hình thành NaCl (rắn) — 29.7 s · 115.8 °C · NaCl 117 mg

**Dự kiến** Mẩu Natri nóng chảy bùng cháy dữ dội với ánh sáng vàng cam 589 nm chói lọi, màu vàng lục của khí Cl₂ biến mất nhường chỗ cho đám khói trắng dày đặc của tinh thể muối ăn NaCl!

**Giải thích** Phản ứng tổng hợp ion cực mạnh (-822.4 kJ/mol) tạo mạng tinh thể NaCl bền vững và kích thích vạch D natri 589 nm.

## 228. Mg + CO2 · mg_co2_dry_ice_burn

Cháy sáng · 2Mg(s) + CO2(g) -> 2MgO(s) + C(s)

**Lượt chạy** 29.8 s · 25.0–49.2 °C.

- 4.72 s · Tiếp nhận Mg
- 11.23 s · Tiếp nhận CO2
- 19.73 s · Xuất hiện C · 0.772 mg pha rắn

1. Quan sát từ ngoài buồng phản ứng ảo, xác định chất cháy và chất oxi hóa — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn Mg · 0.0486 g — 8.4 s · 25.0 °C
3. Xác định vị trí mồi và vùng vật liệu chưa phản ứng — 10.4 s · 25.0 °C · Mg 48.6 mg
4. Dẫn CO2 · 24.5 mL — 13.4 s · 25.0 °C · CO2 đã vào bình 97.4% · Mg 48.6 mg
5. Đóng van, kiểm tra khí còn trong ống — 15.6 s · 25.0 °C · Mg 48.6 mg
6. Mẫu ở nhiệt độ thường. Châm cháy dải Mg trước khi đưa vào khí CO₂ / hốc đá khô; chứng minh không được dùng bình CO₂ dập đám cháy Mg! Đưa nguồn mồi vào mẫu. — 19.7 s · 25.0 °C · Mg 48.6 mg
7. Theo dõi sự hình thành MgO (rắn), C (rắn) — 23.7 s · 49.0 °C · MgO 80.6 mg · C 12.0 mg
8. Quan sát sản phẩm sau khi tín hiệu cháy ngừng · Theo dõi sự hình thành MgO (rắn), C (rắn) — 29.5 s · 48.3 °C · MgO 80.6 mg · C 12.0 mg

**Dự kiến** Thay vì tắt lịm, dải Mg đang cháy tiếp tục bùng lóe sáng trắng chói dữ dội ngay bên trong CO₂/đá khô, để lại hỗn hợp tro trắng MgO lốm đốm muội than đen kịt C!

**Giải thích** Magie có ái lực với oxi lớn hơn cacbon nên trực tiếp khử CO₂ thành cacbon đơn chất đen.

## 229. Fe2O3 + Al · al_fe2o3_thermite

Cháy sáng · Fe2O3(s) + 2Al(s) -> Al2O3(s) + 2Fe(s)

**Lượt chạy** 29.8 s · 25.0–50.5 °C.

- 4.37 s · Tiếp nhận Fe2O3
- 12.03 s · Tiếp nhận Al
- 19.33 s · Xuất hiện Fe · 1.48 mg pha rắn

1. Quan sát từ ngoài buồng phản ứng ảo, xác định chất cháy và chất oxi hóa — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn Fe2O3 · 0.160 g — 8.6 s · 25.0 °C
3. Xác định vị trí mồi và vùng vật liệu chưa phản ứng — 10.7 s · 25.0 °C · Fe2O3 160 mg
4. Chuyển chất rắn Al · 0.0540 g — 13.0 s · 25.0 °C · Al đã vào bình 50.0% · Fe2O3 160 mg · Al 27.0 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 15.2 s · 25.0 °C · Fe2O3 160 mg · Al 54.0 mg
6. Mẫu ở nhiệt độ thường. Cần năng lượng hoạt hóa rất cao (dây mồi Mg hoặc đốt nhiệt độ cao) để khởi phát phản ứng nhiệt nhôm. Đưa nguồn mồi vào mẫu. — 19.3 s · 25.0 °C · Fe2O3 160 mg · Al 54.0 mg
7. Theo dõi sự hình thành Al2O3 (rắn), Fe (rắn) — 23.6 s · 50.2 °C · Al2O3 102 mg · Fe 112 mg
8. Quan sát sản phẩm sau khi tín hiệu cháy ngừng · Theo dõi sự hình thành Al2O3 (rắn), Fe (rắn) — 29.5 s · 49.4 °C · Al2O3 102 mg · Fe 112 mg

**Dự kiến** Hỗn hợp bột Al + Fe₂O₃ bùng nổ ánh sáng vàng-trắng chói lòa (~2500 °C), phun vòi mưa tia lửa sáng rực và tạo khối sắt nóng chảy trắng-cam nguội dần thành xỉ sắt & Al₂O₃!

**Giải thích** Nhôm khử Fe₂O₃ tỏa nhiệt khổng lồ (-851.5 kJ/mol), vượt xa điểm nóng chảy 1538 °C của sắt.

## 230. Al + I2 · al_i2_water_catalyst

Biến đổi khác · 2Al(s) + 3I2(s) -> 2AlI3(s)

**Lượt chạy** 47.6 s · 24.9–42.5 °C.

- 4.52 s · Tiếp nhận H2O
- 10.48 s · Tiếp nhận Al
- 16.50 s · Tiếp nhận I2
- 18.00 s · Xuất hiện AlI3 · 5.42 mg pha rắn

1. Đối chiếu nhãn và trạng thái của H2O, Al, I2 — 1.5 s · Bình nhận chưa có mẫu
2. Nhỏ bằng pipet H2O · 0.0901 mL — 7.1 s · 0.09 mL · 25.0 °C
3. Chuyển chất rắn Al · 0.0540 g — 13.7 s · 0.09 mL · 24.9 °C
4. Theo dõi sự hình thành AlI3 (rắn) — 15.8 s · 0.09 mL · 24.9 °C · Al 54.0 mg
5. Chuyển chất rắn I2 · 0.761 g — 18.8 s · 0.09 mL · 30.8 °C · I2 đã vào bình 95.5% · Al 36.7 mg · I2 483 mg · AlI3 261 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 20.8 s · 0.09 mL · 39.8 °C · Al 10.1 mg · I2 142 mg · AlI3 663 mg
7. Mẫu ở nhiệt độ thường. Xác nhận xúc tác H2O. Hỗn hợp bột Al + I₂ khô hoàn toàn trơ; chỉ cần nhỏ 1–2 giọt nước xúc tác sẽ bùng cháy phun cột khói tím dày đặc! — 24.9 s · 0.08 mL · 42.5 °C · Al 0.777 mg · I2 11.0 mg · AlI3 804 mg
8. Theo dõi sự hình thành AlI3 (rắn) — 41.4 s · 0.07 mL · 40.5 °C · AlI3 815 mg
9. Kiểm tra mẫu sau khi ngừng cấp I2 · Theo dõi sự hình thành AlI3 (rắn) — 47.3 s · 0.07 mL · 39.8 °C · AlI3 815 mg

**Dự kiến** Sau 1–2 giây nhỏ giọt nước, hỗn hợp bột Al + I₂ bùng lên cột khói hơi iot màu tím thẫm cuồn cuộn kèm ngọn lửa cam-tím và mưa tia lửa rực rỡ!

**Giải thích** Nước hòa tan một phần I₂ và phá màng oxit trên Al, khởi phát phản ứng tỏa nhiệt mạnh làm thăng hoa lượng lớn I₂ tím.

## 231. Na2SiO3 + HCl · na2sio3_hcl_silica_gel

Kết tủa · Na2SiO3(aq) + 2HCl(aq) -> H2SiO3(s) + 2NaCl(aq)

**Dạng ion** SiO3(2-)(aq) + 2H+(aq) -> H2SiO3(s)

**Lượt chạy** 51.6 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2SiO3
- 19.10 s · Tiếp nhận HCl
- 19.15 s · Xuất hiện H2SiO3 · 0.00176 mg pha rắn

1. Đối chiếu độ linh động của mẫu silicat lúc đầu — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.2 mL — 8.9 s · 27.17 mL · 25.0 °C
3. Rót dung dịch Na2SiO3 · 0.667 mL — 16.2 s · 27.84 mL · 25.0 °C
4. Quan sát sự tăng độ đục khi axit hóa — 18.3 s · 27.84 mL · 25.0 °C
5. Rót dung dịch HCl · 2.00 mL — 21.3 s · 29.79 mL · 25.1 °C · HCl đã vào bình 97.4% · H2SiO3 31.6 mg
6. Ngừng thêm HCl và quan sát mẫu sau khi trộn — 23.5 s · 29.84 mL · 25.2 °C · H2SiO3 65.4 mg
7. Mẫu ở nhiệt độ thường. — 27.6 s · 29.84 mL · 25.3 °C · H2SiO3 76.9 mg
8. Theo dõi sự hình thành H2SiO3 (rắn) — 45.3 s · 29.84 mL · 25.3 °C · H2SiO3 78.1 mg
9. Phân biệt gel liên tục với hạt rắn lắng thành lớp — 51.3 s · 29.84 mL · 25.3 °C · H2SiO3 78.1 mg

**Dự kiến** Dung dịch thủy tinh lỏng Na₂SiO₃ đông tụ nhanh thành khối keo trắng bán trong suốt giống thạch (Silica gel H₂SiO₃).

**Giải thích** Axit mạnh HCl đẩy axit rất yếu H₂SiO₃ ra khỏi muối, các phân tử axit silixic trùng ngưng tạo mạng gel 3D.

## 232. Na2SiO3 + CuSO4 · chemical_garden_cuso4

Kết tủa · Na2SiO3(aq) + CuSO4(s) -> CuSiO3(s) + Na2SO4(aq)

**Dạng ion** Cu2+(aq) + SiO3(2-)(aq) -> CuSiO3(s)

**Lượt chạy** 44.8 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2SiO3
- 18.97 s · Tiếp nhận CuSO4
- 18.97 s · Xuất hiện CuSiO3 · 0.0177 mg pha rắn

1. Quan sát dung dịch silicat trước khi cho tinh thể vào — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 109 mL — 8.9 s · 109.21 mL · 25.0 °C
3. Rót dung dịch Na2SiO3 · 0.667 mL — 16.2 s · 109.88 mL · 25.0 °C
4. Giữ yên, quan sát vùng màng hình thành quanh tinh thể — 18.3 s · 109.88 mL · 25.0 °C
5. Chuyển chất rắn CuSO4 · 0.160 g — 21.3 s · 109.88 mL · 25.0 °C · CuSO4 đã vào bình 96.4% · CuSO4 120 mg · CuSiO3 29.5 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 109.88 mL · 25.0 °C · CuSO4 81.5 mg · CuSiO3 68.4 mg
7. Mẫu ở nhiệt độ thường. — 27.3 s · 109.88 mL · 25.0 °C · CuSO4 34.1 mg · CuSiO3 110 mg
8. Theo dõi sự hình thành CuSiO3 (rắn) — 38.6 s · 109.88 mL · 25.0 °C · CuSiO3 140 mg
9. So sánh hướng phát triển của ống khoáng với vị trí hạt ban đầu — 44.5 s · 109.88 mL · 25.0 °C · CuSiO3 140 mg

**Dự kiến** Vườn hóa học (Chemical Garden): Từ tinh thể CuSO₄ dưới đáy cốc Na₂SiO₃, các nhánh ống silicat màu xanh ngọc bích vươn thẳng lên trên như rạn san hô dưới nước!

**Giải thích** Màng bán thấm CuSiO₃ bao quanh tinh thể bị áp suất thẩm thấu làm vỡ đỉnh, đẩy dung dịch Cu²⁺ trào lên tạo ống mới nối tiếp.

## 233. Na2SiO3 + CoCl2 · chemical_garden_cocl2

Kết tủa · Na2SiO3(aq) + CoCl2(s) -> CoSiO3(s) + 2NaCl(aq)

**Dạng ion** Co2+(aq) + SiO3(2-)(aq) -> CoSiO3(s)

**Lượt chạy** 44.0 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Na2SiO3
- 18.97 s · Tiếp nhận CoCl2
- 18.97 s · Xuất hiện CoSiO3 · 0.0188 mg pha rắn

1. Quan sát dung dịch silicat trước khi cho tinh thể vào — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 109 mL — 8.9 s · 109.21 mL · 25.0 °C
3. Rót dung dịch Na2SiO3 · 0.667 mL — 16.2 s · 109.88 mL · 25.0 °C
4. Giữ yên, quan sát vùng màng hình thành quanh tinh thể — 18.3 s · 109.88 mL · 25.0 °C
5. Chuyển chất rắn CoCl2 · 0.130 g — 21.3 s · 109.88 mL · 25.0 °C · CoCl2 đã vào bình 96.4% · CoCl2 95.6 mg · CoSiO3 30.8 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 109.88 mL · 25.0 °C · CoCl2 62.3 mg · CoSiO3 70.2 mg
7. Mẫu ở nhiệt độ thường. — 27.3 s · 109.88 mL · 25.0 °C · CoCl2 24.1 mg · CoSiO3 110 mg
8. Theo dõi sự hình thành CoSiO3 (rắn) — 37.9 s · 109.88 mL · 25.0 °C · CoSiO3 135 mg
9. So sánh hướng phát triển của ống khoáng với vị trí hạt ban đầu — 43.7 s · 109.88 mL · 25.0 °C · CoSiO3 135 mg

**Dự kiến** Vườn hóa học: Tinh thể CoCl₂ hồng trong thủy tinh lỏng Na₂SiO₃ mọc nhanh các chồi ống màu xanh tím coban đậm vươn cao!

**Giải thích** Áp suất thẩm thấu liên tục phá vỡ đỉnh màng bán thấm CoSiO₃, tạo các cột tinh thể mọc thẳng đứng.

## 234. Si + NaOH + H2O · si_naoh_h2

Tạo khí / khói · Si(s) + 2NaOH(aq) + H2O(l) -> Na2SiO3(aq) + 2H2(g)

**Dạng ion** Si(s) + 2OH-(aq) + H2O(l) -> SiO3(2-)(aq) + 2H2(g)

**Lượt chạy** 60.5 s · 25.0–47.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NaOH
- 19.00 s · Tiếp nhận Si
- 30.63 s · Bắt đầu sinh khí H2

1. Phân biệt khí đầu vào với khí sản phẩm H2 trong mô hình — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 27.9 mL — 8.9 s · 27.92 mL · 25.0 °C
3. Rót dung dịch NaOH · 2.00 mL — 16.2 s · 29.92 mL · 25.0 °C
4. Theo dõi sự hình thành H2 (khí) — 18.3 s · 29.92 mL · 25.0 °C
5. Chuyển chất rắn Si · 0.0281 g — 21.3 s · 29.92 mL · 25.0 °C · Si đã vào bình 95.5% · Si 26.8 mg
6. Đặt thìa về khay và kiểm tra phần rắn trong bình — 23.3 s · 29.92 mL · 25.0 °C · Si 28.1 mg
7. Gia nhiệt ảo đến 45 °C. Đun ấm dung dịch NaOH để hòa tan tinh thể Silic. — 30.6 s · 29.91 mL · 45.0 °C · Si 28.1 mg
8. Theo dõi sự hình thành H2 (khí) — 54.4 s · 29.91 mL · 47.4 °C · H2 tự do đã sinh ≈ 2.00 mmol
9. Đối chiếu thời điểm sinh H2 với thời điểm nguồn khí giảm — 60.2 s · 29.91 mL · 47.1 °C · H2 tự do đã sinh ≈ 2.00 mmol

**Dự kiến** Mảnh tinh thể Silic xám ánh kim xanh sủi bọt khí H₂ liên tục trong dung dịch NaOH ấm và tan dần tạo dung dịch natri silicat trong suốt.

**Giải thích** Silic phản ứng với kiềm mạnh khi đun ấm giải phóng lượng H₂ gấp đôi số mol Si.

## 235. P + O2 · red_p_o2_sun

Cháy sáng · 4P(s) + 5O2(g) -> 2P2O5(s)

**Lượt chạy** 29.9 s · 25.0–114.4 °C.

- 4.37 s · Tiếp nhận P
- 11.58 s · Tiếp nhận O2
- 20.08 s · Xuất hiện P2O5 · 2.63 mg pha rắn

1. Quan sát từ ngoài buồng phản ứng ảo, xác định chất cháy và chất oxi hóa — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn P · 0.124 g — 8.6 s · 25.0 °C
3. Xác định vị trí mồi và vùng vật liệu chưa phản ứng — 10.7 s · 25.0 °C · P 124 mg
4. Dẫn O2 · 122 mL — 13.8 s · 25.0 °C · O2 đã vào bình 97.4% · P 124 mg
5. Đóng van, kiểm tra khí còn trong ống — 16.0 s · 25.0 °C · P 124 mg
6. Mẫu ở nhiệt độ thường. Đốt nóng photpho đỏ trên muôi rồi đưa vào bình khí O₂. Đưa nguồn mồi vào mẫu. — 20.1 s · 25.0 °C · P 124 mg
7. Theo dõi sự hình thành P2O5 (rắn) — 23.8 s · 113.5 °C · P2O5 284 mg
8. Quan sát sản phẩm sau khi tín hiệu cháy ngừng · Theo dõi sự hình thành P2O5 (rắn) — 29.6 s · 110.8 °C · P2O5 284 mg

**Dự kiến** Photpho đỏ bùng cháy trong khí O₂ tỏa ánh sáng vàng-trắng chói lòa như một "mặt trời thu nhỏ" và phun ngập bình đám khói trắng dày đặc như tuyết của P₄O₁₀ (P₂O₅)!

**Giải thích** Phản ứng tỏa nhiệt cực lớn (-2984 kJ/mol) tạo tinh thể siêu mịn P₄O₁₀ lơ lửng dày đặc như mây tuyết.

## 236. P4 + O2 · white_p4_autoignite

Biến đổi khác · P4(s) + 5O2(g) -> P4O10(s)

**Lượt chạy** 39.4 s · 25.0–111.9 °C.

- 4.37 s · Tiếp nhận P4
- 11.58 s · Tiếp nhận O2
- 12.78 s · Xuất hiện P4O10 · 1.92 mg pha rắn

1. Đối chiếu nhãn và trạng thái của P4, O2 — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn P4 · 0.124 g — 8.6 s · 25.0 °C
3. Theo dõi sự hình thành P4O10 (rắn) — 10.7 s · 25.0 °C · P4 124 mg
4. Dẫn O2 · 122 mL — 13.8 s · 64.7 °C · O2 đã vào bình 97.4% · P4 69.0 mg · P4O10 126 mg
5. Đóng van, kiểm tra khí còn trong ống — 16.0 s · 106.0 °C · P4 11.1 mg · P4O10 259 mg
6. Mẫu ở nhiệt độ thường. Photpho trắng P₄ tự phát quang xanh lục và tự bốc cháy ngay ngoài không khí (>34 °C). — 20.1 s · 111.8 °C · P4 0.401 mg · P4O10 283 mg
7. Theo dõi sự hình thành P4O10 (rắn) — 33.3 s · 106.0 °C · P4O10 284 mg
8. Kiểm tra mẫu sau khi ngừng cấp O2 · Theo dõi sự hình thành P4O10 (rắn) — 39.1 s · 103.5 °C · P4O10 284 mg

**Dự kiến** Photpho trắng có thể phát sáng yếu khi oxi hóa chậm. Nếu bắt cháy, ánh sáng mạnh hơn và tạo khói oxit trắng.

**Giải thích** Cấu trúc tứ diện P₄ có sức căng vòng lớn (góc 60°) nên oxi hóa tự phát ngay ở nhiệt độ thường.

## 237. P2O5 + H2O · p2o5_water_hiss

Biến đổi khác · P2O5(s) + 3H2O(l) -> 2H3PO4(aq)

**Lượt chạy** 36.8 s · 25.0–26.2 °C.

- 4.47 s · Tiếp nhận H2O
- 11.67 s · Tiếp nhận P2O5
- 11.67 s · P2O5 trong bình 0,0351 mmol (4,98 mg rắn)
- 11.67 s · Mốc 1 µmol · H3PO4 tạo thành 0,00126 mmol
- 13.65 s · Đạt ít nhất một nửa lượng theo tỉ lượng · P2O5 trong bình 0,353 mmol (50,1 mg rắn) · H3PO4 tạo thành 1,01 mmol
- 28.72 s · Kết quả mô hình · P2O5 trong bình 0 mmol (0 mg rắn) · H3PO4 tạo thành 2 mmol

1. Ghi trạng thái ban đầu của P2O5 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 30.0 mL — 8.9 s · 30.00 mL · 25.0 °C
3. Theo dõi lượng oxit còn lại và nhiệt độ trong mô hình kín — 10.9 s · 30.00 mL · 25.0 °C
4. Chuyển chất rắn P2O5 · 0.142 g — 14.0 s · 30.00 mL · 25.7 °C · P2O5 đã vào bình 96.4% · P2O5 49.4 mg
5. Đặt thìa về khay và kiểm tra phần rắn trong bình — 16.0 s · 30.00 mL · 26.1 °C · P2O5 6.13 mg
6. Mẫu ở nhiệt độ thường. — 20.1 s · 30.00 mL · 26.1 °C · P2O5 0.0801 mg
7. Theo dõi lượng oxit còn lại và nhiệt độ trong mô hình kín — 30.6 s · 30.00 mL · 26.1 °C
8. So sánh lượng P2O5 còn lại với H3PO4 tạo thành — 36.5 s · 30.00 mL · 26.1 °C

**Dự kiến** Bột trắng tuyết P₂O₅ xèo mạnh bốc hơi nước nóng khi gặp nước, tan nhanh thành dung dịch axit H₃PO₄ làm quỳ tím hóa đỏ!

**Giải thích** P₂O₅ (P₄O₁₀) là chất hút nước cực mạnh, phản ứng hydrat hóa tỏa nhiệt lớn sinh axit photphoric.

## 238. Đốt dây Fe trong khí Cl₂ · fe_cl2_burn

Cháy sáng · 2Fe(s) + 3Cl2(g) -> 2FeCl3(s)

**Lượt chạy** 29.4 s · 25.0–48.9 °C.

- 5.52 s · Tiếp nhận Fe (wire)
- 10.43 s · Tiếp nhận Cl2
- 18.93 s · Xuất hiện FeCl3 · 2.25 mg pha rắn

1. Quan sát từ ngoài buồng phản ứng ảo, xác định chất cháy và chất oxi hóa — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn Fe (wire) · 0.112 g — 7.4 s · 25.0 °C
3. Xác định vị trí mồi và vùng vật liệu chưa phản ứng — 9.6 s · 25.0 °C · Fe (wire) 112 mg
4. Dẫn Cl2 · 73.4 mL — 12.6 s · 25.0 °C · Cl2 đã vào bình 97.4% · Fe (wire) 112 mg
5. Đóng van, kiểm tra khí còn trong ống — 14.8 s · 25.0 °C · Fe (wire) 112 mg
6. Mẫu ở nhiệt độ thường. Chỉ mô phỏng trong buồng kín. Khí clo độc. Đưa nguồn mồi vào mẫu. — 18.9 s · 25.0 °C · Fe (wire) 112 mg
7. Theo dõi sự hình thành FeCl3 (rắn) — 23.2 s · 48.7 °C · FeCl3 324 mg
8. Quan sát sản phẩm sau khi tín hiệu cháy ngừng · Theo dõi sự hình thành FeCl3 (rắn) — 29.1 s · 47.9 °C · FeCl3 324 mg

**Dự kiến** Dây Fe sáng rực, màu vàng lục của Cl₂ nhạt dần. Khói nâu FeCl₃ xuất hiện rồi bám lên thành bình.

**Giải thích** Sắt bị oxi hóa lên +3. Màn khói là các hạt FeCl₃ ngưng tụ. Khí clo độc, chỉ quan sát trong mô phỏng.

## 239. Phép thử ngọn lửa · LiCl · flame_li

Màu ngọn lửa · Li* -> Li + hν

**Lượt chạy** 19.1 s.

- 0.02 s · Vòng dây sạch · Màu nền của ngọn lửa
- 5.33 s · Vòng dây đã lấy mẫu LiCl
- 8.07 s · Màu phát xạ · Đỏ son
- 14.07 s · Đã tắt đèn và kết thúc phát xạ

1. Kiểm tra màu nền với vòng dây nichrome sạch
2. Rút vòng dây khỏi lửa và đưa về đĩa mẫu
3. Lấy một ít LiCl trên vòng dây
4. Đưa vòng dây mang mẫu vào vùng lửa
5. So sánh màu phát xạ với màu nền
6. Tắt đèn và đối chiếu màu đã ghi nhận

**Dự kiến** Mẫu LiCl làm ngọn lửa có màu đỏ son.

**Giải thích** Các tiểu phân bị kích thích phát sáng khi trở về mức năng lượng thấp hơn. Sơ đồ minh họa sự phát xạ.

## 240. Phép thử ngọn lửa · SrCl2 · flame_sr

Màu ngọn lửa · Sr* -> Sr + hν

**Lượt chạy** 19.1 s.

- 0.02 s · Vòng dây sạch · Màu nền của ngọn lửa
- 5.33 s · Vòng dây đã lấy mẫu SrCl2
- 8.07 s · Màu phát xạ · Đỏ thẫm
- 14.07 s · Đã tắt đèn và kết thúc phát xạ

1. Kiểm tra màu nền với vòng dây nichrome sạch
2. Rút vòng dây khỏi lửa và đưa về đĩa mẫu
3. Lấy một ít SrCl2 trên vòng dây
4. Đưa vòng dây mang mẫu vào vùng lửa
5. So sánh màu phát xạ với màu nền
6. Tắt đèn và đối chiếu màu đã ghi nhận

**Dự kiến** Mẫu SrCl2 làm ngọn lửa có màu đỏ thẫm.

**Giải thích** Các tiểu phân bị kích thích phát sáng khi trở về mức năng lượng thấp hơn. Sơ đồ minh họa sự phát xạ.

## 241. Phép thử ngọn lửa · BaCl2 · flame_ba

Màu ngọn lửa · Ba* -> Ba + hν

**Lượt chạy** 19.1 s.

- 0.02 s · Vòng dây sạch · Màu nền của ngọn lửa
- 5.33 s · Vòng dây đã lấy mẫu BaCl2
- 8.07 s · Màu phát xạ · Xanh lục vàng táo
- 14.07 s · Đã tắt đèn và kết thúc phát xạ

1. Kiểm tra màu nền với vòng dây nichrome sạch
2. Rút vòng dây khỏi lửa và đưa về đĩa mẫu
3. Lấy một ít BaCl2 trên vòng dây
4. Đưa vòng dây mang mẫu vào vùng lửa
5. So sánh màu phát xạ với màu nền
6. Tắt đèn và đối chiếu màu đã ghi nhận

**Dự kiến** Mẫu BaCl2 làm ngọn lửa có màu xanh lục vàng.

**Giải thích** Các tiểu phân bị kích thích phát sáng khi trở về mức năng lượng thấp hơn. Sơ đồ minh họa sự phát xạ.

## 242. Phép thử ngọn lửa · CaCl2 · flame_ca

Màu ngọn lửa · Ca* -> Ca + hν

**Lượt chạy** 19.1 s.

- 0.02 s · Vòng dây sạch · Màu nền của ngọn lửa
- 5.33 s · Vòng dây đã lấy mẫu CaCl2
- 8.07 s · Màu phát xạ · Đỏ cam gạch
- 14.07 s · Đã tắt đèn và kết thúc phát xạ

1. Kiểm tra màu nền với vòng dây nichrome sạch
2. Rút vòng dây khỏi lửa và đưa về đĩa mẫu
3. Lấy một ít CaCl2 trên vòng dây
4. Đưa vòng dây mang mẫu vào vùng lửa
5. So sánh màu phát xạ với màu nền
6. Tắt đèn và đối chiếu màu đã ghi nhận

**Dự kiến** Mẫu CaCl2 làm ngọn lửa có màu đỏ cam gạch.

**Giải thích** Các tiểu phân bị kích thích phát sáng khi trở về mức năng lượng thấp hơn. Sơ đồ minh họa sự phát xạ.

## 243. AgNO3 + KCl · ion_agno3_kcl

So sánh kết tủa · AgNO3(aq) + KCl(aq) -> AgCl(s) + KNO3(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận KCl
- 19.15 s · Xuất hiện AgCl trắng vón cục · 0.402 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 27.4 mg kết tủa.
- 28.88 s · Tiếp nhận KCl

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 3.35e+5 | 5.97 |
| 2 | 19.75 | 0.10 | 3.59e+5 | 13.0 |
| 3 | 20.35 | 0.15 | 3.44e+5 | 20.1 |
| 4 | 20.95 | 0.20 | 3.24e+5 | 27.4 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 143.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KCl — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 18.8 mL — 8.9 s · 18.76 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 10.0 mL — 16.2 s · 28.76 mL · 25.0 °C
4. Tìm AgCl tại vùng giọt chạm mẫu — 18.3 s · 28.76 mL · 25.0 °C
5. Nhỏ bằng pipet KCl · 0.200 mL — 20.8 s · 28.91 mL · 25.0 °C · KCl đã vào bình 75.0% · Pha rắn 19.7 mg
6. Dừng cấp KCl · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.96 mL · 25.0 °C · Pha rắn 28.7 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KCl — 28.0 s · 28.96 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KCl · 0.800 mL — 31.0 s · 29.74 mL · 25.3 °C · KCl đã vào bình 97.4% · Pha rắn 128 mg
9. Ngừng thêm KCl và quan sát mẫu sau khi trộn — 33.3 s · 29.76 mL · 25.3 °C · Pha rắn 143 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.75 mL · 25.3 °C · Pha rắn 143 mg
11. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 39.4 s · 29.75 mL · 25.3 °C · Pha rắn 143 mg
12. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.75 mL · 25.3 °C · Pha rắn 143 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. K(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 244. AgNO3 + CaCl2 · ion_agno3_cacl2

So sánh kết tủa · 2AgNO3(aq) + CaCl2(aq) -> 2AgCl(s) + Ca(NO3)2(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 45.4 s · 25.0–25.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận CaCl2
- 19.15 s · Xuất hiện AgCl trắng vón cục · 0.161 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 10.9 mg kết tủa.
- 28.88 s · Tiếp nhận CaCl2

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 3.69e+5 | 2.39 |
| 2 | 19.75 | 0.10 | 4.10e+5 | 5.19 |
| 3 | 20.35 | 0.15 | 4.09e+5 | 8.05 |
| 4 | 20.95 | 0.20 | 4.04e+5 | 10.9 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 286.6 mg, Q/Ksp còn 1.0001.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho CaCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 4.50 mL — 8.9 s · 4.50 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 24.50 mL · 25.0 °C
4. Tìm AgCl tại vùng giọt chạm mẫu — 18.3 s · 24.50 mL · 25.0 °C
5. Nhỏ bằng pipet CaCl2 · 0.200 mL — 20.8 s · 24.65 mL · 25.0 °C · CaCl2 đã vào bình 75.0% · Pha rắn 7.87 mg
6. Dừng cấp CaCl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.70 mL · 25.0 °C · Pha rắn 11.5 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp CaCl2 — 28.0 s · 24.70 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch CaCl2 · 4.80 mL — 31.0 s · 29.37 mL · 25.7 °C · CaCl2 đã vào bình 97.4% · Pha rắn 250 mg
9. Ngừng thêm CaCl2 và quan sát mẫu sau khi trộn — 33.3 s · 29.50 mL · 25.8 °C · Pha rắn 287 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.49 mL · 25.7 °C · Pha rắn 287 mg
11. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 39.4 s · 29.49 mL · 25.7 °C · Pha rắn 287 mg
12. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.49 mL · 25.7 °C · Pha rắn 287 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. Ca(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 245. AgNO3 + BaCl2 · ion_agno3_bacl2

So sánh kết tủa · 2AgNO3(aq) + BaCl2(aq) -> 2AgCl(s) + Ba(NO3)2(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận BaCl2
- 19.15 s · Xuất hiện AgCl trắng vón cục · 0.161 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 10.9 mg kết tủa.
- 28.88 s · Tiếp nhận BaCl2

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 3.70e+5 | 2.39 |
| 2 | 19.75 | 0.10 | 4.11e+5 | 5.19 |
| 3 | 20.35 | 0.15 | 4.11e+5 | 8.05 |
| 4 | 20.95 | 0.20 | 4.06e+5 | 10.9 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 286.6 mg, Q/Ksp còn 1.0001.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho BaCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 4.45 mL — 8.9 s · 4.45 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 24.45 mL · 25.0 °C
4. Tìm AgCl tại vùng giọt chạm mẫu — 18.3 s · 24.45 mL · 25.0 °C
5. Nhỏ bằng pipet BaCl2 · 0.200 mL — 20.8 s · 24.60 mL · 25.0 °C · BaCl2 đã vào bình 75.0% · Pha rắn 7.87 mg
6. Dừng cấp BaCl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.65 mL · 25.0 °C · Pha rắn 11.5 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp BaCl2 — 28.0 s · 24.65 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch BaCl2 · 4.80 mL — 31.0 s · 29.32 mL · 24.9 °C · BaCl2 đã vào bình 97.4% · Pha rắn 250 mg
9. Ngừng thêm BaCl2 và quan sát mẫu sau khi trộn — 33.3 s · 29.45 mL · 24.9 °C · Pha rắn 287 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.44 mL · 24.9 °C · Pha rắn 287 mg
11. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 39.4 s · 29.44 mL · 24.9 °C · Pha rắn 287 mg
12. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.44 mL · 24.9 °C · Pha rắn 287 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. Ba(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 246. AgNO3 + MgCl2 · ion_agno3_mgcl2

So sánh kết tủa · 2AgNO3(aq) + MgCl2(aq) -> 2AgCl(s) + Mg(NO3)2(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận MgCl2
- 19.15 s · Xuất hiện AgCl trắng vón cục · 0.402 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 27.4 mg kết tủa.
- 28.88 s · Tiếp nhận MgCl2

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 7.31e+5 | 5.97 |
| 2 | 19.75 | 0.10 | 8.01e+5 | 13.0 |
| 3 | 20.35 | 0.15 | 7.89e+5 | 20.1 |
| 4 | 20.95 | 0.20 | 7.67e+5 | 27.4 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 286.6 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho MgCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 7.52 mL — 8.9 s · 7.52 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 27.52 mL · 25.0 °C
4. Tìm AgCl tại vùng giọt chạm mẫu — 18.3 s · 27.52 mL · 25.0 °C
5. Nhỏ bằng pipet MgCl2 · 0.200 mL — 20.8 s · 27.67 mL · 25.0 °C · MgCl2 đã vào bình 75.0% · Pha rắn 19.7 mg
6. Dừng cấp MgCl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.72 mL · 25.0 °C · Pha rắn 28.7 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp MgCl2 — 28.0 s · 27.72 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch MgCl2 · 1.80 mL — 31.0 s · 29.47 mL · 25.0 °C · MgCl2 đã vào bình 97.4% · Pha rắn 252 mg
9. Ngừng thêm MgCl2 và quan sát mẫu sau khi trộn — 33.3 s · 29.52 mL · 25.0 °C · Pha rắn 287 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.52 mL · 25.0 °C · Pha rắn 287 mg
11. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 39.4 s · 29.52 mL · 25.0 °C · Pha rắn 287 mg
12. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.52 mL · 25.0 °C · Pha rắn 287 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. Mg(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 247. AgNO3 + SrCl2 · ion_agno3_srcl2

So sánh kết tủa · 2AgNO3(aq) + SrCl2(aq) -> 2AgCl(s) + Sr(NO3)2(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận SrCl2
- 19.15 s · Xuất hiện AgCl trắng vón cục · 0.402 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 27.4 mg kết tủa.
- 28.88 s · Tiếp nhận SrCl2

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 7.33e+5 | 5.97 |
| 2 | 19.75 | 0.10 | 8.04e+5 | 13.0 |
| 3 | 20.35 | 0.15 | 7.92e+5 | 20.1 |
| 4 | 20.95 | 0.20 | 7.69e+5 | 27.4 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 286.6 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho SrCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 7.48 mL — 8.9 s · 7.48 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 27.48 mL · 25.0 °C
4. Tìm AgCl tại vùng giọt chạm mẫu — 18.3 s · 27.48 mL · 25.0 °C
5. Nhỏ bằng pipet SrCl2 · 0.200 mL — 20.8 s · 27.63 mL · 25.0 °C · SrCl2 đã vào bình 75.0% · Pha rắn 19.7 mg
6. Dừng cấp SrCl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.68 mL · 25.0 °C · Pha rắn 28.7 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp SrCl2 — 28.0 s · 27.68 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch SrCl2 · 1.80 mL — 31.0 s · 29.43 mL · 25.0 °C · SrCl2 đã vào bình 97.4% · Pha rắn 252 mg
9. Ngừng thêm SrCl2 và quan sát mẫu sau khi trộn — 33.3 s · 29.48 mL · 25.0 °C · Pha rắn 287 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.48 mL · 25.0 °C · Pha rắn 287 mg
11. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 39.4 s · 29.48 mL · 25.0 °C · Pha rắn 287 mg
12. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.48 mL · 25.0 °C · Pha rắn 287 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. Sr(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 248. AgNO3 + CuCl2 · ion_agno3_cucl2

So sánh kết tủa · 2AgNO3(aq) + CuCl2(aq) -> 2AgCl(s) + Cu(NO3)2(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 45.4 s · 25.0–25.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận CuCl2
- 19.15 s · Xuất hiện AgCl trắng vón cục · 0.161 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 10.9 mg kết tủa.
- 28.88 s · Tiếp nhận CuCl2

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 3.70e+5 | 2.39 |
| 2 | 19.75 | 0.10 | 4.11e+5 | 5.19 |
| 3 | 20.35 | 0.15 | 4.11e+5 | 8.05 |
| 4 | 20.95 | 0.20 | 4.06e+5 | 10.9 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 286.6 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho CuCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 4.45 mL — 8.9 s · 4.45 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 24.45 mL · 25.0 °C
4. Tìm AgCl tại vùng giọt chạm mẫu — 18.3 s · 24.45 mL · 25.0 °C
5. Nhỏ bằng pipet CuCl2 · 0.200 mL — 20.8 s · 24.60 mL · 25.0 °C · CuCl2 đã vào bình 75.0% · Pha rắn 7.87 mg
6. Dừng cấp CuCl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.65 mL · 25.0 °C · Pha rắn 11.5 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp CuCl2 — 28.0 s · 24.65 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch CuCl2 · 4.80 mL — 31.0 s · 29.32 mL · 25.7 °C · CuCl2 đã vào bình 97.4% · Pha rắn 250 mg
9. Ngừng thêm CuCl2 và quan sát mẫu sau khi trộn — 33.3 s · 29.45 mL · 25.8 °C · Pha rắn 287 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.45 mL · 25.8 °C · Pha rắn 287 mg
11. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 39.4 s · 29.45 mL · 25.8 °C · Pha rắn 287 mg
12. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.45 mL · 25.8 °C · Pha rắn 287 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. Cu(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 249. AgNO3 + CoCl2 · ion_agno3_cocl2

So sánh kết tủa · 2AgNO3(aq) + CoCl2(aq) -> 2AgCl(s) + Co(NO3)2(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 38.1 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận AgNO3
- 11.83 s · Tiếp nhận CoCl2
- 11.83 s · Xuất hiện AgCl trắng vón cục · 0.0821 mg pha rắn
- 14.13 s · Sau phần nhỏ giọt đầu · 5.58 mg kết tủa.
- 21.57 s · Tiếp nhận CoCl2

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 11.83 | 0.05 | 2.93e+5 | 1.22 |
| 2 | 12.43 | 0.10 | 3.27e+5 | 2.65 |
| 3 | 13.03 | 0.15 | 3.28e+5 | 4.11 |
| 4 | 13.63 | 0.20 | 3.25e+5 | 5.58 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 286.6 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho CoCl2 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch AgNO3 · 19.6 mL — 8.9 s · 19.61 mL · 25.0 °C
3. Tìm AgCl tại vùng giọt chạm mẫu — 10.9 s · 19.61 mL · 25.0 °C
4. Nhỏ bằng pipet CoCl2 · 0.200 mL — 13.5 s · 19.76 mL · 25.0 °C · CoCl2 đã vào bình 75.0% · Pha rắn 4.01 mg
5. Dừng cấp CoCl2 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 18.6 s · 19.81 mL · 25.0 °C · Pha rắn 5.85 mg
6. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp CoCl2 — 20.7 s · 19.81 mL · 25.0 °C
7. Sau khi quan sát, thêm phần còn lại · Rót dung dịch CoCl2 · 9.60 mL — 23.7 s · 29.16 mL · 25.0 °C · CoCl2 đã vào bình 97.4% · Pha rắn 249 mg
8. Ngừng thêm CoCl2 và quan sát mẫu sau khi trộn — 26.0 s · 29.41 mL · 25.0 °C · Pha rắn 287 mg
9. Mẫu ở nhiệt độ thường. — 30.0 s · 29.41 mL · 25.0 °C · Pha rắn 287 mg
10. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 32.0 s · 29.41 mL · 25.0 °C · Pha rắn 287 mg
11. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 37.8 s · 29.41 mL · 25.0 °C · Pha rắn 287 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. Co(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 250. AgNO3 + NH4Cl · ion_agno3_nh4cl

So sánh kết tủa · AgNO3(aq) + NH4Cl(aq) -> AgCl(s) + NH4NO3(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 45.4 s · 25.0–25.4 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận NH4Cl
- 19.15 s · Xuất hiện AgCl trắng vón cục · 0.0402 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 2.74 mg kết tủa.
- 28.88 s · Tiếp nhận NH4Cl

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 7.05e+4 | 0.597 |
| 2 | 19.75 | 0.10 | 7.86e+4 | 1.30 |
| 3 | 20.35 | 0.15 | 7.89e+4 | 2.01 |
| 4 | 20.95 | 0.20 | 7.82e+4 | 2.74 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 143.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NH4Cl — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.80 mL — 8.9 s · 9.80 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 10.0 mL — 16.2 s · 19.80 mL · 25.0 °C
4. Tìm AgCl tại vùng giọt chạm mẫu — 18.3 s · 19.80 mL · 25.0 °C
5. Nhỏ bằng pipet NH4Cl · 0.200 mL — 20.8 s · 19.95 mL · 25.0 °C · NH4Cl đã vào bình 75.0% · Pha rắn 1.97 mg
6. Dừng cấp NH4Cl · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 20.00 mL · 25.0 °C · Pha rắn 2.87 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NH4Cl — 28.0 s · 20.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NH4Cl · 9.80 mL — 31.0 s · 29.54 mL · 25.3 °C · NH4Cl đã vào bình 97.4% · Pha rắn 124 mg
9. Ngừng thêm NH4Cl và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.4 °C · Pha rắn 143 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.80 mL · 25.4 °C · Pha rắn 143 mg
11. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 39.4 s · 29.80 mL · 25.4 °C · Pha rắn 143 mg
12. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.80 mL · 25.4 °C · Pha rắn 143 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. NH4(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 251. AgNO3 + LiCl · ion_agno3_licl

So sánh kết tủa · AgNO3(aq) + LiCl(aq) -> AgCl(s) + LiNO3(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận LiCl
- 19.15 s · Xuất hiện AgCl trắng vón cục · 0.201 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 13.7 mg kết tủa.
- 28.88 s · Tiếp nhận LiCl

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.80e+5 | 2.99 |
| 2 | 19.75 | 0.10 | 1.97e+5 | 6.49 |
| 3 | 20.35 | 0.15 | 1.94e+5 | 10.1 |
| 4 | 20.95 | 0.20 | 1.89e+5 | 13.7 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 143.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho LiCl — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.8 mL — 8.9 s · 17.76 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 10.0 mL — 16.2 s · 27.76 mL · 25.0 °C
4. Tìm AgCl tại vùng giọt chạm mẫu — 18.3 s · 27.76 mL · 25.0 °C
5. Nhỏ bằng pipet LiCl · 0.200 mL — 20.8 s · 27.91 mL · 25.0 °C · LiCl đã vào bình 75.0% · Pha rắn 9.84 mg
6. Dừng cấp LiCl · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.96 mL · 25.0 °C · Pha rắn 14.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp LiCl — 28.0 s · 27.96 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch LiCl · 1.80 mL — 31.0 s · 29.71 mL · 25.0 °C · LiCl đã vào bình 97.4% · Pha rắn 126 mg
9. Ngừng thêm LiCl và quan sát mẫu sau khi trộn — 33.3 s · 29.76 mL · 25.0 °C · Pha rắn 143 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.76 mL · 25.0 °C · Pha rắn 143 mg
11. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 39.4 s · 29.76 mL · 25.0 °C · Pha rắn 143 mg
12. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.76 mL · 25.0 °C · Pha rắn 143 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. Li(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 252. AgNO3 + AlCl3 · ion_agno3_alcl3

So sánh kết tủa · 3AgNO3(aq) + AlCl3(aq) -> 3AgCl(s) + Al(NO3)3(aq)

**Dạng ion** Ag(+)(aq) + Cl(-)(aq) -> AgCl(s)

**Mô hình** Ag(+) và Cl(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-10.

**Lượt chạy** 38.1 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận AgNO3
- 11.83 s · Tiếp nhận AlCl3
- 11.83 s · Xuất hiện AgCl trắng vón cục · 0.655 mg pha rắn
- 14.13 s · Sau phần nhỏ giọt đầu · 44.6 mg kết tủa.
- 21.57 s · Tiếp nhận AlCl3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 11.83 | 0.05 | 1.79e+6 | 9.72 |
| 2 | 12.43 | 0.10 | 1.95e+6 | 21.1 |
| 3 | 13.03 | 0.15 | 1.92e+6 | 32.8 |
| 4 | 13.63 | 0.20 | 1.86e+6 | 44.6 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgCl là 429.9 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho AlCl3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch AgNO3 · 27.5 mL — 8.9 s · 27.51 mL · 25.0 °C
3. Tìm AgCl tại vùng giọt chạm mẫu — 10.9 s · 27.51 mL · 25.0 °C
4. Nhỏ bằng pipet AlCl3 · 0.200 mL — 13.5 s · 27.66 mL · 25.0 °C · AlCl3 đã vào bình 75.0% · Pha rắn 32.0 mg
5. Dừng cấp AlCl3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 18.6 s · 27.71 mL · 25.0 °C · Pha rắn 46.7 mg
6. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp AlCl3 — 20.7 s · 27.71 mL · 25.0 °C
7. Sau khi quan sát, thêm phần còn lại · Rót dung dịch AlCl3 · 1.64 mL — 23.7 s · 29.31 mL · 25.0 °C · AlCl3 đã vào bình 97.4% · Pha rắn 378 mg
8. Ngừng thêm AlCl3 và quan sát mẫu sau khi trộn — 26.0 s · 29.36 mL · 25.0 °C · Pha rắn 430 mg
9. Mẫu ở nhiệt độ thường. — 30.0 s · 29.36 mL · 25.0 °C · Pha rắn 430 mg
10. Phân biệt AgCl trắng vón cục với màu dung dịch phía trên — 32.0 s · 29.36 mL · 25.0 °C · Pha rắn 430 mg
11. So sánh lượng AgCl sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 37.8 s · 29.36 mL · 25.0 °C · Pha rắn 430 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgCl trắng vón cục.

**Giải thích** Ag(+) và Cl(-) tạo AgCl ít tan. Al(3+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 253. AgNO3 + NaBr · ion_agno3_nabr

So sánh kết tủa · AgNO3(aq) + NaBr(aq) -> AgBr(s) + NaNO3(aq)

**Dạng ion** Ag(+)(aq) + Br(-)(aq) -> AgBr(s)

**Mô hình** Ag(+) và Br(-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 3.3e-13.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận NaBr
- 19.15 s · Xuất hiện AgBr vàng kem · 0.263 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 17.9 mg kết tủa.
- 28.88 s · Tiếp nhận NaBr

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 9.83e+7 | 3.91 |
| 2 | 19.75 | 0.10 | 1.08e+8 | 8.51 |
| 3 | 20.35 | 0.15 | 1.06e+8 | 13.2 |
| 4 | 20.95 | 0.20 | 1.03e+8 | 17.9 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng AgBr là 187.8 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaBr — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.72 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 10.0 mL — 16.2 s · 27.72 mL · 25.0 °C
4. Tìm AgBr tại vùng giọt chạm mẫu — 18.3 s · 27.72 mL · 25.0 °C
5. Nhỏ bằng pipet NaBr · 0.200 mL — 20.8 s · 27.87 mL · 25.0 °C · NaBr đã vào bình 75.0% · Pha rắn 12.9 mg
6. Dừng cấp NaBr · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.92 mL · 25.0 °C · Pha rắn 18.8 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaBr — 28.0 s · 27.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaBr · 1.80 mL — 31.0 s · 29.67 mL · 25.0 °C · NaBr đã vào bình 97.4% · Pha rắn 165 mg
9. Ngừng thêm NaBr và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 188 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 188 mg
11. Phân biệt AgBr vàng kem với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 188 mg
12. So sánh lượng AgBr sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 188 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa AgBr vàng kem.

**Giải thích** Ag(+) và Br(-) tạo AgBr ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 254. AgNO3 + Na2CO3 · ion_agno3_na2co3

So sánh kết tủa · 2AgNO3(aq) + Na2CO3(aq) -> Ag2CO3(s) + 2NaNO3(aq)

**Dạng ion** 2Ag(+)(aq) + CO3(2-)(aq) -> Ag2CO3(s)

**Mô hình** Ag(+) và CO3(2-) theo tỉ lệ mol 2 ∶ 1. Ksp tham chiếu 25 °C bằng 8.1e-12.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận Na2CO3
- 19.15 s · Xuất hiện Ag2CO3 vàng nhạt · 0.386 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 26.3 mg kết tủa.
- 28.88 s · Tiếp nhận Na2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.57e+5 | 5.73 |
| 2 | 19.75 | 0.10 | 1.82e+5 | 12.5 |
| 3 | 20.35 | 0.15 | 1.78e+5 | 19.4 |
| 4 | 20.95 | 0.20 | 1.70e+5 | 26.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Ag2CO3 là 274.3 mg, Q/Ksp còn 1.0002. pH ước tính ở 25 °C bằng 10.06.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 7.52 mL — 8.9 s · 7.52 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 27.52 mL · 25.0 °C
4. Tìm Ag2CO3 tại vùng giọt chạm mẫu — 18.3 s · 27.52 mL · 25.0 °C
5. Nhỏ bằng pipet Na2CO3 · 0.200 mL — 20.8 s · 27.67 mL · 25.0 °C · Na2CO3 đã vào bình 75.0% · Pha rắn 18.9 mg
6. Dừng cấp Na2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.72 mL · 25.0 °C · Pha rắn 27.6 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2CO3 — 28.0 s · 27.72 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2CO3 · 1.80 mL — 31.0 s · 29.47 mL · 24.9 °C · Na2CO3 đã vào bình 97.4% · Pha rắn 242 mg
9. Ngừng thêm Na2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.52 mL · 24.9 °C · Pha rắn 274 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.51 mL · 24.9 °C · Pha rắn 274 mg
11. Phân biệt Ag2CO3 vàng nhạt với màu dung dịch phía trên — 39.4 s · 29.51 mL · 24.9 °C · Pha rắn 274 mg
12. So sánh lượng Ag2CO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.51 mL · 24.9 °C · Pha rắn 274 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Ag2CO3 vàng nhạt.

**Giải thích** Ag(+) và CO3(2-) tạo Ag2CO3 ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 255. AgNO3 + K2CO3 · ion_agno3_k2co3

So sánh kết tủa · 2AgNO3(aq) + K2CO3(aq) -> Ag2CO3(s) + 2KNO3(aq)

**Dạng ion** 2Ag(+)(aq) + CO3(2-)(aq) -> Ag2CO3(s)

**Mô hình** Ag(+) và CO3(2-) theo tỉ lệ mol 2 ∶ 1. Ksp tham chiếu 25 °C bằng 8.1e-12.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận K2CO3
- 19.15 s · Xuất hiện Ag2CO3 vàng nhạt · 0.773 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 52.7 mg kết tủa.
- 28.88 s · Tiếp nhận K2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 3.98e+5 | 11.5 |
| 2 | 19.75 | 0.10 | 4.34e+5 | 25.0 |
| 3 | 20.35 | 0.15 | 4.03e+5 | 38.7 |
| 4 | 20.95 | 0.20 | 3.66e+5 | 52.7 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Ag2CO3 là 274.3 mg, Q/Ksp còn 1.0002. pH ước tính ở 25 °C bằng 10.06.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 8.49 mL — 8.9 s · 8.49 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 28.49 mL · 25.0 °C
4. Tìm Ag2CO3 tại vùng giọt chạm mẫu — 18.3 s · 28.49 mL · 25.0 °C
5. Nhỏ bằng pipet K2CO3 · 0.200 mL — 20.8 s · 28.64 mL · 25.0 °C · K2CO3 đã vào bình 75.0% · Pha rắn 37.8 mg
6. Dừng cấp K2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.69 mL · 25.0 °C · Pha rắn 55.1 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CO3 — 28.0 s · 28.69 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CO3 · 0.800 mL — 31.0 s · 29.47 mL · 24.9 °C · K2CO3 đã vào bình 97.4% · Pha rắn 246 mg
9. Ngừng thêm K2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.49 mL · 24.9 °C · Pha rắn 274 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.48 mL · 24.9 °C · Pha rắn 274 mg
11. Phân biệt Ag2CO3 vàng nhạt với màu dung dịch phía trên — 39.4 s · 29.48 mL · 24.9 °C · Pha rắn 274 mg
12. So sánh lượng Ag2CO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.48 mL · 24.9 °C · Pha rắn 274 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Ag2CO3 vàng nhạt.

**Giải thích** Ag(+) và CO3(2-) tạo Ag2CO3 ít tan. K(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 256. AgNO3 + Na2S · ion_agno3_na2s

So sánh kết tủa · 2AgNO3(aq) + Na2S(aq) -> Ag2S(s) + 2NaNO3(aq)

**Dạng ion** 2Ag(+)(aq) + S(2-)(aq) -> Ag2S(s)

**Mô hình** Ag(+) và S(2-) theo tỉ lệ mol 2 ∶ 1. Ksp tham chiếu 25 °C bằng 1.6e-49.

**Lượt chạy** 45.4 s · 25.0–26.8 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận AgNO3
- 19.15 s · Tiếp nhận Na2S
- 19.15 s · Xuất hiện Ag2S đen · 0.348 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 23.7 mg kết tủa.
- 28.88 s · Tiếp nhận Na2S

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 3.18e+34 | 5.16 |
| 2 | 19.75 | 0.10 | 3.88e+34 | 11.2 |
| 3 | 20.35 | 0.15 | 3.85e+34 | 17.4 |
| 4 | 20.95 | 0.20 | 3.73e+34 | 23.7 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Ag2S là 247.8 mg. Lượng ion dư dưới độ phân giải của mô hình nên không báo Q/Ksp cuối. pH ước tính ở 25 °C bằng 7.00.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 7.52 mL — 8.9 s · 7.52 mL · 25.0 °C
3. Rót dung dịch AgNO3 · 20.0 mL — 16.2 s · 27.52 mL · 25.0 °C
4. Tìm Ag2S tại vùng giọt chạm mẫu — 18.3 s · 27.52 mL · 25.0 °C
5. Nhỏ bằng pipet Na2S · 0.200 mL — 20.8 s · 27.67 mL · 25.1 °C · Na2S đã vào bình 75.0% · Pha rắn 17.0 mg
6. Dừng cấp Na2S · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.72 mL · 25.2 °C · Pha rắn 24.8 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2S — 28.0 s · 27.72 mL · 25.2 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2S · 1.80 mL — 31.0 s · 29.47 mL · 26.5 °C · Na2S đã vào bình 97.4% · Pha rắn 218 mg
9. Ngừng thêm Na2S và quan sát mẫu sau khi trộn — 33.3 s · 29.52 mL · 26.8 °C · Pha rắn 248 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.52 mL · 26.7 °C · Pha rắn 248 mg
11. Phân biệt Ag2S đen với màu dung dịch phía trên — 39.4 s · 29.52 mL · 26.7 °C · Pha rắn 248 mg
12. So sánh lượng Ag2S sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.52 mL · 26.7 °C · Pha rắn 248 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Ag2S đen.

**Giải thích** Ag(+) và S(2-) tạo Ag2S ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 257. BaCl2 + (NH4)2SO4 · ion_bacl2_nh42so4

So sánh kết tủa · BaCl2(aq) + (NH4)2SO4(aq) -> BaSO4(s) + 2NH4Cl(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận (NH4)2SO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.327 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 22.3 mg kết tủa.
- 28.88 s · Tiếp nhận (NH4)2SO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.94e+5 | 4.86 |
| 2 | 19.75 | 0.10 | 3.22e+5 | 10.6 |
| 3 | 20.35 | 0.15 | 3.17e+5 | 16.4 |
| 4 | 20.95 | 0.20 | 3.08e+5 | 22.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho (NH4)2SO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.77 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 27.77 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.77 mL · 25.0 °C
5. Nhỏ bằng pipet (NH4)2SO4 · 0.200 mL — 20.8 s · 27.92 mL · 25.0 °C · (NH4)2SO4 đã vào bình 75.0% · Pha rắn 16.0 mg
6. Dừng cấp (NH4)2SO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.97 mL · 25.0 °C · Pha rắn 23.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp (NH4)2SO4 — 28.0 s · 27.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch (NH4)2SO4 · 1.80 mL — 31.0 s · 29.72 mL · 25.1 °C · (NH4)2SO4 đã vào bình 97.4% · Pha rắn 205 mg
9. Ngừng thêm (NH4)2SO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.1 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.1 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.77 mL · 25.1 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 25.1 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. NH4(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 258. BaCl2 + ZnSO4 · ion_bacl2_znso4

So sánh kết tủa · BaCl2(aq) + ZnSO4(aq) -> BaSO4(s) + ZnCl2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận ZnSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.327 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 22.3 mg kết tủa.
- 28.88 s · Tiếp nhận ZnSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.95e+5 | 4.86 |
| 2 | 19.75 | 0.10 | 3.23e+5 | 10.6 |
| 3 | 20.35 | 0.15 | 3.19e+5 | 16.4 |
| 4 | 20.95 | 0.20 | 3.10e+5 | 22.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0001.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho ZnSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.71 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 27.71 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.71 mL · 25.0 °C
5. Nhỏ bằng pipet ZnSO4 · 0.200 mL — 20.8 s · 27.86 mL · 25.0 °C · ZnSO4 đã vào bình 75.0% · Pha rắn 16.0 mg
6. Dừng cấp ZnSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.91 mL · 25.0 °C · Pha rắn 23.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp ZnSO4 — 28.0 s · 27.91 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch ZnSO4 · 1.80 mL — 31.0 s · 29.66 mL · 25.1 °C · ZnSO4 đã vào bình 97.4% · Pha rắn 205 mg
9. Ngừng thêm ZnSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.71 mL · 25.1 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.70 mL · 25.1 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.70 mL · 25.1 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.70 mL · 25.1 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Zn(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 259. BaCl2 + MgSO4 · ion_bacl2_mgso4

So sánh kết tủa · BaCl2(aq) + MgSO4(aq) -> BaSO4(s) + MgCl2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận MgSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.327 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 22.3 mg kết tủa.
- 28.88 s · Tiếp nhận MgSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.95e+5 | 4.86 |
| 2 | 19.75 | 0.10 | 3.23e+5 | 10.6 |
| 3 | 20.35 | 0.15 | 3.18e+5 | 16.4 |
| 4 | 20.95 | 0.20 | 3.09e+5 | 22.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0001.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho MgSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.73 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 27.73 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.73 mL · 25.0 °C
5. Nhỏ bằng pipet MgSO4 · 0.200 mL — 20.8 s · 27.88 mL · 25.0 °C · MgSO4 đã vào bình 75.0% · Pha rắn 16.0 mg
6. Dừng cấp MgSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.93 mL · 25.0 °C · Pha rắn 23.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp MgSO4 — 28.0 s · 27.93 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch MgSO4 · 1.80 mL — 31.0 s · 29.68 mL · 25.1 °C · MgSO4 đã vào bình 97.4% · Pha rắn 205 mg
9. Ngừng thêm MgSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.73 mL · 25.1 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.1 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.1 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.1 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Mg(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 260. BaCl2 + FeSO4 · ion_bacl2_feso4

So sánh kết tủa · BaCl2(aq) + FeSO4(aq) -> BaSO4(s) + FeCl2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 24.9–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận FeSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.131 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.92 mg kết tủa.
- 28.88 s · Tiếp nhận FeSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.48e+5 | 1.94 |
| 2 | 19.75 | 0.10 | 1.65e+5 | 4.23 |
| 3 | 20.35 | 0.15 | 1.65e+5 | 6.56 |
| 4 | 20.95 | 0.20 | 1.63e+5 | 8.92 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0001.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho FeSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.7 mL — 8.9 s · 19.70 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 24.70 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.70 mL · 25.0 °C
5. Nhỏ bằng pipet FeSO4 · 0.200 mL — 20.8 s · 24.85 mL · 25.0 °C · FeSO4 đã vào bình 75.0% · Pha rắn 6.41 mg
6. Dừng cấp FeSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.90 mL · 25.0 °C · Pha rắn 9.34 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp FeSO4 — 28.0 s · 24.90 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch FeSO4 · 4.80 mL — 31.0 s · 29.57 mL · 25.1 °C · FeSO4 đã vào bình 97.4% · Pha rắn 203 mg
9. Ngừng thêm FeSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.70 mL · 25.1 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.69 mL · 25.1 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.69 mL · 25.1 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.69 mL · 25.1 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Fe(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 261. BaCl2 + NiSO4 · ion_bacl2_niso4

So sánh kết tủa · BaCl2(aq) + NiSO4(aq) -> BaSO4(s) + NiCl2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận NiSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.0655 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 4.46 mg kết tủa.
- 28.88 s · Tiếp nhận NiSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.17e+5 | 0.972 |
| 2 | 19.75 | 0.10 | 1.31e+5 | 2.11 |
| 3 | 20.35 | 0.15 | 1.31e+5 | 3.28 |
| 4 | 20.95 | 0.20 | 1.30e+5 | 4.46 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NiSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 14.7 mL — 8.9 s · 14.65 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 19.65 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 19.65 mL · 25.0 °C
5. Nhỏ bằng pipet NiSO4 · 0.200 mL — 20.8 s · 19.80 mL · 25.0 °C · NiSO4 đã vào bình 75.0% · Pha rắn 3.20 mg
6. Dừng cấp NiSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.85 mL · 25.0 °C · Pha rắn 4.67 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NiSO4 — 28.0 s · 19.85 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NiSO4 · 9.80 mL — 31.0 s · 29.39 mL · 25.0 °C · NiSO4 đã vào bình 97.4% · Pha rắn 203 mg
9. Ngừng thêm NiSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.65 mL · 25.0 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.65 mL · 25.0 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.65 mL · 25.0 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.65 mL · 25.0 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Ni(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 262. BaCl2 + MnSO4 · ion_bacl2_mnso4

So sánh kết tủa · BaCl2(aq) + MnSO4(aq) -> BaSO4(s) + MnCl2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận MnSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.327 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 22.3 mg kết tủa.
- 28.88 s · Tiếp nhận MnSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.95e+5 | 4.86 |
| 2 | 19.75 | 0.10 | 3.23e+5 | 10.6 |
| 3 | 20.35 | 0.15 | 3.18e+5 | 16.4 |
| 4 | 20.95 | 0.20 | 3.09e+5 | 22.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho MnSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.73 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 27.73 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.73 mL · 25.0 °C
5. Nhỏ bằng pipet MnSO4 · 0.200 mL — 20.8 s · 27.88 mL · 25.0 °C · MnSO4 đã vào bình 75.0% · Pha rắn 16.0 mg
6. Dừng cấp MnSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.93 mL · 25.0 °C · Pha rắn 23.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp MnSO4 — 28.0 s · 27.93 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch MnSO4 · 1.80 mL — 31.0 s · 29.68 mL · 25.1 °C · MnSO4 đã vào bình 97.4% · Pha rắn 205 mg
9. Ngừng thêm MnSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.73 mL · 25.1 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.73 mL · 25.1 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.73 mL · 25.1 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.73 mL · 25.1 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Mn(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 263. BaCl2 + Al2(SO4)3 · ion_bacl2_al2so43

So sánh kết tủa · 3BaCl2(aq) + Al2(SO4)3(aq) -> 3BaSO4(s) + 2AlCl3(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận Al2(SO4)3
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.196 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 13.4 mg kết tủa.
- 28.88 s · Tiếp nhận Al2(SO4)3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.10e+6 | 2.92 |
| 2 | 19.75 | 0.10 | 1.22e+6 | 6.34 |
| 3 | 20.35 | 0.15 | 1.23e+6 | 9.84 |
| 4 | 20.95 | 0.20 | 1.22e+6 | 13.4 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 700.1 mg, Q/Ksp còn 1.0001.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Al2(SO4)3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 4.25 mL — 8.9 s · 4.25 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 15.0 mL — 16.2 s · 19.25 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 19.25 mL · 25.0 °C
5. Nhỏ bằng pipet Al2(SO4)3 · 0.200 mL — 20.8 s · 19.40 mL · 25.0 °C · Al2(SO4)3 đã vào bình 75.0% · Pha rắn 9.61 mg
6. Dừng cấp Al2(SO4)3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.45 mL · 24.9 °C · Pha rắn 14.0 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Al2(SO4)3 — 28.0 s · 19.45 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Al2(SO4)3 · 9.80 mL — 31.0 s · 28.99 mL · 25.0 °C · Al2(SO4)3 đã vào bình 97.4% · Pha rắn 608 mg
9. Ngừng thêm Al2(SO4)3 và quan sát mẫu sau khi trộn — 33.3 s · 29.25 mL · 24.9 °C · Pha rắn 700 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.24 mL · 24.9 °C · Pha rắn 700 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.24 mL · 24.9 °C · Pha rắn 700 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.24 mL · 24.9 °C · Pha rắn 700 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Al(3+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 264. BaCl2 + Fe2(SO4)3 · ion_bacl2_fe2so43

So sánh kết tủa · 3BaCl2(aq) + Fe2(SO4)3(aq) -> 3BaSO4(s) + 2FeCl3(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận Fe2(SO4)3
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.393 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 26.7 mg kết tủa.
- 28.88 s · Tiếp nhận Fe2(SO4)3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.39e+6 | 5.83 |
| 2 | 19.75 | 0.10 | 1.54e+6 | 12.7 |
| 3 | 20.35 | 0.15 | 1.54e+6 | 19.7 |
| 4 | 20.95 | 0.20 | 1.52e+6 | 26.7 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 700.1 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Fe2(SO4)3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.25 mL — 8.9 s · 9.25 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 15.0 mL — 16.2 s · 24.25 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.25 mL · 25.0 °C
5. Nhỏ bằng pipet Fe2(SO4)3 · 0.200 mL — 20.8 s · 24.40 mL · 25.0 °C · Fe2(SO4)3 đã vào bình 75.0% · Pha rắn 19.2 mg
6. Dừng cấp Fe2(SO4)3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.45 mL · 25.0 °C · Pha rắn 28.0 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Fe2(SO4)3 — 28.0 s · 24.45 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Fe2(SO4)3 · 4.80 mL — 31.0 s · 29.12 mL · 25.4 °C · Fe2(SO4)3 đã vào bình 97.4% · Pha rắn 610 mg
9. Ngừng thêm Fe2(SO4)3 và quan sát mẫu sau khi trộn — 33.3 s · 29.25 mL · 25.5 °C · Pha rắn 700 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.25 mL · 25.5 °C · Pha rắn 700 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.25 mL · 25.5 °C · Pha rắn 700 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.25 mL · 25.5 °C · Pha rắn 700 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Fe(3+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 265. Ba(NO3)2 + Na2SO4 · ion_bano32_na2so4

So sánh kết tủa · Ba(NO3)2(aq) + Na2SO4(aq) -> BaSO4(s) + 2NaNO3(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận Na2SO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.131 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.92 mg kết tủa.
- 28.88 s · Tiếp nhận Na2SO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.49e+5 | 1.94 |
| 2 | 19.75 | 0.10 | 1.66e+5 | 4.23 |
| 3 | 20.35 | 0.15 | 1.65e+5 | 6.56 |
| 4 | 20.95 | 0.20 | 1.63e+5 | 8.92 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0001.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2SO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.6 mL — 8.9 s · 19.65 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 24.65 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.65 mL · 25.0 °C
5. Nhỏ bằng pipet Na2SO4 · 0.200 mL — 20.8 s · 24.80 mL · 25.0 °C · Na2SO4 đã vào bình 75.0% · Pha rắn 6.41 mg
6. Dừng cấp Na2SO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.85 mL · 24.9 °C · Pha rắn 9.34 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2SO4 — 28.0 s · 24.85 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2SO4 · 4.80 mL — 31.0 s · 29.52 mL · 24.9 °C · Na2SO4 đã vào bình 97.4% · Pha rắn 203 mg
9. Ngừng thêm Na2SO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.65 mL · 24.9 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.64 mL · 24.9 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.64 mL · 24.9 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.64 mL · 24.9 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 266. Ba(NO3)2 + (NH4)2SO4 · ion_bano32_nh42so4

So sánh kết tủa · Ba(NO3)2(aq) + (NH4)2SO4(aq) -> BaSO4(s) + 2NH4NO3(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận (NH4)2SO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.327 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 22.3 mg kết tủa.
- 28.88 s · Tiếp nhận (NH4)2SO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.95e+5 | 4.86 |
| 2 | 19.75 | 0.10 | 3.23e+5 | 10.6 |
| 3 | 20.35 | 0.15 | 3.18e+5 | 16.4 |
| 4 | 20.95 | 0.20 | 3.09e+5 | 22.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho (NH4)2SO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.72 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 27.72 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.72 mL · 25.0 °C
5. Nhỏ bằng pipet (NH4)2SO4 · 0.200 mL — 20.8 s · 27.87 mL · 25.0 °C · (NH4)2SO4 đã vào bình 75.0% · Pha rắn 16.0 mg
6. Dừng cấp (NH4)2SO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.92 mL · 25.0 °C · Pha rắn 23.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp (NH4)2SO4 — 28.0 s · 27.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch (NH4)2SO4 · 1.80 mL — 31.0 s · 29.67 mL · 25.0 °C · (NH4)2SO4 đã vào bình 97.4% · Pha rắn 205 mg
9. Ngừng thêm (NH4)2SO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. NH4(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 267. Ba(NO3)2 + CuSO4 · ion_bano32_cuso4

So sánh kết tủa · Ba(NO3)2(aq) + CuSO4(aq) -> BaSO4(s) + Cu(NO3)2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận CuSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.327 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 22.3 mg kết tủa.
- 28.88 s · Tiếp nhận CuSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.95e+5 | 4.86 |
| 2 | 19.75 | 0.10 | 3.24e+5 | 10.6 |
| 3 | 20.35 | 0.15 | 3.19e+5 | 16.4 |
| 4 | 20.95 | 0.20 | 3.10e+5 | 22.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho CuSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.70 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 27.70 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.70 mL · 25.0 °C
5. Nhỏ bằng pipet CuSO4 · 0.200 mL — 20.8 s · 27.85 mL · 25.0 °C · CuSO4 đã vào bình 75.0% · Pha rắn 16.0 mg
6. Dừng cấp CuSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.90 mL · 25.0 °C · Pha rắn 23.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp CuSO4 — 28.0 s · 27.90 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch CuSO4 · 1.80 mL — 31.0 s · 29.65 mL · 25.0 °C · CuSO4 đã vào bình 97.4% · Pha rắn 205 mg
9. Ngừng thêm CuSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.70 mL · 25.0 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.70 mL · 25.0 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.70 mL · 25.0 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.70 mL · 25.0 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Cu(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 268. Ba(NO3)2 + ZnSO4 · ion_bano32_znso4

So sánh kết tủa · Ba(NO3)2(aq) + ZnSO4(aq) -> BaSO4(s) + Zn(NO3)2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận ZnSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.327 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 22.3 mg kết tủa.
- 28.88 s · Tiếp nhận ZnSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.96e+5 | 4.86 |
| 2 | 19.75 | 0.10 | 3.25e+5 | 10.6 |
| 3 | 20.35 | 0.15 | 3.20e+5 | 16.4 |
| 4 | 20.95 | 0.20 | 3.11e+5 | 22.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho ZnSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.66 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 27.66 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.66 mL · 25.0 °C
5. Nhỏ bằng pipet ZnSO4 · 0.200 mL — 20.8 s · 27.81 mL · 25.0 °C · ZnSO4 đã vào bình 75.0% · Pha rắn 16.0 mg
6. Dừng cấp ZnSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.86 mL · 25.0 °C · Pha rắn 23.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp ZnSO4 — 28.0 s · 27.86 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch ZnSO4 · 1.80 mL — 31.0 s · 29.61 mL · 25.0 °C · ZnSO4 đã vào bình 97.4% · Pha rắn 205 mg
9. Ngừng thêm ZnSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.66 mL · 25.0 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.66 mL · 25.0 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.66 mL · 25.0 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.66 mL · 25.0 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Zn(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 269. Ba(NO3)2 + MgSO4 · ion_bano32_mgso4

So sánh kết tủa · Ba(NO3)2(aq) + MgSO4(aq) -> BaSO4(s) + Mg(NO3)2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận MgSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.327 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 22.3 mg kết tủa.
- 28.88 s · Tiếp nhận MgSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.96e+5 | 4.86 |
| 2 | 19.75 | 0.10 | 3.24e+5 | 10.6 |
| 3 | 20.35 | 0.15 | 3.19e+5 | 16.4 |
| 4 | 20.95 | 0.20 | 3.10e+5 | 22.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho MgSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.68 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 27.68 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.68 mL · 25.0 °C
5. Nhỏ bằng pipet MgSO4 · 0.200 mL — 20.8 s · 27.83 mL · 25.0 °C · MgSO4 đã vào bình 75.0% · Pha rắn 16.0 mg
6. Dừng cấp MgSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.88 mL · 25.0 °C · Pha rắn 23.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp MgSO4 — 28.0 s · 27.88 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch MgSO4 · 1.80 mL — 31.0 s · 29.63 mL · 25.0 °C · MgSO4 đã vào bình 97.4% · Pha rắn 205 mg
9. Ngừng thêm MgSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.68 mL · 25.0 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.68 mL · 25.0 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.68 mL · 25.0 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.68 mL · 25.0 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Mg(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 270. Ba(NO3)2 + FeSO4 · ion_bano32_feso4

So sánh kết tủa · Ba(NO3)2(aq) + FeSO4(aq) -> BaSO4(s) + Fe(NO3)2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận FeSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.131 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.92 mg kết tủa.
- 28.88 s · Tiếp nhận FeSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.49e+5 | 1.94 |
| 2 | 19.75 | 0.10 | 1.66e+5 | 4.23 |
| 3 | 20.35 | 0.15 | 1.65e+5 | 6.56 |
| 4 | 20.95 | 0.20 | 1.63e+5 | 8.92 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho FeSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.6 mL — 8.9 s · 19.65 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 24.65 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.65 mL · 25.0 °C
5. Nhỏ bằng pipet FeSO4 · 0.200 mL — 20.8 s · 24.80 mL · 25.0 °C · FeSO4 đã vào bình 75.0% · Pha rắn 6.41 mg
6. Dừng cấp FeSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.85 mL · 25.0 °C · Pha rắn 9.34 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp FeSO4 — 28.0 s · 24.85 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch FeSO4 · 4.80 mL — 31.0 s · 29.52 mL · 25.0 °C · FeSO4 đã vào bình 97.4% · Pha rắn 203 mg
9. Ngừng thêm FeSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.65 mL · 25.0 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.65 mL · 25.0 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.65 mL · 25.0 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.65 mL · 25.0 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Fe(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 271. Ba(NO3)2 + NiSO4 · ion_bano32_niso4

So sánh kết tủa · Ba(NO3)2(aq) + NiSO4(aq) -> BaSO4(s) + Ni(NO3)2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận NiSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.0655 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 4.46 mg kết tủa.
- 28.88 s · Tiếp nhận NiSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.18e+5 | 0.972 |
| 2 | 19.75 | 0.10 | 1.31e+5 | 2.11 |
| 3 | 20.35 | 0.15 | 1.32e+5 | 3.28 |
| 4 | 20.95 | 0.20 | 1.31e+5 | 4.46 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NiSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 14.6 mL — 8.9 s · 14.60 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 19.60 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 19.60 mL · 25.0 °C
5. Nhỏ bằng pipet NiSO4 · 0.200 mL — 20.8 s · 19.75 mL · 25.0 °C · NiSO4 đã vào bình 75.0% · Pha rắn 3.20 mg
6. Dừng cấp NiSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.80 mL · 25.0 °C · Pha rắn 4.67 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NiSO4 — 28.0 s · 19.80 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NiSO4 · 9.80 mL — 31.0 s · 29.34 mL · 25.0 °C · NiSO4 đã vào bình 97.4% · Pha rắn 203 mg
9. Ngừng thêm NiSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.60 mL · 25.0 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.60 mL · 25.0 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.60 mL · 25.0 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.60 mL · 25.0 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Ni(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 272. Ba(NO3)2 + MnSO4 · ion_bano32_mnso4

So sánh kết tủa · Ba(NO3)2(aq) + MnSO4(aq) -> BaSO4(s) + Mn(NO3)2(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận MnSO4
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.327 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 22.3 mg kết tủa.
- 28.88 s · Tiếp nhận MnSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.96e+5 | 4.86 |
| 2 | 19.75 | 0.10 | 3.24e+5 | 10.6 |
| 3 | 20.35 | 0.15 | 3.19e+5 | 16.4 |
| 4 | 20.95 | 0.20 | 3.10e+5 | 22.3 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 233.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho MnSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.68 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 27.68 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.68 mL · 25.0 °C
5. Nhỏ bằng pipet MnSO4 · 0.200 mL — 20.8 s · 27.83 mL · 25.0 °C · MnSO4 đã vào bình 75.0% · Pha rắn 16.0 mg
6. Dừng cấp MnSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.88 mL · 25.0 °C · Pha rắn 23.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp MnSO4 — 28.0 s · 27.88 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch MnSO4 · 1.80 mL — 31.0 s · 29.63 mL · 25.0 °C · MnSO4 đã vào bình 97.4% · Pha rắn 205 mg
9. Ngừng thêm MnSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.68 mL · 25.0 °C · Pha rắn 233 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.68 mL · 25.0 °C · Pha rắn 233 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.68 mL · 25.0 °C · Pha rắn 233 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.68 mL · 25.0 °C · Pha rắn 233 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Mn(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 273. Ba(NO3)2 + Al2(SO4)3 · ion_bano32_al2so43

So sánh kết tủa · 3Ba(NO3)2(aq) + Al2(SO4)3(aq) -> 3BaSO4(s) + 2Al(NO3)3(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận Al2(SO4)3
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.196 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 13.4 mg kết tủa.
- 28.88 s · Tiếp nhận Al2(SO4)3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.12e+6 | 2.92 |
| 2 | 19.75 | 0.10 | 1.24e+6 | 6.34 |
| 3 | 20.35 | 0.15 | 1.25e+6 | 9.84 |
| 4 | 20.95 | 0.20 | 1.24e+6 | 13.4 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 700.1 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Al2(SO4)3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 4.10 mL — 8.9 s · 4.10 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 15.0 mL — 16.2 s · 19.10 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 19.10 mL · 25.0 °C
5. Nhỏ bằng pipet Al2(SO4)3 · 0.200 mL — 20.8 s · 19.25 mL · 25.0 °C · Al2(SO4)3 đã vào bình 75.0% · Pha rắn 9.61 mg
6. Dừng cấp Al2(SO4)3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.30 mL · 25.0 °C · Pha rắn 14.0 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Al2(SO4)3 — 28.0 s · 19.30 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Al2(SO4)3 · 9.80 mL — 31.0 s · 28.84 mL · 25.0 °C · Al2(SO4)3 đã vào bình 97.4% · Pha rắn 608 mg
9. Ngừng thêm Al2(SO4)3 và quan sát mẫu sau khi trộn — 33.3 s · 29.10 mL · 25.0 °C · Pha rắn 700 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.10 mL · 25.0 °C · Pha rắn 700 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.10 mL · 25.0 °C · Pha rắn 700 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.10 mL · 25.0 °C · Pha rắn 700 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Al(3+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 274. Ba(NO3)2 + Fe2(SO4)3 · ion_bano32_fe2so43

So sánh kết tủa · 3Ba(NO3)2(aq) + Fe2(SO4)3(aq) -> 3BaSO4(s) + 2Fe(NO3)3(aq)

**Dạng ion** Ba(2+)(aq) + SO4(2-)(aq) -> BaSO4(s)

**Mô hình** Ba(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.1e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận Fe2(SO4)3
- 19.15 s · Xuất hiện BaSO4 trắng mịn · 0.393 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 26.7 mg kết tủa.
- 28.88 s · Tiếp nhận Fe2(SO4)3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.40e+6 | 5.83 |
| 2 | 19.75 | 0.10 | 1.56e+6 | 12.7 |
| 3 | 20.35 | 0.15 | 1.56e+6 | 19.7 |
| 4 | 20.95 | 0.20 | 1.54e+6 | 26.7 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaSO4 là 700.1 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Fe2(SO4)3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 9.10 mL — 8.9 s · 9.10 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 15.0 mL — 16.2 s · 24.10 mL · 25.0 °C
4. Tìm BaSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.10 mL · 25.0 °C
5. Nhỏ bằng pipet Fe2(SO4)3 · 0.200 mL — 20.8 s · 24.25 mL · 25.0 °C · Fe2(SO4)3 đã vào bình 75.0% · Pha rắn 19.2 mg
6. Dừng cấp Fe2(SO4)3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.30 mL · 25.0 °C · Pha rắn 28.0 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Fe2(SO4)3 — 28.0 s · 24.30 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Fe2(SO4)3 · 4.80 mL — 31.0 s · 28.97 mL · 25.0 °C · Fe2(SO4)3 đã vào bình 97.4% · Pha rắn 610 mg
9. Ngừng thêm Fe2(SO4)3 và quan sát mẫu sau khi trộn — 33.3 s · 29.10 mL · 25.0 °C · Pha rắn 700 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.10 mL · 25.0 °C · Pha rắn 700 mg
11. Phân biệt BaSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.10 mL · 25.0 °C · Pha rắn 700 mg
12. So sánh lượng BaSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.10 mL · 25.0 °C · Pha rắn 700 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaSO4 trắng mịn.

**Giải thích** Ba(2+) và SO4(2-) tạo BaSO4 ít tan. Fe(3+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 275. SrCl2 + Na2SO4 · ion_srcl2_na2so4

So sánh kết tủa · SrCl2(aq) + Na2SO4(aq) -> SrSO4(s) + 2NaCl(aq)

**Dạng ion** Sr(2+)(aq) + SO4(2-)(aq) -> SrSO4(s)

**Mô hình** Sr(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2.8e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận Na2SO4
- 19.15 s · Xuất hiện SrSO4 trắng mịn · 0.101 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.98 mg kết tủa.
- 28.88 s · Tiếp nhận Na2SO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 58.2 | 1.50 |
| 2 | 19.75 | 0.10 | 65.5 | 3.30 |
| 3 | 20.35 | 0.15 | 65.6 | 5.13 |
| 4 | 20.95 | 0.20 | 64.8 | 6.98 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrSO4 là 180.8 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2SO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.73 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 24.73 mL · 25.0 °C
4. Tìm SrSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.73 mL · 25.0 °C
5. Nhỏ bằng pipet Na2SO4 · 0.200 mL — 20.8 s · 24.88 mL · 25.0 °C · Na2SO4 đã vào bình 75.0% · Pha rắn 5.01 mg
6. Dừng cấp Na2SO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.93 mL · 25.0 °C · Pha rắn 7.31 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2SO4 — 28.0 s · 24.93 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2SO4 · 4.80 mL — 31.0 s · 29.61 mL · 25.0 °C · Na2SO4 đã vào bình 97.4% · Pha rắn 159 mg
9. Ngừng thêm Na2SO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.73 mL · 25.0 °C · Pha rắn 181 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.73 mL · 25.0 °C · Pha rắn 181 mg
11. Phân biệt SrSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.73 mL · 25.0 °C · Pha rắn 181 mg
12. So sánh lượng SrSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.73 mL · 25.0 °C · Pha rắn 181 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrSO4 trắng mịn.

**Giải thích** Sr(2+) và SO4(2-) tạo SrSO4 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 276. SrCl2 + (NH4)2SO4 · ion_srcl2_nh42so4

So sánh kết tủa · SrCl2(aq) + (NH4)2SO4(aq) -> SrSO4(s) + 2NH4Cl(aq)

**Dạng ion** Sr(2+)(aq) + SO4(2-)(aq) -> SrSO4(s)

**Mô hình** Sr(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2.8e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận (NH4)2SO4
- 19.15 s · Xuất hiện SrSO4 trắng mịn · 0.255 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 17.5 mg kết tủa.
- 28.88 s · Tiếp nhận (NH4)2SO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 115 | 3.79 |
| 2 | 19.75 | 0.10 | 127 | 8.28 |
| 3 | 20.35 | 0.15 | 125 | 12.9 |
| 4 | 20.95 | 0.20 | 122 | 17.5 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrSO4 là 180.8 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho (NH4)2SO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.80 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 27.80 mL · 25.0 °C
4. Tìm SrSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.80 mL · 25.0 °C
5. Nhỏ bằng pipet (NH4)2SO4 · 0.200 mL — 20.8 s · 27.95 mL · 25.0 °C · (NH4)2SO4 đã vào bình 75.0% · Pha rắn 12.6 mg
6. Dừng cấp (NH4)2SO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.00 mL · 25.0 °C · Pha rắn 18.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp (NH4)2SO4 — 28.0 s · 28.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch (NH4)2SO4 · 1.80 mL — 31.0 s · 29.75 mL · 25.0 °C · (NH4)2SO4 đã vào bình 97.4% · Pha rắn 161 mg
9. Ngừng thêm (NH4)2SO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.0 °C · Pha rắn 181 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.80 mL · 25.0 °C · Pha rắn 181 mg
11. Phân biệt SrSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.80 mL · 25.0 °C · Pha rắn 181 mg
12. So sánh lượng SrSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.80 mL · 25.0 °C · Pha rắn 181 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrSO4 trắng mịn.

**Giải thích** Sr(2+) và SO4(2-) tạo SrSO4 ít tan. NH4(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 277. SrCl2 + CuSO4 · ion_srcl2_cuso4

So sánh kết tủa · SrCl2(aq) + CuSO4(aq) -> SrSO4(s) + CuCl2(aq)

**Dạng ion** Sr(2+)(aq) + SO4(2-)(aq) -> SrSO4(s)

**Mô hình** Sr(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2.8e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận CuSO4
- 19.15 s · Xuất hiện SrSO4 trắng mịn · 0.255 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 17.5 mg kết tủa.
- 28.88 s · Tiếp nhận CuSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 115 | 3.79 |
| 2 | 19.75 | 0.10 | 127 | 8.28 |
| 3 | 20.35 | 0.15 | 126 | 12.9 |
| 4 | 20.95 | 0.20 | 122 | 17.5 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrSO4 là 180.8 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho CuSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.78 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 27.78 mL · 25.0 °C
4. Tìm SrSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.78 mL · 25.0 °C
5. Nhỏ bằng pipet CuSO4 · 0.200 mL — 20.8 s · 27.93 mL · 25.0 °C · CuSO4 đã vào bình 75.0% · Pha rắn 12.6 mg
6. Dừng cấp CuSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.98 mL · 25.0 °C · Pha rắn 18.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp CuSO4 — 28.0 s · 27.98 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch CuSO4 · 1.80 mL — 31.0 s · 29.73 mL · 25.0 °C · CuSO4 đã vào bình 97.4% · Pha rắn 161 mg
9. Ngừng thêm CuSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.78 mL · 25.0 °C · Pha rắn 181 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.78 mL · 25.0 °C · Pha rắn 181 mg
11. Phân biệt SrSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.78 mL · 25.0 °C · Pha rắn 181 mg
12. So sánh lượng SrSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.78 mL · 25.0 °C · Pha rắn 181 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrSO4 trắng mịn.

**Giải thích** Sr(2+) và SO4(2-) tạo SrSO4 ít tan. Cu(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 278. SrCl2 + ZnSO4 · ion_srcl2_znso4

So sánh kết tủa · SrCl2(aq) + ZnSO4(aq) -> SrSO4(s) + ZnCl2(aq)

**Dạng ion** Sr(2+)(aq) + SO4(2-)(aq) -> SrSO4(s)

**Mô hình** Sr(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2.8e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận ZnSO4
- 19.15 s · Xuất hiện SrSO4 trắng mịn · 0.255 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 17.5 mg kết tủa.
- 28.88 s · Tiếp nhận ZnSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 116 | 3.79 |
| 2 | 19.75 | 0.10 | 128 | 8.28 |
| 3 | 20.35 | 0.15 | 126 | 12.9 |
| 4 | 20.95 | 0.20 | 122 | 17.5 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrSO4 là 180.8 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho ZnSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.7 mL — 8.9 s · 25.74 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 27.74 mL · 25.0 °C
4. Tìm SrSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.74 mL · 25.0 °C
5. Nhỏ bằng pipet ZnSO4 · 0.200 mL — 20.8 s · 27.89 mL · 25.0 °C · ZnSO4 đã vào bình 75.0% · Pha rắn 12.6 mg
6. Dừng cấp ZnSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.94 mL · 25.0 °C · Pha rắn 18.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp ZnSO4 — 28.0 s · 27.94 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch ZnSO4 · 1.80 mL — 31.0 s · 29.69 mL · 25.0 °C · ZnSO4 đã vào bình 97.4% · Pha rắn 161 mg
9. Ngừng thêm ZnSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.74 mL · 25.0 °C · Pha rắn 181 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.74 mL · 25.0 °C · Pha rắn 181 mg
11. Phân biệt SrSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.74 mL · 25.0 °C · Pha rắn 181 mg
12. So sánh lượng SrSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.74 mL · 25.0 °C · Pha rắn 181 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrSO4 trắng mịn.

**Giải thích** Sr(2+) và SO4(2-) tạo SrSO4 ít tan. Zn(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 279. SrCl2 + MgSO4 · ion_srcl2_mgso4

So sánh kết tủa · SrCl2(aq) + MgSO4(aq) -> SrSO4(s) + MgCl2(aq)

**Dạng ion** Sr(2+)(aq) + SO4(2-)(aq) -> SrSO4(s)

**Mô hình** Sr(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2.8e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận MgSO4
- 19.15 s · Xuất hiện SrSO4 trắng mịn · 0.255 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 17.5 mg kết tủa.
- 28.88 s · Tiếp nhận MgSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 115 | 3.79 |
| 2 | 19.75 | 0.10 | 127 | 8.28 |
| 3 | 20.35 | 0.15 | 126 | 12.9 |
| 4 | 20.95 | 0.20 | 122 | 17.5 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrSO4 là 180.8 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho MgSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.76 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 27.76 mL · 25.0 °C
4. Tìm SrSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.76 mL · 25.0 °C
5. Nhỏ bằng pipet MgSO4 · 0.200 mL — 20.8 s · 27.91 mL · 25.0 °C · MgSO4 đã vào bình 75.0% · Pha rắn 12.6 mg
6. Dừng cấp MgSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.96 mL · 25.0 °C · Pha rắn 18.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp MgSO4 — 28.0 s · 27.96 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch MgSO4 · 1.80 mL — 31.0 s · 29.71 mL · 25.0 °C · MgSO4 đã vào bình 97.4% · Pha rắn 161 mg
9. Ngừng thêm MgSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.76 mL · 25.0 °C · Pha rắn 181 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.76 mL · 25.0 °C · Pha rắn 181 mg
11. Phân biệt SrSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.76 mL · 25.0 °C · Pha rắn 181 mg
12. So sánh lượng SrSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.76 mL · 25.0 °C · Pha rắn 181 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrSO4 trắng mịn.

**Giải thích** Sr(2+) và SO4(2-) tạo SrSO4 ít tan. Mg(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 280. SrCl2 + FeSO4 · ion_srcl2_feso4

So sánh kết tủa · SrCl2(aq) + FeSO4(aq) -> SrSO4(s) + FeCl2(aq)

**Dạng ion** Sr(2+)(aq) + SO4(2-)(aq) -> SrSO4(s)

**Mô hình** Sr(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2.8e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận FeSO4
- 19.15 s · Xuất hiện SrSO4 trắng mịn · 0.101 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.98 mg kết tủa.
- 28.88 s · Tiếp nhận FeSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 58.2 | 1.50 |
| 2 | 19.75 | 0.10 | 65.5 | 3.30 |
| 3 | 20.35 | 0.15 | 65.6 | 5.13 |
| 4 | 20.95 | 0.20 | 64.8 | 6.98 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrSO4 là 180.8 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho FeSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.73 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 24.73 mL · 25.0 °C
4. Tìm SrSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.73 mL · 25.0 °C
5. Nhỏ bằng pipet FeSO4 · 0.200 mL — 20.8 s · 24.88 mL · 25.0 °C · FeSO4 đã vào bình 75.0% · Pha rắn 5.01 mg
6. Dừng cấp FeSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.93 mL · 25.0 °C · Pha rắn 7.31 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp FeSO4 — 28.0 s · 24.93 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch FeSO4 · 4.80 mL — 31.0 s · 29.61 mL · 25.0 °C · FeSO4 đã vào bình 97.4% · Pha rắn 159 mg
9. Ngừng thêm FeSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.73 mL · 25.0 °C · Pha rắn 181 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.73 mL · 25.0 °C · Pha rắn 181 mg
11. Phân biệt SrSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.73 mL · 25.0 °C · Pha rắn 181 mg
12. So sánh lượng SrSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.73 mL · 25.0 °C · Pha rắn 181 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrSO4 trắng mịn.

**Giải thích** Sr(2+) và SO4(2-) tạo SrSO4 ít tan. Fe(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 281. SrCl2 + NiSO4 · ion_srcl2_niso4

So sánh kết tủa · SrCl2(aq) + NiSO4(aq) -> SrSO4(s) + NiCl2(aq)

**Dạng ion** Sr(2+)(aq) + SO4(2-)(aq) -> SrSO4(s)

**Mô hình** Sr(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2.8e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận NiSO4
- 19.15 s · Xuất hiện SrSO4 trắng mịn · 0.0504 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 3.49 mg kết tủa.
- 28.88 s · Tiếp nhận NiSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 45.9 | 0.748 |
| 2 | 19.75 | 0.10 | 52.0 | 1.64 |
| 3 | 20.35 | 0.15 | 52.3 | 2.56 |
| 4 | 20.95 | 0.20 | 51.9 | 3.49 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrSO4 là 180.8 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NiSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.68 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 19.68 mL · 25.0 °C
4. Tìm SrSO4 tại vùng giọt chạm mẫu — 18.3 s · 19.68 mL · 25.0 °C
5. Nhỏ bằng pipet NiSO4 · 0.200 mL — 20.8 s · 19.83 mL · 25.0 °C · NiSO4 đã vào bình 75.0% · Pha rắn 2.50 mg
6. Dừng cấp NiSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.88 mL · 25.0 °C · Pha rắn 3.65 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NiSO4 — 28.0 s · 19.88 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NiSO4 · 9.80 mL — 31.0 s · 29.43 mL · 25.0 °C · NiSO4 đã vào bình 97.4% · Pha rắn 159 mg
9. Ngừng thêm NiSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.68 mL · 25.0 °C · Pha rắn 181 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.68 mL · 25.0 °C · Pha rắn 181 mg
11. Phân biệt SrSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.68 mL · 25.0 °C · Pha rắn 181 mg
12. So sánh lượng SrSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.68 mL · 25.0 °C · Pha rắn 181 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrSO4 trắng mịn.

**Giải thích** Sr(2+) và SO4(2-) tạo SrSO4 ít tan. Ni(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 282. SrCl2 + MnSO4 · ion_srcl2_mnso4

So sánh kết tủa · SrCl2(aq) + MnSO4(aq) -> SrSO4(s) + MnCl2(aq)

**Dạng ion** Sr(2+)(aq) + SO4(2-)(aq) -> SrSO4(s)

**Mô hình** Sr(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2.8e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận MnSO4
- 19.15 s · Xuất hiện SrSO4 trắng mịn · 0.255 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 17.5 mg kết tủa.
- 28.88 s · Tiếp nhận MnSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 115 | 3.79 |
| 2 | 19.75 | 0.10 | 127 | 8.28 |
| 3 | 20.35 | 0.15 | 126 | 12.9 |
| 4 | 20.95 | 0.20 | 122 | 17.5 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrSO4 là 180.8 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho MnSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.76 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 27.76 mL · 25.0 °C
4. Tìm SrSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.76 mL · 25.0 °C
5. Nhỏ bằng pipet MnSO4 · 0.200 mL — 20.8 s · 27.91 mL · 25.0 °C · MnSO4 đã vào bình 75.0% · Pha rắn 12.6 mg
6. Dừng cấp MnSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.96 mL · 25.0 °C · Pha rắn 18.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp MnSO4 — 28.0 s · 27.96 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch MnSO4 · 1.80 mL — 31.0 s · 29.71 mL · 25.0 °C · MnSO4 đã vào bình 97.4% · Pha rắn 161 mg
9. Ngừng thêm MnSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.76 mL · 25.0 °C · Pha rắn 181 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.76 mL · 25.0 °C · Pha rắn 181 mg
11. Phân biệt SrSO4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.76 mL · 25.0 °C · Pha rắn 181 mg
12. So sánh lượng SrSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.76 mL · 25.0 °C · Pha rắn 181 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrSO4 trắng mịn.

**Giải thích** Sr(2+) và SO4(2-) tạo SrSO4 ít tan. Mn(2+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 283. Pb(NO3)2 + (NH4)2SO4 · ion_pbno32_nh42so4

So sánh kết tủa · Pb(NO3)2(aq) + (NH4)2SO4(aq) -> PbSO4(s) + 2NH4NO3(aq)

**Dạng ion** Pb(2+)(aq) + SO4(2-)(aq) -> PbSO4(s)

**Mô hình** Pb(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận (NH4)2SO4
- 19.15 s · Xuất hiện PbSO4 trắng · 0.425 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 29.0 mg kết tủa.
- 28.88 s · Tiếp nhận (NH4)2SO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.80e+3 | 6.31 |
| 2 | 19.75 | 0.10 | 1.98e+3 | 13.7 |
| 3 | 20.35 | 0.15 | 1.95e+3 | 21.3 |
| 4 | 20.95 | 0.20 | 1.89e+3 | 29.0 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng PbSO4 là 302.0 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho (NH4)2SO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.72 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 27.72 mL · 25.0 °C
4. Tìm PbSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.72 mL · 25.0 °C
5. Nhỏ bằng pipet (NH4)2SO4 · 0.200 mL — 20.8 s · 27.87 mL · 25.0 °C · (NH4)2SO4 đã vào bình 75.0% · Pha rắn 20.8 mg
6. Dừng cấp (NH4)2SO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.92 mL · 25.0 °C · Pha rắn 30.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp (NH4)2SO4 — 28.0 s · 27.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch (NH4)2SO4 · 1.80 mL — 31.0 s · 29.67 mL · 25.0 °C · (NH4)2SO4 đã vào bình 97.4% · Pha rắn 266 mg
9. Ngừng thêm (NH4)2SO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 302 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 302 mg
11. Phân biệt PbSO4 trắng với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 302 mg
12. So sánh lượng PbSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 302 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa PbSO4 trắng.

**Giải thích** Pb(2+) và SO4(2-) tạo PbSO4 ít tan. NH4(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 284. Pb(NO3)2 + CuSO4 · ion_pbno32_cuso4

So sánh kết tủa · Pb(NO3)2(aq) + CuSO4(aq) -> PbSO4(s) + Cu(NO3)2(aq)

**Dạng ion** Pb(2+)(aq) + SO4(2-)(aq) -> PbSO4(s)

**Mô hình** Pb(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận CuSO4
- 19.15 s · Xuất hiện PbSO4 trắng · 0.425 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 29.0 mg kết tủa.
- 28.88 s · Tiếp nhận CuSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.80e+3 | 6.31 |
| 2 | 19.75 | 0.10 | 1.98e+3 | 13.7 |
| 3 | 20.35 | 0.15 | 1.95e+3 | 21.3 |
| 4 | 20.95 | 0.20 | 1.89e+3 | 29.0 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng PbSO4 là 302.0 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho CuSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.70 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 27.70 mL · 25.0 °C
4. Tìm PbSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.70 mL · 25.0 °C
5. Nhỏ bằng pipet CuSO4 · 0.200 mL — 20.8 s · 27.85 mL · 25.0 °C · CuSO4 đã vào bình 75.0% · Pha rắn 20.8 mg
6. Dừng cấp CuSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.90 mL · 25.0 °C · Pha rắn 30.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp CuSO4 — 28.0 s · 27.90 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch CuSO4 · 1.80 mL — 31.0 s · 29.65 mL · 25.0 °C · CuSO4 đã vào bình 97.4% · Pha rắn 266 mg
9. Ngừng thêm CuSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.70 mL · 25.0 °C · Pha rắn 302 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.70 mL · 25.0 °C · Pha rắn 302 mg
11. Phân biệt PbSO4 trắng với màu dung dịch phía trên — 39.4 s · 29.70 mL · 25.0 °C · Pha rắn 302 mg
12. So sánh lượng PbSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.70 mL · 25.0 °C · Pha rắn 302 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa PbSO4 trắng.

**Giải thích** Pb(2+) và SO4(2-) tạo PbSO4 ít tan. Cu(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 285. Pb(NO3)2 + ZnSO4 · ion_pbno32_znso4

So sánh kết tủa · Pb(NO3)2(aq) + ZnSO4(aq) -> PbSO4(s) + Zn(NO3)2(aq)

**Dạng ion** Pb(2+)(aq) + SO4(2-)(aq) -> PbSO4(s)

**Mô hình** Pb(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận ZnSO4
- 19.15 s · Xuất hiện PbSO4 trắng · 0.425 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 29.0 mg kết tủa.
- 28.88 s · Tiếp nhận ZnSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.81e+3 | 6.31 |
| 2 | 19.75 | 0.10 | 1.98e+3 | 13.7 |
| 3 | 20.35 | 0.15 | 1.95e+3 | 21.3 |
| 4 | 20.95 | 0.20 | 1.90e+3 | 29.0 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng PbSO4 là 302.0 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho ZnSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.66 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 27.66 mL · 25.0 °C
4. Tìm PbSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.66 mL · 25.0 °C
5. Nhỏ bằng pipet ZnSO4 · 0.200 mL — 20.8 s · 27.81 mL · 25.0 °C · ZnSO4 đã vào bình 75.0% · Pha rắn 20.8 mg
6. Dừng cấp ZnSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.86 mL · 25.0 °C · Pha rắn 30.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp ZnSO4 — 28.0 s · 27.86 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch ZnSO4 · 1.80 mL — 31.0 s · 29.61 mL · 25.0 °C · ZnSO4 đã vào bình 97.4% · Pha rắn 266 mg
9. Ngừng thêm ZnSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.66 mL · 25.0 °C · Pha rắn 302 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.66 mL · 25.0 °C · Pha rắn 302 mg
11. Phân biệt PbSO4 trắng với màu dung dịch phía trên — 39.4 s · 29.66 mL · 25.0 °C · Pha rắn 302 mg
12. So sánh lượng PbSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.66 mL · 25.0 °C · Pha rắn 302 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa PbSO4 trắng.

**Giải thích** Pb(2+) và SO4(2-) tạo PbSO4 ít tan. Zn(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 286. Pb(NO3)2 + MgSO4 · ion_pbno32_mgso4

So sánh kết tủa · Pb(NO3)2(aq) + MgSO4(aq) -> PbSO4(s) + Mg(NO3)2(aq)

**Dạng ion** Pb(2+)(aq) + SO4(2-)(aq) -> PbSO4(s)

**Mô hình** Pb(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận MgSO4
- 19.15 s · Xuất hiện PbSO4 trắng · 0.425 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 29.0 mg kết tủa.
- 28.88 s · Tiếp nhận MgSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.81e+3 | 6.31 |
| 2 | 19.75 | 0.10 | 1.98e+3 | 13.7 |
| 3 | 20.35 | 0.15 | 1.95e+3 | 21.3 |
| 4 | 20.95 | 0.20 | 1.90e+3 | 29.0 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng PbSO4 là 302.0 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho MgSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.68 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 27.68 mL · 25.0 °C
4. Tìm PbSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.68 mL · 25.0 °C
5. Nhỏ bằng pipet MgSO4 · 0.200 mL — 20.8 s · 27.83 mL · 25.0 °C · MgSO4 đã vào bình 75.0% · Pha rắn 20.8 mg
6. Dừng cấp MgSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.88 mL · 25.0 °C · Pha rắn 30.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp MgSO4 — 28.0 s · 27.88 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch MgSO4 · 1.80 mL — 31.0 s · 29.63 mL · 25.0 °C · MgSO4 đã vào bình 97.4% · Pha rắn 266 mg
9. Ngừng thêm MgSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.68 mL · 25.0 °C · Pha rắn 302 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.68 mL · 25.0 °C · Pha rắn 302 mg
11. Phân biệt PbSO4 trắng với màu dung dịch phía trên — 39.4 s · 29.68 mL · 25.0 °C · Pha rắn 302 mg
12. So sánh lượng PbSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.68 mL · 25.0 °C · Pha rắn 302 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa PbSO4 trắng.

**Giải thích** Pb(2+) và SO4(2-) tạo PbSO4 ít tan. Mg(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 287. Pb(NO3)2 + FeSO4 · ion_pbno32_feso4

So sánh kết tủa · Pb(NO3)2(aq) + FeSO4(aq) -> PbSO4(s) + Fe(NO3)2(aq)

**Dạng ion** Pb(2+)(aq) + SO4(2-)(aq) -> PbSO4(s)

**Mô hình** Pb(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận FeSO4
- 19.15 s · Xuất hiện PbSO4 trắng · 0.170 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 11.6 mg kết tủa.
- 28.88 s · Tiếp nhận FeSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 911 | 2.52 |
| 2 | 19.75 | 0.10 | 1.01e+3 | 5.49 |
| 3 | 20.35 | 0.15 | 1.01e+3 | 8.52 |
| 4 | 20.95 | 0.20 | 1.00e+3 | 11.6 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng PbSO4 là 302.0 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho FeSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.6 mL — 8.9 s · 19.65 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 24.65 mL · 25.0 °C
4. Tìm PbSO4 tại vùng giọt chạm mẫu — 18.3 s · 24.65 mL · 25.0 °C
5. Nhỏ bằng pipet FeSO4 · 0.200 mL — 20.8 s · 24.80 mL · 25.0 °C · FeSO4 đã vào bình 75.0% · Pha rắn 8.32 mg
6. Dừng cấp FeSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.85 mL · 25.0 °C · Pha rắn 12.1 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp FeSO4 — 28.0 s · 24.85 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch FeSO4 · 4.80 mL — 31.0 s · 29.52 mL · 25.0 °C · FeSO4 đã vào bình 97.4% · Pha rắn 264 mg
9. Ngừng thêm FeSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.65 mL · 25.0 °C · Pha rắn 302 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.65 mL · 25.0 °C · Pha rắn 302 mg
11. Phân biệt PbSO4 trắng với màu dung dịch phía trên — 39.4 s · 29.65 mL · 25.0 °C · Pha rắn 302 mg
12. So sánh lượng PbSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.65 mL · 25.0 °C · Pha rắn 302 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa PbSO4 trắng.

**Giải thích** Pb(2+) và SO4(2-) tạo PbSO4 ít tan. Fe(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 288. Pb(NO3)2 + NiSO4 · ion_pbno32_niso4

So sánh kết tủa · Pb(NO3)2(aq) + NiSO4(aq) -> PbSO4(s) + Ni(NO3)2(aq)

**Dạng ion** Pb(2+)(aq) + SO4(2-)(aq) -> PbSO4(s)

**Mô hình** Pb(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận NiSO4
- 19.15 s · Xuất hiện PbSO4 trắng · 0.0850 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 5.79 mg kết tủa.
- 28.88 s · Tiếp nhận NiSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 720 | 1.26 |
| 2 | 19.75 | 0.10 | 803 | 2.75 |
| 3 | 20.35 | 0.15 | 806 | 4.26 |
| 4 | 20.95 | 0.20 | 799 | 5.79 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng PbSO4 là 302.1 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NiSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 14.6 mL — 8.9 s · 14.60 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 19.60 mL · 25.0 °C
4. Tìm PbSO4 tại vùng giọt chạm mẫu — 18.3 s · 19.60 mL · 25.0 °C
5. Nhỏ bằng pipet NiSO4 · 0.200 mL — 20.8 s · 19.75 mL · 25.0 °C · NiSO4 đã vào bình 75.0% · Pha rắn 4.16 mg
6. Dừng cấp NiSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 19.80 mL · 25.0 °C · Pha rắn 6.06 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NiSO4 — 28.0 s · 19.80 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NiSO4 · 9.80 mL — 31.0 s · 29.34 mL · 25.0 °C · NiSO4 đã vào bình 97.4% · Pha rắn 263 mg
9. Ngừng thêm NiSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.60 mL · 25.0 °C · Pha rắn 302 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.60 mL · 25.0 °C · Pha rắn 302 mg
11. Phân biệt PbSO4 trắng với màu dung dịch phía trên — 39.4 s · 29.60 mL · 25.0 °C · Pha rắn 302 mg
12. So sánh lượng PbSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.60 mL · 25.0 °C · Pha rắn 302 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa PbSO4 trắng.

**Giải thích** Pb(2+) và SO4(2-) tạo PbSO4 ít tan. Ni(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 289. Pb(NO3)2 + MnSO4 · ion_pbno32_mnso4

So sánh kết tủa · Pb(NO3)2(aq) + MnSO4(aq) -> PbSO4(s) + Mn(NO3)2(aq)

**Dạng ion** Pb(2+)(aq) + SO4(2-)(aq) -> PbSO4(s)

**Mô hình** Pb(2+) và SO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.15 s · Tiếp nhận MnSO4
- 19.15 s · Xuất hiện PbSO4 trắng · 0.425 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 29.0 mg kết tủa.
- 28.88 s · Tiếp nhận MnSO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.81e+3 | 6.31 |
| 2 | 19.75 | 0.10 | 1.98e+3 | 13.7 |
| 3 | 20.35 | 0.15 | 1.95e+3 | 21.3 |
| 4 | 20.95 | 0.20 | 1.90e+3 | 29.0 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng PbSO4 là 302.0 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho MnSO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.68 mL · 25.0 °C
3. Rót dung dịch Pb(NO3)2 · 5.00 mL — 16.2 s · 27.68 mL · 25.0 °C
4. Tìm PbSO4 tại vùng giọt chạm mẫu — 18.3 s · 27.68 mL · 25.0 °C
5. Nhỏ bằng pipet MnSO4 · 0.200 mL — 20.8 s · 27.83 mL · 25.0 °C · MnSO4 đã vào bình 75.0% · Pha rắn 20.8 mg
6. Dừng cấp MnSO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.88 mL · 25.0 °C · Pha rắn 30.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp MnSO4 — 28.0 s · 27.88 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch MnSO4 · 1.80 mL — 31.0 s · 29.63 mL · 25.0 °C · MnSO4 đã vào bình 97.4% · Pha rắn 266 mg
9. Ngừng thêm MnSO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.68 mL · 25.0 °C · Pha rắn 302 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.68 mL · 25.0 °C · Pha rắn 302 mg
11. Phân biệt PbSO4 trắng với màu dung dịch phía trên — 39.4 s · 29.68 mL · 25.0 °C · Pha rắn 302 mg
12. So sánh lượng PbSO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.68 mL · 25.0 °C · Pha rắn 302 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa PbSO4 trắng.

**Giải thích** Pb(2+) và SO4(2-) tạo PbSO4 ít tan. Mn(2+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 290. CuSO4 + KOH · ion_cuso4_koh

So sánh kết tủa · CuSO4(aq) + 2KOH(aq) -> Cu(OH)2(s) + K2SO4(aq)

**Dạng ion** Cu(2+)(aq) + 2OH(-)(aq) -> Cu(OH)2(s)

**Mô hình** Cu(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 4.365158322401665e-20.

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Cu(OH)2 xanh lam dạng keo · 0.133 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.25 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 79.4 | 1.98 |
| 2 | 19.75 | 0.10 | 92.6 | 4.36 |
| 3 | 20.35 | 0.15 | 94.3 | 6.79 |
| 4 | 20.95 | 0.20 | 94.6 | 9.25 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Cu(OH)2 là 97.53 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.68.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.80 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 2.00 mL — 16.2 s · 27.80 mL · 25.0 °C
4. Tìm Cu(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.80 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.95 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 6.63 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.00 mL · 25.0 °C · Pha rắn 9.69 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 28.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.75 mL · 25.2 °C · KOH đã vào bình 97.4% · Pha rắn 85.7 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.3 °C · Pha rắn 97.5 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.79 mL · 25.3 °C · Pha rắn 97.5 mg
11. Phân biệt Cu(OH)2 xanh lam dạng keo với màu dung dịch phía trên — 39.4 s · 29.79 mL · 25.3 °C · Pha rắn 97.5 mg
12. So sánh lượng Cu(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.79 mL · 25.2 °C · Pha rắn 97.5 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Cu(OH)2 xanh lam dạng keo.

**Giải thích** Cu(2+) và OH(-) tạo Cu(OH)2 ít tan. K(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 291. Cu(NO3)2 + NaOH · ion_cuno32_naoh

So sánh kết tủa · Cu(NO3)2(aq) + 2NaOH(aq) -> Cu(OH)2(s) + 2NaNO3(aq)

**Dạng ion** Cu(2+)(aq) + 2OH(-)(aq) -> Cu(OH)2(s)

**Mô hình** Cu(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 4.365158322401665e-20.

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Cu(NO3)2
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Cu(OH)2 xanh lam dạng keo · 0.133 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.25 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 79.5 | 1.98 |
| 2 | 19.75 | 0.10 | 92.7 | 4.36 |
| 3 | 20.35 | 0.15 | 94.5 | 6.79 |
| 4 | 20.95 | 0.20 | 94.7 | 9.25 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Cu(OH)2 là 97.53 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.68.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.76 mL · 25.0 °C
3. Rót dung dịch Cu(NO3)2 · 2.00 mL — 16.2 s · 27.76 mL · 25.0 °C
4. Tìm Cu(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.76 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.91 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 6.63 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.96 mL · 25.0 °C · Pha rắn 9.69 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 27.96 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.71 mL · 25.3 °C · NaOH đã vào bình 97.4% · Pha rắn 85.7 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.76 mL · 25.3 °C · Pha rắn 97.5 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.76 mL · 25.3 °C · Pha rắn 97.5 mg
11. Phân biệt Cu(OH)2 xanh lam dạng keo với màu dung dịch phía trên — 39.4 s · 29.76 mL · 25.3 °C · Pha rắn 97.5 mg
12. So sánh lượng Cu(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.76 mL · 25.3 °C · Pha rắn 97.5 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Cu(OH)2 xanh lam dạng keo.

**Giải thích** Cu(2+) và OH(-) tạo Cu(OH)2 ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 292. Cu(NO3)2 + KOH · ion_cuno32_koh

So sánh kết tủa · Cu(NO3)2(aq) + 2KOH(aq) -> Cu(OH)2(s) + 2KNO3(aq)

**Dạng ion** Cu(2+)(aq) + 2OH(-)(aq) -> Cu(OH)2(s)

**Mô hình** Cu(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 4.365158322401665e-20.

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Cu(NO3)2
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Cu(OH)2 xanh lam dạng keo · 0.133 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.25 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 79.6 | 1.98 |
| 2 | 19.75 | 0.10 | 92.8 | 4.36 |
| 3 | 20.35 | 0.15 | 94.5 | 6.79 |
| 4 | 20.95 | 0.20 | 94.8 | 9.25 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Cu(OH)2 là 97.53 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.68.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.7 mL — 8.9 s · 25.74 mL · 25.0 °C
3. Rót dung dịch Cu(NO3)2 · 2.00 mL — 16.2 s · 27.74 mL · 25.0 °C
4. Tìm Cu(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.74 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.89 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 6.63 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.94 mL · 25.0 °C · Pha rắn 9.69 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 27.94 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.69 mL · 25.3 °C · KOH đã vào bình 97.4% · Pha rắn 85.7 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.74 mL · 25.3 °C · Pha rắn 97.5 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.74 mL · 25.3 °C · Pha rắn 97.5 mg
11. Phân biệt Cu(OH)2 xanh lam dạng keo với màu dung dịch phía trên — 39.4 s · 29.74 mL · 25.3 °C · Pha rắn 97.5 mg
12. So sánh lượng Cu(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.74 mL · 25.3 °C · Pha rắn 97.5 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Cu(OH)2 xanh lam dạng keo.

**Giải thích** Cu(2+) và OH(-) tạo Cu(OH)2 ít tan. K(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 293. CuCl2 + NaOH · ion_cucl2_naoh

So sánh kết tủa · CuCl2(aq) + 2NaOH(aq) -> Cu(OH)2(s) + 2NaCl(aq)

**Dạng ion** Cu(2+)(aq) + 2OH(-)(aq) -> Cu(OH)2(s)

**Mô hình** Cu(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 4.365158322401665e-20.

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuCl2
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Cu(OH)2 xanh lam dạng keo · 0.133 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.25 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 79.5 | 1.98 |
| 2 | 19.75 | 0.10 | 92.7 | 4.36 |
| 3 | 20.35 | 0.15 | 94.4 | 6.79 |
| 4 | 20.95 | 0.20 | 94.7 | 9.25 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Cu(OH)2 là 97.53 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.68.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.77 mL · 25.0 °C
3. Rót dung dịch CuCl2 · 5.00 mL — 16.2 s · 27.77 mL · 25.0 °C
4. Tìm Cu(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.77 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.92 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 6.63 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.97 mL · 25.0 °C · Pha rắn 9.69 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 27.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.72 mL · 25.3 °C · NaOH đã vào bình 97.4% · Pha rắn 85.7 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.3 °C · Pha rắn 97.5 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.3 °C · Pha rắn 97.5 mg
11. Phân biệt Cu(OH)2 xanh lam dạng keo với màu dung dịch phía trên — 39.4 s · 29.77 mL · 25.3 °C · Pha rắn 97.5 mg
12. So sánh lượng Cu(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 25.3 °C · Pha rắn 97.5 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Cu(OH)2 xanh lam dạng keo.

**Giải thích** Cu(2+) và OH(-) tạo Cu(OH)2 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 294. CuCl2 + KOH · ion_cucl2_koh

So sánh kết tủa · CuCl2(aq) + 2KOH(aq) -> Cu(OH)2(s) + 2KCl(aq)

**Dạng ion** Cu(2+)(aq) + 2OH(-)(aq) -> Cu(OH)2(s)

**Mô hình** Cu(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 4.365158322401665e-20.

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuCl2
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Cu(OH)2 xanh lam dạng keo · 0.133 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.25 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 79.6 | 1.98 |
| 2 | 19.75 | 0.10 | 92.8 | 4.36 |
| 3 | 20.35 | 0.15 | 94.5 | 6.79 |
| 4 | 20.95 | 0.20 | 94.8 | 9.25 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Cu(OH)2 là 97.53 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.68.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.75 mL · 25.0 °C
3. Rót dung dịch CuCl2 · 5.00 mL — 16.2 s · 27.75 mL · 25.0 °C
4. Tìm Cu(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.75 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.90 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 6.63 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.95 mL · 25.0 °C · Pha rắn 9.69 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 27.95 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.70 mL · 25.3 °C · KOH đã vào bình 97.4% · Pha rắn 85.7 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.75 mL · 25.3 °C · Pha rắn 97.5 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.75 mL · 25.3 °C · Pha rắn 97.5 mg
11. Phân biệt Cu(OH)2 xanh lam dạng keo với màu dung dịch phía trên — 39.4 s · 29.75 mL · 25.3 °C · Pha rắn 97.5 mg
12. So sánh lượng Cu(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.75 mL · 25.3 °C · Pha rắn 97.5 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Cu(OH)2 xanh lam dạng keo.

**Giải thích** Cu(2+) và OH(-) tạo Cu(OH)2 ít tan. K(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 295. FeSO4 + KOH · ion_feso4_koh

So sánh kết tủa · FeSO4(aq) + 2KOH(aq) -> Fe(OH)2(s) + K2SO4(aq)

**Dạng ion** Fe(2+)(aq) + 2OH(-)(aq) -> Fe(OH)2(s)

**Mô hình** Fe(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 7.9e-15.

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeSO4
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Fe(OH)2 lục nhạt, dễ hóa nâu trong không khí · 0.0893 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 7.95 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 11.9 | 1.33 |
| 2 | 19.75 | 0.10 | 23.4 | 3.44 |
| 3 | 20.35 | 0.15 | 25.6 | 5.67 |
| 4 | 20.95 | 0.20 | 26.4 | 7.95 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Fe(OH)2 là 89.81 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 9.45.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.75 mL · 25.0 °C
3. Rót dung dịch FeSO4 · 5.00 mL — 16.2 s · 27.75 mL · 25.0 °C
4. Tìm Fe(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.75 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.90 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 5.53 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.95 mL · 25.0 °C · Pha rắn 8.35 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 27.95 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.70 mL · 25.0 °C · KOH đã vào bình 97.4% · Pha rắn 78.8 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.75 mL · 25.1 °C · Pha rắn 89.8 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.74 mL · 25.0 °C · Pha rắn 89.8 mg
11. Phân biệt Fe(OH)2 lục nhạt, dễ hóa nâu trong không khí với màu dung dịch phía trên — 39.4 s · 29.74 mL · 25.0 °C · Pha rắn 89.8 mg
12. So sánh lượng Fe(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.74 mL · 25.0 °C · Pha rắn 89.8 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Fe(OH)2 lục nhạt, dễ hóa nâu trong không khí.

**Giải thích** Fe(2+) và OH(-) tạo Fe(OH)2 ít tan. K(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 296. FeCl2 + NaOH · ion_fecl2_naoh

So sánh kết tủa · FeCl2(aq) + 2NaOH(aq) -> Fe(OH)2(s) + 2NaCl(aq)

**Dạng ion** Fe(2+)(aq) + 2OH(-)(aq) -> Fe(OH)2(s)

**Mô hình** Fe(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 7.9e-15.

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl2
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Fe(OH)2 lục nhạt, dễ hóa nâu trong không khí · 0.0892 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 7.95 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 11.9 | 1.32 |
| 2 | 19.75 | 0.10 | 23.4 | 3.43 |
| 3 | 20.35 | 0.15 | 25.6 | 5.67 |
| 4 | 20.95 | 0.20 | 26.3 | 7.95 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Fe(OH)2 là 89.81 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 9.45.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.82 mL · 25.0 °C
3. Rót dung dịch FeCl2 · 2.00 mL — 16.2 s · 27.82 mL · 25.0 °C
4. Tìm Fe(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.82 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.97 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 5.53 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.02 mL · 25.0 °C · Pha rắn 8.35 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 28.02 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.77 mL · 25.0 °C · NaOH đã vào bình 97.4% · Pha rắn 78.8 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 25.1 °C · Pha rắn 89.8 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.81 mL · 25.0 °C · Pha rắn 89.8 mg
11. Phân biệt Fe(OH)2 lục nhạt, dễ hóa nâu trong không khí với màu dung dịch phía trên — 39.4 s · 29.81 mL · 25.0 °C · Pha rắn 89.8 mg
12. So sánh lượng Fe(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.81 mL · 25.0 °C · Pha rắn 89.8 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Fe(OH)2 lục nhạt, dễ hóa nâu trong không khí.

**Giải thích** Fe(2+) và OH(-) tạo Fe(OH)2 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 297. FeCl2 + KOH · ion_fecl2_koh

So sánh kết tủa · FeCl2(aq) + 2KOH(aq) -> Fe(OH)2(s) + 2KCl(aq)

**Dạng ion** Fe(2+)(aq) + 2OH(-)(aq) -> Fe(OH)2(s)

**Mô hình** Fe(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 7.9e-15.

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl2
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Fe(OH)2 lục nhạt, dễ hóa nâu trong không khí · 0.0892 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 7.95 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 11.9 | 1.32 |
| 2 | 19.75 | 0.10 | 23.4 | 3.43 |
| 3 | 20.35 | 0.15 | 25.6 | 5.67 |
| 4 | 20.95 | 0.20 | 26.4 | 7.95 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Fe(OH)2 là 89.81 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 9.45.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.80 mL · 25.0 °C
3. Rót dung dịch FeCl2 · 2.00 mL — 16.2 s · 27.80 mL · 25.0 °C
4. Tìm Fe(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.80 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.95 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 5.53 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.00 mL · 25.0 °C · Pha rắn 8.35 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 28.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.75 mL · 25.0 °C · KOH đã vào bình 97.4% · Pha rắn 78.8 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.1 °C · Pha rắn 89.8 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.79 mL · 25.0 °C · Pha rắn 89.8 mg
11. Phân biệt Fe(OH)2 lục nhạt, dễ hóa nâu trong không khí với màu dung dịch phía trên — 39.4 s · 29.79 mL · 25.0 °C · Pha rắn 89.8 mg
12. So sánh lượng Fe(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.79 mL · 25.0 °C · Pha rắn 89.8 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Fe(OH)2 lục nhạt, dễ hóa nâu trong không khí.

**Giải thích** Fe(2+) và OH(-) tạo Fe(OH)2 ít tan. K(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 298. FeCl3 + KOH · ion_fecl3_koh

So sánh kết tủa · FeCl3(aq) + 3KOH(aq) -> Fe(OH)3(s) + 3KCl(aq)

**Dạng ion** Fe(3+)(aq) + 3OH(-)(aq) -> Fe(OH)3(s)

**Mô hình** Fe(3+) và OH(-) theo tỉ lệ mol 1 ∶ 3. Ksp tham chiếu 25 °C bằng 7.78036551039804e-38.

**Lượt chạy** 45.4 s · 24.9–25.5 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl3
- 19.15 s · Tiếp nhận KOH
- 21.45 s · Sau phần nhỏ giọt đầu · 0.00 mg kết tủa.
- 28.88 s · Tiếp nhận KOH
- 29.27 s · Xuất hiện Fe(OH)3 nâu đỏ dạng bông · 0.00715 mg pha rắn

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.183 | 0.00 |
| 2 | 19.75 | 0.10 | 0.232 | 0.00 |
| 3 | 20.35 | 0.15 | 0.294 | 0.00 |
| 4 | 20.95 | 0.20 | 0.376 | 0.00 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Fe(OH)3 là 106.9 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 7.03.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 16.5 mL — 8.9 s · 16.55 mL · 25.0 °C
3. Rót dung dịch FeCl3 · 10.0 mL — 16.2 s · 26.55 mL · 25.0 °C
4. Tìm Fe(OH)3 tại vùng giọt chạm mẫu — 18.3 s · 26.55 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 26.70 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 0.00 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.75 mL · 24.9 °C · Pha rắn 0.00 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 26.75 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 2.80 mL — 31.0 s · 29.47 mL · 25.4 °C · KOH đã vào bình 97.4% · Pha rắn 91.9 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.55 mL · 25.5 °C · Pha rắn 107 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.54 mL · 25.4 °C · Pha rắn 107 mg
11. Phân biệt Fe(OH)3 nâu đỏ dạng bông với màu dung dịch phía trên — 39.4 s · 29.54 mL · 25.4 °C · Pha rắn 107 mg
12. So sánh lượng Fe(OH)3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.54 mL · 25.4 °C · Pha rắn 107 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Fe(OH)3 nâu đỏ dạng bông.

**Giải thích** Fe(3+) và OH(-) tạo Fe(OH)3 ít tan. K(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 299. Fe2(SO4)3 + NaOH · ion_fe2so43_naoh

So sánh kết tủa · Fe2(SO4)3(aq) + 6NaOH(aq) -> 2Fe(OH)3(s) + 3Na2SO4(aq)

**Dạng ion** Fe(3+)(aq) + 3OH(-)(aq) -> Fe(OH)3(s)

**Mô hình** Fe(3+) và OH(-) theo tỉ lệ mol 1 ∶ 3. Ksp tham chiếu 25 °C bằng 7.78036551039804e-38.

**Lượt chạy** 45.4 s · 25.0–26.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Fe2(SO4)3
- 19.15 s · Tiếp nhận NaOH
- 21.45 s · Sau phần nhỏ giọt đầu · 0.00 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH
- 29.33 s · Xuất hiện Fe(OH)3 nâu đỏ dạng bông · 0.0510 mg pha rắn

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.109 | 0.00 |
| 2 | 19.75 | 0.10 | 0.128 | 0.00 |
| 3 | 20.35 | 0.15 | 0.151 | 0.00 |
| 4 | 20.95 | 0.20 | 0.178 | 0.00 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Fe(OH)3 là 213.7 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 7.03.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 18.5 mL — 8.9 s · 18.46 mL · 25.0 °C
3. Rót dung dịch Fe2(SO4)3 · 5.00 mL — 16.2 s · 23.46 mL · 25.0 °C
4. Tìm Fe(OH)3 tại vùng giọt chạm mẫu — 18.3 s · 23.46 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 23.61 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 0.00 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 23.66 mL · 25.0 °C · Pha rắn 0.00 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 23.66 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 5.80 mL — 31.0 s · 29.31 mL · 25.9 °C · NaOH đã vào bình 97.4% · Pha rắn 182 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.46 mL · 26.0 °C · Pha rắn 214 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.46 mL · 26.0 °C · Pha rắn 214 mg
11. Phân biệt Fe(OH)3 nâu đỏ dạng bông với màu dung dịch phía trên — 39.4 s · 29.46 mL · 26.0 °C · Pha rắn 214 mg
12. So sánh lượng Fe(OH)3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.46 mL · 26.0 °C · Pha rắn 214 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Fe(OH)3 nâu đỏ dạng bông.

**Giải thích** Fe(3+) và OH(-) tạo Fe(OH)3 ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 300. Fe2(SO4)3 + KOH · ion_fe2so43_koh

So sánh kết tủa · Fe2(SO4)3(aq) + 6KOH(aq) -> 2Fe(OH)3(s) + 3K2SO4(aq)

**Dạng ion** Fe(3+)(aq) + 3OH(-)(aq) -> Fe(OH)3(s)

**Mô hình** Fe(3+) và OH(-) theo tỉ lệ mol 1 ∶ 3. Ksp tham chiếu 25 °C bằng 7.78036551039804e-38.

**Lượt chạy** 45.4 s · 25.0–26.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Fe2(SO4)3
- 19.15 s · Tiếp nhận KOH
- 21.45 s · Sau phần nhỏ giọt đầu · 0.00 mg kết tủa.
- 28.88 s · Tiếp nhận KOH
- 29.33 s · Xuất hiện Fe(OH)3 nâu đỏ dạng bông · 0.0515 mg pha rắn

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.109 | 0.00 |
| 2 | 19.75 | 0.10 | 0.128 | 0.00 |
| 3 | 20.35 | 0.15 | 0.151 | 0.00 |
| 4 | 20.95 | 0.20 | 0.178 | 0.00 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Fe(OH)3 là 213.7 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 7.03.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 18.4 mL — 8.9 s · 18.40 mL · 25.0 °C
3. Rót dung dịch Fe2(SO4)3 · 5.00 mL — 16.2 s · 23.40 mL · 25.0 °C
4. Tìm Fe(OH)3 tại vùng giọt chạm mẫu — 18.3 s · 23.40 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 23.55 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 0.00 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 23.60 mL · 25.0 °C · Pha rắn 0.00 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 23.60 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 5.80 mL — 31.0 s · 29.25 mL · 25.9 °C · KOH đã vào bình 97.4% · Pha rắn 182 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.40 mL · 26.0 °C · Pha rắn 214 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.40 mL · 26.0 °C · Pha rắn 214 mg
11. Phân biệt Fe(OH)3 nâu đỏ dạng bông với màu dung dịch phía trên — 39.4 s · 29.40 mL · 26.0 °C · Pha rắn 214 mg
12. So sánh lượng Fe(OH)3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.40 mL · 26.0 °C · Pha rắn 214 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Fe(OH)3 nâu đỏ dạng bông.

**Giải thích** Fe(3+) và OH(-) tạo Fe(OH)3 ít tan. K(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 301. NiSO4 + KOH · ion_niso4_koh

So sánh kết tủa · NiSO4(aq) + 2KOH(aq) -> Ni(OH)2(s) + K2SO4(aq)

**Dạng ion** Ni(2+)(aq) + 2OH(-)(aq) -> Ni(OH)2(s)

**Mô hình** Ni(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 2.8e-16.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NiSO4
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Ni(OH)2 xanh lục · 0.127 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.80 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 905 | 1.88 |
| 2 | 19.75 | 0.10 | 1.13e+3 | 4.15 |
| 3 | 20.35 | 0.15 | 1.17e+3 | 6.46 |
| 4 | 20.95 | 0.20 | 1.19e+3 | 8.80 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Ni(OH)2 là 92.69 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 8.92.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.70 mL · 25.0 °C
3. Rót dung dịch NiSO4 · 10.0 mL — 16.2 s · 27.70 mL · 25.0 °C
4. Tìm Ni(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.70 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.85 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 6.31 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.90 mL · 25.0 °C · Pha rắn 9.22 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 27.90 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.65 mL · 25.0 °C · KOH đã vào bình 97.4% · Pha rắn 81.5 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.70 mL · 25.0 °C · Pha rắn 92.7 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.70 mL · 25.0 °C · Pha rắn 92.7 mg
11. Phân biệt Ni(OH)2 xanh lục với màu dung dịch phía trên — 39.4 s · 29.70 mL · 25.0 °C · Pha rắn 92.7 mg
12. So sánh lượng Ni(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.70 mL · 25.0 °C · Pha rắn 92.7 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Ni(OH)2 xanh lục.

**Giải thích** Ni(2+) và OH(-) tạo Ni(OH)2 ít tan. K(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 302. CoCl2 + KOH · ion_cocl2_koh

So sánh kết tủa · CoCl2(aq) + 2KOH(aq) -> Co(OH)2(s) + 2KCl(aq)

**Dạng ion** Co(2+)(aq) + 2OH(-)(aq) -> Co(OH)2(s)

**Mô hình** Co(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 2.5e-16.

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CoCl2
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Co(OH)2 xanh, màu có thể thay đổi khi để lâu · 0.126 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.80 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 538 | 1.87 |
| 2 | 19.75 | 0.10 | 687 | 4.14 |
| 3 | 20.35 | 0.15 | 715 | 6.45 |
| 4 | 20.95 | 0.20 | 727 | 8.80 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Co(OH)2 là 92.93 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 8.91.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.70 mL · 25.0 °C
3. Rót dung dịch CoCl2 · 10.0 mL — 16.2 s · 27.70 mL · 25.0 °C
4. Tìm Co(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.70 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.85 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 6.30 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.90 mL · 25.0 °C · Pha rắn 9.22 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 27.90 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.65 mL · 25.1 °C · KOH đã vào bình 97.4% · Pha rắn 81.7 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.70 mL · 25.1 °C · Pha rắn 92.9 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.70 mL · 25.1 °C · Pha rắn 92.9 mg
11. Phân biệt Co(OH)2 xanh, màu có thể thay đổi khi để lâu với màu dung dịch phía trên — 39.4 s · 29.70 mL · 25.1 °C · Pha rắn 92.9 mg
12. So sánh lượng Co(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.70 mL · 25.1 °C · Pha rắn 92.9 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Co(OH)2 xanh, màu có thể thay đổi khi để lâu.

**Giải thích** Co(2+) và OH(-) tạo Co(OH)2 ít tan. K(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 303. MgCl2 + KOH · ion_mgcl2_koh

So sánh kết tủa · MgCl2(aq) + 2KOH(aq) -> Mg(OH)2(s) + 2KCl(aq)

**Dạng ion** Mg(2+)(aq) + 2OH(-)(aq) -> Mg(OH)2(s)

**Mô hình** Mg(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 1.3182567385564048e-11.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận MgCl2
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Mg(OH)2 trắng · 0.0697 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 5.36 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 46.4 | 1.03 |
| 2 | 19.75 | 0.10 | 74.8 | 2.43 |
| 3 | 20.35 | 0.15 | 80.2 | 3.89 |
| 4 | 20.95 | 0.20 | 82.3 | 5.36 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Mg(OH)2 là 58.04 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 10.48.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.82 mL · 25.0 °C
3. Rót dung dịch MgCl2 · 2.00 mL — 16.2 s · 27.82 mL · 25.0 °C
4. Tìm Mg(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.82 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.97 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 3.79 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.02 mL · 24.9 °C · Pha rắn 5.62 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 28.02 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.77 mL · 24.9 °C · KOH đã vào bình 97.4% · Pha rắn 51.1 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 24.9 °C · Pha rắn 58.0 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.81 mL · 24.9 °C · Pha rắn 58.0 mg
11. Phân biệt Mg(OH)2 trắng với màu dung dịch phía trên — 39.4 s · 29.81 mL · 24.9 °C · Pha rắn 58.0 mg
12. So sánh lượng Mg(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.81 mL · 24.9 °C · Pha rắn 58.0 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Mg(OH)2 trắng.

**Giải thích** Mg(2+) và OH(-) tạo Mg(OH)2 ít tan. K(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 304. MgSO4 + NaOH · ion_mgso4_naoh

So sánh kết tủa · MgSO4(aq) + 2NaOH(aq) -> Mg(OH)2(s) + Na2SO4(aq)

**Dạng ion** Mg(2+)(aq) + 2OH(-)(aq) -> Mg(OH)2(s)

**Mô hình** Mg(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 1.3182567385564048e-11.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận MgSO4
- 19.15 s · Tiếp nhận NaOH
- 19.15 s · Xuất hiện Mg(OH)2 trắng · 0.0697 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 5.36 mg kết tủa.
- 28.88 s · Tiếp nhận NaOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 46.4 | 1.03 |
| 2 | 19.75 | 0.10 | 74.9 | 2.43 |
| 3 | 20.35 | 0.15 | 80.3 | 3.89 |
| 4 | 20.95 | 0.20 | 82.4 | 5.36 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Mg(OH)2 là 58.04 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 10.48.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.80 mL · 25.0 °C
3. Rót dung dịch MgSO4 · 2.00 mL — 16.2 s · 27.80 mL · 25.0 °C
4. Tìm Mg(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.80 mL · 25.0 °C
5. Nhỏ bằng pipet NaOH · 0.200 mL — 20.8 s · 27.95 mL · 25.0 °C · NaOH đã vào bình 75.0% · Pha rắn 3.79 mg
6. Dừng cấp NaOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.00 mL · 24.9 °C · Pha rắn 5.62 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaOH — 28.0 s · 28.00 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaOH · 1.80 mL — 31.0 s · 29.75 mL · 24.9 °C · NaOH đã vào bình 97.4% · Pha rắn 51.1 mg
9. Ngừng thêm NaOH và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 24.9 °C · Pha rắn 58.0 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.79 mL · 24.9 °C · Pha rắn 58.0 mg
11. Phân biệt Mg(OH)2 trắng với màu dung dịch phía trên — 39.4 s · 29.79 mL · 24.9 °C · Pha rắn 58.0 mg
12. So sánh lượng Mg(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.79 mL · 24.9 °C · Pha rắn 58.0 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Mg(OH)2 trắng.

**Giải thích** Mg(2+) và OH(-) tạo Mg(OH)2 ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 305. MgSO4 + KOH · ion_mgso4_koh

So sánh kết tủa · MgSO4(aq) + 2KOH(aq) -> Mg(OH)2(s) + K2SO4(aq)

**Dạng ion** Mg(2+)(aq) + 2OH(-)(aq) -> Mg(OH)2(s)

**Mô hình** Mg(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 1.3182567385564048e-11.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận MgSO4
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Mg(OH)2 trắng · 0.0697 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 5.36 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 46.4 | 1.04 |
| 2 | 19.75 | 0.10 | 75.0 | 2.43 |
| 3 | 20.35 | 0.15 | 80.4 | 3.89 |
| 4 | 20.95 | 0.20 | 82.4 | 5.36 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Mg(OH)2 là 58.04 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 10.48.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.78 mL · 25.0 °C
3. Rót dung dịch MgSO4 · 2.00 mL — 16.2 s · 27.78 mL · 25.0 °C
4. Tìm Mg(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.78 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.93 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 3.79 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.98 mL · 24.9 °C · Pha rắn 5.62 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 27.98 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.73 mL · 24.9 °C · KOH đã vào bình 97.4% · Pha rắn 51.1 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.78 mL · 24.9 °C · Pha rắn 58.0 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 24.9 °C · Pha rắn 58.0 mg
11. Phân biệt Mg(OH)2 trắng với màu dung dịch phía trên — 39.4 s · 29.77 mL · 24.9 °C · Pha rắn 58.0 mg
12. So sánh lượng Mg(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 24.9 °C · Pha rắn 58.0 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Mg(OH)2 trắng.

**Giải thích** Mg(2+) và OH(-) tạo Mg(OH)2 ít tan. K(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 306. ZnSO4 + KOH · ion_znso4_koh

So sánh kết tủa · ZnSO4(aq) + 2KOH(aq) -> Zn(OH)2(s) + K2SO4(aq)

**Dạng ion** Zn(2+)(aq) + 2OH(-)(aq) -> Zn(OH)2(s)

**Mô hình** Zn(2+) và OH(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 4.5e-17.

**Lượt chạy** 45.4 s · 25.0–25.1 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận ZnSO4
- 19.15 s · Tiếp nhận KOH
- 19.15 s · Xuất hiện Zn(OH)2 trắng ở lượng kiềm vừa đủ · 0.128 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.29 mg kết tủa.
- 28.88 s · Tiếp nhận KOH

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 63.0 | 1.90 |
| 2 | 19.75 | 0.10 | 82.0 | 4.30 |
| 3 | 20.35 | 0.15 | 85.1 | 6.78 |
| 4 | 20.95 | 0.20 | 86.0 | 9.29 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng Zn(OH)2 là 99.37 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 8.69.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho KOH — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.76 mL · 25.0 °C
3. Rót dung dịch ZnSO4 · 2.00 mL — 16.2 s · 27.76 mL · 25.0 °C
4. Tìm Zn(OH)2 tại vùng giọt chạm mẫu — 18.3 s · 27.76 mL · 25.0 °C
5. Nhỏ bằng pipet KOH · 0.200 mL — 20.8 s · 27.91 mL · 25.0 °C · KOH đã vào bình 75.0% · Pha rắn 6.62 mg
6. Dừng cấp KOH · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.96 mL · 25.0 °C · Pha rắn 9.74 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp KOH — 28.0 s · 27.96 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch KOH · 1.80 mL — 31.0 s · 29.71 mL · 25.1 °C · KOH đã vào bình 97.4% · Pha rắn 87.3 mg
9. Ngừng thêm KOH và quan sát mẫu sau khi trộn — 33.3 s · 29.76 mL · 25.1 °C · Pha rắn 99.4 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.75 mL · 25.1 °C · Pha rắn 99.4 mg
11. Phân biệt Zn(OH)2 trắng ở lượng kiềm vừa đủ với màu dung dịch phía trên — 39.4 s · 29.75 mL · 25.1 °C · Pha rắn 99.4 mg
12. So sánh lượng Zn(OH)2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.75 mL · 25.1 °C · Pha rắn 99.4 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa Zn(OH)2 trắng ở lượng kiềm vừa đủ.

**Giải thích** Zn(2+) và OH(-) tạo Zn(OH)2 ít tan. K(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 307. CuCl2 + Na2S · ion_cucl2_na2s

So sánh kết tủa · CuCl2(aq) + Na2S(aq) -> CuS(s) + 2NaCl(aq)

**Dạng ion** Cu(2+)(aq) + S(2-)(aq) -> CuS(s)

**Mô hình** Cu(2+) và S(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 8.5e-45.

**Lượt chạy** 45.4 s · 25.0–26.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuCl2
- 19.15 s · Tiếp nhận Na2S
- 19.15 s · Xuất hiện CuS đen · 0.134 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.13 mg kết tủa.
- 28.88 s · Tiếp nhận Na2S

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.87e+25 | 1.99 |
| 2 | 19.75 | 0.10 | 3.64e+25 | 4.33 |
| 3 | 20.35 | 0.15 | 3.73e+25 | 6.72 |
| 4 | 20.95 | 0.20 | 3.74e+25 | 9.13 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CuS là 95.61 mg. Lượng ion dư dưới độ phân giải của mô hình nên không báo Q/Ksp cuối. pH ước tính ở 25 °C bằng 7.00.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.77 mL · 25.0 °C
3. Rót dung dịch CuCl2 · 5.00 mL — 16.2 s · 27.77 mL · 25.0 °C
4. Tìm CuS tại vùng giọt chạm mẫu — 18.3 s · 27.77 mL · 25.0 °C
5. Nhỏ bằng pipet Na2S · 0.200 mL — 20.8 s · 27.92 mL · 25.1 °C · Na2S đã vào bình 75.0% · Pha rắn 6.56 mg
6. Dừng cấp Na2S · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.97 mL · 25.1 °C · Pha rắn 9.56 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2S — 28.0 s · 27.97 mL · 25.1 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2S · 1.80 mL — 31.0 s · 29.72 mL · 25.9 °C · Na2S đã vào bình 97.4% · Pha rắn 84.0 mg
9. Ngừng thêm Na2S và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 26.0 °C · Pha rắn 95.6 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 26.0 °C · Pha rắn 95.6 mg
11. Phân biệt CuS đen với màu dung dịch phía trên — 39.4 s · 29.77 mL · 26.0 °C · Pha rắn 95.6 mg
12. So sánh lượng CuS sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 26.0 °C · Pha rắn 95.6 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CuS đen.

**Giải thích** Cu(2+) và S(2-) tạo CuS ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 308. Cu(NO3)2 + Na2S · ion_cuno32_na2s

So sánh kết tủa · Cu(NO3)2(aq) + Na2S(aq) -> CuS(s) + 2NaNO3(aq)

**Dạng ion** Cu(2+)(aq) + S(2-)(aq) -> CuS(s)

**Mô hình** Cu(2+) và S(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 8.5e-45.

**Lượt chạy** 45.4 s · 25.0–26.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Cu(NO3)2
- 19.15 s · Tiếp nhận Na2S
- 19.15 s · Xuất hiện CuS đen · 0.134 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.13 mg kết tủa.
- 28.88 s · Tiếp nhận Na2S

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.87e+25 | 1.99 |
| 2 | 19.75 | 0.10 | 3.64e+25 | 4.33 |
| 3 | 20.35 | 0.15 | 3.74e+25 | 6.72 |
| 4 | 20.95 | 0.20 | 3.74e+25 | 9.13 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CuS là 95.61 mg. Lượng ion dư dưới độ phân giải của mô hình nên không báo Q/Ksp cuối. pH ước tính ở 25 °C bằng 7.00.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.76 mL · 25.0 °C
3. Rót dung dịch Cu(NO3)2 · 2.00 mL — 16.2 s · 27.76 mL · 25.0 °C
4. Tìm CuS tại vùng giọt chạm mẫu — 18.3 s · 27.76 mL · 25.0 °C
5. Nhỏ bằng pipet Na2S · 0.200 mL — 20.8 s · 27.91 mL · 25.1 °C · Na2S đã vào bình 75.0% · Pha rắn 6.56 mg
6. Dừng cấp Na2S · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.96 mL · 25.1 °C · Pha rắn 9.56 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2S — 28.0 s · 27.96 mL · 25.1 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2S · 1.80 mL — 31.0 s · 29.71 mL · 25.9 °C · Na2S đã vào bình 97.4% · Pha rắn 84.0 mg
9. Ngừng thêm Na2S và quan sát mẫu sau khi trộn — 33.3 s · 29.76 mL · 26.0 °C · Pha rắn 95.6 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.76 mL · 26.0 °C · Pha rắn 95.6 mg
11. Phân biệt CuS đen với màu dung dịch phía trên — 39.4 s · 29.76 mL · 26.0 °C · Pha rắn 95.6 mg
12. So sánh lượng CuS sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.76 mL · 26.0 °C · Pha rắn 95.6 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CuS đen.

**Giải thích** Cu(2+) và S(2-) tạo CuS ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 309. FeCl2 + Na2S · ion_fecl2_na2s

So sánh kết tủa · FeCl2(aq) + Na2S(aq) -> FeS(s) + 2NaCl(aq)

**Dạng ion** Fe(2+)(aq) + S(2-)(aq) -> FeS(s)

**Mô hình** Fe(2+) và S(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 3.7e-19.

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl2
- 19.15 s · Tiếp nhận Na2S
- 19.15 s · Xuất hiện FeS đen · 0.117 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.29 mg kết tủa.
- 28.88 s · Tiếp nhận Na2S

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 678 | 1.74 |
| 2 | 19.75 | 0.10 | 924 | 3.88 |
| 3 | 20.35 | 0.15 | 954 | 6.07 |
| 4 | 20.95 | 0.20 | 955 | 8.29 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng FeS là 87.77 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 9.43.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.82 mL · 25.0 °C
3. Rót dung dịch FeCl2 · 2.00 mL — 16.2 s · 27.82 mL · 25.0 °C
4. Tìm FeS tại vùng giọt chạm mẫu — 18.3 s · 27.82 mL · 25.0 °C
5. Nhỏ bằng pipet Na2S · 0.200 mL — 20.8 s · 27.97 mL · 25.0 °C · Na2S đã vào bình 75.0% · Pha rắn 5.93 mg
6. Dừng cấp Na2S · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.02 mL · 25.0 °C · Pha rắn 8.68 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2S — 28.0 s · 28.02 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2S · 1.80 mL — 31.0 s · 29.77 mL · 25.3 °C · Na2S đã vào bình 97.4% · Pha rắn 77.2 mg
9. Ngừng thêm Na2S và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 25.3 °C · Pha rắn 87.8 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.82 mL · 25.3 °C · Pha rắn 87.8 mg
11. Phân biệt FeS đen với màu dung dịch phía trên — 39.4 s · 29.82 mL · 25.3 °C · Pha rắn 87.8 mg
12. So sánh lượng FeS sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.82 mL · 25.3 °C · Pha rắn 87.8 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa FeS đen.

**Giải thích** Fe(2+) và S(2-) tạo FeS ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 310. FeSO4 + Na2S · ion_feso4_na2s

So sánh kết tủa · FeSO4(aq) + Na2S(aq) -> FeS(s) + Na2SO4(aq)

**Dạng ion** Fe(2+)(aq) + S(2-)(aq) -> FeS(s)

**Mô hình** Fe(2+) và S(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 3.7e-19.

**Lượt chạy** 45.4 s · 25.0–25.3 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeSO4
- 19.15 s · Tiếp nhận Na2S
- 19.15 s · Xuất hiện FeS đen · 0.117 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.29 mg kết tủa.
- 28.88 s · Tiếp nhận Na2S

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 680 | 1.74 |
| 2 | 19.75 | 0.10 | 927 | 3.88 |
| 3 | 20.35 | 0.15 | 958 | 6.07 |
| 4 | 20.95 | 0.20 | 959 | 8.29 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng FeS là 87.77 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 9.43.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.77 mL · 25.0 °C
3. Rót dung dịch FeSO4 · 5.00 mL — 16.2 s · 27.77 mL · 25.0 °C
4. Tìm FeS tại vùng giọt chạm mẫu — 18.3 s · 27.77 mL · 25.0 °C
5. Nhỏ bằng pipet Na2S · 0.200 mL — 20.8 s · 27.92 mL · 25.0 °C · Na2S đã vào bình 75.0% · Pha rắn 5.93 mg
6. Dừng cấp Na2S · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.97 mL · 25.0 °C · Pha rắn 8.68 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2S — 28.0 s · 27.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2S · 1.80 mL — 31.0 s · 29.72 mL · 25.3 °C · Na2S đã vào bình 97.4% · Pha rắn 77.2 mg
9. Ngừng thêm Na2S và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.3 °C · Pha rắn 87.8 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.3 °C · Pha rắn 87.8 mg
11. Phân biệt FeS đen với màu dung dịch phía trên — 39.4 s · 29.77 mL · 25.3 °C · Pha rắn 87.8 mg
12. So sánh lượng FeS sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 25.3 °C · Pha rắn 87.8 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa FeS đen.

**Giải thích** Fe(2+) và S(2-) tạo FeS ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 311. NiSO4 + Na2S · ion_niso4_na2s

So sánh kết tủa · NiSO4(aq) + Na2S(aq) -> NiS(s) + Na2SO4(aq)

**Dạng ion** Ni(2+)(aq) + S(2-)(aq) -> NiS(s)

**Mô hình** Ni(2+) và S(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 4e-20.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NiSO4
- 19.15 s · Tiếp nhận Na2S
- 19.15 s · Xuất hiện NiS đen · 0.126 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.64 mg kết tủa.
- 28.88 s · Tiếp nhận Na2S

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.18e+4 | 1.87 |
| 2 | 19.75 | 0.10 | 1.49e+4 | 4.08 |
| 3 | 20.35 | 0.15 | 1.52e+4 | 6.35 |
| 4 | 20.95 | 0.20 | 1.51e+4 | 8.64 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng NiS là 90.70 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 9.11.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.72 mL · 25.0 °C
3. Rót dung dịch NiSO4 · 10.0 mL — 16.2 s · 27.72 mL · 25.0 °C
4. Tìm NiS tại vùng giọt chạm mẫu — 18.3 s · 27.72 mL · 25.0 °C
5. Nhỏ bằng pipet Na2S · 0.200 mL — 20.8 s · 27.87 mL · 25.0 °C · Na2S đã vào bình 75.0% · Pha rắn 6.20 mg
6. Dừng cấp Na2S · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.92 mL · 25.0 °C · Pha rắn 9.05 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2S — 28.0 s · 27.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2S · 1.80 mL — 31.0 s · 29.67 mL · 25.0 °C · Na2S đã vào bình 97.4% · Pha rắn 79.8 mg
9. Ngừng thêm Na2S và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 90.7 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 90.7 mg
11. Phân biệt NiS đen với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 90.7 mg
12. So sánh lượng NiS sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 90.7 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa NiS đen.

**Giải thích** Ni(2+) và S(2-) tạo NiS ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 312. CoCl2 + Na2S · ion_cocl2_na2s

So sánh kết tủa · CoCl2(aq) + Na2S(aq) -> CoS(s) + 2NaCl(aq)

**Dạng ion** Co(2+)(aq) + S(2-)(aq) -> CoS(s)

**Mô hình** Co(2+) và S(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 5e-22.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CoCl2
- 19.15 s · Tiếp nhận Na2S
- 19.15 s · Xuất hiện CoS đen · 0.127 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.68 mg kết tủa.
- 28.88 s · Tiếp nhận Na2S

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 6.74e+5 | 1.89 |
| 2 | 19.75 | 0.10 | 8.38e+5 | 4.12 |
| 3 | 20.35 | 0.15 | 8.54e+5 | 6.39 |
| 4 | 20.95 | 0.20 | 8.51e+5 | 8.68 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CoS là 90.98 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 8.56.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2S — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 17.7 mL — 8.9 s · 17.72 mL · 25.0 °C
3. Rót dung dịch CoCl2 · 10.0 mL — 16.2 s · 27.72 mL · 25.0 °C
4. Tìm CoS tại vùng giọt chạm mẫu — 18.3 s · 27.72 mL · 25.0 °C
5. Nhỏ bằng pipet Na2S · 0.200 mL — 20.8 s · 27.87 mL · 25.0 °C · Na2S đã vào bình 75.0% · Pha rắn 6.24 mg
6. Dừng cấp Na2S · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.92 mL · 25.0 °C · Pha rắn 9.09 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2S — 28.0 s · 27.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2S · 1.80 mL — 31.0 s · 29.67 mL · 25.0 °C · Na2S đã vào bình 97.4% · Pha rắn 80.0 mg
9. Ngừng thêm Na2S và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 91.0 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 91.0 mg
11. Phân biệt CoS đen với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 91.0 mg
12. So sánh lượng CoS sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 91.0 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CoS đen.

**Giải thích** Co(2+) và S(2-) tạo CoS ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 313. BaCl2 + Na2CO3 · ion_bacl2_na2co3

So sánh kết tủa · BaCl2(aq) + Na2CO3(aq) -> BaCO3(s) + 2NaCl(aq)

**Dạng ion** Ba(2+)(aq) + CO3(2-)(aq) -> BaCO3(s)

**Mô hình** Ba(2+) và CO3(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 8.1e-9.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận Na2CO3
- 19.15 s · Xuất hiện BaCO3 trắng · 0.275 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 18.8 mg kết tủa.
- 28.88 s · Tiếp nhận Na2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.39e+3 | 4.08 |
| 2 | 19.75 | 0.10 | 2.72e+3 | 8.90 |
| 3 | 20.35 | 0.15 | 2.69e+3 | 13.8 |
| 4 | 20.95 | 0.20 | 2.62e+3 | 18.8 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaCO3 là 196.4 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 10.02.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.8 mL — 8.9 s · 22.77 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 27.77 mL · 25.0 °C
4. Tìm BaCO3 tại vùng giọt chạm mẫu — 18.3 s · 27.77 mL · 25.0 °C
5. Nhỏ bằng pipet Na2CO3 · 0.200 mL — 20.8 s · 27.92 mL · 25.0 °C · Na2CO3 đã vào bình 75.0% · Pha rắn 13.5 mg
6. Dừng cấp Na2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.97 mL · 24.9 °C · Pha rắn 19.7 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2CO3 — 28.0 s · 27.97 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2CO3 · 1.80 mL — 31.0 s · 29.72 mL · 24.9 °C · Na2CO3 đã vào bình 97.4% · Pha rắn 173 mg
9. Ngừng thêm Na2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 24.9 °C · Pha rắn 196 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.76 mL · 24.9 °C · Pha rắn 196 mg
11. Phân biệt BaCO3 trắng với màu dung dịch phía trên — 39.4 s · 29.76 mL · 24.9 °C · Pha rắn 196 mg
12. So sánh lượng BaCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.76 mL · 24.9 °C · Pha rắn 196 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaCO3 trắng.

**Giải thích** Ba(2+) và CO3(2-) tạo BaCO3 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 314. BaCl2 + K2CO3 · ion_bacl2_k2co3

So sánh kết tủa · BaCl2(aq) + K2CO3(aq) -> BaCO3(s) + 2KCl(aq)

**Dạng ion** Ba(2+)(aq) + CO3(2-)(aq) -> BaCO3(s)

**Mô hình** Ba(2+) và CO3(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 8.1e-9.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận K2CO3
- 19.15 s · Xuất hiện BaCO3 trắng · 0.551 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 37.6 mg kết tủa.
- 28.88 s · Tiếp nhận K2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 5.15e+3 | 8.18 |
| 2 | 19.75 | 0.10 | 5.66e+3 | 17.8 |
| 3 | 20.35 | 0.15 | 5.44e+3 | 27.7 |
| 4 | 20.95 | 0.20 | 5.14e+3 | 37.6 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaCO3 là 196.4 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 10.02.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.7 mL — 8.9 s · 23.74 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 28.74 mL · 25.0 °C
4. Tìm BaCO3 tại vùng giọt chạm mẫu — 18.3 s · 28.74 mL · 25.0 °C
5. Nhỏ bằng pipet K2CO3 · 0.200 mL — 20.8 s · 28.89 mL · 25.0 °C · K2CO3 đã vào bình 75.0% · Pha rắn 27.0 mg
6. Dừng cấp K2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.94 mL · 24.9 °C · Pha rắn 39.4 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CO3 — 28.0 s · 28.94 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CO3 · 0.800 mL — 31.0 s · 29.72 mL · 24.9 °C · K2CO3 đã vào bình 97.4% · Pha rắn 176 mg
9. Ngừng thêm K2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.74 mL · 24.9 °C · Pha rắn 196 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.73 mL · 24.9 °C · Pha rắn 196 mg
11. Phân biệt BaCO3 trắng với màu dung dịch phía trên — 39.4 s · 29.73 mL · 24.9 °C · Pha rắn 196 mg
12. So sánh lượng BaCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.73 mL · 24.9 °C · Pha rắn 196 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaCO3 trắng.

**Giải thích** Ba(2+) và CO3(2-) tạo BaCO3 ít tan. K(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 315. Ba(NO3)2 + Na2CO3 · ion_bano32_na2co3

So sánh kết tủa · Ba(NO3)2(aq) + Na2CO3(aq) -> BaCO3(s) + 2NaNO3(aq)

**Dạng ion** Ba(2+)(aq) + CO3(2-)(aq) -> BaCO3(s)

**Mô hình** Ba(2+) và CO3(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 8.1e-9.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận Na2CO3
- 19.15 s · Xuất hiện BaCO3 trắng · 0.275 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 18.8 mg kết tủa.
- 28.88 s · Tiếp nhận Na2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.40e+3 | 4.08 |
| 2 | 19.75 | 0.10 | 2.73e+3 | 8.90 |
| 3 | 20.35 | 0.15 | 2.70e+3 | 13.8 |
| 4 | 20.95 | 0.20 | 2.63e+3 | 18.8 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaCO3 là 196.4 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 10.02.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.72 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 27.72 mL · 25.0 °C
4. Tìm BaCO3 tại vùng giọt chạm mẫu — 18.3 s · 27.72 mL · 25.0 °C
5. Nhỏ bằng pipet Na2CO3 · 0.200 mL — 20.8 s · 27.87 mL · 25.0 °C · Na2CO3 đã vào bình 75.0% · Pha rắn 13.5 mg
6. Dừng cấp Na2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 27.92 mL · 24.9 °C · Pha rắn 19.7 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2CO3 — 28.0 s · 27.92 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2CO3 · 1.80 mL — 31.0 s · 29.67 mL · 24.9 °C · Na2CO3 đã vào bình 97.4% · Pha rắn 173 mg
9. Ngừng thêm Na2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 24.9 °C · Pha rắn 196 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.71 mL · 24.9 °C · Pha rắn 196 mg
11. Phân biệt BaCO3 trắng với màu dung dịch phía trên — 39.4 s · 29.71 mL · 24.9 °C · Pha rắn 196 mg
12. So sánh lượng BaCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.71 mL · 24.9 °C · Pha rắn 196 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaCO3 trắng.

**Giải thích** Ba(2+) và CO3(2-) tạo BaCO3 ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 316. Ba(NO3)2 + K2CO3 · ion_bano32_k2co3

So sánh kết tủa · Ba(NO3)2(aq) + K2CO3(aq) -> BaCO3(s) + 2KNO3(aq)

**Dạng ion** Ba(2+)(aq) + CO3(2-)(aq) -> BaCO3(s)

**Mô hình** Ba(2+) và CO3(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 8.1e-9.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận K2CO3
- 19.15 s · Xuất hiện BaCO3 trắng · 0.551 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 37.6 mg kết tủa.
- 28.88 s · Tiếp nhận K2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 5.16e+3 | 8.18 |
| 2 | 19.75 | 0.10 | 5.68e+3 | 17.8 |
| 3 | 20.35 | 0.15 | 5.46e+3 | 27.7 |
| 4 | 20.95 | 0.20 | 5.16e+3 | 37.6 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaCO3 là 196.4 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 10.02.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.7 mL — 8.9 s · 23.69 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 28.69 mL · 25.0 °C
4. Tìm BaCO3 tại vùng giọt chạm mẫu — 18.3 s · 28.69 mL · 25.0 °C
5. Nhỏ bằng pipet K2CO3 · 0.200 mL — 20.8 s · 28.84 mL · 25.0 °C · K2CO3 đã vào bình 75.0% · Pha rắn 27.0 mg
6. Dừng cấp K2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.89 mL · 24.9 °C · Pha rắn 39.4 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CO3 — 28.0 s · 28.89 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CO3 · 0.800 mL — 31.0 s · 29.67 mL · 24.9 °C · K2CO3 đã vào bình 97.4% · Pha rắn 176 mg
9. Ngừng thêm K2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.69 mL · 24.9 °C · Pha rắn 196 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.68 mL · 24.9 °C · Pha rắn 196 mg
11. Phân biệt BaCO3 trắng với màu dung dịch phía trên — 39.4 s · 29.68 mL · 24.9 °C · Pha rắn 196 mg
12. So sánh lượng BaCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.68 mL · 24.9 °C · Pha rắn 196 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaCO3 trắng.

**Giải thích** Ba(2+) và CO3(2-) tạo BaCO3 ít tan. K(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 317. CaCl2 + K2CO3 · ion_cacl2_k2co3

So sánh kết tủa · CaCl2(aq) + K2CO3(aq) -> CaCO3(s) + 2KCl(aq)

**Dạng ion** Ca(2+)(aq) + CO3(2-)(aq) -> CaCO3(s)

**Mô hình** Ca(2+) và CO3(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 3.3113112148259078e-9.

**Lượt chạy** 45.4 s · 24.9–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CaCl2
- 19.15 s · Tiếp nhận K2CO3
- 19.15 s · Xuất hiện CaCO3 trắng đục · 0.280 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 19.1 mg kết tủa.
- 28.88 s · Tiếp nhận K2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.17e+4 | 4.16 |
| 2 | 19.75 | 0.10 | 1.29e+4 | 9.05 |
| 3 | 20.35 | 0.15 | 1.24e+4 | 14.0 |
| 4 | 20.95 | 0.20 | 1.18e+4 | 19.1 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CaCO3 là 99.76 mg, Q/Ksp còn 1.0001. pH ước tính ở 25 °C bằng 9.90.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.79 mL · 25.0 °C
3. Rót dung dịch CaCl2 · 5.00 mL — 16.2 s · 28.79 mL · 25.0 °C
4. Tìm CaCO3 tại vùng giọt chạm mẫu — 18.3 s · 28.79 mL · 25.0 °C
5. Nhỏ bằng pipet K2CO3 · 0.200 mL — 20.8 s · 28.94 mL · 25.0 °C · K2CO3 đã vào bình 75.0% · Pha rắn 13.7 mg
6. Dừng cấp K2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.99 mL · 24.9 °C · Pha rắn 20.0 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CO3 — 28.0 s · 28.99 mL · 24.9 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CO3 · 0.800 mL — 31.0 s · 29.77 mL · 24.9 °C · K2CO3 đã vào bình 97.4% · Pha rắn 89.3 mg
9. Ngừng thêm K2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.79 mL · 24.9 °C · Pha rắn 99.8 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.78 mL · 24.9 °C · Pha rắn 99.8 mg
11. Phân biệt CaCO3 trắng đục với màu dung dịch phía trên — 39.4 s · 29.78 mL · 24.9 °C · Pha rắn 99.8 mg
12. So sánh lượng CaCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.78 mL · 24.9 °C · Pha rắn 99.8 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CaCO3 trắng đục.

**Giải thích** Ca(2+) và CO3(2-) tạo CaCO3 ít tan. K(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 318. SrCl2 + Na2CO3 · ion_srcl2_na2co3

So sánh kết tủa · SrCl2(aq) + Na2CO3(aq) -> SrCO3(s) + 2NaCl(aq)

**Dạng ion** Sr(2+)(aq) + CO3(2-)(aq) -> SrCO3(s)

**Mô hình** Sr(2+) và CO3(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 9.4e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận Na2CO3
- 19.15 s · Xuất hiện SrCO3 trắng · 0.207 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 14.1 mg kết tủa.
- 28.88 s · Tiếp nhận Na2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.03e+4 | 3.07 |
| 2 | 19.75 | 0.10 | 2.30e+4 | 6.68 |
| 3 | 20.35 | 0.15 | 2.27e+4 | 10.4 |
| 4 | 20.95 | 0.20 | 2.21e+4 | 14.1 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrCO3 là 147.3 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 9.73.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.80 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 27.80 mL · 25.0 °C
4. Tìm SrCO3 tại vùng giọt chạm mẫu — 18.3 s · 27.80 mL · 25.0 °C
5. Nhỏ bằng pipet Na2CO3 · 0.200 mL — 20.8 s · 27.95 mL · 25.0 °C · Na2CO3 đã vào bình 75.0% · Pha rắn 10.1 mg
6. Dừng cấp Na2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.00 mL · 25.0 °C · Pha rắn 14.8 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2CO3 — 28.0 s · 28.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2CO3 · 1.80 mL — 31.0 s · 29.75 mL · 25.0 °C · Na2CO3 đã vào bình 97.4% · Pha rắn 130 mg
9. Ngừng thêm Na2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.0 °C · Pha rắn 147 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.80 mL · 25.0 °C · Pha rắn 147 mg
11. Phân biệt SrCO3 trắng với màu dung dịch phía trên — 39.4 s · 29.80 mL · 25.0 °C · Pha rắn 147 mg
12. So sánh lượng SrCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.80 mL · 25.0 °C · Pha rắn 147 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrCO3 trắng.

**Giải thích** Sr(2+) và CO3(2-) tạo SrCO3 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 319. SrCl2 + K2CO3 · ion_srcl2_k2co3

So sánh kết tủa · SrCl2(aq) + K2CO3(aq) -> SrCO3(s) + 2KCl(aq)

**Dạng ion** Sr(2+)(aq) + CO3(2-)(aq) -> SrCO3(s)

**Mô hình** Sr(2+) và CO3(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 9.4e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận K2CO3
- 19.15 s · Xuất hiện SrCO3 trắng · 0.414 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 28.2 mg kết tủa.
- 28.88 s · Tiếp nhận K2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 4.38e+4 | 6.14 |
| 2 | 19.75 | 0.10 | 4.80e+4 | 13.4 |
| 3 | 20.35 | 0.15 | 4.62e+4 | 20.7 |
| 4 | 20.95 | 0.20 | 4.37e+4 | 28.2 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrCO3 là 147.3 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 9.73.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.8 mL — 8.9 s · 26.77 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 28.77 mL · 25.0 °C
4. Tìm SrCO3 tại vùng giọt chạm mẫu — 18.3 s · 28.77 mL · 25.0 °C
5. Nhỏ bằng pipet K2CO3 · 0.200 mL — 20.8 s · 28.92 mL · 25.0 °C · K2CO3 đã vào bình 75.0% · Pha rắn 20.3 mg
6. Dừng cấp K2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.97 mL · 25.0 °C · Pha rắn 29.5 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CO3 — 28.0 s · 28.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CO3 · 0.800 mL — 31.0 s · 29.75 mL · 25.0 °C · K2CO3 đã vào bình 97.4% · Pha rắn 132 mg
9. Ngừng thêm K2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.0 °C · Pha rắn 147 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.0 °C · Pha rắn 147 mg
11. Phân biệt SrCO3 trắng với màu dung dịch phía trên — 39.4 s · 29.77 mL · 25.0 °C · Pha rắn 147 mg
12. So sánh lượng SrCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 25.0 °C · Pha rắn 147 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrCO3 trắng.

**Giải thích** Sr(2+) và CO3(2-) tạo SrCO3 ít tan. K(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 320. MnSO4 + Na2CO3 · ion_mnso4_na2co3

So sánh kết tủa · MnSO4(aq) + Na2CO3(aq) -> MnCO3(s) + Na2SO4(aq)

**Dạng ion** Mn(2+)(aq) + CO3(2-)(aq) -> MnCO3(s)

**Mô hình** Mn(2+) và CO3(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-11.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận MnSO4
- 19.15 s · Tiếp nhận Na2CO3
- 19.15 s · Xuất hiện MnCO3 hồng rất nhạt · 0.161 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 11.0 mg kết tủa.
- 28.88 s · Tiếp nhận Na2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 7.41e+4 | 2.39 |
| 2 | 19.75 | 0.10 | 9.27e+4 | 5.20 |
| 3 | 20.35 | 0.15 | 9.46e+4 | 8.06 |
| 4 | 20.95 | 0.20 | 9.43e+4 | 11.0 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng MnCO3 là 114.9 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 9.18.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 25.8 mL — 8.9 s · 25.80 mL · 25.0 °C
3. Rót dung dịch MnSO4 · 2.00 mL — 16.2 s · 27.80 mL · 25.0 °C
4. Tìm MnCO3 tại vùng giọt chạm mẫu — 18.3 s · 27.80 mL · 25.0 °C
5. Nhỏ bằng pipet Na2CO3 · 0.200 mL — 20.8 s · 27.95 mL · 25.0 °C · Na2CO3 đã vào bình 75.0% · Pha rắn 7.88 mg
6. Dừng cấp Na2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.00 mL · 25.0 °C · Pha rắn 11.5 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2CO3 — 28.0 s · 28.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2CO3 · 1.80 mL — 31.0 s · 29.75 mL · 25.0 °C · Na2CO3 đã vào bình 97.4% · Pha rắn 101 mg
9. Ngừng thêm Na2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.0 °C · Pha rắn 115 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.80 mL · 25.0 °C · Pha rắn 115 mg
11. Phân biệt MnCO3 hồng rất nhạt với màu dung dịch phía trên — 39.4 s · 29.80 mL · 25.0 °C · Pha rắn 115 mg
12. So sánh lượng MnCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.80 mL · 25.0 °C · Pha rắn 115 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa MnCO3 hồng rất nhạt.

**Giải thích** Mn(2+) và CO3(2-) tạo MnCO3 ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 321. MnSO4 + K2CO3 · ion_mnso4_k2co3

So sánh kết tủa · MnSO4(aq) + K2CO3(aq) -> MnCO3(s) + K2SO4(aq)

**Dạng ion** Mn(2+)(aq) + CO3(2-)(aq) -> MnCO3(s)

**Mô hình** Mn(2+) và CO3(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1.8e-11.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận MnSO4
- 19.15 s · Tiếp nhận K2CO3
- 19.15 s · Xuất hiện MnCO3 hồng rất nhạt · 0.322 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 21.9 mg kết tủa.
- 28.88 s · Tiếp nhận K2CO3

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 2.55e+5 | 4.78 |
| 2 | 19.75 | 0.10 | 3.14e+5 | 10.4 |
| 3 | 20.35 | 0.15 | 3.18e+5 | 16.1 |
| 4 | 20.95 | 0.20 | 3.14e+5 | 21.9 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng MnCO3 là 114.9 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 9.18.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CO3 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 26.8 mL — 8.9 s · 26.77 mL · 25.0 °C
3. Rót dung dịch MnSO4 · 2.00 mL — 16.2 s · 28.77 mL · 25.0 °C
4. Tìm MnCO3 tại vùng giọt chạm mẫu — 18.3 s · 28.77 mL · 25.0 °C
5. Nhỏ bằng pipet K2CO3 · 0.200 mL — 20.8 s · 28.92 mL · 25.0 °C · K2CO3 đã vào bình 75.0% · Pha rắn 15.8 mg
6. Dừng cấp K2CO3 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 28.97 mL · 25.0 °C · Pha rắn 23.0 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CO3 — 28.0 s · 28.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CO3 · 0.800 mL — 31.0 s · 29.75 mL · 25.0 °C · K2CO3 đã vào bình 97.4% · Pha rắn 103 mg
9. Ngừng thêm K2CO3 và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.0 °C · Pha rắn 115 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.0 °C · Pha rắn 115 mg
11. Phân biệt MnCO3 hồng rất nhạt với màu dung dịch phía trên — 39.4 s · 29.77 mL · 25.0 °C · Pha rắn 115 mg
12. So sánh lượng MnCO3 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 25.0 °C · Pha rắn 115 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa MnCO3 hồng rất nhạt.

**Giải thích** Mn(2+) và CO3(2-) tạo MnCO3 ít tan. K(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 322. Ba(NO3)2 + K2CrO4 · ion_bano32_k2cro4

So sánh kết tủa · Ba(NO3)2(aq) + K2CrO4(aq) -> BaCrO4(s) + 2KNO3(aq)

**Dạng ion** Ba(2+)(aq) + CrO4(2-)(aq) -> BaCrO4(s)

**Mô hình** Ba(2+) và CrO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2e-10.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận K2CrO4
- 19.15 s · Xuất hiện BaCrO4 vàng chanh · 0.142 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 9.68 mg kết tủa.
- 28.88 s · Tiếp nhận K2CrO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 8.20e+4 | 2.11 |
| 2 | 19.75 | 0.10 | 9.10e+4 | 4.59 |
| 3 | 20.35 | 0.15 | 9.10e+4 | 7.12 |
| 4 | 20.95 | 0.20 | 8.99e+4 | 9.68 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaCrO4 là 253.2 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CrO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 19.6 mL — 8.9 s · 19.65 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 24.65 mL · 25.0 °C
4. Tìm BaCrO4 tại vùng giọt chạm mẫu — 18.3 s · 24.65 mL · 25.0 °C
5. Nhỏ bằng pipet K2CrO4 · 0.200 mL — 20.8 s · 24.80 mL · 25.0 °C · K2CrO4 đã vào bình 75.0% · Pha rắn 6.96 mg
6. Dừng cấp K2CrO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.85 mL · 25.0 °C · Pha rắn 10.1 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CrO4 — 28.0 s · 24.85 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CrO4 · 4.80 mL — 31.0 s · 29.52 mL · 25.0 °C · K2CrO4 đã vào bình 97.4% · Pha rắn 221 mg
9. Ngừng thêm K2CrO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.65 mL · 25.0 °C · Pha rắn 253 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.65 mL · 25.0 °C · Pha rắn 253 mg
11. Phân biệt BaCrO4 vàng chanh với màu dung dịch phía trên — 39.4 s · 29.65 mL · 25.0 °C · Pha rắn 253 mg
12. So sánh lượng BaCrO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.65 mL · 25.0 °C · Pha rắn 253 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaCrO4 vàng chanh.

**Giải thích** Ba(2+) và CrO4(2-) tạo BaCrO4 ít tan. K(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 323. SrCl2 + K2CrO4 · ion_srcl2_k2cro4

So sánh kết tủa · SrCl2(aq) + K2CrO4(aq) -> SrCrO4(s) + 2KCl(aq)

**Dạng ion** Sr(2+)(aq) + CrO4(2-)(aq) -> SrCrO4(s)

**Mô hình** Sr(2+) và CrO4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 3.6e-5.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận K2CrO4
- 20.35 s · Xuất hiện SrCrO4 vàng nhạt · 0.0863 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 3.17 mg kết tủa.
- 28.88 s · Tiếp nhận K2CrO4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.452 | 0.00 |
| 2 | 19.75 | 0.10 | 0.901 | 0.00 |
| 3 | 20.35 | 0.15 | 1.35 | 1.28 |
| 4 | 20.95 | 0.20 | 1.48 | 3.17 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrCrO4 là 167.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho K2CrO4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 22.7 mL — 8.9 s · 22.73 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 24.73 mL · 25.0 °C
4. Tìm SrCrO4 tại vùng giọt chạm mẫu — 18.3 s · 24.73 mL · 25.0 °C
5. Nhỏ bằng pipet K2CrO4 · 0.200 mL — 20.8 s · 24.88 mL · 25.0 °C · K2CrO4 đã vào bình 75.0% · Pha rắn 1.19 mg
6. Dừng cấp K2CrO4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 24.93 mL · 25.0 °C · Pha rắn 3.51 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp K2CrO4 — 28.0 s · 24.93 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch K2CrO4 · 4.80 mL — 31.0 s · 29.61 mL · 25.0 °C · K2CrO4 đã vào bình 97.4% · Pha rắn 151 mg
9. Ngừng thêm K2CrO4 và quan sát mẫu sau khi trộn — 33.3 s · 29.73 mL · 25.0 °C · Pha rắn 167 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.73 mL · 25.0 °C · Pha rắn 167 mg
11. Phân biệt SrCrO4 vàng nhạt với màu dung dịch phía trên — 39.4 s · 29.73 mL · 25.0 °C · Pha rắn 167 mg
12. So sánh lượng SrCrO4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.73 mL · 25.0 °C · Pha rắn 167 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrCrO4 vàng nhạt.

**Giải thích** Sr(2+) và CrO4(2-) tạo SrCrO4 ít tan. K(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 324. CaCl2 + Na2C2O4 · ion_cacl2_na2c2o4

So sánh kết tủa · CaCl2(aq) + Na2C2O4(aq) -> CaC2O4(s) + 2NaCl(aq)

**Dạng ion** Ca(2+)(aq) + C2O4(2-)(aq) -> CaC2O4(s)

**Mô hình** Ca(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1e-9.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CaCl2
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện CaC2O4 trắng mịn · 0.0899 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.12 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 1.87e+4 | 1.33 |
| 2 | 19.75 | 0.10 | 2.07e+4 | 2.90 |
| 3 | 20.35 | 0.15 | 2.06e+4 | 4.50 |
| 4 | 20.95 | 0.20 | 2.03e+4 | 6.12 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CaC2O4 là 128.0 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.09.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 20.8 mL — 8.9 s · 20.82 mL · 25.0 °C
3. Rót dung dịch CaCl2 · 5.00 mL — 16.2 s · 25.82 mL · 25.0 °C
4. Tìm CaC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.82 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.97 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 4.40 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.02 mL · 25.0 °C · Pha rắn 6.40 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 26.02 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.72 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 112 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 25.0 °C · Pha rắn 128 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.82 mL · 25.0 °C · Pha rắn 128 mg
11. Phân biệt CaC2O4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.82 mL · 25.0 °C · Pha rắn 128 mg
12. So sánh lượng CaC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.82 mL · 25.0 °C · Pha rắn 128 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CaC2O4 trắng mịn.

**Giải thích** Ca(2+) và C2O4(2-) tạo CaC2O4 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 325. CaCl2 + NaF · ion_cacl2_naf

So sánh kết tủa · CaCl2(aq) + 2NaF(aq) -> CaF2(s) + 2NaCl(aq)

**Dạng ion** Ca(2+)(aq) + 2F(-)(aq) -> CaF2(s)

**Mô hình** Ca(2+) và F(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 3.9e-11.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CaCl2
- 19.15 s · Tiếp nhận NaF
- 19.15 s · Xuất hiện CaF2 trắng · 0.0530 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 3.69 mg kết tủa.
- 28.88 s · Tiếp nhận NaF

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 926 | 0.786 |
| 2 | 19.75 | 0.10 | 1.21e+3 | 1.74 |
| 3 | 20.35 | 0.15 | 1.23e+3 | 2.71 |
| 4 | 20.95 | 0.20 | 1.21e+3 | 3.69 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CaF2 là 77.58 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaF — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 20.8 mL — 8.9 s · 20.82 mL · 25.0 °C
3. Rót dung dịch CaCl2 · 5.00 mL — 16.2 s · 25.82 mL · 25.0 °C
4. Tìm CaF2 tại vùng giọt chạm mẫu — 18.3 s · 25.82 mL · 25.0 °C
5. Nhỏ bằng pipet NaF · 0.200 mL — 20.8 s · 25.97 mL · 25.0 °C · NaF đã vào bình 75.0% · Pha rắn 2.65 mg
6. Dừng cấp NaF · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.02 mL · 25.0 °C · Pha rắn 3.87 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaF — 28.0 s · 26.02 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaF · 3.80 mL — 31.0 s · 29.72 mL · 25.0 °C · NaF đã vào bình 97.4% · Pha rắn 68.0 mg
9. Ngừng thêm NaF và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 25.0 °C · Pha rắn 77.6 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.82 mL · 25.0 °C · Pha rắn 77.6 mg
11. Phân biệt CaF2 trắng với màu dung dịch phía trên — 39.4 s · 29.82 mL · 25.0 °C · Pha rắn 77.6 mg
12. So sánh lượng CaF2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.82 mL · 25.0 °C · Pha rắn 77.6 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CaF2 trắng.

**Giải thích** Ca(2+) và F(-) tạo CaF2 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 326. SrCl2 + Na2C2O4 · ion_srcl2_na2c2o4

So sánh kết tủa · SrCl2(aq) + Na2C2O4(aq) -> SrC2O4(s) + 2NaCl(aq)

**Dạng ion** Sr(2+)(aq) + C2O4(2-)(aq) -> SrC2O4(s)

**Mô hình** Sr(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 5e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện SrC2O4 trắng mịn · 0.123 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 8.38 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 374 | 1.82 |
| 2 | 19.75 | 0.10 | 415 | 3.97 |
| 3 | 20.35 | 0.15 | 414 | 6.16 |
| 4 | 20.95 | 0.20 | 408 | 8.38 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrC2O4 là 174.5 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.33.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.80 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 25.80 mL · 25.0 °C
4. Tìm SrC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.80 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.95 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 6.02 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.00 mL · 25.0 °C · Pha rắn 8.78 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 26.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.70 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 153 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.0 °C · Pha rắn 174 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.80 mL · 25.0 °C · Pha rắn 174 mg
11. Phân biệt SrC2O4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.80 mL · 25.0 °C · Pha rắn 174 mg
12. So sánh lượng SrC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.80 mL · 25.0 °C · Pha rắn 174 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrC2O4 trắng mịn.

**Giải thích** Sr(2+) và C2O4(2-) tạo SrC2O4 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 327. SrCl2 + NaF · ion_srcl2_naf

So sánh kết tủa · SrCl2(aq) + 2NaF(aq) -> SrF2(s) + 2NaCl(aq)

**Dạng ion** Sr(2+)(aq) + 2F(-)(aq) -> SrF2(s)

**Mô hình** Sr(2+) và F(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 2.8e-9.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận SrCl2
- 19.15 s · Tiếp nhận NaF
- 19.15 s · Xuất hiện SrF2 trắng · 0.0635 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 5.55 mg kết tủa.
- 28.88 s · Tiếp nhận NaF

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 12.9 | 0.943 |
| 2 | 19.75 | 0.10 | 23.9 | 2.41 |
| 3 | 20.35 | 0.15 | 25.2 | 3.97 |
| 4 | 20.95 | 0.20 | 25.0 | 5.55 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng SrF2 là 122.3 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaF — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.80 mL · 25.0 °C
3. Rót dung dịch SrCl2 · 2.00 mL — 16.2 s · 25.80 mL · 25.0 °C
4. Tìm SrF2 tại vùng giọt chạm mẫu — 18.3 s · 25.80 mL · 25.0 °C
5. Nhỏ bằng pipet NaF · 0.200 mL — 20.8 s · 25.95 mL · 25.0 °C · NaF đã vào bình 75.0% · Pha rắn 3.87 mg
6. Dừng cấp NaF · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.00 mL · 25.0 °C · Pha rắn 5.83 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaF — 28.0 s · 26.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaF · 3.80 mL — 31.0 s · 29.70 mL · 25.0 °C · NaF đã vào bình 97.4% · Pha rắn 108 mg
9. Ngừng thêm NaF và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.0 °C · Pha rắn 122 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.80 mL · 25.0 °C · Pha rắn 122 mg
11. Phân biệt SrF2 trắng với màu dung dịch phía trên — 39.4 s · 29.80 mL · 25.0 °C · Pha rắn 122 mg
12. So sánh lượng SrF2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.80 mL · 25.0 °C · Pha rắn 122 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa SrF2 trắng.

**Giải thích** Sr(2+) và F(-) tạo SrF2 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 328. BaCl2 + Na2C2O4 · ion_bacl2_na2c2o4

So sánh kết tủa · BaCl2(aq) + Na2C2O4(aq) -> BaC2O4(s) + 2NaCl(aq)

**Dạng ion** Ba(2+)(aq) + C2O4(2-)(aq) -> BaC2O4(s)

**Mô hình** Ba(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện BaC2O4 trắng mịn · 0.158 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 10.8 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 937 | 2.34 |
| 2 | 19.75 | 0.10 | 1.04e+3 | 5.10 |
| 3 | 20.35 | 0.15 | 1.04e+3 | 7.91 |
| 4 | 20.95 | 0.20 | 1.02e+3 | 10.8 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaC2O4 là 224.4 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.26.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 20.8 mL — 8.9 s · 20.77 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 25.77 mL · 25.0 °C
4. Tìm BaC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.77 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.92 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 7.73 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.97 mL · 25.0 °C · Pha rắn 11.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 25.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.67 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 197 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.0 °C · Pha rắn 224 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.0 °C · Pha rắn 224 mg
11. Phân biệt BaC2O4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.77 mL · 25.0 °C · Pha rắn 224 mg
12. So sánh lượng BaC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 25.0 °C · Pha rắn 224 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaC2O4 trắng mịn.

**Giải thích** Ba(2+) và C2O4(2-) tạo BaC2O4 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 329. Ba(NO3)2 + Na2C2O4 · ion_bano32_na2c2o4

So sánh kết tủa · Ba(NO3)2(aq) + Na2C2O4(aq) -> BaC2O4(s) + 2NaNO3(aq)

**Dạng ion** Ba(2+)(aq) + C2O4(2-)(aq) -> BaC2O4(s)

**Mô hình** Ba(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện BaC2O4 trắng mịn · 0.158 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 10.8 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 941 | 2.34 |
| 2 | 19.75 | 0.10 | 1.04e+3 | 5.10 |
| 3 | 20.35 | 0.15 | 1.04e+3 | 7.91 |
| 4 | 20.95 | 0.20 | 1.03e+3 | 10.8 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaC2O4 là 224.4 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.26.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 20.7 mL — 8.9 s · 20.72 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 25.72 mL · 25.0 °C
4. Tìm BaC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.72 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.87 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 7.73 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.92 mL · 25.0 °C · Pha rắn 11.3 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 25.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.62 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 197 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 224 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 224 mg
11. Phân biệt BaC2O4 trắng mịn với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 224 mg
12. So sánh lượng BaC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 224 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaC2O4 trắng mịn.

**Giải thích** Ba(2+) và C2O4(2-) tạo BaC2O4 ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 330. BaCl2 + NaF · ion_bacl2_naf

So sánh kết tủa · BaCl2(aq) + 2NaF(aq) -> BaF2(s) + 2NaCl(aq)

**Dạng ion** Ba(2+)(aq) + 2F(-)(aq) -> BaF2(s)

**Mô hình** Ba(2+) và F(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 1.7e-6.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận BaCl2
- 19.15 s · Tiếp nhận NaF
- 21.45 s · Sau phần nhỏ giọt đầu · 0.00 mg kết tủa.
- 28.88 s · Tiếp nhận NaF
- 29.17 s · Xuất hiện BaF2 trắng · 0.00386 mg pha rắn

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.0214 | 0.00 |
| 2 | 19.75 | 0.10 | 0.0850 | 0.00 |
| 3 | 20.35 | 0.15 | 0.190 | 0.00 |
| 4 | 20.95 | 0.20 | 0.336 | 0.00 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaF2 là 136.1 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaF — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 20.8 mL — 8.9 s · 20.77 mL · 25.0 °C
3. Rót dung dịch BaCl2 · 5.00 mL — 16.2 s · 25.77 mL · 25.0 °C
4. Tìm BaF2 tại vùng giọt chạm mẫu — 18.3 s · 25.77 mL · 25.0 °C
5. Nhỏ bằng pipet NaF · 0.200 mL — 20.8 s · 25.92 mL · 25.0 °C · NaF đã vào bình 75.0% · Pha rắn 0.00 mg
6. Dừng cấp NaF · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.97 mL · 25.0 °C · Pha rắn 0.00 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaF — 28.0 s · 25.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaF · 3.80 mL — 31.0 s · 29.67 mL · 25.0 °C · NaF đã vào bình 97.4% · Pha rắn 120 mg
9. Ngừng thêm NaF và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.0 °C · Pha rắn 136 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.0 °C · Pha rắn 136 mg
11. Phân biệt BaF2 trắng với màu dung dịch phía trên — 39.4 s · 29.77 mL · 25.0 °C · Pha rắn 136 mg
12. So sánh lượng BaF2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 25.0 °C · Pha rắn 136 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaF2 trắng.

**Giải thích** Ba(2+) và F(-) tạo BaF2 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 331. Ba(NO3)2 + NaF · ion_bano32_naf

So sánh kết tủa · Ba(NO3)2(aq) + 2NaF(aq) -> BaF2(s) + 2NaNO3(aq)

**Dạng ion** Ba(2+)(aq) + 2F(-)(aq) -> BaF2(s)

**Mô hình** Ba(2+) và F(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 1.7e-6.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Ba(NO3)2
- 19.15 s · Tiếp nhận NaF
- 21.45 s · Sau phần nhỏ giọt đầu · 0.00 mg kết tủa.
- 28.88 s · Tiếp nhận NaF
- 29.17 s · Xuất hiện BaF2 trắng · 0.00622 mg pha rắn

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 0.0215 | 0.00 |
| 2 | 19.75 | 0.10 | 0.0855 | 0.00 |
| 3 | 20.35 | 0.15 | 0.191 | 0.00 |
| 4 | 20.95 | 0.20 | 0.338 | 0.00 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng BaF2 là 136.2 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaF — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 20.7 mL — 8.9 s · 20.72 mL · 25.0 °C
3. Rót dung dịch Ba(NO3)2 · 5.00 mL — 16.2 s · 25.72 mL · 25.0 °C
4. Tìm BaF2 tại vùng giọt chạm mẫu — 18.3 s · 25.72 mL · 25.0 °C
5. Nhỏ bằng pipet NaF · 0.200 mL — 20.8 s · 25.87 mL · 25.0 °C · NaF đã vào bình 75.0% · Pha rắn 0.00 mg
6. Dừng cấp NaF · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.92 mL · 25.0 °C · Pha rắn 0.00 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaF — 28.0 s · 25.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaF · 3.80 mL — 31.0 s · 29.62 mL · 25.0 °C · NaF đã vào bình 97.4% · Pha rắn 120 mg
9. Ngừng thêm NaF và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 136 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 136 mg
11. Phân biệt BaF2 trắng với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 136 mg
12. So sánh lượng BaF2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 136 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa BaF2 trắng.

**Giải thích** Ba(2+) và F(-) tạo BaF2 ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 332. MgCl2 + NaF · ion_mgcl2_naf

So sánh kết tủa · MgCl2(aq) + 2NaF(aq) -> MgF2(s) + 2NaCl(aq)

**Dạng ion** Mg(2+)(aq) + 2F(-)(aq) -> MgF2(s)

**Mô hình** Mg(2+) và F(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 6.4e-9.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận MgCl2
- 19.15 s · Tiếp nhận NaF
- 19.15 s · Xuất hiện MgF2 trắng · 0.0252 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 2.64 mg kết tủa.
- 28.88 s · Tiếp nhận NaF

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 5.63 | 0.374 |
| 2 | 19.75 | 0.10 | 12.4 | 1.09 |
| 3 | 20.35 | 0.15 | 13.3 | 1.85 |
| 4 | 20.95 | 0.20 | 13.3 | 2.64 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng MgF2 là 60.13 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaF — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.84 mL · 25.0 °C
3. Rót dung dịch MgCl2 · 2.00 mL — 16.2 s · 25.84 mL · 25.0 °C
4. Tìm MgF2 tại vùng giọt chạm mẫu — 18.3 s · 25.84 mL · 25.0 °C
5. Nhỏ bằng pipet NaF · 0.200 mL — 20.8 s · 25.99 mL · 25.0 °C · NaF đã vào bình 75.0% · Pha rắn 1.80 mg
6. Dừng cấp NaF · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.04 mL · 25.0 °C · Pha rắn 2.78 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaF — 28.0 s · 26.04 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaF · 3.80 mL — 31.0 s · 29.74 mL · 25.0 °C · NaF đã vào bình 97.4% · Pha rắn 53.1 mg
9. Ngừng thêm NaF và quan sát mẫu sau khi trộn — 33.3 s · 29.84 mL · 25.0 °C · Pha rắn 60.1 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.84 mL · 25.0 °C · Pha rắn 60.1 mg
11. Phân biệt MgF2 trắng với màu dung dịch phía trên — 39.4 s · 29.84 mL · 25.0 °C · Pha rắn 60.1 mg
12. So sánh lượng MgF2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.84 mL · 25.0 °C · Pha rắn 60.1 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa MgF2 trắng.

**Giải thích** Mg(2+) và F(-) tạo MgF2 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 333. MgSO4 + NaF · ion_mgso4_naf

So sánh kết tủa · MgSO4(aq) + 2NaF(aq) -> MgF2(s) + Na2SO4(aq)

**Dạng ion** Mg(2+)(aq) + 2F(-)(aq) -> MgF2(s)

**Mô hình** Mg(2+) và F(-) theo tỉ lệ mol 1 ∶ 2. Ksp tham chiếu 25 °C bằng 6.4e-9.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận MgSO4
- 19.15 s · Tiếp nhận NaF
- 19.15 s · Xuất hiện MgF2 trắng · 0.0253 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 2.64 mg kết tủa.
- 28.88 s · Tiếp nhận NaF

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 5.66 | 0.375 |
| 2 | 19.75 | 0.10 | 12.5 | 1.09 |
| 3 | 20.35 | 0.15 | 13.4 | 1.85 |
| 4 | 20.95 | 0.20 | 13.3 | 2.64 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng MgF2 là 60.13 mg, Q/Ksp còn 1.0000.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho NaF — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.80 mL · 25.0 °C
3. Rót dung dịch MgSO4 · 2.00 mL — 16.2 s · 25.80 mL · 25.0 °C
4. Tìm MgF2 tại vùng giọt chạm mẫu — 18.3 s · 25.80 mL · 25.0 °C
5. Nhỏ bằng pipet NaF · 0.200 mL — 20.8 s · 25.95 mL · 25.0 °C · NaF đã vào bình 75.0% · Pha rắn 1.81 mg
6. Dừng cấp NaF · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.00 mL · 25.0 °C · Pha rắn 2.78 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp NaF — 28.0 s · 26.00 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch NaF · 3.80 mL — 31.0 s · 29.70 mL · 25.0 °C · NaF đã vào bình 97.4% · Pha rắn 53.1 mg
9. Ngừng thêm NaF và quan sát mẫu sau khi trộn — 33.3 s · 29.80 mL · 25.0 °C · Pha rắn 60.1 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.80 mL · 25.0 °C · Pha rắn 60.1 mg
11. Phân biệt MgF2 trắng với màu dung dịch phía trên — 39.4 s · 29.80 mL · 25.0 °C · Pha rắn 60.1 mg
12. So sánh lượng MgF2 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.80 mL · 25.0 °C · Pha rắn 60.1 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa MgF2 trắng.

**Giải thích** Mg(2+) và F(-) tạo MgF2 ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 334. CuSO4 + Na2C2O4 · ion_cuso4_na2c2o4

So sánh kết tủa · CuSO4(aq) + Na2C2O4(aq) -> CuC2O4(s) + Na2SO4(aq)

**Dạng ion** Cu(2+)(aq) + C2O4(2-)(aq) -> CuC2O4(s)

**Mô hình** Cu(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 3e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuSO4
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện CuC2O4 xanh nhạt · 0.106 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 7.23 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 546 | 1.57 |
| 2 | 19.75 | 0.10 | 610 | 3.43 |
| 3 | 20.35 | 0.15 | 609 | 5.32 |
| 4 | 20.95 | 0.20 | 600 | 7.23 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CuC2O4 là 150.8 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 5.87.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.82 mL · 25.0 °C
3. Rót dung dịch CuSO4 · 2.00 mL — 16.2 s · 25.82 mL · 25.0 °C
4. Tìm CuC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.82 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.97 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 5.20 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.02 mL · 25.0 °C · Pha rắn 7.57 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 26.02 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.72 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 132 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 25.0 °C · Pha rắn 151 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.82 mL · 25.0 °C · Pha rắn 151 mg
11. Phân biệt CuC2O4 xanh nhạt với màu dung dịch phía trên — 39.4 s · 29.82 mL · 25.0 °C · Pha rắn 151 mg
12. So sánh lượng CuC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.82 mL · 25.0 °C · Pha rắn 151 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CuC2O4 xanh nhạt.

**Giải thích** Cu(2+) và C2O4(2-) tạo CuC2O4 ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 335. Cu(NO3)2 + Na2C2O4 · ion_cuno32_na2c2o4

So sánh kết tủa · Cu(NO3)2(aq) + Na2C2O4(aq) -> CuC2O4(s) + 2NaNO3(aq)

**Dạng ion** Cu(2+)(aq) + C2O4(2-)(aq) -> CuC2O4(s)

**Mô hình** Cu(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 3e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Cu(NO3)2
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện CuC2O4 xanh nhạt · 0.106 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 7.23 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 548 | 1.57 |
| 2 | 19.75 | 0.10 | 612 | 3.43 |
| 3 | 20.35 | 0.15 | 612 | 5.32 |
| 4 | 20.95 | 0.20 | 603 | 7.23 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CuC2O4 là 150.8 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 5.87.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.76 mL · 25.0 °C
3. Rót dung dịch Cu(NO3)2 · 2.00 mL — 16.2 s · 25.76 mL · 25.0 °C
4. Tìm CuC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.76 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.91 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 5.20 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.96 mL · 25.0 °C · Pha rắn 7.57 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 25.96 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.66 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 132 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.76 mL · 25.0 °C · Pha rắn 151 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.76 mL · 25.0 °C · Pha rắn 151 mg
11. Phân biệt CuC2O4 xanh nhạt với màu dung dịch phía trên — 39.4 s · 29.76 mL · 25.0 °C · Pha rắn 151 mg
12. So sánh lượng CuC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.76 mL · 25.0 °C · Pha rắn 151 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CuC2O4 xanh nhạt.

**Giải thích** Cu(2+) và C2O4(2-) tạo CuC2O4 ít tan. Na(+) và NO3(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 336. CuCl2 + Na2C2O4 · ion_cucl2_na2c2o4

So sánh kết tủa · CuCl2(aq) + Na2C2O4(aq) -> CuC2O4(s) + 2NaCl(aq)

**Dạng ion** Cu(2+)(aq) + C2O4(2-)(aq) -> CuC2O4(s)

**Mô hình** Cu(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 3e-8.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CuCl2
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện CuC2O4 xanh nhạt · 0.106 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 7.23 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 548 | 1.57 |
| 2 | 19.75 | 0.10 | 612 | 3.43 |
| 3 | 20.35 | 0.15 | 611 | 5.32 |
| 4 | 20.95 | 0.20 | 603 | 7.23 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CuC2O4 là 150.8 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 5.87.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 20.8 mL — 8.9 s · 20.77 mL · 25.0 °C
3. Rót dung dịch CuCl2 · 5.00 mL — 16.2 s · 25.77 mL · 25.0 °C
4. Tìm CuC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.77 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.92 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 5.20 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.97 mL · 25.0 °C · Pha rắn 7.57 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 25.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.67 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 132 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.0 °C · Pha rắn 151 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.0 °C · Pha rắn 151 mg
11. Phân biệt CuC2O4 xanh nhạt với màu dung dịch phía trên — 39.4 s · 29.77 mL · 25.0 °C · Pha rắn 151 mg
12. So sánh lượng CuC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 25.0 °C · Pha rắn 151 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CuC2O4 xanh nhạt.

**Giải thích** Cu(2+) và C2O4(2-) tạo CuC2O4 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 337. FeCl2 + Na2C2O4 · ion_fecl2_na2c2o4

So sánh kết tủa · FeCl2(aq) + Na2C2O4(aq) -> FeC2O4(s) + 2NaCl(aq)

**Dạng ion** Fe(2+)(aq) + C2O4(2-)(aq) -> FeC2O4(s)

**Mô hình** Fe(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeCl2
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện FeC2O4 vàng nhạt · 0.0998 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.85 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 91.6 | 1.48 |
| 2 | 19.75 | 0.10 | 103 | 3.24 |
| 3 | 20.35 | 0.15 | 102 | 5.03 |
| 4 | 20.95 | 0.20 | 101 | 6.85 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng FeC2O4 là 141.9 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 6.87.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.82 mL · 25.0 °C
3. Rót dung dịch FeCl2 · 2.00 mL — 16.2 s · 25.82 mL · 25.0 °C
4. Tìm FeC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.82 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.97 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 4.92 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 26.02 mL · 25.0 °C · Pha rắn 7.17 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 26.02 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.72 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 125 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.82 mL · 25.0 °C · Pha rắn 142 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.82 mL · 25.0 °C · Pha rắn 142 mg
11. Phân biệt FeC2O4 vàng nhạt với màu dung dịch phía trên — 39.4 s · 29.82 mL · 25.0 °C · Pha rắn 142 mg
12. So sánh lượng FeC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.82 mL · 25.0 °C · Pha rắn 142 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa FeC2O4 vàng nhạt.

**Giải thích** Fe(2+) và C2O4(2-) tạo FeC2O4 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 338. FeSO4 + Na2C2O4 · ion_feso4_na2c2o4

So sánh kết tủa · FeSO4(aq) + Na2C2O4(aq) -> FeC2O4(s) + Na2SO4(aq)

**Dạng ion** Fe(2+)(aq) + C2O4(2-)(aq) -> FeC2O4(s)

**Mô hình** Fe(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận FeSO4
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện FeC2O4 vàng nhạt · 0.0998 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.85 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 92.0 | 1.48 |
| 2 | 19.75 | 0.10 | 103 | 3.24 |
| 3 | 20.35 | 0.15 | 103 | 5.03 |
| 4 | 20.95 | 0.20 | 101 | 6.85 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng FeC2O4 là 141.9 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 6.87.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 20.8 mL — 8.9 s · 20.77 mL · 25.0 °C
3. Rót dung dịch FeSO4 · 5.00 mL — 16.2 s · 25.77 mL · 25.0 °C
4. Tìm FeC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.77 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.92 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 4.92 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.97 mL · 25.0 °C · Pha rắn 7.17 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 25.97 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.67 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 125 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.77 mL · 25.0 °C · Pha rắn 142 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.77 mL · 25.0 °C · Pha rắn 142 mg
11. Phân biệt FeC2O4 vàng nhạt với màu dung dịch phía trên — 39.4 s · 29.77 mL · 25.0 °C · Pha rắn 142 mg
12. So sánh lượng FeC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.77 mL · 25.0 °C · Pha rắn 142 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa FeC2O4 vàng nhạt.

**Giải thích** Fe(2+) và C2O4(2-) tạo FeC2O4 ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 339. NiSO4 + Na2C2O4 · ion_niso4_na2c2o4

So sánh kết tủa · NiSO4(aq) + Na2C2O4(aq) -> NiC2O4(s) + Na2SO4(aq)

**Dạng ion** Ni(2+)(aq) + C2O4(2-)(aq) -> NiC2O4(s)

**Mô hình** Ni(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 1e-7.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận NiSO4
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện NiC2O4 xanh lục nhạt · 0.102 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.99 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 186 | 1.52 |
| 2 | 19.75 | 0.10 | 207 | 3.31 |
| 3 | 20.35 | 0.15 | 207 | 5.14 |
| 4 | 20.95 | 0.20 | 204 | 6.99 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng NiC2O4 là 145.3 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 7.03.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 15.7 mL — 8.9 s · 15.72 mL · 25.0 °C
3. Rót dung dịch NiSO4 · 10.0 mL — 16.2 s · 25.72 mL · 25.0 °C
4. Tìm NiC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.72 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.87 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 5.03 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.92 mL · 25.0 °C · Pha rắn 7.32 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 25.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.62 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 128 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 145 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 145 mg
11. Phân biệt NiC2O4 xanh lục nhạt với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 145 mg
12. So sánh lượng NiC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 145 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa NiC2O4 xanh lục nhạt.

**Giải thích** Ni(2+) và C2O4(2-) tạo NiC2O4 ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 340. CoCl2 + Na2C2O4 · ion_cocl2_na2c2o4

So sánh kết tủa · CoCl2(aq) + Na2C2O4(aq) -> CoC2O4(s) + 2NaCl(aq)

**Dạng ion** Co(2+)(aq) + C2O4(2-)(aq) -> CoC2O4(s)

**Mô hình** Co(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 4e-6.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận CoCl2
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện CoC2O4 hồng · 0.0804 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 6.59 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 4.63 | 1.19 |
| 2 | 19.75 | 0.10 | 6.04 | 2.93 |
| 3 | 20.35 | 0.15 | 6.14 | 4.74 |
| 4 | 20.95 | 0.20 | 6.08 | 6.59 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng CoC2O4 là 138.2 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 6.95.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 15.7 mL — 8.9 s · 15.72 mL · 25.0 °C
3. Rót dung dịch CoCl2 · 10.0 mL — 16.2 s · 25.72 mL · 25.0 °C
4. Tìm CoC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.72 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.87 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 4.63 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.92 mL · 25.0 °C · Pha rắn 6.92 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 25.92 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.62 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 124 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.72 mL · 25.0 °C · Pha rắn 138 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.72 mL · 25.0 °C · Pha rắn 138 mg
11. Phân biệt CoC2O4 hồng với màu dung dịch phía trên — 39.4 s · 29.72 mL · 25.0 °C · Pha rắn 138 mg
12. So sánh lượng CoC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.72 mL · 25.0 °C · Pha rắn 138 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa CoC2O4 hồng.

**Giải thích** Co(2+) và C2O4(2-) tạo CoC2O4 ít tan. Na(+) và Cl(-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 341. ZnSO4 + Na2C2O4 · ion_znso4_na2c2o4

So sánh kết tủa · ZnSO4(aq) + Na2C2O4(aq) -> ZnC2O4(s) + Na2SO4(aq)

**Dạng ion** Zn(2+)(aq) + C2O4(2-)(aq) -> ZnC2O4(s)

**Mô hình** Zn(2+) và C2O4(2-) theo tỉ lệ mol 1 ∶ 1. Ksp tham chiếu 25 °C bằng 2e-9.

**Lượt chạy** 45.4 s · 25.0–25.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận ZnSO4
- 19.15 s · Tiếp nhận Na2C2O4
- 19.15 s · Xuất hiện ZnC2O4 trắng · 0.108 mg pha rắn
- 21.45 s · Sau phần nhỏ giọt đầu · 7.32 mg kết tủa.
- 28.88 s · Tiếp nhận Na2C2O4

**Số liệu mô phỏng** · Q tính lúc giọt chạm mẫu, khối lượng rắn tính sau 0,5 giây.

| Giọt | Thời điểm (s) | Đã thêm (mL) | Q/Ksp | Chất rắn (mg) |
|---:|---:|---:|---:|---:|
| 1 | 19.15 | 0.05 | 9.04e+3 | 1.60 |
| 2 | 19.75 | 0.10 | 1.00e+4 | 3.47 |
| 3 | 20.35 | 0.15 | 1.00e+4 | 5.39 |
| 4 | 20.95 | 0.20 | 9.87e+3 | 7.32 |

Sau khi thêm hết thuốc thử và kết thúc mô phỏng, lượng ZnC2O4 là 153.2 mg, Q/Ksp còn 1.0000. pH ước tính ở 25 °C bằng 6.71.

1. Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho Na2C2O4 — 1.5 s · Bình nhận chưa có mẫu
2. Rót dung dịch H2O · 23.8 mL — 8.9 s · 23.78 mL · 25.0 °C
3. Rót dung dịch ZnSO4 · 2.00 mL — 16.2 s · 25.78 mL · 25.0 °C
4. Tìm ZnC2O4 tại vùng giọt chạm mẫu — 18.3 s · 25.78 mL · 25.0 °C
5. Nhỏ bằng pipet Na2C2O4 · 0.200 mL — 20.8 s · 25.93 mL · 25.0 °C · Na2C2O4 đã vào bình 75.0% · Pha rắn 5.27 mg
6. Dừng cấp Na2C2O4 · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ — 25.9 s · 25.98 mL · 25.0 °C · Pha rắn 7.67 mg
7. Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp Na2C2O4 — 28.0 s · 25.98 mL · 25.0 °C
8. Sau khi quan sát, thêm phần còn lại · Rót dung dịch Na2C2O4 · 3.80 mL — 31.0 s · 29.68 mL · 25.0 °C · Na2C2O4 đã vào bình 97.4% · Pha rắn 134 mg
9. Ngừng thêm Na2C2O4 và quan sát mẫu sau khi trộn — 33.3 s · 29.78 mL · 25.0 °C · Pha rắn 153 mg
10. Mẫu ở nhiệt độ thường. — 37.3 s · 29.78 mL · 25.0 °C · Pha rắn 153 mg
11. Phân biệt ZnC2O4 trắng với màu dung dịch phía trên — 39.4 s · 29.78 mL · 25.0 °C · Pha rắn 153 mg
12. So sánh lượng ZnC2O4 sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn — 45.1 s · 29.78 mL · 25.0 °C · Pha rắn 153 mg

**Dự kiến** Với lượng mẫu của bài, dự kiến có kết tủa ZnC2O4 trắng.

**Giải thích** Zn(2+) và C2O4(2-) tạo ZnC2O4 ít tan. Na(+) và SO4(2-) còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.

## 342. CuSO₄ khan + H₂O · Bột trắng chuyển xanh · cuso4_hydration

Ngậm nước · CuSO4(s) + 5H2O(l) -> CuSO4·5H2O(s)

**Lượt chạy** 33.0 s · 24.8–25.0 °C.

- 4.37 s · Tiếp nhận CuSO4 (solid)
- 4.37 s · CuSO4 trong bình 0,357 mmol (57 mg rắn)
- 11.58 s · Tiếp nhận H2O
- 11.62 s · Mốc 1 µmol · CuSO4·5H2O tạo thành 0,00201 mmol
- 13.77 s · Đạt ít nhất một nửa lượng theo tỉ lượng · CuSO4 trong bình 4,99 mmol (796 mg rắn) · CuSO4·5H2O tạo thành 5,01 mmol
- 24.95 s · Kết quả mô hình · CuSO4 trong bình 0,0995 mmol (15,9 mg rắn) · CuSO4·5H2O tạo thành 9,9 mmol

1. Quan sát màu ban đầu của muối khan — 1.5 s · Bình nhận chưa có mẫu
2. Chuyển chất rắn CuSO4 (solid) · 1.60 g — 8.6 s · 25.0 °C
3. Theo dõi vùng tinh thể đổi màu khi được hydrat hóa — 10.7 s · 25.0 °C · CuSO4 (solid) 1.60e+3 mg
4. Rót dung dịch H2O · 0.901 mL — 13.8 s · 0.43 mL · 25.0 °C · H2O đã vào bình 97.4% · CuSO4 (solid) 800 mg · CuSO4·5H2O 1.24e+3 mg
5. Ngừng thêm H2O và quan sát mẫu sau khi trộn — 16.0 s · 0.21 mL · 25.0 °C · CuSO4 (solid) 366 mg · CuSO4·5H2O 1.92e+3 mg
6. Mẫu ở nhiệt độ thường. — 16.8 s · 0.15 mL · 24.9 °C · CuSO4 (solid) 275 mg · CuSO4·5H2O 2.07e+3 mg
7. Đối chiếu vùng muối khan trắng và tinh thể ngậm nước màu xanh — 26.8 s · 0.00 mL · 24.8 °C · CuSO4 (solid) 8.31 mg · CuSO4·5H2O 2.48e+3 mg
8. Đối chiếu lượng nước liên kết với lượng muối ngậm nước — 32.7 s · 24.8 °C · CuSO4 (solid) 4.82 mg · CuSO4·5H2O 2.49e+3 mg

**Dự kiến** Bột CuSO₄ khan màu trắng chuyển dần sang xanh lam tại vùng tiếp xúc với H₂O.

**Giải thích** Nước tham gia vào cấu trúc tinh thể CuSO₄·5H₂O. Mẫu dùng ít nước để quan sát chất rắn ngậm nước.

## 343. Mưa vàng PbI₂ · đun tan và làm nguội · golden_rain

Kết tinh · Pb(NO3)2(aq) + 2KI(aq) -> PbI2(s) + 2KNO3(aq)

**Cảnh báo trong bài** Hợp chất chì độc. Không thực hiện tại nhà. Cả phần rắn và dung dịch còn lại đều phải được thu gom như chất thải chứa chì.

**Dạng ion** Pb(2+)(aq) + 2I-(aq) -> PbI2(s)

**Lượt chạy** 2220.6 s · 25.0–90.0 °C.

- 4.47 s · Tiếp nhận H2O
- 11.78 s · Tiếp nhận Pb(NO3)2
- 19.10 s · Tiếp nhận KI
- 19.12 s · Xuất hiện PbI2 · 0.00168 mg pha rắn
- 76.90 s · Tắt gia nhiệt, dung dịch trong theo ngưỡng mô hình · 90.0 °C
- 258.48 s · PbI₂ tái kết tinh thành phiến khi nguội · 75.1 °C
- 2212.53 s · Sau khi nguội · 91.0 mg phiến PbI₂ ở 28.0 °C
- 2212.53 s · Ít nhất một nửa lượng kết tủa đã lắng.

1. Chuẩn bị hai dung dịch trong
2. Rót dung dịch H2O · 47.3 mL
3. Rót dung dịch Pb(NO3)2 · 1.56 mL
4. Rót dung dịch KI · 1.25 mL
5. Quan sát kết tủa PbI₂ vàng mịn
6. Gia nhiệt bằng đế điện và khuấy đến khi kết tủa tan hết
7. Tắt đế gia nhiệt điện, chờ dung dịch nguội
8. Theo dõi phiến vàng mọc và lắng
9. Quan sát lớp cặn và dung dịch phía trên

**Dự kiến** Khi trộn ở nhiệt độ phòng, kết tủa PbI2 vàng mịn xuất hiện tại vùng tiếp xúc rồi phân tán trong dung dịch.

**Giải thích** Pb2+ kết hợp I− tạo PbI2 ít tan. Phiến lục giác lớn lấp lánh (mưa vàng) cần hòa tan trong nước nóng rồi tái kết tinh khi nguội; trộn lạnh không tự tạo hiệu ứng đó.
