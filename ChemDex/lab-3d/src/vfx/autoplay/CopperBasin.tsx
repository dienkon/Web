import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { AutoExperiment } from './AutoExperiment';

// Porcelain dish with a parabolic interior. V varies as depth squared.
// The last view is magnified. Individual growth sites are illustrative.
export function CopperBasin({ experiment: e }: {experiment: AutoExperiment}) {
  const root = useRef<THREE.Group>(null), pool = useRef<THREE.Group>(null);
  const crystals = useRef<THREE.InstancedMesh>(null);
  const surface = useRef<THREE.MeshStandardMaterial>(null);
  const saturated = useMemo(()=>new THREE.Color('#0063bc'),[]);
  const pose = useMemo(()=>new THREE.Object3D(),[]);
  const [profile,water] = useMemo(()=>{
    const points = Array.from({length:41},(_,i)=>new THREE.Vector2(i/40,.42*(i/40)**2));
    const outer = points.map(p=>new THREE.Vector2(p.x*1.036,p.y-.044)).reverse();
    return [[...points,...outer],points];
  },[]);
  const solid = useMemo(()=>{
    const shape = new THREE.Shape();
    shape.moveTo(-.46,-.26); shape.lineTo(.21,-.26); shape.lineTo(.46,.26); shape.lineTo(-.21,.26); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape,{depth:.27,bevelThickness:.053,bevelSize:.046,bevelSegments:1});
    geo.rotateX(-Math.PI/2);
    return geo;
  },[]);
  React.useEffect(()=>()=>solid.dispose(),[solid]);
  useFrame(()=>{
    const r=e.recovery;
    root.current!.visible=!!r;
    if (!r) return;
    const amount = Math.max(.00001,e.sample.volume_ml/r.initialVolume);
    const radius=.88*Math.pow(amount,.25);
    pool.current!.scale.set(radius,radius*radius,radius);
    surface.current!.color.set('#5ac6ed').lerp(saturated,r.saturation);
    surface.current!.opacity=.58-.32*Math.min(1,r.crystalMg/100);
    const grains=crystals.current!;
    grains.visible = r.crystals>0;
    if (!grains.visible) return;
    const size=.084*Math.cbrt(r.crystalMg/123);
    for(let i=0;i<22;i++){
      const a=i*2.399963, d=.217*Math.sqrt(i/22);
      pose.position.set(d*Math.cos(a),.42*d*d+.002,d*Math.sin(a));
      pose.rotation.set(.13*Math.sin(i*2),a*2.13,.09*Math.cos(i));
      const scale=size*(1.05+.29*Math.cos(17*i));
      pose.scale.set(scale,scale*(.93+.28*Math.sin(5*i)),scale);
      pose.updateMatrix(); grains.setMatrixAt(i,pose.matrix);
    }
    grains.instanceMatrix.needsUpdate=true;
  });
  return <group name="copper_crystallization_bath" ref={root} visible={false}>
    <mesh position={[0,.44,0]}><cylinderGeometry args={[.885,.85,.8,64,1,true]}/>
      <meshStandardMaterial color="#adcfef" transparent opacity={.27} side={THREE.DoubleSide} depthWrite={false}/></mesh>
    <mesh position={[0,.31,0]}><cylinderGeometry args={[.847,.83,.51,64]}/>
      <meshStandardMaterial color="#87cbe5" transparent opacity={.45} depthWrite={false}/></mesh>
    <mesh position={[0,.84,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.884,.023,10,64]}/><meshStandardMaterial color="#a1babe" metalness={.4}/></mesh>
    <group position={[0,.59,0]}>
      <mesh><latheGeometry args={[profile,80]}/><meshStandardMaterial color="#faf9ef" roughness={.32} side={THREE.DoubleSide}/></mesh>
      <mesh position={[0,.403,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[1.014,.029,12,80]}/><meshStandardMaterial color="#fffef5"/></mesh>
      <group ref={pool} position={[0,.0016,0]}>
        <mesh><latheGeometry args={[water,72]}/><meshBasicMaterial color="#1284cf" transparent opacity={.42} side={THREE.DoubleSide} depthWrite={false}/></mesh>
        <mesh position={[0,.42,0]} rotation={[-Math.PI/2,0,0]} renderOrder={5}><circleGeometry args={[1,80]}/>
          <meshStandardMaterial ref={surface} transparent depthWrite={false} roughness={.23}/></mesh>
      </group>
      <instancedMesh ref={crystals} args={[solid,undefined,22]} frustumCulled={false}>
        <meshStandardMaterial color="#0561dd" roughness={.16} metalness={.18} flatShading/>
      </instancedMesh>
    </group>
  </group>;
}
