import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { VesselState } from '../../types/chemistry';
import { createPowderPileGeometry } from '../../science/powderPileGeometry';
import { solidSceneVolume, vesselInterior } from '../../science/vesselDimensions';
import { useVesselVisualState } from '../../simulation/render/VesselVisualContext';
import { getNoiseTexture, getSoftParticleTexture } from '../../vfx/textures';
import { coilSegments, ironCoilPath, ironTip } from '../../vfx/ironCoil';

/** A single wetted bed. Volume follows the sum of the two crystal volumes.
 * The blue front is illustrative; no independent rigid crystals are spawned. */
export function HydratingPowder({ vessel }: { vessel: VesselState }) {
  const dry = vessel.contents.find(c => c.formula === 'CuSO4 (solid)' && c.phase === 's');
  const wet = vessel.contents.find(c => c.formula === 'CuSO4·5H2O' && c.phase === 's');
  const fraction = (wet?.moles ?? 0) / Math.max(1e-15, (wet?.moles ?? 0) + (dry?.moles ?? 0));
  const volume = solidSceneVolume(vessel, ((dry?.mass_g ?? 0) / 3.6 + (wet?.mass_g ?? 0) / 2.28) / 0.55);
  const geometry = useMemo(() => createPowderPileGeometry(vessel.type, volume, 0.7), [volume, vessel.type]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const noise = useMemo(() => getNoiseTexture(128, 128), []);
  const uniforms = useMemo(() => ({ wet: { value: 0 }, radius: { value: 1 } }), []);
  uniforms.wet.value = fraction;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  uniforms.radius.value = Math.max(0.001, geometry.boundingBox!.max.x);
  return <mesh name="copper_sulfate_powder" geometry={geometry}>
    <meshStandardMaterial color="#f5f3ed" roughness={0.83} bumpMap={noise} bumpScale={0.004}
      onBeforeCompile={shader => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = 'varying vec2 bedXZ;\n' + shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nbedXZ = position.xz;');
        shader.fragmentShader = 'varying vec2 bedXZ; uniform float wet; uniform float radius;\n' +
          shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            vec2 p = bedXZ/radius;
            float grain = fract(sin(dot(floor(p*160.),vec2(12.9898,78.233)))*43758.5453);
            // Derivative filtering preserves grains up close without distant shimmer.
            float detail = 1.0 - smoothstep(0.35, 1.2, length(fwidth(p)) * 160.0);
            grain = mix(0.5,grain,detail);
            float front = sqrt(clamp(wet,0.0,1.0)) * 1.24 - 0.1 - length(p) + 0.09*(grain-0.5);
            diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.012,0.21,0.62),smoothstep(-0.05,0.05,front)) * (0.87+grain*0.23);`);
      }}/>
  </mesh>;
}

/** Dry chamber, viewed through the same vessel on both benches. The coil
 * rests on the glass. The reaction front recedes towards its supported end. */
export function IronChamber({ vessel }: { vessel: VesselState }) {
  const kinetics = useVesselVisualState(state => state.activeKinetics[vessel.id]);
  const wire = vessel.contents.find(c => c.formula === 'Fe (wire)' && c.phase === 's');
  const chloride = vessel.contents.find(c => c.formula === 'FeCl3' && c.phase === 's');
  const chlorine = vessel.contents.find(c => c.formula === 'Cl2' && c.phase === 'g');
  const progress = (chloride?.moles ?? 0) / Math.max(1e-12, (wire?.moles ?? 0) + (chloride?.moles ?? 0));
  const glow = kinetics && progress > 0 && progress < 0.999 ? Math.pow(Math.sin(Math.PI * progress), 0.32) : 0;
  const { floorY } = vesselInterior(vessel.type);
  const texture = useMemo(() => getSoftParticleTexture(64), []);
  const coil = useMemo(() => new THREE.TubeGeometry(ironCoilPath, coilSegments, .013, 10, false), []);
  useEffect(() => () => coil.dispose(), [coil]);
  const fraction = 1 - progress;
  coil.setDrawRange(0, 60 * Math.round(coilSegments * fraction));
  const tip = ironTip(progress);
  return <group name="iron_chlorine_chamber" position={[0, floorY, 0]}>
    {!!wire && wire.mass_g > 1e-8 && <>
      <mesh position-y={.002} rotation-x={-Math.PI/2} renderOrder={1}>
        <planeGeometry args={[.83,.83]}/>
        <meshBasicMaterial color="#1c242a" map={texture} transparent depthWrite={false} opacity={Math.min(.36, fraction*2)}/>
      </mesh>
      <mesh geometry={coil}>
        <meshStandardMaterial color="#727985" roughness={0.35} metalness={0.78} emissive="#ff5e12" emissiveIntensity={glow * 1.2}/>
      </mesh>
    </>}
    {glow > 0 && <group position={tip}>
      <pointLight color="#ff8c29" distance={1.75} intensity={glow * 0.9} />
      <sprite scale={[0.94,0.94,1]} renderOrder={7}><spriteMaterial map={texture} color="#ff922b" opacity={0.84 * glow} transparent blending={THREE.AdditiveBlending} depthWrite={false}/></sprite>
      <mesh><sphereGeometry args={[0.042,16,12]}/><meshBasicMaterial color="#fff5c5" toneMapped={false}/></mesh>
    </group>}
    {chlorine && chlorine.moles > 1e-9 && <mesh position={[0,0.94,0]} renderOrder={4}>
      <cylinderGeometry args={[0.925,0.92,1.87,64]}/>
      <meshBasicMaterial color="#bacc31" transparent depthWrite={false} opacity={Math.min(0.32, chlorine.moles * 92)}/>
    </mesh>}
    {progress > 0 && <mesh position={[0,0.88,0]} renderOrder={5}>
      <cylinderGeometry args={[0.94,0.93,1.48,64,1,true]}/>
      <meshStandardMaterial color="#783516" roughness={0.95} side={THREE.BackSide} transparent depthWrite={false}
        opacity={0.65 * progress} map={texture}/>
    </mesh>}
  </group>;
}
