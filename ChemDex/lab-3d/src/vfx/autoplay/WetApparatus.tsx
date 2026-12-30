import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { AutoExperiment } from './AutoExperiment';

export function MeteredBurette({experiment:e,index}:{experiment:AutoExperiment; index:number}) {
  const root=useRef<THREE.Group>(null), column=useRef<THREE.Mesh>(null), tap=useRef<THREE.Mesh>(null);
  const marks=useMemo(()=>Array.from({length:41},(_,i)=>i),[]);
  const d=e.donors[index];
  useFrame(()=>{
    const active=e.donorIndex===index;
    root.current!.visible=e.donorIndex>=index;
    if (!root.current!.visible) return;
    if(active) root.current!.position.set(...e.donorLip);
    else root.current!.position.set(e.sample.position[0]+.35,2.26,e.sample.position[2]);
    const amount=Math.max(0,d.remaining/d.totalMass_g);
    column.current!.visible=amount>1e-7;
    column.current!.scale.y=amount*2.05;
    column.current!.position.y=.62+amount*1.025;
    const released=d.liquidDrops?.length??0;
    const open=active && e.phase==='dose' && released>0 && released<124 && (released<120 || e.elapsed-d.liquidDrops![released-1].releaseAt<.17);
    tap.current!.rotation.z=open?Math.PI/2:0;
  });
  return <group ref={root} name="auto_burette" visible={false}>
    <mesh position={[1.13,-2.21,-.36]}><boxGeometry args={[.78,.09,1.12]}/><meshStandardMaterial color="#33465c"/></mesh>
    <mesh position={[1.13,.21,-.36]}><cylinderGeometry args={[.036,.036,4.82,24]}/><meshStandardMaterial color="#a4aeb8" metalness={.6}/></mesh>
    <mesh position={[.57,1.94,-.18]} rotation={[0,.31,0]}><boxGeometry args={[1.2,.068,.058]}/><meshStandardMaterial color="#435375"/></mesh>
    <mesh position={[0,1.94,0]}><cylinderGeometry args={[.128,.128,.086,48]}/><meshStandardMaterial color="#256385"/></mesh>
    <mesh position={[0,1.68,0]}><cylinderGeometry args={[.097,.097,2.22,48,1,true]}/><meshPhysicalMaterial ior={1.474} clearcoat={1} color="#83c4de" transparent opacity={.42} depthWrite={false}/></mesh>
    <mesh ref={column}><cylinderGeometry args={[.08,.08,1,48]}/><meshStandardMaterial color={e.oxalateTitration?'#731f8d':'#75b6cc'} transparent opacity={.65} depthWrite={false}/></mesh>
    {marks.map(i=><mesh key={i} position={[0,.62+2.05*i/40,.098]}><boxGeometry args={[i%5?.062:.15,.008,.008]}/><meshBasicMaterial color="#16394c"/></mesh>)}
    <mesh position={[0,.45,0]}><cylinderGeometry args={[.094,.037,.25,48]}/><meshStandardMaterial color="#acdae2" transparent opacity={.78}/></mesh>
    <mesh position={[0,.16,0]}><cylinderGeometry args={[.04,.013,.32,48]}/><meshStandardMaterial color="#6e9eb7"/></mesh>
    <mesh position={[0,.33,0]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.073,.073,.22,32]}/><meshStandardMaterial color="#e3edf1"/></mesh>
    <mesh position={[0,.33,.135]} ref={tap}><boxGeometry args={[.32,.07,.055]}/><meshStandardMaterial color="#087597"/></mesh>
  </group>;
}

// Move a two-tone comparison card behind the vessel only when delivery
// has stopped. Light and dark precipitates need opposite backgrounds.
export function ContrastCard({experiment:e}:{experiment:AutoExperiment}) {
  const group=useRef<THREE.Group>(null);
  useFrame(()=>{
    const g=group.current!;
    g.visible=e.phase==='inspect' || e.phase==='settle' || e.phase==='observe' || e.phase==='complete';
    if(!g.visible) return;
    const u=Math.min(1,e.phaseTime/.55);
    g.position.x=(e.phase==='inspect'||(e.phase==='observe'&&!e.physics.sedimentBed.amount_g)) ? 3*(1-u*u*(3-2*u)) : 0;
  });
  return <group ref={group} visible={false} rotation={[0,.16,0]} position={[-.22,.85,-1.32]} name="assay_backdrop">
    {[-1,1].map(sign=><mesh key={sign} position={[sign*.88,0,0]}><boxGeometry args={[1.76,1.7,.03]}/><meshStandardMaterial color={sign<0?'#f6f5ee':'#203042'} roughness={1}/></mesh>)}
    <mesh position={[0,-.81,0]}><boxGeometry args={[3.58,.08,.23]}/><meshStandardMaterial color="#73889c"/></mesh>
  </group>;
}
