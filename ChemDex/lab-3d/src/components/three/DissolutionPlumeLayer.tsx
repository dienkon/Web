import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { simulationFrameDt } from '../../core/clock';
import { useVesselVisualRuntime, useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { SimulationEngine } from '../../simulation/core/SimulationEngine';
import { liquidGeometry, liquidLevelForVolume } from '../../science/vesselDimensions';
import { vesselContours } from '../../science/vesselContours';
import { liquidSurfaceVolume } from '../../engine/waterPhase';
import { identifySpecies } from '../../science/speciesIdentity';
import { NOOP_RAYCAST } from '../../utils/raycast';
import type { VesselState, VesselType } from '../../types/chemistry';

const dissolutionPlumeLatheCache = new Map<VesselType, { geometry: THREE.LatheGeometry; floorY: number }>();

function getSharedDissolutionPlumeLathe(vesselType: VesselType) {
  const cached = dissolutionPlumeLatheCache.get(vesselType);
  if (cached) return cached;
  const floorY = liquidGeometry(vesselType).floorY;
  const inner = vesselContours(vesselType).inner;
  const pts = inner
    .filter(([r]) => r > 0.004)
    .map(([r, y]) => new THREE.Vector2(Math.max(0.003, r * 0.988), y));
  if (pts.length < 2) return null;
  const entry = { geometry: new THREE.LatheGeometry(pts, 32), floorY };
  dissolutionPlumeLatheCache.set(vesselType, entry);
  return entry;
}

/** Characteristic saturated boundary-layer colors of soluble chromophoric crystals in water. */
const SOLUBLE_CRYSTAL_PLUME_COLORS: Record<string, string> = {
  'CuSO4·5H2O': '#0284c7',
  'CuSO4.5H2O': '#0284c7',
  CuSO4: '#0284c7',
  CuCl2: '#0d9488',
  'Cu(NO3)2': '#0284c7',
  'Cu(CH3COO)2': '#0891b2',
  KMnO4: '#7e22ce',
  'KMnO4 (solid)': '#7e22ce',
  K2Cr2O7: '#ea580c',
  'K2Cr2O7 (solid)': '#ea580c',
  K2CrO4: '#eab308',
  Na2CrO4: '#eab308',
  FeCl3: '#d97706',
  'Fe2(SO4)3': '#d97706',
  FeSO4: '#65a30d',
  'FeSO4·7H2O': '#65a30d',
  'FeSO4.7H2O': '#65a30d',
  FeCl2: '#65a30d',
  CoCl2: '#e11d48',
  'CoCl2·6H2O': '#e11d48',
  'CoCl2.6H2O': '#e11d48',
  NiSO4: '#10b981',
  'NiSO4·6H2O': '#10b981',
  'NiSO4.6H2O': '#10b981',
  CrCl3: '#15803d',
  MnSO4: '#f9a8d4',
  I2: '#b45309',
};

/** Colorless soluble solids whose dissolution produces subtle refractive Schlieren density plumes. */
const SCHLIEREN_SOLUBLE_SOLIDS = new Set([
  'NaCl',
  'KCl',
  'NH4NO3',
  'NH4Cl',
  'NaOH',
  'KOH',
  'CaO',
  'CaCl2',
  'Na2CO3',
  'NaHCO3',
  'C6H12O6',
  'C12H22O11',
  'MgSO4',
  'Al2(SO4)3',
  'Na2S2O3',
  'KI',
]);

export interface DissolutionPlumeState {
  active: boolean;
  color: string;
  strength: number;
  schlierenOnly?: boolean;
}

/**
 * Pure read-only detector for Noyes–Whitney crystal dissolution concentration boundary layers.
 * Returns active when a soluble chromophoric or high-density Schlieren solid sits in liquid solvent or is actively dissolving.
 */
export function detectDissolutionPlumeState(
  vessel: Pick<VesselState, 'volume_ml' | 'contents' | 'isShattered'>,
  dissolvingFractions?: Record<string, number>
): DissolutionPlumeState {
  if (vessel.isShattered || vessel.volume_ml <= 1.0) {
    return { active: false, color: '#38bdf8', strength: 0 };
  }

  let schlierenCandidate: DissolutionPlumeState | null = null;

  if (dissolvingFractions) {
    for (const [formula, fraction] of Object.entries(dissolvingFractions)) {
      if (!Number.isFinite(fraction) || fraction <= 0.01 || fraction >= 0.999) continue;
      const base = identifySpecies(formula).formula;
      const color = SOLUBLE_CRYSTAL_PLUME_COLORS[formula] ?? SOLUBLE_CRYSTAL_PLUME_COLORS[base];
      if (color) {
        const remaining = 1 - fraction;
        return { active: true, color, strength: Math.max(0.22, Math.min(0.85, 0.3 + remaining * 0.55)) };
      }
      if (!schlierenCandidate && (SCHLIEREN_SOLUBLE_SOLIDS.has(formula) || SCHLIEREN_SOLUBLE_SOLIDS.has(base))) {
        const remaining = 1 - fraction;
        schlierenCandidate = {
          active: true,
          color: base === 'NH4NO3' || base === 'NH4Cl' ? '#dbeafe' : '#f1f5f9',
          strength: Math.max(0.14, Math.min(0.32, 0.16 + remaining * 0.18)),
          schlierenOnly: true,
        };
      }
    }
  }

  for (const c of vessel.contents) {
    if (c.phase !== 's' || c.location === 'filter' || c.mass_g <= 5e-4) continue;
    const base = identifySpecies(c.formula).formula;
    const color = SOLUBLE_CRYSTAL_PLUME_COLORS[c.formula] ?? SOLUBLE_CRYSTAL_PLUME_COLORS[base];
    if (color) {
      const strength = Math.max(0.2, Math.min(0.8, c.mass_g * 0.45));
      return { active: true, color, strength };
    }
    if (!schlierenCandidate && (SCHLIEREN_SOLUBLE_SOLIDS.has(c.formula) || SCHLIEREN_SOLUBLE_SOLIDS.has(base))) {
      schlierenCandidate = {
        active: true,
        color: base === 'NH4NO3' || base === 'NH4Cl' ? '#dbeafe' : '#f1f5f9',
        strength: Math.max(0.12, Math.min(0.28, c.mass_g * 0.18)),
        schlierenOnly: true,
      };
    }
  }

  return schlierenCandidate ?? { active: false, color: '#38bdf8', strength: 0 };
}

/**
 * Volumetric Noyes–Whitney concentration boundary-layer plume & convective tendrils
 * rising from dissolving crystals at the vessel floor and swirling with stirring vortex.
 */
export const DissolutionPlumeLayer = React.memo(function DissolutionPlumeLayer({
  vesselId,
  vesselType,
  capacity_ml,
  color,
  strength,
}: {
  vesselId: string;
  vesselType: VesselType;
  capacity_ml: number;
  color: string;
  strength: number;
}) {
  const visualRuntime = useVesselVisualRuntime();
  const visualStore = useVesselVisualStore();
  const phaseTimeRef = useRef(0);
  const swirlAngleRef = useRef(0);

  const { geometry, floorY } = useMemo(() => {
    const entry = getSharedDissolutionPlumeLathe(vesselType);
    if (!entry) return { geometry: null, floorY: liquidGeometry(vesselType).floorY };
    return entry;
  }, [vesselType]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSwirlPhase: { value: 0 },
      uVortexSpeed: { value: 0 },
      uFloorY: { value: floorY },
      uFillY: { value: floorY + 0.1 },
      uStrength: { value: strength },
      uColor: { value: new THREE.Color(color) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [floorY]
  );

  useEffect(() => {
    uniforms.uColor.value.set(color);
    uniforms.uStrength.value = strength;
  }, [uniforms, color, strength]);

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
        uniform float uSwirlPhase;
        uniform float uVortexSpeed;
        uniform float uFloorY;
        uniform float uFillY;
        uniform float uStrength;
        uniform vec3 uColor;
        varying vec3 vLocalPos;
        varying vec3 vViewNormal;
        varying vec3 vViewPos;

        float fastPlumeCurl(vec3 p) {
          float a = sin(p.x * 1.15 + cos(p.y * 1.32 + p.z * 0.88)) * cos(p.z * 1.21 - sin(p.x * 0.85 + p.y * 1.12));
          float b = sin(p.y * 2.13 - p.x * 1.67 + cos(p.z * 1.94)) * cos(p.x * 1.87 + p.z * 1.53);
          return 0.5 + 0.30 * a + 0.20 * b;
        }

        void main() {
          float depth = uFillY - uFloorY;
          if (depth <= 0.006 || vLocalPos.y < uFloorY - 0.002 || vLocalPos.y > uFillY - 0.002) {
            discard;
          }
          float h = clamp((vLocalPos.y - uFloorY) / depth, 0.0, 1.0);

          // Unstirred solute forms a dense saturated cushion near the floor; stirring lifts helical tendrils.
          float stirFactor = clamp(abs(uVortexSpeed) * 0.18, 0.0, 1.0);
          float verticalReach = mix(0.32, 0.92, stirFactor);
          float verticalProfile = smoothstep(0.0, 0.04, h) * exp(-h / max(0.08, verticalReach)) * (1.0 - smoothstep(0.82, 1.0, h));

          float theta = atan(vLocalPos.z, vLocalPos.x);
          float helix = sin(theta * 3.0 + h * (5.0 + stirFactor * 9.0) - uSwirlPhase * 2.2);
          float wisp = fastPlumeCurl(vec3(
            vLocalPos.x * 9.0 + cos(uSwirlPhase) * 0.4,
            vLocalPos.y * 7.0 - uTime * (0.22 + stirFactor * 0.8),
            vLocalPos.z * 9.0 + sin(uSwirlPhase) * 0.4
          ));

          float tendril = mix(0.75 + 0.25 * wisp, smoothstep(0.1, 0.85, 0.5 + 0.32 * helix + 0.35 * (wisp - 0.5)), stirFactor);
          float ndotv = abs(dot(normalize(vViewNormal), normalize(-vViewPos)));
          float edgeSoft = smoothstep(0.05, 0.42, ndotv);
          float alpha = clamp(uStrength * verticalProfile * tendril * edgeSoft * 0.62, 0.0, 0.62);
          if (alpha < 0.01) discard;

          gl_FragColor = vec4(uColor, alpha);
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
    const dt = simulationFrameDt(delta, {
      timeScale: state.timeScale,
      isSimulationPaused: state.isSimulationPaused,
    });
    phaseTimeRef.current = visualRuntime?.elapsed?.() ?? phaseTimeRef.current + dt;
    const mgr = visualRuntime?.manager ?? SimulationEngine.findManager(vesselId);
    const omega = mgr?.vortex.angularSpeed_rad_s ?? 0;
    swirlAngleRef.current += omega * dt * 0.35 + dt * 0.25;

    const vol = liquidSurfaceVolume(vessel);
    const fillY = liquidLevelForVolume(vesselType, vol, vessel.capacity_ml || capacity_ml);
    uniforms.uTime.value = phaseTimeRef.current;
    uniforms.uSwirlPhase.value = swirlAngleRef.current;
    uniforms.uVortexSpeed.value = omega;
    uniforms.uFillY.value = fillY;
  });

  if (!geometry || strength <= 0.01) return null;
  return (
    <mesh
      name={`dissolution-plume-${vesselId}`}
      geometry={geometry}
      material={material}
      raycast={NOOP_RAYCAST}
      renderOrder={3}
    />
  );
});
