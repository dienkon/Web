import type { AutoExperiment } from './AutoExperiment';
import { titrations } from './wetProtocols';

type Tool = 'balance' | 'thermometer' | 'bath' | 'clock' | 'cross' | 'electrode' | 'macro';
type Setup = {tool:Tool; prepare:string; read:string; finish:string};
export const benchTools = new Map<string,Setup>();
function add(ids:string,tool:Tool,prepare:string,read:string,finish:string) {
  for(const id of ids.split(' ')) benchTools.set(id,{tool,prepare,read,finish});
}

add('iodine_clock','clock','Đặt bình trên nền trắng và đưa đồng hồ về 0',
  'Đọc mốc xanh đen đầu tiên kể từ khi iodat chạm mẫu','Phân biệt thời gian cảm ứng với thời gian phản ứng tiếp tục sau đổi màu');
add('thiosulfate_acid_clock','cross','Đặt dấu × bên dưới bình. Quan sát từ trên trong mô hình có thoát khí',
  'Đọc đồng hồ ở ngưỡng mất tương phản của dấu ×','Lưu huỳnh làm mẫu đục. Ngưỡng nhìn chỉ minh họa, không dùng để suy ra hằng số tốc độ');
add('caco3_hcl caco3_hno3 na2co3_hcl nahco3_hcl na2co3_h2so4 acetic_carbonate acetic_bicarbonate','balance',
  'Đặt bình rỗng lên cân và trừ bì. Giữ đường thoát CO₂ thông thoáng',
  'Đọc khối lượng còn trên cân sau khi ngừng cấp chất',
  'So khối lượng đã cấp với số cân và lượng CO₂ thoát ra. CO₂ còn hòa tan vẫn nằm trong mẫu');
add('h2o2_mno2','balance','Trừ bì bình rỗng trên cân. Để khí thoát khỏi bình ảo',
  'Ghi độ giảm khối lượng liên quan đến O₂ thoát ra','Đối chiếu MnO₂ còn trong bình với lượng O₂ đã thoát');
add('naoh_dissolution nh4no3_dissolution cacl2_dissolution h2so4_dilution water_into_h2so4','thermometer',
  'Giữ đầu dò ngập trong nước, cách đáy và thành bình',
  'Đọc nhiệt độ cực trị so với nước ban đầu','Đối chiếu nhiệt độ cuối với cực trị và xét trao đổi nhiệt với môi trường');
add([...titrations].join(' '),'electrode','Dùng điện cực pH ảo, tránh đường giọt và đũa khuấy',
  'Đọc pH mô hình ở 25 °C khi lượng thuốc thử cuối đã vào bình','So pH cuối với đường cong theo thể tích thực nhận');
add('ethyl_acetate_synthesis esterification_ethyl_acetate_sandbox ethyl_acetate_saponification methyl_acetate_saponification glucose_cuoh2_hot sucrose_hydrolysis starch_hydrolysis glucose_tollens_mirror ch3cho_tollens_mirror hcho_tollens_mirror','bath',
  'Đặt bình trong bể nước ảo. Kiểm tra mực nước bên ngoài và đầu dò nhiệt độ mẫu',
  'Ngừng cấp nhiệt và đọc nhiệt độ mẫu','Đối chiếu sản phẩm sau gia nhiệt gián tiếp');
add('fe_cuso4 zn_cuso4 cu_agno3 zn_agno3 mg_cuso4 fe_agno3 fe_cucl2 al_cuso4 al_cucl2 al_agno3 zn_cucl2 zn_feso4 mg_feso4 mg_agno3 zn_pbno32','macro',
  'Đặt vòng sáng quan sát bề mặt kim loại dưới cùng một nguồn sáng',
  'Quan sát cận cảnh vùng kim loại mới hình thành','So lượng kim loại rắn trước và sau phản ứng');

export class BenchReading {
  baseline?:number;
  extreme?:number;
  start?:number;
  stop?:number;
  contrast=1;
  insertedAt?:number;
  private held?:string;
  constructor(readonly setup:Setup) {}
  update(e:AutoExperiment) {
    if(this.held!==undefined) return;
    const {tool}=this.setup;
    const v=e.sample;
    const final=e.donors.at(-1)!;
    if(e.donorIndex>=e.donors.length-1 && v.volume_ml>0 && this.insertedAt===undefined) {
      this.insertedAt=e.elapsed;
    }
    if(tool==='thermometer' && this.insertedAt!==undefined) {
      this.baseline??=v.temperature_c;
      const t=this.baseline;
      if(this.extreme===undefined || Math.abs(v.temperature_c-t)>Math.abs(this.extreme-t))
        this.extreme=v.temperature_c;
    }
    if((tool==='clock'||tool==='cross') && final.fraction>0) {
      this.start??=e.elapsed;
      // Illustrative contrast, not a calibrated optical path or a kinetic law.
      if(tool==='cross') {
        const sulfur=v.contents.find(c=>c.formula==='S' && c.phase==='s')?.mass_g??0;
        this.contrast=Math.exp(-4*sulfur*1000/Math.max(.01,v.volume_ml));
      }
      if(tool==='cross'?this.contrast<=.1:v.liquidColor==='#0f172a') this.stop??=e.elapsed;
    }
    if(e.phase==='complete') this.held=this.reading(e);
  }
  reading(e:AutoExperiment):string {
    if(this.held!==undefined) return this.held;
    const v=e.sample;
    switch(this.setup.tool) {
      case 'balance': return v.mass_g.toFixed(4)+' g';
      case 'cross': case 'clock': return (this.start===undefined?0:(this.stop??e.elapsed)-this.start).toFixed(2)+' s';
      case 'electrode': return 'pH '+(e.trace.phCurve.at(-1)?.ph.toFixed(2)??'—');
      case 'bath': case 'thermometer': return this.insertedAt===undefined?'— °C':v.temperature_c.toFixed(2)+' °C';
      case 'macro': return '';
    }
  }
  detail(e:AutoExperiment) {
    const tool=this.setup.tool;
    if(tool==='balance') {
      const gas=e.id==='h2o2_mno2'?'O2':'CO2';
      return 'Cân '+this.reading(e)+' · '+gas+' đã thoát '+((e.sample.escapedGas_g?.[gas]??0)*1000).toFixed(2)+' mg';
    }
    if(tool==='clock'||tool==='cross') return (this.start===undefined?'Chờ tiếp xúc':this.stop===undefined?'Đang đo':tool==='cross'?'Tương phản ≤ 10%':'Xanh đen')+' · '+this.reading(e);
    if(tool==='thermometer' && this.baseline!==undefined && this.extreme!==undefined)
      return 'Nước '+this.baseline.toFixed(2)+' °C · ΔT cực trị '+(this.extreme-this.baseline).toFixed(2)+' °C';
    if(tool==='bath') return 'Nhiệt độ mẫu '+this.reading(e);
    if(tool==='macro') {
      const product=e.program.chemistry.species.find(s=>s.role==='product' && s.phase==='s')?.formula;
      const mass=e.sample.contents.filter(c=>c.formula===product && c.phase==='s').reduce((n,c)=>n+c.mass_g,0);
      return (product??'Kim loại')+' rắn '+(mass*1000).toFixed(2)+' mg';
    }
    return this.reading(e);
  }
}
