import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VesselState, VesselType } from '../../types/chemistry';
import { vesselContours } from '../../science/vesselContours';
import { vesselLiquidSurfaceY, liquidGeometry } from '../../science/vesselGeometry';
import { sameMolecularFormula } from '../../science/speciesIdentity';

const silverMirrorLatheCache = new Map<VesselType, THREE.LatheGeometry>();
function getCachedSilverMirrorLathe(vesselType: VesselType): THREE.LatheGeometry | null {
  const existing = silverMirrorLatheCache.get(vesselType);
  if (existing) return existing;
  const inner = vesselContours(vesselType).inner;
  const pts = inner
    .filter(([r]) => r >= 0)
    .map(([r, y]) => new THREE.Vector2(Math.max(0.001, r - 0.0018), y));
  if (pts.length < 2) return null;
  const geo = new THREE.LatheGeometry(pts, 40);
  silverMirrorLatheCache.set(vesselType, geo);
  return geo;
}

export function computeSilverMirrorReflectivity(vessel: VesselState, channelReflectivity = 0): number {
  let agMass_g = 0;
  let hasAmmoniacalOrOrganicContext = false;
  for (const item of vessel.contents) {
    if (item.phase === 's' && sameMolecularFormula(item.formula, 'Ag')) {
      agMass_g += item.mass_g;
    }
    if (
      /Ag\(NH3\)2|NH3|NH4OH|C6H12O6|CH3CHO|HCHO|HCOOH|HCOONH4|CH3COONH4/i.test(item.formula)
    ) {
      hasAmmoniacalOrOrganicContext = true;
    }
  }
  const explicitMirror =
    vessel.precipitateMorphology?.toUpperCase() === 'SILVER_MIRROR' ||
    vessel.precipitateMorphology?.toUpperCase() === 'METALLIC_FILM' ||
    /tollens|silver_mirror|trang_bac|tráng bạc/i.test(vessel.lastReactionId ?? '') ||
    /tollens|silver_mirror/i.test(vessel.studioProgramId ?? '');

  if (channelReflectivity > 0.01 && !explicitMirror) {
    return Math.min(0.96, channelReflectivity);
  }
  if (agMass_g <= 1e-5 || (!explicitMirror && !hasAmmoniacalOrOrganicContext)) {
    return 0;
  }
  // Smooth Beer-like metallic film build-up: ~0.04 g Ag already forms an opaque 100 nm mirror coat on a test tube wall
  // A stale intermediate timeline sample must not dim the completed film.
  const deposit = Math.min(0.95, 1 - Math.exp(-agMass_g / 0.025));
  return channelReflectivity > 0.01 ? Math.max(deposit, Math.min(0.96, channelReflectivity)) : deposit;
}

/**
 * Conforming inner-wall reflective silver mirror coating (`metallic_film`) for Tollens reactions.
 * Built from the vessel's exact inner lathe contour and clipped smoothly at the wetted meniscus height.
 */
export const SilverMirrorLayer = React.memo(function SilverMirrorLayer({
  vesselId,
  vesselType,
  reflectivity,
  meniscusY,
}: {
  vesselId: string;
  vesselType: VesselType;
  reflectivity: number;
  meniscusY: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uMeniscusY: { value: meniscusY },
      uFloorY: { value: liquidGeometry(vesselType).floorY },
      uReflectivity: { value: reflectivity },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [vesselType]
  );

  const geometry = useMemo(() => getCachedSilverMirrorLathe(vesselType), [vesselType]);

  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#f1f5f9',
      metalness: 0.98,
      roughness: 0.05,
      clearcoat: 0.95,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      envMapIntensity: 2.35,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMirrorPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMirrorPos = position;');
      shader.fragmentShader = `
        uniform float uMeniscusY;
        uniform float uFloorY;
        uniform float uReflectivity;
        varying vec3 vMirrorPos;
        float silverMicroGrain(vec3 p) {
          float g1 = sin(p.x * 24.0 + cos(p.y * 29.0 + p.z * 21.0));
          float g2 = cos(p.z * 37.0 - sin(p.x * 31.0 - p.y * 35.0));
          return 0.5 * (g1 * g2);
        }
        ${shader.fragmentShader}
      `.replace(
        '#include <alphamap_fragment>',
        `#include <alphamap_fragment>
        float wetBand = 1.0 - smoothstep(uMeniscusY - 0.015, uMeniscusY + 0.025, vMirrorPos.y);
        float microGrain = 0.91 + 0.09 * silverMicroGrain(vMirrorPos);
        // Slightly denser silver nucleation near bottom & meniscus edge during early plating
        float meniscusEdge = smoothstep(uMeniscusY - 0.05, uMeniscusY - 0.008, vMirrorPos.y) * wetBand;
        // Authentic Tollens two-stage optical shift: early colloidal silver deposits show warm smoky-pewter
        // metallic film before coalescing into bright mirror-chrome Ag at mature coverage.
        float mirrorMaturity = smoothstep(0.18, 0.62, uReflectivity);
        vec3 colloidalTint = vec3(0.46, 0.43, 0.39);
        diffuseColor.rgb = mix(colloidalTint, diffuseColor.rgb, mirrorMaturity);
        float coverage = clamp(uReflectivity * wetBand * microGrain + meniscusEdge * uReflectivity * 0.08, 0.0, 0.97);
        diffuseColor.a *= coverage;`
      ).replace(
        '#include <opaque_fragment>',
        `// Broad overhead panels reflected in the plated wall. The dark bench
        // alone offers little contrast under the reduced lighting preset.
        vec3 silverRay = reflect(-normalize(vViewPosition), normal);
        float panel = 1.0 - smoothstep(0.12, 0.21, abs(silverRay.x + 0.42));
        float strip = 1.0 - smoothstep(0.04, 0.095, abs(silverRay.x - 0.62));
        float wall = smoothstep(0.005, 0.04, vMirrorPos.y - uFloorY);
        vec3 reflected = vec3(0.68,0.79,0.91) * (0.12 + 1.4*panel + 0.9*strip);
        outgoingLight = mix(outgoingLight, reflected, 0.86 * mirrorMaturity * wall);
        #include <opaque_fragment>`
      );
    };
    mat.customProgramCacheKey = () => 'chemlab_tollens_silver_mirror_v3';
    return mat;
  }, [uniforms]);

  useEffect(() => () => { material.dispose(); }, [material]);

  useFrame(() => {
    uniforms.uMeniscusY.value = meniscusY;
    uniforms.uReflectivity.value = reflectivity;
  });

  if (!geometry || reflectivity <= 0.01) return null;
  return (
    <mesh
      ref={meshRef}
      name={`silver_mirror_wall_${vesselId}`}
      geometry={geometry}
      material={material}
      renderOrder={5}
    />
  );
});

export function vesselSilverMirrorMeniscusY(vessel: VesselState): number {
  const floor = liquidGeometry(vessel.type).floorY;
  return Math.max(floor + 0.08, vesselLiquidSurfaceY(vessel) + 0.015);
}
