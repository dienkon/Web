# Hình thái kết tinh & bám kim loại theo từng phản ứng thực tế

Cập nhật: 12/12/2026.

## 1. Vì sao không thể gộp chung một dạng kết tinh cho mọi phản ứng cùng kim loại sản phẩm?

Trước đợt nâng cấp này, bộ dựng 3D (`MetalDepositLayer.tsx`) và 2D (`instantRuleSolver.ts`, `VesselPhysicsOverlay.tsx`) chỉ phân loại theo **kim loại sản phẩm** (`Cu`/`Fe` luôn vẽ vỏ mạ phẳng đồng nhất + chỏm thấp; `Ag`/`Pb` luôn vẽ cùng một bộ que tinh thể kim), đồng thời một số profile hiệu ứng (`equationVisualProfiles.ts`, `substanceReactionEffects.ts`) phát ra hạt lấp lánh trôi nổi cho cả những phản ứng mạ mịn hoặc tráng gương.

Trong thực nghiệm điện hóa – luyện kim thủy lực (cementation / galvanic displacement), hình thái (morphology) kết tinh của kim loại sản phẩm không chỉ phụ thuộc nguyên tố tạo thành mà bị chi phối mạnh bởi **4 yếu tố vật lý – hóa học**:

1. **Quá thế / hiệu thế điện cực chuẩn ($\Delta E^\circ$) & cơ chế Barton–Bockris**:
   - $\Delta E^\circ$ nhỏ đến vừa phải (vd: $\text{Cu} + \text{AgNO}_3$ với $+0.46\text{ V}$; $\text{Zn} + \text{Pb(NO}_3)_2$ với $+0.63\text{ V}$; $\text{Fe} + \text{CuSO}_4$ với $+0.78\text{ V}$): tốc độ truyền electron cân bằng với tốc độ khuếch tán ion, cho phép nguyên tử sắp xếp theo mặt tinh thể năng lượng thấp (màng mịn $<1\ \mu\text{m}$ ở Cu trên Fe; nhánh kim FCC $60^\circ$ ở Ag trên Cu; phiến lá dương xỉ phẳng 2D ở Pb trên Zn).
   - $\Delta E^\circ$ cao đến cực cao (vd: $\text{Zn} + \text{CuSO}_4$ với $+1.10\text{ V}$; $\text{Mg} + \text{CuSO}_4$ với $+2.71\text{ V}$; $\text{Mg} + \text{AgNO}_3$ với $+3.17\text{ V}$): tạo mầm ồ ạt vượt xa tốc độ tăng trưởng tinh thể, tạo cấu trúc vi xốp / bột siêu mịn bẫy ánh sáng nên có màu **nâu đen / xám than mờ** thay vì ánh kim sáng.
2. **Hiệu ứng anion ($\text{Cl}^-$ so với $\text{SO}_4^{2-}$ và $\text{NO}_3^-$)**:
   - $\text{SO}_4^{2-}$ kích thước lớn, trơ $\rightarrow$ bám đồng đều trên sắt (`fe_cuso4`), nhưng hầu như không phá được màng $\text{Al}_2\text{O}_3$ (`al_cuso4` chỉ mọc cụm hạt cầu $1\text{--}4\ \mu\text{m}$ tại vết xước).
   - $\text{Cl}^-$ nhỏ, phối trí mạnh $\rightarrow$ phá màng oxit và ăn mòn lỗ vi pin cực nhanh: trên Fe (`fe_cucl2`) tạo vỏ hạt thô sần sẫm màu hơn `fe_cuso4`; trên Al (`al_cucl2`) bung khối đồng xốp san hô đỏ gạch kèm tỏa nhiệt mạnh và khí $\text{H}_2$ phụ.
3. **Khí $\text{H}_2$ đồng phát từ phản ứng phụ với nước / thủy phân cation**:
   - Ở `mg_cuso4`, `al_cucl2`, `mg_agno3`, `al_agno3`, `mg_feso4`, bọt khí $\text{H}_2$ tại bề mặt kim loại phá vỡ tính đối xứng tinh thể, biến kết tủa thành dạng san hô xốp hoặc bột bồ hóng tối màu.
4. **Dị hướng mặt tinh thể (FCC / BCC) & phản ứng tạo màng trên thủy tinh**:
   - **Cây Bạc** ($\text{Cu} + \text{AgNO}_3$): nhánh kim mảnh sắc cạnh góc $\sim 60^\circ$ dọc trục song tinh FCC $\langle 111 \rangle / \langle 110 \rangle$.
   - **Cây Chì / Arbor Saturni** ($\text{Zn} + \text{Pb(NO}_3)_2$): các phiến lá phẳng bản rộng, răng cưa hình lá dương xỉ ánh kim xám xanh — khác hẳn kim mảnh của bạc.
   - **Tráng bạc Tollens** ($\text{Ag(NH}_3)_2^+ + \text{RCHO}/\text{glucose}$): nồng độ $\text{Ag}^+$ tự do cực thấp tránh mọc nhánh dendrite; ban đầu xuất hiện sương keo bạc màu nâu khói rồi tụ kết thành lớp màng gương phản xạ cao bám thành thủy tinh (`SilverMirrorLayer.tsx`), không có kim bạc rơi giữa lòng ống.

---

## 2. Bảng đối chiếu hình thái chuẩn cho từng phản ứng trong ChemDex

| ID phản ứng | Phương trình | $\Delta E^\circ$ (V) | `MetalDepositHabit` (3D) | Vỏ mạ sát nền (Sheath) | Màu tươi $\to$ trưởng thành | Hình thái thực nghiệm & cách hiển thị |
|---|---|---|---|---|---|---|
| `fe_cuso4` | $\text{Fe} + \text{CuSO}_4 \to \text{FeSO}_4 + \text{Cu}$ | $+0.78$ | `conformal_satin_film` | Có (cắt đúng mực nước) | `#d98462` $\to$ `#bc5d3e` | Lớp mạ đồng đỏ hồng/đỏ gạch satin mịn $<1\ \mu\text{m}$ bám khít phần sắt ngập nước; dung dịch trong dần sang xanh lục nhạt, không có kim tuyến trôi nổi. |
| `fe_cucl2` | $\text{Fe} + \text{CuCl}_2 \to \text{FeCl}_2 + \text{Cu}$ | $+0.78$ ($+\text{Cl}^-$) | `nodular_crust` | Có (nhám, sẫm) | `#a44626` $\to$ `#722a15` | Vỏ đồng sần hạt thô (nodular) màu đỏ nâu sẫm, dày và xốp hơn rõ rệt so với `fe_cuso4` do ăn mòn lỗ $\text{Cl}^-$. |
| `zn_cuso4` | $\text{Zn} + \text{CuSO}_4 \to \text{ZnSO}_4 + \text{Cu}$ | $+1.10$ | `spongy_moss` | Có (nền tối mờ) | `#361b12` $\to$ `#4f2517` | Lớp đồng rêu xốp (spongy moss) màu nâu đen bẫy ánh sáng bám tơi quanh hạt kẽm. |
| `zn_cucl2` | $\text{Zn} + \text{CuCl}_2 \to \text{ZnCl}_2 + \text{Cu}$ | $+1.10$ ($+\text{Cl}^-$) | `spongy_moss` | Có (nền tối mờ) | `#542718` $\to$ `#7c341a` | Bụi đồng rêu xốp màu nâu đỏ sẫm đến nâu đen phồng tơi quanh hạt kẽm. |
| `al_cuso4` | $2\text{Al} + 3\text{CuSO}_4 \to \text{Al}_2(\text{SO}_4)_3 + 3\text{Cu}$ | $+2.00$ ($\text{Al}_2\text{O}_3$) | `globular_rosette` | **Không** | `#a84a2a` $\to$ `#82361d` | Nhôm vẫn ánh bạc trừ các cụm hạt cầu đồng đỏ nâu mọc cục bộ tại vị trí khuyết tật màng $\text{Al}_2\text{O}_3$. |
| `al_cucl2` | $2\text{Al} + 3\text{CuCl}_2 \to 2\text{AlCl}_3 + 3\text{Cu}$ | $+2.00$ ($+\text{Cl}^-$) | `coral_sponge` | Có (nhám đỏ gạch) | `#9c3b1e` $\to$ `#7a2b16` | Khối đồng xốp dạng san hô/bông đỏ gạch phồng thể tích mạnh kèm bọt $\text{H}_2$ phụ và hơi ấm. |
| `mg_cuso4` | $\text{Mg} + \text{CuSO}_4 \to \text{MgSO}_4 + \text{Cu}$ | $+2.71$ ($+\text{H}_2$) | `dark_sponge_powder` | Có (nền nâu đen mờ) | `#3a2018` $\to$ `#572c1d` | Bột xốp đồng siêu mịn màu nâu đen/bồ hóng bám tơi quanh dải magie đang sủi khí $\text{H}_2$. |
| `cu_agno3` | $\text{Cu} + 2\text{AgNO}_3 \to \text{Cu(NO}_3)_2 + 2\text{Ag}$ | $+0.46$ | `acicular_dendrite` | **Không** | `#eef2f7` $\to$ `#dce4ee` | Cây Bạc (*Arbor Dianae*): nhánh kim mảnh sắc nét góc $\sim 60^\circ$ trắng bạc gương lấp lánh mọc trực tiếp trên nền đồng đỏ. |
| `fe_agno3` | $\text{Fe} + 2\text{AgNO}_3 \to \text{Fe(NO}_3)_2 + 2\text{Ag}$ | $+1.24$ | `velvet_moss_dendrite` | **Không** | `#9aa2ae` $\to$ `#b6bec9` | Lớp rêu bạc xám dày ngắn dạng lông nhung ("silver fur"), mờ và tơi hơn cây bạc trên đồng. |
| `zn_agno3` | $\text{Zn} + 2\text{AgNO}_3 \to \text{Zn(NO}_3)_2 + 2\text{Ag}$ | $+1.56$ | `feathery_bush_dendrite` | **Không** | `#adb5c0` $\to$ `#cfd6df` | Bụi tinh thể bạc lông chim rẽ nhánh rậm rạp màu xám sáng đến trắng bạc dễ gãy. |
| `al_agno3` | $\text{Al} + 3\text{AgNO}_3 \to \text{Al(NO}_3)_3 + 3\text{Ag}$ | $+2.46$ | `dark_sponge_powder` | **Không** | `#7b838e` $\to$ `#9ca4b0` | Cụm bột xốp bạc xám sẫm mọc cục bộ tại vết phá màng $\text{Al}_2\text{O}_3$ kèm vi bọt $\text{H}_2$. |
| `mg_agno3` | $\text{Mg} + 2\text{AgNO}_3 \to \text{Mg(NO}_3)_2 + 2\text{Ag}$ | $+3.17$ ($+\text{H}_2$) | `dark_sponge_powder` | **Không** | `#5c636e` $\to$ `#7a828f` | Khối bột xốp bạc xám than mờ do quá thế cực đại và bọt khí $\text{H}_2$ phá vỡ đối xứng tinh thể. |
| `zn_pbno32` | $\text{Zn} + \text{Pb(NO}_3)_2 \to \text{Zn(NO}_3)_2 + \text{Pb}$ | $+0.63$ | `laminar_fern_plate` | **Không** | `#98a3b2` $\to$ `#7c8696` | Cây Chì (*Arbor Saturni*): các phiến lá phẳng bản rộng, răng cưa hình lá dương xỉ ánh kim xám xanh. |
| `zn_feso4` | $\text{Zn} + \text{FeSO}_4 \to \text{ZnSO}_4 + \text{Fe}$ | $+0.32$ | `conformal_satin_film` | Có (màng xám mờ) | `#5b636e` $\to$ `#454c55` | Lớp màng sắt mịn màu xám than mờ bám khít làm xỉn bề mặt kẽm. |
| `mg_feso4` | $\text{Mg} + \text{FeSO}_4 \to \text{MgSO}_4 + \text{Fe}$ | $+1.93$ ($+\text{H}_2$) | `dark_sponge_powder` | Có (xám đen mờ) | `#3c4148` $\to$ `#2d3137` | Lớp sắt bột xốp màu xám đen bám tơi trên dải magie kèm bọt $\text{H}_2$ phụ. |

---

## 3. Các hệ kết tinh không thế kim loại đã được đồng bộ

- **Tráng bạc Tollens** (`glucose_tollens_mirror`, `ch3cho_tollens_mirror`, `hcho_tollens_mirror`): loại bỏ hạt kim bạc rơi giả giữa ống; chuyển sang sương keo bạc nâu khói ngắn hạn (`tyndall` + `precipitate_cloud`) rồi tụ kết thành lớp màng gương phản xạ chuyển sắc từ xám đồng khói $\to$ bạc gương chrome trên thành trong bình (`SilverMirrorLayer.tsx`).
- **Mưa vàng $\text{PbI}_2$ & Tuyết chì $\text{PbCl}_2$**: phân tách nghiêm ngặt bột mịn kết tủa lạnh và bản lục giác 6 cạnh (`crystal_plate`) / kim mảnh (`crystal_needle`) khi tái kết tinh làm nguội.
- **Đá nóng $\text{CH}_3\text{COONa}\cdot 3\text{H}_2\text{O}$ & các chất rắn tách rời** (`Fe`, `Cu`, `KCl`, `CaSO3`, `BaCO3`, `Cr2O3`, `MgO`): bổ sung đầy đủ profile trong `SimulationConfig.ts` để kim loại/muối tách rời không bao giờ rơi về fallback trắng vô định hình.

---

## 4. Kiến trúc triển khai & bảo toàn vật lý

- **`lab-3d/src/science/metalDepositMorphology.ts`**: bảng tra cứu chuẩn theo từng phản ứng (`resolveMetalDepositSpec`).
- **`lab-3d/src/science/metalSurfaceAppearance.ts`**: giữ nguyên khóa provenance `depositionReactionId` và `chemicalSubstrate` trên `MetalSurfaceAppearance` (kể cả trong kịch bản bám nhiều lớp như `Fe -> Cu -> Ag` thì lớp `Ag` giữ đúng hình thái `cu_agno3`!).
- **`lab-3d/src/simulation/render/precipitateGeometry.ts`**: 10 hàm tạo hình học 3D khép kín (closed manifold), đáy nằm sát mặt phẳng tiếp tuyến `minY === 0`, nằm trọn trong hình cầu đơn vị (`r <= 0.995`), lưới giảm chi tiết luôn ít tam giác hơn lưới đầy đủ, bảo toàn tuyệt đối thể tích vật liệu $\sum V_{\text{mesh}} \cdot \det(M) = V_{\text{scene}}(m / \rho)$.
- **`lab-3d/src/components/three/MetalDepositLayer.tsx`, `ContactPowder.tsx`, `StockSpillGrain.tsx`**: dùng chung spec theo phản ứng cho cả vật rắn khối, bột động, và mẫu rơi ra bàn thí nghiệm.
- **`lab-2d/src/chemistry/reactions/instantRuleSolver.ts` & `VesselPhysicsOverlay.tsx`**: đồng bộ đầy đủ 10 hình thái hiển thị lên giao diện thí nghiệm 2D (đinh sắt, hạt kẽm, dải magie/nhôm, dây đồng).

## 5. Tài liệu tham khảo thực nghiệm

- RSC Education: *Displacement reactions of metals* & *Displacement reaction of silver nitrate and copper metal (Silver Tree)*.
- UW–Madison Department of Chemistry: *Electrochemistry — Silver Trees*.
- Indiana University Chemistry Demos: *Copper Plating a Nail*.
- Ogata (1975), *Copper immersion plating on iron*, DOI `10.4139/sfj1950.26.592`.
- Barton–Bockris electrochemical dendrite growth theory & FCC $\{111\}$ laminar growth in Lead Trees (*Arbor Saturni*).
- RSC / MEL Science / Flinn Scientific: *Aluminum foil in Copper(II) Chloride vs. Copper(II) Sulfate* (oxide passivation & chloride pitting).
