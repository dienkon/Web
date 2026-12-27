// Qualitative teaching guides. No rate constant, induction time or thermal
// threshold is inferred from an equation or an animation's duration.
const FAMILIES = {
  precipitation: ['Các ion tạo pha ít tan khi tích hoạt độ ion vượt tích số tan; ion đối ở lại trong dung dịch.', 'Ion trộn và khuếch tán tại vùng tiếp xúc; chỉ khi Q > Ksp mới xuất hiện mầm rắn.', 'Hạt rắn lớn dần, tạo huyền phù rồi có thể kết bông và lắng. Lắng là quá trình vật lý sau tạo hạt.', 'Các ion gặp nhau khi trộn, nhưng tạo mầm, lớn hạt và lắng có thang thời gian riêng; cần nồng độ và Ksp để tính.'],
  neutralization: ['Axit cho proton, bazơ nhận proton; lượng dư và cân bằng axit–bazơ quyết định pH cuối.', 'Các pha tiếp xúc và trộn; proton được trao đổi trong dung dịch.', 'pH đổi theo đương lượng đã phản ứng. Chỉ thị chỉ đổi màu nếu có chỉ thị và pH đi qua vùng chuyển màu.', 'Trao đổi proton thường nhanh; tốc độ quan sát có thể bị giới hạn bởi trộn. Không dùng thời lượng chuyển màu làm hằng số tốc độ.'],
  oxide_acid: ['Oxit bazơ nhận proton và tạo muối; oxit rắn phải tiếp xúc với pha axit.', 'Axit thấm ướt bề mặt oxit; sản phẩm hình thành tại mặt phân cách.', 'Hạt oxit giảm dần khi bị tiêu thụ; màu dung dịch chỉ đổi nếu ion sản phẩm có màu.', 'Diện tích bề mặt, nồng độ axit, khuấy và nhiệt độ ảnh hưởng tốc độ hòa tan; không áp cùng số giây cho mọi oxit.'],
  carbonate_acid: ['Proton hóa carbonate hoặc bicarbonate tạo hệ CO2 hòa tan–khí và nước.', 'Axit tiếp xúc với carbonate; chất rắn bắt đầu bị ăn mòn tại bề mặt.', 'CO2 sinh ra có thể hòa tan trước khi tạo bọt, nổi và thoát qua mặt thoáng.', 'Tốc độ phụ thuộc nồng độ axit, diện tích hạt, trộn và thoát khí; hết một chất tham gia thì nguồn khí dừng.'],
  sulfite_acid: ['Axit hóa sulfite tạo SO2 và nước theo cân bằng phân bố các dạng sulfur(IV).', 'Axit trộn với sulfite trong môi trường đã ghi.', 'SO2 có thể chuyển từ dung dịch sang pha khí; không vẽ mây màu chỉ vì có công thức khí.', 'Mức axit hóa, hòa tan khí và vận chuyển khối quyết định mức thoát SO2.'],
  sulfide_acid: ['Axit hóa sulfide phù hợp tạo H2S; không suy quy tắc này cho mọi sulfide ít tan.', 'Môi trường axit tiếp xúc với sulfide được chỉ định.', 'H2S phân bố giữa dung dịch và pha khí; bọt cần có khí thực sự rời dung dịch.', 'Độ tan sulfide, pH và vận chuyển khí quyết định diễn biến; chỉ áp dụng đúng điều kiện riêng của mục.'],
  ammonium_base: ['OH− nhận proton từ NH4+ tạo NH3 và nước; NH3 có thể còn hòa tan.', 'Bazơ trộn với dung dịch chứa ion amoni.', 'NH3 được tạo trong dung dịch rồi có thể thoát khí, mạnh hơn khi làm ấm; không tự tạo khói trắng.', 'Phản ứng axit–bazơ và thoát khí là hai quá trình riêng; nhiệt độ, pH và diện tích mặt thoáng ảnh hưởng quan sát.'],
  metal_acid: ['Kim loại bị oxi hóa; proton của axit không oxi hóa nhận electron tạo H2 theo nhánh này.', 'Axit thấm ướt bề mặt kim loại; màng oxit có thể làm chậm lúc đầu.', 'Kim loại bị ăn mòn đồng thời H2 sinh ở vùng tiếp xúc và thoát khỏi dung dịch.', 'Nồng độ, diện tích bề mặt, màng thụ động và nhiệt độ quyết định tốc độ; Cu/Ag không được tự gán nhánh H2 với HCl.'],
  displacement: ['Kim loại hoạt động hơn nhường electron cho ion kim loại trong dung dịch; cần xét thế điện cực và thụ động hóa.', 'Dung dịch làm ướt bề mặt kim loại; trao đổi electron xảy ra tại đó.', 'Kim loại sản phẩm bám hoặc tạo hạt tại bề mặt, trong khi kim loại ban đầu bị hòa tan.', 'Tốc độ phụ thuộc trạng thái bề mặt, nồng độ ion và lớp sản phẩm; không coi lớp bám là kết tủa hydroxide.'],
  esterification: ['Axit carboxylic và alcohol tạo este cùng nước trong cân bằng thuận nghịch có xúc tác phù hợp.', 'Hai chất tiếp xúc trong môi trường xúc tác và nhiệt độ đã chỉ định.', 'Este tích lũy dần cùng nước; chuyển hóa bị giới hạn bởi cân bằng, không tự đạt 100%.', 'Thời gian phụ thuộc xúc tác, nhiệt độ và thành phần; tách sản phẩm hoặc dùng chất dư có thể dịch chuyển cân bằng.'],
  saponification: ['OH− thủy phân este tạo carboxylat và alcohol; bazơ là chất tham gia được tiêu thụ.', 'Pha este tiếp xúc dung dịch kiềm; khuấy tăng diện tích tiếp xúc nếu hai pha tách nhau.', 'Este giảm dần; muối carboxylat và alcohol tăng theo đúng hệ số.', 'Khuếch tán hai pha, nhiệt độ và nồng độ OH− ảnh hưởng tốc độ; không mặc định tạo bọt xà phòng cho mọi este.'],
  combustion: ['O₂ nhận electron từ chất cháy. Thành phần nhiên liệu và lượng oxi quyết định sản phẩm.', 'Chỉ bắt đầu sau sự kiện mồi hợp lệ khi nhiên liệu và O2 sẵn có.', 'Nhiên liệu phản ứng với O₂ và tỏa nhiệt. Chỉ suy ra sản phẩm được ghi trong phương trình.', 'Tốc độ phụ thuộc cấp nhiên liệu, O2 và trộn. Thời lượng ngọn lửa không phải hằng số tốc độ chung cho mọi nhiên liệu.'],
  thermal: ['Nhiệt phân biến đổi chất đầu thành các sản phẩm đã ghi; nhiệt là điều kiện và có thể là nguồn năng lượng phải cấp liên tục.', 'Gia nhiệt mẫu đến miền điều kiện riêng; bật đèn chưa chứng minh mẫu đã đủ nóng.', 'Chất đầu giảm trong khi sản phẩm rắn/khí tích lũy theo hệ số; khí chỉ thoát khi thực sự được tạo.', 'Nhiệt độ mẫu, cấp nhiệt, kích thước hạt và áp suất sản phẩm quyết định tốc độ; không suy ngưỡng chung 60 °C.'],
  synthesis: ['Các chất tham gia kết hợp tạo sản phẩm; chiều và mức chuyển hóa phụ thuộc điều kiện cụ thể của phương trình.', 'Thiết lập đúng pha, môi trường và cách kích hoạt đã ghi trước khi tạo sản phẩm.', 'Sản phẩm tích lũy theo lượng chất thực sự chuyển hóa; trạng thái rắn không tự chứng minh có hiện tượng kết tủa.', 'Cần dữ liệu riêng về nhiệt độ, áp suất, xúc tác và bề mặt để tính thời gian; không suy tốc độ chỉ từ phương trình cân bằng.'],
  redox: ['Chất khử nhường electron và chất oxi hóa nhận electron; môi trường quyết định dạng sản phẩm và cân bằng điện tích.', 'Trộn đúng chất trong môi trường axit/kiềm và điều kiện xúc tác đã chỉ định.', 'Số oxi hóa thay đổi; màu hoặc khí chỉ xuất hiện khi đúng chất mang màu hoặc khí đã được tạo.', 'Phụ thuộc nồng độ, môi trường, nhiệt độ và cơ chế; không gán cùng đường đổi màu hay độ trễ cho mọi phản ứng redox.'],
  amphoteric: ['Chất lưỡng tính phản ứng theo môi trường axit hoặc kiềm; dư phối tử/kiềm có thể đổi dạng tồn tại.', 'Chất rắn tiếp xúc với môi trường được chỉ định; kiểm tra lượng axit/kiềm dư.', 'Chất rắn có thể tan khi tạo ion hoặc phức tan. Chỉ có giai đoạn kết tủa trước nếu chất đầu và thứ tự thêm cho phép.', 'pH, lượng dư, trạng thái pha và trộn quyết định chuyển hóa; không chạy chuỗi kết tủa–tan vô hạn.'],
  organic_conversion: ['Nhóm chức thay đổi theo điều kiện và thuốc thử được chỉ định; công thức phân tử không đủ để suy mọi đồng phân.', 'Thiết lập thuốc thử, xúc tác, nhiệt độ và pha đúng với chất đại diện của mục.', 'Nhóm chức/sản phẩm thay đổi theo phương trình; không tự thêm khí, ngọn lửa hoặc màu nếu thiếu bằng chứng.', 'Cần dữ liệu thực nghiệm cho từng chất đại diện, xúc tác và môi trường; không áp động học của một đồng phân cho tất cả.'],
  catalytic_decomposition: ['Xúc tác mở đường phản ứng có hàng rào hoạt hóa thấp hơn và không bị tiêu thụ theo phương trình tổng.', 'Chất đầu tiếp xúc đúng xúc tác, đúng pha; gia nhiệt không thay cho xúc tác bị thiếu.', 'Chất đầu phân hủy, khí được tạo và có thể thoát; xúc tác được giữ trong kiểm kê.', 'Tốc độ phụ thuộc nồng độ, nhiệt độ, lượng và diện tích xúc tác. Bọt bền cần thêm chất giữ bọt; O2 không tự tạo bọt xà phòng.'],
  complexation: ['Ion kim loại trung tâm nhận cặp electron từ phối tử (NH3, SCN−, CN−, Cl−, F−, S2O3²−, polyol) tạo phức chất bền.', 'Phối tử tiếp xúc ion kim loại hoặc kết tủa trung gian trong dung dịch.', 'Màu sắc dung dịch đổi đặc trưng theo tách mức d–d hoặc chuyển điện tích; kết tủa ban đầu có thể hòa tan tạo dung dịch trong.', 'Sự tạo phức phụ thuộc hằng số bền β, pH và lượng phối tử dư; không coi mọi phức đều cùng tốc độ trao đổi.'],
  halogen_redox: ['Halogen có tính oxi hóa giảm dần F2 > Cl2 > Br2 > I2; halogen mạnh hơn oxi hóa được halide yếu hơn và nhiều chất khử vô cơ/hữu cơ.', 'Halogen tiếp xúc với dung dịch halide, kiềm hoặc chất khử đúng nồng độ và nhiệt độ.', 'Xuất hiện sự đổi màu dung dịch (vàng lục Cl2, nâu đỏ Br2, nâu/tím I2) hoặc mất màu nước brom/clor.', 'Tốc độ phụ thuộc độ tan halogen, nhiệt độ và ánh sáng; halogen khí/hơi độc cần thực hiện trong tủ hút.'],
  electrolysis: ['Dòng điện một chiều cưỡng bức quá trình khử ở catot (−) và oxi hóa ở anot (+).', 'Đặt điện cực phù hợp vào dung dịch hoặc chất nóng chảy và cấp hiệu điện thế vượt thế phân hủy.', 'Kim loại bám trên catot hoặc khí thoát ra riêng biệt tại hai điện cực theo đúng định luật Faraday.', 'Tốc độ tỷ lệ với cường độ dòng điện I; có hay không có màng ngăn quyết định khả năng phản ứng phụ giữa sản phẩm hai cực.'],
  hydrolysis: ['Liên kết cộng hóa trị hoặc ion muối bị phân cắt khi tương tác với phân tử nước (có thể cần xúc tác axit/kiềm hoặc gia nhiệt).', 'Chất rắn, muối hoặc hợp chất hữu cơ tiếp xúc với nước ở nhiệt độ và pH quy định.', 'Xét từng sản phẩm theo trạng thái ghi trong phương trình và cân bằng trong nước.', 'Tốc độ phụ thuộc cấu trúc chất, nhiệt độ, pH và xúc tác; không tự đồng nhất mọi phản ứng thủy phân.'],
};
const GAS = { H2: 'không màu, nhẹ hơn không khí', O2: 'không màu, duy trì sự cháy', CO2: 'không màu, nặng hơn không khí', NH3: 'không màu, mùi khai, nhẹ hơn không khí', SO2: 'không màu, mùi hắc, nặng hơn không khí', H2S: 'không màu, mùi trứng thối, nặng hơn không khí', NO: 'không màu; nhanh chóng bị O2 oxi hóa thành NO2 nâu đỏ ngoài không khí', NO2: 'nâu đỏ, nặng hơn không khí, phụ thuộc cân bằng NO2/N2O4', Cl2: 'vàng lục, độc, nặng hơn không khí', Br2: 'hơi nâu đỏ đậm, rất nặng và độc', HCl: 'không màu, bốc khói trắng trong không khí ẩm', N2: 'không màu, trơ ở nhiệt độ thường', N2O: 'không màu', CH4: 'không màu, nhẹ hơn không khí', C2H4: 'không màu', C2H2: 'không màu', H2O: 'hơi không màu; sương chỉ xuất hiện khi ngưng tụ thành giọt' };
const SOLID = {
  Ag2S2O3: 'kết tủa trắng không bền, sẫm dần do tạo Ag2S',
  PbS2O3: 'kết tủa trắng, tan trong thiosunfat dư và có thể sẫm màu khi đun do tạo PbS',
  AgCl: 'trắng vón cục, hóa đen dần ngoài ánh sáng', AgBr: 'kem nhạt', AgI: 'vàng đậm', Ag3PO4: 'vàng tươi', Ag2CrO4: 'đỏ gạch', Ag2S: 'đen', Ag2O: 'nâu đen', Ag2C2: 'vàng nhạt (nhạy va đập)', PbI2: 'vàng tươi (kết tinh dạng phiến óng ánh khi làm nguội)', PbCrO4: 'vàng chanh', PbS: 'đen', PbSO4: 'trắng', BaSO4: 'trắng mịn, không tan đáng kể trong HCl loãng', BaCO3: 'trắng', BaCrO4: 'vàng', CaCO3: 'trắng', CaSO3: 'trắng', 'Cu(OH)2': 'xanh lam dạng keo', CuO: 'đen', Cu2O: 'đỏ gạch', CuS: 'đen', CuI: 'trắng ngà', 'Cu2[Fe(CN)6]': 'nâu đỏ (Hatchett)', 'Fe(OH)3': 'nâu đỏ dạng bông keo', 'Fe(OH)2': 'xanh lục nhạt, hóa nâu đỏ dần ngoài không khí', FeS: 'đen', Fe2O3: 'đỏ nâu', 'Fe4[Fe(CN)6]3': 'xanh phổ đậm (Prussian Blue)', 'Al(OH)3': 'trắng dạng keo lưỡng tính', 'Zn(OH)2': 'trắng dạng keo lưỡng tính', 'Cr(OH)3': 'xám xanh lưỡng tính', Cr2O3: 'xanh lục thẫm', 'Mg(OH)2': 'trắng', 'Ni(OH)2': 'xanh lục táo', MnO2: 'nâu đen', Cu: 'đồng đỏ kim loại', Ag: 'bạc kim loại sáng bóng', Fe: 'xám sắt', MgO: 'trắng', ZnO: 'trắng (vàng khi nóng)', Al2O3: 'trắng', CaO: 'trắng', S: 'vàng đục', I2: 'tinh thể tím đen', C: 'đen xốp', C6H2Br3OH: 'trắng (2,4,6-tribromophenol)', C6H2Br3NH2: 'trắng (2,4,6-tribromoanilin)' };

// Net ionic coefficients, not molecular salt coefficients, set the exponents.
function precipitationCheck(entry) {
  const ions = entry.ionic?.reactants;
  const products = entry.ionic?.products;
  if (entry.family !== 'precipitation' || ions?.length !== 2 ||
      products?.length !== 1 || products[0].phase !== 's' || products[0].coefficient !== 1 ||
      !ions.every(i => i.phase === 'aq' && i.charge)) return null;
  const superscript = n => String(n).replace(/[0-9]/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
  const q = ions.map(i => {
    const charge = (Math.abs(i.charge) === 1 ? '' : superscript(Math.abs(i.charge))) + (i.charge > 0 ? '⁺' : '⁻');
    return 'a(' + i.formula + charge + ')' + (i.coefficient === 1 ? '' : superscript(i.coefficient));
  }).join(' × ');
  return `Q = ${q}. Dùng hoạt độ ion tự do sau khi trộn. Với ${products[0].formula}, Q > Ksp thì có thể kết tủa, Q = Ksp thì dung dịch bão hòa, Q < Ksp thì chưa bão hòa. So sánh ở cùng nhiệt độ.`;
}

export function reactionGuide(entry) {
  const family = FAMILIES[entry.family];
  if (!family) throw new Error(`Missing reaction guide family: ${entry.family}`);
  const gases = entry.products.filter(p => p.phase === 'g');
  const solids = entry.products.filter(p => p.phase === 's');
  const saturation = precipitationCheck(entry);
  const conversion = entry.family === 'amphoteric' && gases.some(p => p.formula === 'H2')
    ? 'Trong môi trường kiềm, đơn chất bị oxi hóa. Nước nhận electron tạo H₂ tại bề mặt tiếp xúc.'
    : entry.family === 'combustion'
      ? 'Khi cháy trong O₂, sản phẩm của nhánh này gồm ' + entry.products.map(p => p.formula).join(', ') + '.'
      : family[2];
  const initiation = entry.family === 'carbonate_acid' && !entry.reactants.some(r => r.phase === 's')
    ? 'Trong dung dịch, ion cacbonat hoặc hiđrocacbonat nhận proton từ axit tại vùng trộn.'
    : family[1];
  const requirements = [
    ...entry.reactants.map(r => `Có ${r.formula} ở pha ${r.phase} với lượng dương; phần bám thành, bọt hoặc mẫu trong dụng cụ khác không tính là đã tiếp xúc.`),
    entry.conditions.description_vi,
  ];
  if (entry.family === 'precipitation') requirements.push('Cần nồng độ/hoạt độ ion, môi trường và Ksp phù hợp để kiểm tra Q > Ksp; tên hai muối chưa đủ để xác nhận kết tủa.');
  if (entry.conditions.catalyst) requirements.push(`Có xúc tác ${entry.conditions.catalyst}; kiểm kê riêng và không tiêu thụ xúc tác như chất tham gia.`);
  const products = entry.products.map(p => `${p.coefficient} mol ${p.formula} (${p.phase})`).join(' + ');
  const observation = [
    ...gases.map(p => `${p.formula}(g): ${GAS[p.formula] ?? 'chưa gán màu khí nếu chưa có dữ liệu riêng'}.`),
    ...solids.map(p => `${p.formula}(s): ${SOLID[p.formula] ?? 'chưa gán màu/hình thái riêng'}.`),
    ...(!gases.length ? ['Phương trình không có sản phẩm khí; không tự sinh bọt hoặc mây khí.'] : []),
    ...(!solids.length ? ['Phương trình không có sản phẩm rắn; không tự tạo kết tủa.'] : []),
  ];
  return {
    requirements,
    stages: [
      { id: 'conditions', title_vi: 'Kiểm tra điều kiện', explanation_vi: entry.conditions.description_vi },
      { id: 'initiation', title_vi: 'Bắt đầu tại vùng tiếp xúc', explanation_vi: saturation ?? initiation },
      { id: 'conversion', title_vi: 'Chuyển hóa và hiện tượng', explanation_vi: `${conversion} ${observation.join(' ')}` },
      { id: 'completion', title_vi: 'Dừng nguồn và quan sát sản phẩm', explanation_vi: 'Dừng tạo sản phẩm mới khi hết chất giới hạn, không còn điều kiện hoặc đạt cân bằng. Khí đã thoát không được sinh lại; hạt rắn đã có vẫn có thể lắng và mẫu vẫn có thể trao đổi nhiệt.' },
    ],
    mechanism_vi: `${entry.explanation_vi} ${family[0]}`,
    stoichiometry_vi: `Với 1 mol mức tiến triển theo phương trình đã viết, tiêu thụ ${entry.reactants.map(r => `${r.coefficient} mol ${r.formula}`).join(' + ')} và tạo ${products}. Mức tiến triển tối đa bị giới hạn bởi min(nᵢ/νᵢ), đồng thời còn phải xét cân bằng và điều kiện thực tế.`,
    rate: { calibrated: false, duration_s: null, explanation_vi: family[3], sourceIds: ['openstax-rates'] },
    observations_vi: observation,
  };
}

export function reactionGuideErrors(entry) {
  const errors = [];
  try {
    const guide = reactionGuide(entry);
    if (guide.stages.length !== 4 || guide.requirements.length < entry.reactants.length + 1) errors.push('Incomplete observation sequence');
    if (guide.rate.calibrated || guide.rate.duration_s !== null) errors.push('Unverified quantitative rate');
  } catch (error) { errors.push(error.message); }
  return errors;
}
