# Kiểm thử và điều tra lỗi ngày 14/12/2026

[Quay lại kế hoạch](README.md) · Các đường dẫn tính từ ChemDex trừ khi ghi rõ. Kết quả ứng với thư mục làm việc trên Windows lúc kiểm tra, gồm nhiều thay đổi cục bộ ngoài phạm vi tài liệu. HEAD là `4ff5bbc3` trước khi thêm kế hoạch. Bản chạy trình duyệt là `dist` có sẵn. Cần chạy lại trên bản build sạch trước khi phát hành.

## 1. Kết quả và cách chạy lại

| Nhóm | Kết quả quan sát | Lệnh hoặc phạm vi |
| --- | --- | --- |
| Node 22.24.0 | 139/140 đạt, 24 tệp | `node --test --test-concurrency=3 "tests/*.test.mjs"` |
| Python 3.14 với gemmi | 13/13 đạt | `python -B -m unittest discover -s tests -p "*test*.py"` |
| TypeScript | API và 7 ứng dụng con đều trả 0 | `npm run lint:api` và `npm --prefix <thư mục> run lint` cho các mục trong `scripts/projects.mjs` |
| Lab 2D | 202/202 đạt, 23 tệp | `npm --prefix lab-2d test -- --maxWorkers=3` |
| Lab 3D | 4.988/5.000 đạt, 9/361 tệp có lỗi | `npm --prefix lab-3d test -- --maxWorkers=2` |
| Lab 3D kiểm tra lại | 445/456 đạt ở 9 tệp lỗi, 11 lỗi lặp lại | Một worker, giữ nguyên ngưỡng timeout |
| Lab Safety | Ba lệnh đạt. Practical kiểm 15 tình huống, 29 loại dụng cụ, 78 quy trình, 421 bước. Có cảnh báo `import.meta` khi đóng gói CJS. | `npm --prefix lab-safety test`, `npm --prefix lab-safety run test:runtime` và `npm --prefix lab-safety run test:practical` |
| Arena | 50/50 đạt | `npm --prefix dau-truong test` |
| Edge, 5 tệp được chọn | 23/26 đạt. Đã qua hai bài ngoại tuyến hiện có, React và workspace. | `npx playwright test --project=edge --reporter=list offline.spec tool-banks.spec react-pages.spec learning-upgrade.spec workspace.spec` |
| Cập nhật gói | Hai lỗi tái hiện bằng tài nguyên giả tại localhost | [Thiết kế và bài thử](offline.vi.md) |

Node mặc định trên máy là 26.7.0. Dùng bản 22 theo `.nvmrc` và CI, không thay cấu hình hệ thống. Lần thử Lab 3D đầu với ba worker gặp `ENOENT` trong thư mục SSR tạm. Lần hoàn chỉnh dùng thư mục tạm riêng và hai worker. Vì đã thay hai yếu tố, chưa kết luận nguyên nhân của ENOENT. Python ban đầu thiếu gemmi, sau đó đã chạy được trong môi trường ảo riêng.

Chạy lại 9 tệp bằng PowerShell từ ChemDex trong cửa sổ dùng Node 22. Các biến dưới chỉ áp dụng cho tiến trình hiện tại và tiến trình con.

```powershell
$env:TEMP = (New-Item -ItemType Directory -Force .cache/verify-3d-temp).FullName
$env:TMP = $env:TEMP
npm --prefix lab-3d test -- --maxWorkers=1 chemical_water_routing.test emitted_vapor_visuals.test flame_emission.test material_transport.test sample_recorder.test scientific_catalog_regressions.test studio_program.test thermal_state.test wall_empty_boundary.test
```

## 2. Chín nhóm lỗi Lab 3D

Mốc dòng tính theo `lab-3d/tests/` tại ngày rà soát. Mỗi dòng có một ca lỗi, riêng T09 có bốn. Thứ tự sửa đề xuất là T01–T03 trước, sau đó T04–T09. Chốt hành vi cần có trước khi cập nhật giá trị kỳ vọng.

| Mã và vị trí | Bằng chứng | Việc cần làm và nghiệm thu |
| --- | --- | --- |
| T01 `scientific_catalog_regressions.test.ts:44` | `ALL_HANDCRAFTED_PROGRAMS` có 238 chương trình. Báo cáo ngày 13/12 có 236, thiếu `glucose_complex_alkaline` và `fe_cl2_burn`. Chỉ `fe_cl2_burn` trả về hồ sơ đánh giá trống. | Bổ sung hồ sơ có nguồn và giới hạn mô hình tại `src/science/reviewCatalog.ts`. Chạy lại `science:audit`, so tập ID hai chiều. Yêu cầu đủ hồ sơ và toàn bộ kiểm tra cân bằng tiếp tục chạy sau bước này. Lỗi hiện dừng trước bước cân bằng. |
| T02 `material_transport.test.ts:243` | Sau 0,1 giây ở ca 120 °C, phép cộng trong test cho 0,0041966248253 g, cần 0,0046163899139 g. Chạy riêng fixture thấy `waterVaporReleased_g` đúng bằng chênh lệch 0,0004197650886 g. | Dùng `postRecoveryExhaustG` trong `src/engine/waterVaporRouting.ts` thay cách chỉ đọc `escapedGas_g`. Tránh cộng hai lần. Xác minh cả tổng nước và tổng khối lượng với cùng mốc thời gian, cả ca 25 °C và 120 °C, có và không có nơi thu hồi. |
| T03 `studio_program.test.ts:39` | Thử từng mẫu trong 200 chương trình thường. Hai mã `chemical_garden_cuso4` và `chemical_garden_cocl2` tạo 110 mL trong khi bình thử có sức chứa 100 mL. `createStudioSample` từ chối đúng điều kiện ở `src/engine/studioProgram.ts:122`. | Kiểm tra đường chọn bình thực ở Studio. Chọn bình phù hợp cho ca thành công, giữ ca từ chối 100 mL. Kiểm tra 200 mẫu với sức chứa phù hợp, không tự cắt mất chất, không làm đổi bàn khi từ chối. |
| T04 `emitted_vapor_visuals.test.ts:146` | Fixture cho dòng thoát khoảng 1,33 × 10⁻⁷ g/s nhưng `waterVisualState` trả `outside-model`, `visibility=0`, `mistRate=0`. | Ghi đầu vào của `waterPlumeState` và nguyên nhân ngoài miền. Tách ca hơi thoát, ca có sương nhìn thấy và ca ngoài miền. So đường chạy trực tiếp với phát lại. Tránh ép hiệu ứng luôn sáng chỉ để qua test. |
| T05 `flame_emission.test.ts:19` | Test yêu cầu 6 mục, mã có 8, thêm Sr và B. Chuỗi quan sát K và Cu có số nm dù chú thích nói màu minh họa. | Định nghĩa bộ nguyên tố hỗ trợ và duyệt từng nhãn. Tách mô tả màu khỏi thông số vạch phổ. Mỗi giá trị phổ cần định danh tác nhân phát xạ, nguồn và phạm vi sử dụng. Kiểm đủ 8 nếu giữ cả hai mục mới. [NIST giải thích giới hạn cường độ tương đối theo nguồn phát](https://pml.nist.gov/PhysRefData/ASD/Html/lineshelp.html). |
| T06 `sample_recorder.test.ts:54` | Ca tốc độ 2× cho 4 bước 0,1 s, tạm dừng rồi thêm 0,5 s. Đồng hồ nhận 1,8 s. Test chờ 1,0 s. `src/handling/sampleRecorder.ts` ghi thời điểm quan sát thực. | Giữ 1,8 s nếu yêu cầu là đo tại khung quan sát. Nếu cần mẫu đúng mỗi giây, lấy mẫu trong bước tích phân đi qua mốc. Không gán số đo ở 1,8 s về 1,0 s. Kiểm tra biểu đồ, CSV, JSON, khoảng trống và thay tốc độ. |
| T07 `thermal_state.test.ts:139` | Có 13 lần cập nhật, test yêu cầu tối đa 5. Test gọi `tickSimulation(dt)` trực tiếp. `LabScene.tsx:545` gọi `tickSimulation(delta, true)` qua `BenchFrameClock`. | Tách kiểm thử tích phân trực tiếp khỏi luồng khung hình. 13 khung ở 60 FPS tạo 4 nhóm 0,05 s và còn 1 khung tích lũy theo mã hiện hành. Kiểm phần dư ở khung 15, nhiệt độ cuối và số lần cập nhật. |
| T08 `chemical_water_routing.test.ts:150` | Vượt 5.000 ms trong lần đầy đủ, ca này đạt khi chạy riêng và khi chạy lại 9 tệp. | Đo 5 lần trên máy ít tải và khi chạy CI với cùng đầu vào. So thời gian CPU, số bước và ngân sách toàn bộ suite. Giữ kiểm tra lượng vật chất, tách bài đo hiệu năng nếu cần. Chưa coi là lỗi hóa học tái hiện ổn định. |
| T09 `wall_empty_boundary.test.ts:15` | Bốn fixture `cold-nucleation`, `wet-hot-drying`, `wet-cold-condensation`, `direct-deposit` so sánh toàn bộ số thực bằng `toEqual`. Ví dụ 0,00008902404125645232 và 0,00008902404125645235. | So từng trường trên Node 22 Windows và Linux. Dùng dung sai theo đơn vị cho trường thực sau khi đo sai lệch cực đại. Giữ so khớp tuyệt đối cho ID, số hạt, thứ tự và trạng thái rời rạc. Thêm ca cố tình làm sai khối lượng để chứng minh test vẫn bắt được lỗi. |

**Tiêu chí đóng nhóm.** Lưu bảng kỳ vọng trước và sau cho từng ID, duyệt các thay đổi ý nghĩa khoa học, chạy lại 9 tệp rồi toàn bộ Lab 3D. Không cập nhật hàng loạt ảnh chụp dữ liệu hay bỏ kiểm tra để đạt tỷ lệ xanh. Tách thời gian chạy khi có tải khác khỏi số đo hiệu năng chính thức.

## 3. Liên kết và trải nghiệm người mới

**Q1 · Node.** `tests/learning-upgrade.test.mjs:19` tìm chuỗi `id: 'acid_base_titration'` trong `experiments.ts`. Mã dùng `ACID_BASE_TITRATION.id`. Đã nạp dữ liệu thực bằng tsx, cả 11 phương trình của `shared/chemistry/study-links.mjs` đều phân giải đúng và có trong 19 mục `EXPERIMENT_CURRICULUM` cùng 21 mã `LAB_PRESET_IDS`. Đây là kiểm tra danh sách. Tiếp theo dùng dữ liệu đã import cho cả hai phép so, giữ ca phương trình sai và gọi dựng từng preset trong store cô lập để kiểm tra bình, chất, hướng dẫn và trạng thái bắt đầu.

**Q2 · Hai selector Edge.** `tests/browser/learning-upgrade.spec.mjs:49` đợi tiêu đề “Thư viện nguyên tố và hợp chất” sau thao tác quay lại. Trang có “Tài liệu” và “Thư viện hóa học”. Dòng 92 đợi “Chì Iotua” nhưng tiêu đề thật dùng “lead iodide PbI2”. Xác minh URL, khu vực danh sách, bài đã chọn, thành phần trong bình và khả năng thao tác. Kiểm tra danh pháp riêng theo quy tắc Việt–Anh. Các bước sau hai lệnh bị lỗi vẫn cần chạy lại.

**Q3 · Xung đột giữa hướng dẫn và quan sát tự động.** Dùng hồ sơ Edge mới, mở `/lab-3d/?experiment=agcl_curdy_precipitation&observe=1`, chờ vùng “Quan sát tự động”, chọn “Tự thực hành”. Trace tại dòng 110 cho thấy `.lab-tour-mask` ở bước `welcome` chặn con trỏ trong 150 giây. Snapshot ghi bước 1/31, đồng thời trạng thái đã chạy xong phản ứng. Người dùng có thể tạm dừng hướng dẫn. Ca thử chưa làm thao tác đó.

- Đã chạy lại trên Edge 1280 × 800 với hồ sơ mới. Khi màn hình chào đang hiện, bài đã bắt đầu chuyển hóa chất. Bấm “Tạm dừng hướng dẫn” làm lớp phủ biến mất. Sau đó bấm được “Tự thực hành”, “Chạy quan sát”, “Tạm dừng” và “Tiếp tục”. Bài báo “Đã chạy phản ứng”, mở thông tin bình thấy AgCl. Chạy lại và dừng cho trạng thái “Đã dừng quan sát tự động”.
- Quay về tự thực hành cho tiêu đề “Chuẩn bị hai mẫu”. Lệnh cuối của test cũ đợi “Đong dung dịch Bạc Nitrat vào ống đong”. Sau khi xử lý lớp phủ, cần kiểm lại bước đầu tiên theo hướng dẫn hiện tại và điều kiện hoàn thành của nó. Giữ riêng ca phủ lần đầu để phát hiện hồi quy.
- Đề xuất ưu tiên mục đích của URL bài học. Tại `lab-3d/src/App.tsx:781`, hoãn tự mở tour khi có yêu cầu quan sát hợp lệ. Hiện nút mở hướng dẫn rõ ràng và giữ tiến độ cũ trong `useLabTour`. Khi chủ động mở tour, tạm dừng quan sát hoặc hỏi có muốn rời bài.
- Kiểm tra hồ sơ mới, đang học dở, đã xong và bị chặn lưu cục bộ. Mỗi trạng thái thử vào thẳng lab, URL bài, URL quan sát và URL sai. Với mỗi cặp, xác minh tiêu điểm bàn phím, nút tạm dừng và quay lại.
- Tách test có hướng dẫn khỏi test quan sát đã tạm dừng hướng dẫn qua UI. Ca người mới phải chứng minh xem được từ đầu. Không dùng click cưỡng bức hoặc chỉ tăng thời gian chờ.

## 4. Rà soát giao diện hẹp

Đo trên Edge với viewport 320 × 720, máy chủ preview cục bộ, chặn tài nguyên ngoài máy, chờ 1,5 s sau `DOMContentLoaded`. Kiểm 22 URL từ `data/features/main.json` cùng trang chủ, hồ sơ Cu, danh mục tiện ích, viewer và thư viện. Cả 27 lần đo có `scrollWidth <= innerWidth`. Kiểm các vai trò `textbox`, `spinbutton`, `combobox`, `button`, `slider` bằng `getByRole(role, {name: '', exact: true})`, lọc phần tử rộng hơn 0. Có 21 điều khiển trả tên trống.

| Trang | ID cần xử lý |
| --- | --- |
| Hồ sơ Cu, `js/core.js` | `video-speed-Cu-2`, `video-speed-Cu-3`, `video-seek-Cu-2`, `video-seek-Cu-3` |
| Tính toán dung dịch | `cp-mct`, `cp-mdd`, `cp-c` |
| Nhiệt động lực học | `nd-h`, `nd-s`, `nd-g` |
| Động hóa học | `dh-k`, `dh-A`, `dh-ea`, `dh-t` |
| Điện hóa học | `ne-e0`, `ne-n`, `ne-q` |
| Quang phổ | `bl-a`, `bl-e`, `bl-c`, `bl-t` |

**Q4 · Việc cần làm.** Liên kết nhãn đang nhìn thấy với input qua `htmlFor` hoặc `aria-labelledby`. Đọc rõ đại lượng, đơn vị và ngữ cảnh. Với video, phân biệt tốc độ phát và vị trí tua từng đoạn. Kiểm tra lại bằng tên mong đợi, bàn phím và NVDA. Đo lại khi mở hộp thoại, có kết quả dài và zoom lớn. Tham chiếu [WCAG 2.2](https://www.w3.org/TR/WCAG22/) các mục 1.4.10, 2.1.1, 2.4.11, 2.5.8, 3.3.2 và 4.1.2, gồm kích thước đích tối thiểu 24 × 24 CSS px với các ngoại lệ quy định. Đây là phép sàng lọc, chưa đánh giá tuân thủ WCAG toàn trang.

## 5. Khoảng trống trong kiểm tra tự động

**Q5 · Mở rộng CI.** `../.github/workflows/chemdex.yml` gọi `test:platform` với 13/24 tệp Node gốc. 11 tệp còn lại thuộc nhóm tinh thể, biên tập, học tập, phản ứng và khảo sát. Một số có lệnh riêng. Dùng lệnh chạy toàn bộ tệp gốc trong CI sau Q1. Bổ sung Python với gemmi, kiểm tra kiểu cho cả 7 ứng dụng, Arena và `lab-safety run test:runtime`. Giữ nhánh chạy nhanh cho thay đổi nhỏ, chạy đủ trước phát hành.

**Q6 · Bằng chứng lỗi.** `playwright.config.mjs` ghi HTML vào `.cache/playwright/report` và kết quả vào `.cache/playwright/results`. Workflow đang tải lên `ChemDex/playwright-report/`. Chỉnh đường dẫn theo cấu hình thực, kiểm bằng một lỗi chủ động trong lần thử CI, xác nhận báo cáo mở được và có trace phù hợp. [Tài liệu Playwright về thư mục báo cáo HTML](https://playwright.dev/docs/test-reporters) mô tả tùy chọn `outputFolder`.

**Kết thúc đợt.** Ghi ID commit, trạng thái tệp thay đổi, phiên bản runtime, mã băm dữ liệu, trình duyệt và kết quả từng nhóm. Chạy bản build sạch, bản dùng cache và so danh mục tệp, URL công khai, khả năng mở trang, số liệu cùng dữ liệu mẫu. Chỉ dùng kết quả từ đúng bản đóng gói để đưa ra quyết định phát hành.
