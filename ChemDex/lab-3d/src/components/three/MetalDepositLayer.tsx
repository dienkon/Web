import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VesselState } from '../../types/chemistry';
import { attachedMetalMassForCarrier, DEPOSIT_DENSITY_G_ML, metalSurfaceAppearances, unresolvedMetalMassForSubstrate } from '../../science/metalSurfaceAppearance';
import { DEPOSIT_AGGREGATES_PER_CARRIER, metalDepositAnchors, metalDepositPlacementInto, type MetalDepositAnchor } from '../../science/metalDepositGeometry';
import { sameMolecularFormula } from '../../science/speciesIdentity';
import { solidSceneVolume } from '../../science/vesselDimensions';
import { createPrecipitateGeometry } from '../../simulation/render/precipitateGeometry';
import { getPrecipitateProfile } from '../../simulation/core/SimulationConfig';
import { stockPointInAqueousLiquid } from '../../physical/stockLiquidContact';
import { METERS_PER_SCENE_UNIT } from '../../science/sceneUnits';

const _depositMatrix = new THREE.Matrix4();
const _sharedDepositGeo = new Map<string, THREE.BufferGeometry>();

function getSharedMetalDepositGeometry(product: string, reduced: boolean): THREE.BufferGeometry {
  const key = `${product}:${reduced ? 'r' : 'f'}`;
  let geo = _sharedDepositGeo.get(key);
  if (!geo) {
    geo = createPrecipitateGeometry(getPrecipitateProfile(product), reduced ? 'reduced' : 'full');
    _sharedDepositGeo.set(key, geo);
  }
  return geo;
}

export interface DepositCarrier { id?: string; matrix: THREE.Matrix4;
  /** Fraction of all surviving substrate mass, including other stock forms. */
  share: number }
export interface MetalDepositFrame { vessel: VesselState; geometry: THREE.BufferGeometry; carriers: DepositCarrier[];
  /** Bench spill matrices already use global scene units, outside a vessel. */
  worldSpace?: boolean; supportFloorY?: number }

/** Shared manual/automatic rendering. Each supported metal owns independent
 * instances, so a later deposit cannot recolor or erase an older metal. */
export function MetalDepositLayers({ substrate, readFrame, capacity }: {
  substrate: string; readFrame: () => MetalDepositFrame | null; capacity: number;
}) {
  const [products, setProducts] = useState<string[]>([]), productKey = useRef('');
  useFrame(() => {
    const frame = readFrame();
    const next = frame ? [...new Set(metalSurfaceAppearances(frame.vessel).filter(group =>
      sameMolecularFormula(group.substrate, substrate) && DEPOSIT_DENSITY_G_ML[group.product] > 0)
      .map(group => group.product))].sort() : [];
    const key = next.join('|');
    if (key !== productKey.current) { productKey.current = key; setProducts(next); }
  });
  // Register only metals that actually exist on this mechanical host. Silver
  // grown by consuming its copper coat therefore renders on an iron carrier,
  // without allocating every possible metal palette for each uncoated grain.
  return <>{products.map(product => <MetalDepositLayer key={product}
    substrate={substrate} product={product} readFrame={readFrame} capacity={capacity} />)}</>;
}

function MetalDepositLayer({ substrate, product, readFrame, capacity }: {
  substrate: string; product: string; readFrame: () => MetalDepositFrame | null; capacity: number;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  // Use reduced faceted crystal geometry when hosting many grains (e.g. Fe filings, Cu turnings)
  // to prevent 200k-500k triangle explosions while preserving crisp metallic crystal silhouettes.
  const reducedDetail = capacity > 4;
  const geometry = useMemo(() => getSharedMetalDepositGeometry(product, reducedDetail), [product, reducedDetail]);
  const cache = useRef(new Map<string, { source: THREE.BufferGeometry; wetSig: string; anchors: MetalDepositAnchor[] }>());
  const uploadSig = useRef('');
  useFrame(() => {
    const target = mesh.current, frame = readFrame();
    if (!target) return;
    if (!frame) {
      if (target.count !== 0) { target.count = 0; uploadSig.current = ''; }
      return;
    }
    const { vessel, carriers } = frame;
    const coating = metalSurfaceAppearances(vessel).find(group => group.product === product && sameMolecularFormula(group.substrate, substrate));
    if (!coating) {
      if (target.count !== 0) target.count = 0;
      cache.current.clear();
      uploadSig.current = '';
      return;
    }
    const unresolvedMass = unresolvedMetalMassForSubstrate(vessel, substrate, product);
    const masses = carriers.map(carrier => carrier.id ? attachedMetalMassForCarrier(vessel, carrier.id, product)
      : unresolvedMass * carrier.share);
    const totalMass = masses.reduce((sum, mass) => sum + mass, 0);
    // Re-evaluate wet surface anchors if liquid volume or carrier orientation shifts meaningfully
    const volQuant = frame.worldSpace ? 'spill' : `${Math.round((vessel.volume_ml ?? 0) * 4)}:${Math.round((vessel.rotationZ ?? 0) * 20)}`;
    const frameSigParts: string[] = [product, volQuant, totalMass.toExponential(4)];
    for (let i = 0; i < carriers.length; i++) {
      if (!(masses[i] > 0)) continue;
      const e = carriers[i].matrix.elements;
      frameSigParts.push(`${carriers[i].id ?? i}:${masses[i].toExponential(4)}:${Math.round(e[12] * 400)}:${Math.round(e[13] * 400)}:${Math.round(e[14] * 400)}:${Math.round(e[0] * 120)}:${Math.round(e[5] * 120)}`);
    }
    const nextUploadSig = frameSigParts.join('|');
    if (nextUploadSig === uploadSig.current && target.userData.metalDeposit) return;

    // Adaptive aggregate density per carrier conserves exact total deposited volume
    // while keeping total draw triangles & CPU anchor computation silky-smooth at 60 FPS.
    const perCarrierAggregates = carriers.length > 24 ? 2 : carriers.length > 8 ? 4 : DEPOSIT_AGGREGATES_PER_CARRIER;
    const compactSampling = carriers.length > 6;
    const alive = new Set<string>();
    let inLiquid: ReturnType<typeof stockPointInAqueousLiquid> | undefined;
    let instanceIndex = 0;
    let rebuiltThisFrame = 0;
    let pendingRebuilds = false;
    const maxRebuildsPerFrame = carriers.length > 12 ? 8 : carriers.length;
    const maxInstances = capacity * DEPOSIT_AGGREGATES_PER_CARRIER;
    for (let index = 0; index < carriers.length; index++) {
      const carrier = carriers[index];
      const ml = masses[index] / DEPOSIT_DENSITY_G_ML[product];
      const volume = frame.worldSpace ? ml * 1e-6 / METERS_PER_SCENE_UNIT ** 3 : solidSceneVolume(vessel, ml);
      if (!(volume > 0)) continue;
      const key = carrier.id ?? `static:${index}`;
      alive.add(key);
      const ce = carrier.matrix.elements;
      const wetSig = `${volQuant}:${Math.round(ce[13] * 60)}:${Math.round(ce[4] * 24)}:${Math.round(ce[5] * 24)}`;
      let entry = cache.current.get(key);
      if (!entry || entry.source !== frame.geometry || (entry.wetSig !== wetSig && rebuiltThisFrame < maxRebuildsPerFrame)) {
        if (!frame.worldSpace) inLiquid ??= stockPointInAqueousLiquid(vessel);
        entry = { source: frame.geometry, wetSig, anchors: metalDepositAnchors(frame.geometry, carrier.matrix, geometry, volume,
          frame.worldSpace ? undefined : vessel.type, perCarrierAggregates, inLiquid, frame.supportFloorY, compactSampling) };
        cache.current.set(key, entry);
        rebuiltThisFrame++;
      } else if (entry.wetSig !== wetSig) {
        pendingRebuilds = true;
      }
      const anchorShare = entry.anchors.length > 0 ? volume / entry.anchors.length : 0;
      for (let a = 0; a < entry.anchors.length && instanceIndex < maxInstances; a++) {
        target.setMatrixAt(instanceIndex++, metalDepositPlacementInto(_depositMatrix, entry.anchors[a], carrier.matrix, geometry, anchorShare));
      }
    }
    for (const key of cache.current.keys()) if (!alive.has(key)) cache.current.delete(key);
    target.count = instanceIndex;
    target.instanceMatrix.needsUpdate = target.count > 0;
    target.userData.metalDeposit = { product, mass_g: totalMass,
      carrierIds: carriers.filter((_, i) => masses[i] > 0).map(carrier => carrier.id), support: 'stock-mesh-surface' };
    uploadSig.current = pendingRebuilds ? '' : nextUploadSig;
  });
  const metalStyle = product === 'Ag'
    ? { color: '#e2e8f0', metalness: 0.97, roughness: 0.16, envMapIntensity: 1.95 }
    : product === 'Pb'
      ? { color: '#7b8494', metalness: 0.88, roughness: 0.26, envMapIntensity: 1.45 }
      : product === 'Fe'
        ? { color: '#64748b', metalness: 0.86, roughness: 0.36, envMapIntensity: 1.35 }
        : { color: '#c26a3d', metalness: 0.92, roughness: 0.32, envMapIntensity: 1.5 };
  return <instancedMesh ref={mesh} name={`stock_coating_${substrate}_${product}`} args={[geometry, undefined, capacity * DEPOSIT_AGGREGATES_PER_CARRIER]}
    count={0} frustumCulled={false} renderOrder={3}>
    <meshStandardMaterial
      color={metalStyle.color}
      metalness={metalStyle.metalness}
      roughness={metalStyle.roughness}
      envMapIntensity={metalStyle.envMapIntensity}
    />
  </instancedMesh>;
}
