import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VesselState } from '../../types/chemistry';
import type { WallBead } from '../../engine/wallDropletTransport';
import { useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { vesselContours } from '../../science/vesselContours';
import { vesselInterior } from '../../science/vesselDimensions';
import { vesselBodyTransform } from '../../science/vesselScale';
import { WALL_CONTACT_ANGLE, wallDropCap, wallSurfaceFrame } from '../../science/wallDropletGeometry';
import { createWallCondensateLiquidClip, WALL_CONDENSATE_LIQUID_CLIP_GLSL } from '../../vfx/materials/wallCondensateLiquidClip';
import { NOOP_RAYCAST } from '../../utils/raycast';

/** Read-only projection of engine-owned finite beads. A spherical cap sits on
 * the local wall tangent plane; there is no modulo animation or drainage here. */
export const WallCondensateDroplets = React.memo(function WallCondensateDroplets({ vessel }: { vessel: VesselState }) {
  const visualStore = useVesselVisualStore();
  const mesh = useRef<THREE.InstancedMesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const normal = useMemo(() => new THREE.Vector3(), []);
  const zAxis = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const innerFlags = useMemo(() => new THREE.InstancedBufferAttribute(new Float32Array(96), 1), []);
  const geometry = useMemo(() => {
    const cap = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, WALL_CONTACT_ANGLE);
    cap.translate(0, -Math.cos(WALL_CONTACT_ANGLE), 0);
    cap.rotateX(Math.PI / 2);
    cap.setAttribute('aCondensateInner', innerFlags);
    return cap;
  }, [innerFlags]);
  const layer = useMemo(() => {
    const clip = createWallCondensateLiquidClip(vessel);
    const material = new THREE.MeshPhysicalMaterial({ color: '#e8f5ff', roughness: .05,
      transparent: true, opacity: .48, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8 });
    material.customProgramCacheKey = () => 'chemdex-wall-condensate-drops-liquid-clip-v1';
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, clip.uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
        attribute float aCondensateInner;
        varying float vCondensateDropInner;
        varying vec3 vCondensateDropLocal;
      `).replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 condensatePoint = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          condensatePoint = instanceMatrix * condensatePoint;
        #endif
        vCondensateDropLocal = condensatePoint.xyz;
        vCondensateDropInner = aCondensateInner;
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying float vCondensateDropInner;
        varying vec3 vCondensateDropLocal;
        ${WALL_CONDENSATE_LIQUID_CLIP_GLSL}
      `).replace('#include <color_fragment>', `#include <color_fragment>
        if (vCondensateDropInner > 0.5) {
          diffuseColor.a *= smoothstep(0.001, 0.018, condensateLiquidClearance(vCondensateDropLocal));
          if (diffuseColor.a < 0.001) discard;
        }
      `);
    };
    return { clip, material, rendered: { inner: undefined as readonly WallBead[] | undefined,
      outer: undefined as readonly WallBead[] | undefined, scale: -1 } };
  }, [vessel.type, vessel.capacity_ml]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => layer.material.dispose(), [layer]);
  useFrame(() => {
    if (!mesh.current) return;
    const live = visualStore.getState().vessels[vessel.id];
    if (!live || live.isShattered) { mesh.current.visible = false; return; }
    const inner = live.wallCondensation?.innerBeads, outer = live.wallCondensation?.outerBeads;
    const hasAnyBead = Boolean((inner && inner.length > 0) || (outer && outer.length > 0));
    if (!hasAnyBead) {
      mesh.current.count = 0;
      mesh.current.visible = false;
      layer.rendered.inner = inner;
      layer.rendered.outer = outer;
      return;
    }
    mesh.current.updateWorldMatrix(true, false);
    layer.clip.update(live, mesh.current.matrixWorld);
    const scale = vesselBodyTransform(live).metersPerLocalUnit;
    if (layer.rendered.inner === inner && layer.rendered.outer === outer && layer.rendered.scale === scale) {
      mesh.current.visible = mesh.current.count > 0;
      return;
    }
    let count = 0;
    for (const side of ['inner', 'outer'] as const) {
      const beads = side === 'inner' ? live.wallCondensation?.innerBeads : live.wallCondensation?.outerBeads;
      const points = side === 'inner' ? vesselInterior(live.type).points : vesselContours(live.type).outer;
      for (const bead of beads ?? []) {
        if (!(bead.mass_g > 1e-12) || count >= 96) continue;
        const frame = wallSurfaceFrame(points, bead.y, bead.theta);
        normal.fromArray(frame.normal).multiplyScalar(side === 'inner' ? -1 : 1);
        scratch.position.fromArray(frame.position).addScaledVector(normal, 0.0001);
        scratch.quaternion.setFromUnitVectors(zAxis, normal);
        scratch.scale.setScalar(wallDropCap(bead.mass_g).radius_m / scale);
        scratch.updateMatrix();
        innerFlags.setX(count, side === 'inner' ? 1 : 0);
        mesh.current.setMatrixAt(count++, scratch.matrix);
      }
    }
    mesh.current.count = count;
    mesh.current.visible = count > 0;
    mesh.current.instanceMatrix.needsUpdate = true;
    innerFlags.needsUpdate = true;
    layer.rendered.inner = inner;
    layer.rendered.outer = outer;
    layer.rendered.scale = scale;
  });
  return <instancedMesh ref={mesh} name={`wall_condensate_droplets_${vessel.id}`} args={[undefined, undefined, 96]}
    geometry={geometry} material={layer.material} frustumCulled={false} renderOrder={5} raycast={NOOP_RAYCAST} />;
});
