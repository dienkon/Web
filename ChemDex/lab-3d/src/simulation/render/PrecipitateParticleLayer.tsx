import React, { useMemo, useRef, useEffect, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PrecipitationSystem } from '../effects/PrecipitationSystem';
import { getPrecipitateProfile, resolvePrecipitateVisualHabit } from '../core/SimulationConfig';
import { FRAME_ORDER } from '../core/frameOrder';
import { createPrecipitateGeometry } from './precipitateGeometry';
import { useVesselVisualRuntime, useVesselVisualState, useVesselVisualStore } from './VesselVisualContext';
import { useQualityStore } from '../../vfx/quality';
import { immersedPrecipitateOpacity, precipitateFinish, withParticleOpacity } from './particleAppearance';
import { vesselInterior } from '../../science/vesselDimensions';
import { readablePrecipitateRadius } from './precipitateReadability';
import { SimulationEngine } from '../core/SimulationEngine';
import { precipitateDisplayIndex } from '../../science/precipitateParcels';
import { NOOP_RAYCAST } from '../../utils/raycast';

/** One material/geometry batch per species: a new reaction cannot recolor or
 * reshape the representative particles of an older product in the same cup. */
export function PrecipitateParticleLayer({ vesselId, formula, cohortKey = formula, system, formation, capacity }: {
  vesselId: string; formula: string; cohortKey?: string; system: PrecipitationSystem; formation?: string; capacity: number;
}) {
  const runtime = useVesselVisualRuntime(), store = useVesselVisualStore();
  const mesh = useRef<THREE.InstancedMesh>(null);
  const uploaded = useRef<{ mesh: THREE.InstancedMesh; geometry: THREE.BufferGeometry; particles: unknown; count: number; time: number; profile: unknown; color: string; readable: boolean } | undefined>(undefined);
  const profile = getPrecipitateProfile(system.profile.id, formation);
  const morphology = profile.morphology;
  const visualHabit = resolvePrecipitateVisualHabit(profile);
  const reduced = useQualityStore(state => !['high', 'ultra'].includes(state.effectiveTier));
  const readable = useQualityStore(state => state.readablePrecipitates);
  const vesselType = useVesselVisualState(state => state.vessels[vesselId]?.type ?? 'beaker');
  const geometry = useMemo(() => {
    const result = createPrecipitateGeometry(profile, reduced ? 'reduced' : 'full');
    result.setAttribute('aParticleOpacity', new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage));
    return result;
  }, [profile.id, morphology, visualHabit, reduced, capacity]);
  const material = useMemo(() => withParticleOpacity(new THREE.MeshPhysicalMaterial({
    ...precipitateFinish(profile), color: profile.color, transparent: true, opacity: 1, depthWrite: false,
  }), { glintIntensity: profile.glintIntensity, tyndallFactor: profile.tyndallFactor }), [profile.id, morphology, visualHabit]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const interior = vesselInterior(vesselType), half = interior.height / 2;
    mesh.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (interior.floorY + interior.topY) / 2, 0),
      Math.hypot(interior.maximumRadius, half));
  }, [vesselType, capacity]);
  const scratch = useMemo(() => ({ position: new THREE.Vector3(), scale: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(), euler: new THREE.Euler(), matrix: new THREE.Matrix4(),
    dir: new THREE.Vector3(), upAxis: new THREE.Vector3(0, 1, 0) }), []);

  useFrame(() => {
    if (!mesh.current) return;
    const app = store.getState(), vessel = app.vessels[vesselId];
    // The solid-content fallback owns only the final <=0.05 mL residue.
    // Microdoses above that boundary still contain a real wet population.
    if (!vessel || vessel.isShattered || vessel.volume_ml <= 0.05) { mesh.current.visible = false; return; }
    // A species may dissolve and reappear between React commits. Always read
    // the live population; a retained prop must never animate an orphan system.
    const liveSystem = (runtime?.manager ?? SimulationEngine.findManager(vesselId))?.precipitationSystems.get(cohortKey);
    if (!liveSystem) { mesh.current.visible = false; mesh.current.count = 0; return; }
    const particles = liveSystem.particles;
    mesh.current.visible = particles.length > 0;
    mesh.current.count = Math.min(capacity, liveSystem.maxParticles, particles.length);
    if (!particles.length) return;
    const liveColor = liveSystem.effectiveColor;
    const last = uploaded.current;
    if (last?.mesh === mesh.current && last.geometry === geometry && last.particles === particles
      && last.count === mesh.current.count && last.time === liveSystem.integratedTime_s && last.profile === liveSystem.profile
      && last.color === liveColor && last.readable === readable) return;
    const mat = mesh.current.material as THREE.MeshPhysicalMaterial;
    mat.color.set(liveColor);
    mat.roughness = liveSystem.profile.roughness;
    mat.metalness = liveSystem.profile.metalness ?? 0;
    mat.specularIntensity = liveSystem.profile.specularReflectivity;
    const liveHabit = resolvePrecipitateVisualHabit(liveSystem.profile);
    const opacityAttr = geometry.getAttribute('aParticleOpacity') as THREE.InstancedBufferAttribute;
    const opacityArray = opacityAttr.array as Float32Array;
    const count = mesh.current.count;
    for (let i = 0; i < count; i++) {
      const p = particles[precipitateDisplayIndex(i, count, particles.length)];
      scratch.position.set(p.x, p.y, p.z);
      const tumble = p.tumblePhase ?? 0;
      if (liveHabit === 'crystal_plate') {
        // Hexagonal platelets settle broadside with hydrodynamic flutter, catching light flashes
        scratch.euler.set(
          Math.sin(tumble * 1.4 + p.brownianSeed) * 0.48,
          tumble * 0.85 + p.brownianSeed,
          Math.cos(tumble * 1.15 + p.brownianSeed * 1.7) * 0.48
        );
        scratch.quaternion.setFromEuler(scratch.euler);
      } else if (liveHabit === 'crystal_needle') {
        // Slender acicular needles align partially with fluid shear/velocity
        const speed = Math.hypot(p.vx, p.vy, p.vz);
        if (speed > 1e-4) {
          scratch.dir.set(p.vx / speed, p.vy / speed, p.vz / speed);
          scratch.quaternion.setFromUnitVectors(scratch.upAxis, scratch.dir);
        } else {
          scratch.euler.set(p.brownianSeed * 0.7 + tumble * 0.3, p.brownianSeed * 1.9, p.brownianSeed * 0.5);
          scratch.quaternion.setFromEuler(scratch.euler);
        }
      } else if (liveHabit === 'crystal_cubic') {
        scratch.euler.set(tumble * 0.45 + p.brownianSeed, tumble * 0.6 + p.brownianSeed * 1.3, tumble * 0.3);
        scratch.quaternion.setFromEuler(scratch.euler);
      } else if (liveHabit === 'curd' || liveHabit === 'floc') {
        scratch.euler.set(
          p.brownianSeed + Math.sin(tumble * 0.5) * 0.18,
          p.brownianSeed * 2.4 + tumble * 0.22,
          p.brownianSeed * 0.7 + Math.cos(tumble * 0.4) * 0.15
        );
        scratch.quaternion.setFromEuler(scratch.euler);
      } else {
        // Hydrogels ('gel'), powders, granules, dendrites, and colloids NEVER spin rigidly on age;
        // in frozen-matrix (ice) tumble === 0 so every grain stays completely immobilized!
        scratch.euler.set(p.brownianSeed, p.brownianSeed * 2.4, p.brownianSeed * 0.7);
        scratch.quaternion.setFromEuler(scratch.euler);
      }
      const displayRadius = readablePrecipitateRadius(p, liveSystem.profile, liveSystem.renderBounds, readable);
      // A parcel can represent thousands of crystals. Keep its glyph small in
      // narrow tubes without changing sedimentation, turbidity or mass.
      const boundRadius = liveHabit === 'crystal_plate' || liveSystem.profile.morphology === 'crystalline'
        ? Math.min(displayRadius, .011 * Math.min(1, liveSystem.renderBounds?.radius ?? 1)) : displayRadius;
      if (liveHabit === 'gel' || liveHabit === 'floc' || liveHabit === 'curd') {
        const s = p.brownianSeed;
        const sx = 0.70 + 0.30 * Math.abs(Math.sin(s * 1.3));
        const sy = 0.60 + 0.40 * Math.abs(Math.cos(s * 0.9));
        const sz = 0.70 + 0.30 * Math.abs(Math.sin(s * 2.1));
        scratch.scale.set(boundRadius * sx, boundRadius * sy, boundRadius * sz);
      } else {
        scratch.scale.setScalar(boundRadius);
      }
      opacityArray[i] = immersedPrecipitateOpacity(p, liveSystem.profile, liveSystem.renderBounds, liveSystem.cloudiness);
      scratch.matrix.compose(scratch.position, scratch.quaternion, scratch.scale);
      mesh.current.setMatrixAt(i, scratch.matrix);
    }
    mesh.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.current.instanceMatrix.clearUpdateRanges();
    mesh.current.instanceMatrix.addUpdateRange(0, count * 16);
    mesh.current.instanceMatrix.needsUpdate = true;
    opacityAttr.clearUpdateRanges(); opacityAttr.addUpdateRange(0, count); opacityAttr.needsUpdate = true;
    uploaded.current = { mesh: mesh.current, geometry, particles, count, time: liveSystem.integratedTime_s, profile: liveSystem.profile, color: liveColor, readable };
  }, FRAME_ORDER.particles);

  return <instancedMesh ref={mesh} name={`physical_precipitate_${vesselId}_${cohortKey}`} args={[undefined, undefined, capacity]}
    geometry={geometry} material={material} raycast={NOOP_RAYCAST} renderOrder={4} visible={false} />;
}
