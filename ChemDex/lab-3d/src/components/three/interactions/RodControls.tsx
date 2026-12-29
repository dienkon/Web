import {watchInterruption} from './watchInterruption';
import {dragToMouth} from './dragToMouth';
import React,{useEffect,useRef,useState} from 'react';
import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import {Group} from 'three';
import {useAppStore} from '../../../store/useAppStore';
import {rodIsImmersed,setRodContact,setRodInput} from '../../../science/stirring';
import {rodStep} from '../../../science/rodGesture';
import {stirringRodPose} from '../../../science/stirringRodPose';
import {PourController} from '../../../pour/controller/PourController';
import {labSound} from '../../../utils/audio';
import './rod-controls.css';

export const hand={drag:null as null|{x:number;y:number},phase:0};
let cancelDrag: (()=>void)|undefined;
function canPlace(id:string){
  const s=useAppStore.getState(), v=s.vessels[id];
  return s.activeTool==='stirring_rod' && !s.isSimulationPaused && !s.moveMode && !s.stirringVesselId
    && v && !v.isLocked && s.instrumentRinse?.bottleId!==id && !id.startsWith('lesson_vessel_') && s.draggingVesselId!==id && PourController.getSession()?.sourceId!==id && stirringRodPose(v,0);
}
function insert(id:string){
  if(!canPlace(id))return;
  hand.phase=0;
  setRodContact(id,false);
  setRodInput(id);
  useAppStore.setState({manualRodId:id,selectedVesselId:id,rightSidebarOpen:false});
}

export function beginRodDrag(e:PointerEvent){
  if(e.button!==0||cancelDrag||useAppStore.getState().isSimulationPaused)return;
  cancelDrag=dragToMouth(e,hand,'data-rod-target',insert,()=>{cancelDrag=undefined});
}

export function RodPalette(){
  const id=useAppStore(s=>s.manualRodId);
  const attached=useAppStore(s=>!!s.manualRodId && !!s.vessels[s.manualRodId]);
  const available=useAppStore(s=>s.vesselIds.some(key=>!!canPlace(key)));
  const paused=useAppStore(s=>s.isSimulationPaused);
  const english=useAppStore(s=>s.language==='en');
  const pulse=useAppStore(s=>!!s.stirringVesselId);
  useEffect(()=>()=>cancelDrag?.(),[paused,pulse,id]);
  if(pulse)return null;
  return <div className="rod-palette" onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
    {!paused&&!attached&&!available?<span>{english?'Open a vessel with liquid':'Cần bình mở có chất lỏng'}</span>:paused?<span>{english?'Paused':'Đang tạm dừng'}</span>:attached?
      <button key="lift" onClick={()=>useAppStore.setState({manualRodId:null})}>{english?'Lift rod':'↑ Rút đũa'}</button>:
      <button key="place" className="rod-handle" data-rod-handle="" onPointerDown={e=>{
        e.currentTarget.setPointerCapture(e.pointerId);beginRodDrag(e.nativeEvent);
      }}><i/>{english?'Drag to an open sample':'Kéo đũa tới miệng bình'}</button>}
    <button aria-label={english?'Put rod away':'Cất đũa'} onClick={()=>useAppStore.getState().setActiveTool('none')}>×</button>
  </div>
}

function Dial({id}:{id:string}){
  const [ready,setReady]=useState(false);
  const [turns,setTurns]=useState(0);
  const [speed,setSpeed]=useState(0);
  const gesture=useRef({pointer:-1,angle:null as number|null,at:0,total:0,sound:0});
  const english=useAppStore(s=>s.language==='en');
  const label=english?'Turn to stir':'Xoay để khuấy';
  const stop=()=>{
    gesture.current.pointer=-1;gesture.current.angle=null;
    setRodInput(id);setSpeed(0);
  };
  useEffect(()=>{
    const timer=setInterval(()=>{
      const immersed=rodIsImmersed(id);
      setReady(immersed);
      if(!immersed||performance.now()-gesture.current.at>240)setSpeed(0);
    },90);
    const unsubscribe=watchInterruption(stop);
    return ()=>{clearInterval(timer);unsubscribe();setRodInput(id)};
  },[id]);
  function turn(delta:number,drive:number){
    const s=useAppStore.getState();
    if(!rodIsImmersed(id)||!canPlace(id)||!delta)return;
    const d=gesture.current;
    const dir=delta>0?1:-1;
    if(s.vessels[id].stirringDirection!==dir)s.setVesselState(id,{stirringDirection:dir});
    hand.phase=(hand.phase+delta)%(Math.PI*2);
    d.total+=Math.abs(delta);
    setTurns(Math.floor(d.total/(2*Math.PI)*10)/10);
    setRodInput(id,drive);
    setSpeed(Math.round(drive*100)*dir);
    if(drive>.2&&performance.now()-d.sound>620){labSound.playStir();d.sound=performance.now()}
  }
  function sample(e:React.PointerEvent<HTMLButtonElement>){
    const d=gesture.current;
    if(d.pointer!==e.pointerId)return;
    const box=e.currentTarget.getBoundingClientRect();
    const result=rodStep(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2,d.angle,e.timeStamp-d.at);
    d.angle=result.angle;d.at=e.timeStamp;
    turn(result.delta,result.drive);
    e.currentTarget.style.setProperty('--angle',hand.phase+'rad');
  }
  return <button type="button" className="rod-dial" disabled={!ready} aria-label={label} data-rod-dial={id}
    onPointerDown={e=>{
      if(e.button!==0||gesture.current.pointer!==-1)return;
      e.currentTarget.setPointerCapture(e.pointerId);gesture.current.pointer=e.pointerId;sample(e)
    }} onPointerMove={sample} onLostPointerCapture={stop} onPointerCancel={stop}
    onKeyDown={e=>{
      if(!['ArrowLeft','ArrowRight',' '].includes(e.key))return;
      e.preventDefault();e.stopPropagation();gesture.current.at=performance.now();
      turn(e.key==='ArrowLeft'?-.4:.4,.6);e.currentTarget.style.setProperty('--angle',hand.phase+'rad');
    }}>
    <span className="rod-track"><i/></span>
    <strong>{!ready?'···':speed===0?'↻':(speed>0?'↻ ':'↺ ')+Math.abs(speed)+'%'}</strong>
    <small>{turns.toFixed(1)} {english?'turns':'vòng'}</small>
    <span className="rod-caption">{ready?label:english?'Lowering…':'Đang nhúng…'}</span>
  </button>
}

function Mouth({id,attached}:{id:string;attached:boolean}){
  const anchor=useRef<Group>(null);
  const name=useAppStore(s=>s.vessels[id]?.name);
  const english=useAppStore(s=>s.language==='en');
  const [valid,setValid]=useState(false);
  const last=useRef(false);
  useFrame(()=>{
    const pose=canPlace(id);
    if(last.current!==!!pose){
      last.current=!!pose;setValid(!!pose);
      if(!pose&&attached)useAppStore.setState({manualRodId:null});
    }
    if(pose&&anchor.current){
      const v=useAppStore.getState().vessels[id];
      anchor.current.position.set(v.position[0],pose.rimY+(attached?.24:0),v.position[2]);
    }
  });
  return <group ref={anchor}>{valid&&<Html center zIndexRange={[35,30]}>
    <div className="rod-anchor" onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
      {attached?<Dial id={id}/>:<button type="button" className="rod-drop" title={name} data-rod-target={id}
        aria-label={(english?'Insert rod into ':'Đưa đũa vào ')+name} onClick={()=>insert(id)}>＋</button>}
    </div>
  </Html>}</group>
}

export function RodTargets(){
  const ids=useAppStore(s=>s.vesselIds);
  const id=useAppStore(s=>s.manualRodId);
  const hidden=useAppStore(s=>s.isSimulationPaused||s.moveMode||!!s.stirringVesselId);
  if(hidden)return null;
  const attached=id&&ids.includes(id)?id:null;
  return <>{(attached?[attached]:ids).map(key=><Mouth key={key} id={key} attached={key===attached}/>)}</>
}
