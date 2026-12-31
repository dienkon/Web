import { ColdLight, PorousProduct } from './autoplay/AutoProductEffects';
import { liveBurnState, liveBurns } from './observations/observations';
import { getSoftParticleTexture } from './textures';
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { simulationFrameDt } from '../core/clock';
import { useVesselVisualRuntime, useVesselVisualState, useVesselVisualStore } from '../simulation/render/VesselVisualContext';
import { VesselEffectsFrame } from '../simulation/render/VesselEffectsFrame';
import { vesselBodyTransform } from '../science/vesselScale';
import { vesselLiquidSurfaceY, vesselWorldLiquidSurfaceY, liquidGeometry } from '../science/vesselGeometry';
import { vesselContours } from '../science/vesselContours';
import { LAB_PHYSICS } from '../engine/interactionEngine';
import { Sparks } from './particles/Sparks';
import { Foam } from './particles/Foam';
import { SilverMirrorLayer, computeSilverMirrorReflectivity, vesselSilverMirrorMeniscusY } from '../components/three/SilverMirrorLayer';
import { DissolutionPlumeLayer, detectDissolutionPlumeState } from '../components/three/DissolutionPlumeLayer';
import { SubstanceReactionOverlay } from '../components/three/SubstanceReactionOverlay';
import { computeSubstanceOpticalSignature } from './substanceReactionEffects';
import { getVesselVisualChannels } from './visualChannels';
import { getReactionVfxRecipe, sampleRecipeProgress, type ReactionVfxRecipe } from './recipes/reactionVfx';
import { getGenericVfxRecipe } from './recipes/generic';
import { reactionIsEmitting, resolveReactionEmission } from './reactionActivity';
import { reactionSimulationEngine } from './reactions/ReactionSimulationEngine';
import { identifySpecies, sameMolecularFormula } from '../science/speciesIdentity';
import { NOOP_RAYCAST } from '../utils/raycast';
import type { VesselState, VesselType } from '../types/chemistry';

const FAST_CRYSTAL_NOISE_GLSL = /* glsl */ `
float fastCrystalNoise(vec3 p) {
  float a = sin(p.x * 1.13 + cos(p.y * 1.27 - p.z * 0.91)) * cos(p.z * 1.19 + sin(p.x * 0.83 + p.y * 1.07));
  float b = sin(p.y * 2.17 - p.x * 1.73 + cos(p.z * 1.89)) * cos(p.x * 1.91 + p.z * 1.57);
  return 0.55 * a + 0.45 * b;
}
`;

const sharedTransientLatheCache = new Map<string, { geometry: THREE.LatheGeometry; minY: number; maxY: number }>();

function getSharedTransientLathe(vesselType: VesselType, kind: 'outer_frost' | 'inner_sublimate') {
  const key = `${vesselType}:${kind}`;
  const cached = sharedTransientLatheCache.get(key);
  if (cached) return cached;
  const contour = kind === 'outer_frost' ? vesselContours(vesselType).outer : vesselContours(vesselType).inner;
  const pts = contour
    .filter(([r]) => r > 0.005)
    .map(([r, y]) => new THREE.Vector2(kind === 'outer_frost' ? r + 0.008 : Math.max(0.002, r - 0.0025), y));
  if (pts.length < 2) return null;
  const entry = {
    geometry: new THREE.LatheGeometry(pts, 32),
    minY: pts[0].y,
    maxY: pts[pts.length - 1].y,
  };
  sharedTransientLatheCache.set(key, entry);
  return entry;
}

/** Vessel-conforming outer frost sheath for genuine sub-zero endothermic cooling. */
const EndothermicFrostSheath = React.memo(function EndothermicFrostSheath({
  vesselId,
  vesselType,
  temperature_c,
}: {
  vesselId: string;
  vesselType: VesselType;
  temperature_c: number;
}) {
  const { geometry, bounds } = useMemo(() => {
    const entry = getSharedTransientLathe(vesselType, 'outer_frost');
    if (!entry) return { geometry: null, bounds: { minY: -1, maxY: 1 } };
    return { geometry: entry.geometry, bounds: { minY: entry.minY, maxY: entry.maxY } };
  }, [vesselType]);

  const frostStrength = Math.max(0.15, Math.min(1, (-temperature_c + 2) / 14));

  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      roughness: 0.88,
      metalness: 0.06,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uMinY = { value: bounds.minY };
      shader.uniforms.uMaxY = { value: bounds.maxY };
      shader.vertexShader = `
        varying vec3 vFrostLocal;
        ${shader.vertexShader}
      `.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vFrostLocal = position;
      `);
      shader.fragmentShader = `
        uniform float uMinY;
        uniform float uMaxY;
        varying vec3 vFrostLocal;
        ${FAST_CRYSTAL_NOISE_GLSL}
        ${shader.fragmentShader}
      `.replace('#include <alphamap_fragment>', `
        #include <alphamap_fragment>
        float span = max(0.01, uMaxY - uMinY);
        float hNorm = clamp((vFrostLocal.y - uMinY) / span, 0.0, 1.0);
        float verticalMask = 1.0 - smoothstep(0.52, 0.96, hNorm);
        float crystals = fastCrystalNoise(vFrostLocal * 16.0) * 0.3 + fastCrystalNoise(vFrostLocal * 38.0) * 0.18;
        diffuseColor.a = clamp((0.46 * diffuseColor.a + crystals * 0.25) * verticalMask, 0.0, 0.72);
      `).replace('#include <dithering_fragment>', `
        #include <dithering_fragment>
        float sparkle = smoothstep(0.28, 0.72, fastCrystalNoise(vFrostLocal * 55.0));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.95, 0.985, 1.0), 0.55 + sparkle * 0.35);
      `);
    };
    mat.customProgramCacheKey = () => 'chemlab_endothermic_frost_v2';
    return mat;
  }, [bounds.minY, bounds.maxY]);

  useEffect(() => () => { material.dispose(); }, [material]);

  if (!geometry) return null;
  return <mesh renderOrder={5} name={`vessel-frost-${vesselId}`} geometry={geometry} material={material} material-opacity={frostStrength} raycast={NOOP_RAYCAST} />;
});

/** Disappearing cross ('X') observation card beneath the flask for Na2S2O3 + acid turbidity kinetics. */
const DisappearingCrossDecal = React.memo(function DisappearingCrossDecal({
  vesselId,
  vesselType,
  contrast,
}: {
  vesselId: string;
  vesselType: VesselType;
  contrast: number;
}) {
  const { baseY, cardRadius } = useMemo(() => {
    const outer = vesselContours(vesselType).outer;
    const minY = outer.length ? outer[0][1] : liquidGeometry(vesselType).floorY - 0.02;
    const maxR = outer.reduce((m, [r]) => Math.max(m, r), 0.25);
    return { baseY: minY - 0.004, cardRadius: Math.max(0.14, maxR * 0.78) };
  }, [vesselType]);

  const material = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uContrast: { value: contrast },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uContrast;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;
          // Diagonal bold 'X' strokes
          float d1 = abs(vUv.x - vUv.y) * 0.7071;
          float d2 = abs(vUv.x + vUv.y) * 0.7071;
          float armLen = step(max(abs(vUv.x), abs(vUv.y)), 0.62);
          float stroke = (1.0 - smoothstep(0.075, 0.105, min(d1, d2))) * armLen;
          float border = smoothstep(0.90, 0.96, r) * (1.0 - smoothstep(0.96, 1.0, r));
          vec3 paper = vec3(0.97, 0.98, 0.99);
          vec3 ink = vec3(0.06, 0.08, 0.12);
          vec3 col = mix(paper, ink, clamp(stroke * uContrast + border * 0.35, 0.0, 1.0));
          gl_FragColor = vec4(col, 0.95);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    return mat;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    material.uniforms.uContrast.value = Math.max(0, Math.min(1, contrast));
  }, [material, contrast]);

  useEffect(() => () => { material.dispose(); }, [material]);

  return (
    <mesh
      name={`disappearing-cross-${vesselId}`}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, baseY, 0]}
      material={material}
      raycast={NOOP_RAYCAST}
      renderOrder={1}
    >
      <planeGeometry args={[cardRadius * 2, cardRadius * 2]} />
    </mesh>
  );
});

/** Cold-wall resublimated crystal frost/platelets (I2 dark violet plates or NH4Cl white frost) on upper inner glass. */
const WallSublimateSheath = React.memo(function WallSublimateSheath({
  vesselId,
  vesselType,
  coverage,
  color,
}: {
  vesselId: string;
  vesselType: VesselType;
  coverage: number;
  color: string;
}) {
  const { geometry, minY, maxY } = useMemo(() => {
    const entry = getSharedTransientLathe(vesselType, 'inner_sublimate');
    if (!entry) return { geometry: null, minY: -0.5, maxY: 0.5 };
    return entry;
  }, [vesselType]);

  const isIodine = color.toLowerCase() === '#581c87' || color.toLowerCase() === '#4c1d95';
  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: isIodine ? 0.22 : 0.78,
      metalness: isIodine ? 0.65 : 0.05,
      clearcoat: isIodine ? 0.85 : 0.15,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uMinY = { value: minY };
      shader.uniforms.uMaxY = { value: maxY };
      shader.uniforms.uCoverage = { value: coverage };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSubPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSubPos = position;');
      shader.fragmentShader = `
        uniform float uMinY;
        uniform float uMaxY;
        uniform float uCoverage;
        varying vec3 vSubPos;
        ${FAST_CRYSTAL_NOISE_GLSL}
        ${shader.fragmentShader}
      `.replace(
        '#include <alphamap_fragment>',
        `#include <alphamap_fragment>
        float h = clamp((vSubPos.y - uMinY) / max(0.01, uMaxY - uMinY), 0.0, 1.0);
        float upperBand = smoothstep(0.48, 0.66, h) * (1.0 - smoothstep(0.88, 0.98, h));
        float crystalNoise = smoothstep(0.15, 0.72, 0.5 + 0.5 * fastCrystalNoise(vSubPos * 34.0));
        diffuseColor.a *= clamp(uCoverage * upperBand * (0.35 + 0.65 * crystalNoise), 0.0, 0.88);`
      );
    };
    mat.customProgramCacheKey = () => `chemlab_wall_sublimate_v2_${isIodine ? 'i2' : 'salt'}`;
    return mat;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minY, maxY, isIodine, color]);

  useEffect(() => () => { material.dispose(); }, [material]);

  if (!geometry || coverage <= 0.01) return null;
  return <mesh renderOrder={4} name={`wall-sublimate-${vesselId}`} geometry={geometry} material={material} material-opacity={Math.min(0.9, coverage)} raycast={NOOP_RAYCAST} />;
});

export function detectDisappearingCrossState(vessel: VesselState, chActive: boolean, chContrast: number): { active: boolean; contrast: number } {
  if (chActive) return { active: true, contrast: chContrast };
  const rxnMatch = /thiosulfate_acid_clock|na2s2o3_(hcl|h2so4)/i.test(vessel.lastReactionId ?? '')
    || /thiosulfate_acid_clock|na2s2o3_(hcl|h2so4)/i.test(vessel.studioProgramId ?? '');
  const hasThiosulfate = vessel.contents.some(c => sameMolecularFormula(c.formula, 'Na2S2O3') && c.moles > 1e-9);
  const hasSulfurSol = vessel.contents.some(c => c.phase === 's' && sameMolecularFormula(c.formula, 'S') && c.mass_g > 1e-6);
  const hasAcidOrSalt = vessel.contents.some(c => ['HCl', 'H2SO4', 'NaCl', 'SO2'].some(f => sameMolecularFormula(c.formula, f)));
  if (!rxnMatch && !(hasThiosulfate && hasAcidOrSalt) && !(hasSulfurSol && hasAcidOrSalt)) {
    return { active: false, contrast: 1 };
  }
  const sulfur_g = vessel.contents
    .filter(c => c.phase === 's' && sameMolecularFormula(c.formula, 'S'))
    .reduce((s, c) => s + c.mass_g, 0);
  const vol_ml = Math.max(5, vessel.volume_ml || 50);
  const sulfurOpticalDepth = (sulfur_g / (vol_ml / 100)) * 9.5;
  const effectiveDepth = Math.max(sulfurOpticalDepth, (vessel.turbidity ?? 0) * 3.4);
  return { active: true, contrast: Math.max(0, Math.exp(-effectiveDepth)) };
}

export function detectSublimateState(vessel: VesselState, chCov: number, chCol: string): { coverage: number; color: string } {
  if (chCov > 0.02) return { coverage: chCov, color: chCol };
  const hasIodine = vessel.contents.some(c => sameMolecularFormula(c.formula, 'I2') && (c.phase === 's' || c.phase === 'g') && c.mass_g > 1e-4);
  if (hasIodine && vessel.temperature_c >= 42) {
    const cov = Math.min(0.85, (vessel.temperature_c - 40) / 55);
    return { coverage: cov, color: '#581c87' };
  }
  const hasNh4Cl = vessel.contents.some(c => sameMolecularFormula(c.formula, 'NH4Cl') && c.phase === 's' && c.mass_g > 1e-4);
  if (hasNh4Cl && vessel.temperature_c >= 140) {
    const cov = Math.min(0.82, (vessel.temperature_c - 135) / 120);
    return { coverage: cov, color: '#f8fafc' };
  }
  return { coverage: 0, color: '#f8fafc' };
}

/**
 * Detects colorless NO(g) oxidizing into warm reddish-brown NO2(g) strictly upon meeting ambient O2 at an open vessel rim (2NO + O2 -> 2NO2).
 */
export function detectMouthNo2Oxidation(
  vessel: Pick<VesselState, 'isSealed' | 'gasFlux' | 'hasGas' | 'lastReactionId' | 'studioProgramId' | 'environment' | 'effectsEnvironment'>,
  kinetics?: { reactionId?: string; progress?: number }
): { active: boolean; intensity: number } {
  if (vessel.isSealed) return { active: false, intensity: 0 };
  const o2 = vessel.effectsEnvironment?.oxygenFraction ?? vessel.environment?.oxygenFraction ?? 0.2095;
  if (!(o2 > 0.05)) return { active: false, intensity: 0 };
  const noFlux = vessel.gasFlux?.generated_mol_s?.NO ?? 0;
  if (noFlux > 1e-8) {
    return { active: true, intensity: Math.max(0.32, Math.min(0.95, 0.35 + noFlux * 1200)) };
  }
  const rxnId = kinetics?.reactionId ?? '';
  if (/cu_hno3_dil|fe_hno3_dil|ag_hno3_dil|no_air/i.test(rxnId)) {
    const prog = kinetics?.progress ?? 0;
    if (prog > 0.01 && prog < 0.98) {
      const bell = Math.sin(Math.min(1, prog) * Math.PI);
      return { active: true, intensity: Math.max(0.28, 0.85 * bell) };
    }
  }
  return { active: false, intensity: 0 };
}

/**
 * Detects cold concentrated oxidizing acid passivation (Fe, Al, Cr in cold conc. HNO3 or H2SO4 at T < 45 °C).
 */
export function detectPassivationSheenState(
  vessel: Pick<VesselState, 'temperature_c' | 'contents' | 'substances'>,
  channelSheen: number
): { active: boolean; strength: number } {
  if (channelSheen > 0.05) {
    return { active: true, strength: Math.min(1, channelSheen) };
  }
  if (vessel.temperature_c >= 45) {
    return { active: false, strength: 0 };
  }
  const hasPassivableMetal = vessel.contents.some(
    c => c.phase === 's' && c.mass_g > 1e-4 && ['Fe', 'Al', 'Cr'].includes(identifySpecies(c.formula).formula)
  );
  if (!hasPassivableMetal) return { active: false, strength: 0 };
  const hasConcOxidizingAcid =
    vessel.contents.some(c => {
      const id = identifySpecies(c.formula);
      return c.moles > 1e-5 && id.concentration === 'concentrated' && (id.formula === 'HNO3' || id.formula === 'H2SO4');
    }) ||
    vessel.substances.some(s => {
      const id = identifySpecies(s);
      return id.concentration === 'concentrated' && (id.formula === 'HNO3' || id.formula === 'H2SO4');
    });
  if (!hasConcOxidizingAcid) return { active: false, strength: 0 };
  return { active: true, strength: 0.72 };
}

/** Billowing reddish-brown NO -> NO2 oxidation halo restricted to the upper vessel mouth where NO contacts air. */
const MouthOxidationHalo = React.memo(function MouthOxidationHalo({
  vesselId,
  vesselType,
  intensity,
}: {
  vesselId: string;
  vesselType: VesselType;
  intensity: number;
}) {
  const visualStore = useVesselVisualStore();
  const visualRuntime = useVesselVisualRuntime();
  const timeRef = useRef(0);

  const { mouthY, mouthR } = useMemo(() => {
    const inner = vesselContours(vesselType).inner;
    const top = inner.at(-1) ?? [0.22, 0.45];
    return { mouthR: Math.max(0.08, top[0]), mouthY: top[1] };
  }, [vesselType]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: intensity },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    uniforms.uIntensity.value = intensity;
  }, [uniforms, intensity]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        varying vec3 vHaloPos;
        varying vec2 vHaloUv;
        void main() {
          vHaloPos = position;
          vHaloUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        varying vec3 vHaloPos;
        varying vec2 vHaloUv;
        ${FAST_CRYSTAL_NOISE_GLSL}
        void main() {
          // vHaloUv.y = 0 sits just inside the upper neck (colorless NO); vHaloUv.y > 0.25 meets air O2 -> brown NO2
          float airContact = smoothstep(0.08, 0.42, vHaloUv.y) * (1.0 - smoothstep(0.75, 1.0, vHaloUv.y));
          float plumeNoise = 0.5 + 0.5 * fastCrystalNoise(vec3(vHaloPos.x * 7.5, vHaloPos.y * 6.0 - uTime * 1.35, vHaloPos.z * 7.5));
          float wisp = 0.5 + 0.5 * fastCrystalNoise(vec3(vHaloPos.xz * 14.0, uTime * 0.9));
          float alpha = clamp(uIntensity * airContact * (0.35 + 0.65 * plumeNoise * wisp), 0.0, 0.76);
          if (alpha < 0.01) discard;
          vec3 no2Deep = vec3(0.54, 0.18, 0.06);
          vec3 no2Warm = vec3(0.72, 0.31, 0.08);
          gl_FragColor = vec4(mix(no2Deep, no2Warm, plumeNoise), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }, [uniforms]);

  useEffect(() => () => { material.dispose(); }, [material]);

  useFrame((_, delta) => {
    const st = visualStore.getState();
    const dt = simulationFrameDt(delta, { timeScale: st.timeScale, isSimulationPaused: st.isSimulationPaused });
    timeRef.current = visualRuntime?.elapsed?.() ?? timeRef.current + dt;
    uniforms.uTime.value = timeRef.current;
  });

  return (
    <mesh
      name={`mouth-no2-halo-${vesselId}`}
      position={[0, mouthY + 0.035, 0]}
      material={material}
      raycast={NOOP_RAYCAST}
      renderOrder={5}
    >
      <cylinderGeometry args={[mouthR * 1.42, mouthR * 0.88, 0.24, 28, 1, true]} />
    </mesh>
  );
});

/** Subtle iridescent oxide barrier sheen on passivated Fe/Al/Cr in cold concentrated oxidizing acid. */
const PassivationBarrierSheen = React.memo(function PassivationBarrierSheen({
  vesselId,
  vesselType,
  strength,
}: {
  vesselId: string;
  vesselType: VesselType;
  strength: number;
}) {
  const { floorY, radius } = useMemo(() => {
    const fY = liquidGeometry(vesselType).floorY;
    const inner = vesselContours(vesselType).inner;
    const baseR = inner.find(([r]) => r > 0.02)?.[0] ?? 0.18;
    return { floorY: fY + 0.012, radius: Math.max(0.06, baseR * 0.62) };
  }, [vesselType]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: { uStrength: { value: strength } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uStrength;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;
          float ring = smoothstep(0.15, 0.68, r) * (1.0 - smoothstep(0.78, 1.0, r));
          vec3 oxideSteel = vec3(0.64, 0.74, 0.86);
          vec3 thinFilm = vec3(0.48, 0.62, 0.92);
          float alpha = clamp(uStrength * (0.22 * (1.0 - r) + 0.48 * ring), 0.0, 0.55);
          gl_FragColor = vec4(mix(oxideSteel, thinFilm, r), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    material.uniforms.uStrength.value = strength;
  }, [material, strength]);

  useEffect(() => () => { material.dispose(); }, [material]);

  return (
    <mesh
      name={`passivation-sheen-${vesselId}`}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, floorY, 0]}
      material={material}
      raycast={NOOP_RAYCAST}
      renderOrder={3}
    >
      <planeGeometry args={[radius * 2, radius * 2]} />
    </mesh>
  );
});

/** Smooth blackbody incandescence halo + local point light for high-temperature solid combustion (Mg, Fe, C, thermite). */
const IncandescentGlowLight = React.memo(function IncandescentGlowLight({
  vesselId,
  vesselType,
  glow,
  dazzlingWhite,
  colorOverride,
  height,
}: {
  vesselId: string;
  vesselType: VesselType;
  glow: number;
  dazzlingWhite: boolean;
  colorOverride?: string;
  height?: number;
}) {
  const floorY = useMemo(() => liquidGeometry(vesselType).floorY + 0.08, [vesselType]);
  const color = colorOverride || (dazzlingWhite ? '#fffbeb' : '#fb923c');
  const clamped = Math.min(1.8, Math.max(0.05, glow));
  return (
    <group name={`incandescent-glow-${vesselId}`} position={[0, height ?? floorY, 0]}>
      {height !== undefined && <sprite scale={clamped * (color === '#a8dbff' ? 1.5 : .7)} renderOrder={7} raycast={NOOP_RAYCAST}>
        <spriteMaterial color={color} map={getSoftParticleTexture(128)} blending={THREE.AdditiveBlending}
          transparent opacity={Math.min(.8,clamped*.56)} depthWrite={false} />
      </sprite>}
      <pointLight color={color} intensity={clamped * (dazzlingWhite ? 3.4 : 2.1)} distance={1.85} decay={2} />
      <mesh raycast={NOOP_RAYCAST} renderOrder={6}>
        <sphereGeometry args={[dazzlingWhite ? 0.078 : 0.06, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={Math.min(0.88, clamped * 0.65)} depthWrite={false} />
      </mesh>
    </group>
  );
});

/** The same read-only per-vessel effects in either scene. */
export function SharedVesselTransientEffects({ vesselId, recipe, frame = 'scene' }: {
  vesselId: string; recipe?: ReactionVfxRecipe; frame?: 'scene' | 'body';
}) {
  const runtime = useVesselVisualRuntime();
  const vessel = useVesselVisualState(state => state.vessels[vesselId]);
  const kinetics = useVesselVisualState(state => state.activeKinetics[vesselId]);
  const dissolvingEntries = useVesselVisualState(state => state.dissolvingSubstances?.[vesselId]);
  const paused = useVesselVisualState(state => state.isSimulationPaused);
  if (!vessel || vessel.isShattered) return null;
  const activeRecipe = recipe ?? (kinetics?.reactionId ? getReactionVfxRecipe(kinetics.reactionId) : null)
    ?? getGenericVfxRecipe(null, vessel);
  const sampled = sampleRecipeProgress(activeRecipe, kinetics?.progress ?? 1);
  const emission = resolveReactionEmission(vessel, kinetics, paused);
  const controller = runtime?.externallyStepped ? undefined : reactionSimulationEngine.getRuntime(vesselId);
  const channels = getVesselVisualChannels(vesselId);

  const activeRxId = kinetics?.reactionId ?? vessel.lastReactionId ?? '';
  const porous = !runtime?.externallyStepped && /^(chemical_garden_cuso4|chemical_garden_cocl2|carbon_snake_sucrose|nh42cr2o7_volcano)$/.test(activeRxId);
  const profile = liveBurns.get(activeRxId);
  const burn = profile && reactionIsEmitting(kinetics) ? liveBurnState(profile, kinetics!.progress) : null;
  const hasSparks = !profile && reactionIsEmitting(kinetics) && (
    activeRecipe.sparks?.active
    || !!controller?.customData?.hasSparks
    || /thermite|na_cl2|f2_water|al_i2/i.test(activeRxId)
  );
  const foamRate = vessel.volume_ml > 0.5 && emission.running
    ? sampled.foamRate > 0 ? sampled.foamRate : activeRecipe.foam?.active ? 20 : 0 : 0;
  const opticalSig = computeSubstanceOpticalSignature(vessel, kinetics, dissolvingEntries);
  const hasFrost = (vessel.temperature_c <= 0
    && (activeRecipe.specialEffect === 'frost'
      || Boolean(kinetics?.program?.visual?.timeline?.some(item => item.atom === 'endothermicFrost'))))
    || opticalSig.thermalMist.frostCoverage > 0.08;
  const hasFoam = (vessel.foam_ml ?? 0) > 0.05 || foamRate > 0;
  const mirrorReflectivity = computeSilverMirrorReflectivity(vessel, channels.wallMirrorReflectivity);
  const hasMirror = mirrorReflectivity > 0.01;
  const crossState = detectDisappearingCrossState(vessel, channels.disappearingCrossActive, channels.disappearingCrossContrast);
  const sublimateState = detectSublimateState(vessel, channels.wallSublimateCoverage, channels.wallSublimateColor);
  const hasSublimate = sublimateState.coverage > 0.015;
  const plumeState = detectDissolutionPlumeState(vessel, dissolvingEntries);
  const mouthNo2 = detectMouthNo2Oxidation(vessel, kinetics);
  const passivationState = detectPassivationSheenState(vessel, channels.passivationSheen);
  const coldLight = kinetics?.reactionId === 'luminol_chemiluminescence' && !runtime?.externallyStepped;
  const power = coldLight && vessel.volume_ml > .05
    ? Math.min(1, kinetics.progress * kinetics.duration * 3) * (1 - kinetics.progress) ** 1.4 : 0;
  // An open gas pulse may have finished before the first display frame.
  // Its O2 receipt lasts one chemistry step, so the flash cannot replay.
  const contactFlash = !runtime?.externallyStepped && activeRxId === 'f2_water_hypergolic'
    && (vessel.gasFlux?.generated_mol_s.O2 ?? 0) > 0;
  const blackbodyGlow = activeRxId === 'luminol_chemiluminescence' ? 0 : contactFlash ? 1.25 : profile ? (burn?.light ?? 0) * 1.6 : channels.blackbodyGlow > 0.04
    ? channels.blackbodyGlow
    : emission.running && /mg_o2|mg_co2|fe_o2|c_o2|thermite|boron_methanol|red_p_o2|white_p4|li_o2|na_cl2|f2_water|al_i2|h2_o2_pop/i.test(kinetics?.reactionId ?? '')
      ? 1.05
      : 0;
  const isMagnesiumWhite = /mg_o2|mg_co2|mg_/i.test(activeRxId)
    || vessel.contents.some(c => sameMolecularFormula(c.formula, 'Mg'));
  const resolvedGlowColor = channels.blackbodyColor && channels.blackbodyColor !== '#fb923c'
    ? channels.blackbodyColor
    : /boron_methanol/i.test(activeRxId)
      ? '#22c55e'
      : /luminol/i.test(activeRxId)
        ? '#38bdf8'
        : /li_o2/i.test(activeRxId)
          ? '#ef4444'
          : /red_p_o2|white_p4|thermite/i.test(activeRxId)
            ? '#fef08a'
            : /na_cl2/i.test(activeRxId)
              ? '#fbbf24'
              : /h2_o2_pop/i.test(activeRxId)
                ? '#60a5fa'
                : undefined;
  const hasSubstanceOverlay = opticalSig.plumeRibbons.active
    || opticalSig.bottomLeaching.active
    || opticalSig.phaseInterface.active
    || opticalSig.meniscusOxidation.active
    || opticalSig.crystalGlint.active
    || opticalSig.surfaceEffervescence.active
    || (opticalSig.thermalMist.dewCoverage > 0.08 && opticalSig.thermalMist.frostCoverage <= 0.05)
    || (opticalSig.thermalMist.mode !== 'none' && opticalSig.thermalMist.intensity > 0.14);

  const body = vesselBodyTransform(vessel);
  const bodyEffects = (
    <>
      {porous && <PorousProduct experiment={{id:activeRxId,sample:vessel}} />}
      {power > .001 && <ColdLight experiment={{sample:vessel, coldLightPower:power}} />}
      {burn && blackbodyGlow > .04 && (profile === 'luminousFlame' || profile === 'blueFlame' || profile === 'sulfur' || profile === 'borate') &&
        <group position-y={vesselLiquidSurfaceY(vessel)}>
          {Array.from({length:7}, (_, i) => (
            <sprite key={i} position-y={.24 + i * .1} scale={[.68 - .073 * i, .68, 1]}
              renderOrder={7} raycast={NOOP_RAYCAST}>
              <spriteMaterial map={getSoftParticleTexture(128)} color={i ? burn.color : '#aadaff'}
                opacity={Math.min(1, blackbodyGlow) * (.83 - i * .085)} transparent depthWrite={false} toneMapped={false} />
            </sprite>
          ))}
        </group>}
      {hasFoam && <Foam vesselId={vesselId} capacity_ml={vessel.capacity_ml} active />}
      {hasFrost
        && <EndothermicFrostSheath vesselId={vesselId} vesselType={vessel.type} temperature_c={vessel.temperature_c} />}
      {hasMirror
        && <SilverMirrorLayer vesselId={vesselId} vesselType={vessel.type} reflectivity={mirrorReflectivity} meniscusY={vesselSilverMirrorMeniscusY(vessel)} />}
      {crossState.active
        && <DisappearingCrossDecal vesselId={vesselId} vesselType={vessel.type} contrast={crossState.contrast} />}
      {hasSublimate
        && <WallSublimateSheath vesselId={vesselId} vesselType={vessel.type} coverage={sublimateState.coverage} color={sublimateState.color} />}
      {plumeState.active
        && <DissolutionPlumeLayer vesselId={vesselId} vesselType={vessel.type} capacity_ml={vessel.capacity_ml} color={plumeState.color} strength={plumeState.strength} />}
      {hasSubstanceOverlay
        && <SubstanceReactionOverlay vesselId={vesselId} vesselType={vessel.type} capacity_ml={vessel.capacity_ml} signature={opticalSig} />}
      {mouthNo2.active
        && <MouthOxidationHalo vesselId={vesselId} vesselType={vessel.type} intensity={mouthNo2.intensity} />}
      {passivationState.active
        && <PassivationBarrierSheen vesselId={vesselId} vesselType={vessel.type} strength={passivationState.strength} />}
      {blackbodyGlow > 0.04
        && <IncandescentGlowLight vesselId={vesselId} vesselType={vessel.type} glow={blackbodyGlow} dazzlingWhite={isMagnesiumWhite} colorOverride={burn?.color ?? resolvedGlowColor}
          height={contactFlash ? vesselLiquidSurfaceY(vessel) : profile ? profile === 'flash' ? liquidGeometry(vessel.type).floorY + liquidGeometry(vessel.type).height * .28
            : liquidGeometry(vessel.type).floorY + .09 : undefined} />}
    </>
  );
  const hasBodyEffects = porous || power > .001 || hasFoam || hasFrost || hasMirror || crossState.active || hasSublimate
    || plumeState.active || hasSubstanceOverlay || mouthNo2.active || passivationState.active || blackbodyGlow > 0.04;
  const sceneEffects = (
    <>
      {hasSparks && <Sparks origin={[0, vesselWorldLiquidSurfaceY(vessel), 0]}
        groundY={(runtime?.benchY ?? LAB_PHYSICS.TABLE_SURFACE_Y) - vessel.position[1]}
        rate={activeRecipe.sparks?.rate || 30} burstCount={activeRecipe.sparks?.burstCount || 15}
        color={activeRecipe.sparks?.color || (controller?.customData?.sparkColor as string) || '#f59e0b'} active />}
    </>
  );
  return <group name={`vessel-transient-effects-${vesselId}`}>
    {frame === 'body'
      ? <>{hasBodyEffects && bodyEffects}<group position={[0, -body.offsetY / body.scale, 0]} scale={1 / body.scale}>{sceneEffects}</group></>
      : <>{hasBodyEffects && <VesselEffectsFrame vessel={vessel}>{bodyEffects}</VesselEffectsFrame>}{sceneEffects}</>}
  </group>;
}
