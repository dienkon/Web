import { benchTools, BenchReading } from './benchInstruments';
import { getLessonDefinition } from '../../lesson/catalog';
import type { AutoExperiment } from './AutoExperiment';


type Profile = { preparation:string; contact:string; finish:string };
const notes = new Map<string,Profile>();
function group(ids:string, preparation:string, contact:string, finish:string) {
  for(const id of ids.split(' ')) notes.set(id,{preparation,contact,finish});
}
group('hcl_naoh hno3_koh hno3_naoh hcl_caoh2 h2so4_naoh',
  'Kiểm tra buret thẳng đứng, đầu đã đầy dung dịch và khóa đang đóng',
  'Ghi pH ban đầu của axit và thể tích đầu của buret',
  'Đọc thể tích cuối ở ngang tầm mắt. So sánh pH tính được với pH trung tính ở 25 °C');
group('ch3cooh_naoh ch3cooh_koh','Chuẩn bị mẫu axit yếu và buret chứa kiềm mạnh',
  'Đọc pH trước khi mở khóa. Theo dõi vùng đệm axit axetic và axetat',
  'So sánh pH tại nửa lượng kiềm với pH cuối. Ion axetat thủy phân làm dung dịch có tính bazơ');
group('h2so4_nh3','Kiểm tra nhãn dung dịch amoniac và thể tích ban đầu',
  'Theo dõi pH khi NH₃ nhận proton','Xét sự thủy phân NH₄⁺ khi giải thích pH cuối');
group('h3po4_naoh','Chuẩn bị axit ba nấc và buret kiềm',
  'Đối chiếu pH tại một phần ba và hai phần ba thể tích cấp',
  'Phân biệt các nấc phân li. Nấc thứ ba không nhất thiết cho bước nhảy pH rõ');
group('agno3_nacl agno3_hcl agno3_fecl3 agno3_kbr agno3_ki',
  'Dùng mẫu riêng và pipet sạch cho từng halogenua, tránh lẫn ion clorua',
  'So màu kết tủa mới tạo dưới ánh sáng tán xạ',
  'Ghi màu ban đầu trước khi ánh sáng có thể làm sẫm muối bạc');
group('fecl3_naoh feso4_naoh fecl3_nh3 mnso4_naoh','Đối chiếu số oxi hóa của ion kim loại trên nhãn mẫu',
  'Quan sát màu hiđroxit ngay sau giọt đầu', 'So sánh màu lúc mới tạo với lúc để yên, không suy ra mức oxi hóa chỉ từ màu');
group('alcl3_naoh al2so43_naoh alcl3_nh3 znso4_naoh becl2_naoh_gel',
  'Phân biệt bài tạo hiđroxit với bài cho dư kiềm',
  'Theo dõi phần keo đầu tiên khi thuốc thử tiếp xúc muối',
  'Ghi phần rắn cuối. Không suy ra keo đã tan khi chưa cấp đủ thuốc thử');
group('cuso4_ki','Kiểm tra màu mẫu đồng(II) và dung dịch iodua riêng biệt',
  'Phân biệt CuI rắn với màu iốt trong dung dịch','Đối chiếu cả hai sản phẩm của quá trình oxi hóa–khử');
group('cuso4_nh3','So màu dung dịch đồng(II) với mẫu sau khi thêm ít amoniac',
  'Tìm keo xanh nhạt trước khi thêm tiếp NH₃','So lượng keo còn lại với màu phức đồng(II) trong dung dịch');
group('fecl3_kscn fecl3_3kscn fescn3_naf_bleach','Đối chiếu màu mẫu ban đầu dưới cùng nguồn sáng',
  'Quan sát sự thay đổi màu khi cân bằng tạo phức dịch chuyển','Phân biệt sự thay đổi nồng độ phức với hiện tượng pha loãng');
group('i2_starch iodine_clock thiosulfate_acid_clock','Chuẩn bị cùng nền quan sát, xác định lúc bắt đầu theo dõi',
  'Lấy thời điểm chất cuối chạm mẫu làm mốc','Phân biệt thời gian chờ với thời gian mẫu đổi màu hoặc đục lên');
group('caco3_hcl caco3_hno3 na2co3_hcl nahco3_hcl na2co3_h2so4 acetic_carbonate acetic_bicarbonate',
  'Kiểm tra đường thoát khí và trạng thái ban đầu của cacbonat',
  'Theo dõi nơi bọt CO₂ xuất hiện khi axit tiếp xúc mẫu',
  'Đối chiếu lượng khí sinh ra với mẫu còn lại. Khí hòa tan và khí thoát ra là hai phần khác nhau');
group('caoh2_co2 co2_baoh2 so2_caoh2','Kiểm tra độ trong của dung dịch trước khi cấp khí',
  'Phân biệt bọt từ đầu ống với chất rắn phân tán','Dừng cấp khí rồi quan sát độ đục. Không giả định có khí dư');
group('nh3_hcl','Đối chiếu hai nguồn khí trong buồng mô phỏng kín',
  'Theo dõi vùng hai khí gặp nhau','Phân biệt hạt NH₄Cl rắn lơ lửng với chất khí ban đầu');
group('glucose_tollens_mirror ch3cho_tollens_mirror hcho_tollens_mirror',
  'Mô phỏng tráng bạc trên thành sạch. Thuốc thử chỉ được biểu diễn bằng thành phần quy đổi',
  'Theo dõi thành bình khi hoạt hóa nhiệt ảo','Phân biệt bạc bám thành và bạc phân tán. Không lưu giữ thuốc thử bạc amoniac');
group('ethene_water ethene_hydrogen ethanol_dehydration caco3_heat',
  'Chế độ mô hình thiết bị công nghiệp. Giá trị đặt không phải điều kiện cho cốc thủy tinh',
  'Đối chiếu trạng thái chất đầu và điều kiện hoạt hóa của mô hình',
  'Đọc chuyển hóa mô hình. Không đồng nhất với hiệu suất thực tế sau tách sản phẩm');
group('ethyl_acetate_synthesis esterification_ethyl_acetate_sandbox',
  'Dùng gia nhiệt gián tiếp trong mô hình este hóa',
  'Phân biệt xúc tác với hai chất tham gia phản ứng','Đối chiếu axit còn lại với este. Bài dừng trước khi tách sản phẩm');
group('sucrose_hydrolysis starch_hydrolysis glucose_fermentation',
  'Kiểm tra chất nền và điều kiện xúc tác trong mô hình',
  'Theo dõi chuyển hóa của chất nền','Đối chiếu hệ số phương trình với số mol sản phẩm, thời gian đã rút ngắn');
group('glucose_cuoh2_cold glycerol_cuoh2 glucose_cuoh2_complex glycerol_cuoh2_complex saccharose_cuoh2_complex',
  'Xác nhận mẫu Cu(OH)₂ ban đầu ở nhiệt độ thường',
  'Quan sát lượng keo giảm khi phức tan hình thành','Phân biệt phức xanh với Cu₂O tạo thành ở bài khử có gia nhiệt');
group('chemical_garden_cuso4 chemical_garden_cocl2','Quan sát dung dịch silicat trước khi cho tinh thể vào',
  'Giữ yên, quan sát vùng màng hình thành quanh tinh thể','So sánh hướng phát triển của ống khoáng với vị trí hạt ban đầu');
group('h2o2_mno2 elephant_toothpaste_3d','Kiểm tra khoảng trống của bình ảo trước khi phản ứng sinh khí',
  'Ghi lúc xúc tác tiếp xúc với dung dịch','Phân biệt khí sinh ra với thể tích bọt. Xúc tác không phải khí sản phẩm');
group('cuso4_hydration','Quan sát màu ban đầu của muối khan',
  'Theo dõi vùng tinh thể đổi màu khi được hydrat hóa','Đối chiếu lượng nước liên kết với lượng muối ngậm nước');
group('kmno4_oxalic kmno4_na2c2o4_titration feso4_kmno4_h2so4 k2cr2o7_feso4',
  'Đối chiếu mẫu và môi trường axit trước khi đưa chất oxi hóa vào',
  'Theo dõi sự mất màu của từng phần chất oxi hóa','Phân biệt màu thoáng qua với lượng thuốc thử dư bền sau khi trộn');
group('h2so4_dilution water_into_h2so4','Kiểm tra thứ tự an toàn · Nước vào bình trước, axit thêm sau',
  'Bắt đầu khuấy trước khi nhỏ axit vào nước','Đọc nhiệt độ cực đại và nhiệt độ sau trao đổi nhiệt');
group('luminol_chemiluminescence','Ghi nền tối trước khi phát sáng',
  'Theo dõi tín hiệu xanh sau khi các thành phần gặp nhau','So sánh lúc sáng nhất với lúc tắt. Cường độ chỉ minh họa');
group('i2_sublimation','Xác định vùng nóng và bề mặt lạnh trong mô hình kín',
  'Đối chiếu vị trí tinh thể ban đầu với hơi iốt','Tìm tinh thể tái bám trên vùng lạnh');
group('na2sio3_hcl_silica_gel','Đối chiếu độ linh động của mẫu silicat lúc đầu',
  'Quan sát sự tăng độ đục khi axit hóa','Phân biệt gel liên tục với hạt rắn lắng thành lớp');

group('alcl3_naoh_excess al2so43_naoh_excess aloh3_naoh',
  'Đối chiếu lượng kiềm với lượng nhôm trong mẫu',
  'Quan sát phần keo trắng trước khi xét tác dụng của kiềm dư',
  'Đối chiếu lượng Al(OH)₃ còn lại với lượng aluminat tan. Độ trong không cho biết nồng độ');
group('cuoh2_decomp','Xác nhận màu của Cu(OH)₂ trước khi gia nhiệt ảo',
  'Theo dõi vùng chuyển từ xanh sang đen','Đối chiếu CuO màu đen với lượng Cu(OH)₂ chưa chuyển hóa');
group('fe_s_combination','Phân biệt màu bột sắt và sulfur','Quan sát vùng nóng sáng khi phản ứng bắt đầu','So màu FeS với hỗn hợp ban đầu');
group('s_oxygen','Xác định chất rắn màu vàng','Theo dõi ngọn lửa xanh lam','Đối chiếu lượng SO₂ với lượng sulfur đã phản ứng');
group('kmno4_thermal nahco3_heat kclo3_decomp nh42cr2o7_volcano',
  'Chỉ xem mô phỏng nhiệt phân. Ghi trạng thái chất rắn ban đầu',
  'Ghi thời điểm mô hình bắt đầu sinh khí','So sánh lượng chất rắn trước và sau khi khí thoát ra');
group('cuo_hcl cuo_hcl_dissolve fe2o3_hcl fe2o3_hcl_dissolve fe2o3_h2so4_dissolve mgo_hcl',
  'Kiểm tra màu oxit và độ trong của dung dịch axit',
  'Theo dõi mép hạt oxit khi tiếp xúc axit','So sánh lượng oxit chưa tan với màu dung dịch muối. Phương trình không sinh khí');
group('cuoh2_hcl cuoh2_hcl_dissolve cuoh2_h2so4_dissolve aloh3_hcl aloh3_hcl_dissolve feoh3_hcl ch3cooh_cuoh2',
  'Xác định màu và lượng hiđroxit rắn trước khi trộn',
  'Quan sát ranh giới giữa phần rắn và dung dịch khi axit tiếp xúc hiđroxit',
  'Phân biệt cặn lắng xuống với hiđroxit tan do trung hòa');
group('agcl_nh3 agi_na2s2o3','Ghi màu muối bạc ít tan trong mẫu ban đầu',
  'Theo dõi hạt rắn khi phối tử tiếp xúc mẫu','Đối chiếu phần muối bạc còn lại với lượng phức bạc tan trong mô hình');
group('k2cr2o7_naoh k2cro4_h2so4','Mẫu crom(VI) chỉ dùng trong mô phỏng. Ghi màu trước khi đổi môi trường',
  'Theo dõi chiều đổi màu khi thêm axit hoặc bazơ','Phân biệt màu vàng của cromat với màu da cam của đicromat. Số oxi hóa của crom không đổi');
group('kmno4_oxalic kmno4_na2so3_h2so4 feso4_kmno4_h2so4 so2_kmno4 h2o2_kmno4',
  'Xác định màu của permanganat và môi trường phản ứng trong bài',
  'Quan sát màu tím tại vùng tiếp xúc rồi đối chiếu với toàn mẫu',
  'Kiểm tra lượng permanganat còn lại trước khi kết luận chất nào dư');
group('cu_hno3_dil cu_hno3_dilute cu_hno3_conc fe_hno3_dil cu_conc_h2so4',
  'Chỉ quan sát mô hình kín. Phân biệt nồng độ axit ghi trên nhãn',
  'Theo dõi bề mặt kim loại và sản phẩm khí trong mô hình',
  'Xác định khí theo phương trình của bài. Không dùng màu khí để suy ra toàn bộ thành phần');
group('na_h2o k_h2o li_h2o ca_h2o','Chỉ quan sát từ ngoài buồng ảo. Ghi trạng thái kim loại ban đầu',
  'Đối chiếu bọt khí với vị trí kim loại tiếp xúc nước','So sánh lượng kim loại còn lại với lượng H₂ đã sinh ra');
group('nh4cl_naoh nh42so4_naoh','Xác định muối amoni và bazơ trong mô hình',
  'Theo dõi lượng NH₃ sinh ra, không nhận biết bằng mùi','Phân biệt NH₃ hòa tan và phần thoát khỏi dung dịch');
group('na2s2o3_i2 br2_ki fecl3_ki ki_cl2 kbr_cl2 cl2_kbr',
  'Ghi màu dung dịch ban đầu trong mô hình kín',
  'Đối chiếu màu ở vùng tiếp xúc với màu sau khi trộn đều',
  'Xác định cặp halogen và ion halogenua đã chuyển hóa theo phương trình');
function profile(e:AutoExperiment, goal:string):Profile {
  const authored=notes.get(e.id);
  if(authored) return authored;
  const lesson=getLessonDefinition(e.id);
  if(lesson) {
    const [prep,contact,,end]=lesson.checkpoints;
    return {preparation:prep.instruction_vi,contact:contact.instruction_vi,finish:end.instruction_vi};
  }
  const c=e.program.chemistry;
  const metal=c.species.find(s=>s.role==='reactant' && s.phase==='s' && /^(Cu|Zn|Fe|Al|Mg|Be|Li|Na|K|Ca)$/.test(s.formula));
  const deposit=c.species.find(s=>s.role==='product' && s.phase==='s' && /^(Cu|Ag|Fe|Pb)$/.test(s.formula));
  const gas=c.species.filter(s=>s.role==='product' && s.phase==='g').map(s=>s.formula).join(', ');
  const salt=c.species.find(s=>s.role==='product' && s.phase==='s')?.formula;
  const last=e.donors.at(-1)?.row.formula;
  if(e.assay) return {preparation:'Đối chiếu màu hai dung dịch riêng và chuẩn bị pipet sạch cho '+last,
    contact:'Tìm '+salt+' tại vùng giọt chạm mẫu',finish:'So sánh lượng '+salt+' sau bốn giọt và sau phần còn lại, phân biệt hạt lơ lửng với cặn'};
  if(metal && deposit && e.donors.some(d=>d.row.phase==='aq')) return {
    preparation:'Ghi màu dung dịch và bề mặt '+metal.formula+' trước khi tiếp xúc',
    contact:'Quan sát vị trí '+deposit.formula+' bám trên '+metal.formula,
    finish:'So sánh lớp '+deposit.formula+' mới bám với màu của dung dịch còn lại'};
  if(e.dissolution) return {preparation:'Đọc nhiệt độ nước trước khi hòa tan '+last,
    contact:'Quan sát từng phần '+last+' đi vào nước khi khuấy',finish:'Đọc biến thiên nhiệt độ và kiểm tra phần chất tan còn rắn'};
  if(e.dyeTest) return {preparation:'Kiểm tra màu chỉ thị trong mẫu đối chứng trước khi thêm '+last,
    contact:'Ghi riêng màu và pH trước mỗi lần đổi màu',finish:'Đối chiếu màu sau giọt cuối với khoảng chuyển màu của chỉ thị'};
  if(c.conditions?.activation==='ignition' || e.id.endsWith('_combustion'))
    return {preparation:'Quan sát từ ngoài buồng phản ứng ảo, xác định chất cháy và chất oxi hóa',
      contact:'Xác định vị trí mồi và vùng vật liệu chưa phản ứng',finish:'Quan sát sản phẩm sau khi tín hiệu cháy ngừng · '+goal};
  if(gas) return {preparation:'Phân biệt khí đầu vào với khí sản phẩm '+gas+' trong mô hình',
    contact:metal ? 'Theo dõi khí ở bề mặt '+metal.formula : goal,finish:'Đối chiếu thời điểm sinh '+gas+' với thời điểm nguồn khí giảm'};
  if(e.material) return {preparation:'Ghi trạng thái ban đầu của '+e.material.focus.feed,
    contact:goal,finish:'So sánh lượng '+e.material.focus.feed+' còn lại với '+e.material.focus.product+' tạo thành'};
  return {preparation:'Đối chiếu nhãn và trạng thái của '+e.donors.map(d=>d.row.formula).join(', '),
    contact:goal,finish:'Kiểm tra mẫu sau khi ngừng cấp '+last+' · '+goal};
}

export class Procedure {
  readonly steps:string[]=[];
  private starts:number[]=[];
  private ends:number[]=[];
  private active:number[]=[];
  private condition:number;
  private chemistry:number;
  private warm?:number;
  readonly bench?:BenchReading;
  readonly focus:Profile;
  readonly first:number;
  constructor(e:AutoExperiment, transfers:string[],goal:string){
    const f=this.focus=profile(e,goal);
    const add=(s:string)=>this.steps.push(s)-1;
    const setup=benchTools.get(e.id);
    if(setup) this.bench=new BenchReading(setup);
    add(setup ? setup.prepare+' · '+f.preparation : f.preparation);
    const final=e.donors.length-1;
    this.first=final-(e.donors[final-1]?.row.formula===e.donors[final]?.row.formula && final>0?1:0);
    for(const [i,step] of transfers.entries()){
      const d=e.donors[i];
      const check=i===this.first ? f.contact : i===final ? 'Đối chiếu mẫu sau phần nhỏ giọt rồi mới cấp tiếp '+d.row.formula : '';
      if(d.metering && e.oxalateTitration) this.warm=add('Làm ấm oxalat trong môi trường axit rồi tắt gia nhiệt');
      this.starts[i]=check ? add(check) : this.steps.length;
      this.active[i]=add(step);
      if(d.metering) {
        add(e.oxalateTitration?'Giảm tốc, so màu sau từng giọt KMnO₄':'Giảm tốc gần thể tích theo phương trình, chờ từng giọt chạm mẫu trước khi đọc pH');
        this.ends[i]=add('Đóng khóa và ghi thể tích đã nhận trong bình');
      } else if(i===this.first && i<final)
        this.ends[i]=add('Dừng cấp '+d.row.formula+' · Đọc mẫu sau bốn giọt trước khi chuyển dụng cụ');
      else if(i===final) this.ends[i]=add(d.row.phase==='g'?'Đóng van, kiểm tra khí còn trong ống':
        d.row.phase==='s'?'Đặt thìa về khay và kiểm tra phần rắn trong bình':'Ngừng thêm '+d.row.formula+' và quan sát mẫu sau khi trộn');
      else this.ends[i]=this.active[i];
    }
    this.condition=add(e.conditionText);
    this.chemistry=add(getLessonDefinition(e.id)?.checkpoints[2]?.instruction_vi ?? goal);
    if(setup) add(setup.read);
    add(setup ? setup.finish+' · '+f.finish : f.finish);
  }
  readonly measurements: {time:number; text:string}[]=[];
  private previous=-1;
  private lastTime=-Infinity;
  private readonly gas=new Map<string,number>();
  update(e:AutoExperiment) {
    if(e.phase==='error')return;
    this.bench?.update(e);
    const v=e.sample;
    if(e.elapsed>this.lastTime && v.gasFlux){
      for(const [key,rate] of Object.entries(v.gasFlux.generated_mol_s)){
        if(rate>1e-10) this.gas.set(key,(this.gas.get(key)??0)+rate*v.gasFlux.dt_s*1000);
      }
    }
    this.lastTime=e.elapsed;
    const index=this.index(e);
    const previous=this.measurements[index];
    if(index===this.previous && previous && (e.phase==='complete' || e.elapsed-previous.time<.24))return;
    this.previous=index;
    const parts:string[]=[];
    const d=e.donors[e.donorIndex];
    if(v.volume_ml>.001) parts.push(v.volume_ml.toFixed(2)+' mL');
    if(v.mass_g>.00001) parts.push(v.temperature_c.toFixed(1)+' °C');
    if(e.phase==='dose' && d) parts.push(d.row.formula+' đã vào bình '+(100*d.fraction).toFixed(1)+'%');
    if(e.assay && (e.phase==='inspect'||(e.donorIndex>=this.first&&e.phase!=='carry')))
      parts.push('Pha rắn '+((v.precipitateAmount_g??0)*1000).toPrecision(3)+' mg');
    if(!e.assay && e.donorIndex>=this.first) {
      for(const row of v.contents) {
        if(row.mass_g>1e-7 && row.phase==='s' && (!row.location||row.location==='bulk'))
          parts.push(row.formula+' '+(row.mass_g*1000).toPrecision(3)+' mg');
      }
    }
    if(e.trace.phCurve.length) parts.push('pH ≈ '+e.trace.phCurve.at(-1)!.ph.toFixed(2));
    if(e.coldLight && e.phase==='react') parts.push('Ánh sáng '+Math.round(e.coldLightPower*100)+'%');
    for(const [formula,n] of this.gas) parts.push(formula+' tự do đã sinh ≈ '+n.toPrecision(3)+' mmol');
    if(this.bench && index>=this.chemistry+1 && ['clock','cross','balance','thermometer'].includes(this.bench.setup.tool))
      parts.push(this.bench.detail(e));
    if(!parts.length) parts.push('Bình nhận chưa có mẫu');
    this.measurements[index]={time:e.elapsed,text:parts.join(' · ')};
  }
  index(e:AutoExperiment){
    const i=e.donorIndex;
    if(e.phase==='prepare') return 0;
    if(e.phase==='warm') return this.warm??0;
    if(e.phase==='carry') return this.starts[i]??0;
    if(e.phase==='dose') return (this.active[i]??0)+(e.donors[i]?.metering && e.phaseTime>=7?1:0);
    if(e.phase==='return' || e.phase==='inspect') return this.ends[i]??0;
    if(e.phase==='condition') return this.condition;
    if(e.phase==='react'||e.phase==='settle'||(e.phase==='observe'&&e.phaseTime<2)) return this.chemistry;
    if(this.bench && e.phase==='observe' && e.phaseTime<5) return this.chemistry+1;
    return this.steps.length-1;
  }
}
