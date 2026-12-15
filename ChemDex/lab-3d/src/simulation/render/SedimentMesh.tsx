import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SedimentBedState } from '../core/SimulationTypes';
import { useVesselVisualStore } from './VesselVisualContext';
import { vesselInterior } from '../../science/vesselDimensions';
import { createSedimentGeometry } from '../effects/sedimentGeometry';
import { createClippedSedimentGeometry } from '../effects/clippedSedimentGeometry';
import { getNoiseTexture } from '../../vfx/textures';
import { sedimentBedOptics, type SedimentOpticalCohort } from '../../science/sedimentOptics';
import { getPrecipitateProfile } from '../core/SimulationConfig';
import { NOOP_RAYCAST } from '../../utils/raycast';

export interface SedimentMeshProps {
  vesselId: string;
  baseY: number;
  radius: number;
  sedimentBed?: SedimentBedState;
  readOpticalCohorts?: () => Iterable<SedimentOpticalCohort>;
}

interface StrataUniforms {
  uStrataCount: { value: number };
  uFloorCoord: { value: number };
  uTopCoord: { value: number };
  uNormal: { value: THREE.Vector3 };
  uStrataTops: { value: THREE.Vector4 };
  uColor0: { value: THREE.Color };
  uColor1: { value: THREE.Color };
  uColor2: { value: THREE.Color };
  uColor3: { value: THREE.Color };
}

/**
 * 3D Physical sediment bed accumulating on the vessel floor, supporting both
 * single-species beds and multi-layer density-stratified precipitate beds.
 */
export const SedimentMesh = React.memo(function SedimentMesh({
  vesselId,
  baseY: _baseY,
  radius: _radius,
  sedimentBed,
  readOpticalCohorts
}: SedimentMeshProps) {
  const store = useVesselVisualStore();
  const meshRef = useRef<THREE.Mesh>(null);
  const colorObj = useRef(new THREE.Color('#f8fafc'));
  const geometryRef = useRef<THREE.BufferGeometry | null>(null);
  const geometryKey = useRef('');
  const texture = useMemo(() => getNoiseTexture(128, 128), []);

  const strataUniforms = useMemo<StrataUniforms>(() => ({
    uStrataCount: { value: 0 },
    uFloorCoord: { value: -0.5 },
    uTopCoord: { value: -0.4 },
    uNormal: { value: new THREE.Vector3(0, 1, 0) },
    uStrataTops: { value: new THREE.Vector4(1, 1, 1, 1) },
    uColor0: { value: new THREE.Color('#f8fafc') },
    uColor1: { value: new THREE.Color('#f8fafc') },
    uColor2: { value: new THREE.Color('#f8fafc') },
    uColor3: { value: new THREE.Color('#f8fafc') },
  }), []);

  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.85,
      metalness: 0.08,
      bumpMap: texture,
      bumpScale: 0.003,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, strataUniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSedimentLocalPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSedimentLocalPos = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vSedimentLocalPos;
          uniform float uStrataCount;
          uniform float uFloorCoord;
          uniform float uTopCoord;
          uniform vec3 uNormal;
          uniform vec4 uStrataTops;
          uniform vec3 uColor0;
          uniform vec3 uColor1;
          uniform vec3 uColor2;
          uniform vec3 uColor3;
          // Lock grain contrast to the glass rather than screen pixels or
          // the lathe UV seam. The physical height is still set by packed mass.
          float bedHash(vec2 p) {
            vec3 v = fract(p.xyx * vec3(.1031,.11369,.13787));
            v += dot(v, v.yzx + 19.19);
            return fract((v.x+v.y)*v.z);
          }
          float bedNoise(vec2 p) {
            vec2 cell=floor(p), f=fract(p);
            f=f*f*(3.0-2.0*f);
            return mix(mix(bedHash(cell),bedHash(cell+vec2(1,0)),f.x),
                       mix(bedHash(cell+vec2(0,1)),bedHash(cell+vec2(1,1)),f.x),f.y);
          }`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if (uStrataCount > 1.5) {
            float span = max(1e-4, uTopCoord - uFloorCoord);
            float h = clamp((dot(vSedimentLocalPos, uNormal) - uFloorCoord) / span, 0.0, 1.0);
            float soft = 0.035;
            vec3 stratCol = uColor0;
            stratCol = mix(stratCol, uColor1, smoothstep(uStrataTops.x - soft, uStrataTops.x + soft, h));
            if (uStrataCount > 2.5) {
              stratCol = mix(stratCol, uColor2, smoothstep(uStrataTops.y - soft, uStrataTops.y + soft, h));
            }
            if (uStrataCount > 3.5) {
              stratCol = mix(stratCol, uColor3, smoothstep(uStrataTops.z - soft, uStrataTops.z + soft, h));
            }
            diffuseColor.rgb = stratCol;
          }
          vec2 p=vSedimentLocalPos.xz + vSedimentLocalPos.y * vec2(.47,.31);
          float coarse = bedNoise(p*6.0);
          float clump = bedNoise(p*24.0+coarse*2.4);
          float speck = mix(bedNoise(p*136.0),.5,smoothstep(.004,.014,length(fwidth(p))));
          float packing = .36*coarse + .38*clump + .26*speck;
          diffuseColor.rgb *= .53 + .67*packing + .15*speck;
          diffuseColor.a *= smoothstep(.095,.49,packing);`
        );
    };
    mat.customProgramCacheKey = () => 'chemlab_stratified_sediment_v2';
    return mat;
  }, [texture, strataUniforms]);

  useEffect(() => () => {
    geometryRef.current?.dispose();
    material.dispose();
  }, [material]);

  useFrame(() => {
    if (!meshRef.current) return;
    const thickness = sedimentBed?.thickness || 0;
    const amount = sedimentBed?.amount_g || 0;

    if (amount <= 1e-9 || thickness <= 0) {
      meshRef.current.visible = false;
      return;
    }

    const vessel = store.getState().vessels[vesselId];
    // Match the dry-residue handoff in SolidContentsRenderer; otherwise a
    // 0.05–0.2 mL specimen has neither a physical bed nor a fallback solid.
    if (!vessel || vessel.isShattered || vessel.volume_ml <= 0.05) { meshRef.current.visible = false; return; }
    const floor = vesselInterior(vessel.type).floorY;
    const plane = sedimentBed?.surfacePlane;
    const qThick = Math.max(1, Math.round(thickness * 400));
    const key = plane
      ? `${vessel.type}:${Math.round(plane.normal[0] * 400)}:${Math.round(plane.normal[1] * 400)}:${Math.round(plane.normal[2] * 400)}:${Math.round(plane.offset * 400)}`
      : `${vessel.type}:${qThick}`;
    if (key !== geometryKey.current) {
      const geometry = plane && (plane.normal[1] <= 0 || Math.hypot(plane.normal[0], plane.normal[2]) > 1e-8)
        ? createClippedSedimentGeometry(vessel.type, plane)
        : createSedimentGeometry(vessel.type, plane ? plane.offset / plane.normal[1] : floor + thickness);
      geometryRef.current?.dispose();
      geometryRef.current = geometry;
      meshRef.current.geometry = geometry;
      geometryKey.current = key;
    }
    meshRef.current.visible = true;

    const strata = sedimentBed?.strata;
    if (strata && strata.length >= 2) {
      const count = Math.min(4, strata.length);
      strataUniforms.uStrataCount.value = count;
      if (plane) {
        strataUniforms.uNormal.value.set(plane.normal[0], plane.normal[1], plane.normal[2]).normalize();
        strataUniforms.uTopCoord.value = plane.offset;
        strataUniforms.uFloorCoord.value = plane.offset - Math.max(1e-4, thickness);
      } else {
        strataUniforms.uNormal.value.set(0, 1, 0);
        strataUniforms.uFloorCoord.value = floor;
        strataUniforms.uTopCoord.value = floor + thickness;
      }
      const colors = [strataUniforms.uColor0.value, strataUniforms.uColor1.value, strataUniforms.uColor2.value, strataUniforms.uColor3.value];
      const tops: [number, number, number, number] = [1, 1, 1, 1];
      for (let i = 0; i < count; i++) {
        colors[i].set(strata[i].color);
        tops[i] = i === count - 1 ? 1.0 : strata[i].cumulativeFractionTop;
      }
      strataUniforms.uStrataTops.value.set(tops[0], tops[1], tops[2], tops[3]);
      material.color.set('#ffffff');
    } else {
      strataUniforms.uStrataCount.value = 0;
      if (sedimentBed?.color) {
        colorObj.current.set(sedimentBed.color);
        material.color.copy(colorObj.current);
      }
    }

    material.roughness = sedimentBed?.roughness ?? 0.85;
    material.metalness = sedimentBed?.metalness ?? 0;
    material.opacity = sedimentBedOptics(vessel, floor + thickness, readOpticalCohorts?.() ?? [{ mass_g: amount,
      profile: getPrecipitateProfile(vessel.precipitateSubstance ?? '', vessel.precipitateMorphology) }]).opacity;
  });

  // Composite through the liquid (body 2, meniscus 3) instead of painting
  // an opaque disk over the near wall of the transparent liquid.
  return <mesh ref={meshRef} name={`sediment_bed_${vesselId}`} material={material} raycast={NOOP_RAYCAST} visible={false} renderOrder={1} />;
});
