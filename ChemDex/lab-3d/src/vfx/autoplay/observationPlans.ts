import type { Study } from './textbook';

// Presentation time per transition in seconds at 1×. These are reading and
// observation intervals. Edited footage is not a kinetic calibration.
export type ObservationPlan = {
  title: string;
  seconds: number;
  focus: string;
};

export const observationPlans: ObservationPlan[] = [
  { title: 'Thomson và tia cathode', seconds: 2.4, focus: 'Theo dõi hướng lệch của chùm tia khi có điện trường.' },
  { title: 'Rutherford và lá vàng', seconds: 3.5, focus: 'Phần lớn hạt đi thẳng, một số ít lệch góc lớn.' },
  { title: 'Phát hiện proton', seconds: 3.5, focus: 'Đối chiếu hạt tới và hạt mang điện dương đi ra.' },
  {
    title: 'Chadwick và neutron',
    seconds: 3.5,
    focus: 'Theo dõi hướng neutron trung hoà rời hạt nhân bia, phân biệt với hạt nhân carbon.',
  },
  {
    title: 'Na và Mg trong nước nguội',
    seconds: 5,
    focus: 'So độ sủi bọt và màu chỉ thị của hai mẫu nước nguội.',
  },
  { title: 'Nước chlorine và KI', seconds: 3.2, focus: 'Dung dịch chuyển nâu cam, không tạo lớp cặn vàng.' },
  { title: 'Oxide và nước • thử quỳ', seconds: 4, focus: 'So màu quỳ với độ tan của từng oxide.' },
  { title: 'Na₂CO₃ và HNO₃', seconds: 2.8, focus: 'Bọt không màu xuất hiện tại vùng hai dung dịch gặp nhau.' },
  { title: 'Cấu trúc tinh thể NaCl', seconds: 2.6, focus: 'Tìm các ion trái dấu gần nhất trong mạng tinh thể.' },
  { title: 'Tính dẫn điện', seconds: 2.2, focus: 'So độ sáng đèn giữa NaCl rắn, nước đường và nước muối.' },
  { title: 'Mô hình phân tử và bậc liên kết', seconds: 2, focus: 'Đếm số liên kết trên cùng một cặp nguyên tử.' },
  { title: 'Sắt đẩy đồng', seconds: 8, focus: 'Chú ý vùng đinh ngập trong dung dịch trước khi màu xanh nhạt đi.' },
  { title: 'Sắt trong acid loãng', seconds: 6, focus: 'Bọt khí và màu lục nhạt xuất hiện từ từ quanh bề mặt Fe.' },
  { title: 'Nhiệt phân thuốc tím', seconds: 6, focus: 'So chất rắn tím sẫm trước đun với phần rắn sẫm sau đun.' },
  { title: 'Nhiệt trung hoà', seconds: 4.5, focus: 'Dung dịch vẫn trong khi nhiệt độ tăng.' },
  { title: 'Tốc độ và nồng độ Na₂S₂O₃', seconds: 6, focus: 'So độ đục của ba cốc ở cùng một thời điểm.' },
  {
    title: 'Tốc độ và nhiệt độ • Mg',
    seconds: 5.5,
    focus: 'Đối chiếu mẫu nguội và mẫu ấm, chú ý bọt nhỏ quanh Mg.',
  },
  {
    title: 'Diện tích bề mặt đá vôi',
    seconds: 4,
    focus: 'Cùng lượng đá vôi, so mức sủi bọt của mảnh nhỏ và viên lớn.',
  },
  { title: 'Xúc tác phân huỷ H₂O₂', seconds: 3.2, focus: 'Bọt xuất hiện nhanh ở mẫu có xúc tác, MnO₂ vẫn đen.' },
  {
    title: 'Tốc độ phản ứng Zn và H₂SO₄',
    seconds: 5.5,
    focus: 'So hai mẫu chỉ khác một yếu tố tại cùng thời điểm.',
  },
  {
    title: 'Sự thăng hoa của iodine',
    seconds: 6,
    focus: 'Hơi tím bắt đầu sát tinh thể sẫm rồi lan lên phần trên của ống.',
  },
  {
    title: 'Na và Fe cháy trong chlorine',
    seconds: 3.2,
    focus: 'So ánh vàng của Na với đốm sáng và khói nâu của Fe.',
  },
  { title: 'Chlorine tẩy màu', seconds: 5, focus: 'Quan sát vùng giấy ẩm mất màu dần.' },
  {
    title: 'So sánh tính oxi hoá halogen',
    seconds: 4,
    focus: 'Phân biệt màu da cam của bromine với màu nâu của iodine.',
  },
  { title: 'Zn và Cu trong HCl loãng', seconds: 5, focus: 'Giữ Cu làm đối chứng, chú ý bọt trên Zn.' },
  { title: 'NaHCO₃ và HCl', seconds: 2.8, focus: 'Quan sát thời điểm bọt xuất hiện và khi bọt giảm.' },
  {
    title: 'Nhận biết halide bằng AgNO₃',
    seconds: 4,
    focus: 'So các ống dưới cùng ánh sáng, từ trong đến trắng, kem và vàng.',
  },
  { title: 'Cân bằng H₂ + I₂ ⇌ 2HI', seconds: 6, focus: 'Theo dõi hai hỗn hợp đi tới cùng màu khi cân bằng.' },
  {
    title: 'Nhiệt độ và cân bằng NO₂',
    seconds: 6,
    focus: 'So màu nâu của ba ống, lấy ống ở nhiệt độ phòng làm chuẩn. Sách so màu sau khoảng 1–2 phút.',
  },
  { title: 'Nhiệt độ và thuỷ phân acetate', seconds: 6, focus: 'Theo dõi sắc hồng của chỉ thị ở hai nhiệt độ.' },
  { title: 'Nồng độ và thuỷ phân acetate', seconds: 4, focus: 'Đối chiếu độ đậm của màu hồng với mẫu ban đầu.' },
  { title: 'Nén hỗn hợp NO₂ và N₂O₄', seconds: 3.5, focus: 'Tách lúc vừa nén khỏi lúc thiết lập lại cân bằng.' },
  { title: 'Dẫn điện và điện li', seconds: 2.4, focus: 'Chỉ so độ dẫn khi hai đầu dò cùng tiếp xúc với mẫu.' },
  { title: 'pH dịch chiết đất', seconds: 6, focus: 'Quan sát phần dịch phía trên sau khi cặn đất lắng.' },
  { title: 'Chỉ thị bắp cải tím', seconds: 3.2, focus: 'So hồng, tím và xanh trên nền trung tính.' },
  {
    title: 'Chuẩn độ NaOH bằng mẫu HCl chuẩn',
    seconds: 10,
    focus: 'Quan sát sắc hồng rất nhạt ở điểm cuối, phân biệt với mẫu dư nhiều.',
  },
  {
    title: 'Nhận biết ammonium trong phân bón',
    seconds: 5.2,
    focus: 'So giấy chỉ thị ẩm ở hai miệng ống, không gán màu cho khí.',
  },
  { title: 'Sắt và sulfur', seconds: 5, focus: 'Nhìn vùng phát sáng rồi phần chất rắn đen sau khi nguội.' },
  {
    title: 'Sulfur cháy trong oxygen',
    seconds: 3.5,
    focus: 'Phân biệt ngọn lửa xanh lam và màu vàng ban đầu của sulfur.',
  },
  { title: 'Đồng và H₂SO₄ đặc nóng', seconds: 7, focus: 'Màu xanh phụ thuộc lượng nước, khí SO₂ không màu.' },
  {
    title: 'Tính háo nước của H₂SO₄ đặc',
    seconds: 8,
    focus: 'Theo dõi trắng, hổ phách, nâu sẫm, sau đó là khối xốp dâng lên.',
  },
  { title: 'Nhận biết sulfate', seconds: 4.8, focus: 'Quan sát vẩn trắng trước khi thấy lớp lắng.' },
  {
    title: 'Chưng cất ethanol và nước',
    seconds: 8,
    focus: 'Phân biệt bọt ở bình đun với dịch ngưng tụ trong bình hứng.',
  },
  {
    title: 'Chiết β-carotene từ cà rốt',
    seconds: 6,
    focus: 'Theo dõi lớp phía trên nhận màu da cam. Mốc để yên tách lớp trong sách khoảng 5 phút.',
  },
  {
    title: 'Tinh chế đường bằng kết tinh',
    seconds: 8,
    focus: 'Phân biệt giai đoạn làm trong với lúc tinh thể hình thành.',
  },
  { title: 'Sắc kí cột', seconds: 8, focus: 'So khoảng cách các dải màu qua cột.' },
  {
    title: 'Hexane và nước bromine',
    seconds: 5,
    focus: 'So màu hai lớp sau phân bố rồi mới xét tác dụng của ánh sáng.',
  },
  {
    title: 'Hexane và thuốc tím',
    seconds: 4,
    focus: 'Chú ý ranh giới hai pha, màu tím ở lớp nước vẫn còn. Sách so hai lớp sau khi để yên khoảng 10 phút.',
  },
  { title: 'Đốt hexane', seconds: 3.5, focus: 'Quan sát màu lửa, không suy lượng muội từ màu lửa.' },
  {
    title: 'Điều chế và thử ethylene',
    seconds: 4.6,
    focus: 'So ba phép thử độc lập, chú ý cặn nâu ở mẫu thuốc tím.',
  },
  {
    title: 'Điều chế và thử acetylene',
    seconds: 4.6,
    focus: 'Đối chiếu sự nhạt màu của hai thuốc thử với màu ngọn lửa.',
  },
  { title: 'Nitro hoá benzene', seconds: 6, focus: 'Quan sát hai lớp chất lỏng và sắc vàng nhạt.' },
  {
    title: 'Cộng chlorine vào benzene',
    seconds: 5,
    focus: 'Phân biệt khói trắng trong bình với lớp trắng trên thành.',
  },
  { title: 'Oxi hoá arene bằng KMnO₄', seconds: 7, focus: 'So mẫu toluene nhạt dần với mẫu benzene còn tím.' },
  { title: 'Thuỷ phân bromoethane', seconds: 5, focus: 'Quan sát màu kem của AgBr ở bước nhận biết ion bromide.' },
  { title: 'Ethanol cháy', seconds: 3.2, focus: 'Chú ý ngọn lửa xanh nhạt, khó thấy trên nền sáng.' },
  { title: 'Alcohol và Cu(OH)₂', seconds: 5, focus: 'So Cu(OH)₂ còn lại với dung dịch phức xanh lam đậm.' },
  { title: 'Phenol với NaOH và Na₂CO₃', seconds: 4, focus: 'So độ đục ban đầu và độ trong sau khi thêm base.' },
  { title: 'Phenol và nước bromine', seconds: 4, focus: 'Theo dõi màu bromine mất dần và vẩn trắng xuất hiện.' },
  { title: 'Nitro hoá phenol', seconds: 5, focus: 'Quan sát chất rắn vàng tách khỏi pha lỏng.' },
  {
    title: 'Ethanal và thuốc thử Tollens',
    seconds: 6.5,
    focus: 'Theo dõi quá trình làm trong rồi lớp bạc bám thành. Mốc quan sát trong sách khoảng 5 phút.',
  },
  { title: 'Ethanal và Cu(OH)₂', seconds: 6, focus: 'Tìm màu đỏ gạch của Cu₂O khi mẫu được làm ấm.' },
  {
    title: 'Phản ứng iodoform của acetone',
    seconds: 5.8,
    focus: 'Nhìn sự nhạt màu của iodine trước khi cặn vàng lắng.',
  },
  {
    title: 'Tính acid của CH₃COOH',
    seconds: 4.5,
    focus: 'Tách hiện tượng đổi màu chỉ thị khỏi hai phép thử sinh khí.',
  },
  {
    title: 'Điều chế ethyl acetate',
    seconds: 7,
    focus:
      'Tìm ranh giới hai lớp trong, không dùng màu để nhận biết ester. Giai đoạn làm ấm trong sách kéo dài khoảng 5 phút.',
  },
  { title: 'Thuỷ phân ethyl acetate', seconds: 8, focus: 'So chiều dày lớp ester còn lại trong hai môi trường.' },
  {
    title: 'Xà phòng hoá chất béo',
    seconds: 7,
    focus:
      'Phân biệt lớp xà phòng nổi và lớp dung dịch ở dưới. Trong sách, giai đoạn gia nhiệt kéo dài khoảng 10 phút.',
  },
  {
    title: 'Glucose và Cu(OH)₂',
    seconds: 6.5,
    focus: 'So vùng xanh đậm với vùng đỏ gạch mới xuất hiện khi nóng. Sách mô tả giai đoạn đun kéo dài vài phút.',
  },
  {
    title: 'Glucose và thuốc thử Tollens',
    seconds: 7,
    focus: 'Theo dõi lớp bạc trên thành ống, có thể có bạc xám. Thời gian quan sát trong sách là vài phút.',
  },
  { title: 'Glucose và nước bromine', seconds: 5, focus: 'Màu nước bromine giảm dần, không xuất hiện gương bạc.' },
  {
    title: 'Saccharose và Cu(OH)₂',
    seconds: 5,
    focus: 'Quan sát kết tủa xanh nhạt tan dần thành dung dịch xanh đậm.',
  },
  {
    title: 'Thuỷ phân tinh bột',
    seconds: 5,
    focus: 'Phân biệt bọt trung hoà với kết quả thử đường khử. Sách dành khoảng 5 phút cho phép thử cuối.',
  },
  { title: 'Hồ tinh bột và iodine', seconds: 3.6, focus: 'Quan sát màu xanh tím sẫm của phức với hồ tinh bột.' },
  {
    title: 'Thuỷ phân cellulose',
    seconds: 6,
    focus:
      'Theo dõi từng bước của phép thử sản phẩm thuỷ phân. Ở phép thử cuối, sách dành khoảng 3 phút để lắng sau khi đun.',
  },
  { title: 'Cellulose và nitric acid', seconds: 1.8, focus: 'Quan sát thay đổi rất nhanh của mẫu minh hoạ.' },
  {
    title: 'Cellulose trong nước Schweizer',
    seconds: 6,
    focus: 'Chú ý sợi trắng nhỏ dần trong dung dịch xanh đậm. Sách so sợi bông sau khoảng 3 phút khuấy.',
  },
  { title: 'Methylamine và chỉ thị', seconds: 3.8, focus: 'So màu quỳ và phenolphthalein qua từng bước.' },
  {
    title: 'Methylamine với Fe³⁺ và Cu²⁺',
    seconds: 5,
    focus: 'Theo dõi tủa nâu đỏ còn lại và tủa xanh tan trong amine dư.',
  },
  {
    title: 'Aniline và nước bromine',
    seconds: 4.5,
    focus: 'Quan sát màu bromine giảm và chất rắn trắng xuất hiện.',
  },
  { title: 'Màu biuret', seconds: 4, focus: 'Màu tím của phức khác màu xanh ban đầu của thuốc thử.' },
  {
    title: 'Đông tụ và phản ứng màu protein',
    seconds: 6,
    focus: 'So phần đông tụ trắng với phần chuyển vàng. Sách quan sát mẫu đông tụ sau khoảng 2–3 phút.',
  },
  {
    title: 'Zn tiếp xúc trực tiếp với Cu²⁺',
    seconds: 9,
    focus: 'Quan sát nơi Cu bắt đầu bám trên Zn trước khi dung dịch nhạt màu.',
  },
  { title: 'Pin Zn – Cu', seconds: 4, focus: 'Phân biệt hai nửa pin, chú ý mạch kín và cầu muối.' },
  {
    title: 'Thế điện cực chuẩn của đồng',
    seconds: 4,
    focus: 'So điện cực chuẩn với điện cực Cu, không dùng màu để suy điện thế.',
  },
  { title: 'Pin chanh', seconds: 4, focus: 'Hai điện cực khác nhau cùng tiếp xúc với dịch chanh.' },
  { title: 'Điện phân CuCl₂', seconds: 8, focus: 'So lớp Cu đỏ ở cathode với bọt khí phía anode.' },
  {
    title: 'Điện phân CuSO₄',
    seconds: 8,
    focus: 'Theo dõi lớp Cu trên điện cực và màu dung dịch nhạt dần. Sách so các điện cực sau khoảng 5 phút.',
  },
  {
    title: 'Điện phân NaCl và khả năng tẩy màu',
    seconds: 6,
    focus:
      'Quan sát hai vùng điện cực trước khi thử tẩy màu. Trong sách, giai đoạn điện phân kéo dài khoảng 5 phút.',
  },
  {
    title: 'Mg cháy trong không khí',
    seconds: 2.5,
    focus: 'Phân biệt ánh trắng chói với chất rắn trắng còn lại.',
  },
  { title: 'Nhôm và sulfur', seconds: 4.8, focus: 'Quan sát vùng nóng sáng và sản phẩm rắn khi nguội.' },
  { title: 'Kẽm và H₂SO₄ loãng', seconds: 5, focus: 'Chú ý bọt khí trên Zn, dung dịch vẫn không màu.' },
  {
    title: 'Đinh sắt và CuSO₄',
    seconds: 9,
    focus:
      'So vùng đinh ngập trong dung dịch lúc đầu và sau vài phút. Mốc lấy đinh ra quan sát trong sách là 5 phút.',
  },
  {
    title: 'Ăn mòn điện hoá sắt',
    seconds: 12,
    focus: 'Gỉ phát triển chậm ở vùng tiếp xúc nước và không khí. Sách quan sát sau khoảng 3 ngày.',
  },
  {
    title: 'Bảo vệ sắt bằng kẽm',
    seconds: 12,
    focus: 'So hai đinh sau cùng khoảng thời gian, chú ý phần nối Zn. Sách so hai đinh sau khoảng 3 ngày.',
  },
  { title: 'Kim loại kiềm và nước', seconds: 4, focus: 'So sự di chuyển và sủi bọt của các mẫu Li, Na và K.' },
  {
    title: 'Kim loại kiềm cháy trong chlorine',
    seconds: 3.6,
    focus: 'So màu lửa của từng kim loại, khác với màu sản phẩm rắn.',
  },
  {
    title: 'Kim loại kiềm cháy trong oxygen',
    seconds: 3.6,
    focus: 'Tách màu lửa khỏi màu của sản phẩm sau khi cháy.',
  },
  { title: 'Thử màu ngọn lửa nhóm IA', seconds: 3.5, focus: 'So đỏ tía, vàng và tím nhạt trên cùng nền tối.' },
  { title: 'Màu ngọn lửa nhóm IIA', seconds: 3.5, focus: 'So đỏ cam của Ca, đỏ son của Sr và lục của Ba.' },
  {
    title: 'Độ tan CaSO₄ và BaSO₄',
    seconds: 5,
    focus: 'Màu xanh nhạt do ion Cu²⁺, cả hai sulfate rắn đều trắng.',
  },
  {
    title: 'Ca²⁺ và Ba²⁺ với Na₂SO₄',
    seconds: 5,
    focus: 'So thời điểm vẩn trắng xuất hiện. Số giọt phụ thuộc nồng độ và kích thước giọt.',
  },
  {
    title: 'Phân biệt sulfate và carbonate',
    seconds: 4.6,
    focus: 'Theo dõi mẫu tạo khí và mẫu vẫn còn chất rắn trắng.',
  },
  {
    title: 'Chuẩn độ Fe²⁺ bằng KMnO₄',
    seconds: 20,
    focus: 'So sắc hồng rất nhạt ở điểm cuối với màu tím khi dư nhiều thuốc thử.',
  },
  { title: 'Nhận biết Fe³⁺ và Cu²⁺', seconds: 4.5, focus: 'So màu tủa trên nền dung dịch còn ion kim loại dư.' },
  { title: 'AlCl₃ với NaOH', seconds: 5, focus: 'Tủa trắng dạng keo xuất hiện rồi tan trong kiềm dư.' },
  { title: 'Phức bạc với ammonia', seconds: 4.8, focus: 'Tủa AgCl trắng biến mất khi phức tan hình thành.' },
  {
    title: 'Thêm NH₃ trực tiếp vào CuSO₄',
    seconds: 5,
    focus: 'So xanh nhạt của tủa với xanh lam đậm của phức tan.',
  },
  { title: 'Phức chất Cu(II)', seconds: 6, focus: 'So hai đường biến đổi màu do thay đổi phối tử.' },
];
const plans = new Map(observationPlans.map((p) => [p.title, p]));
export function observationPlan(study: Study) {
  return plans.get(study.title) ?? { title: study.title, seconds: 5, focus: study.note };
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
export function smoothChange(value: number) {
  const u = clamp(value);
  return u * u * (3 - 2 * u);
}

export function observationFrame(study: Study, position: number) {
  const end = study.stages.length - 1;
  const at = Math.min(end, Math.max(0, position));
  const next = Math.max(1, Math.ceil(at));
  const from = study.stages[next - 1];
  const to = study.stages[next];
  const progress = at - next + 1;
  return { from, to, progress, index: Math.floor(at), end };
}

// Hold periods come from the titration endpoints on pp. 25 and 132.
// Local colour during mixing is a teaching animation, not a rate law.
export function titrationFrame(
  kind: 'base' | 'iron',
  dose: number,
  target: number,
  tint: string,
  seconds: number,
) {
  const hold = kind === 'base' ? 10 : 20;
  const mixing = kind === 'iron' ? 2.8 - 2.1 * clamp(dose / target) : 0.85;
  const swirl = dose > 0 && dose <= target ? 1 - smoothChange(seconds / mixing) : 0;
  const remaining = tint === 'blush' ? Math.max(0, Math.ceil(hold - seconds)) : undefined;
  return { hold, swirl, remaining, active: swirl > 0 || !!remaining };
}
