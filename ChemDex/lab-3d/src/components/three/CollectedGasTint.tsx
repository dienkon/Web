import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { VesselState } from '../../types/chemistry';
import { vesselInterior } from '../../science/vesselDimensions';
import { isFreeHeadspaceGas } from '../../engine/headspacePressure';

// Illustrative tint throughout the chamber. The gas has no liquid surface.
const colors: Record<string, string> = { NO2: '#9b421d', Cl2: '#c4d83d', Br2: '#98341c', I2: '#8543aa' };
export function CollectedGasTint({ vessel }: { vessel: VesselState }) {
  const points = useMemo(() => {
    const shape = vesselInterior(vessel.type);
    return [
      ...shape.points.map(([r, y]) => new THREE.Vector2(r * 0.985, y)),
      new THREE.Vector2(0, shape.topY),
    ];
  }, [vessel.type]);
  let total = vessel.sealedHeadspace?.background_mol ?? 0;
  let colored = 0,
    color = '';
  for (const c of vessel.contents) {
    if (!isFreeHeadspaceGas(c)) continue;
    total += c.moles;
    if (colors[c.formula] && c.moles > colored) {
      colored = c.moles;
      color = colors[c.formula];
    }
  }
  if (!colored || !total) return null;
  return (
    <mesh name={'collected-gas-' + vessel.id} renderOrder={3} raycast={() => null}>
      <latheGeometry args={[points, 48]} />
      <meshBasicMaterial
        side={THREE.DoubleSide}
        color={color}
        transparent
        depthWrite={false}
        opacity={0.65 * (1 - Math.exp((-3 * colored) / total))}
      />
    </mesh>
  );
}
