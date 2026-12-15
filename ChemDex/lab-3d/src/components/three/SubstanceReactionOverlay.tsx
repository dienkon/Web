import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { simulationFrameDt } from '../../core/clock';
import { useVesselVisualRuntime, useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { SimulationEngine } from '../../simulation/core/SimulationEngine';
import { liquidGeometry, liquidLevelForVolume } from '../../science/vesselDimensions';
import { vesselContours } from '../../science/vesselContours';
import { liquidSurfaceVolume } from '../../engine/waterPhase';
import { getSoftParticleTexture } from '../../vfx/textures';
import { useQualityStore } from '../../vfx/quality';
import { NOOP_RAYCAST } from '../../utils/raycast';
import type { VesselType } from '../../types/chemistry';
import type {
  SubstanceOpticalSignature,
  CrystalGlintHabit,
  EffervescenceStyle,
} from '../../vfx/substanceReactionEffects';

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();

const overlayLatheCache = new Map<string, { geometry: THREE.LatheGeometry; floorY: number; minY: number; maxY: number }>();

function getSharedOverlayLathe(vesselType: VesselType, role: 'inner_plume' | 'inner_leach' | 'outer_dew') {
  const key = `${vesselType}:${role}`;
  const cached = overlayLatheCache.get(key);
  if (cached) return cached;
  const floorY = liquidGeometry(vesselType).floorY;
  const contours = vesselContours(vesselType);
  const src = role === 'outer_dew' ? contours.outer : contours.inner;
  const pts = src
    .filter(([r]) => r > 0.004)
    .map(([r, y]) => {
      if (role === 'outer_dew') return new THREE.Vector2(r + 0.006, y);
      // Hug the actual inner glass contour (0.986-0.990) so plumes & leaching clouds fill
      // the liquid volume edge-to-edge without any artificial floating cylinder air gap.
      const scale = role === 'inner_leach' ? 0.986 : 0.990;
      return new THREE.Vector2(Math.max(0.003, r * scale), y);
    });
  if (pts.length < 2) return null;
  const entry = {
    geometry: new THREE.LatheGeometry(pts, 32),
    floorY,
    minY: pts[0].y,
    maxY: pts[pts.length - 1].y,
  };
  overlayLatheCache.set(key, entry);
  return entry;
}

function getVesselInnerRadiusAtY(vesselType: VesselType, y: number): number {
  const inner = vesselContours(vesselType).inner;
  if (!inner.length) return 0.18;
  if (y <= inner[0][1]) return Math.max(0.04, inner[0][0]);
  for (let i = 1; i < inner.length; i++) {
    const [r0, y0] = inner[i - 1];
    const [r1, y1] = inner[i];
    if (y <= y1 && y1 > y0) {
      const t = (y - y0) / (y1 - y0);
      return Math.max(0.04, r0 + (r1 - r0) * t);
    }
  }
  return Math.max(0.04, inner[inner.length - 1][0]);
}

/**
 * Volumetric 3D swirling chemical plume filaments inside the liquid volume
 * (FeCl3+KSCN crimson tendrils, Phenolphthalein+NaOH fuchsia clouds, CuSO4+NH3 royal-blue waves,
 * PbI2 golden clouds, I2+Starch indigo bloom, leaching rises, and emulsion-clearing wisps).
 */
const ReagentPlumeSwirl = React.memo(function ReagentPlumeSwirl({
  vesselId,
  vesselType,
  capacity_ml,
  color,
  secondaryColor,
  intensity,
  swirlSpeed,
  style,
}: {
  vesselId: string;
  vesselType: VesselType;
  capacity_ml: number;
  color: string;
  secondaryColor: string;
  intensity: number;
  swirlSpeed: number;
  style: SubstanceOpticalSignature['plumeRibbons']['style'];
}) {
  const visualRuntime = useVesselVisualRuntime();
  const visualStore = useVesselVisualStore();
  const timeRef = useRef(0);
  const swirlRef = useRef(0);

  const { geometry, floorY } = useMemo(() => {
    const entry = getSharedOverlayLathe(vesselType, 'inner_plume');
    if (!entry) return { geometry: null, floorY: liquidGeometry(vesselType).floorY };
    return { geometry: entry.geometry, floorY: entry.floorY };
  }, [vesselType]);

  const styleCode =
    style === 'complex_tendril' ? 1
    : style === 'precipitate_cloud' ? 2
    : style === 'redox_wave' ? 3
    : style === 'leaching_rise' ? 4
    : style === 'emulsion_clear' ? 5
    : 0;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSwirl: { value: 0 },
      uFloorY: { value: floorY },
      uFillY: { value: floorY + 0.1 },
      uIntensity: { value: intensity },
      uStyle: { value: styleCode },
      uPrimaryColor: { value: new THREE.Color(color) },
      uSecondaryColor: { value: new THREE.Color(secondaryColor) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [floorY]
  );

  useEffect(() => {
    uniforms.uPrimaryColor.value.set(color);
    uniforms.uSecondaryColor.value.set(secondaryColor);
    uniforms.uIntensity.value = intensity;
    uniforms.uStyle.value = styleCode;
  }, [uniforms, color, secondaryColor, intensity, styleCode]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        varying vec3 vViewNormal;
        varying vec3 vViewPos;
        void main() {
          vLocalPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = mvPos.xyz;
          vViewNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSwirl;
        uniform float uFloorY;
        uniform float uFillY;
        uniform float uIntensity;
        uniform float uStyle;
        uniform vec3 uPrimaryColor;
        uniform vec3 uSecondaryColor;
        varying vec3 vLocalPos;
        varying vec3 vViewNormal;
        varying vec3 vViewPos;

        // Ultra-fast analytical 3D fluid curl noise (compiles in <2ms on D3D11/ANGLE, zero shader stutter)
        float fluidCurlNoise(vec3 p) {
          float n1 = sin(p.x * 1.1 + cos(p.y * 1.3 + p.z * 0.9)) * cos(p.z * 1.2 - sin(p.x * 0.8 + p.y * 1.1));
          float n2 = sin(p.y * 2.1 - p.x * 1.7 + cos(p.z * 1.9)) * cos(p.x * 1.9 + p.z * 1.5);
          return 0.5 + 0.30 * n1 + 0.20 * n2;
        }

        void main() {
          float depth = uFillY - uFloorY;
          if (depth <= 0.008 || vLocalPos.y < uFloorY + 0.002 || vLocalPos.y > uFillY - 0.003) {
            discard;
          }
          float h = clamp((vLocalPos.y - uFloorY) / depth, 0.0, 1.0);
          float theta = atan(vLocalPos.z, vLocalPos.x);

          float vertBias;
          if (uStyle > 3.5 && uStyle < 4.5) {
            // leaching_rise: strongest near bottom solid bed, thinning gracefully upward
            vertBias = smoothstep(0.0, 0.14, h) * exp(-h * 1.35) * (1.0 - smoothstep(0.84, 0.99, h));
          } else if (uStyle > 4.5) {
            // emulsion_clear: delicate refractive ribbons spanning middle fluid
            vertBias = smoothstep(0.06, 0.28, h) * (1.0 - smoothstep(0.76, 0.98, h));
          } else if (uStyle > 2.5) {
            vertBias = smoothstep(0.0, 0.25, h) * (1.0 - smoothstep(0.74, 0.98, h));
          } else {
            vertBias = smoothstep(0.05, 0.35, h) * (1.0 - smoothstep(0.88, 0.99, h));
          }

          float twist = uStyle > 0.5 && uStyle < 1.5 ? 7.2 : (uStyle > 4.5 ? 4.2 : 5.0);
          float ribbonA = 0.5 + 0.5 * sin(theta * 2.0 + h * twist - uSwirl * 2.0);
          float ribbonB = 0.5 + 0.5 * cos(theta * 3.0 - h * (twist * 0.78) + uSwirl * 1.35);
          float flowDir = (uStyle > 1.5 && uStyle < 4.5) ? -0.44 : 0.36;
          float fbm = fluidCurlNoise(vec3(
            vLocalPos.x * 11.0 + cos(uSwirl * 0.7) * 0.45,
            vLocalPos.y * 9.0 + uTime * flowDir,
            vLocalPos.z * 11.0 + sin(uSwirl * 0.7) * 0.45
          ));
          float detail = fluidCurlNoise(vLocalPos * 20.0 + vec3(0.0, -uTime * 0.6, 0.0));

          float ndotv = abs(dot(normalize(vViewNormal), normalize(-vViewPos)));
          float edgeSoft = smoothstep(0.05, 0.44, ndotv);
          float tendril = smoothstep(0.24, 0.84, mix(ribbonA * 0.55 + ribbonB * 0.45, fbm, 0.55) * (0.68 + 0.32 * detail));
          float alphaGain = uStyle > 4.5 ? 0.34 : 0.50;
          float alpha = clamp(uIntensity * vertBias * tendril * edgeSoft * alphaGain, 0.0, 0.52);
          if (alpha < 0.012) discard;

          vec3 col = mix(uSecondaryColor, uPrimaryColor, clamp(0.35 + 0.65 * detail, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      side: THREE.DoubleSide,
    });
  }, [uniforms]);

  useEffect(() => () => { material.dispose(); }, [material]);

  useFrame((_, delta) => {
    const state = visualStore.getState();
    const vessel = state.vessels[vesselId];
    if (!vessel) return;
    const dt = simulationFrameDt(delta, state);
    timeRef.current = visualRuntime?.elapsed?.() ?? timeRef.current + dt;
    const mgr = visualRuntime?.manager ?? SimulationEngine.findManager(vesselId);
    const omega = mgr?.vortex.angularSpeed_rad_s ?? 0;
    swirlRef.current += dt * (0.45 * swirlSpeed + Math.abs(omega) * 0.25);

    const vol = liquidSurfaceVolume(vessel);
    const fillY = liquidLevelForVolume(vesselType, vol, vessel.capacity_ml || capacity_ml);
    uniforms.uTime.value = timeRef.current;
    uniforms.uSwirl.value = swirlRef.current;
    uniforms.uFillY.value = fillY;
  });

  if (!geometry || intensity <= 0.03) return null;
  return <mesh name={`reagent-plume-swirl-${vesselId}`} geometry={geometry} material={material} raycast={NOOP_RAYCAST} renderOrder={3} />;
});

/**
 * Rising colored ionic leaching plume radiating directly upward off reacting solid oxide,
 * hydroxide, or metal beds (CuO+HCl turquoise, Fe2O3+HCl amber, Cu+AgNO3 azure,
 * Fe+CuSO4 jade, Glycerol+Cu(OH)2 royal sapphire, Cu+HNO3 emerald).
 */
const BottomLeachingPlume = React.memo(function BottomLeachingPlume({
  vesselId,
  vesselType,
  capacity_ml,
  color,
  secondaryColor,
  intensity,
  riseSpeed,
}: {
  vesselId: string;
  vesselType: VesselType;
  capacity_ml: number;
  color: string;
  secondaryColor: string;
  intensity: number;
  riseSpeed: number;
}) {
  const visualRuntime = useVesselVisualRuntime();
  const visualStore = useVesselVisualStore();
  const timeRef = useRef(0);
  const swirlRef = useRef(0);

  const { geometry, floorY } = useMemo(() => {
    const entry = getSharedOverlayLathe(vesselType, 'inner_leach');
    if (!entry) return { geometry: null, floorY: liquidGeometry(vesselType).floorY };
    return { geometry: entry.geometry, floorY: entry.floorY };
  }, [vesselType]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSwirl: { value: 0 },
      uFloorY: { value: floorY },
      uFillY: { value: floorY + 0.1 },
      uIntensity: { value: intensity },
      uPrimaryColor: { value: new THREE.Color(color) },
      uSecondaryColor: { value: new THREE.Color(secondaryColor) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [floorY]
  );

  useEffect(() => {
    uniforms.uPrimaryColor.value.set(color);
    uniforms.uSecondaryColor.value.set(secondaryColor);
    uniforms.uIntensity.value = intensity;
  }, [uniforms, color, secondaryColor, intensity]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        varying vec3 vViewNormal;
        varying vec3 vViewPos;
        void main() {
          vLocalPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = mvPos.xyz;
          vViewNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSwirl;
        uniform float uFloorY;
        uniform float uFillY;
        uniform float uIntensity;
        uniform vec3 uPrimaryColor;
        uniform vec3 uSecondaryColor;
        varying vec3 vLocalPos;
        varying vec3 vViewNormal;
        varying vec3 vViewPos;

        float leachCurl(vec3 p) {
          float a = sin(p.x * 1.25 + cos(p.y * 1.4 - p.z * 0.95)) * cos(p.z * 1.18 + sin(p.x * 0.9 + p.y * 1.2));
          float b = sin(p.y * 2.3 + p.x * 1.6 - cos(p.z * 1.85)) * cos(p.x * 1.8 - p.z * 1.6);
          return 0.5 + 0.30 * a + 0.20 * b;
        }

        void main() {
          float depth = uFillY - uFloorY;
          if (depth <= 0.008 || vLocalPos.y < uFloorY + 0.001 || vLocalPos.y > uFillY - 0.004) {
            discard;
          }
          float h = clamp((vLocalPos.y - uFloorY) / depth, 0.0, 1.0);
          float theta = atan(vLocalPos.z, vLocalPos.x);
          // Rising buoyant plumes anchored at floor bed (h=0) fanning upward with soft floor entry
          float verticalEnvelope = smoothstep(0.0, 0.06, h) * exp(-h * 2.25) * (1.0 - smoothstep(0.74, 0.98, h));
          float wisps = leachCurl(vec3(
            vLocalPos.x * 13.0 + cos(uSwirl * 0.6) * 0.35,
            vLocalPos.y * 10.0 - uTime * 0.68,
            vLocalPos.z * 13.0 + sin(uSwirl * 0.6) * 0.35
          ));
          float columns = 0.5 + 0.5 * sin(theta * 4.0 + h * 5.2 - uSwirl * 1.45);
          float plume = smoothstep(0.22, 0.82, mix(wisps, columns, 0.42));
          float ndotv = abs(dot(normalize(vViewNormal), normalize(-vViewPos)));
          float edgeSoft = smoothstep(0.06, 0.46, ndotv);
          float alpha = clamp(uIntensity * verticalEnvelope * (0.32 + 0.68 * plume) * edgeSoft * 0.56, 0.0, 0.52);
          if (alpha < 0.012) discard;
          vec3 col = mix(uPrimaryColor, uSecondaryColor, clamp(h * 0.75 + wisps * 0.35, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      side: THREE.DoubleSide,
    });
  }, [uniforms]);

  useEffect(() => () => { material.dispose(); }, [material]);

  useFrame((_, delta) => {
    const state = visualStore.getState();
    const vessel = state.vessels[vesselId];
    if (!vessel) return;
    const dt = simulationFrameDt(delta, state);
    timeRef.current = visualRuntime?.elapsed?.() ?? timeRef.current + dt * riseSpeed;
    const mgr = visualRuntime?.manager ?? SimulationEngine.findManager(vesselId);
    const omega = mgr?.vortex.angularSpeed_rad_s ?? 0;
    swirlRef.current += dt * (0.38 * riseSpeed + Math.abs(omega) * 0.3);

    const vol = liquidSurfaceVolume(vessel);
    const fillY = liquidLevelForVolume(vesselType, vol, vessel.capacity_ml || capacity_ml);
    uniforms.uTime.value = timeRef.current;
    uniforms.uSwirl.value = swirlRef.current;
    uniforms.uFillY.value = fillY;
  });

  if (!geometry || intensity <= 0.04) return null;
  return <mesh name={`bottom-leaching-plume-${vesselId}`} geometry={geometry} material={material} raycast={NOOP_RAYCAST} renderOrder={3} />;
});

/**
 * Translucent shimmering organic-aqueous liquid-liquid phase interface disc
 * (immiscible ester oil film forming/homogenizing, alkene-bromine phase shimmer, phenol emulsion clearing).
 */
const LiquidPhaseInterfaceLayer = React.memo(function LiquidPhaseInterfaceLayer({
  vesselId,
  vesselType,
  capacity_ml,
  mode,
  topTint,
  shimmerIntensity,
}: {
  vesselId: string;
  vesselType: VesselType;
  capacity_ml: number;
  mode: 'forming' | 'homogenizing' | 'clearing';
  topTint: string;
  shimmerIntensity: number;
}) {
  const visualRuntime = useVesselVisualRuntime();
  const visualStore = useVesselVisualStore();
  const meshRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);
  const floorY = useMemo(() => liquidGeometry(vesselType).floorY, [vesselType]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: shimmerIntensity },
      uMode: { value: mode === 'forming' ? 0 : mode === 'homogenizing' ? 1 : 2 },
      uTint: { value: new THREE.Color(topTint) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    uniforms.uIntensity.value = shimmerIntensity;
    uniforms.uMode.value = mode === 'forming' ? 0 : mode === 'homogenizing' ? 1 : 2;
    uniforms.uTint.value.set(topTint);
  }, [uniforms, shimmerIntensity, mode, topTint]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        uniform float uMode;
        uniform vec3 uTint;
        varying vec2 vUv;

        void main() {
          float r = length(vUv);
          if (r > 0.99) discard;
          // Iridescent thin-film refraction + coalescing micro-droplets at liquid-liquid boundary
          float wave = 0.5 + 0.5 * sin(vUv.x * 16.0 + cos(vUv.y * 14.0 - uTime * 1.4));
          float droplets = smoothstep(0.45, 0.85, 0.5 + 0.5 * sin(vUv.x * 26.0 + uTime * 0.7) * cos(vUv.y * 26.0 - uTime * 0.6));
          float meniscusRing = smoothstep(0.72, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r));
          float film = uMode > 1.5 ? (0.35 * droplets + 0.45 * wave) : (0.52 + 0.28 * wave + 0.25 * droplets);
          float alpha = clamp(uIntensity * (film * 0.42 + meniscusRing * 0.36) * (1.0 - smoothstep(0.92, 1.0, r)), 0.0, 0.54);
          if (alpha < 0.01) discard;
          vec3 sheen = mix(uTint, vec3(0.95, 0.99, 1.0), meniscusRing * 0.55 + wave * 0.22);
          gl_FragColor = vec4(sheen, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: THREE.DoubleSide,
    });
  }, [uniforms]);

  useEffect(() => () => { material.dispose(); }, [material]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const state = visualStore.getState();
    const vessel = state.vessels[vesselId];
    if (!vessel || vessel.isShattered || (vessel.volume_ml ?? 0) <= 0.5) {
      mesh.visible = false;
      return;
    }
    const dt = simulationFrameDt(delta, state);
    timeRef.current = visualRuntime?.elapsed?.() ?? timeRef.current + dt;
    const vol = liquidSurfaceVolume(vessel);
    const fillY = liquidLevelForVolume(vesselType, vol, vessel.capacity_ml || capacity_ml);
    const depth = fillY - floorY;
    if (depth <= 0.02) {
      mesh.visible = false;
      return;
    }
    // Sit slightly beneath the upper surface to represent the crisp organic/aqueous phase interface
    const ifaceY = fillY - Math.min(0.055, depth * 0.16);
    const r = getVesselInnerRadiusAtY(vesselType, ifaceY) * 0.994;
    mesh.visible = true;
    mesh.position.set(0, ifaceY, 0);
    mesh.scale.set(r, r, 1);
    uniforms.uTime.value = timeRef.current;
  });

  return (
    <mesh
      ref={meshRef}
      name={`liquid-phase-interface-${vesselId}`}
      rotation={[-Math.PI / 2, 0, 0]}
      material={material}
      raycast={NOOP_RAYCAST}
      renderOrder={4}
      visible={false}
    >
      <circleGeometry args={[1, 32]} />
    </mesh>
  );
});

/**
 * Air-liquid meniscus oxidation crust/film for air-sensitive precipitates
 * (Fe(OH)2 green -> Fe(OH)3 rust rim; Mn(OH)2 peach -> MnO(OH)2 sepia rim; hot Cu rim deposit).
 */
const MeniscusOxidationRing = React.memo(function MeniscusOxidationRing({
  vesselId,
  vesselType,
  capacity_ml,
  color,
  intensity,
}: {
  vesselId: string;
  vesselType: VesselType;
  capacity_ml: number;
  color: string;
  intensity: number;
}) {
  const visualRuntime = useVesselVisualRuntime();
  const visualStore = useVesselVisualStore();
  const meshRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);
  const floorY = useMemo(() => liquidGeometry(vesselType).floorY, [vesselType]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: intensity },
      uColor: { value: new THREE.Color(color) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    uniforms.uIntensity.value = intensity;
    uniforms.uColor.value.set(color);
  }, [uniforms, color, intensity]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uColor;
        varying vec2 vUv;

        void main() {
          float r = length(vUv);
          if (r > 0.995) discard;
          float ang = atan(vUv.y, vUv.x);
          float organicEdge = 0.5 + 0.5 * sin(ang * 5.0 + uTime * 0.25) * cos(ang * 3.0 - r * 8.0);
          // Concentrates along the oxygenated glass-air meniscus ring and creeps inward
          float rimBand = smoothstep(0.90 - organicEdge * 0.08, 0.96, r) * (1.0 - smoothstep(0.97, 1.0, r));
          float mottle = 0.76 + 0.24 * sin(ang*15.0 + sin(ang*9.0 + r*14.0));
          float alpha = clamp(uIntensity * rimBand * mottle * 0.36, 0.0, 0.32);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: THREE.DoubleSide,
    });
  }, [uniforms]);

  useEffect(() => () => { material.dispose(); }, [material]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const state = visualStore.getState();
    const vessel = state.vessels[vesselId];
    if (!vessel || vessel.isShattered || (vessel.volume_ml ?? 0) <= 0.5) {
      mesh.visible = false;
      return;
    }
    const dt = simulationFrameDt(delta, state);
    timeRef.current = visualRuntime?.elapsed?.() ?? timeRef.current + dt;
    const vol = liquidSurfaceVolume(vessel);
    const fillY = liquidLevelForVolume(vesselType, vol, vessel.capacity_ml || capacity_ml);
    const depth = fillY - floorY;
    if (depth <= 0.015) {
      mesh.visible = false;
      return;
    }
    const y = fillY - 0.004;
    const r = getVesselInnerRadiusAtY(vesselType, y) * 0.994;
    mesh.visible = true;
    mesh.position.set(0, y, 0);
    mesh.scale.set(r, r, 1);
    uniforms.uTime.value = timeRef.current;
  });

  return (
    <mesh
      ref={meshRef}
      name={`meniscus-oxidation-ring-${vesselId}`}
      rotation={[-Math.PI / 2, 0, 0]}
      material={material}
      raycast={NOOP_RAYCAST}
      renderOrder={4}
      visible={false}
    >
      <circleGeometry args={[1, 32]} />
    </mesh>
  );
});

/**
 * Specular crystalline & metallic spangles drifting & twinkling in solution
 * tailored by habit: hexagonal PbI2 plates, Ag dendritic needles, silky organic needles, Cu spangles.
 */
const CrystalGlintLayer = React.memo(function CrystalGlintLayer({
  vesselId,
  vesselType,
  capacity_ml,
  color,
  density,
  flutterSpeed,
  habit = 'hex_plate',
}: {
  vesselId: string;
  vesselType: VesselType;
  capacity_ml: number;
  color: string;
  density: number;
  flutterSpeed: number;
  habit?: CrystalGlintHabit;
}) {
  const visualStore = useVesselVisualStore();
  const visualRuntime = useVesselVisualRuntime();
  const tier = useQualityStore(s => s.effectiveTier);
  const maxCount = tier === 'ultra' || tier === 'high' ? 68 : tier === 'medium' ? 38 : 18;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const timeRef = useRef(0);

  const { floorY, innerMaxR } = useMemo(() => {
    const fY = liquidGeometry(vesselType).floorY;
    const inner = vesselContours(vesselType).inner;
    const maxR = inner.reduce((m, [r]) => Math.max(m, r), 0.16);
    return { floorY: fY, innerMaxR: Math.max(0.06, maxR * 0.78) };
  }, [vesselType]);

  const flakes = useMemo(() => {
    let seed = 1337;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return Array.from({ length: maxCount }, () => ({
      angle: next() * Math.PI * 2,
      rFrac: Math.sqrt(next()) * 0.92,
      size: 0.007 + next() * 0.0085,
      phase: next() * Math.PI * 2,
      flutter: 1.2 + next() * 1.6,
    }));
  }, [maxCount]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const state = visualStore.getState();
    const vessel = state.vessels[vesselId];
    if (!vessel || vessel.isShattered || (vessel.volume_ml ?? 0) <= 0.5) {
      mesh.visible = false;
      return;
    }
    const dt = simulationFrameDt(delta, state);
    timeRef.current = visualRuntime?.elapsed?.() ?? timeRef.current + dt;
    const t = timeRef.current;
    const vol = liquidSurfaceVolume(vessel);
    const fillY = liquidLevelForVolume(vesselType, vol, vessel.capacity_ml || capacity_ml);
    const depth = fillY - floorY;
    if (depth <= 0.015) {
      mesh.visible = false;
      return;
    }

    const mgr = visualRuntime?.manager ?? SimulationEngine.findManager(vesselId);
    // Reflections belong to existing crystals. Cycling independent sprites
    // from the floor back to the meniscus made settled material float forever.
    const systems=mgr?.precipitationSystems;
    const crystals=habit==='hex_plate' ? systems?.get('PbI2|CRYSTAL_PLATE')
      : habit==='silver_needle' ? systems?.get('Ag')
      : habit==='copper_spangle' ? systems?.get('Cu') : systems?.values().next().value;
    if (!crystals || !mgr || !(crystals.lastInputMass_g && crystals.lastInputMass_g>0)) {
      mesh.visible=false;
      return;
    }
    const deposited=Math.min(1,crystals.sedimentBed.amount_g/crystals.lastInputMass_g);
    const upright=!vessel.rotationZ && vesselType==='beaker';
    const budget=Math.min(maxCount,Math.round(maxCount*density));
    const supported=upright?Math.round(budget*deposited):0;
    const suspended=Math.min(crystals.particles.length, Math.round(budget*(1-deposited)));
    const activeCount=supported+suspended;
    mesh.visible = true;
    mesh.count = activeCount;

    const sxMult = habit === 'silver_needle' ? 0.30 : habit === 'silky_flake' ? 0.44 : habit === 'copper_spangle' ? 0.92 : 1.0;
    const syMult = habit === 'silver_needle' ? 2.15 : habit === 'silky_flake' ? 1.55 : habit === 'copper_spangle' ? 0.72 : 1.0;

    for (let i = 0; i < activeCount; i++) {
      const f = flakes[i];
      const onBed=i<supported;
      const ang=f.angle;
      if(onBed){
        const rad=innerMaxR*f.rFrac;
        _pos.set(Math.cos(ang)*rad, Math.min(fillY-.001,floorY+mgr.sedimentBed.thickness+.001), Math.sin(ang)*rad);
        _euler.set(-Math.PI/2,0,ang);
      }else{
        const p=crystals.particles[Math.floor((i-supported)*crystals.particles.length/suspended)];
        _pos.set(p.x,p.y,p.z);
        _euler.set(-Math.PI/2+Math.sin(f.phase+t*flutterSpeed)*.42,ang,t*.54+f.phase);
      }
      _quat.setFromEuler(_euler);
      const glintPulse = 0.78 + 0.42 * Math.pow(Math.max(0, Math.sin(t * f.flutter * 2.2 + f.phase)), 6);
      const s = onBed ? f.size*1.32 : Math.max(0,Math.min(f.size*glintPulse,_pos.y-floorY,fillY-_pos.y));
      _scale.set(s * sxMult, s * syMult, s * sxMult);
      _mat4.compose(_pos, _quat, _scale);
      mesh.setMatrixAt(i, _mat4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  const isMetallic = habit === 'silver_needle' || habit === 'copper_spangle' || habit === 'hex_plate';

  return (
    <instancedMesh
      ref={meshRef}
      name={`crystal-glint-${vesselId}`}
      args={[undefined, undefined, maxCount]}
      raycast={NOOP_RAYCAST}
      frustumCulled={false}
      renderOrder={5}
      visible={false}
    >
      <circleGeometry args={[1, 6]} />
      <meshPhysicalMaterial
        color={color}
        emissive={color}
        emissiveIntensity={habit === 'silky_flake' ? 0.22 : 0.42}
        metalness={isMetallic ? 0.6 : 0.12}
        roughness={isMetallic ? 0.08 : 0.22}
        clearcoat={1.0}
        transparent
        opacity={0.86}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </instancedMesh>
  );
});

/**
 * Surface-anchored rising effervescence micro-bubble curtains tailored per metal/solid/gas
 * (Mg fierce froth, Zn sparkling streams, Fe gentle threads, Cu+HNO3, CaCO3, MnO2+H2O2,
 * SO2 simmer, Cl2 heavy bubbles, CaC2 fierce acetylene, fermentation champagne streams).
 */
const EffervescenceMicroCurtain = React.memo(function EffervescenceMicroCurtain({
  vesselId,
  vesselType,
  capacity_ml,
  style,
  bubbleColor,
  intensity,
  haloTint,
}: {
  vesselId: string;
  vesselType: VesselType;
  capacity_ml: number;
  style: EffervescenceStyle;
  bubbleColor: string;
  intensity: number;
  haloTint: string;
}) {
  const visualStore = useVesselVisualStore();
  const visualRuntime = useVesselVisualRuntime();
  const tier = useQualityStore(s => s.effectiveTier);
  const maxCount = tier === 'ultra' || tier === 'high' ? 76 : tier === 'medium' ? 42 : 20;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const timeRef = useRef(0);

  const { floorY, baseR } = useMemo(() => {
    const fY = liquidGeometry(vesselType).floorY;
    const inner = vesselContours(vesselType).inner;
    const bottomR = inner.find(([r]) => r > 0.02)?.[0] ?? 0.16;
    return { floorY: fY, baseR: Math.max(0.05, bottomR * 0.65) };
  }, [vesselType]);

  const streams = useMemo(() => {
    let seed = 4242;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return Array.from({ length: maxCount }, () => ({
      angle: next() * Math.PI * 2,
      rFrac: Math.sqrt(next()) * 0.85,
      offset: next(),
      speed: 0.42 + next() * 0.55,
      size: 0.0045 + next() * 0.0055,
      wobbleAmp: 0.006 + next() * 0.012,
      wobbleFreq: 3.5 + next() * 5.0,
    }));
  }, [maxCount]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const state = visualStore.getState();
    const vessel = state.vessels[vesselId];
    if (!vessel || vessel.isShattered || (vessel.volume_ml ?? 0) <= 0.4) {
      mesh.visible = false;
      return;
    }
    const dt = simulationFrameDt(delta, state);
    timeRef.current = visualRuntime?.elapsed?.() ?? timeRef.current + dt;
    const t = timeRef.current;

    const vol = liquidSurfaceVolume(vessel);
    const fillY = liquidLevelForVolume(vesselType, vol, vessel.capacity_ml || capacity_ml);
    const depth = fillY - floorY;
    if (depth <= 0.015) {
      mesh.visible = false;
      return;
    }

    const speedMult =
      style === 'mg_violent' || style === 'acetylene_fierce' ? 1.85
      : style === 'catalytic_o2' || style === 'alkali_sizzle' ? 1.65
      : style === 'carbonate_froth' || style === 'cl2_heavy' ? 1.35
      : style === 'cu_nitric' || style === 'al_surge' ? 1.25
      : style === 'so2_simmer' ? 0.95
      : style === 'fe_gentle' || style === 'fermentation_fine' ? 0.62
      : 1.05;
    const sizeMult =
      style === 'carbonate_froth' || style === 'acetylene_fierce' ? 1.35
      : style === 'mg_violent' || style === 'cl2_heavy' ? 1.2
      : style === 'fe_gentle' || style === 'fermentation_fine' ? 0.68
      : 0.92;

    const activeCount = Math.max(6, Math.min(maxCount, Math.round(maxCount * intensity)));
    mesh.visible = true;
    mesh.count = activeCount;
    _quat.identity();

    for (let i = 0; i < activeCount; i++) {
      const b = streams[i];
      const frac = (b.offset + t * b.speed * speedMult) % 1;
      const y = floorY + 0.008 + frac * (depth - 0.012);
      const spread = 1 + frac * (style === 'mg_violent' || style === 'carbonate_froth' || style === 'acetylene_fierce' ? 0.42 : 0.22);
      const rad = baseR * b.rFrac * spread;
      const wx = Math.sin(t * b.wobbleFreq + b.angle) * b.wobbleAmp;
      const wz = Math.cos(t * b.wobbleFreq * 0.85 + b.angle) * b.wobbleAmp;
      _pos.set(Math.cos(b.angle) * rad + wx, y, Math.sin(b.angle) * rad + wz);
      const r = b.size * sizeMult * (0.65 + frac * 0.65);
      _scale.set(r, r * 0.92, r);
      _mat4.compose(_pos, _quat, _scale);
      mesh.setMatrixAt(i, _mat4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  const showInterfaceHalo =
    style === 'fe_gentle' ||
    style === 'cu_nitric' ||
    style === 'mg_violent' ||
    style === 'cl2_heavy' ||
    style === 'acetylene_fierce';

  return (
    <group name={`effervescence-curtain-${vesselId}`}>
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, maxCount]}
        raycast={NOOP_RAYCAST}
        frustumCulled={false}
        renderOrder={5}
        visible={false}
      >
        <sphereGeometry args={[1, 8, 8]} />
        <meshPhysicalMaterial
          color={bubbleColor}
          roughness={0.06}
          metalness={0.05}
          clearcoat={1.0}
          transparent
          opacity={Math.min(0.82, 0.45 + intensity * 0.35)}
          depthWrite={false}
        />
      </instancedMesh>
      {showInterfaceHalo && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY + 0.01, 0]} raycast={NOOP_RAYCAST} renderOrder={3}>
          <circleGeometry args={[baseR * 0.88, 24]} />
          <meshBasicMaterial
            color={haloTint}
            transparent
            opacity={Math.min(0.28, intensity * 0.24)}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
});

/**
 * Chilled glass condensation dew sheath for endothermic cooling (2 °C < T <= 15 °C, e.g., NH4NO3 + H2O).
 */
const ColdDewSheath = React.memo(function ColdDewSheath({
  vesselId,
  vesselType,
  coverage,
}: {
  vesselId: string;
  vesselType: VesselType;
  coverage: number;
}) {
  const { geometry, minY, maxY } = useMemo(() => {
    const entry = getSharedOverlayLathe(vesselType, 'outer_dew');
    if (!entry) return { geometry: null, minY: -0.5, maxY: 0.5 };
    return { geometry: entry.geometry, minY: entry.minY, maxY: entry.maxY };
  }, [vesselType]);

  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#e0f2fe',
      roughness: 0.52,
      metalness: 0.02,
      clearcoat: 0.45,
      clearcoatRoughness: 0.35,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uMinY = { value: minY };
      shader.uniforms.uMaxY = { value: maxY };
      shader.vertexShader = `varying vec3 vDewLocal;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvDewLocal = position;'
      );
      shader.fragmentShader = `uniform float uMinY; uniform float uMaxY; varying vec3 vDewLocal;\n${shader.fragmentShader}`.replace(
        '#include <alphamap_fragment>',
        `#include <alphamap_fragment>
        float h = clamp((vDewLocal.y - uMinY) / max(0.01, uMaxY - uMinY), 0.0, 1.0);
        float lowerMask = 1.0 - smoothstep(0.45, 0.88, h);
        float d1 = sin(vDewLocal.x * 32.0 + cos(vDewLocal.y * 28.0)) * cos(vDewLocal.z * 32.0 - sin(vDewLocal.y * 24.0));
        float d2 = sin(vDewLocal.x * 58.0 - vDewLocal.z * 54.0 + vDewLocal.y * 46.0);
        float droplets = smoothstep(0.15, 0.82, 0.5 + 0.3 * d1 + 0.2 * d2);
        diffuseColor.a *= clamp(lowerMask * (0.28 + 0.42 * droplets), 0.0, 0.55);`
      );
    };
    mat.customProgramCacheKey = () => 'chemlab_cold_dew_sheath_v1';
    return mat;
  }, [minY, maxY]);

  useEffect(() => () => { material.dispose(); }, [material]);

  if (!geometry || coverage <= 0.05) return null;
  return <mesh name={`cold-dew-sheath-${vesselId}`} geometry={geometry} material={material} material-opacity={coverage} raycast={NOOP_RAYCAST} renderOrder={5} />;
});

/**
 * Delicate rim mist wisps: downward-spilling cold mist for endothermic reactions
 * OR gentle rising thermal shimmer wisps for strongly exothermic reactions.
 */
const ThermalRimMist = React.memo(function ThermalRimMist({
  vesselId,
  vesselType,
  mode,
  intensity,
}: {
  vesselId: string;
  vesselType: VesselType;
  mode: 'exothermic_haze' | 'endothermic_chill';
  intensity: number;
}) {
  const visualStore = useVesselVisualStore();
  const visualRuntime = useVesselVisualRuntime();
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const timeRef = useRef(0);
  const count = 16;

  const { mouthY, mouthR } = useMemo(() => {
    const inner = vesselContours(vesselType).inner;
    const top = inner.at(-1) ?? [0.22, 0.45];
    return { mouthR: Math.max(0.08, top[0]), mouthY: top[1] };
  }, [vesselType]);

  const spriteTex = useMemo(() => (typeof document !== 'undefined' ? getSoftParticleTexture(128) : null), []);

  const wisps = useMemo(() => {
    let seed = 8080;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return Array.from({ length: count }, () => ({
      angle: next() * Math.PI * 2,
      rFrac: 0.35 + next() * 0.65,
      offset: next(),
      speed: 0.28 + next() * 0.25,
      baseSize: 0.065 + next() * 0.055,
    }));
  }, []);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const live = visualStore.getState();
    const vessel = live.vessels[vesselId];
    if (!vessel || vessel.isShattered) {
      mesh.visible = false;
      return;
    }
    const dt = simulationFrameDt(delta, live);
    timeRef.current = visualRuntime?.elapsed?.() ?? timeRef.current + dt;
    const t = timeRef.current;
    mesh.visible = true;
    mesh.count = count;

    const isChill = mode === 'endothermic_chill';
    for (let i = 0; i < count; i++) {
      const w = wisps[i];
      const life = (w.offset + t * w.speed) % 1;
      const ang = w.angle + Math.sin(t * 0.9 + w.angle) * 0.3;
      if (isChill) {
        const rad = mouthR * (0.85 + life * 0.52);
        const y = mouthY + 0.02 - life * 0.28;
        _pos.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      } else {
        const rad = mouthR * w.rFrac * (0.75 + life * 0.85);
        const y = mouthY + 0.01 + life * 0.38;
        _pos.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      }
      _quat.copy(state.camera.quaternion);
      const envelope = Math.sin(life * Math.PI);
      const s = w.baseSize * (0.7 + life * 1.45) * envelope;
      _scale.setScalar(s);
      _mat4.compose(_pos, _quat, _scale);
      mesh.setMatrixAt(i, _mat4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      name={`thermal-rim-mist-${vesselId}`}
      args={[undefined, undefined, count]}
      raycast={NOOP_RAYCAST}
      frustumCulled={false}
      renderOrder={6}
      visible={false}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={spriteTex ?? undefined}
        color={mode === 'endothermic_chill' ? '#e0f2fe' : '#f8fafc'}
        transparent
        opacity={Math.min(0.32, intensity * (mode === 'endothermic_chill' ? 0.28 : 0.22))}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  );
});

/**
 * Unified per-equation & per-substance micro-VFX overlay mounted inside SharedVesselTransientEffects.
 * Pure read-only renderer obeying simulationFrameDt and preserving all physics/chemistry invariants.
 */
export const SubstanceReactionOverlay = React.memo(function SubstanceReactionOverlay({
  vesselId,
  vesselType,
  capacity_ml,
  signature,
}: {
  vesselId: string;
  vesselType: VesselType;
  capacity_ml: number;
  signature: SubstanceOpticalSignature;
}) {
  return (
    <>
      {signature.plumeRibbons.active && (
        <ReagentPlumeSwirl
          vesselId={vesselId}
          vesselType={vesselType}
          capacity_ml={capacity_ml}
          color={signature.plumeRibbons.color}
          secondaryColor={signature.plumeRibbons.secondaryColor}
          intensity={signature.plumeRibbons.intensity}
          swirlSpeed={signature.plumeRibbons.swirlSpeed}
          style={signature.plumeRibbons.style}
        />
      )}
      {signature.bottomLeaching.active && signature.bottomLeaching.intensity > 0.05 && (
        <BottomLeachingPlume
          vesselId={vesselId}
          vesselType={vesselType}
          capacity_ml={capacity_ml}
          color={signature.bottomLeaching.color}
          secondaryColor={signature.bottomLeaching.secondaryColor}
          intensity={signature.bottomLeaching.intensity}
          riseSpeed={signature.bottomLeaching.riseSpeed}
        />
      )}
      {signature.phaseInterface.active && signature.phaseInterface.shimmerIntensity > 0.05 && (
        <LiquidPhaseInterfaceLayer
          vesselId={vesselId}
          vesselType={vesselType}
          capacity_ml={capacity_ml}
          mode={signature.phaseInterface.mode}
          topTint={signature.phaseInterface.topTint}
          shimmerIntensity={signature.phaseInterface.shimmerIntensity}
        />
      )}
      {signature.meniscusOxidation.active && signature.meniscusOxidation.intensity > 0.05 && (
        <MeniscusOxidationRing
          vesselId={vesselId}
          vesselType={vesselType}
          capacity_ml={capacity_ml}
          color={signature.meniscusOxidation.color}
          intensity={signature.meniscusOxidation.intensity}
        />
      )}
      {signature.crystalGlint.active && (
        <CrystalGlintLayer
          vesselId={vesselId}
          vesselType={vesselType}
          capacity_ml={capacity_ml}
          color={signature.crystalGlint.color}
          density={signature.crystalGlint.density}
          flutterSpeed={signature.crystalGlint.flutterSpeed}
          habit={signature.crystalGlint.habit}
        />
      )}
      {signature.surfaceEffervescence.active && (
        <EffervescenceMicroCurtain
          vesselId={vesselId}
          vesselType={vesselType}
          capacity_ml={capacity_ml}
          style={signature.surfaceEffervescence.style}
          bubbleColor={signature.surfaceEffervescence.bubbleColor}
          intensity={signature.surfaceEffervescence.intensity}
          haloTint={signature.surfaceEffervescence.haloTint}
        />
      )}
      {signature.thermalMist.dewCoverage > 0.08 && signature.thermalMist.frostCoverage <= 0.05 && (
        <ColdDewSheath
          vesselId={vesselId}
          vesselType={vesselType}
          coverage={signature.thermalMist.dewCoverage}
        />
      )}
      {signature.thermalMist.mode !== 'none' && signature.thermalMist.intensity > 0.14 && (
        <ThermalRimMist
          vesselId={vesselId}
          vesselType={vesselType}
          mode={signature.thermalMist.mode}
          intensity={signature.thermalMist.intensity}
        />
      )}
    </>
  );
});
