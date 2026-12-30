import React, { useMemo, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useQualityStore, QUALITY_CONFIGS } from '../quality';
import { getSoftParticleTexture } from '../textures';
import { useAppStore } from '../../store/useAppStore';
import { simulationFrameDt } from '../../core/clock';
import { roomGasClouds, representativeGasOpacity, sampleGasCloudParticles, type GasCloudSource, type GasCloudRepository } from '../../simulation/effects/GasCloudRepository';
import { chamberPacketOpacity } from '../../simulation/effects/GasPlumeSystem';
import { createInstancedMistMaterial, mistParticleAppearance } from '../../simulation/render/mistAppearance';
import { gasVisualState, retainedGasVisuals } from '../gasVisualState';
import { GAS_FUME_TABLE } from '../catalog/gasTable';
import { getVesselProfile, getWorldVesselProfile } from '../../pour/physics/profiles';
import { renderedVesselBody } from '../../simulation/render/vesselBodyFrames';
import { DEFAULT_LAB_ENVIRONMENT } from '../../science/labEnvironment';
import { LAB_PHYSICS } from '../../engine/interactionEngine';
import { FRAME_ORDER } from '../../simulation/core/frameOrder';
import { solidAerosolVisuals, oxideAerosols } from '../solidAerosolVisuals';
import type { VesselState } from '../../types/chemistry';
import { vesselLiquidSurfaceY, vesselWorldLiquidSurfaceY } from '../../science/vesselGeometry';
import { NOOP_RAYCAST } from '../../utils/raycast';

const visibleSpecies = [...Object.entries(GAS_FUME_TABLE).filter(([s, info]) => s !== 'H2O' && info.visible).map(([s]) => s), ...oxideAerosols];

/** One room clock, independent of the conditional per-vessel VFX tree. */
const _gasPointScratch = new THREE.Vector3();
const _gasVesselMatrices = new Map<string, THREE.Matrix4>();

export function GasClouds() {
  const previous = useRef(new Map<string, { vessel: VesselState; receipt: object | undefined }>());
  const epoch = useRef<number | undefined>(undefined);
  useFrame((_, delta) => {
    const state = useAppStore.getState(); roomGasClouds.syncEpoch(state.pourEpoch);
    if (epoch.current !== state.pourEpoch) { previous.current.clear(); _gasVesselMatrices.clear(); epoch.current = state.pourEpoch; }
    const dt = simulationFrameDt(delta, state); if (!(dt > 0)) return;
    const sources: GasCloudSource[] = [];
    for (const v of Object.values(state.vessels)) {
      if (v.id.startsWith('lesson_vessel_') || !v.gasFlux) continue;
      let matrix = _gasVesselMatrices.get(v.id);
      if (!matrix) { matrix = new THREE.Matrix4(); _gasVesselMatrices.set(v.id, matrix); }
      const body = renderedVesselBody(v.id);
      if (body) matrix.copy(body.matrixWorld);
      else matrix.makeTranslation(v.position[0], v.position[1], v.position[2]);
      const shape = body ? getVesselProfile(v.type, v.capacity_ml) : getWorldVesselProfile(v.type, v.capacity_ml);
      const env = { ...DEFAULT_LAB_ENVIRONMENT, ...v.environment, ...v.effectsEnvironment };
      const old = previous.current.get(v.id);
      const aerosol = old && old.receipt !== v.gasFlux
        ? solidAerosolVisuals(v, old.vessel, state.activeKinetics[v.id]?.program?.id ?? v.lastReactionId, v.gasFlux.dt_s) : [];
      if (!old || old.receipt !== v.gasFlux) previous.current.set(v.id, { vessel: v, receipt: v.gasFlux });
      const visible = [...gasVisualState(v).visible.filter(g => g.mol_s > 0), ...retainedGasVisuals(v), ...aerosol];
      // Interior smoke follows moving glass and a changed stopper even after
      // production ends. Zero-rate updates refresh geometry without a source.
      const liveSpecies = new Set(visible.map(g => g.formula));
      for (const cloud of roomGasClouds.clouds.values()) if (cloud.vesselId === v.id
        && cloud.revision === (v.effectSampleRevision ?? 0) && !liveSpecies.has(cloud.species)) {
        visible.push({ formula: cloud.species, rate: 0, mol_s: 0, molarMass: cloud.lastInput.molarMass });
      }
      for (const gas of visible) sources.push({ vesselId: v.id, revision: v.effectSampleRevision ?? 0,
        receipt: v.gasFlux, seconds: v.gasFlux.dt_s, species: gas.formula,
        input: { rate: gas.rate, mol_s: gas.mol_s, temperature_c: v.temperature_c, ambient_c: env.temperature_c,
          molarMass: gas.molarMass, mouthY: shape.baseY + shape.H, mouthRadius: shape.mouthR,
          floorY: LAB_PHYSICS.TABLE_SURFACE_Y, wind_m_s: env.airSpeed_m_s,
          sourceToWorld: point => {
            _gasPointScratch.set(point[0], point[1], point[2]).applyMatrix4(matrix);
            return [_gasPointScratch.x, _gasPointScratch.y, _gasPointScratch.z];
          },
          chamber: { profile: shape, sealed: !!v.isSealed,
            bottomY: body ? vesselLiquidSurfaceY(v) : vesselWorldLiquidSurfaceY(v) - v.position[1],
            sourcePoint: body ? v.recentPourContact?.point : undefined } } });
    }
    roomGasClouds.advance(dt, sources);
    for (const id of previous.current.keys()) if (!state.vessels[id]) previous.current.delete(id);
  }, FRAME_ORDER.physics);
  return <group name="room_gas_clouds">{visibleSpecies.map(species => <GasCloudLayer key={species} species={species} />)}</group>;
}

export function GasCloudLayer({ species, repository = roomGasClouds }: { species: string; repository?: GasCloudRepository }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tier = useQualityStore(s => s.effectiveTier);
  const maximum = Math.max(16, Math.floor((tier === 'high' || tier === 'ultra' ? 140 : tier === 'medium' ? 70 : 30)
    * QUALITY_CONFIGS[tier].particleMultiplier));
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute('aMistOpacity', new THREE.InstancedBufferAttribute(new Float32Array(maximum), 1));
    g.setAttribute('aMistStructure', new THREE.InstancedBufferAttribute(new Float32Array(maximum * 2), 2)); return g;
  }, [maximum]);
  const texture = useMemo(() => getSoftParticleTexture(128), []);
  const material = useMemo(() => {
    const m = createInstancedMistMaterial(texture); m.color.set(species === 'FeCl3' ? '#914521' : GAS_FUME_TABLE[species]?.colorHex ?? '#ffffff'); return m;
  }, [texture, species]);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(frame => {
    const target = mesh.current; if (!target) return;
    if (repository.clouds.size === 0) {
      if (target.visible) { target.count = 0; target.visible = false; }
      return;
    }
    const opacity = geometry.getAttribute('aMistOpacity') as THREE.InstancedBufferAttribute;
    const structure = geometry.getAttribute('aMistStructure') as THREE.InstancedBufferAttribute;
    const count = sampleGasCloudParticles(repository.clouds, species, maximum, (p, i, weight) => {
      const packetOpacity = p.chamber ? chamberPacketOpacity(p) : mistParticleAppearance(p).opacity;
      scratch.position.set(p.x, p.y, p.z); scratch.quaternion.copy(frame.camera.quaternion);
      scratch.scale.setScalar(Math.max(0, p.size * 2)); scratch.updateMatrix(); target.setMatrixAt(i, scratch.matrix);
      opacity.setX(i, representativeGasOpacity(packetOpacity, weight));
      structure.setXY(i, p.curlSeed, p.age);
    });
    target.count = count; target.visible = count > 0; if (!count) return;
    target.parent?.updateWorldMatrix(true, false);
    if (target.parent) target.matrix.copy(target.parent.matrixWorld).invert();
    else target.matrix.identity();
    target.updateWorldMatrix(false, false);
    target.instanceMatrix.clearUpdateRanges(); target.instanceMatrix.addUpdateRange(0, count * 16);
    opacity.clearUpdateRanges(); opacity.addUpdateRange(0, count);
    structure.clearUpdateRanges(); structure.addUpdateRange(0, count * 2); structure.needsUpdate = true;
    target.instanceMatrix.needsUpdate = true; opacity.needsUpdate = true;
  }, FRAME_ORDER.particles);
  return <instancedMesh ref={mesh} name={`gas_clouds_${species}`} matrixAutoUpdate={false}
    args={[undefined, undefined, maximum]} geometry={geometry} material={material} dispose={null}
    raycast={NOOP_RAYCAST} frustumCulled={false} renderOrder={6} visible={false} />;
}
