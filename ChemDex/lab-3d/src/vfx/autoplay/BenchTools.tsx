import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { AutoExperiment } from './AutoExperiment';
import { receiverSurfaceWorld } from './receiverFrame';

type Props={e:AutoExperiment};
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const ease=(x:number)=>x*x*(3-2*x);
const navy='#1b3447', steel='#93acb9', cyan='#19bfb4';

function Readout({e}:{e:AutoExperiment}) {
  const bench=e.procedure!.bench!;
  const tool=bench.setup.tool;
  const clock=tool==='clock'||tool==='cross';
  const label=clock?'TIMER':tool==='balance'?'NET':tool==='electrode'?'pH · 25 °C':'TEMP';
  const screen=useMemo(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=512; canvas.height=176;
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.minFilter=THREE.LinearFilter;
    map.generateMipmaps=false;
    return {map,ctx:canvas.getContext('2d')!,last:'',next:0};
  },[]);
  useEffect(()=>()=>screen.map.dispose(),[screen]);
  const button=useRef<THREE.Mesh>(null);
  useFrame(()=>{
    if(e.elapsed<screen.next && !e.paused && e.phase!=='complete')return;
    screen.next=e.elapsed+.075;
    const text=bench.reading(e);
    const state=e.phase==='complete'?'HOLD':clock?(bench.stop!==undefined?'HOLD':bench.start!==undefined?'RUN':'READY'):'';
    if(screen.last===text+state)return;
    screen.last=text+state;
    const ctx=screen.ctx;
    ctx.fillStyle='#0c2433';ctx.fillRect(0,0,512,176);
    ctx.fillStyle='#6bf3dc';ctx.font='bold 34px Arial';ctx.textAlign='left';ctx.fillText(label,24,45);
    ctx.textAlign='right';ctx.fillText(state,488,45);
    ctx.fillStyle='#eefffb';ctx.font='bold 87px monospace';ctx.fillText(text,488,143,465);
    screen.map.needsUpdate=true;
    if(button.current) button.current.position.y=state==='RUN'?.225:.26;
  });
  const front=tool==='balance'||clock;
  return <group name="bench_display" position={front?[0,.23,1.47]:[-1.52,.42,1.02]} rotation={[-(clock?1.14:.61),front?0:.48,0]}>
    <mesh><boxGeometry args={[1.43,.5,.19]}/><meshStandardMaterial color={navy} roughness={.35}/></mesh>
    <mesh position={[0,0,.098]}><planeGeometry args={[1.27,.43]}/><meshBasicMaterial map={screen.map} toneMapped={false}/></mesh>
    <mesh ref={button} position={[.51,.26,0]}><cylinderGeometry args={[.068,.068,.09,24]}/><meshStandardMaterial color={cyan}/></mesh>
  </group>;
}

function Sensor({e}:Props) {
  const sensor=useRef<THREE.Group>(null);
  const bench=e.procedure!.bench!, ph=bench.setup.tool==='electrode';
  useFrame(()=>{
    const root=sensor.current!;
    const u=ease(clamp((e.elapsed-(bench.insertedAt??e.elapsed))/.95));
    const surface=receiverSurfaceWorld(e.sample)[1];
    const y=.13+Math.max(0,surface-.13)*.35;
    root.position.y=2.28+(y-2.28)*u;
  });
  return <>
    <mesh position={[-1.52,.052,-.47]}><cylinderGeometry args={[.32,.35,.10,48]}/><meshStandardMaterial color={navy}/></mesh>
    <mesh position={[-1.52,2.45,-.47]}><cylinderGeometry args={[.035,.035,4.88,24]}/><meshStandardMaterial color={steel} metalness={.55}/></mesh>
    <group ref={sensor} name={ph?'ph_electrode':'temperature_probe'} position={[-.55,2.28,-.47]}>
      <mesh position={[-.49,2.2,0]}><boxGeometry args={[1.12,.072,.073]}/><meshStandardMaterial color={steel}/></mesh>
      <mesh position={[-.97,2.2,0]}><boxGeometry args={[.14,.19,.18]}/><meshStandardMaterial color={navy}/></mesh>
      <mesh position={[0,1.09,0]}><cylinderGeometry args={[ph?.067:.029,ph?.055:.029,2.11,48]}/><meshStandardMaterial color={ph?'#c2dde5':steel} metalness={.36}/></mesh>
      <mesh position={[0,.042,0]}><sphereGeometry args={[ph?.057:.035,24,16]}/><meshStandardMaterial color={ph?'#8dc6b0':'#324856'} roughness={.22}/></mesh>
      <mesh position={[0,2.24,0]}><cylinderGeometry args={[.092,.092,.42,32]}/><meshStandardMaterial color={navy}/></mesh>
      <mesh position={[0,2.39,0]}><cylinderGeometry args={[.096,.096,.058,32]}/><meshStandardMaterial color={ph?'#bb83ee':cyan}/></mesh>
    </group>
    <mesh position={[-1.52,.12,1.02]}><boxGeometry args={[1.05,.23,.42]}/><meshStandardMaterial color={navy}/></mesh>
  </>;
}

function Bath({e}:Props) {
  const lamp=useRef<THREE.MeshStandardMaterial>(null);
  const ripple=useRef<THREE.Mesh>(null);
  useFrame(()=>{
    const on=e.sourceEnabled && (e.phase==='condition'||e.phase==='react');
    lamp.current!.emissiveIntensity=on?2.5:0;
    ripple.current!.scale.setScalar(on?1+.009*Math.sin(5*e.elapsed):1);
  });
  return <group name="indirect_water_bath">
    <mesh position={[0,.02,0]}><cylinderGeometry args={[1.36,1.38,.038,64]}/><meshStandardMaterial color={navy}/></mesh>
    <mesh position={[0,.46,0]}><cylinderGeometry args={[1.34,1.34,.87,64,1,true]}/><meshPhysicalMaterial color="#c4e6ea" ior={1.474} clearcoat={1} roughness={.025} transparent opacity={.12} depthWrite={false} side={THREE.DoubleSide}/></mesh>
    <mesh rotation={[Math.PI/2,0,0]} position={[0,.89,0]}><torusGeometry args={[1.34,.027,12,64]}/><meshStandardMaterial color={steel}/></mesh>
    <mesh position={[0,.34,0]}><cylinderGeometry args={[1.32,1.32,.6,64,1,true]}/><meshStandardMaterial transparent opacity={.21} color="#62bad5" depthWrite={false}/></mesh>
    <mesh ref={ripple} position={[0,.64,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.01,1.31,64]}/><meshPhysicalMaterial color="#78cbdc" transparent opacity={.52} depthWrite={false} clearcoat={1}/></mesh>
    <mesh position={[0,.105,1.34]}><boxGeometry args={[.51,.17,.09]}/><meshStandardMaterial color={navy}/></mesh>
    <mesh position={[0,.102,1.39]}><boxGeometry args={[.32,.046,.012]}/><meshStandardMaterial ref={lamp} color="#542f16" emissive="#ff7615"/></mesh>
  </group>;
}

function ClockCard({e}:Props) {
  const ink=useRef<THREE.Group>(null);
  useFrame(()=>{
    if(ink.current) {
      const contrast=e.procedure!.bench!.contrast;
      for(const stroke of ink.current.children)
        ((stroke as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity=contrast;
    }
  });
  return <group name="clock_target" position={[0,.023,0]}>
    <mesh><boxGeometry args={[2.34,.014,2.28]}/><meshBasicMaterial color="#fffefa"/></mesh>
    {e.id==='thiosulfate_acid_clock' && <group ref={ink}>
      {[-1,1].map(i=><mesh key={i} rotation={[0,i*Math.PI/4,0]} position={[0,.011,0]} renderOrder={-1}>
        <boxGeometry args={[1,.005,.095]}/><meshBasicMaterial color="#101920" transparent depthWrite={false}/>
      </mesh>)}
    </group>}
  </group>;
}

function InspectionRing({e}:Props) {
  const ring=useRef<THREE.Group>(null);
  useFrame(()=>{
    const u=e.phase==='return'&&e.donorIndex===e.donors.length-1?ease(clamp(e.phaseTime/1.15)):e.donorIndex>=e.donors.length?1:0;
    ring.current!.rotation.y=(1-u)*Math.PI/2;
  });
  return <group name="surface_inspection">
    <mesh position={[1.68,.05,0]}><cylinderGeometry args={[.29,.33,.10,48]}/><meshStandardMaterial color={navy}/></mesh>
    <mesh position={[1.68,1.25,0]}><cylinderGeometry args={[.032,.032,2.5,24]}/><meshStandardMaterial color={steel}/></mesh>
    <group ref={ring} position={[1.68,2.39,0]}>
      <mesh position={[-.46,0,0]}><boxGeometry args={[.94,.064,.065]}/><meshStandardMaterial color={steel}/></mesh>
      <group position={[-1.68,0,0]}>
      <mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.75,.065,12,56]}/><meshStandardMaterial color={navy}/></mesh>
      <mesh position={[0,-.052,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.75,.028,10,56]}/><meshBasicMaterial color="#fafefc"/></mesh>
      <pointLight position={[0,-.15,0]} intensity={1.4} distance={3.2} decay={2}/>
      </group>
    </group>
  </group>;
}

export function BenchTools({e}:Props) {
  const tool=e.procedure!.bench!.setup.tool;
  if(tool==='macro') return <InspectionRing e={e}/>;
  return <group name={'bench_'+tool}>
    {tool==='balance' && <>
      <mesh position={[0,.012,0]}><boxGeometry args={[2.48,.022,2.88]}/><meshStandardMaterial color={navy}/></mesh>
      <mesh position={[0,.031,0]}><cylinderGeometry args={[1.15,1.17,.016,64]}/><meshStandardMaterial color={steel} metalness={.6}/></mesh>
    </>}
    {(tool==='cross'||tool==='clock') && <ClockCard e={e}/>}
    {(tool==='thermometer'||tool==='bath'||tool==='electrode') && <Sensor e={e}/>}
    {tool==='bath' && <Bath e={e}/>}
    <Readout e={e}/>
  </group>;
}
