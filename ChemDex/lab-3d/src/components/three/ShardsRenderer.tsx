import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MAX_ACTIVE_SHARDS, shardManager } from '../../damage/Shards';
import { simulationFrameDt } from '../../core/clock';
import { useAppStore } from '../../store/useAppStore';

/**
 * ShardsRenderer Component (K4.2 & K4.4)
 * Renders illustrative tetrahedral glass glyphs resulting from drop impact,
 * thermal shock, or overpressure shattering on the laboratory bench.
 */
export const ShardsRenderer = React.memo(function ShardsRenderer() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const renderedSourceIds = useRef<string[]>([]);
  const lastRenderedCountRef = useRef(0);
  const settledUploadedRef = useRef(false);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);
  const scale = useMemo(() => new THREE.Vector3(), []);
  const euler = useMemo(() => new THREE.Euler(), []);
  const vertex = useMemo(() => new THREE.Vector3(), []);

  // Irregular sharp shard geometry
  const shardGeom = useMemo(() => {
    return new THREE.TetrahedronGeometry(1.0, 0);
  }, []);

  useFrame((_, delta) => {
    // Tick physical trajectory for all active flying / bouncing shards
    if (shardManager.update(simulationFrameDt(delta, useAppStore.getState()))) {
      useAppStore.getState().checkpointGlassDebris();
    }

    if (!meshRef.current) return;
    const shards = shardManager.getShards();
    const count = shards.length;
    const prevCount = lastRenderedCountRef.current;
    if (count === 0) {
      if (prevCount > 0 || meshRef.current.count !== 0 || meshRef.current.visible) {
        renderedSourceIds.current = [];
        pos.set(0, -999, 0);
        quat.identity();
        scale.set(0, 0, 0);
        matrix.compose(pos, quat, scale);
        const clearLimit = Math.max(prevCount, meshRef.current.count);
        for (let i = 0; i < clearLimit; i++) {
          meshRef.current.setMatrixAt(i, matrix);
        }
        meshRef.current.count = 0;
        meshRef.current.visible = false;
        meshRef.current.instanceMatrix.needsUpdate = true;
        lastRenderedCountRef.current = 0;
        settledUploadedRef.current = false;
      }
      return;
    }
    meshRef.current.visible = true;
    const allSettled = prevCount === count && shards.every(s => s.isSettled);
    if (allSettled && settledUploadedRef.current) return;
    renderedSourceIds.current = shards.map(s => s.sourceVesselId);
    meshRef.current.count = count;
    meshRef.current.boundingSphere = null;

    for (let i = 0; i < count; i++) {
      const s = shards[i];
      pos.set(...s.position);
      euler.set(...s.rotation);
      quat.setFromEuler(euler);
      const sSize = s.size || 0.05;
      scale.set(sSize, sSize * 0.4, sSize * 1.4); // Flake/splinter shape
      // The trajectory tracks the glyph's lower support. Offset its center
      // by the actual rotated mesh extent so settled glass does not clip.
      let minY = Infinity;
      const vertices = shardGeom.getAttribute('position');
      for (let j = 0; j < vertices.count; j++) {
        vertex.fromBufferAttribute(vertices, j).multiply(scale).applyQuaternion(quat);
        minY = Math.min(minY, vertex.y);
      }
      pos.y -= minY;
      matrix.compose(pos, quat, scale);
      meshRef.current.setMatrixAt(i, matrix);
    }

    if (prevCount > count) {
      pos.set(0, -999, 0);
      quat.identity();
      scale.set(0, 0, 0);
      matrix.compose(pos, quat, scale);
      for (let i = count; i < prevCount; i++) {
        meshRef.current.setMatrixAt(i, matrix);
      }
    }
    lastRenderedCountRef.current = count;
    settledUploadedRef.current = shards.every(s => s.isSettled);
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[shardGeom, undefined, MAX_ACTIVE_SHARDS]}
      visible={false}
      castShadow
      receiveShadow
      frustumCulled={false}
      onClick={e => {
        const sourceId = e.instanceId === undefined ? undefined : renderedSourceIds.current[e.instanceId];
        if (sourceId && useAppStore.getState().vessels[sourceId]) {
          e.stopPropagation();
          useAppStore.getState().openVesselInfo(sourceId);
        }
      }}
    >
      <meshPhysicalMaterial
        color="#e2e8f0"
        clearcoat={1.0}
        clearcoatRoughness={0.04}
        envMapIntensity={2.0}
        opacity={0.42}
        roughness={0.08}
        transparent
        depthWrite={false}
      />
    </instancedMesh>
  );
});
