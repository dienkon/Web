import * as THREE from 'three';

// One continuous, pitted surface. Build once and grow via the parent transform.
export function charSurface() {
  const rings=72, slices=48;
  const shape = new THREE.LatheGeometry(Array.from({length:rings+1},(_,j)=>{
    const y=j/rings;
    const dome=Math.sqrt(Math.max(0,1-Math.max(0,(y-.76)/.24)**2));
    return new THREE.Vector2(.211*dome*(1-.08*y),y);
  }),slices);
  const points=shape.attributes.position;
  const colors=new Float32Array(points.count*3);
  for(let i=0;i<points.count;i++){
    const a=Math.floor(i/(rings+1))*Math.PI*2/slices;
    const y=points.getY(i);
    const hash=Math.sin((i%(rings+1))*29.351+(Math.floor(i/(rings+1))%slices)*16.372)*30137.62;
    const pore=hash-Math.floor(hash)-.5;
    const ridge=Math.sin(a*4+y*7)*Math.sin(y*16-a*3);
    const radius=1+.070*ridge+.123*pore+.04*Math.cos(a*6-y*24);
    const rim=Math.min(1, (1-y)*9);
    points.setXYZ(i,points.getX(i)*radius-.048*y*y,
      y+.014*pore*rim*Math.min(1,y*12),points.getZ(i)*radius+.015*Math.sin(y*5));
    const shade=.014+.021*pore*rim+.003*ridge*rim;
    colors.set([shade,shade*.90,shade*.84],i*3);
  }
  shape.setAttribute('color',new THREE.BufferAttribute(colors,3));
  shape.computeVertexNormals();
  return shape;
}
