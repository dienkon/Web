import React, {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {useAppStore} from '../store/useAppStore';
import {vesselWorldDimensions} from '../science/vesselScale';
import {LAB_GEOMETRY} from '../core/labGeometry';
import type {VesselState} from '../types/chemistry';

const {tableTop_scene:top,tableHalfWidth_scene:width,tableHalfDepth_scene:depth}=LAB_GEOMETRY;
const noHit=()=>{};

// A single unlit material on the largest surface avoids a normal texture,
// environment lookups and three light evaluations for every software pixel.
export function SlateSurface(){
  return <shaderMaterial vertexShader={`
    varying vec3 locationOnBench;
    void main(){
      locationOnBench = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
    }
  `} fragmentShader={`
    varying vec3 locationOnBench;
    void main(){
      vec2 p=locationOnBench.xz*vec2(.068,.125);
      float light=max(0.,1.-dot(p,p)*.65);
      float edge=smoothstep(.12,.17,locationOnBench.y);
      vec3 slate=mix(vec3(.008,.016,.032),vec3(.033,.058,.092),light);
      gl_FragColor=vec4(slate*(.62+.38*edge),1.);
      #include <colorspace_fragment>
    }
  `}/>;
}

const supported=new Set(['beaker','flask','cylinder','volumetric_flask']);
export function contactRadius(v:VesselState, dimensions=vesselWorldDimensions(v)) {
  if(v.isShattered || !supported.has(v.type))return 0;
  const {baseRadius,bottomY}=dimensions;
  const [x,y,z]=v.position, q=v.physicalMotion?.rotation;
  const up=q ? 1-2*(q[0]*q[0]+q[2]*q[2]) : Math.cos(v.rotationZ??0);
  if(up<.995 || Math.abs(y+bottomY-top)>.065)return 0;
  return Math.max(0,Math.min(baseRadius,(width-Math.abs(x))/1.65,(depth-Math.abs(z))/1.65));
}

// Only update instance buffers when the footprint changes. This also avoids
// recomputing lathe dimensions on each chemistry tick.
export const BenchContacts=React.memo(function BenchContacts(){
  const ids=useAppStore(s=>s.vesselIds);
  const mesh=useRef<THREE.InstancedMesh>(null);
  const matrix=useMemo(()=>new THREE.Matrix4(),[]);
  const footprints=useMemo(()=>ids.filter(id=>!id.startsWith('lesson_vessel_')).map(id=>({
    id, type:'', capacity:0, x:0, z:0, radius:0,
    dimensions:undefined as ReturnType<typeof vesselWorldDimensions>|undefined,
  })),[ids]);
  useFrame(()=>{
    const target=mesh.current;
    if(!target)return;
    const {vessels,vesselPourAnimation}=useAppStore.getState();
    let dirty=target.userData.footprints!==footprints;
    for(const entry of footprints){
      const v=vessels[entry.id];
      if(!v || entry.id===vesselPourAnimation?.fromId || !supported.has(v.type)){
        if(entry.radius){entry.radius=0;dirty=true;}
        continue;
      }
      if(entry.type!==v.type || entry.capacity!==v.capacity_ml || !entry.dimensions){
        entry.type=v.type;
        entry.capacity=v.capacity_ml;
        entry.dimensions=vesselWorldDimensions(v);
      }
      const radius=contactRadius(v,entry.dimensions);
      const x=v.position[0], z=v.position[2];
      if(radius===entry.radius && (!radius || (x===entry.x && z===entry.z)))continue;
      entry.radius=radius;
      entry.x=x;
      entry.z=z;
      dirty=true;
    }
    if(!dirty)return;
    target.userData.footprints=footprints;
    let count=0;
    for(const {radius,x,z} of footprints){
      if(!(radius>0))continue;
      const size=3.3*radius;
      matrix.set(size,0,0,x,0,0,1,top+.004,0,-size,0,z,0,0,0,1);
      target.setMatrixAt(count++,matrix);
    }
    target.count=count;
    target.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={mesh} args={[undefined,undefined,Math.max(1,ids.length)]} frustumCulled={false} raycast={noHit}>
    <planeGeometry/>
    <shaderMaterial transparent depthWrite={false} vertexShader={`
      varying vec2 footprint;
      void main(){
        footprint=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `} fragmentShader={`
      varying vec2 footprint;
      void main(){
        float r=length(footprint);
        float edge=1.-smoothstep(.0,.087,abs(r-.28));
        float penumbra=1.-smoothstep(.18,.48,length(footprint+vec2(.032,-.036)));
        gl_FragColor=vec4(.001,.003,.008,.32*penumbra+.37*edge);
        #include <colorspace_fragment>
      }
    `}/>
  </instancedMesh>;
});
