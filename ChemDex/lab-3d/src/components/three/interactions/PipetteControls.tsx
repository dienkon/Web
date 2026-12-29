import {watchInterruption} from './watchInterruption';
import React,{useEffect} from 'react';
import {Html} from '@react-three/drei';
import {create} from 'zustand';
import {useAppStore} from '../../../store/useAppStore';
import {useInstrumentStore} from '../../../handling/instrumentState';
import {aspiratePipette,dispensePipette,instrumentTargetProblem} from '../../../handling/instrumentOperations';
import {PIPETTE_DROP_ML} from '../../../handling/pipettePresentation';
import {pipetteHasRinseSample} from '../../../handling/instrumentRinse';
import {getWorldVesselProfile} from '../../../pour/physics/profiles';
import {PourController} from '../../../pour/controller/PourController';
import {dragToMouth} from './dragToMouth';
import './pipette-controls.css';

const initial={hover:null as string|null,target:null as string|null,ready:false,pressed:false,drops:0};
export const useDropper=create(()=>({...initial,dose:1}));
export const pipetteHand={drag:null as {x:number;y:number}|null};
let cancelDrag:(()=>void)|undefined;
let cancelPress:(()=>void)|undefined;
const busy=()=>useInstrumentStore.getState().pipettePresentations.length>0 || useAppStore.getState().pipetteFlights.length>0;

function eligible(id:string){
  const s=useAppStore.getState(),v=s.vessels[id];
  if(!v||s.activeTool!=='pipette'||s.isSimulationPaused||s.moveMode||s.draggingVesselId||
    instrumentTargetProblem('pipette',v)||PourController.getSession()?.sourceId===id)return false;
  const q=v.physicalMotion?.rotation;
  if((q?1-2*(q[0]**2+q[2]**2):Math.cos(v.rotationZ??0))<.99999)return false;
  return pipetteHasRinseSample(s.pipetteSample)
    ? (s.pipetteSample?.volume_ml??0)>1e-6 && v.volume_ml<v.capacity_ml-1e-6
    : v.volume_ml>1e-6;
}

function place(id:string){
  if(!eligible(id)||busy()||cancelPress||cancelDrag)return;
  useDropper.setState({...initial,target:id});
  useAppStore.setState({selectedVesselId:id,rightSidebarOpen:false});
}

export function dragPipette(e:PointerEvent){
  if(e.button!==0||cancelDrag||cancelPress||busy()||useAppStore.getState().isSimulationPaused)return;
  useDropper.setState({ready:false});
  cancelDrag=dragToMouth(e,pipetteHand,'data-pipette-target',place,()=>{cancelDrag=undefined});
}

// Keep the source and the direction fixed throughout the squeeze, even if
// selection or inventory changes while a finger is down.
export function squeeze(e?:PointerEvent){
  const {target,ready,dose}=useDropper.getState();
  if((e&&e.button!==0)||!target||!ready||!eligible(target)||cancelDrag||cancelPress||busy())return;
  const {pipetteSample,pourEpoch}=useAppStore.getState();
  const loaded=pipetteHasRinseSample(pipetteSample);
  let active=true;
  let unsubscribe:()=>void = ()=>{};
  function clear(){
    if(!active)return;
    active=false;
    window.removeEventListener('pointerup',release,{capture:true});
    unsubscribe();
    useDropper.setState({pressed:false});
    cancelPress=undefined;
  }
  function release(ev?:PointerEvent){
    if(!active||ev?.pointerId!==e?.pointerId)return;
    clear();
    const s=useAppStore.getState(),ui=useDropper.getState();
    if(s.pourEpoch!==pourEpoch||target!==ui.target||!ui.ready||!target||!eligible(target)||busy()||
      loaded!==pipetteHasRinseSample(s.pipetteSample))return;
    const result=loaded?dispensePipette(PIPETTE_DROP_ML,target):aspiratePipette(dose,target);
    if(!result.ok){s.showToast(result.message,'warning');return}
    const empty=!pipetteHasRinseSample(useAppStore.getState().pipetteSample);
    useDropper.setState({ready:false,hover:!loaded?target:null,target:loaded&&!empty?target:null,drops:loaded?ui.drops+1:0});
  }
  if(!e){release();return}
  useDropper.setState({pressed:true});
  cancelPress=clear;
  window.addEventListener('pointerup',release,{capture:true});
  unsubscribe=watchInterruption(clear,e.pointerId);
}

function Mouth({id}:{id:string}){
  const v=useAppStore(s=>s.vessels[id]);
  const selected=useDropper(s=>s.target===id);
  const en=useAppStore(s=>s.language==='en');
  const allowed=useAppStore(()=>eligible(id));
  if(!v||!allowed)return null;
  const lip=getWorldVesselProfile(v.type,v.capacity_ml).lipLocal[1];
  return <Html center position={[v.position[0],v.position[1]+lip,v.position[2]]} zIndexRange={[35,30]}>
    <button type="button" className="pip-mouth" data-pipette-target={id} aria-pressed={selected}
      aria-label={(en?'Place pipette at ':'Đặt pipet tại ')+v.name}
      onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}
      onClick={()=>{if(!selected)place(id)}}
      onPointerDown={e=>{if(selected){e.currentTarget.setPointerCapture(e.pointerId);dragPipette(e.nativeEvent)}}}>
      {selected?'':'＋'}
    </button>
  </Html>
}

export function PipetteTargets(){
  const ids=useAppStore(s=>s.vesselIds);
  const presenting=useInstrumentStore(s=>!!s.pipettePresentations.length);
  return presenting?null:<>{ids.map(id=><Mouth key={id} id={id}/>)}</>
}

export function PipettePalette(){
  const {target,hover,ready,pressed,drops,dose}=useDropper();
  const palette=React.useRef<HTMLDivElement>(null);
  useEffect(()=>{
    // A touch can synthesize a click at the old bulb position after the
    // palette shrinks. The close button may have moved under that finger.
    const node=palette.current;
    const preventClick=(event:TouchEvent)=>{
      if((event.target as Element).closest('.pip-bulb,.pip-grip')) event.preventDefault();
    };
    node?.addEventListener('touchstart',preventClick,{passive:false});
    return ()=>node?.removeEventListener('touchstart',preventClick);
  },[]);
  const sample=useAppStore(s=>s.pipetteSample);
  const loaded=pipetteHasRinseSample(sample);
  const paused=useAppStore(s=>s.isSimulationPaused||s.moveMode);
  const epoch=useAppStore(s=>s.pourEpoch);
  const en=useAppStore(s=>s.language==='en');
  const valid=useAppStore(()=>!!target&&eligible(target));
  const available=useAppStore(s=>s.vesselIds.some(eligible));
  const flying=useAppStore(s=>s.pipetteFlights.length>0);
  const processing=useInstrumentStore(s=>s.pipettePresentations.length>0)||flying;
  useEffect(()=>()=>{cancelPress?.();cancelDrag?.();useDropper.setState(initial)},[epoch,paused]);
  useEffect(()=>{
    if(target&&!valid&&!processing){cancelPress?.();useDropper.setState({target:null,ready:false})}
  },[valid,target,processing]);
  const t=(vi:string,english:string)=>en?english:vi;
  useEffect(()=>{
    if(hover&&!loaded)useDropper.setState({hover:null});
  },[hover,loaded]);
  const remaining=sample?.volume_ml??0;
  const label=paused?t('Tạm dừng thao tác','Paused'):processing?t('Đang chuyển mẫu…','Transferring…'):
    !available?loaded?(remaining<=1e-6?t('Thu gom cặn trước','Discard residue first'):t('Cần bình nhận mở','Open a receiver')):t('Cần bình có dung dịch','Add a liquid sample'):
    target?t('Kéo để đổi bình','Drag to move'):loaded?t('Kéo tới bình nhận','Drag to receiver'):t('Kéo tới bình nguồn','Drag to source');
  return <div ref={palette} className="pip-tools" onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
    <button className="pip-grip" data-pipette-handle="" disabled={paused||processing||pressed}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);dragPipette(e.nativeEvent)}}>
      <i/><span>{label}<small>{remaining.toFixed(3)} mL{drops>0?' · '+drops+t(' giọt',' drops'):''}</small></span>
    </button>
    {!loaded&&!processing&&<select aria-label={t('Lượng hút','Draw volume')} value={dose}
      onChange={e=>useDropper.setState({dose:Number(e.target.value)})} disabled={pressed}>
      {[.05,.1,.25,.5,1,2,5,10].map(n=><option key={n} value={n}>{n} mL</option>)}
    </select>}
    {target&&<button className="pip-bulb" type="button" data-pipette-bulb="" aria-pressed={pressed}
      disabled={!valid||!ready||processing} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);squeeze(e.nativeEvent)}}
      onClick={e=>{if(e.detail===0)squeeze()}}>
      <i/>{pressed?t('Nhả tay','Release'):loaded?t('Bóp 1 giọt','1 drop'):t('Bóp để hút','Squeeze')}
    </button>}
    <button aria-label={t('Cất pipet','Put away')} onClick={()=>useAppStore.getState().setActiveTool('none')}>×</button>
  </div>
}
