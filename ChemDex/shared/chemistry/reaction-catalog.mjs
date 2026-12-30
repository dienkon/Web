import { atomBalance, equationKey, formatEquation, gcd, normalizeFormula, parseFormula } from './formula.mjs';
import { ionicBalance, netIonicEquation } from './ionic.mjs';
import { chemicalConstraintErrors } from './chemical-constraints.mjs';
import { reactionGuideErrors } from './reaction-guide.mjs';

export function validateCatalog(catalog) {
  const errors=[],ids=new Set(),equations=new Set(),registry=new Map((catalog.species??[]).map(s=>[s.formula,s]));
  if(catalog.schema!=='chemdex.catalog/2')errors.push('Unsupported catalog schema');
  if(catalog.count!==catalog.entries?.length)errors.push('Catalog count does not match entries');
  for(const species of registry.values()) if(species.ions){
    try {
      if(species.ions.some(part=>!Number.isSafeInteger(part.count)||part.count<1||!Number.isSafeInteger(part.charge)||part.charge===0))errors.push(`Invalid ionic charge/count: ${species.formula}`);
      const parts=species.ions.map(part=>({formula:part.formula,coefficient:part.count}));
      if(Object.keys(atomBalance([{formula:species.formula,coefficient:1}],parts)).length||species.ions.reduce((n,p)=>n+p.charge*p.count,0)!==0)errors.push(`Invalid ion composition: ${species.formula}`);
    }catch(error){errors.push(`Species ${species.formula}: ${error.message}`);}
  }
  for(const entry of catalog.entries??[])try{
    const fail=message=>errors.push(`${entry.id}: ${message}`);
    if(!entry.id||ids.has(entry.id))fail('Missing/duplicate ID');ids.add(entry.id);
    if(entry.variantOf||entry.cascade)fail('Padded variants and synthetic cascades are not reaction entries');
    if(!entry.reactants?.length||!entry.products?.length)throw new Error('Both sides are required');
    for(const side of [entry.reactants,entry.products]){
      const keys=new Set();
      for(const row of side){
        parseFormula(row.formula);
        if(normalizeFormula(row.formula)!==row.formula||!registry.has(row.formula))fail(`Unregistered/noncanonical formula ${row.formula}`);
        if(!Number.isSafeInteger(row.coefficient)||row.coefficient<1)fail('Invalid coefficient');
        if(!['s','l','g','aq'].includes(row.phase))fail('Invalid phase');
        if(keys.has(row.formula))fail('Duplicate species on one side');keys.add(row.formula);
      }
    }
    if(entry.reactants.some(r=>entry.products.some(p=>p.formula===r.formula)))fail('Uncancelled unchanged molecular species');
    if(Object.keys(atomBalance(entry.reactants,entry.products)).length)fail('Atoms are not conserved');
    if([...entry.reactants,...entry.products].reduce((n,r)=>gcd(n,r.coefficient),0)!==1)fail('Coefficients are not primitive');
    const key=equationKey(entry.reactants,entry.products);if(equations.has(key))fail('Duplicate molecular equation');equations.add(key);
    if(entry.equation!==formatEquation(entry.reactants,entry.products,entry.reversible))fail('Display equation disagrees with structured data');
    if(!entry.conditions?.description_vi?.trim()||!entry.explanation_vi?.trim())fail('Missing conditions or explanation');
    for (const error of reactionGuideErrors(entry)) fail(error);
    if (!catalog.sources?.['openstax-rates']?.url) fail('Missing kinetics explanation source');
    if(!entry.evidence?.sourceIds?.length||entry.evidence.sourceIds.some(id=>!catalog.sources?.[id]?.url?.startsWith('https://')))fail('Missing source references');
    if(entry.evidence?.scope!=='family'&&entry.evidence?.scope!=='specific')fail('Missing evidence scope');
    const ionic=netIonicEquation(entry,registry),balance=ionicBalance(ionic);
    if(!ionic.reactants.length||!ionic.products.length)fail('No net chemical change');
    if(Object.keys(balance.atoms).length||balance.charge!==0)fail('Ionic atoms or charge are not conserved');
    if(entry.ionic?.key!==ionic.key||entry.netTransformation!==ionic.key)fail('Stored net ionic equation disagrees with ion registry');
    for(const edge of entry.transfers??[]){
      if(!entry.reactants.some(r=>r.formula===edge.from)||!entry.products.some(p=>p.formula===edge.to)||edge.from===edge.to)fail('Broken chain transfer');
      if(!parseFormula(edge.from)[edge.carrier]||!parseFormula(edge.to)[edge.carrier])fail('Chain transfer does not carry the declared element');
      if(!edge.workup?.trim())fail('Missing chain separation/handling note');
    }
    if(entry.effects?.deltaH_kJ_per_mol!==null&&!entry.thermochemistrySource)fail('Unreferenced reaction heat');
    for(const error of chemicalConstraintErrors(entry))fail(error);
  }catch(error){errors.push(`${entry.id}: ${error.message}`);}
  const netTransformations=new Set((catalog.entries??[]).map(r=>r.netTransformation)).size;
  if(catalog.counts?.molecularReactions!==equations.size||catalog.counts?.netTransformations!==netTransformations)errors.push('Summary reaction/net ionic counts disagree with data');
  const families=Object.fromEntries([...new Set((catalog.entries??[]).map(r=>r.family))].map(f=>[f,catalog.entries.filter(r=>r.family===f).length]));
  if(Object.keys(families).length!==Object.keys(catalog.counts?.families??{}).length||Object.entries(families).some(([f,count])=>catalog.counts?.families?.[f]!==count))errors.push('Family count summary disagrees with data');
  return {valid:errors.length===0,errors,reactions:equations.size,netTransformations};
}

const fold=value=>String(value??'').toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const compactSearchText=value=>fold(normalizeFormula(value));
const searchTexts=new WeakMap();
const EXOTIC_ORGANIC_RE=/^(?:HCOOH|C[2-9]H\d+COOH|C6H5COOH|HClO[34]|HBr|HI|HF|.*NH2)$/;
const DIRECT_STARTER_SPECIES=new Set([
  'HCl','H2SO4','HNO3','H3PO4','HBr','HI','HF','H2S',
  'CO2','SO2','SO3','P2O5','Cl2','Br2','I2','NH3',
  'NaOH','KOH','Ca(OH)2','Ba(OH)2','H2','O2',
]);
const cost=entry=>
  entry.reactants.reduce((n,r)=>{
    let p=0;
    if(/Rb|Cs|Sr|Be|Tl/.test(r.formula))p+=5;
    else if(/Li|Cd|Pb|Cr|Ba/.test(r.formula))p+=3;
    if(EXOTIC_ORGANIC_RE.test(r.formula))p+=6;
    else if(/^\(NH4\)2CO3$|^(?:Na|K)2S$/.test(r.formula))p+=3;
    else if(/KOH|KCl|KBr|KI|K2CO3/.test(r.formula))p+=1;
    else if(/^(?:HNO3|NH3)$/.test(r.formula))p+=2;
    return n+p;
  },0)+
  (/đặc|rất cao|công nghiệp/.test(entry.conditions.description_vi)?4:0)+
  (entry.family==='neutralization'?0:1);

export function suggestClosestSpecies(index,raw,limit=4){
  const cleaned=normalizeFormula(String(raw??'').replace(/\s+/g,''));
  if(!cleaned)return [];
  const lower=cleaned.toLowerCase();
  const prefix=lower.slice(0,Math.min(2,lower.length));
  const list=index.catalog.species.map(s=>s.formula);
  const scored=[];
  for(const f of list){
    const fl=f.toLowerCase();
    if(fl===lower)scored.push([0,f.length,f]);
    else if(fl.startsWith(lower))scored.push([1,f.length,f]);
    else if(lower.length>=2&&fl.includes(lower))scored.push([2,f.length,f]);
    else if(prefix.length>=1&&fl.startsWith(prefix))scored.push([3,Math.abs(f.length-cleaned.length),f]);
  }
  scored.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2].localeCompare(b[2]));
  return scored.slice(0,limit).map(x=>x[2]);
}

export function createCatalogIndex(catalog){
  if(catalog.schema!=='chemdex.catalog/2')throw new Error('Unsupported catalog schema');
  const starters=new Map(),reverse=new Map(),alternatives=new Map();
  const byId=new Map(),byReactants=new Map(),outgoing=new Map(),speciesByFormula=new Map(catalog.species.map(s=>[s.formula,s])),formulas=new Set(catalog.species.map(s=>s.formula)),folded=new Map();
  for(const formula of formulas){const key=formula.toLowerCase();folded.set(key,[...(folded.get(key)??[]),formula]);}
  const aliases=new Map([['CH3CH2OH','C2H5OH'],['NaCH3COO','CH3COONa'],['KCH3COO','CH3COOK'],['NaHCOO','HCOONa'],['KHCOO','HCOOK']]);
  const parsedCache=new Map();
  const atomsOf=f=>{let a=parsedCache.get(f);if(!a){a=parseFormula(f);parsedCache.set(f,a);}return a;};
  const pushStarter=(from,edge)=>{
    const list=starters.get(from)??[];
    list.push(edge);
    starters.set(from,list);
  };
  for(const entry of catalog.entries){
    byId.set(entry.id,entry);const key=entry.reactants.map(r=>r.formula).sort().join('|');byReactants.set(key,[...(byReactants.get(key)??[]),entry]);
    const entryCost=cost(entry);
    // 1. Stoichiometric synthesis (2 reactants -> 1 product): genuine atomic contribution.
    if(entry.family==='synthesis' && entry.products.length===1 && entry.reactants.length===2){
      const to=entry.products[0].formula;
      const toAtoms=atomsOf(to);
      for(const {formula:from} of entry.reactants){
        if(from===to||entry.transfers.some(t=>t.from===from&&t.to===to))continue;
        const carrier=Object.keys(atomsOf(from)).find(el=>toAtoms[el]);
        if(!carrier)continue;
        pushStarter(from,{from,to,carrier,entry,reactionId:entry.id,cost:Math.max(0,entryCost-1),
          workup:'Xét sản phẩm tổng hợp trực tiếp theo điều kiện ghi trong phương trình.'});
      }
    }
    // 2. Water reacting directly with active metals/oxides/hydrides to form hydroxides or H2.
    if(entry.reactants.some(r=>r.formula==='H2O') && entry.reactants.length===2 && entry.family!=='hydrolysis' && entry.family!=='precipitation'){
      for(const {formula:to} of entry.products){
        if(to==='H2O'||entry.transfers.some(t=>t.from==='H2O'&&t.to===to))continue;
        const toAtoms=atomsOf(to);
        if(to.includes('OH') && toAtoms.O && toAtoms.H){
          pushStarter('H2O',{from:'H2O',to,carrier:'O',entry,reactionId:entry.id,cost:entryCost+2,
            workup:'Nước tham gia trực tiếp tạo dung dịch bazơ; tách sản phẩm khí/rắn kèm theo nếu có.'});
        }
      }
    }
    // 3. Characteristic non-H, non-O element transfer from common inorganic reagents (e.g. HCl -> NaCl, H2SO4 -> CuSO4).
    for(const {formula:from} of entry.reactants){
      if(!DIRECT_STARTER_SPECIES.has(from))continue;
      const fromElems=Object.keys(atomsOf(from)).filter(el=>el!=='H'&&el!=='O');
      if(!fromElems.length)continue;
      for(const {formula:to} of entry.products){
        if(from===to||entry.transfers.some(t=>t.from===from&&t.to===to))continue;
        const toAtoms=atomsOf(to);
        const carrier=fromElems.find(el=>toAtoms[el]);
        if(!carrier)continue;
        pushStarter(from,{from,to,carrier,entry,reactionId:entry.id,cost:entryCost+1,
          workup:`${from} cung cấp nguyên tố ${carrier} trực tiếp vào sản phẩm ${to}; tách khỏi sản phẩm phụ theo điều kiện phản ứng.`});
      }
    }
    for(const transfer of entry.transfers){
      const edge={...transfer,reactionId:entry.id,entry,cost:entryCost};
      const edges=outgoing.get(transfer.from)??[];
      edges.push(edge);
      outgoing.set(transfer.from,edges);
      const pairKey=`${transfer.from}->${transfer.to}`;
      const alts=alternatives.get(pairKey)??[];
      alts.push(edge);
      alternatives.set(pairKey,alts);
    }
  }
  // Keep up to 3 distinct lowest-cost starter reactions per (from, to) so alternative routes work cleanly.
  for(const [from,edges] of starters){
    const grouped=new Map();
    for(const edge of edges.sort((a,b)=>a.cost-b.cost||a.reactionId.localeCompare(b.reactionId))){
      const list=grouped.get(edge.to)??[];
      if(list.length<3 && !list.some(x=>x.reactionId===edge.reactionId)){
        list.push(edge);
        grouped.set(edge.to,list);
      }
    }
    starters.set(from,[...grouped.values()].flat());
  }
  for(const [pairKey,alts] of alternatives){
    alts.sort((a,b)=>a.cost-b.cost||a.reactionId.localeCompare(b.reactionId));
    alternatives.set(pairKey,alts.slice(0,4));
  }
  // Different soluble counterions can give the same transition. Retain a genuine
  // equation with common reagents instead of multiplying graph search branches.
  for(const [from,edges] of outgoing){const selected=new Map();for(const edge of edges.sort((a,b)=>a.cost-b.cost||a.reactionId.localeCompare(b.reactionId))){if(!selected.has(edge.to))selected.set(edge.to,edge);}outgoing.set(from,[...selected.values()]);}
  for(const [from,edges] of outgoing)for(const edge of edges){
    if(!reverse.has(edge.to))reverse.set(edge.to,[]);
    reverse.get(edge.to).push(from);
  }
  const resolve=value=>{const text=normalizeFormula(String(value??'').replace(/\s+/g,''));if(formulas.has(text))return text;if(aliases.has(text)&&formulas.has(aliases.get(text)))return aliases.get(text);const candidates=folded.get(text.toLowerCase())??[];return candidates.length===1?candidates[0]:null;};
  return {catalog,starters,alternatives,reverse,byId,byReactants,outgoing,speciesByFormula,resolve};
}

export function searchReactions(index,query='',{family='all',limit=100,offset=0}={}){
  const q=compactSearchText(query);
  const terms=String(query??'').split('+');
  const formulas=terms.map(index.resolve);
  let matchesQuery=()=>true;
  if(q && formulas.every(Boolean)){
    matchesQuery=formulas.length===1
      ? entry=>[...entry.reactants,...entry.products].some(row=>row.formula===formulas[0])
      : entry=>formulas.every(formula=>entry.reactants.some(row=>row.formula===formula));
  }else if(q){
    let texts=searchTexts.get(index);
    if(!texts){
      texts=new Map(index.catalog.entries.map(entry=>{
        const names=[...entry.reactants,...entry.products].flatMap(({formula})=>{
          const species=index.speciesByFormula.get(formula);
          return [species?.name_vi,...(species?.aliases??[])];
        });
        const searchable=[entry.equation,entry.title_vi,entry.topic_vi,entry.observation_vi,entry.conditions.description_vi,...names];
        return [entry.id,searchable.map(compactSearchText)];
      }));
      searchTexts.set(index,texts);
    }
    matchesQuery=entry=>texts.get(entry.id).some(value=>value.includes(q));
  }
  const matched=index.catalog.entries.filter(entry=>(family==='all'||entry.family===family)&&matchesQuery(entry));
  const start=Number.isFinite(offset)?Math.max(0,Math.trunc(offset)):0;
  const size=Number.isFinite(limit)?Math.max(1,Math.min(Math.trunc(limit),200)):100;
  return {total:matched.length,entries:matched.slice(start,start+size)};
}

const latexEscape=text=>String(text).replace(/[\\{}%#$&_]/g,s=>`\\${s}`);
const latexFormula=formula=>`\\mathrm{${formula.replace(/(\d+)/g,'_{$1}')}}`;
function arrowCondition(entry){
  if(entry.conditions.catalyst){
    const catalyst=latexFormula(entry.conditions.catalyst);
    return entry.conditions.activation==='heating'||entry.family==='esterification'||entry.family==='thermal'
      ? `${catalyst},\\;t^{\\circ}`
      : catalyst;
  }
  if(entry.conditions.activation==='light')return '\\text{ánh sáng}';
  if(entry.family==='thermal')return '\\Delta';
  if(entry.family==='precipitation')return entry.products.some(r=>r.formula==='Ag2O')?'\\text{dd kiềm}':'Q>K_{sp}';
  if(entry.family==='metal_acid')return `${latexFormula(entry.reactants.find(r=>['HCl','HBr','H2SO4'].includes(r.formula))?.formula??'HCl')}\\;\\text{loãng}`;
  if(['carbonate_acid','oxide_acid'].includes(entry.family))return '\\text{acid đủ}';
  if(entry.family==='neutralization')return '\\text{tỉ lệ thích hợp}';
  if(['ammonium_base','saponification'].includes(entry.family))return '\\text{kiềm, làm ấm}';
  if(entry.family==='esterification')return '\\text{acid, làm ấm}';
  if(entry.family==='combustion')return '\\text{mồi cháy, }O_2\\;\\text{dư}';
  return `\\text{${latexEscape('xem điều kiện')}}`;
}
export function reactionStep(index,edge){
  const entry=edge.entry??index.byId.get(edge.reactionId);
  const side=(rows,product)=>rows.map(r=>`${r.coefficient===1?'':r.coefficient}${latexFormula(r.formula)}${r.phase==='g'?(product?'\\uparrow':'\\,(g)'):r.phase==='s'?'\\,(s)':''}`).join(' + ');
  const left=side(entry.reactants,false),right=side(entry.products,true),arrow=entry.reversible?'\\rightleftharpoons':'\\rightarrow';
  const required=entry.reactants.filter(r=>r.formula!==edge.from).map(r=>r.formula);
  return {reactionId:entry.id,from:edge.from,to:edge.to,carrier:edge.carrier,equation:entry.equation,
    latex:`${left} ${arrow} ${right}`,latexWithCondition:`${left} ${entry.reversible?`\\overset{${arrowCondition(entry)}}{\\rightleftharpoons}`:`\\xrightarrow{${arrowCondition(entry)}}`} ${right}`,
    condition:entry.conditions.description_vi,explanation:`${entry.explanation_vi} ${required.length?`Chất bổ sung: ${required.join(', ')}. `:''}${edge.workup}`,
    workup:edge.workup,reagents:required,evidence:entry.evidence,sourceReferences:entry.evidence.sourceIds.map(id=>index.catalog.sources[id])};
}

export function analyzeChain(index,input){
  const items=Array.isArray(input)?input:String(input??'').trim().split(/\s*(?:->|=>|→|⇒|⟶)\s*/);
  if(items.length<2||items.length>13||items.some(item=>!String(item).trim()))return {status:'invalid',error:'Nhập từ 2 đến 13 chất, ngăn bằng -> hoặc →.',steps:[]};
  const substances=items.map(index.resolve);
  const unknown=items.filter((_,i)=>!substances[i]);
  if(unknown.length){
    const hints=unknown.map(u=>{const s=suggestClosestSpecies(index,u,3);return s.length?`${u} (gợi ý: ${s.join(', ')})`:u;});
    return {status:'not-found',unknown,error:`Chưa có danh tính rõ ràng trong kho: ${hints.join('; ')}. Kiểm tra công thức hoặc chọn chất gần nhất.`,steps:[]};
  }
  const edges=[];
  for(let i=0;i<substances.length-1;i++){
    const edge=index.outgoing.get(substances[i])?.find(edge=>edge.to===substances[i+1])
      || index.starters.get(substances[i])?.find(edge=>edge.to===substances[i+1]);
    if(!edge)return {status:'not-found',error:`Chưa có bước đã lập dữ liệu từ ${substances[i]} đến ${substances[i+1]}. Không tự ghép hai phản ứng không nối sản phẩm–chất tham gia.`,steps:[]};
    edges.push(edge);
  }
  return {status:'found',substances,steps:edges.map(edge=>reactionStep(index,edge)),requiresWorkup:true};
}

export function findChain(index,startInput,endInput,{minSteps=1,maxSteps=Math.min(10,Math.max(6,minSteps+2)),skip=0,maxVisited=40000,intermediate=''}={}){
  if(!Number.isInteger(minSteps)||minSteps<1||minSteps>8||!Number.isInteger(maxSteps)||maxSteps<minSteps||maxSteps>10)return {status:'invalid',error:'Số bước tối thiểu cần từ 1 đến 8; giới hạn tìm kiếm tối đa 10 bước.',steps:[]};
  const start=index.resolve(startInput),end=index.resolve(endInput);
  if(!start||!end)return {status:'not-found',error:'Chất đầu/cuối chưa có danh tính rõ ràng trong kho; chưa thể xác nhận chuỗi.',steps:[]};
  if(typeof intermediate==='string'&&intermediate.trim()){
    const mid=index.resolve(intermediate);
    if(!mid)return {status:'not-found',error:`Chất trung gian "${intermediate.trim()}" chưa có trong kho hiện tại.`,steps:[]};
    const firstMin=Math.max(1,Math.floor(minSteps/2));
    const left=findChain(index,start,mid,{minSteps:firstMin,maxSteps:Math.min(6,maxSteps-1),skip,maxVisited:Math.floor(maxVisited/2)});
    if(left.status!=='found')return left;
    const remMin=Math.max(1,minSteps-left.steps.length);
    const right=findChain(index,mid,end,{minSteps:remMin,maxSteps:Math.max(remMin,maxSteps-left.steps.length),skip:0,maxVisited:Math.floor(maxVisited/2)});
    if(right.status!=='found')return right;
    const combinedSteps=[...left.steps,...right.steps];
    const combinedSubs=[...left.substances,...right.substances.slice(1)];
    return {status:'found',visited:(left.visited??0)+(right.visited??0),substances:combinedSubs,steps:combinedSteps,requiresWorkup:true};
  }
  const reverse=index.reverse;
  const distances=new Map([[end,0]]),queue=[end];for(let p=0;p<queue.length;p++)for(const previous of reverse.get(queue[p])??[])if(!distances.has(previous)){distances.set(previous,distances.get(queue[p])+1);queue.push(previous);}
  const first=index.starters.get(start)??[];
  for(const edge of first)if(distances.has(edge.to))
    distances.set(start,Math.min(distances.get(start)??Infinity,distances.get(edge.to)+1));
  if(!distances.has(start))return {status:'not-found',error:'Chưa tìm thấy đường nối trong kho hiện tại; đây không phải bằng chứng các chất không thể chuyển hóa.',steps:[]};
  const shortestPossible=distances.get(start);
  let visited=0,answer=null,remainingSkip=skip;
  for(let targetDepth=minSteps;targetDepth<=maxSteps&&!answer&&visited<maxVisited;targetDepth++){
    const path=[],seenSpecies=new Set([start]),seenReactions=new Set();
    function visit(current){
      if(++visited>maxVisited)return false;
      if(path.length===targetDepth){if(current===end){if(remainingSkip>0){remainingSkip--;return false;}answer=[...path];return true;}return false;}
      if(!distances.has(current)||distances.get(current)>targetDepth-path.length)return false;
      const baseEdges=index.outgoing.get(current)??[];
      const merged=path.length===0?[...baseEdges,...first]:baseEdges;
      // When searching for alternative variants on a direct 1-step target, include alternative reactions for (current -> end).
      const extraAlts=(skip>0&&path.length+1===targetDepth)?(index.alternatives?.get(`${current}->${end}`)??[]).filter(e=>!merged.some(m=>m.reactionId===e.reactionId)):[];
      const edges=[...merged,...extraAlts].sort((a,b)=>(distances.get(a.to)??999)-(distances.get(b.to)??999)||a.cost-b.cost||a.to.localeCompare(b.to)||a.reactionId.localeCompare(b.reactionId));
      for(const edge of edges){
        if(seenReactions.has(edge.reactionId))continue;
        const final=path.length+1===targetDepth;
        if(edge.to===end&&!final)continue;
        if(!final&&start!==end&&edge.entry?.products?.some(p=>p.formula===end))continue;
        if(seenSpecies.has(edge.to)&&!(final&&edge.to===end&&start===end))continue;
        path.push(edge);seenSpecies.add(edge.to);seenReactions.add(edge.reactionId);
        if(visit(edge.to))return true;
        path.pop();seenReactions.delete(edge.reactionId);seenSpecies.delete(edge.to);
        if(visited>=maxVisited)break;
      }
      return false;
    }
    visit(start);
  }
  if(!answer){
    const shorterHint=shortestPossible&&shortestPossible<minSteps?shortestPossible:null;
    const msg=visited>=maxVisited
      ?'Đã đạt giới hạn tìm kiếm; thử giảm số bước hoặc bổ sung chất trung gian.'
      :shorterHint
        ?`Chưa có chuỗi dài tối thiểu ${minSteps} bước trong kho hiện tại, nhưng có chuỗi ${shorterHint} bước.`
        :'Chưa có chuỗi đáp ứng số bước trong giới hạn tìm kiếm; không tạo vòng lặp để đủ số bước.';
    return {status:visited>=maxVisited?'limit':'not-found',visited,shortestAvailableSteps:shorterHint,error:msg,steps:[]};
  }
  return {status:'found',visited,substances:[start,...answer.map(edge=>edge.to)],steps:answer.map(edge=>reactionStep(index,edge)),requiresWorkup:true};
}

export function solveCatalogRequest(index,body){
  let result;
  if(body?.action==='analyze')result=typeof body.chain==='string'&&body.chain.trim()?analyzeChain(index,body.chain):{status:'invalid',error:'Chuỗi phản ứng cần là một chuỗi ký tự không rỗng.',steps:[]};
  else if(body?.action==='generate')result=typeof body.start==='string'&&body.start.trim()&&typeof body.end==='string'&&body.end.trim()?findChain(index,body.start,body.end,{minSteps:Number(body.minSteps),skip:Number.isInteger(body.skip)?Math.min(9,Math.max(0,body.skip)):0,intermediate:typeof body.intermediate==='string'?body.intermediate:''}):{status:'invalid',error:'Chất đầu và chất cuối cần là công thức không rỗng.',steps:[]};
  else result={status:'invalid',error:'action phải là analyze hoặc generate.',steps:[]};
  return {...result,source:'catalog',catalogVersion:index.catalog.version,catalogCount:index.catalog.count,
    note:'Chuỗi là các phản ứng nối tiếp có thể cần tách, rửa, đổi môi trường hoặc nguồn năng lượng; không mặc định thực hiện trong cùng một bình.'};
}
