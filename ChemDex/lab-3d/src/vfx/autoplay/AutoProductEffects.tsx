import {charSurface,fitCharToGlass} from './charSurface';
import {carbonColumn} from '../../science/carbonColumn';
import React, {useEffect, useMemo, useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {vesselLiquidSurfaceY} from '../../science/vesselGeometry';
import type {AutoExperiment} from './AutoExperiment';
import {getSoftParticleTexture} from '../textures';
import {vesselInterior,solidSceneVolume,vesselInnerRadius} from '../../science/vesselDimensions';

export const dryHeating = new Set(['cuoh2_decomp','nahco3_heat','caco3_heat','kclo3_decomp','kmno4_thermal','fe_s_combination','s_oxygen']);

// Track the mixed pile even while the reaction releases a trace of water.
// Some of these formulas have only an aqueous stock entry in the library.
const powders:Record<string,[number,string]>={
  'Cu(OH)2':[3.37,'#53b2e2'], CuO:[6.31,'#17181a'], NaHCO3:[2.2,'#f6f5ee'],
  Na2CO3:[2.54,'#f3f3ed'], CaCO3:[2.71,'#ede9df'], CaO:[3.34,'#e5ded0'],
  Fe:[7.87,'#77787c'], S:[2.07,'#f6d648'], FeS:[4.84,'#25252b'],
  KMnO4:[2.7,'#392448'], K2MnO4:[2.78,'#23583b'],
  KClO3:[2.32,'#f5f4ee'], KCl:[1.98,'#f2f3ed'], MnO2:[5.03,'#342f32']
};
function HeatedPowder({experiment:e}:{experiment:AutoExperiment}){
  const root=useRef<THREE.Group>(null);
  const material=useMemo(()=>new THREE.MeshStandardMaterial({roughness:1,flatShading:true}),[]);
  useEffect(()=>()=>material.dispose(),[material]);
  const shade=useMemo(()=>new THREE.Color(),[]);
  useFrame(()=>{
    if(!root.current)return;
    let volume=0, mass=0;
    for(const c of e.sample.contents){
      const spec=powders[c.formula];
      if(c.phase!=='s'||!spec||c.mass_g<=0)continue;
      volume+=c.mass_g/spec[0];
      mass+=c.mass_g;
      material.color.lerp(shade.set(spec[1]),c.mass_g/mass);
    }
    if(e.id==='fe_s_combination'){
      material.emissive.set('#ff541b');
      material.emissiveIntensity=e.phase==='react' ? 2.4*Math.sin(Math.PI*Math.sqrt(e.progress)) : 0;
    }
    root.current.visible=volume>1e-8;
    // Approximate a loosely packed cone with a 28 degree angle of repose.
    root.current.scale.setScalar(Math.cbrt(solidSceneVolume(e.sample,volume)/(.45*Math.PI*.53/3)));
  });
  return <group ref={root} position-y={-.959} visible={false}>
    <mesh material={material} position-y={.265}><coneGeometry args={[1,.53,25]}/></mesh>
    {Array.from({length:40},(_,i)=>{
      const r=Math.sqrt((i+.5)/40)*1.18;
      return <mesh key={i} material={material} position={[r*Math.cos(i*2.4),Math.max(.025,(1-r)*.53),r*Math.sin(i*2.4)]}
        scale={[.095,.056,.092]}><icosahedronGeometry args={[1,0]}/></mesh>;
    })}
  </group>;
}

export function ColdLight({experiment:e}:{experiment:Pick<AutoExperiment,'sample'|'coldLightPower'>}) {
  const { floorY } = vesselInterior(e.sample.type);
  const group=useRef<THREE.Group>(null), glow=useRef<THREE.MeshBasicMaterial>(null);
  const light=useRef<THREE.PointLight>(null), halo=useRef<THREE.SpriteMaterial>(null);
  const texture=useMemo(()=>getSoftParticleTexture(128),[]);
  useFrame(()=>{
    if(!group.current || !glow.current || !light.current || !halo.current)return;
    const height=vesselLiquidSurfaceY(e.sample)-floorY;
    const power=e.coldLightPower;
    group.current.visible=height>.002 && power>.001;
    const radius = .99 * vesselInnerRadius(e.sample.type, height);
    group.current.scale.set(radius, height, radius);
    glow.current.opacity=Math.min(.94,power*1.65);
    light.current.intensity=power*2.2;
    halo.current.opacity=power*.46;
  });
  return <group ref={group} position-y={floorY} visible={false}>
    <mesh position-y={.5} renderOrder={9} raycast={() => undefined}>
      <cylinderGeometry args={[1,1,1,64]}/>
      <meshBasicMaterial ref={glow} color="#1985ff" transparent depthWrite={false} toneMapped={false}/>
    </mesh>
    <sprite raycast={() => undefined} scale={[3.5,2.7,1]} position-y={.95} renderOrder={6}>
      <spriteMaterial ref={halo} map={texture} color="#40bfff" transparent blending={THREE.AdditiveBlending} depthWrite={false}/>
    </sprite>
    <pointLight ref={light} position-y={1.04} distance={3.4} color="#0073ff"/>
  </group>;
}

// Render a coherent, porous product instead of a second scattering suspension.
// Geometry is illustrative. Growth depends on inventory, never on frame count.
export function PorousProduct({experiment:e}:{experiment:Pick<AutoExperiment,'sample'|'id'>}){
  const {floorY,maximumRadius,topY}=vesselInterior(e.sample.type);
  const width=Math.min(1,maximumRadius);
  const vesselType=e.sample.type;
  const limitAt=useMemo(()=> (height:number) =>
    vesselInnerRadius(vesselType, Math.min(topY-floorY-.001, height+.001)), [vesselType,topY,floorY]);
  const lastFit=useRef(-1);
  const root=useRef<THREE.Group>(null);
  const garden=e.id.startsWith('chemical_garden_');
  const copper=e.id==='chemical_garden_cuso4';
  const volcano=e.id==='nh42cr2o7_volcano';
  const formula=garden?(copper?'CuSiO3':'CoSiO3'):volcano?'Cr2O3':'C';
  const forms=useMemo(()=>{
    if (!garden && !volcano) return [charSurface()];
    const count=garden?21:28;
    return Array.from({length:count},(_,i)=>{
      const a=i*2.39996, r=Math.sqrt((i+.3)/count);
      const x=Math.sin(a)*r, z=Math.cos(a)*r;
      const points=Array.from({length:22},(_,j)=>{
        const f=j/21;
        const drift=garden?.05:.025;
        const spread=garden?.22+f*.26:.37;
        return new THREE.Vector3(x*spread+drift*Math.sin(f*9+a)*f,
          f*(volcano?.88-.57*r+.19*Math.sin(i*5.31): .61+.31*Math.sin(i*5.31)),
          z*spread+drift*Math.cos(f*8+a)*f);
      });
      const path=new THREE.CatmullRomCurve3(points);
      const geometry=new THREE.TubeGeometry(path,36,garden?.024+.012*(i%4)/3:.114,10,false);
      const positions=geometry.getAttribute('position');
      for(let j=0;j<positions.count;j++){
        const v=new THREE.Vector3().fromBufferAttribute(positions,j);
        const f=Math.floor(j/11)/36, center=path.getPointAt(f);
        // Vary by position so adjacent rings do not form horizontal ridges.
        const noise=Math.sin(v.x*93+v.z*64+v.y*67+a)*Math.cos(v.z*129-v.y*37);
        const cap=garden?1:Math.min(1,Math.sqrt((1-f)*(volcano?6:12)));
        const offset=volcano ? .043*noise*Math.min(1,f*8,cap) : 0;
        v.sub(center).multiplyScalar((1+(volcano?.35:.2)*noise)*cap).add(center);
        v.y+=offset;
        positions.setXYZ(j,v.x,v.y,v.z);
      }
      geometry.computeVertexNormals();
      return geometry;
    });
  },[garden,volcano]);
  useEffect(()=>()=>forms.forEach(g=>g.dispose()),[forms]);
  useFrame(()=>{
    if(!root.current)return;
    let mass=0;
    for(const c of e.sample.contents)if(c.formula===formula && c.phase==='s' && (!c.location||c.location==='bulk'))mass+=c.mass_g;
    root.current.visible=mass>1e-7;
    if (!garden && !volcano) {
      const foam = carbonColumn(mass, e.sample.capacity_ml, maximumRadius, topY-floorY);
      if (mass>0 && (lastFit.current<0 || Math.abs(foam.height-lastFit.current)>.003)) {
        fitCharToGlass(forms[0] as THREE.LatheGeometry,foam.radius,foam.height,limitAt);
        lastFit.current=foam.height;
      }
      root.current.scale.set(foam.radius,foam.height,foam.radius);
      return;
    }
    const height=garden?Math.max(0,vesselLiquidSurfaceY(e.sample)-floorY-.02):.5;
    const growth=Math.min(1,Math.cbrt(mass/(volcano?.152:.14)));
    root.current.scale.set(width*growth,height*growth,width*growth);
  });
  const radius=garden?.29:volcano?.45:.235;
  return <group ref={root} position-y={floorY+.001} visible={false}>
    {(garden || volcano) && <mesh scale={[radius,.078,radius]} position-y={.012}>
      <sphereGeometry args={[1,22,10,0,Math.PI*2,0,Math.PI/2]}/>
      <meshStandardMaterial roughness={1} color={garden?(copper?'#175d77':'#523984'):volcano?'#2f482b':'#151417'}/>
    </mesh>}
    {forms.map((geometry,i)=><mesh key={i} geometry={geometry} renderOrder={garden ? 4 : 1}>
      <meshStandardMaterial color={garden?(copper?'#008eae':'#7656b0'):volcano?['#45713c','#385c30','#4a6839'][i%3]:'#ffffff'} vertexColors={!garden && !volcano}
        roughness={.92} side={THREE.DoubleSide} transparent={garden} opacity={garden ? .86 : 1}/>
    </mesh>)}
  </group>;
}
export function AutoProductEffects({experiment:e}:{experiment:AutoExperiment}) {
  if(dryHeating.has(e.id))return <HeatedPowder experiment={e}/>;
  if(e.coldLight)return <ColdLight experiment={e}/>;
  if(e.id.startsWith('chemical_garden_')||e.id==='carbon_snake_sucrose'||e.id==='nh42cr2o7_volcano')
    return <PorousProduct experiment={e}/>;
  return null;
}
