import type { AutoExperiment } from './AutoExperiment';

// A tracked pair is a pair of actual ledger entries, not an assertion that
// a molecule or a color can be identified by eye. Phase is part of identity.
type Focus = { feed: string; product: string; prompt: string };
export const materialFocus = new Map<string, Focus>();
function watch(ids: string, feed: string, product: string, prompt: string) {
  for (const id of ids.split(' ')) materialFocus.set(id, { feed, product, prompt });
}

watch('cuo_hcl cuo_hcl_dissolve','CuO','CuCl2','So sánh lượng CuO đen còn lại với màu dung dịch đồng(II)');
watch('cuo_h2so4_dissolve','CuO','CuSO4','Theo dõi bột CuO đen và dung dịch CuSO₄ xanh lam');
watch('fe2o3_hcl fe2o3_hcl_dissolve','Fe2O3','FeCl3','Phân biệt oxit đỏ nâu còn lại với màu của dung dịch sắt(III)');
watch('fe2o3_h2so4_dissolve','Fe2O3','Fe2(SO4)3','Theo dõi Fe₂O₃ còn lại khi tạo muối sunfat');
watch('mgo_hcl','MgO','MgCl2','Quan sát bột trắng giảm dần trong dung dịch không màu');
watch('cuoh2_hcl cuoh2_hcl_dissolve','Cu(OH)2','CuCl2','Phân biệt keo xanh với màu của dung dịch đồng(II) sau khi keo tan');
watch('cuoh2_h2so4_dissolve','Cu(OH)2','CuSO4','Theo dõi keo Cu(OH)₂ tan và màu của dung dịch sunfat');
watch('ch3cooh_cuoh2','Cu(OH)2','(CH3COO)2Cu','So sánh lượng keo xanh còn lại với lượng muối axetat');
watch('aloh3_hcl aloh3_hcl_dissolve','Al(OH)3','AlCl3','Theo dõi keo trắng Al(OH)₃ tan trong axit');
watch('feoh3_hcl','Fe(OH)3','FeCl3','Kiểm tra phần hiđroxit nâu đỏ còn lại sau khi tiếp xúc với axit');
watch('aloh3_naoh','Al(OH)3','Na[Al(OH)4]','Theo dõi keo trắng tan trong kiềm và lượng aluminat tạo thành');
watch('alcl3_naoh_excess','AlCl3','Na[Al(OH)4]','Theo dõi lượng aluminat hòa tan khi kiềm dư');
watch('al2so43_naoh_excess','Al2(SO4)3','Na[Al(OH)4]','Đối chiếu hai mol aluminat trên một mol muối nhôm sunfat');
watch('agcl_nh3','AgCl','[Ag(NH3)2]Cl','Theo dõi AgCl trắng còn lại khi tạo phức bạc với amoniac');
watch('agi_na2s2o3','AgI','Na3[Ag(S2O3)2]','Đối chiếu lượng AgI vàng với lượng phức bạc tạo thành');
watch('fe_fecl3','Fe','FeCl2','Quan sát phần sắt còn lại khi Fe(III) chuyển thành Fe(II)');
watch('cu_fecl3','Cu','CuCl2','Theo dõi lượng đồng kim loại bị hòa tan bởi Fe(III)');
watch('ethanol_cuo','CuO','Cu','Phân biệt CuO đen và đồng kim loại sau phản ứng');
watch('cuso4_hydration','CuSO4','CuSO4·5H2O','Đối chiếu vùng muối khan trắng và tinh thể ngậm nước màu xanh');
watch('p2o5_water_hiss','P2O5','H3PO4','Theo dõi lượng oxit còn lại và nhiệt độ trong mô hình kín');
watch('glycerol_cuoh2','Cu(OH)2','Cu(C3H7O3)2','So sánh phần keo còn lại với màu xanh của phức glycerol');
watch('glycerol_cuoh2_complex','Cu(OH)2','(C3H7O3)2Cu','Theo dõi keo tan khi hình thành phức glycerol');
watch('glucose_cuoh2_cold','Cu(OH)2','Cu(C6H11O6)2','Phân biệt phức xanh ở nhiệt độ thường với Cu₂O khi đun');
watch('glucose_cuoh2_complex','Cu(OH)2','(C6H11O6)2Cu','Theo dõi phần keo chuyển vào dung dịch phức glucose');
watch('saccharose_cuoh2_complex','Cu(OH)2','(C12H21O11)2Cu','Theo dõi phức xanh của saccarozơ ở nhiệt độ thường');
watch('boron_methanol_green_flame','H3BO3','B(OCH3)3','Phân biệt lượng este trong mô hình với màu phát xạ minh họa');

watch('k2cr2o7_feso4 k2cr2o7_c2h5oh_h2so4','K2Cr2O7','Cr2(SO4)3','Theo dõi màu da cam giảm khi Cr(VI) chuyển thành Cr(III)');
watch('feso4_kmno4_h2so4 kmno4_na2so3_h2so4 so2_kmno4','KMnO4','MnSO4','Theo dõi lượng thuốc tím còn lại và sự hình thành Mn(II)');
watch('k2cr2o7_naoh','K2Cr2O7','K2CrO4','So sánh màu da cam và màu vàng khi thêm kiềm');
watch('k2cro4_h2so4','K2CrO4','K2Cr2O7','Theo dõi sự chuyển từ vàng sang da cam khi axit hóa');
watch('fecl3_ki','FeCl3','I2','Đối chiếu sự hình thành iốt với lượng Fe(III) còn lại');
watch('cl2_kbr kbr_cl2','Cl2','Br2','Quan sát màu da cam của brom khi bromua bị oxi hóa');
watch('ki_cl2','Cl2','I2','Theo dõi màu nâu khi clor oxi hóa iodua');
watch('br2_ki','Br2','I2','So sánh màu của brom ban đầu với màu của iốt tạo thành');
watch('h2o2_ki_h2so4','KI','I2','Theo dõi lượng iốt khi iodua bị oxi hóa trong môi trường axit');
watch('na2s2o3_i2','I2','Na2S4O6','Theo dõi lượng iốt còn lại khi thiosunfat chuyển thành tetrathionat');
watch('br2_na2so3','Br2','Na2SO4','So sánh sự mất màu brom với lượng sunfat tạo thành');
watch('so2_br2','Br2','H2SO4','Theo dõi sự nhạt màu brom khi khí tiếp xúc dung dịch');
watch('glucose_br2','Br2','C6H12O7','Theo dõi brom bị tiêu thụ khi glucose bị oxi hóa');
watch('ethene_bromine','Br2','C2H4Br2','Theo dõi brom bị tiêu thụ khi cộng vào liên kết đôi');
watch('ethyne_bromine','Br2','C2H2Br4','Đối chiếu hai mol brom với một mol sản phẩm cộng hoàn toàn');
watch('cl2_naoh','Cl2','NaClO','Đối chiếu lượng khí trong bình kín với lượng hipoclorit');
watch('cocl2_hcl','CoCl2','H2[CoCl4]','Theo dõi chuyển màu của phức coban khi thêm clorua');
watch('niso4_nh3','NiSO4','[Ni(NH3)6]SO4','Đối chiếu màu ban đầu với màu của phức ammin niken');
watch('fecl3_3kscn','FeCl3','Fe(SCN)3','Theo dõi màu đỏ của hệ thiocyanat theo phương trình giản lược');
watch('fescn3_naf_bleach','Fe(SCN)3','Na3[FeF6]','Theo dõi sự nhạt màu đỏ khi phối tử thay đổi');

watch('ethyl_acetate_synthesis esterification_ethyl_acetate_sandbox','CH3COOH','CH3COOC2H5','Đối chiếu lượng este và axit còn lại trong mô hình');
watch('ethyl_acetate_saponification','CH3COOC2H5','C2H5OH','Theo dõi thủy phân etyl axetat qua lượng etanol tạo thành');
watch('methyl_acetate_saponification','CH3COOCH3','CH3OH','Theo dõi lượng metyl axetat còn lại và metanol tạo thành');
watch('ethene_water','C2H4','C2H5OH','Đối chiếu lượng etilen với etanol trong mô hình phản ứng');
watch('phenol_naoh','C6H5OH','C6H5ONa','Theo dõi sự tạo thành phenolat trong môi trường kiềm');
watch('sucrose_hydrolysis','C12H22O11','C6H12O6','Đọc tổng lượng glucose và fructose có cùng công thức phân tử');
watch('starch_hydrolysis','C6H10O5','C6H12O6','Đối chiếu số mol mắt xích tinh bột với số mol glucose');
watch('methylamine_hcl','CH3NH2','CH3NH3Cl','Theo dõi metylamin nhận proton trong môi trường axit');
watch('glycine_hcl','NH2CH2COOH','ClH3NCH2COOH','Đối chiếu lượng glyxin với dạng nhận proton');
watch('glycine_naoh','NH2CH2COOH','NH2CH2COONa','Theo dõi sự tạo thành muối natri của glyxin');
watch('h2_o2_pop_test','H2','H2O','Theo dõi lượng hiđro và hơi nước trong buồng ảo');

export type Reading = {
  time: number; remaining: number; formed: number; solidMg: number; color?: string;
};

export class MaterialObservation {
  readonly feedPhase: string;
  readonly productPhase: string;
  readonly supplied: number;
  readonly theoretical: number;
  readonly points: Reading[] = [];
  readonly current: Reading = { time: 0, remaining: 0, formed: 0, solidMg: 0 };
  private readonly inputLabel: string;
  readonly outputLabel: string;
  private lastSample = -Infinity;
  private readonly source: string;
  constructor(e: AutoExperiment, readonly focus: Focus) {
    const species = e.program.chemistry.species;
    const feed = species.find(c => c.role === 'reactant' && c.formula === focus.feed);
    const products = species.filter(c => c.role === 'product' && c.formula === focus.product);
    if (!feed || !products.length) throw Error('Invalid observation pair for ' + e.id);
    this.feedPhase = feed.phase;
    this.productPhase = products[0].phase;
    this.source = e.id === 'cuso4_hydration' ? 'CuSO4 (solid)' : focus.feed;
    this.supplied = e.donors.reduce((sum,d) => sum + (d.row.formula === this.source && d.row.phase === feed.phase ? d.row.moles : 0), 0) * 1000;
    if (!(this.supplied > 0)) throw Error('Missing observation stock for ' + e.id);
    const available = e.copperSalt ? e.donors.find(d => d.row.formula === 'H2SO4')!.row.moles * 1000 : this.supplied;
    this.theoretical = Math.min(available, this.supplied) * products.reduce((sum,p) => sum+p.coeff,0) / feed.coeff;
    this.inputLabel = e.id === 'starch_hydrolysis' ? 'Mắt xích C₆H₁₀O₅' : focus.feed;
    this.outputLabel = e.id === 'sucrose_hydrolysis' ? 'Glucose + fructose' : focus.product;
  }

  update(e: AutoExperiment) {
    const p = this.current;
    p.time = e.elapsed;
    p.remaining = p.formed = p.solidMg = 0;
    for (const row of e.sample.contents) {
      if ((row.location && row.location !== 'bulk') || !(row.moles > 0)) continue;
      const phase = row.phase ?? row.state;
      if (row.formula === this.source && phase === this.feedPhase) {
        p.remaining += row.moles * 1000;
        if (phase === 's') p.solidMg += row.mass_g * 1000;
      }
      if (row.formula === this.focus.product && phase === this.productPhase) p.formed += row.moles * 1000;
    }
    // Count total CuSO4 equivalents, including salt now bound in the hydrate.
    if (e.recovery) p.formed += 1000 * e.recovery.crystals;
    p.color = e.sample.volume_ml > .05 ? e.sample.liquidColor : undefined;
    if (p.formed === 0 && p.remaining === 0 && !this.points.length) return;
    // Stop at observation. No new samples while replay is left at its endpoint.
    if (e.phase === 'complete' || e.phase === 'error' || (e.phase === 'observe' && e.phaseTime > 0)) return;
    if (e.phase === 'observe' || p.time - this.lastSample >= .2 - 1e-9) {
      this.lastSample = p.time;
      this.points.push({ ...p });
    }
  }

  get inputText() {
    const p = this.current;
    return this.inputLabel + ' trong bình ' + (this.feedPhase === 's' ? amount(p.remaining) + ' mmol (' + amount(p.solidMg) + ' mg rắn)' : amount(p.remaining) + ' mmol');
  }
  get outputText() { return this.outputLabel + ' tạo thành ' + amount(this.current.formed) + ' mmol'; }
  get description() { return this.inputText + ' · ' + this.outputText; }
}

function amount(value: number) {
  return value <= 0 ? '0' : value < .001 ? '<0,001' : Number(value.toPrecision(3)).toString().replace('.', ',');
}
