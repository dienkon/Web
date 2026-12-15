import type { AutoExperiment } from './AutoExperiment';
import type lines from './voiceLines.json';

type Line = keyof typeof lines;
type Cue = 'open' | 'contact' | 'reaction' | 'cool' | 'settle' | 'observe';
type Script = Partial<Record<Cue, Line>>;
const precipitate: Record<string, Line> = {
  AgCl:'agcl', AgBr:'agbr', AgI:'agi', PbI2:'yellow', 'Cu(OH)2':'blue', 'Fe(OH)3':'rust', 'Fe(OH)2':'green',
  'Al(OH)3':'gel', 'Zn(OH)2':'gel', 'Be(OH)2':'gel', 'Ni(OH)2':'mint', 'Mg(OH)2':'white', 'Co(OH)2':'cobalt',
  'KFe[Fe(CN)6]':'navy', 'Cu2[Fe(CN)6]':'brown', 'Cu2O':'red', 'Ag2CrO4':'red',
  'CuS':'black','PbS':'black','Ag2S':'black','FeS':'black','NiS':'black','CoS':'black','BiI3':'black',
  'CaCO3':'white','BaSO4':'white','BaCO3':'white','Ag2CO3':'lemon','BaCrO4':'lemon','SrCrO4':'lemon',
  PbCrO4:'lemon', 'MnCO3':'pink', 'CoC2O4':'pink', 'NiC2O4':'mint','FeC2O4':'lemon','CuC2O4':'pale', S:'sulfur',
};

export function commentary(e:AutoExperiment): Script {
  const {id,program}=e, {after}=program.visual;
  const solid=after.precipitate?.substance, gas=after.gasesOffgassed[0]?.species;
  if(id==='golden_rain')return {open:'rain',reaction:'yellow',cool:'cool',settle:'gold'};
  if(id==='fe_cl2_burn')return {open:'iron',reaction:'ironBurn',observe:'ironEnd'};
  if(id==='cuso4_hydration')return {open:'dry',contact:'wet',observe:'wetEnd'};
  if(id==='iodine_clock')return {open:'clock',observe:'clockEnd'};
  if(id==='i2_sublimation')return {open:'heat',reaction:'iodine'};
  if(id==='elephant_toothpaste_3d')return {open:'gas',reaction:'foam'};
  if(id==='luminol_chemiluminescence')return {open:'colour',reaction:'glow'};
  if(id.startsWith('chemical_garden'))return {open:'dissolve',reaction:'garden'};
  if(id.includes('tollens'))return {open:'metal',reaction:'mirror'};
  if(program.chemistry.representation==='emission'){
    const colors:Record<string,Line>={flame_na:'na',flame_k:'k',flame_li:'li',flame_sr:'sr',flame_ba:'ba',flame_cu:'cu',flame_ca:'ca'};
    return {open:'flame',reaction:colors[id]??'emission',observe:'emission'};
  }
  if(id==='nh4no3_dissolution')return {open:'dissolve',reaction:'nitrate'};
  if(id==='cuoh2_decomp')return {open:'heat',reaction:'warmOxide'};
  if(id.endsWith('_naoh_excess'))return {open:'ppt',contact:'alkali'};
  if(id.endsWith('_combustion')||program.chemistry.conditions?.activation==='ignition')return {open:'burn',reaction:'light'};
  if(/phenolphthalein|methyl_orange|bromothymol/.test(id))return {open:'colour',contact:'indicator'};
  if(/fecl3_(3?kscn)/.test(id))return {open:'colour',contact:'redComplex'};
  if(/cuoh2_(complex|cold)|glycerol_cuoh2|cuso4_nh3/.test(id))return {open:'colour',reaction:'deepBlue'};
  if(/glucose_complex_alkaline|glucose_cuoh2_hot/.test(id))return {open:'heat',reaction:'red',settle:'fine'};
  if(/_dissolution|_dissolve|^(cuo|fe2o3|cuoh2|aloh3|feoh3|mgo)_hcl|^aloh3_naoh|^agcl_nh3|^agi_na2s2o3/.test(id))
    return {open:'dissolve',reaction:'dissolved'};
  if(/^(mg|al|zn|fe|cu)_(cuso4|agno3|cucl2|feso4|pbno32)$/.test(id))return {open:'metal',contact:'deposit'};
  if(id==='thiosulfate_acid_clock')return {open:'pptClear',reaction:'sulfur'};
  if(/_decomp|_heat$|volcano|carbon_snake/.test(id))return {open:'heat',reaction:'compare'};
  if(solid && !['Cu','Ag','C','Cr2O3','CuO','MnO2','H2SiO3','Ca(OH)2'].includes(solid)){
    const line=precipitate[solid]??'white';
    return {open:e.hasGasSupply?'introGas':line==='white'?'pptClear':'ppt',contact:line,settle:'settle2'};
  }
  if(/cu_hno3_conc/.test(id))return {open:'fume',contact:'no2'};
  if(gas==='NO')return {open:'fume',contact:'no'};
  if(['SO2','HCl','H2S','Cl2','SiF4','NH3'].includes(gas))return {open:'fume',reaction:'compare'};
  if(gas==='CO2' && /co3|carbonate/.test(id))return {open:'gas',contact:'co2'};
  if(gas==='H2' && /^(zn|al|fe|mg)_/.test(id))return {open:'gas',contact:'hydrogen'};
  if(gas==='O2')return {open:'gas',contact:'oxy'};
  if(gas && program.chemistry.species.some(s=>s.role==='reactant'&&s.phase==='aq'))
    return {open:'gas',contact:'bubbles'};
  if(/kmno4|na2s2o3_i2|br2_na2so3|so2_br2|eth(yne|ene)_bromine|glucose_br2|fescn3_naf/.test(id))return {open:'colour',contact:'fade'};
  if(/cocl2_hcl|niso4_nh3/.test(id))return {open:'colour',reaction:'complex'};
  if(/^(hcl|h2so4|hno3|ch3cooh|h3po4)_(naoh|koh|caoh2|nh3)$/.test(id))return {open:'clear',contact:'neutral'};
  if(/dilution|water_into|slaking|cao_water/.test(id))return {open:'clear',reaction:'thermo'};
  if(/acetate|hydrolysis|glycine|methylamine|phenol_naoh|ethene_water|ethene_hydrogen/.test(id))return {open:'organic',reaction:'less'};
  return {open:'colour',reaction:'compare'};
}

const sampleRate=48000, samplesPerFrame=sampleRate/30;
export async function prepareCommentary(e:AutoExperiment, signal:AbortSignal) {
  const plan=commentary(e);
  const decoder=new OfflineAudioContext(1,1,sampleRate);
  const clips=new Map<Cue, Float32Array>();
  await Promise.all((Object.keys(plan) as Cue[]).map(async cue=>{
    const response=await fetch(import.meta.env.BASE_URL+'auto-voice/'+plan[cue]+'.mp3',{signal});
    if(!response.ok)throw Error('Không tải được lời bình tiếng Việt.');
    const buffer=await decoder.decodeAudioData(await response.arrayBuffer());
    clips.set(cue,buffer.getChannelData(0));
  }));
  let next=Math.round(.35*sampleRate), written=0;
  const scheduled:{start:number; pcm:Float32Array}[]=[];
  function play(cue:Cue,now:number){
    const pcm=clips.get(cue);
    if(!pcm)return;
    const start=Math.max(now,next);
    scheduled.push({start,pcm});
    clips.delete(cue);
    next=start+pcm.length+Math.round(.45*sampleRate);
  }
  return {
    cue(frame:number) {
      const now=frame*samplesPerFrame;
      play('open',now);
      if(e.progress>.0001||['react','settle','observe','complete'].includes(e.phase))play('contact',now);
      if(['react','settle','observe','complete'].includes(e.phase))play('reaction',now);
      if(e.phase==='cool')play('cool',now);
      if(e.phase==='settle'||(e.protocol && e.phase==='observe'))play('settle',now);
      if(e.phase==='observe'||e.phase==='complete')play('observe',now);
    },
    finished(frames:number) { return frames*samplesPerFrame>=next; },
    // Interleave half-second blocks with the video so the MP4 muxer can
    // apply backpressure. Copy into mono PCM at the real output clock.
    block(frames:number, flush:boolean) {
      const end=frames*samplesPerFrame;
      if(end===written || (!flush && end-written<sampleRate/2))return;
      const buffer=new AudioBuffer({sampleRate,numberOfChannels:1,length:end-written});
      const dst=buffer.getChannelData(0);
      for(const {pcm,start} of scheduled) {
        const a=Math.max(start,written), b=Math.min(start+pcm.length,end);
        if(b>a)dst.set(pcm.subarray(a-start,b-start),a-written);
      }
      written=end;
      return buffer;
    },
  };
}
