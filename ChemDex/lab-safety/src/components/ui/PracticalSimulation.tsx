import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Point,PracticalWork} from '../../data/practicalWork';
import {useScenarioModal} from '../../scenarios/useScenarioModal';
import {practicalScore,type PracticalResult} from '../../core/simulation/PracticalEvaluation';
import {useStation,objectPositions,clamp,type HandPose} from './practical/StationState';
import {
  findActiveGameCanvas,
  hasGameMouse,
  requestLabPointerLock,
  wasPointerLockJustAcquired,
  clampMouseDelta,
  setControlMode,
} from '../../systems/input/pointerLockHelper';
import './station.css';

const WASTE_MISMATCH_REASONS: Record<string, string> = {
  domestic: 'Thùng giấy sạch chỉ nhận giấy lau không dính hóa chất.',
  chemical: 'Thùng rắn nhiễm hóa chất dành cho giấy thấm/găng dính hóa chất.',
  liquid: 'Can chất thải lỏng chỉ dùng cho dung dịch hóa chất lỏng theo nhãn.',
  sharps: 'Hộp vật sắc nhọn chống đâm thủng dành riêng cho kim tiêm, lưỡi dao, vật sắc.',
  glassBin: 'Hộp thủy tinh vỡ dành riêng cho mảnh cốc/ống nghiệm thủy tinh vỡ.',
};

function computeHandPose(visualId: string | undefined, held: string, stepMode: string | undefined): HandPose {
  if (visualId === 'instrument-wash' && stepMode === 'trace') return 'wash';
  if (visualId === 'equip-gloves' && (held === 'glove' || held === 'glove2')) return 'cuff';
  if (!held) return 'idle';
  if (['glove', 'glove2', 'mask', 'pin', 'gauze', 'label', 'shard', 'paper', 'absorbent', 'cap', 'bulb'].includes(held)) {
    return 'pinch';
  }
  return 'power';
}

export interface PracticalProgress {step:number; inspected:number[]; placed:string[]; mistakes:number; hints:number; revealed?:boolean; traceDistance?:number}
type Props={work:PracticalWork;onClose:()=>void;onComplete:(result?:PracticalResult)=>void;initialStep?:number;onStep?:(step:number)=>void;blockedReason?:string;mode?:'guided'|'independent';initialProgress?:PracticalProgress;onProgress?:(p:PracticalProgress)=>void};
const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function PracticalSimulation({work,onClose,onComplete,initialStep=0,onStep,blockedReason,mode='guided',initialProgress:save,onProgress}:Props){
 useScenarioModal(true,true);
 const [index,jump]=useState(clamp(save?.step??initialStep,0,work.steps.length));
 const [placed,place]=useState(save?.placed||[]),[inspected,inspect]=useState(save?.inspected||[]);
 const [hints,hint]=useState(save?.hints||0),[mistakes,mistake]=useState(save?.mistakes||0);
 const [revealed,reveal]=useState(save?.revealed||false),[message,feedback]=useState('');
 const [held,grab]=useState(''),[aim,move]=useState<Point>([450,350]);
 const [value,adjust]=useState(0),[turn,rotate]=useState(0),[checkpoint,mark]=useState(0);
 const [locked,lock]=useState(!!document.pointerLockElement);
 const [touch,touchMode]=useState(!hasGameMouse());
 const step=work.steps[index],done=!step,guide=mode==='guided'||revealed;
 const wash=work.visualId==='instrument-wash';
 const at=objectPositions(work,index,placed);
 const next=step?.placements?.find(i=>!placed.includes(i.object));
 const focus=step?.inspections?.find((_,i)=>!inspected.includes(i))?.object||next?.object||step?.object||'';
 const destination=step?.placements?.find(i=>i.object===held)?.target??step?.target;
 const target=step?.mode==='trace'?step.path?.[checkpoint]:held?destination:at[focus];
 const pointer=useRef<Point>(aim),hit=useRef(''),screen=useRef<Point>([innerWidth/2,innerHeight/2]);
 const finished=useRef(false),advancing=useRef(false),lastAngle=useRef<number|null>(null);
 const defer=useRef<number>(0);
 function reset(){window.clearTimeout(defer.current);advancing.current=false;grab('');adjust(0);rotate(0);mark(0);lastAngle.current=null;feedback('')}
 function clearStep(){reset();place([]);inspect([])}
 function advance(){
   if(advancing.current||done||blockedReason)return;
   clearStep();advancing.current=true;reveal(false);jump(index+1);onStep?.(index+1);
 }
 useLayoutEffect(()=>{advancing.current=false},[index]);
 function fail(text:string){feedback(text);mistake(n=>n+1)}
 function finish(){
   if(!done||finished.current||blockedReason)return;
   finished.current=true;
   onComplete({completedSteps:index,totalSteps:work.steps.length,mode,hints,mistakes,score:practicalScore(mistakes,hints)});
 }
 function interact(){
   if(blockedReason||advancing.current)return;
   if(done){finish();return}
   const p=pointer.current;
   const near=(id:string,r=57)=>hit.current===id||!!at[id]&&distance(p,at[id])<r;
   if(step.mode==='inspect'){
     const i=step.inspections!.findIndex((v,i)=>!inspected.includes(i)&&near(v.object));
     if(i<0)return fail('Chọn một vật chưa được kiểm tra.');
     const item=step.inspections![i];feedback(item.title+' · '+item.detail);inspect([...inspected,i]);
     if(inspected.length+1===step.inspections!.length){
       advancing.current=true;defer.current=window.setTimeout(()=>{advancing.current=false;advance()},1850);
     }
     return;
   }
   if(step.mode==='hold'){
     if(!near(focus,70)){
       const wrongBin=work.visualId?.startsWith('dispose-') && hit.current && WASTE_MISMATCH_REASONS[hit.current];
       return fail(wrongBin ? `Chưa đúng vật chứa: ${wrongBin} Hãy kiểm tra nhãn trên mô hình 3D.` : 'Kiểm tra đúng vật và đọc nhãn trước khi tiếp tục.');
     }
     if(step.seconds && /chờ|nguội/i.test(step.instruction)){
       advancing.current=true;feedback('Đang theo dõi thiết bị…');
       defer.current=window.setTimeout(()=>{advancing.current=false;advance()},step.seconds*1000);
     }else advance();
     return;
   }
   if(step.mode==='adjust'){
     if(!held){
       if(!near(focus))return fail('Chọn dụng cụ cần điều chỉnh.');
       grab(focus);adjust(step.value===0?100:0);feedback('Di chuyển tay lên hoặc xuống rồi bấm để xác nhận.');return;
     }
     if(Math.abs(value-step.value!)>4)return fail('Chưa đến giá trị yêu cầu. Hãy điều chỉnh tiếp.');
     advance();return;
   }
   if(step.mode==='trace'||step.mode==='stir'){
     if(held){grab('');lastAngle.current=null;return;}
     if(!near(focus,76)&&(!target||distance(p,target)>70))return fail('Đưa tay đến dụng cụ hoặc điểm bắt đầu.');
     grab(focus);feedback(step.mode==='trace'?'Di chuyển qua các vị trí được đánh dấu.':'Khuấy theo vòng tròn bên trong cốc.');return;
   }
   if(!held){
     const id=step.placements?.find(v=>!placed.includes(v.object)&&near(v.object))?.object||focus;
     if(!near(id))return fail('Đưa tay đến '+(work.objects.find(o=>o.id===id)?.label||'vật cần cầm')+'.');
     grab(id);feedback('Đang cầm · Di chuyển tay đến đích rồi bấm để thả.');return;
   }
   const spot=step.placements?.find(v=>v.object===held);
   const receptor=work.objects.find(o=>o.id===hit.current);
   if(distance(p,destination)>(spot?.radius??55)&&(!receptor||distance(at[receptor.id],destination)>48)){
     const wrongBin=work.visualId?.startsWith('dispose-') && receptor && WASTE_MISMATCH_REASONS[receptor.id];
     return fail(wrongBin ? `Sai vật chứa: ${wrongBin} Vật vẫn ở trên tay để bạn chọn lại.` : 'Vị trí chưa phù hợp. Vật vẫn ở trên tay.');
   }
   if(spot&&placed.length+1<step.placements!.length){place([...placed,held]);grab('');feedback('Đã đặt đúng. Tiếp tục với vật còn lại.');return}
   advance();
 }
 function point(p:Point,id=''){
   hit.current=id;pointer.current=p;move(p);
   if(!step||!held||blockedReason||advancing.current)return;
   if(step.mode==='adjust')adjust(clamp(Math.round((410-p[1])/3.2),0,100));
   if(step.mode==='trace'&&target&&distance(p,target)<42){
     if(checkpoint+1>=step.path!.length)advance();else mark(checkpoint+1);
   }
   if(step.mode==='stir'){
     const d=distance(p,step.target);
     if(d<15||d>104){lastAngle.current=null;return}
     const a=Math.atan2(p[1]-step.target[1],p[0]-step.target[0]);
     if(lastAngle.current!=null){
       const diff=a-lastAngle.current,delta=Math.atan2(Math.sin(diff),Math.cos(diff));
       if(Math.abs(delta)<1.5){
         const sum=turn+delta;rotate(sum);
         if(Math.abs(sum)>=Math.PI*2*(step.turns||1))advance();
       }
     }
     lastAngle.current=a;
   }
 }
 const handlers=useRef({point,interact,onClose,clearStep,finish,help:()=>{}});
 handlers.current={point,interact,onClose,clearStep,finish,help:()=>{if(!revealed){hint(n=>n+1);reveal(true)}}};
 useLayoutEffect(()=>{
   const running = wash && [1, 2, 4].includes(index);
   const soapPressed = wash && index === 2 && Boolean(held === 'soap' || distance(aim, at.soap ?? [170, 170]) < 85);
   const foamLevel = wash
     ? index === 3
       ? clamp((checkpoint + 1) / Math.max(1, step?.path?.length ?? 6), 0.25, 1)
       : index === 4
         ? 0.42
         : 0
     : 0;
   const wetLevel = wash ? (index >= 1 && index <= 5 ? 0.95 : index === 6 ? 0.38 : 0) : 0;
   const handPose = computeHandPose(work.visualId, held, step?.mode);
   useStation.setState({
     active: {
       work,
       index,
       positions: at,
       aim,
       focus,
       held,
       target,
       guide,
       value,
       turn,
       running,
       soapPressed,
       foamLevel,
       wetLevel,
       handPose,
       checkpoint,
       totalCheckpoints: step?.path?.length ?? 0,
       pointer: useStation.getState().active?.pointer ?? (() => {}),
     },
   });
 });
 useEffect(()=>{onProgress?.({step:index,inspected,placed,mistakes,hints,revealed})},[index,inspected,placed,mistakes,hints,revealed]);
 useEffect(()=>{
   const project=(x:number,y:number)=>{
     screen.current=[clamp(x,0,innerWidth),clamp(y,0,innerHeight)];
     useStation.getState().active?.pointer(...screen.current);
   };
   const aimEvent=(e:Event)=>{const {p,hit}=(e as CustomEvent).detail;handlers.current.point(p,hit)};
   const unlocked=()=>{lock(!!document.pointerLockElement)};
   const mouse=(e:MouseEvent)=>{
     if(document.pointerLockElement)project(screen.current[0]+clampMouseDelta(e.movementX),screen.current[1]+clampMouseDelta(e.movementY));
   };
   const tap=(e:PointerEvent)=>{
     if((e.target as Element)?.closest('button,a,input'))return;
     if(e.pointerType!=='mouse'){touchMode(true);project(e.clientX,e.clientY)}
     else if(!document.pointerLockElement)project(e.clientX,e.clientY)
     else if(wasPointerLockJustAcquired()){return}
     if(e.button===0){e.stopImmediatePropagation();e.preventDefault();handlers.current.interact()}
   };
   const drag=(e:PointerEvent)=>{
     if(e.pointerType==='mouse' ? !document.pointerLockElement : e.buttons)project(e.clientX,e.clientY);
   };
   const keys=(e:KeyboardEvent)=>{
     if(e.target instanceof HTMLButtonElement&&e.code==='Enter')return;
     const action=handlers.current;
     const dir:Record<string,Point>={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-15],ArrowDown:[0,15]};
     if(dir[e.code])project(screen.current[0]+dir[e.code][0],screen.current[1]+dir[e.code][1]);
     else if(e.code==='Escape'&&!document.pointerLockElement)action.onClose();
     else if(!e.repeat&&['Enter','Space','KeyE'].includes(e.code))action.interact();
     else if(e.code==='KeyR')action.clearStep();
     else if(e.code==='KeyH')action.help();
     else return;
     e.preventDefault();e.stopImmediatePropagation();
   };
   document.addEventListener('pointerlockchange',unlocked);
   window.addEventListener('station-aim',aimEvent);window.addEventListener('mousemove',mouse,true);
   window.addEventListener('pointerdown',tap,true);window.addEventListener('pointermove',drag,true);
   window.addEventListener('keydown',keys,true);
   setControlMode('practice');
   if(hasGameMouse()&&navigator.userActivation?.isActive)requestLabPointerLock(findActiveGameCanvas());
   return ()=>{
     clearTimeout(defer.current);useStation.setState({active:null});
     setControlMode(document.pointerLockElement ? 'fps' : 'paused');
     document.removeEventListener('pointerlockchange',unlocked);
     window.removeEventListener('station-aim',aimEvent);window.removeEventListener('mousemove',mouse,true);
     window.removeEventListener('pointerdown',tap,true);window.removeEventListener('pointermove',drag,true);
     window.removeEventListener('keydown',keys,true);
   };
 },[]);
 useEffect(()=>{if((done||blockedReason)&&document.pointerLockElement)document.exitPointerLock()},[done,blockedReason]);
 return createPortal(<section role="dialog" aria-modal="true" aria-label={work.title} data-practice={work.visualId||work.title} className="station-ui">
   <header><div><small>{work.title.replace(/ · nhìn từ trên xuống/,'')} · {Math.min(index+1,work.steps.length)}/{work.steps.length}</small>
    <strong>{blockedReason||step?.instruction||'Hoàn thành · '+practicalScore(mistakes,hints)+'/100'}</strong></div>
    <button onClick={onClose} aria-label="Đóng thực hành">✕</button></header>
   {!locked&&!touch&&!done&&!blockedReason&&<button className="station-lock" onClick={()=>requestLabPointerLock()}>Khóa chuột</button>}
   <footer>
    <div aria-live="polite"><b>{message||step?.detail}</b>
    {guide&&step?.mode==='trace'&&<span> · {checkpoint}/{step.path!.length} vị trí</span>}
    {step?.mode==='adjust'&&<span> · {value} / 100 · Đích {step.value}</span>}
    <small>{done?mistakes+' lần sửa · '+hints+' gợi ý':touch?'Chạm để cầm hoặc thả · Vuốt để di chuyển':'Bấm để cầm / thả · H gợi ý · R đặt lại · Esc nhả chuột'}</small></div>
    {done?<button onClick={finish}>Ghi nhận kết quả và trở lại lab</button>:!blockedReason&&<div><button onClick={handlers.current.help}>Gợi ý</button> <button onClick={clearStep}>Đặt lại</button></div>}
   </footer>
 </section>,document.body);
}
