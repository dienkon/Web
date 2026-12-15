import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { liquidLevelForVolume } from '../../science/vesselDimensions';

// The work area stays clear for robot paths. Batch the fixed fittings so each
// rack, drawer pull and bottle rib does not cost a separate draw every frame.
function fittings() {
  const parts:THREE.BufferGeometry[]=[];
  function add(g:THREE.BufferGeometry, color:string, x:number,y:number,z:number) {
    const m=g.index ? g.toNonIndexed() : g;
    m.deleteAttribute('uv');
    const rgb=new THREE.Color(color), colors=new Float32Array(m.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
    m.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push(m.translate(x,y,z));
  }
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z);
  const cyl=(x:number,y:number,z:number,r:number,h:number,c:string,top=r)=>add(new THREE.CylinderGeometry(top,r,h,28),c,x,y,z);
  const steel='#81939b', trim='#48606b', enamel='#d4e2e6', dark='#1b3442';
  box(0,-.27,0,23,.50,12,trim);
  box(0,-.15,0,23.05,.08,12.02,steel);
  box(0,-4,0,22.7,7,11.6,'#43616a');
  box(0,-7.65,0,56,.12,52,'#8398a0');
  box(0,4,-12,50,26,.25,'#bbced2');
  box(0,0,-10,44,.32,3.5,trim);
  // Glazed shelving, drawer fronts, opaque plinth and stainless pulls
  for(let i=-5;i<=5;i++){
    const x=i*3.8;
    box(x,-3.8,-9.7,3.74,7.2,2.4,'#577685');
    for(let j=0;j<3;j++){
      box(x,-1.37-j*2.28,-8.4,3.71,2.22,.18,'#8ca9b2');
      box(x,-.73-j*2.28,-8.2,1.38,.10,.17,steel);
    }
    box(x,6.4,-11,3.72,5.4,1.05,enamel);
    box(x,6.55,-10.44,3.28,4.4,.06,'#7595a3');
    for(const y of [4.48,6.6,8.7]) box(x,y,-10.3,3.35,.08,.26,'#bbd4db');
    box(x+1.53,4.95,-10.29,.07,.66,.10,trim);
    box(x,3.53,-10.93,3.8,.18,2.0,trim);
    if(i%2){
      box(x,1.6,-11.78,1.32,.75,.1,enamel);
      for(const dx of [-.3,.3])for(const dz of [-.07,.07]) box(x+dx+dz,1.6,-11.7,.045,.14,.05,trim);
    }
  }
  // Sink and bent faucet at the rear of the working area
  box(6,.025,-4.4,3.5,.05,2.13,steel);box(6,.054,-4.4,3.28,.016,1.95,dark);
  cyl(6,.97,-5.67,.074,1.94,steel);cyl(6,.21,-5.67,.15,.42,trim);
  add(new THREE.TorusGeometry(.53,.074,10,32,Math.PI).rotateY(Math.PI/2),steel,6,1.94,-5.14);
  cyl(6,1.77,-4.61,.085,.35,steel);
  for(const s of [-1,1]){
    cyl(6+.6*s,.14,-5.67,.14,.28,steel);
    cyl(6+.6*s,.3,-5.67,.16,.08,s<0?'#9c4637':'#2f6b9b');
  }
  // Rear rail and two-tier rack with stoppered test tubes
  box(0,.17,-5.94,23,.36,.12,'#435965');
  for(const y of [.09,.79,1.33])box(3.16,y,-4.36,2.79,.09,.83,'#647e88');
  for(const x of [1.83,4.48])box(x,.74,-4.36,.10,1.45,.84,'#384e5a');
  for(let i=0;i<6;i++){
    const x=2.11+i*.42;
    cyl(x,1.09,-4.36,.148,1.88,'#9ebbc4');
    cyl(x,2.01,-4.36,.17,.08,enamel);
    cyl(x,2.12,-4.36,.165,.17,i<3?'#1b6484':'#927155');
    cyl(x,1.69,-4.36,.151,.37,'#e1e5df');
    cyl(x,.42,-4.36,.15,.54,i===1?'#558789':i===3?'#b39862':'#7e9da9');
  }
  for(let i=0;i<4;i++){
    const x=-6.3+1.1*i, z=-4.3, h=i<2?1.84:1.44, r=i<2?.49:.43;
    const tint=i%2?'#663d26':'#744329';
    cyl(x,h/2,z,r,h,tint);cyl(x,h+.13,z,r,.26,tint,.245);cyl(x,h+.32,z,.234,.17,tint);
    cyl(x,h+.49,z,.31,.28,i%2?trim:'#235075');
    for(let j=0;j<22;j++){
      const a=j*Math.PI/11;
      cyl(x+.305*Math.sin(a),h+.49,z+.305*Math.cos(a),.013,.24,'#3c5666');
    }
    cyl(x,h*.54,z,r+.005,h*.58,'#dedfd5');
    cyl(x,h*.75,z,r+.009,.075,i%2?'#338b87':'#c18c4d');
    for(let j=0;j<4;j++)box(x,h*.60-j*.081,z+r+.014,j===3?.23:.42,j===0?.046:.014,.012,trim);
  }
  const geometry=mergeGeometries(parts)!;
  parts.forEach(g=>g.dispose());
  return geometry;
}

function worktop() {
  const c=document.createElement('canvas'); c.width=2048;c.height=1024;
  const ctx=c.getContext('2d')!;
  const g=ctx.createRadialGradient(1060,530,80,1060,530,1100);
  g.addColorStop(0,'#98aab0');g.addColorStop(.5,'#85979e');g.addColorStop(1,'#687e89');
  ctx.fillStyle=g;ctx.fillRect(0,0,c.width,c.height);
  const pixels=ctx.getImageData(0,0,c.width,c.height);
  let seed=31;
  for(let i=0;i<pixels.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=((seed>>>24)-128)*.046+(seed%79===0?20:0);
    for(let j=0;j<3;j++)pixels.data[i+j]+=noise;
  }
  ctx.putImageData(pixels,0,0);
  for(const [x,z,w,d] of [[-4.65,-4.3,2.97,.83],[3.16,-4.36,2,.72],[6,-4.4,2.5,1.5]]){
    ctx.save();ctx.translate((x/23+.5)*2048,(z/12+.5)*1024);ctx.scale(w*90,d*86);
    const shade=ctx.createRadialGradient(0,0,.03,0,0,1);
    shade.addColorStop(0,'#132536ba');shade.addColorStop(.64,'#1831478a');shade.addColorStop(1,'#13253600');
    ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export const AutoLaboratory=React.memo(function AutoLaboratory(){
  const geometry=useMemo(fittings,[]), map=useMemo(worktop,[]);
  useEffect(()=>()=>{geometry.dispose();map.dispose()},[geometry,map]);
  return <group name="auto_laboratory" rotation-y={.56}>
    <mesh geometry={geometry}><meshStandardMaterial vertexColors metalness={.12} roughness={.52}/></mesh>
    <mesh rotation-x={-Math.PI/2}><planeGeometry args={[23,12]}/><meshStandardMaterial map={map} roughness={.63}/></mesh>
    <mesh position={[0,3.39,-10.34]}><boxGeometry args={[26,.045,.25]}/><meshBasicMaterial color="#fff6e0"/></mesh>
  </group>;
});

export function ReceiverScale(){
  const texture=useMemo(()=>{
    const c=document.createElement('canvas');c.width=192;c.height=768;
    const ctx=c.getContext('2d')!;ctx.fillStyle='#f5ffff';ctx.font='bold 30px Arial';
    for(let ml=25;ml<=250;ml+=25){
      const y=(1-liquidLevelForVolume('beaker',ml,250))*384;
      ctx.fillRect(100,y,ml%50===0?78:42,5);
      if(ml%50===0)ctx.fillText(String(ml),32,y+12);
    }
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
  },[]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  return <mesh renderOrder={10}><cylinderGeometry args={[1.004,1.004,2,28,1,true,1.03,.50]}/>
    <meshBasicMaterial map={texture} transparent opacity={.8} depthWrite={false}/></mesh>;
}
