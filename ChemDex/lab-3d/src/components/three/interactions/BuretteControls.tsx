import {watchInterruption} from './watchInterruption';
import React,{useEffect,useRef} from 'react';
import {Html} from '@react-three/drei';
import {useThree} from '@react-three/fiber';
import {Plane,Raycaster,Vector2,Vector3} from 'three';
import {useAppStore} from '../../../store/useAppStore';
import {canReceivePour} from '../../../engine/decantTransfer';
import {LAB_GEOMETRY} from '../../../core/labGeometry';
import {alignSelectedVessel,dispenseOneBuretteDrop} from '../../../handling/instrumentOperations';
import {restingVesselHeight} from '../../../handling/vesselRest';
import {findBuretteReceiver} from '../../../handling/buretteTarget';
import {stopcockAngle,stopcockFlow} from '../../../handling/buretteFlow';
import './burette-controls.css';

const near=(x:number,z:number,p:number[])=>Math.hypot(x-p[0],z-p[2])<.92;

export function finishBurettePlacement(id:string){
  const s=useAppStore.getState(),v=s.vessels[id];
  if(!s.buretteControlsOpen||!s.moveMode||!v||!canReceivePour(v)||!near(v.position[0],v.position[2],s.burette.position))return false;
  s.setDraggingVesselId(null);
  const aligned=alignSelectedVessel('burette',id);
  if(!aligned.ok){s.showToast(aligned.message,'warning');return true}
  s.setMoveMode(false);
  useAppStore.setState({selectedVesselId:id,rightSidebarOpen:false});
  return true;
}

function Grip({id}:{id:string}){
  const v=useAppStore(s=>s.vessels[id]);
  const en=useAppStore(s=>s.language==='en');
  const camera=useThree(s=>s.camera),gl=useThree(s=>s.gl);
  const held=useRef<number|null>(null);
  const drag=React.useMemo(()=>({ray:new Raycaster(),point:new Vector3(),uv:new Vector2(),
    plane:new Plane(new Vector3(0,1,0),-LAB_GEOMETRY.defaultVesselOrigin_scene)}),[]);
  if(!v||!canReceivePour(v)||v.isLocked||id.startsWith('lesson_vessel_'))return null;
  function move(e:React.PointerEvent){
    const s=useAppStore.getState();
    if(held.current!==e.pointerId||s.draggingVesselId!==id)return;
    const r=gl.domElement.getBoundingClientRect();
    const ray=drag.ray;
    ray.setFromCamera(drag.uv.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
    const point=ray.ray.intersectPlane(drag.plane,drag.point);
    if(!point)return;
    const y=restingVesselHeight(v.type,v.capacity_ml);
    s.updateVesselPosition(id,[Math.max(-14.5,Math.min(14.5,point.x)),y,Math.max(-5.5,Math.min(5.5,point.z))]);
  }
  return <Html center position={[v.position[0],v.position[1]+.45,v.position[2]]} zIndexRange={[31,30]}>
    <button className="bur-grip" data-bur-grip={id} aria-label={(en?'Move ':'Kéo ')+v.name}
      onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}
      onPointerDown={e=>{
        e.stopPropagation();
        const s=useAppStore.getState();
        if(e.button||s.draggingVesselId)return;
        s.setDraggingVesselId(id);
        if(useAppStore.getState().draggingVesselId!==id)return;
        held.current=e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
      }} onPointerMove={move} onPointerCancel={()=>{held.current=null}}
      onPointerUp={e=>{
        if(held.current!==e.pointerId)return;
        held.current=null;
        if(useAppStore.getState().draggingVesselId===id)finishBurettePlacement(id);
      }}>✥</button>
  </Html>
}

// Both the magnified dial and the hit area around the glass stopcock
// use the same top-to-right quarter circle in screen coordinates.
function valveGesture(pointer:React.MutableRefObject<number|null>,disabled:boolean,physical:boolean){
  function rotate(e:React.PointerEvent){
    e.stopPropagation();
    if(pointer.current!==e.pointerId||disabled)return;
    const box=e.currentTarget.getBoundingClientRect();
    const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;
    if(Math.hypot(x,y)<(physical?7:12))return;
    const raw=Math.atan2(y,x)*180/Math.PI+90;
    turnValve(raw>225?0:Math.max(0,Math.min(90,Math.round(raw))));
  }
  return {
    onPointerDown(e:React.PointerEvent){
      e.stopPropagation();
      if(disabled||e.button||pointer.current!==null)return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pointer.current=e.pointerId;
      if(!physical)rotate(e);
    },
    onPointerMove:rotate,
    onPointerUp(e:React.PointerEvent){if(pointer.current===e.pointerId)pointer.current=null},
    onLostPointerCapture(e:React.PointerEvent){if(pointer.current===e.pointerId){pointer.current=null;close()}},
    onPointerCancel(e:React.PointerEvent){if(pointer.current===e.pointerId){pointer.current=null;close()}}
  };
}

function ValveHitArea(){
  const pointer=useRef<number|null>(null);
  useEffect(()=>watchInterruption(()=>{pointer.current=null}),[]);
  const b=useAppStore(s=>s.burette);
  const disabled=useAppStore(s=>s.isSimulationPaused||!!s.instrumentRinse||s.burette.currentVolume_ml<=0);
  return <Html center position={[b.position[0],b.position[1]+.35,b.position[2]]} zIndexRange={[32,31]}>
    <div className="bur-valve" aria-hidden="true" {...valveGesture(pointer,disabled,true)}
      onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
      <i style={{transform:'rotate('+(b.isDispensing?stopcockAngle(b.flowRate_ml_s):0)+'deg)'}}/>
    </div>
  </Html>
}

export function BuretteTargets(){
  const active=useAppStore(s=>s.buretteControlsOpen&&s.moveMode);
  const ids=useAppStore(s=>s.vesselIds);
  const p=useAppStore(s=>s.burette.position);
  const ready=useAppStore(s=>{
    const v=s.draggingVesselId&&s.vessels[s.draggingVesselId];
    return !!v&&near(v.position[0],v.position[2],s.burette.position);
  });
  const showValve=useAppStore(s=>s.buretteControlsOpen&&!s.moveMode&&!!findBuretteReceiver(s.vessels,s.burette.position));
  if(!active)return showValve?<ValveHitArea/>:null;
  return <>
    <Html center position={[p[0],LAB_GEOMETRY.defaultVesselOrigin_scene,p[2]]} style={{pointerEvents:'none'}} zIndexRange={[28,27]}>
      <div className="bur-ring" data-bur-target="" data-near={ready}/>
    </Html>
    {ids.map(id=><Grip key={id} id={id}/>)}
  </>;
}

function close(){
  const s=useAppStore.getState();
  if(s.burette.isDispensing)s.updateBurette({isDispensing:false});
}

export function turnValve(angle:number){
  const s=useAppStore.getState();
  const flow=stopcockFlow(angle);
  if(!flow){close();return}
  if(s.burette.isDispensing&&s.burette.flowRate_ml_s===flow)return;
  if(s.instrumentRinse)return;
  s.updateBurette({flowRate_ml_s:flow,isDispensing:true});
}

export function BuretteControls(){
  const open=useAppStore(s=>s.buretteControlsOpen);
  const b=useAppStore(s=>s.burette);
  const en=useAppStore(s=>s.language==='en');
  const moving=useAppStore(s=>s.moveMode);
  const paused=useAppStore(s=>s.isSimulationPaused||!!s.instrumentRinse);
  const receiver=useAppStore(s=>s.buretteControlsOpen&&!s.moveMode?findBuretteReceiver(s.vessels,s.burette.position)?.id:null);
  const delivered=useAppStore(s=>{
    if(!receiver)return 0;
    const v=s.vessels[receiver];
    if(!v?.titrationRunId)return 0;
    for(let i=s.titrationHistory.length-1;i>=0;i--){
      const row=s.titrationHistory[i];
      if(row.vesselId===receiver&&row.runId===v.titrationRunId&&row.sampleRevision===(v.effectSampleRevision??0)
        &&row.reagentFormula===s.burette.reagentFormula&&row.concentration_M===s.burette.concentration_M)return row.volumeAdded_ml;
    }
    return 0;
  });
  const pointer=useRef<number|null>(null);
  useEffect(()=>{pointer.current=null},[moving,receiver,paused]);
  const t=(vi:string,eng:string)=>en?eng:vi;
  useEffect(()=>{
    if(!open)return;
    const stop=()=>{pointer.current=null;close()};
    const unsubscribe=watchInterruption(stop);
    return ()=>{unsubscribe();stop()};
  },[open]);
  if(!open)return null;
  const flow=b.isDispensing?b.flowRate_ml_s:0;
  const angle=stopcockAngle(flow);
  const disabled=!receiver||paused||b.currentVolume_ml<=0;
  const exit=()=>{
    const s=useAppStore.getState();
    close();s.setMoveMode(false);useAppStore.setState({buretteControlsOpen:false});
  };
  return <div className="bur-panel" onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
    <div className="bur-head"><b>{b.reagentFormula} · {b.currentVolume_ml.toFixed(2)} mL</b>
      <button aria-label={t('Cất bảng buret','Close burette controls')} onClick={exit}>×</button>
    </div>
    {moving||!receiver?<div className="bur-hint">{moving?t('Kéo bình vào vòng dưới buret','Drag a vessel to the ring below the burette'):t('Cần bình mở còn chỗ trống','Use an open vessel with room')}</div>:<>
      <div className="bur-dial" role="slider" aria-label={t('Xoay khóa buret','Turn stopcock')} aria-valuemin={0} aria-valuemax={90}
        aria-valuenow={Math.round(angle)} aria-valuetext={flow.toFixed(3)+' mL/s'} aria-disabled={disabled} tabIndex={0}
        {...valveGesture(pointer,disabled,false)}
        onKeyDown={e=>{
          const step=e.shiftKey?10:1;
          const keys:Record<string,number>={Home:0,End:90,ArrowRight:angle+step,ArrowUp:angle+step,ArrowDown:angle-step,ArrowLeft:angle-step};
          if(disabled||!(e.key in keys))return;
          e.preventDefault();e.stopPropagation();turnValve(Math.round(keys[e.key]));
        }}>
        <span className="bur-needle" style={{transform:'rotate('+angle+'deg)'}}/>
        <strong>{Math.round(angle)}°</strong>
      </div>
      <div className="bur-rate">{flow.toFixed(3)} mL/s</div>
      <div>{b.currentVolume_ml<=0?t('Buret đã cạn','Empty'):paused?t('Tạm dừng','Paused'):flow?
        (flow<.05?(0.05/flow).toFixed(1)+t(' s/giọt',' s/drop'):(flow/.05).toFixed(1)+t(' giọt/s',' drops/s')):t('Xoay ↻ để mở','Turn ↻ to open')}</div>
      <div className="bur-delivered">{t('Đã cấp','Delivered')} · {delivered.toFixed(2)} mL</div>
      <button className="bur-shut" disabled={!flow&&disabled} onClick={()=>{
        if(flow)close();
        else {const result=dispenseOneBuretteDrop();if(!result.ok)useAppStore.getState().showToast(result.message,'warning')}
      }}>{flow?t('Đóng khóa','Stop'):t('Nhả 1 giọt','One drop')}</button>
    </>}
    <button className="bur-move" onClick={()=>useAppStore.getState().setMoveMode(!moving)}>
      {moving?t('Dừng di chuyển','Stop moving'):t('Kéo bình','Move vessel')}
    </button>
  </div>
}
