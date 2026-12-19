# ChemDex · Phòng thí nghiệm 3D

[Trang chính](../README.md) · [Bản đồ mã nguồn](../docs/README.md) · [Lệnh và thư viện](package.json)

Theo dõi một lần rót từ [thao tác](src/handling/) qua [dòng chất lỏng](src/pour/) đến [trạng thái bàn](src/store/useAppStore.ts). Khi thể tích đúng nhưng hình ảnh lệch, so sánh [hình học bình](src/science/vesselDimensions.ts), [khung tọa độ hiệu ứng](src/simulation/render/VesselEffectsFrame.tsx) và [cảnh](src/components/three/LabScene.tsx). Khi tải lại sai, kiểm tra [dữ liệu lưu](src/store/persistence.ts) trước khi sửa mô phỏng.

## Đo độ mượt và kiểm tra hiệu ứng

| Tình huống | Mã cần xem | Cách kiểm tra |
| --- | --- | --- |
| Giật sau khi đổi chất lượng | [Bộ đo](src/render/FrameTelemetry.tsx) · [Quyết định đổi mức](src/render/adaptiveQuality.ts) · [Độ phân giải](src/render/renderResolution.ts) | Giữ nguyên góc nhìn và kích thước cửa sổ. Tách thời gian biên dịch shader lần đầu khỏi lúc chạy ổn định. Ghi trung vị, p95 theo ms, số lệnh vẽ và loại GPU. |
| Hơi vụt biến mất | [Nguồn hơi](src/vfx/waterVisualState.ts) · [Sương từ vũng nước](src/vfx/particles/Steam.tsx) | Xem lưu lượng, độ ẩm và tuổi hạt. Kiểm tra khi tạm dừng rồi tiếp tục. Nhiệt độ riêng lẻ chưa đủ để sinh sương. |
| Bọt đổi quỹ đạo theo FPS | [Chuyển động](src/vfx/particles/bubbleMotion.ts) · [Kiểm thử](tests/particle_pool_motion.test.ts) | So vị trí sau cùng khoảng thời gian ở 20, 30, 60 và 144 Hz. Đối chiếu riêng với lớp hạt của [mô phỏng vật lý](src/simulation/render/). |
| Hạt còn sót khi xóa mẫu | [Bộ nhớ hạt](src/vfx/particles/ParticlePool.ts) · [Vùng tải GPU](tests/particle_pool_rendering.test.ts) | Thử phát hạt trước khung đầu, xóa hai lần, tạo lại và kiểm tra số instance. |

Chạy `npx tsx scripts/benchmarkParticlePool.ts` để đo CPU bằng µs mỗi lần cập nhật sau lượt làm nóng. Phép đo dùng mesh trong bộ nhớ, chưa tính GPU, phản ứng và giao diện. Để chạy riêng các ca liên quan dùng `npm test -- --fsModuleCache tests/particle_pool_motion.test.ts tests/particle_pool_rendering.test.ts tests/adaptive_quality.test.ts tests/frame_telemetry.test.ts`.

Khi kiểm tra trình duyệt, đặt hai cốc trên bàn, rót một phần, tạm dừng, xoay camera và tiếp tục. Quan sát vạch chia, mặt thoáng, bóng tiếp xúc và điểm giọt chạm. Làm lại ở chiều ngang điện thoại. Đọc lỗi shader trong Console và ghi riêng kết quả WebGL phần mềm. Các lệnh audit dùng Vite trực tiếp có thể yêu cầu cổng riêng. Xem [ví dụ với pipet](scripts/auditPipettePresentationBrowser.mjs).

### Đo lại trên Chrome

Trong thư mục Lab 3D, chạy `npx vite --port 6767 --strictPort`. Mở terminal thứ hai ở cùng thư mục và chạy `node scripts/benchmarkVaporBrowser.mjs`. Cần Chrome và Playwright của ChemDex. Nếu đổi địa chỉ, đặt biến `LAB_AUDIT_ORIGIN`. Trình đo đọc các mô-đun Vite đang chạy nên cần máy chủ phát triển.

[Phép đo](scripts/benchmarkVaporBrowser.mjs) đặt một cốc và nguồn hơi giả lập, chờ 12 giây rồi lấy 180 khoảng thời gian giữa các khung hình React Three Fiber của bàn thao tác. Xem ảnh và JSON theo chiều rộng trong `../.cache/lab-vapor/`. Trường `fps` dùng tổng thời gian của cả 180 khoảng. Trường `tiers` cho biết các mức chất lượng đã dùng. `peak` là số hạt hơi nhìn thấy cao nhất, `calls` là số lệnh vẽ ở khung cuối. So các lần chạy trên cùng GPU và cùng mức chất lượng. Khung 844 × 390 mô phỏng vùng hiển thị cảm ứng, chưa đo được nhiệt độ hoặc tiêu thụ pin trên điện thoại.

**Kết quả tham khảo ngày 19/12/2026.** Chrome chạy không cửa sổ trên Windows với Intel UHD Graphics qua Direct3D 11. Mỗi dòng là một lượt đo riêng, không có lỗi console hoặc cảnh báo shader. FPS trung bình có thể che khuất khung hình chậm. Chẳng hạn, ở 1280 × 800, p95 vượt ngân sách 16,7 ms của màn hình 60 Hz.

| Khung nhìn | Mức tự chọn | FPS trung bình | Trung vị | p95 | Lệnh vẽ cuối |
| --- | --- | ---: | ---: | ---: | ---: |
| 1280 × 800 | low | 69,3 | 14,0 ms | 20,1 ms | 112 |
| 844 × 390 | high | 99,5 | 10,2 ms | 11,9 ms | 189 |

Đây là cảnh một cốc với nguồn hơi được cấp lại mỗi 200 ms. Cần đo riêng khi chạy nhiều phản ứng đồng thời hoặc quay video. Không dùng chênh lệch giữa hai hàng để suy ra mức tăng tốc do tối ưu.

### Theo dõi trạng thái bàn

| Thao tác | Tệp đầu tiên | Điều kiện cần giữ |
| --- | --- | --- |
| Tạm dừng hoặc tăng tốc | [Đồng hồ](src/core/clock.ts) · [Hoạt động canvas](src/render/RenderActivity.tsx) | Không cộng thời gian tab bị ẩn vào thời gian thí nghiệm. |
| Nhả pipet | [Lệnh chuyển mẫu](src/handling/instrumentOperations.ts) · [Đường đi](src/handling/instrumentTransit.ts) | So thời điểm phát lệnh, giọt rời đầu và lượng đến bình nhận. |
| Xem phản ứng tự động | [Bộ chạy](src/vfx/autoplay/AutoExperiment.ts) · [Kiểm thử](tests/auto_experiment.test.ts) | So lượng đã cấp và còn lại. Bàn thao tác của người học phải được giữ nguyên. |
| Kiểm tra kết tủa | [Lớp hạt](src/simulation/render/PrecipitateParticleLayer.tsx) · [Ngân sách hạt](src/simulation/render/precipitateBudget.ts) | Đổi chất lượng chỉ được ảnh hưởng phần thể hiện, giữ nguyên lượng chất trong mô hình. |

## Chạy riêng

Dùng Node.js 22, mở terminal tại `lab-3d`. Chạy `npm ci` khi thiết lập lần đầu hoặc khi lockfile thay đổi, sau đó `npm run dev`. Mở địa chỉ terminal in ra. Chạy các bước kiểm tra dưới đây trong terminal thứ hai.

```sh
npm run lint
npm test -- --fsModuleCache
npm run build
```

Để thử trong toàn bộ website, quay về thư mục ChemDex, chạy `npm run build` rồi `npm run preview`. Xem [cấu hình dịch vụ](../README.md#biến-môi-trường) khi cần chức năng trực tuyến.

## Giao diện gọn và thao tác trực tiếp

Lần đầu vào lab, **Hướng dẫn tương tác** tự mở với 31 bước nhỏ ngay trên giao diện thật. Mỗi bước phóng nổi nút/ô nhập hoặc đưa camera gần cốc 3D, khoanh vùng sáng, có mũi tên chỉ dẫn và làm mờ vùng còn lại. Người dùng tự thêm cốc rỗng, chọn cốc, tìm H2O, đong và xác nhận 10 mL, đọc số liệu, thử khóa/tạm dừng, mở bài học và điều khiển một bài mẫu tự động. Các bước thao tác chỉ tự chuyển sau khi hành động được kiểm tra; nút tiếp tục không cho bỏ qua yêu cầu.

Nút **Hướng dẫn** ở đầu trang cho phép tiếp tục hoặc bắt đầu lại sau khi hoàn tất. `Esc` hoặc dấu × tạm dừng tour và lưu tiến độ trên trình duyệt. Nếu cốc thực hành đã mất khi mở lại, tour quay về bước thêm cốc; nếu bài tự động chưa được khôi phục, tour quay lại bước chọn phản ứng. Biểu tượng sách trong thẻ hướng dẫn mở tài liệu giải thích 8 chủ đề. Tour hỗ trợ Việt/Anh, bàn phím và điện thoại; thẻ hướng dẫn nằm riêng phía dưới màn hình nhỏ để vùng thao tác vẫn dùng được.

Khi server đang chạy, dùng `node scripts/auditOnboardingBrowser.mjs` để thực hiện toàn bộ tour trên desktop và điện thoại bằng nút/ô nhập thật, kiểm tra 10 mL nước thực nhận, làm mờ, vị trí thẻ hướng dẫn, lưu/tiếp tục và mở lại tài liệu. Kết quả và ảnh nằm trong `artifacts/interactive-onboarding`; có thể đổi địa chỉ server bằng `LAB_AUDIT_ORIGIN` và thư mục kết quả bằng `LAB_AUDIT_OUTPUT`.

Menu **ChemDex** ở góc chứa điều hướng website. Mở kho bằng nút **Hóa chất**, thông tin bình bằng **Quan sát**; `Esc` đóng các bảng. **Dụng cụ & số đo** mở đũa khuấy, pipet, khăn lau và số đo. **Thiết lập** chứa góc nhìn, môi trường, âm thanh và công cụ nâng cao.

Trong **Hóa chất → Bài học**, chọn thẻ hiện tượng rồi **Tạo mẫu và chạy trên bàn** để khởi động chương trình cục bộ. Mẫu cần nhiệt/mồi phải đủ điều kiện. Khi bình nguồn gần bình nhận, giữ nút **Giữ để rót** (hoặc Space/Enter khi nút có focus); thả để ngừng và hạ bình. Tia rửa có thể hoàn tác/làm lại cùng lượng vật chất đã chuyển.

[Nâng cấp và kiểm chứng ngày 15/11/2026](docs/research/compact-lab-upgrade-2026-11-15.vi.md) gồm UI desktop/mobile, sửa rót/rửa, lớp kim loại nhiều tầng, mặt xoáy chung và tinh thể muối.

[Nâng cấp hiệu ứng và dụng cụ ngày 18/11/2026](docs/research/effect-function-upgrade-2026-11-18.vi.md) sửa đường rơi chất rắn, đồng bộ cân/nhiệt kế/pH khi tạm dừng hoặc đổi tốc độ, và giới hạn upload bọt/sương theo số hạt hiện hữu; kèm kiểm tra trình duyệt và lệnh tái chạy.

[Nâng cấp toàn diện 5 giai đoạn ngày 20/11/2026](docs/research/lab-3d-upgrade-2026-11-20.vi.md) tối ưu collider vỏ rỗng & giấc ngủ Rapier Worker (giảm median CPU 20 bình/50 mẫu rắn từ 174,55 ms xuống 19,11 ms), bổ sung cầu nối `MatterLedger`, cuốn huyền phù khi khuấy, phân nhánh nồng độ axit/thụ động hóa, cân bằng hơi–lỏng bình kín, enthalpy pha loãng H₂SO₄, oxy hóa NO ngoài miệng bình, tách chunk tải lười và chấm điểm thực hành xuất JSON.

## Vật lí có kiểm chứng — bản thử nghiệm

Mở **Thiết lập → Vật lí** trên thanh công cụ để bật runtime Rapier trong Worker, xem 184 hồ sơ vật thể/chất và dùng bàn kiểm chứng lực, áp suất, hút pipet, bể nhiệt, thu khí, độ nhớt và nóng chảy băng. Nhánh mới tắt mặc định: tải lớn, hình học phụ kiện và hiệu chuẩn thực nghiệm còn chưa đạt đủ tiêu chí nghiệm thu.

[Báo cáo triển khai và giới hạn](docs/research/verified-physics.vi.md). Chạy `npm run physics:audit` để tạo bảng bao phủ, `npm run physics:benchmark` để đo CPU; audit giao diện bằng `node scripts/auditVerifiedPhysics.mjs` khi Vite chạy ở cổng 6773.

## Kho phản ứng và chuỗi có nguồn

Trong lab, mở **Bài học → Kho mở rộng & chuỗi** để tra 1.299 phương trình, 378 phương trình ion rút gọn và 5.740 chuỗi mẫu ba bước. Mỗi bước có điều kiện, chất bổ sung và nguồn đối chiếu theo họ phản ứng. Các mục tra cứu được phân biệt với bài mô phỏng có runtime riêng.

Từ thư mục ChemDex, dùng `npm run catalog:build`, `npm run catalog:audit` và `npm run test:reactions` để tái tạo/kiểm tra dữ liệu. Xem [phân tích, schema và bằng chứng](docs/research/reaction-data-1000plus.vi.md).

## Trạng thái chất và hiệu ứng 3D

[Báo cáo nâng cấp](docs/research/stock-and-product-appearance.vi.md) ghi thay đổi renderer, nguồn hóa học và giới hạn mô hình. [Bảng từng chất](docs/research/stock-product-appearance-2026-10-28/material-inventory.vi.md) bao phủ kho hiện tại và các profile sản phẩm. Dùng `node --import tsx scripts/auditStockMaterials.ts` để cập nhật bảng; `node scripts/auditMaterialAppearance.mjs` chụp kiểm tra khi Vite dev chạy ở cổng 6773.

[Nâng cấp kết bông và khuấy](docs/research/flocculation.vi.md) bổ sung quần thể lơ lửng/lắng có bảo toàn khối lượng, vỡ bông có điều kiện và ba mức khuấy. Chạy `node scripts/auditFlocculation.mjs` để kiểm tra runtime. Tham số cấu trúc và lực bám được đánh dấu là giả định minh họa.

[Tối ưu mô phỏng và đo khung hình](docs/research/performance-upgrade.vi.md) ghi benchmark CPU trước/sau, đối chiếu quỹ đạo có seed và kiểm tra đổi chất lượng khi tạm dừng. Dùng `node --import tsx scripts/benchmarkPrecipitation.ts current 9` để tái chạy phép đo và kiểm tra với baseline.

[Phản ứng tiếp xúc và dòng tràn](docs/research/contact-and-discharge.vi.md) tách thời gian hóa học khỏi trình chiếu, sửa đầu áp/lưu lượng và ghi cơ sở của các bước nâng cấp tiếp. Kiểm tra gộp phản ứng và pipeline tràn hiện hành bằng `node scripts/auditContactAndDischarge.mjs`.

[Kho tràn ngoài thành hữu hạn](docs/research/finite-exterior-overflow.vi.md) bổ sung thành → bay → vũng với cùng kho chất, mesh theo thể tích, cân và persistence. Chạy `node scripts/auditOverflowTransport.mjs`; báo cáo ghi rõ các giới hạn bám ướt/hình dạng/lưu lượng chưa hiệu chuẩn.

[Phản ứng tiếp tục khi lấy bớt mẫu](docs/research/reaction-continuation.vi.md) sửa phản ứng nguồn bị xóa khi rót/hút/xả phễu, giữ kho còn lại, nhiệt và khí đã thoát. Chạy `node scripts/auditReactionContinuation.mjs` để kiểm tra ba đường rót/hút trong app thật.

[Màng tràn quanh miệng tròn](docs/research/circular-overflow.vi.md) thay dải tràn dày tại một phía bằng màng quanh vành cho bình đứng đồng mức; đồng bộ mesh bay, vị trí va chạm và nhập vũng đồng thời. Báo cáo có ảnh, kiểm tra thể tích và benchmark CPU, cùng các điều kiện áp dụng chưa hiệu chuẩn.

[Hóa học trong mẫu đang vận chuyển](docs/research/aliquot-contact-chemistry.vi.md) cho phản ứng dung dịch được hỗ trợ tiếp tục trong dòng bay, trên thành và trong pipet; thêm kho pipet chung, giao dịch hút/nhả đồng thời, lưu và khôi phục mẫu. Audit gồm 48 chương trình, tích phân thời gian tới nơi và app thật.

[Dung tích và hình học dùng chung thước SI](docs/research/world-scale.vi.md) sửa sai lệch kích thước 14 thân bình, đồng bộ profile rót/va chạm với chiều dài vật lý và đổi thước nội bộ của hạt, bọt, giọt thành. `node scripts/auditWorldScale.mjs` đo mesh thật ở mức đầy/nửa bình, ghi rõ sai số đa giác và chạy lại bảo toàn dòng tràn trong Chrome.

[Hạt và khí khi bình đang nghiêng/rót](docs/research/tilted-particles.vi.md) đồng bộ hiệu ứng với ma trận thân thật, đổi hướng lắng/nổi và độ sâu áp suất theo mặt nước nghiêng, giữ hơi/khí đã thoát trong tọa độ thế giới. `node scripts/auditTiltedParticles.mjs` kiểm tra bốn bình, instance buffer, bảo toàn, tạm dừng và đổi chất lượng.

[Vòng đời đám khí](docs/research/gas-cloud-lifecycle.vi.md) tách khí ngoài bình khỏi renderer nguồn, giữ đuôi khí khi kết thúc/thay/xóa mẫu và nhận receipt khí thoát một lần. `node scripts/auditGasCloudLifecycle.mjs` kiểm tra ledger, đổi chất lượng, tạm dừng, tháo/mount Canvas và chống phát lại flux sau reload.

[Mặt cặn hữu hạn khi nghiêng bình](docs/research/sediment-surface.vi.md) bổ sung mặt cặn hạt rời có thư giãn theo ngưỡng ma sát tham chiếu, mesh kín theo thể tích và va chạm hạt trên cùng mặt. `node scripts/auditSedimentSurface.mjs` kiểm tra bốn bình trong Chrome; báo cáo ghi rõ gel/bột mịn, dòng cặn qua cửa và hiệu chuẩn vật liệu còn chưa giải.

[Nêm dung dịch mỏng](docs/research/thin-liquid.vi.md) sửa tích phân, đầu áp và điểm bắt đầu rót khi gần cạn; giữ lượng nhỏ trong hiển thị và pipeline, tăng số cạnh theo độ mỏng của nêm. `node scripts/auditThinLiquid.mjs` kiểm tra mesh đã upload, uniform WebGL và bảo toàn nước ở bốn bình; báo cáo tách độ chính xác hình học khỏi giới hạn mao dẫn và hiệu chuẩn lưu lượng.

[Lưới nước theo cung ướt](docs/research/wet-arc-mesh.vi.md) giảm lưới dày ở phần khô, đưa buffer/clipping về gần điểm đỡ để sửa sai số lớp nước trải phẳng. Báo cáo có benchmark CPU trước–sau cùng kịch bản, đo các uniform ngay sau draw của từng lớp, bảo toàn khi rót và kiểm tra phễu hai pha qua bốn mức chất lượng.

[Đầu áp khi nguồn có vật rắn](docs/research/displaced-source-flow.vi.md) nối mặt thoáng có chiếm chỗ với đầu áp, giới hạn lượng dung dịch rời bình và mẫu huyền phù hữu hạn. Audit đo bốn nguồn có đồng, vận chuyển CuS và hồi quy phản ứng; báo cáo tách mô hình chiếm chỗ tham chiếu khỏi sai lệch mesh vật rắn còn phải sửa.

[Giữ đủ thể tích vật rắn](docs/research/solid-volume-layout.vi.md) bỏ thu nhỏ mảnh để nhét vừa bình, bố trí bằng bao không giao nhau trong từng nhóm và giữ kế hoạch khi tan. Báo cáo đo ma trận thật ở bốn mức chất lượng, chi phí CPU và giới hạn còn lại khi ghép hình học vật rắn với mực nước/đầu áp.

[Phần vật rắn ngập thật](docs/research/stock-immersion.vi.md) nối lưới vật rắn với mặt nước, hệ hạt, dung tích nhận mẫu và đầu áp ở các bố trí được hỗ trợ. Audit dùng nắp miệng độc lập, đo 16 tư thế trong Chrome và xác nhận ca bình tam giác chưa đủ head sẽ không chảy; các dạng bột, vật nổi và tiếp xúc động còn được ghi rõ là chưa giải.

[Hai pha có vật rắn trong phễu phân lớp](docs/research/layered-stock.vi.md) giải mặt phân cách và mặt thoáng theo phần rắn ngập, thêm mesh stock trong phễu và giữ thể tích pha trong aliquot xả/tràn. Audit đo 24 snapshot ở hai thứ tự pha, kiểm tra khi vật rắn giảm khối lượng và xả hết từng pha; thủy lực xả đáy vẫn là phần chưa hoàn thành.

[Cột áp hai pha và dòng xả hữu hạn](docs/research/funnel-discharge.vi.md) thay tốc độ phễu phân lớp cố định bằng tích phân cửa ngập theo pha, dùng midpoint theo thời gian và nối nguồn → dòng bay → bình nhận/tràn trong cùng kho chất. Có oracle áp suất/thời gian, kiểm tra Chrome với cửa khô, nguồn đậy kín và bình nhận bị dời; các giả định Cd, ống đã mồi và phần chưa giải được ghi riêng.
