import React, { useEffect, useMemo, useRef } from 'react';
import { NOOP_RAYCAST } from '../../utils/raycast';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VesselState } from '../../types/chemistry';
import { useVesselVisualRuntime, useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { stockLocalMatrix } from '../../physical/stockCoordinates';
import { createPowderContactGeometry } from './powderContactGeometry';
import { solidSceneVolume, vesselInterior } from '../../science/vesselDimensions';
import { getNoiseTexture } from '../../vfx/textures';
import { PourController } from '../../pour/controller/PourController';
import { renderedVesselBody } from '../../simulation/render/vesselBodyFrames';
import { presentedStockLocalMatrix } from '../../physical/stockPresentation';
import { moveCarriedVesselIds } from '../../physical/carriedVessels';
import { attachedMetalDominantReaction, attachedMetalForCarrier, attachedMetalMassForCarrier, DEPOSIT_DENSITY_G_ML } from '../../science/metalSurfaceAppearance';
import { resolveMetalDepositSpec } from '../../science/metalDepositMorphology';

export function powderCarrierAppearance(vessel: VesselState, id: string, coreMass_g: number, density: number, color: THREE.ColorRepresentation) {
  const coating = attachedMetalForCarrier(vessel, id), tint = new THREE.Color(color);
  let total = coreMass_g;
  for (const product of Object.keys(DEPOSIT_DENSITY_G_ML)) {
    const mass = attachedMetalMassForCarrier(vessel, id, product);
    if (!(mass > 0)) continue;
    total += mass;
    const provenance = attachedMetalDominantReaction(vessel, id, product);
    const spec = resolveMetalDepositSpec(product, provenance.reactionId, provenance.chemicalSubstrate);
    tint.lerp(new THREE.Color(spec.aggregateColorMature), mass / total);
  }
  return { volume_ml: coreMass_g / density + coating.volume_ml, color: tint, coatingMass_g: coating.mass_g };
}

/** Contact envelopes keep the local carrier's finish, rather than tinting dry
 * grains elsewhere in the pile when one wet carrier receives a deposit. */
export function colorPowderContactGeometry(geometry: THREE.BufferGeometry, anchors: { x: number; z: number; color: THREE.Color }[]) {
  const position = geometry.getAttribute('position'), colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    let closest = anchors[0], distance = Infinity;
    for (const anchor of anchors) {
      const d = (position.getX(i) - anchor.x) ** 2 + (position.getZ(i) - anchor.z) ** 2;
      if (d < distance) { distance = d; closest = anchor; }
    }
    closest.color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

const _cpMat = new THREE.Matrix4();
const _cpQuat = new THREE.Quaternion();
const _cpEuler = new THREE.Euler();
const _cpScale = new THREE.Vector3();
const _cpPos = new THREE.Vector3();
const _cpOffset = new THREE.Vector3();

// Fine faceted micro-granule cluster offsets so airborne/pouring powder NEVER looks like a round lump/ball
const MICRO_GRAINS_PER_CARRIER = 7;
const MICRO_GRAIN_OFFSETS: readonly [number, number, number, number][] = [
  [0.0, 0.0, 0.0, 0.36],
  [0.52, 0.22, 0.28, 0.29],
  [-0.48, 0.16, 0.36, 0.27],
  [0.24, -0.26, -0.52, 0.31],
  [-0.38, -0.20, -0.40, 0.26],
  [0.14, 0.46, -0.22, 0.24],
  [-0.16, -0.44, 0.24, 0.25],
];

const MICRO_GRAIN_GEO = new THREE.DodecahedronGeometry(1, 0);

// Break up thin triangle edges with grain coverage fixed to the vessel.
// Keep opaque depth writes so grains behind the pile stay occluded.
const powderFinish: THREE.MeshStandardMaterial['onBeforeCompile'] = shader => {
  shader.vertexShader = 'attribute float powderDepth; varying float vBedDepth;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBedDepth = powderDepth;');
  shader.fragmentShader = 'varying float vBedDepth;\n' +
    shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float grain = texture2D(bumpMap, vBumpMapUv * 0.19).r;
      if (vBedDepth < 0.08 + 0.92 * grain) discard;
      diffuseColor.rgb *= (0.46 + 0.47 * grain) * mix(0.65, 1.0, smoothstep(0.0, 2.0, vBedDepth));
    `);
};

export function ContactPowder({ vessel, formula, mass_g, density, color }: {
  vessel: VesselState; formula: string; mass_g: number; density: number; color: THREE.ColorRepresentation;
}) {
  const visualStore = useVesselVisualStore(), visualRuntime = useVesselVisualRuntime();
  const mesh = useRef<THREE.InstancedMesh>(null), texture = useMemo(() => getNoiseTexture(128, 128), []);
  const poses = vessel.stockMotion!.grains.filter(p => p.formula === formula && p.mass_g > 0), represented = poses.reduce((s, p) => s + p.mass_g, 0);
  const factor = represented > 0 ? Math.min(1, mass_g / represented) : 0;
  const app = visualStore.getState(), carried = moveCarriedVesselIds(app).has(vessel.id);
  const session = visualRuntime?.externallyStepped ? null : PourController.getSession();
  const renderedUp = visualRuntime?.externallyStepped ? undefined : renderedVesselBody(vessel.id)?.getWorldQuaternion(_cpQuat);
  const tilted = renderedUp && _cpPos.set(0, 1, 0).applyQuaternion(renderedUp).y < Math.cos(0.22)
    || Math.abs(vessel.rotationZ ?? 0) > 0.22 || session?.sourceId === vessel.id && Math.abs(session.tilt) > 0.22
    || vessel.physicalMotion && Math.abs(vessel.physicalMotion.rotation[0]) + Math.abs(vessel.physicalMotion.rotation[2]) > 0.12;
  const localMatrix = (pose: typeof poses[number], isCarried: boolean) => visualRuntime?.externallyStepped
    ? stockLocalMatrix(vessel, pose) : presentedStockLocalMatrix(vessel, pose, renderedVesselBody(vessel.id)?.matrixWorld, isCarried);

  const vesselVel = vessel.physicalMotion?.velocity_m_s ?? [0, 0, 0];
  const floorY = vesselInterior(vessel.type).floorY;
  const particles = poses.map(p => {
    const matrix = localMatrix({ ...p, scale_m: p.scale_m * Math.cbrt(factor) }, carried);
    const position = new THREE.Vector3().setFromMatrixPosition(matrix);
    const appearance = powderCarrierAppearance(vessel, p.id, p.mass_g * factor, density, color);
    const radius = Math.cbrt(solidSceneVolume(vessel, appearance.volume_ml) * 3 / (4 * Math.PI));
    // Measure velocity relative to the moving vessel so dragging/carrying an upright vessel
    // keeps the powder bed intact instead of collapsing into floating lumps!
    const relSpeed = Math.hypot(
      p.velocity_m_s[0] - vesselVel[0],
      p.velocity_m_s[1] - vesselVel[1],
      p.velocity_m_s[2] - vesselVel[2],
    );
    const nearFloor = position.y <= floorY + Math.max(0.24, radius * 3.0);
    const resting = !tilted && (
      carried
      || (p.contacting === true && (p.sleeping || relSpeed < 0.16 || nearFloor))
      || (nearFloor && relSpeed < 0.10)
    );
    return { p, matrix, position, radius, resting, appearance };
  });

  const restingVolume = particles.filter(p => p.resting).reduce((s, p) => s + p.appearance.volume_ml, 0);
  const quantizedVolume = Math.round(restingVolume * 40) / 40;
  const key = particles.filter(p => p.resting).map(p => {
    const c = p.appearance.color;
    const qc = `${Math.round(c.r * 16)},${Math.round(c.g * 16)},${Math.round(c.b * 16)}`;
    return `${p.p.id}:${p.position.x.toFixed(2)}:${p.position.y.toFixed(2)}:${p.position.z.toFixed(2)}:${Math.round(p.radius * 400)}:${qc}`;
  }).join('|');
  const geometry = useMemo(() => {
    const resting = particles.filter(p => p.resting);
    if (!resting.length) return null;
    const result = createPowderContactGeometry(vessel.type, solidSceneVolume(vessel, restingVolume) / 0.55,
      resting.map(p => ({ x: p.position.x, y: p.position.y, z: p.position.z, radius: p.radius })));
    if (result) colorPowderContactGeometry(result, resting.map(p => ({ x: p.position.x, z: p.position.z, color: p.appearance.color })));
    return result;
  }, [vessel.type, key, quantizedVolume]);
  useEffect(() => () => geometry?.dispose(), [geometry]);

  const maxMicroInstances = Math.max(1, particles.length * MICRO_GRAINS_PER_CARRIER);
  useFrame(() => {
    if (!mesh.current) return;
    const liveApp = visualStore.getState();
    const isCarried = moveCarriedVesselIds(liveApp).has(vessel.id);
    let activeCount = 0;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.resting) continue;
      _cpPos.setFromMatrixPosition(localMatrix(p.p, isCarried));
      const baseR = p.radius;
      for (let k = 0; k < MICRO_GRAINS_PER_CARRIER; k++) {
        const [ox, oy, oz, s] = MICRO_GRAIN_OFFSETS[k];
        _cpOffset.set(_cpPos.x + ox * baseR, _cpPos.y + oy * baseR, _cpPos.z + oz * baseR);
        _cpEuler.set(i * 1.1 + k * 0.9, i * 0.7 + k * 1.3, k * 0.6);
        _cpQuat.setFromEuler(_cpEuler);
        const r = baseR * s;
        _cpScale.set(r * 1.15, r * 0.78, r * 0.96);
        _cpMat.compose(_cpOffset, _cpQuat, _cpScale);
        mesh.current.setMatrixAt(activeCount, _cpMat);
        mesh.current.setColorAt(activeCount, p.appearance.color);
        activeCount++;
      }
    }
    mesh.current.count = activeCount;
    mesh.current.visible = activeCount > 0;
    if (activeCount > 0) {
      mesh.current.instanceMatrix.needsUpdate = true;
      if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    }
  });

  return <group name={`contact_powder_${vessel.id}_${formula}`}>
    {geometry && <mesh geometry={geometry} raycast={NOOP_RAYCAST} renderOrder={3}><meshStandardMaterial onBeforeCompile={powderFinish} vertexColors roughness={0.94} metalness={0.08} bumpMap={texture} bumpScale={0.003} /></mesh>}
    <instancedMesh raycast={NOOP_RAYCAST} ref={mesh} args={[MICRO_GRAIN_GEO, undefined, maxMicroInstances]} count={0} visible={false} frustumCulled={false} renderOrder={3} dispose={null}>
      <meshStandardMaterial roughness={0.95} metalness={0.1} bumpMap={texture} bumpScale={0.002} flatShading />
    </instancedMesh>
  </group>;
}
