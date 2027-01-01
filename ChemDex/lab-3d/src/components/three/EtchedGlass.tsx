import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { GLASS_BANDS } from '../../engine/glassEtch';
import { vesselInterior } from '../../science/vesselDimensions';
import type { VesselState } from '../../types/chemistry';

// The wall follows the same inner contour used to compute the liquid level.
// Etching lives in local glass coordinates, independently of the next fill.
export function EtchedGlass({ vessel }: { vessel: VesselState }) {
  const interior = vesselInterior(vessel.type);
  const geometry = useMemo(
    () =>
      new THREE.LatheGeometry(
        interior.points.map(([r, y]) => new THREE.Vector2(r * 0.998, y + 0.0004)),
        64,
      ),
    [interior],
  );
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        uniforms: {
          levels: { value: new Float32Array(GLASS_BANDS) },
          floorY: { value: interior.floorY },
          height: { value: interior.height },
          wetLimit: { value: interior.floorY },
        },
        vertexShader: `
      varying vec3 localPoint;
      void main(){localPoint=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
    `,
        fragmentShader: `
      varying vec3 localPoint;
      uniform float levels[${GLASS_BANDS}],floorY,height,wetLimit;
      float grain(vec3 p){
        vec3 h=fract(floor(p)*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      void main(){
        float y=localPoint.y;
        if(y>wetLimit+.002)discard;
        float band=clamp((y-floorY)/height*${GLASS_BANDS}.0-.5,0.,${GLASS_BANDS - 1}.0);
        int lo=int(floor(band));
        float damage=mix(levels[lo],levels[min(lo+1,${GLASS_BANDS - 1})],fract(band));
        float rough=grain(localPoint*153.)*.67+grain(localPoint*49.)*.33;
        float limit=1.-smoothstep(wetLimit-.007,wetLimit+.002,y);
        float alpha=damage*limit*(.25+.18*rough);
        gl_FragColor=vec4(mix(vec3(.56,.66,.72),vec3(.92,.96,1.),rough),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
      }),
    [interior],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const state = vessel.glassEtch;
  if (!state) return null;
  material.uniforms.levels.value.set(state.bands);
  material.uniforms.wetLimit.value = state.highWaterY;
  return (
    <mesh
      geometry={geometry}
      material={material}
      name={'etched-glass-' + vessel.id}
      renderOrder={5}
      raycast={() => {}}
    />
  );
}
