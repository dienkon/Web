import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VesselState } from '../../types/chemistry';
import type { WallBead } from '../../engine/wallDropletTransport';
import { liquidSurfaceVolume } from '../../engine/waterPhase';
import { getVesselProfile } from '../../pour/physics/profiles';
import { solveLevel } from '../../pour/physics/retained';
import { vesselContours } from '../../science/vesselContours';
import { vesselInterior } from '../../science/vesselDimensions';
import { vesselBodyTransform } from '../../science/vesselScale';
import { vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import { vesselVortexSurface } from '../../science/vesselLiquidMotion';
import { solveStockLiquidSurface } from '../../science/stockLiquidSurface';
import { liquidInventoryMass } from '../../handling/solidOccupancy';
import { useVesselVisualStore } from '../../simulation/render/VesselVisualContext';
import { paintWallCondensateCoverage, WALL_COVERAGE_HEIGHT, WALL_COVERAGE_WIDTH } from '../../vfx/materials/wallCondensateCoverage';

/** The bead ledger drives a glass-local optical layer. The full contour
 * remains allocated as the fill and wet footprints change. */
export function WallCondensateHaze({ vessel, side }: { vessel: VesselState; side: 'inner' | 'outer' }) {
  const visualStore = useVesselVisualStore();
  const mesh = useRef<THREE.Mesh>(null);
  const inner = side === 'inner';
  const profile = useMemo(() => getVesselProfile(vessel.type, vessel.capacity_ml), [vessel.type, vessel.capacity_ml]);
  const layer = useMemo(() => {
    const points = inner ? vesselInterior(vessel.type).points : vesselContours(vessel.type).outer;
    const bottom = points[0][1], top = points.at(-1)![1];
    const wall = points[1]?.[1] === bottom ? points.slice(1) : points;
    const inset = inner ? -0.003 : 0.003;
    const geometry = new THREE.LatheGeometry(wall.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r + inset), y)), 40);
    const pixels = new Uint8Array(WALL_COVERAGE_WIDTH * WALL_COVERAGE_HEIGHT);
    const texture = new THREE.DataTexture(pixels, WALL_COVERAGE_WIDTH, WALL_COVERAGE_HEIGHT, THREE.RedFormat);
    texture.wrapS = THREE.RepeatWrapping;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    const uniforms = {
      uCondensateCoverage: { value: texture },
      uCondensateWallRange: { value: new THREE.Vector2(bottom, top) },
      uCondensateHeadspace: { value: new THREE.Vector4(0, 1, 0, -1e10) },
      uCondensateVortex: { value: new THREE.Vector3(1, 0, bottom) },
      uCondensateLegacy: { value: new THREE.Vector3(0, bottom, top) },
      uCondensateInner: { value: inner ? 1 : 0 },
    };
    const material = new THREE.MeshBasicMaterial({ color: '#edf8ff', transparent: true,
      side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true });
    material.customProgramCacheKey = () => 'chemdex-wall-condensate-coverage';
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetGlassLocal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWetGlassLocal = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWetGlassLocal;
        uniform sampler2D uCondensateCoverage;
        uniform vec2 uCondensateWallRange;
        uniform vec4 uCondensateHeadspace;
        uniform vec3 uCondensateVortex;
        uniform vec3 uCondensateLegacy;
        uniform float uCondensateInner;
      `).replace('#include <color_fragment>', `#include <color_fragment>
        float azimuth = fract(atan(vWetGlassLocal.z, vWetGlassLocal.x) * 0.159154943091895 + 1.0);
        float wallHeight = (vWetGlassLocal.y - uCondensateWallRange.x)
          / max(0.00001, uCondensateWallRange.y - uCondensateWallRange.x);
        float wet = texture2D(uCondensateCoverage, vec2(azimuth, wallHeight)).r;
        float legacyY = (vWetGlassLocal.y - uCondensateLegacy.y) / max(0.02, uCondensateLegacy.z - uCondensateLegacy.y);
        float legacy = uCondensateLegacy.x * smoothstep(0.0, 0.16, legacyY) * (1.0 - smoothstep(0.84, 1.0, legacyY));
        float visibleWall = 1.0;
        if (uCondensateInner > 0.5) {
          float clearance = dot(vWetGlassLocal, uCondensateHeadspace.xyz) - uCondensateHeadspace.w;
          if (uCondensateVortex.y > 0.0000001) {
            float r2 = dot(vWetGlassLocal.xz, vWetGlassLocal.xz);
            clearance = vWetGlassLocal.y - (uCondensateVortex.z + uCondensateVortex.y * r2 / (uCondensateVortex.x + r2));
          }
          visibleWall = smoothstep(0.001, 0.018, clearance);
        }
        diffuseColor.a *= visibleWall * max(0.52 * wet, legacy);
        if (diffuseColor.a < 0.001) discard;
      `);
    };
    return { points, bottom, top, pixels, texture, geometry, material, uniforms, up: new THREE.Vector3(),
      painted: { beads: undefined as readonly WallBead[] | undefined, scale: -1, placed: false },
      plane: { volume: -1, contents: undefined as VesselState['contents'] | undefined,
        stock: undefined as VesselState['stockMotion'] | undefined, up: new THREE.Vector3(), offset: -1e10 } };
  }, [inner, vessel.type, vessel.capacity_ml]);
  useEffect(() => () => { layer.geometry.dispose(); layer.material.dispose(); layer.texture.dispose(); }, [layer]);

  useFrame(() => {
    const target = mesh.current, live = visualStore.getState().vessels[vessel.id];
    if (!target) return;
    const wall = live?.wallCondensation;
    const mass = (inner ? wall?.inner_g : wall?.outer_g) ?? 0;
    target.visible = !!live && !live.isShattered && Number.isFinite(mass) && mass > 0;
    if (!target.visible || !live) return;

    const beads = inner ? wall?.innerBeads : wall?.outerBeads;
    const scale = vesselBodyTransform(live).metersPerLocalUnit;
    if (layer.painted.beads !== beads || layer.painted.scale !== scale) {
      layer.painted.placed = paintWallCondensateCoverage(layer.pixels, layer.points, beads, scale);
      layer.painted.beads = beads;
      layer.painted.scale = scale;
      layer.texture.needsUpdate = true;
    }

    const fillY = vesselLiquidSurfaceY(live);
    const legacyStrength = layer.painted.placed ? 0 : 0.28 * Math.min(1, mass / (inner ? 0.03 : 0.05));
    layer.uniforms.uCondensateLegacy.value.set(legacyStrength, inner ? fillY : layer.bottom,
      inner ? layer.top : Math.max(fillY, layer.bottom + (layer.top - layer.bottom) * 0.2));
    if (!inner) return;
    target.updateWorldMatrix(true, false);
    const elements = target.matrixWorld.elements;
    const up = layer.up.set(elements[1], elements[5], elements[9]).normalize();
    const volume = liquidSurfaceVolume(live);
    const vortex = up.y > 1 - 1e-8 ? vesselVortexSurface(live) : undefined;
    layer.uniforms.uCondensateVortex.value.set((vortex?.coreRadius ?? 1) ** 2, vortex?.amplitude ?? 0, vortex?.offset ?? fillY);
    if (layer.plane.volume !== volume || layer.plane.contents !== live.contents
      || layer.plane.stock !== live.stockMotion || !layer.plane.up.equals(up)) {
      const tilt = Math.atan2(Math.hypot(up.x, up.z), up.y);
      const density = live.volume_ml > 0 ? liquidInventoryMass(live) / live.volume_ml : 1;
      const stockSurface = volume > 0 ? solveStockLiquidSurface(live, up.toArray(), density) : null;
      layer.plane.offset = volume <= 0 ? -1e10 : stockSurface?.c ?? (tilt < 1e-8 ? fillY : solveLevel(profile, tilt, volume).c);
      layer.plane.volume = volume;
      layer.plane.contents = live.contents;
      layer.plane.stock = live.stockMotion;
      layer.plane.up.copy(up);
    }
    layer.uniforms.uCondensateHeadspace.value.set(up.x, up.y, up.z, layer.plane.offset);
  });

  return <mesh ref={mesh} name={`wall_condensate_haze_${vessel.id}_${side}`} geometry={layer.geometry}
    material={layer.material} visible={false} renderOrder={4} />;
}
