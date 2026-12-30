import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gcd, balanceEquation, equationKey, formatEquation, parseFormula } from '../shared/chemistry/formula.mjs';
import { curatedReactions } from '../shared/chemistry/curated-reactions.mjs';
import { netIonicEquation } from '../shared/chemistry/ionic.mjs';
import { validateCatalog } from '../shared/chemistry/reaction-catalog.mjs';
import { precipitates as reviewedSolids } from '../shared/chemistry/precipitates.mjs';
import { reactionGuide } from '../shared/chemistry/reaction-guide.mjs';
import { appendExpandedReactionFamilies } from './reaction-catalog-expansion.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sources = JSON.parse(fs.readFileSync(path.join(root, 'shared/chemistry/catalog-sources.json'), 'utf8'));
const cations = [['Li',1],['Na',1],['K',1],['NH4',1],['Mg',2],['Ca',2],['Sr',2],['Ba',2],['Mn',2],['Fe',2],['Co',2],['Ni',2],['Cu',2],['Zn',2],['Cd',2],['Pb',2],['Ag',1],['Fe',3],['Al',3],['Cr',3],['Sn',2]].map(([formula,charge])=>({formula,charge,key:`${formula}${charge}`}));
const anions = Object.fromEntries([['Cl',1],['Br',1],['I',1],['F',1],['NO3',1],['SO4',2],['CH3COO',1],['HCOO',1],['CO3',2],['HCO3',1],['OH',1],['S',2],['SO3',2],['C2O4',2],['PO4',3],['CrO4',2]].map(([formula,charge])=>[formula,{formula,charge}]));
const ion = key => cations.find(c=>c.key===key);
const cationNames={Li:'liti',Na:'natri',K:'kali',NH4:'amoni',Mg:'magie',Ca:'canxi',Sr:'stronti',Ba:'bari',Mn:'mangan',Fe:'sắt',Co:'coban',Ni:'niken',Cu:'đồng',Zn:'kẽm',Cd:'cadimi',Pb:'chì',Ag:'bạc',Al:'nhôm',Cr:'crom',Sn:'thiếc'};
const anionNames={Cl:'clorua',Br:'bromua',I:'iodua',F:'florua',NO3:'nitrat',SO4:'sunfat',CH3COO:'axetat',HCOO:'fomat',CO3:'cacbonat',HCO3:'hiđrocacbonat',OH:'hiđroxit',S:'sunfua',SO3:'sunfit',C2O4:'oxalat',PO4:'photphat',CrO4:'cromat'};
const group = (formula,count) => count===1?formula:`${/^[A-Z][a-z]?$/.test(formula)?formula:`(${formula})`}${count}`;
export function salt(c,anion){const a=anions[anion],g=gcd(c.charge,a.charge);if(c.charge===1&&['CH3COO','HCOO'].includes(anion)&&c.formula!=='NH4')return anion+c.formula;return group(c.formula,a.charge/g)+group(anion,c.charge/g);}
function soluble(c,a){
  if(['Na','K','NH4'].includes(c.formula))return true;
  if(a==='NO3')return true;
  if(['CH3COO','HCOO'].includes(a))return !['Fe3','Al3','Cr3'].includes(c.key);
  if(a==='SO4')return !['Ag1','Ca2','Ba2','Sr2','Pb2'].includes(c.key);
  if(['Cl','Br','I'].includes(a))return !['Ag1','Pb2'].includes(c.key)&&!(a==='I'&&['Fe3','Cu2'].includes(c.key));
  if(a==='OH')return ['Li','Na','K','Ba','Sr'].includes(c.formula);
  return false;
}
const speciesRegistry=new Map();
function register(formula,phase='aq',extra={}){parseFormula(formula);if(!speciesRegistry.has(formula))speciesRegistry.set(formula,{formula,defaultPhase:phase,...extra});else Object.assign(speciesRegistry.get(formula),extra);return formula;}
function registerSalt(c,a,phase){const g=gcd(c.charge,anions[a].charge);return register(salt(c,a),phase??(soluble(c,a)?'aq':'s'),{name_vi:`${cationNames[c.formula]??c.formula}${['Fe','Cu','Co','Ni','Mn','Cr','Pb','Sn'].includes(c.formula)?`(${['','I','II','III'][c.charge]})`:''} ${anionNames[a]??a}`,ions:[{formula:c.formula,charge:c.charge,count:anions[a].charge/g},{formula:a,charge:-anions[a].charge,count:c.charge/g}]});}
const topics={precipitation:'Kết tủa',neutralization:'Axit – bazơ',oxide_acid:'Oxit và axit',carbonate_acid:'Cacbonat và axit',sulfite_acid:'Sunfit và axit',sulfide_acid:'Sunfua và axit',ammonium_base:'Muối amoni và kiềm',metal_acid:'Kim loại và axit',displacement:'Kim loại đẩy kim loại',esterification:'Este hóa',saponification:'Thủy phân este trong kiềm',combustion:'Cháy hoàn toàn',synthesis:'Tổng hợp',thermal:'Nhiệt phân',redox:'Oxi hóa – khử',amphoteric:'Chất lưỡng tính',organic_conversion:'Chuyển hóa hữu cơ',catalytic_decomposition:'Phân hủy có xúc tác',complexation:'Tạo phức chất',halogen_redox:'Halogen & oxi hóa – khử',electrolysis:'Điện phân',hydrolysis:'Thủy phân'};

export function buildReactionCatalog(){
  topics.catalytic_decomposition='Phân hủy có xúc tác';
  speciesRegistry.clear();
  const rows=[],seen=new Set();
  function add({family,left,right,coeffs,phases={},condition,explanation,observation,transfers,net,sourceIds,reversible=false,evidence='family-rule',evidenceScope='family',caveats=[],conditions={},...extra}){
    const balanced=coeffs
      ? {reactants:left.map((formula,i)=>({formula,coefficient:coeffs[i]})),products:right.map((formula,i)=>({formula,coefficient:coeffs[left.length+i]}))}
      : balanceEquation(left,right);
    const key=equationKey(balanced.reactants,balanced.products);
    if(seen.has(key))return null;
    const attach=side=>side.map(row=>({...row,phase:phases[row.formula]??speciesRegistry.get(row.formula)?.defaultPhase??'s'}));
    const reactants=attach(balanced.reactants),products=attach(balanced.products);
    for(const row of [...reactants,...products])register(row.formula,row.phase);
    const id=`rx_${createHash('sha256').update(key).digest('hex').slice(0,16)}`;
    const hazardous=[...new Set([...reactants,...products].flatMap(row=>Object.keys(parseFormula(row.formula))))].filter(s=>['Pb','Cd','Cr','Ba','Hg','Tl','Be'].includes(s));
    const row={id,family,topic_vi:topics[family]??family,title_vi:`${topics[family]??family}: ${left.join(' + ')}`,equation:formatEquation(reactants,products,reversible),reactants,products,reversible,
      conditions:{description_vi:condition,...conditions},observation_vi:observation??'Hiện tượng phụ thuộc nồng độ, môi trường và trạng thái mẫu; không suy ra màu từ phương trình đơn thuần.',explanation_vi:explanation,
      evidence:{type:evidence,sourceIds:sourceIds??['openstax-reaction-types'],scope:evidenceScope},familySignature:net??key,transfers:transfers??[],
      effects:{gases:products.filter(r=>r.phase==='g').map(r=>r.formula),solids:products.filter(r=>r.phase==='s').map(r=>r.formula),deltaH_kJ_per_mol:null,color:null,calibrated:false},
      safety_vi:hazardous.length?`Có chất chứa ${hazardous.join(', ')}; dữ liệu học tập, cần quy trình và xử lý chất thải chuyên biệt khi thực nghiệm.`:'Dữ liệu học tập về phương trình và điều kiện; không thay thế quy trình thực hành.',caveats,runtime:'reference_only',...extra};
    if (row.family === 'precipitation' && reviewedSolids.some(p => row.effects.solids.includes(p.formula))) {
      row.evidence.sourceIds = [...new Set([...row.evidence.sourceIds, 'rsc-salt-tests'])];
    }
    if (!observation) row.observation_vi = reactionGuide(row).observations_vi.join(' ');
    rows.push(row);seen.add(key);return row;
  }
  const precursorAnions=['NO3','Cl','Br','SO4','CH3COO'];
  const precipitates=[['Ag1','Cl'],['Ag1','Br'],['Ag1','I'],['Ag1','CO3'],['Ag1','PO4'],['Ag1','CrO4'],['Pb2','Cl'],['Pb2','Br'],['Pb2','I'],['Pb2','SO4'],['Pb2','CO3'],['Pb2','OH'],['Pb2','C2O4'],['Pb2','PO4'],['Pb2','CrO4'],['Pb2','F'],['Ba2','SO4'],['Ba2','CO3'],['Ba2','C2O4'],['Ba2','PO4'],['Ba2','CrO4'],['Ba2','F'],['Sr2','SO4'],['Sr2','CO3'],['Sr2','C2O4'],['Sr2','PO4'],['Sr2','F'],['Ca2','CO3'],['Ca2','C2O4'],['Ca2','PO4'],['Ca2','F'],['Mg2','OH'],['Mg2','C2O4'],['Mg2','F'],['Mn2','CO3'],['Mn2','OH'],['Mn2','S'],['Mn2','C2O4'],['Fe2','CO3'],['Fe2','OH'],['Fe2','S'],['Fe2','C2O4'],['Fe3','OH'],['Co2','OH'],['Co2','S'],['Co2','C2O4'],['Ni2','OH'],['Ni2','S'],['Ni2','C2O4'],['Cu2','OH'],['Cu2','S'],['Cu2','C2O4'],['Zn2','OH'],['Zn2','S'],['Zn2','C2O4'],['Cd2','OH'],['Cd2','S'],['Cd2','CO3'],['Cd2','C2O4'],['Al3','OH'],['Cr3','OH']];
  for(const [cationKey,anion] of precipitates){
    const c=ion(cationKey),donors=['Na1','K1',...(['Cl','Br','I','SO4'].includes(anion)?['NH41']:[]),...(['Cl','Br','I','SO4','OH','F'].includes(anion)?['Li1']:[])];
    for(const precursor of precursorAnions)for(const donorKey of donors){
      const donor=ion(donorKey);if(!soluble(c,precursor)||precursor===anion||!soluble(donor,precursor))continue;
      const source=registerSalt(c,precursor,'aq'),reagent=registerSalt(donor,anion,'aq'),solid=registerSalt(c,anion,'s'),partner=registerSalt(donor,precursor,'aq');
      const amphoteric=anion==='OH'&&['Al3','Cr3','Zn2','Pb2'].includes(c.key),airSensitive=['Fe2','Mn2'].includes(c.key);
      add({family:'precipitation',left:[source,reagent],right:[solid,partner],condition:`Dung dịch nước; lượng ion đủ để Q > Ksp.${amphoteric?' Kiềm được thêm có kiểm soát, không dư mạnh.':''}${airSensitive?' Hạn chế O2 để giữ số oxi hóa đã viết.':''}${anion==='PO4'?' Kiểm soát pH để pha photphat chiếm ưu thế.':''}`,
        explanation:`Ion ${c.formula}(${c.charge}+) kết hợp với ${anion}(${anions[anion].charge}−) tạo pha ít tan; ion đối được giữ trong ${partner}.`,observation:`Có thể tạo kết tủa ${solid} khi quá bão hòa; độ đục và tốc độ lắng chưa được hiệu chuẩn.`,
        transfers:[{from:source,to:solid,carrier:c.formula,workup:'Tách và rửa kết tủa trước bước cần mẫu rắn riêng.'},...Object.keys(parseFormula(anion)).filter(element=>!['H','O'].includes(element)).map(carrier=>({from:reagent,to:solid,carrier,workup:'Tách và rửa kết tủa; cation mới đến từ chất bổ sung.'}))],net:`precipitate:${solid}`,sourceIds:['openstax-reaction-types','purdue-solubility','openstax-equilibria'],
        caveats:[...(amphoteric?['Kiềm dư có thể hòa tan pha lưỡng tính; phương trình không áp dụng cho mọi tỷ lệ.']:[]),...(['OH','PO4','C2O4'].includes(anion)?['Pha rắn dùng công thức quy ước không ghi nước hydrat; chưa xác định đa hình hoặc thành phần hydrat.']:[])]});
    }
  }
  register('H2O','l');register('CO2','g');
  for(const precursor of ['NO3','CH3COO'])for(const donorKey of ['Na1','K1','Li1']){
    const c=ion('Ag1'),d=ion(donorKey),source=registerSalt(c,precursor,'aq'),base=registerSalt(d,'OH','aq'),partner=registerSalt(d,precursor,'aq');register('Ag2O','s');
    add({family:'precipitation',left:[source,base],right:['Ag2O',partner,'H2O'],condition:'Dung dịch nước, không có NH3 hoặc ligand tạo phức mạnh.',explanation:'Ag(I) với kiềm tạo Ag2O và nước; không lưu AgOH như kết tủa bền.',observation:'Xuất hiện pha rắn Ag2O nâu.',transfers:[{from:source,to:'Ag2O',carrier:'Ag',workup:'Tách kết tủa và dung dịch mẹ.'}],net:'precipitate:Ag2O',sourceIds:['openstax-reaction-types','purdue-solubility']});
  }
  const acids=[['HCl','Cl',1],['HBr','Br',1],['HI','I',1],['HNO3','NO3',1],['H2SO4','SO4',2],['CH3COOH','CH3COO',1],['HCOOH','HCOO',1]];
  for(const [acid,a,acidH] of acids)for(const c of cations.filter(c=>!['NH4','Sn'].includes(c.formula))){
    if(a==='HCOO'&&['Ag1','Cu2','Fe3','Al3','Cr3'].includes(c.key))continue;
    if(a==='I'&&['Cu2','Fe3'].includes(c.key))continue;
    if(a==='NO3'&&c.key==='Fe2')continue;
    if(a==='SO4'&&['Pb2','Ba2','Sr2','Ca2','Ag1'].includes(c.key))continue;
    if(['Cl','Br','I'].includes(a)&&['Ag1','Pb2'].includes(c.key))continue;
    if(['CH3COO','HCOO'].includes(a)&&['Fe3','Al3','Cr3'].includes(c.key))continue;
    register(acid,'aq');const product=registerSalt(c,a,'aq');
    const hydroxide=salt(c,'OH'),oxide=group(c.formula,2/gcd(c.charge,2))+group('O',c.charge/gcd(c.charge,2));
    for(const [family,base] of [['neutralization',hydroxide],['oxide_acid',oxide]]){
      if(c.formula==='Ag'&&family==='neutralization')continue;
      if(c.key==='Cr3'&&family==='oxide_acid')continue; // Calcined Cr2O3 is refractory; no universal acid template.
      register(base,family==='neutralization'&&soluble(c,'OH')?'aq':'s');
      add({family,left:[base,acid],right:[product,'H2O'],condition:`Axit ${acid==='H2SO4'?'H2SO4 loãng':acid}; lượng axit đủ để trung hòa hoàn toàn.${family==='oxide_acid'||c.charge===3?' Có thể cần làm ấm; tốc độ tùy mẫu rắn.':''}`,
        explanation:'Axit tiêu thụ nhóm bazơ/oxit tạo muối và nước; hệ số theo đương lượng, không gán nhiệt chung cho mọi axit.',observation:'Rắn có thể tan dần hoặc pH thay đổi; màu tùy ion và nồng độ. Không có chỉ thị thì không tự xuất hiện màu hồng.',transfers:[{from:base,to:product,carrier:c.formula,workup:'Xử lý axit dư hoặc điều chỉnh môi trường theo bước tiếp theo.'}],net:`${family}:${base}:${acid}`,sourceIds:['openstax-reaction-types','openstax-acids'],caveats:acidH===2?['Phương trình là trung hòa hoàn toàn; acid dư có thể tạo muối acid.']:[]});
    }
  }
  for(const [acid,a] of acids){if(a==='HCOO')continue;const product=registerSalt(ion('NH41'),a,'aq');register('NH3','aq');register(acid,'aq');
    add({family:'neutralization',left:['NH3',acid],right:[product],condition:'Dung dịch nước; axit đủ để proton hóa NH3.',explanation:'NH3 nhận proton tạo NH4+; không thêm nước khi nước không phải sản phẩm ròng.',transfers:[{from:'NH3',to:product,carrier:'N',workup:'Giữ muối amoni trong dung dịch, tránh kiềm dư.'}],net:`protonation:NH3:${acid}`,sourceIds:['openstax-reaction-types','openstax-acids']});}
  for(const key of ['Li1','Na1','K1','Mg2','Ca2','Sr2','Ba2','Mn2','Fe2','Zn2','Cd2','Pb2','Ag1'])for(const [acid,a] of acids){
    const c=ion(key);if(a==='NO3'&&key==='Fe2')continue;if(a==='HCOO'&&['Ag1','Pb2'].includes(key))continue;if(!soluble(c,a))continue;
    const carbonate=registerSalt(c,'CO3',['Na','K'].includes(c.formula)?'aq':'s'),product=registerSalt(c,a,'aq');register(acid,'aq');
    add({family:'carbonate_acid',left:[carbonate,acid],right:[product,'CO2','H2O'],condition:'Axit đủ, CO2 thoát khỏi hệ; không có lớp muối ít tan chặn bề mặt.',explanation:'Proton chuyển carbonate thành CO2 và nước; giữ đủ ion đối trong muối sản phẩm.',observation:'Có bọt CO2 không màu tại vùng tiếp xúc.',transfers:[{from:carbonate,to:product,carrier:c.formula,workup:'Đợi khí thoát và xử lý acid dư.'}],net:`carbonate-acid:${carbonate}:${acid}`});
  }
  for(const key of ['Na1','K1'])for(const [acid,a] of acids){const c=ion(key),source=registerSalt(c,'HCO3','aq'),product=registerSalt(c,a,'aq');register(acid,'aq');
    add({family:'carbonate_acid',left:[source,acid],right:[product,'CO2','H2O'],condition:'Dung dịch nước; acid đủ và CO2 thoát ra.',explanation:'Mỗi ion bicarbonate tiêu thụ một proton, tạo một CO2.',observation:'Sủi bọt CO2 không màu.',transfers:[{from:source,to:product,carrier:c.formula,workup:'Khử khí, xử lý acid dư nếu cần.'}],net:`bicarbonate:${source}:${acid}`});}
  for(const [anion,gas,family,keys] of [['SO3','SO2','sulfite_acid',['Na1','K1','Ca2','Mg2','Ba2','Sr2']],['S','H2S','sulfide_acid',['Na1','K1','Fe2','Mn2']]])for(const key of keys)for(const [acid,a] of acids.filter(([x])=>['HCl','HBr','H2SO4'].includes(x))){
    const c=ion(key);if(!soluble(c,a))continue;const source=registerSalt(c,anion,['Na','K'].includes(c.formula)?'aq':'s'),product=registerSalt(c,a,'aq');register(gas,'g');register(acid,'aq');
    add({family,left:[source,acid],right:[product,gas,...(anion==='SO3'?['H2O']:[])],condition:'Axit không oxi hóa ở dạng loãng; khí độc yêu cầu hệ chuyên dụng, chỉ dùng làm mô tả học tập.',explanation:`Acid hóa ${anion} tạo ${gas}; không dùng cùng phương trình cho HNO3 hoặc H2SO4 đặc.`,observation:`Sinh khí ${gas}; không dùng mùi để nhận biết.`,transfers:[{from:source,to:product,carrier:c.formula,workup:'Phải tách và xử lý khí bằng quy trình chuyên biệt.'}],net:`${family}:${source}:${acid}`});
  }
  for(const a of ['Cl','Br','I','NO3','SO4','CH3COO'])for(const baseKey of ['Li1','Na1','K1','Ca2','Sr2','Ba2']){
    const c=ion(baseKey);if(!soluble(c,a))continue;const source=registerSalt(ion('NH41'),a,'aq'),base=registerSalt(c,'OH',c.formula==='Ca'?'s':'aq'),product=registerSalt(c,a,'aq');register('NH3','g');
    add({family:'ammonium_base',left:[source,base],right:[product,'NH3','H2O'],phases:{NH3:'g'},condition:'Kiềm đủ; làm ấm để NH3 thoát khỏi dung dịch; không dùng mùi nhận biết.',explanation:'NH4+ nhường proton cho OH−, tạo NH3 và nước.',observation:'NH3 không màu thoát ra khi làm ấm.',transfers:[{from:source,to:'NH3',carrier:'N',workup:'Chuyển khí bằng hệ chuyên dụng nếu bước sau cần NH3.'}],net:`ammonium-base:${source}:${base}`});
  }
  for(const key of ['Mg2','Al3','Zn2','Fe2','Ni2','Co2','Mn2','Cd2','Sn2'])for(const [acid,a] of acids.filter(([x])=>['HCl','HBr','H2SO4'].includes(x))){
    const c=ion(key),product=registerSalt(c,a,'aq');register(c.formula,'s');register('H2','g');register(acid,'aq');
    add({family:'metal_acid',left:[c.formula,acid],right:[product,'H2'],condition:`${acid} loãng, bề mặt kim loại hoạt động; tốc độ tùy kim loại, có thể cần làm ấm.`,explanation:'Kim loại khử H+ của axit không oxi hóa thành H2; không mở rộng sang Cu, Ag hoặc acid oxi hóa.',observation:'Kim loại tan và H2 không màu thoát ra khi phản ứng diễn ra.',transfers:[{from:c.formula,to:product,carrier:c.formula,workup:'Loại kim loại dư và acid dư theo bước sau.'}],net:`metal-acid:${c.formula}:${acid}`,sourceIds:['openstax-reaction-types','openstax-electrodes'],caveats:['Thế điện cực không xác định tốc độ; oxide/thụ động hóa có thể làm chậm.']});
  }
  const metals=[['Mg2',-2.37],['Al3',-1.66],['Mn2',-1.18],['Zn2',-0.76],['Fe2',-0.44],['Cd2',-0.40],['Co2',-0.28],['Ni2',-0.25],['Sn2',-0.14],['Pb2',-0.13],['Cu2',0.34],['Ag1',0.80]];
  for(let i=0;i<metals.length;i++)for(let j=i+1;j<metals.length;j++){
    const [sourceKey,es]=metals[i],[targetKey,et]=metals[j];if(et-es<0.12||['Pb2','Sn2'].includes(sourceKey)||['Sn2','Al3','Mn2'].includes(targetKey)||sourceKey==='Fe2'&&targetKey==='Ag1')continue;
    const c=ion(sourceKey),target=ion(targetKey);
    for(const a of ['NO3','SO4','Cl','CH3COO']){if(!soluble(target,a)||!soluble(c,a))continue;const sourceSalt=registerSalt(target,a,'aq'),product=registerSalt(c,a,'aq');register(c.formula,'s');register(target.formula,'s');
      add({family:'displacement',left:[c.formula,sourceSalt],right:[product,target.formula],phases:{[c.formula]:'s',[target.formula]:'s'},condition:'Dung dịch muối không acid hóa mạnh; bề mặt kim loại hoạt động, không có ligand chi phối; chiều thuận theo thế điện cực.',explanation:`Cặp ${c.formula}/${target.formula} có chênh lệch thế chuẩn thuận lợi; bảo toàn electron và ion đối.`,observation:`Có thể xuất hiện ${target.formula} bám trên kim loại; tốc độ/hình thái phụ thuộc bề mặt.`,transfers:[{from:c.formula,to:product,carrier:c.formula,workup:'Lọc tách kim loại tạo thành và kim loại dư.'},{from:sourceSalt,to:target.formula,carrier:target.formula,workup:'Tách và rửa kim loại thu được.'}],net:`displacement:${c.formula}:${target.formula}`,sourceIds:['openstax-electrodes'],caveats:['Chiều nhiệt động không bảo đảm tốc độ hoặc độ chọn lọc trong mọi điều kiện.']});
    }
  }
  // Additional balanced GDPT 2018 inorganic family generators:
  // 1) H3PO4 complete neutralizations with soluble hydroxides & NH3
  register('H3PO4','aq');
  for(const key of ['Li1','Na1','K1','Ca2','Ba2','Sr2']){
    const c=ion(key),base=registerSalt(c,'OH',soluble(c,'OH')?'aq':'s'),product=registerSalt(c,'PO4',soluble(c,'PO4')?'aq':'s');
    add({family:'neutralization',left:[base,'H3PO4'],right:[product,'H2O'],condition:'Dung dịch nước; tỉ lệ mol đủ trung hòa hoàn toàn 3 nấc proton của H3PO4.',explanation:'Axit photphoric phản ứng với bazơ theo tỉ lệ đương lượng tạo muối photphat trung hòa và nước.',transfers:[{from:base,to:product,carrier:c.formula,workup:'Kiểm soát pH và tách pha nếu muối ít tan.'}],net:`neutralization:${base}:H3PO4`,sourceIds:['openstax-acids']});
  }
  const nh4po4=registerSalt(ion('NH41'),'PO4','aq');
  add({family:'neutralization',left:['NH3','H3PO4'],right:[nh4po4],condition:'Dung dịch nước; NH3 đủ tỉ lệ 3:1 tạo muối amoni photphat.',explanation:'NH3 nhận proton của H3PO4 tạo (NH4)3PO4.',transfers:[{from:'NH3',to:nh4po4,carrier:'N',workup:'Giữ trong dung dịch hoặc kết tinh.'}],net:'protonation:NH3:H3PO4',sourceIds:['openstax-acids']});
  // 2) Causticization & carbonate-hydroxide exchange (Na2CO3/K2CO3 + Ca(OH)2/Ba(OH)2/Sr(OH)2)
  for(const alk of ['Na1','K1'])for(const earth of ['Ca2','Ba2','Sr2']){
    const ca=ion(alk),ce=ion(earth);
    const carb=registerSalt(ca,'CO3','aq'),base=registerSalt(ce,'OH',ce.formula==='Ca'?'s':'aq'),solid=registerSalt(ce,'CO3','s'),alkBase=registerSalt(ca,'OH','aq');
    add({family:'precipitation',left:[carb,base],right:[solid,alkBase],condition:'Dung dịch nước; Q > Ksp của muối cacbonat kim loại kiềm thổ.',explanation:`Trao đổi ion tạo kết tủa trắng ${solid} và dung dịch kiềm ${alkBase}.`,observation:`Xuất hiện kết tủa trắng ${solid}.`,transfers:[{from:carb,to:alkBase,carrier:ca.formula,workup:'Lọc tách kết tủa cacbonat.'},{from:base,to:solid,carrier:ce.formula,workup:'Rửa sạch kết tủa.'}],net:`precipitate:${solid}`,sourceIds:['openstax-carbonates','purdue-solubility']});
  }
  // 3) Bicarbonate neutralization with strong bases (NaHCO3/KHCO3 + NaOH/KOH/Ca(OH)2/Ba(OH)2)
  for(const alk of ['Na1','K1']){
    const c=ion(alk),bicarb=registerSalt(c,'HCO3','aq'),base=registerSalt(c,'OH','aq'),carb=registerSalt(c,'CO3','aq');
    add({family:'neutralization',left:[bicarb,base],right:[carb,'H2O'],condition:'Dung dịch nước; ion OH− trung hòa tính axit yếu của HCO3−.',explanation:'Ion HCO3− nhường proton cho OH− tạo ion CO3²− và nước.',transfers:[{from:bicarb,to:carb,carrier:c.formula,workup:'Điều chỉnh tỉ lệ kiềm.'}],net:`neutralization:${bicarb}:${base}`,sourceIds:['openstax-carbonates','openstax-acids']});
  }
  // 4) Soluble sulfite precipitations (BaSO3, CaSO3, SrSO3, PbSO3, Ag2SO3)
  for(const [cationKey,precursor] of [['Ba2','Cl'],['Ba2','NO3'],['Ca2','Cl'],['Ca2','NO3'],['Sr2','Cl'],['Sr2','NO3'],['Pb2','NO3'],['Ag1','NO3']]){
    const c=ion(cationKey);
    for(const donorKey of ['Na1','K1']){
      const d=ion(donorKey),src=registerSalt(c,precursor,'aq'),reag=registerSalt(d,'SO3','aq'),solid=registerSalt(c,'SO3','s'),part=registerSalt(d,precursor,'aq');
      add({family:'precipitation',left:[src,reag],right:[solid,part],condition:'Dung dịch nước trung tính hoặc kiềm nhẹ; Q > Ksp của muối sunfit ít tan.',explanation:`Ion ${c.formula}(${c.charge}+) kết hợp với SO3²− tạo kết tủa trắng ${solid}.`,observation:`Xuất hiện kết tủa trắng ${solid} (tan được trong axit loãng giải phóng SO2).`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc tách kết tủa, tránh axit hóa.'}],net:`precipitate:${solid}`,sourceIds:['openstax-sulfur','purdue-solubility']});
    }
  }
  // 5) Sulfide precipitations with Na2S / K2S for Ag2S, Hg/Pb/Cu/Cd/Zn/Fe/Co/Ni/Mn using soluble salts
  for(const precursor of ['NO3','CH3COO'])for(const donorKey of ['Na1','K1']){
    const c=ion('Ag1'),d=ion(donorKey),src=registerSalt(c,precursor,'aq'),reag=registerSalt(d,'S','aq'),solid=registerSalt(c,'S','s'),part=registerSalt(d,precursor,'aq');
    add({family:'precipitation',left:[src,reag],right:[solid,part],condition:'Dung dịch nước; Q > Ksp của bạc sunfua rất nhỏ.',explanation:'Ion Ag+ tạo kết tủa đen bền Ag2S với ion sunfua.',observation:'Xuất hiện kết tủa đen đậm Ag2S.',transfers:[{from:src,to:solid,carrier:'Ag',workup:'Tách kết tủa trong tủ hút.'}],net:'precipitate:Ag2S',sourceIds:['rsc-testing-ions','purdue-solubility']});
  }
  // 6) Basic carbonate/oxide reactions with HBr, HI, CH3COOH & H3PO4 already covered above; add H2SO4 + Ba/Sr/Ca/Pb hydroxides & carbonates where solid sulfate forms cleanly
  for(const key of ['Ca2','Ba2','Sr2','Pb2']){
    const c=ion(key),hydrox=registerSalt(c,'OH',soluble(c,'OH')?'aq':'s'),sulfate=registerSalt(c,'SO4','s');
    add({family:'neutralization',left:[hydrox,'H2SO4'],right:[sulfate,'H2O'],condition:'Dung dịch H2SO4 loãng; vừa trung hòa axit–bazơ vừa tạo pha rắn muối sunfat ít tan (Q > Ksp).',explanation:`Axit H2SO4 trung hòa ${hydrox} đồng thời kết tủa ${sulfate} trắng.`,observation:`Xuất hiện kết tủa trắng mịn ${sulfate} ngay khi tiếp xúc.`,transfers:[{from:hydrox,to:sulfate,carrier:c.formula,workup:'Lọc tách kết tủa sunfat.'}],net:`neutralization:${hydrox}:H2SO4`,sourceIds:['openstax-acids','purdue-solubility']});
  }
  // 7) Additional C1-C4 alcohol/acid/amine & organic conversions: formic/acetic/propionic acid + Na2CO3/K2CO3/NaHCO3/KHCO3
  for(const [acid,residue] of [['C2H5COOH','C2H5COO'],['C3H7COOH','C3H7COO']])for(const baseKey of ['Na1','K1','Li1']){
    const c=ion(baseKey),base=registerSalt(c,'OH','aq'),product=register(residue+c.formula,'aq',{ions:[{formula:c.formula,charge:1,count:1},{formula:residue,charge:-1,count:1}]});register(acid,'l');
    add({family:'neutralization',left:[acid,base],right:[product,'H2O'],phases:{[acid]:'l'},condition:'Dung dịch nước; axit cacboxylic trung hòa với kiềm mạnh.',explanation:'Nhóm –COOH nhường proton cho OH− tạo muối cacboxylat tan và nước.',transfers:[{from:acid,to:product,carrier:'C',workup:'Cô cạn hoặc điều chỉnh pH.'}],net:`neutralization:${acid}:${base}`,sourceIds:['openstax-acids']});
  }
  for(const [acid,residue] of [['C2H5COOH','C2H5COO'],['C3H7COOH','C3H7COO']])for(const alk of ['Na1','K1']){
    const c=ion(alk),bicarb=registerSalt(c,'HCO3','aq'),carb=registerSalt(c,'CO3','aq'),product=register(residue+c.formula,'aq',{ions:[{formula:c.formula,charge:1,count:1},{formula:residue,charge:-1,count:1}]});register(acid,'l');
    add({family:'carbonate_acid',left:[bicarb,acid],right:[product,'CO2','H2O'],phases:{[acid]:'l'},condition:'Dung dịch nước; axit cacboxylic mạnh hơn axit cacbonic nên đẩy khí CO2.',explanation:'Axit hữu cơ proton hóa ion HCO3− giải phóng CO2 và tạo muối cacboxylat.',observation:'Sủi bọt khí CO2 không màu.',transfers:[{from:acid,to:product,carrier:'C',workup:'Thoát hết khí CO2.'}],net:`bicarbonate:${bicarb}:${acid}`,sourceIds:['openstax-carbonates']});
    add({family:'carbonate_acid',left:[carb,acid],right:[product,'CO2','H2O'],phases:{[acid]:'l'},condition:'Dung dịch nước; lượng axit hữu cơ đủ đẩy hoàn toàn CO2.',explanation:'Axit hữu cơ tác dụng muối cacbonat tạo muối cacboxylat, CO2 và nước.',observation:'Sủi bọt khí CO2 không màu.',transfers:[{from:acid,to:product,carrier:'C',workup:'Thoát hết khí CO2.'}],net:`carbonate:${carb}:${acid}`,sourceIds:['openstax-carbonates']});
  }
  // 8) Alkaline-earth bicarbonates (Ca(HCO3)2, Mg(HCO3)2, Ba(HCO3)2) + acids (hard water acidolysis)
  for(const key of ['Ca2','Mg2','Ba2'])for(const [acid,a] of acids){
    const c=ion(key);if(!soluble(c,a))continue;
    const bicarb=registerSalt(c,'HCO3','aq'),product=registerSalt(c,a,'aq');register(acid,'aq');
    add({family:'carbonate_acid',left:[bicarb,acid],right:[product,'CO2','H2O'],condition:'Dung dịch nước; axit giải phóng khí CO2 từ muối hiđrocacbonat.',explanation:'Proton của axit chuyển HCO3− thành CO2 và H2O.',observation:'Sủi bọt khí CO2 không màu.',transfers:[{from:bicarb,to:product,carrier:c.formula,workup:'Thoát hết CO2 và xử lý axit dư.'}],net:`bicarbonate:${bicarb}:${acid}`,sourceIds:['openstax-carbonates']});
  }
  // 9) Aqueous NH3 hydroxide precipitations with trivalent & divalent metal salts (GDPT 2018)
  for(const [catKey,prec] of [['Al3','Cl'],['Al3','NO3'],['Al3','SO4'],['Fe3','Cl'],['Fe3','NO3'],['Fe3','SO4'],['Cr3','Cl'],['Cr3','NO3'],['Cr3','SO4'],['Mg2','Cl'],['Mg2','NO3'],['Mg2','SO4'],['Fe2','Cl'],['Fe2','SO4'],['Cu2','SO4'],['Cu2','Cl'],['Cu2','NO3'],['Zn2','SO4'],['Zn2','Cl'],['Zn2','NO3'],['Mn2','SO4'],['Ni2','SO4'],['Co2','Cl'],['Pb2','NO3']]){
    const c=ion(catKey),src=registerSalt(c,prec,'aq'),solid=registerSalt(c,'OH','s'),nh4Salt=registerSalt(ion('NH41'),prec,'aq');
    const complexNote=['Cu2','Zn2','Ni2'].includes(catKey)?' NH3 vừa đủ (dư NH3 tạo phức ammin tan).':' Không tan trong NH3 dư.';
    add({family:'precipitation',left:[src,'NH3','H2O'],right:[solid,nh4Salt],phases:{NH3:'aq',H2O:'l'},condition:`Dung dịch nước; Q > Ksp của hydroxide ít tan.${complexNote}`,explanation:`NH3 trong nước cung cấp OH− kết tủa ${solid} và tạo muối amoni ${nh4Salt}.`,observation:`Xuất hiện kết tủa ${solid}.`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc tách và rửa kết tủa hydroxide.'}],net:`nh3-precipitate:${solid}`,sourceIds:['colorado-complexes','rsc-testing-ions']});
  }
  // 10) Transition & alkaline-earth phosphate precipitations (Na3PO4, K3PO4, (NH4)3PO4)
  for(const catKey of ['Mg2','Fe2','Fe3','Al3','Cr3','Cu2','Zn2','Mn2','Ni2','Co2','Cd2']){
    const c=ion(catKey);
    for(const prec of ['NO3','Cl','SO4']){
      if(!soluble(c,prec))continue;
      for(const donorKey of ['Na1','K1']){
        const d=ion(donorKey),src=registerSalt(c,prec,'aq'),reag=registerSalt(d,'PO4','aq'),solid=registerSalt(c,'PO4','s'),part=registerSalt(d,prec,'aq');
        add({family:'precipitation',left:[src,reag],right:[solid,part],condition:'Dung dịch nước; Q > Ksp và kiểm soát pH để pha photphat chiếm ưu thế.',explanation:`Ion ${c.formula}(${c.charge}+) kết hợp PO4³− tạo kết tủa ${solid}.`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc rửa kết tủa photphat.'}],net:`precipitate:${solid}`,sourceIds:['purdue-solubility','rsc-testing-ions']});
      }
    }
  }
  // 11) Halide displacements by Cl2 and Br2 across soluble alkaline-earth & ammonium halides
  register('Cl2','g');register('Br2','aq');register('I2','s');
  for(const [catKey,anion,halOut] of [['Mg2','Br','Br2'],['Ca2','Br','Br2'],['Ba2','Br','Br2'],['NH41','Br','Br2'],['Zn2','Br','Br2'],['Mg2','I','I2'],['Ca2','I','I2'],['Ba2','I','I2'],['NH41','I','I2'],['Zn2','I','I2']]){
    const c=ion(catKey),src=registerSalt(c,anion,'aq'),clSalt=registerSalt(c,'Cl','aq');
    add({family:'halogen_redox',left:['Cl2',src],right:[clSalt,halOut],phases:{Cl2:'g',[halOut]:halOut==='I2'?'s':'aq'},condition:'Sục khí Cl2 vào dung dịch muối halide; Cl2 oxi hóa mạnh hơn đẩy halogen yếu hơn.',explanation:`Cl2 oxi hóa ${anion}− trong ${src} tạo ${halOut} và muối clorua ${clSalt}.`,observation:halOut==='Br2'?'Dung dịch chuyển vàng cam/nâu đỏ của Br2.':'Dung dịch chuyển nâu thẫm / tách tinh thể I2 tím đen.',transfers:[{from:src,to:halOut,carrier:anion,workup:'Chiết hoặc tách halogen sinh ra.'}],net:`halogen-displacement:Cl2:${anion}`,sourceIds:['openstax-halogens']});
    if(anion==='I'){
      const brSalt=registerSalt(c,'Br','aq');
      add({family:'halogen_redox',left:['Br2',src],right:[brSalt,'I2'],phases:{Br2:'aq',I2:'s'},condition:'Nhỏ nước brom vào dung dịch muối iodide; Br2 oxi hóa I− thành I2.',explanation:`Br2 oxi hóa I− trong ${src} tạo I2 và ${brSalt}.`,observation:'Dung dịch chuyển nâu thẫm / tách I2 (xanh tím đậm với hồ tinh bột).',transfers:[{from:src,to:'I2',carrier:'I',workup:'Tách I2 khỏi dung dịch.'}],net:'halogen-displacement:Br2:I',sourceIds:['openstax-halogens']});
    }
  }
  // 12) Acid salt NaHSO4 / KHSO4 reactions (strong monoprotic acid behavior in aqueous solution)
  for(const alk of ['Na1','K1']){
    const ca=ion(alk),bisulfate=register(alk==='Na1'?'NaHSO4':'KHSO4','aq',{ions:[{formula:ca.formula,charge:1,count:1},{formula:'H',charge:1,count:1},{formula:'SO4',charge:-2,count:1}]}),sulfate=registerSalt(ca,'SO4','aq');
    const base=registerSalt(ca,'OH','aq'),carb=registerSalt(ca,'CO3','aq'),bicarb=registerSalt(ca,'HCO3','aq');
    add({family:'neutralization',left:[bisulfate,base],right:[sulfate,'H2O'],condition:'Dung dịch nước; ion HSO4− phân li mạnh tạo H+ trung hòa OH−.',explanation:'Muối axit NaHSO4/KHSO4 phản ứng với kiềm tương tự axit mạnh.',transfers:[{from:bisulfate,to:sulfate,carrier:'S',workup:'Cô cạn thu muối trung hòa.'}],net:`neutralization:${bisulfate}:${base}`,sourceIds:['openstax-acids']});
    add({family:'carbonate_acid',left:[bisulfate,carb],right:[sulfate,'CO2','H2O'],condition:'Dung dịch nước; HSO4− cung cấp H+ đẩy CO2 khỏi cacbonat.',explanation:'HSO4− proton hóa CO3²− tạo khí CO2 và muối sunfat.',observation:'Sủi bọt khí CO2 không màu.',transfers:[{from:bisulfate,to:sulfate,carrier:'S',workup:'Thoát khí CO2.'}],net:`carbonate-acid:${carb}:${bisulfate}`,sourceIds:['openstax-carbonates']});
    add({family:'carbonate_acid',left:[bisulfate,bicarb],right:[sulfate,'CO2','H2O'],condition:'Dung dịch nước; HSO4− proton hóa HCO3− giải phóng CO2.',explanation:'Muối hiđrosunfat đẩy khí CO2 khỏi muối hiđrocacbonat.',observation:'Sủi bọt khí CO2 không màu.',transfers:[{from:bisulfate,to:sulfate,carrier:'S',workup:'Thoát khí CO2.'}],net:`bicarbonate:${bicarb}:${bisulfate}`,sourceIds:['openstax-carbonates']});
    for(const baSalt of ['BaCl2','Ba(NO3)2']){
      const acidOut=baSalt==='BaCl2'?'HCl':'HNO3';
      const naOut=baSalt==='BaCl2'?registerSalt(ca,'Cl','aq'):registerSalt(ca,'NO3','aq');
      add({family:'precipitation',left:[bisulfate,baSalt],right:['BaSO4',naOut,acidOut],condition:'Dung dịch nước; Q > Ksp của BaSO4 ngay cả trong môi trường axit.',explanation:'Ion SO4²− từ HSO4− kết tủa BaSO4 trắng với Ba2+.',observation:'Xuất hiện kết tủa trắng mịn BaSO4.',transfers:[{from:bisulfate,to:'BaSO4',carrier:'S',workup:'Lọc rửa kết tủa BaSO4.'}],net:'precipitate:BaSO4',sourceIds:['purdue-solubility','rsc-testing-ions']});
    }
    for(const mKey of ['Mg2','Zn2','Fe2']){
      const cm=ion(mKey),mSulfate=registerSalt(cm,'SO4','aq');
      add({family:'metal_acid',left:[cm.formula,bisulfate],right:[mSulfate,sulfate,'H2'],condition:'Dung dịch loãng muối hiđrosunfat tác dụng kim loại hoạt động.',explanation:`Ion H+ từ HSO4− bị kim loại ${cm.formula} khử thành khí H2.`,observation:'Kim loại tan dần kèm sủi bọt khí H2.',transfers:[{from:cm.formula,to:mSulfate,carrier:cm.formula,workup:'Tách kim loại dư.'}],net:`metal-acid:${cm.formula}:${bisulfate}`,sourceIds:['openstax-electrodes']});
    }
  }
  // 13) Aliphatic amines (CH3NH2, C2H5NH2) + common mineral & organic acids + FeCl3/AlCl3/CuSO4
  for(const [amine,cation] of [['CH3NH2','CH3NH3'],['C2H5NH2','C2H5NH3']]){
    register(amine,'aq');
    for(const [acid,a,hCount] of [['HCl','Cl',1],['HBr','Br',1],['HNO3','NO3',1],['H2SO4','SO4',2],['CH3COOH','CH3COO',1]]){
      const prod=hCount===2?`(${cation})2${a}`:(a==='CH3COO'?`CH3COO${cation}`:`${cation}${a}`);
      register(prod,'aq');
      add({family:'neutralization',left:[amine,acid],right:[prod],condition:'Dung dịch nước; amin bậc 1 nhận proton của axit tạo muối ankylamoni tan.',explanation:`Nhóm –NH2 của ${amine} có tính bazơ mạnh hơn NH3, nhận H+ tạo ${prod}.`,transfers:[{from:amine,to:prod,carrier:'N',workup:'Cô cạn nhẹ hoặc giữ trong dung dịch.'}],net:`protonation:${amine}:${acid}`,sourceIds:['openstax-amines']});
    }
    for(const [catKey,prec] of [['Fe3','Cl'],['Al3','Cl'],['Cu2','SO4']]){
      const c=ion(catKey),src=registerSalt(c,prec,'aq'),solid=registerSalt(c,'OH','s');
      const prod=prec==='SO4'?`(${cation})2SO4`:`${cation}Cl`;register(prod,'aq');
      add({family:'precipitation',left:[src,amine,'H2O'],right:[solid,prod],phases:{H2O:'l'},condition:'Dung dịch nước; amin tạo môi trường bazơ làm Q > Ksp của hydroxide kim loại.',explanation:`${amine} trong nước kết tủa ${solid} tương tự dung dịch NH3.`,observation:`Xuất hiện kết tủa ${solid}.`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc tách kết tủa.'}],net:`amine-precipitate:${solid}`,sourceIds:['openstax-amines','rsc-testing-ions']});
    }
  }
  // 14) Expanded Esterification & Saponification with valeric acid (C4H9COOH), benzoic acid (C6H5COOH)
  const extraAlcohols=[['CH3OH','CH3'],['C2H5OH','C2H5'],['CH3CH2CH2OH','C3H7'],['CH3CH2CH2CH2OH','C4H9']];
  for(const [acid,residue] of [['C4H9COOH','C4H9COO'],['C6H5COOH','C6H5COO']])for(const [alcohol,alkyl] of extraAlcohols){
    const ester=residue+alkyl;register(acid,'s');register(alcohol,'l');register(ester,'l');
    add({family:'esterification',left:[acid,alcohol],right:[ester,'H2O'],phases:{[acid]:acid==='C6H5COOH'?'s':'l',[alcohol]:'l',[ester]:'l'},reversible:true,condition:'Axit cacboxylic và alcohol mạch thẳng, xúc tác H2SO4 đặc, đun hồi lưu.',explanation:'Phản ứng este hóa thuận nghịch tạo este mùi thơm đặc trưng và nước.',transfers:[{from:acid,to:ester,carrier:'C',workup:'Chiết tách lớp este.'}],net:`esterification:${acid}:${alcohol}`,sourceIds:['openstax-organic']});
    for(const baseKey of ['Na1','K1']){
      const c=ion(baseKey),base=registerSalt(c,'OH','aq'),product=register(residue+c.formula,'aq',{ions:[{formula:c.formula,charge:1,count:1},{formula:residue,charge:-1,count:1}]});
      add({family:'saponification',left:[ester,base],right:[product,alcohol],phases:{[ester]:'l',[alcohol]:'aq'},condition:'Đun nóng este với dung dịch kiềm mạnh.',explanation:'Phản ứng xà phòng hóa một chiều tạo muối cacboxylat tan và alcohol.',transfers:[{from:ester,to:product,carrier:'C',workup:'Tách alcohol và cô cạn muối.'}],net:`saponification:${ester}:${base}`,sourceIds:['openstax-organic']});
    }
  }
  // 15) Complete (NH4)2CO3, (NH4)2S, (NH4)2C2O4, (NH4)2CrO4, Na2SO3, K2SO3 precipitations with divalent cations
  for(const [catKey,anion] of [['Ca2','CO3'],['Ba2','CO3'],['Sr2','CO3'],['Mg2','CO3'],['Pb2','CO3'],['Zn2','CO3'],['Mn2','CO3'],['Fe2','CO3'],['Ag1','CO3'],['Ca2','C2O4'],['Ba2','C2O4'],['Sr2','C2O4'],['Mg2','C2O4'],['Pb2','C2O4'],['Cu2','C2O4'],['Zn2','C2O4'],['Fe2','C2O4'],['Mn2','C2O4'],['Ag1','CrO4'],['Pb2','CrO4'],['Ba2','CrO4'],['Sr2','CrO4'],['Cu2','S'],['Pb2','S'],['Zn2','S'],['Fe2','S'],['Mn2','S'],['Ni2','S'],['Co2','S'],['Cd2','S'],['Ag1','S']]){
    const c=ion(catKey),d=ion('NH41');
    for(const prec of ['NO3','Cl','SO4']){
      if(!soluble(c,prec)||prec===anion||!soluble(d,prec))continue;
      const src=registerSalt(c,prec,'aq'),reag=registerSalt(d,anion,'aq'),solid=registerSalt(c,anion,'s'),part=registerSalt(d,prec,'aq');
      add({family:'precipitation',left:[src,reag],right:[solid,part],condition:`Dung dịch nước; Q > Ksp của ${solid} với thuốc thử muối amoni.`,explanation:`Ion ${c.formula}(${c.charge}+) kết hợp ${anion}(${anions[anion].charge}−) tạo kết tủa ${solid}.`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc rửa kết tủa.'}],net:`precipitate:${solid}`,sourceIds:['purdue-solubility','rsc-testing-ions']});
    }
  }
  // 16) Complete K2CrO4/Na2CrO4/Na2C2O4/K2C2O4/NaF/KF with additional soluble precursors (Br, I where valid)
  for(const [catKey,anion] of [['Ba2','SO4'],['Sr2','SO4'],['Pb2','SO4'],['Ag1','Cl'],['Ag1','Br'],['Ag1','I'],['Pb2','I'],['Ca2','CO3'],['Ba2','CO3'],['Cu2','OH'],['Fe3','OH'],['Al3','OH'],['Zn2','OH'],['Mg2','OH']]){
    const c=ion(catKey);
    for(const prec of ['I','HCOO']){
      if(!soluble(c,prec)||prec===anion)continue;
      for(const donorKey of ['Na1','K1']){
        const d=ion(donorKey);if(!soluble(d,prec))continue;
        const src=registerSalt(c,prec,'aq'),reag=registerSalt(d,anion,'aq'),solid=registerSalt(c,anion,'s'),part=registerSalt(d,prec,'aq');
        add({family:'precipitation',left:[src,reag],right:[solid,part],condition:`Dung dịch nước; Q > Ksp của pha rắn ${solid}.`,explanation:`Kết tủa ${solid} từ cặp ion tương ứng, giữ ion đối trong ${part}.`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc rửa kết tủa.'}],net:`precipitate:${solid}`,sourceIds:['purdue-solubility','openstax-equilibria']});
      }
    }
  }
  // 17) Complete H3PO4 + soluble/insoluble metal carbonates & oxides (CaO, MgO, BaO, ZnO, CuO, Na2CO3, K2CO3, CaCO3, MgCO3)
  for(const [base,catKey,fam] of [['CaO','Ca2','oxide_acid'],['MgO','Mg2','oxide_acid'],['BaO','Ba2','oxide_acid'],['ZnO','Zn2','oxide_acid'],['CuO','Cu2','oxide_acid'],['FeO','Fe2','oxide_acid'],['Fe2O3','Fe3','oxide_acid'],['Al2O3','Al3','oxide_acid']]){
    const c=ion(catKey),prod=registerSalt(c,'PO4',soluble(c,'PO4')?'aq':'s');register(base,'s');
    add({family:fam,left:[base,'H3PO4'],right:[prod,'H2O'],condition:'Dung dịch H3PO4, có thể làm ấm; tỉ lệ đương lượng tạo muối photphat trung hòa.',explanation:`Oxit ${base} phản ứng với axit photphoric tạo ${prod} và nước.`,transfers:[{from:base,to:prod,carrier:c.formula,workup:'Tách pha rắn nếu muối ít tan.'}],net:`oxide-acid:${base}:H3PO4`,sourceIds:['openstax-oxides','openstax-acids']});
  }
  for(const key of ['Li1','Na1','K1','Ca2','Mg2','Ba2','Zn2']){
    const c=ion(key),carb=registerSalt(c,'CO3',['Na','K'].includes(c.formula)?'aq':'s'),prod=registerSalt(c,'PO4',soluble(c,'PO4')?'aq':'s');
    add({family:'carbonate_acid',left:[carb,'H3PO4'],right:[prod,'CO2','H2O'],condition:'Dung dịch H3PO4 đủ đẩy CO2 khỏi cacbonat.',explanation:'Axit photphoric mạnh hơn axit cacbonic, giải phóng khí CO2 và tạo muối photphat.',observation:'Sủi bọt khí CO2 không màu.',transfers:[{from:carb,to:prod,carrier:c.formula,workup:'Thoát khí CO2.'}],net:`carbonate-acid:${carb}:H3PO4`,sourceIds:['openstax-carbonates']});
  }
  // 18) Alkaline-earth hydroxide + NaHCO3/KHCO3 causticization (1:1 & 2:1)
  for(const alk of ['Na1','K1'])for(const earth of ['Ca2','Ba2']){
    const ca=ion(alk),ce=ion(earth);
    const bicarb=registerSalt(ca,'HCO3','aq'),base=registerSalt(ce,'OH',ce.formula==='Ca'?'s':'aq'),solid=registerSalt(ce,'CO3','s'),alkBase=registerSalt(ca,'OH','aq'),alkCarb=registerSalt(ca,'CO3','aq');
    add({family:'precipitation',left:[bicarb,base],right:[solid,alkBase,'H2O'],condition:'Dung dịch nước, tỉ lệ mol 1:1 (dư kiềm thổ); Q > Ksp của cacbonat.',explanation:`OH− chuyển HCO3− thành CO3²− rồi kết tủa trắng ${solid} và tạo dung dịch kiềm ${alkBase}.`,observation:`Xuất hiện kết tủa trắng ${solid}.`,transfers:[{from:bicarb,to:solid,carrier:'C',workup:'Lọc tách kết tủa.'}],net:`precipitate:${solid}`,sourceIds:['openstax-carbonates']});
    add({family:'precipitation',left:[bicarb,base],right:[solid,alkCarb,'H2O'],condition:'Dung dịch nước, tỉ lệ mol 2:1 (dư muối hiđrocacbonat); Q > Ksp của cacbonat.',explanation:`Hai mol ${bicarb} trung hòa hết ${base} tạo kết tủa trắng ${solid} và muối ${alkCarb}.`,observation:`Xuất hiện kết tủa trắng ${solid}.`,transfers:[{from:bicarb,to:alkCarb,carrier:ca.formula,workup:'Lọc tách kết tủa.'}],net:`precipitate:${solid}:2to1`,sourceIds:['openstax-carbonates']});
  }
  // 19) Acid + salt precipitations (Ag+/Pb2+ with HCl/HBr/HI; Ba2+/Sr2+/Pb2+/Ca2+ with H2SO4; Cu2+/Pb2+/Ag+/Cd2+ with H2S; Ba2+/Ca2+/Pb2+/Ag+ with H3PO4/H2C2O4)
  for(const [catKey,prec] of [['Ag1','NO3'],['Ag1','CH3COO'],['Pb2','NO3'],['Pb2','CH3COO']]){
    const c=ion(catKey);
    for(const [acid,a] of [['HCl','Cl'],['HBr','Br'],['HI','I']]){
      const src=registerSalt(c,prec,'aq'),solid=registerSalt(c,a,'s'),acidOut=prec==='NO3'?'HNO3':'CH3COOH';register(acid,'aq');register(acidOut,'aq');
      add({family:'precipitation',left:[src,acid],right:[solid,acidOut],condition:`Dung dịch nước; Q > Ksp của muối halide ít tan ${solid} (bền trong axit loãng).`,explanation:`Ion ${c.formula}(${c.charge}+) kết hợp ion ${a}− của axit ${acid} tạo kết tủa ${solid}.`,observation:`Xuất hiện kết tủa ${solid}.`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc rửa kết tủa bằng nước cất.'}],net:`precipitate:${solid}`,sourceIds:['rsc-testing-ions','purdue-solubility']});
    }
  }
  for(const [catKey,prec] of [['Ba2','Cl'],['Ba2','Br'],['Ba2','NO3'],['Ba2','CH3COO'],['Sr2','Cl'],['Sr2','Br'],['Sr2','NO3'],['Pb2','NO3'],['Pb2','CH3COO'],['Ca2','Cl'],['Ca2','NO3']]){
    const c=ion(catKey),src=registerSalt(c,prec,'aq'),solid=registerSalt(c,'SO4','s'),acidOut=prec==='NO3'?'HNO3':prec==='CH3COO'?'CH3COOH':`H${prec}`;register(acidOut,'aq');
    add({family:'precipitation',left:[src,'H2SO4'],right:[solid,acidOut],condition:`Dung dịch nước; Q > Ksp của muối sunfat ít tan ${solid}.`,explanation:`Ion ${c.formula}(${c.charge}+) kết hợp SO4²− của H2SO4 tạo kết tủa trắng ${solid}.`,observation:`Xuất hiện kết tủa trắng ${solid}.`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc rửa kết tủa sunfat.'}],net:`precipitate:${solid}`,sourceIds:['rsc-testing-ions','purdue-solubility']});
  }
  // 20) Acidic oxides CO2 & SO2 + alkali/alkaline-earth hydroxides (1:2 neutral & 1:1 acid salts)
  for(const alk of ['Li1','Na1','K1']){
    const c=ion(alk),base=registerSalt(c,'OH','aq');
    for(const [ox,aNeut,aAcid] of [['CO2','CO3','HCO3'],['SO2','SO3','HSO3']]){
      register(ox,'g');
      const neut=registerSalt(c,aNeut,'aq');
      add({family:'synthesis',left:[ox,base],right:[neut,'H2O'],phases:{[ox]:'g',H2O:'l'},condition:`Hấp thụ khí ${ox} vào dung dịch ${base} dư theo tỉ lệ 1:2 tạo muối trung hòa.`,explanation:`Oxit axit ${ox} phản ứng với kiềm mạnh tạo muối ${neut} và nước.`,transfers:[{from:ox,to:neut,carrier:ox[0],workup:'Kiểm soát tỉ lệ mol OH− / oxit.'}],net:`acid-oxide:${ox}:${base}:neut`,sourceIds:['openstax-oxides']});
      if(aAcid==='HCO3'){
        const acidSalt=registerSalt(c,'HCO3','aq');
        add({family:'synthesis',left:[ox,base],right:[acidSalt],phases:{[ox]:'g'},condition:`Hấp thụ khí ${ox} dư vào dung dịch ${base} theo tỉ lệ 1:1 tạo muối axit.`,explanation:`Oxit axit ${ox} dư chuyển kiềm thành muối hiđrocacbonat ${acidSalt}.`,transfers:[{from:ox,to:acidSalt,carrier:'C',workup:'Giữ trong dung dịch, tránh đun sôi.'}],net:`acid-oxide:${ox}:${base}:acid`,sourceIds:['openstax-carbonates']});
      } else {
        const hso3=register(`${c.formula}HSO3`,'aq',{ions:[{formula:c.formula,charge:1,count:1},{formula:'HSO3',charge:-1,count:1}]});
        add({family:'synthesis',left:[ox,base],right:[hso3],phases:{[ox]:'g'},condition:`Hấp thụ khí SO2 dư vào dung dịch ${base} theo tỉ lệ 1:1 tạo muối hiđrosunfit.`,explanation:`SO2 dư phản ứng với ${base} tạo ${hso3}.`,transfers:[{from:ox,to:hso3,carrier:'S',workup:'Đậy kín tránh oxi hóa.'}],net:`acid-oxide:SO2:${base}:acid`,sourceIds:['openstax-sulfur']});
      }
    }
  }
  // 21) Oxalic acid H2C2O4 + hydroxides, carbonates, oxides & Ca/Ba/Sr/Pb/Cu/Zn/Fe(II) salts
  register('H2C2O4','aq');
  for(const key of ['Li1','Na1','K1','Ca2','Ba2','Sr2','Mg2','Cu2','Zn2']){
    const c=ion(key),base=registerSalt(c,'OH',soluble(c,'OH')?'aq':'s'),prod=registerSalt(c,'C2O4',soluble(c,'C2O4')?'aq':'s');
    add({family:'neutralization',left:[base,'H2C2O4'],right:[prod,'H2O'],condition:'Dung dịch nước; axit oxalic trung hòa bazơ tạo muối oxalat.',explanation:`Axit đicacboxylic H2C2O4 trung hòa ${base} tạo ${prod} và nước.`,transfers:[{from:base,to:prod,carrier:c.formula,workup:'Tách kết tủa oxalat nếu ít tan.'}],net:`neutralization:${base}:H2C2O4`,sourceIds:['openstax-acids']});
  }
  for(const [catKey,prec] of [['Ca2','Cl'],['Ca2','NO3'],['Ba2','Cl'],['Ba2','NO3'],['Sr2','Cl'],['Sr2','NO3'],['Pb2','NO3'],['Cu2','SO4'],['Zn2','SO4'],['Fe2','SO4']]){
    const c=ion(catKey),src=registerSalt(c,prec,'aq'),solid=registerSalt(c,'C2O4','s'),acidOut=prec==='NO3'?'HNO3':prec==='SO4'?'H2SO4':'HCl';
    add({family:'precipitation',left:[src,'H2C2O4'],right:[solid,acidOut],condition:`Dung dịch nước; Q > Ksp của muối oxalat ít tan ${solid}.`,explanation:`Axit oxalic kết tủa ion ${c.formula}(${c.charge}+) thành ${solid}.`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc rửa kết tủa oxalat.'}],net:`precipitate:${solid}`,sourceIds:['purdue-solubility','rsc-testing-ions']});
  }
  // 22) Metal displacements with bromide salts + organic acid/metal H2 releases (HCOOH, C2H5COOH)
  for(let i=0;i<metals.length;i++)for(let j=i+1;j<metals.length;j++){
    const [sourceKey,es]=metals[i],[targetKey,et]=metals[j];if(et-es<0.12||['Pb2','Sn2'].includes(sourceKey)||['Sn2','Al3','Mn2'].includes(targetKey)||sourceKey==='Fe2'&&targetKey==='Ag1')continue;
    const c=ion(sourceKey),target=ion(targetKey);
    if(!soluble(target,'Br')||!soluble(c,'Br'))continue;
    const sourceSalt=registerSalt(target,'Br','aq'),product=registerSalt(c,'Br','aq');register(c.formula,'s');register(target.formula,'s');
    add({family:'displacement',left:[c.formula,sourceSalt],right:[product,target.formula],phases:{[c.formula]:'s',[target.formula]:'s'},condition:'Dung dịch muối bromide không axit hóa mạnh; chiều thuận theo thế điện cực.',explanation:`Kim loại ${c.formula} khử ion ${target.formula}(${target.charge}+) trong ${sourceSalt} tạo ${target.formula} và ${product}.`,transfers:[{from:c.formula,to:product,carrier:c.formula,workup:'Lọc tách kim loại.'},{from:sourceSalt,to:target.formula,carrier:target.formula,workup:'Rửa sạch kim loại kết tủa.'}],net:`displacement:${c.formula}:${target.formula}`,sourceIds:['openstax-electrodes']});
  }
  for(const key of ['Mg2','Al3','Zn2','Fe2','Mn2'])for(const [acid,a] of [['HCOOH','HCOO'],['CH3COOH','CH3COO']]){
    const c=ion(key);if(!soluble(c,a))continue;
    const prod=registerSalt(c,a,'aq');register(c.formula,'s');register(acid,'aq');register('H2','g');
    add({family:'metal_acid',left:[c.formula,acid],right:[prod,'H2'],condition:`Dung dịch loãng axit hữu cơ ${acid}; kim loại hoạt động đẩy H2 chậm hơn axit vô cơ mạnh.`,explanation:`Kim loại ${c.formula} khử H+ của axit cacboxylic ${acid} giải phóng H2.`,observation:'Kim loại sủi bọt khí H2 nhẹ và tan dần.',transfers:[{from:c.formula,to:prod,carrier:c.formula,workup:'Tách kim loại dư.'}],net:`metal-acid:${c.formula}:${acid}`,sourceIds:['openstax-acids']});
  }
  // 23) Soluble sulfites & bisulfites (NaHSO3, KHSO3) with dilute nonoxidizing acids (HCl, HBr, H2SO4)
  for(const alk of ['Na1','K1']){
    const c=ion(alk),hso3=register(`${c.formula}HSO3`,'aq',{ions:[{formula:c.formula,charge:1,count:1},{formula:'HSO3',charge:-1,count:1}]});
    for(const [acid,a] of [['HCl','Cl'],['HBr','Br'],['H2SO4','SO4']]){
      const prod=registerSalt(c,a,'aq');
      add({family:'sulfite_acid',left:[hso3,acid],right:[prod,'SO2','H2O'],condition:'Dung dịch axit loãng không oxi hóa; giải phóng khí SO2 mùi hắc (tủ hút).',explanation:`Axit hóa ion HSO3− tạo khí SO2 và nước.`,observation:'Sủi bọt khí SO2 không màu, mùi hắc.',transfers:[{from:hso3,to:'SO2',carrier:'S',workup:'Thu khí SO2 trong tủ hút.'}],net:`sulfite-acid:${hso3}:${acid}`,sourceIds:['openstax-sulfur']});
    }
  }
  // 24) Hydrofluoric acid HF + soluble/alkali hydroxides, carbonates & Ca/Ba/Sr/Mg/Pb salts (insoluble fluorides)
  register('HF','aq');
  for(const key of ['Li1','Na1','K1','Ca2','Ba2','Sr2','Mg2','Pb2']){
    const c=ion(key),base=registerSalt(c,'OH',soluble(c,'OH')?'aq':'s'),prod=registerSalt(c,'F',soluble(c,'F')?'aq':'s');
    add({family:'neutralization',left:[base,'HF'],right:[prod,'H2O'],condition:'Dung dịch HF (dụng cụ nhựa PTFE/PE, không dùng thủy tinh); trung hòa bazơ.',explanation:`Axit yếu HF trung hòa ${base} tạo muối florua ${prod} và nước.`,transfers:[{from:base,to:prod,carrier:c.formula,workup:'Thao tác trong bình nhựa chống ăn mòn HF.'}],net:`neutralization:${base}:HF`,sourceIds:['openstax-halogens','openstax-acids']});
  }
  for(const [catKey,prec] of [['Ca2','Cl'],['Ca2','NO3'],['Ba2','Cl'],['Ba2','NO3'],['Sr2','Cl'],['Sr2','NO3'],['Mg2','Cl'],['Mg2','NO3'],['Mg2','SO4'],['Pb2','NO3']]){
    const c=ion(catKey);
    for(const donorKey of ['Na1','K1','NH41']){
      const d=ion(donorKey);if(!soluble(d,prec))continue;
      const src=registerSalt(c,prec,'aq'),reag=registerSalt(d,'F','aq'),solid=registerSalt(c,'F','s'),part=registerSalt(d,prec,'aq');
      add({family:'precipitation',left:[src,reag],right:[solid,part],condition:`Dung dịch nước; Q > Ksp của muối florua ít tan ${solid}.`,explanation:`Ion ${c.formula}(${c.charge}+) kết hợp F− tạo kết tủa trắng ${solid}.`,transfers:[{from:src,to:solid,carrier:c.formula,workup:'Lọc rửa kết tủa florua.'}],net:`precipitate:${solid}`,sourceIds:['purdue-solubility','openstax-halogens']});
    }
  }
  const organicAcids=[['HCOOH','HCOO'],['CH3COOH','CH3COO'],['C2H5COOH','C2H5COO'],['C3H7COOH','C3H7COO']];
  const alcohols=[['CH3OH','CH3'],['C2H5OH','C2H5'],['CH3CH2CH2OH','C3H7'],['CH3CH2CH2CH2OH','C4H9']];
  for(const [acid,residue] of organicAcids)for(const [alcohol,alkyl] of alcohols){const ester=residue+alkyl;register(acid,'l');register(alcohol,'l');register(ester,'l');
    add({family:'esterification',left:[acid,alcohol],right:[ester,'H2O'],phases:{[acid]:'l',[alcohol]:'l',[ester]:'l'},reversible:true,condition:'Alcohol và acid mạch thẳng đã chỉ rõ; xúc tác acid, làm ấm; cân bằng, tách nước hoặc dùng chất dư để tăng chuyển hóa.',explanation:'Nhóm carboxyl và alcohol tạo este; phương trình cân bằng không khẳng định chuyển hóa 100%.',transfers:[{from:acid,to:ester,carrier:'C',workup:'Tách este khỏi acid, alcohol và nước.'}],net:`esterification:${acid}:${alcohol}`,sourceIds:['openstax-organic'],caveats:['Nhóm alkyl chỉ mạch thẳng; không bao gồm đồng phân nhánh.']});
    for(const baseKey of ['Na1','K1','Li1']){const c=ion(baseKey),base=registerSalt(c,'OH','aq'),product=register(residue+c.formula,'aq',{ions:[{formula:c.formula,charge:1,count:1},{formula:residue,charge:-1,count:1}]});
      add({family:'saponification',left:[ester,base],right:[product,alcohol],phases:{[ester]:'l',[alcohol]:'aq'},condition:'Dung dịch kiềm; làm ấm, khuấy và đủ thời gian tiếp xúc hai pha.',explanation:'Thủy phân este trong kiềm tạo carboxylat và alcohol; không sinh CO2.',transfers:[{from:ester,to:product,carrier:'C',workup:'Tách alcohol và xử lý kiềm dư.'},{from:ester,to:alcohol,carrier:'C',workup:'Tách alcohol khỏi dung dịch muối; không phải theo dõi đồng vị carbon.'}],net:`saponification:${ester}:${base}`,sourceIds:['openstax-organic']});
    }
  }
  const fuels=['CH4','C2H6','C3H8','C4H10','C5H12','C6H14','C7H16','C8H18','C2H4','C3H6','C4H8','C5H10','C6H12','C7H14','C8H16','C2H2','C3H4','C4H6','C5H8','C6H6','C7H8',...alcohols.map(a=>a[0]),...organicAcids.map(a=>a[0])];
  for(const fuel of fuels){const phase=alcohols.some(a=>a[0]===fuel)||organicAcids.some(a=>a[0]===fuel)?'l':parseFormula(fuel).C<=4?'g':'l';register(fuel,phase);register('O2','g');
    add({family:'combustion',left:[fuel,'O2'],right:['CO2','H2O'],phases:{[fuel]:phase,O2:'g',CO2:'g',H2O:'g'},condition:'Mồi cháy, O2 dư; cháy hoàn toàn. Hydrocarbon dùng chất đại diện mạch thẳng (riêng C6H6: benzen, C7H8: toluen); không suy phản ứng chọn lọc từ công thức phân tử.',explanation:'Carbon thành CO2, hydrogen thành H2O; thiếu O2 có thể tạo CO hoặc muội nên phương trình này không mô tả đủ.',transfers:[{from:fuel,to:'CO2',carrier:'C',workup:'Thu và tách khí nếu bước sau dùng CO2.'}],net:`combustion:${fuel}`,sourceIds:['openstax-combustion'],caveats:['Với alkene/alkyne, chất đại diện là mạch thẳng có liên kết bội ở đầu mạch; không gộp dữ liệu nhiệt hoặc pha của mọi đồng phân.']});
  }
  for(const authored of curatedReactions)add({...authored,evidence:'established-transformation',sourceIds:authored.sourceIds?.[0]==='openstax-reaction-types'&&authored.family==='thermal'?['openstax-oxides']:authored.sourceIds});
  appendExpandedReactionFamilies({ add, register });
  for(const [acid,a,count] of acids.filter(([formula])=>['HCl','HBr','HI','HNO3','H2SO4'].includes(formula)))register(acid,'aq',{ions:[{formula:'H',charge:1,count},{formula:a,charge:-anions[a].charge,count:1}]});
  for(const row of rows){row.ionic=netIonicEquation(row,speciesRegistry);row.netTransformation=row.ionic.key;}
  rows.sort((a,b)=>a.family.localeCompare(b.family)||a.equation.localeCompare(b.equation));
  return {schema:'chemdex.catalog/2',version:2,reviewedOn:'2026-12-16',observationGuideVersion:1,count:rows.length,counts:{molecularReactions:rows.length,netTransformations:new Set(rows.map(r=>r.netTransformation)).size,families:Object.fromEntries([...new Set(rows.map(r=>r.family))].sort().map(f=>[f,rows.filter(r=>r.family===f).length])),runtimePrograms:0},evidencePolicy:'Các phương trình được kiểm tra cấu trúc và cân bằng; family-rule ghi nguồn quy tắc họ phản ứng, chưa xác nhận thực nghiệm riêng từng mẫu. Phương trình khác ion đối đếm riêng ở molecularReactions, gộp ở netTransformations. Không có bản sao chỉ đổi màu/thời lượng.',sources,species:[...speciesRegistry.values()].sort((a,b)=>a.formula.localeCompare(b.formula)),entries:rows};
}
export function generateCatalogFile(destination){const result=buildReactionCatalog(),audit=validateCatalog(result);if(!audit.valid||result.count<=1000)throw new Error(`Catalog gate failed: ${JSON.stringify(audit.errors.slice(0,25))}; count=${result.count}`);const output=destination?path.resolve(destination):path.join(root,'shared/reaction-catalog.generated.json');fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result)+'\n');console.log(JSON.stringify({output,count:result.count,counts:result.counts},null,2));return result;}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))generateCatalogFile(process.argv[2]);
