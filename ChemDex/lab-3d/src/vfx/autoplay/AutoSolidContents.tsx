import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { donorHome, type AutoExperiment } from './AutoExperiment';
import { autoSolid, AUTO_DONOR_SCALE, solidFlightPosition } from './autoSolid';

function useSolidMaterial(formula: string) {
  const material = useMemo(() => new THREE.MeshPhysicalMaterial(autoSolid(formula).material), [formula]);
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

// Shared static materials & geometries for Auto Lab Spatula + Porcelain Weighing Boat
const SPATULA_HANDLE_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.15 });
const SPATULA_COLLAR_MAT = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.25, metalness: 0.85 });
const SPATULA_STEEL_MAT = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.16, metalness: 0.92, side: THREE.DoubleSide });
const WEIGH_BOAT_MAT = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.22, metalness: 0.02, clearcoat: 0.65, side: THREE.DoubleSide });

const HANDLE_GEO = new THREE.CylinderGeometry(0.052, 0.044, 0.56, 16);
const COLLAR_GEO = new THREE.CylinderGeometry(0.056, 0.045, 0.07, 16);
const SHAFT_GEO = new THREE.CylinderGeometry(0.022, 0.022, 0.26, 12);
// Curved U-shaped laboratory scoopula blade (open half-cylinder trough)
const SCOOP_GEO = new THREE.CylinderGeometry(0.115, 0.095, 0.54, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
const SCOOP_BACK_GEO = new THREE.CircleGeometry(0.095, 12, -Math.PI * 0.42, Math.PI * 0.84);
// Sleek porcelain watch-dish / weighing boat sitting on the bench
const BOAT_BASE_GEO = new THREE.CylinderGeometry(0.46, 0.34, 0.11, 24, 1, true);
const BOAT_FLOOR_GEO = new THREE.CircleGeometry(0.34, 24);
const BOAT_RIM_GEO = new THREE.TorusGeometry(0.46, 0.022, 10, 28);

const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3();
const _scratchMat = new THREE.Matrix4();

export function AutoSolidDonor({ experiment: e, index, onSpatula = false }: { experiment: AutoExperiment; index: number; onSpatula?: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null), donor = e.donors[index];
  const solid = autoSolid(donor.row.formula), material = useSolidMaterial(donor.row.formula);
  useFrame(() => {
    if (!mesh.current || !donor.solid) return;
    let count = 0;
    const total = donor.solid.pieces.length;
    for (let i = donor.solid.released; i < total; i++) {
      if (onSpatula) {
        // Arrange the authentic solid pieces neatly nestled inside the curved spatula scoop trough
        donor.solid.pieces[i].decompose(_scratchPos, _scratchQuat, _scratchScale);
        const worldScale = _scratchScale.x * AUTO_DONOR_SCALE;
        const frac = total > 1 ? (i / (total - 1)) - 0.5 : 0;
        const angle = i * 2.399963;
        const spreadR = total > 1 ? 0.045 * Math.sqrt((i % 7) / 6) : 0;
        _scratchPos.set(
          0.32 + frac * 0.24,
          0.025 + Math.abs(Math.sin(angle)) * 0.022 + worldScale * 0.28,
          Math.cos(angle) * spreadR,
        );
        _scratchScale.setScalar(worldScale);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        mesh.current.setMatrixAt(count++, _scratchMat);
      } else {
        mesh.current.setMatrixAt(count++, donor.solid.pieces[i]);
      }
    }
    mesh.current.count = count; mesh.current.visible = count > 0;
    if (count) mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} name={`auto_donor_solid_${index}`} args={[solid.geometry, material, Math.max(1, donor.solid?.pieces.length ?? 0)]}
    count={0} frustumCulled={false} dispose={null} />;
}

/** Realistic benchtop Porcelain Weighing Boat + animated Stainless-Steel Spatula / Scoopula
 * for solid reagents in Auto Lab (replaces pouring solids out of a liquid Erlenmeyer flask). */
export function AutoSolidSpatulaDonor({
  experiment: e,
  index,
  children,
}: {
  experiment: AutoExperiment;
  index: number;
  children?: React.ReactNode;
}) {
  const spatulaRef = useRef<THREE.Group>(null);
  const home = donorHome(index);

  useFrame(() => {
    if (!spatulaRef.current) return;
    const active = index === e.donorIndex;
    const pose = active ? e.donorPose : { position: [home[0] - 0.12, home[1] - 0.36, home[2]] as [number, number, number], tilt: 0.05 };
    spatulaRef.current.position.set(...pose.position);
    spatulaRef.current.rotation.z = pose.tilt;
    if (e.phase === 'prepare') {
      const t = Math.max(0, Math.min(1, (e.phaseTime - index * 0.1) / 0.7));
      spatulaRef.current.position.x -= (1 - t) * 1.4;
      spatulaRef.current.position.y += (1 - t) * 0.5;
    }
  });

  return (
    <group name={`auto_solid_station_${index}`}>
      {/* Grounded Porcelain Weighing Boat on the lab bench */}
      <group position={[home[0], 0.06, home[2]]} name={`auto_weighing_boat_${index}`}>
        <mesh geometry={BOAT_BASE_GEO} material={WEIGH_BOAT_MAT} dispose={null} />
        <mesh geometry={BOAT_FLOOR_GEO} material={WEIGH_BOAT_MAT} position={[0, -0.054, 0]} rotation={[-Math.PI / 2, 0, 0]} dispose={null} />
        <mesh geometry={BOAT_RIM_GEO} material={WEIGH_BOAT_MAT} position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]} dispose={null} />
        <group position={[0, 0.28, 0.42]}>{children}</group>
      </group>

      {/* Animated Stainless-Steel Laboratory Spatula / Scoopula */}
      <group ref={spatulaRef} position={[home[0] - 0.12, home[1] - 0.36, home[2]]} name={`auto_donor_${index}`}>
        {/* Insulated Dark Ergonomic Handle */}
        <mesh geometry={HANDLE_GEO} material={SPATULA_HANDLE_MAT} position={[-0.36, 0, 0]} rotation={[0, 0, Math.PI / 2]} dispose={null} />
        {/* Stainless Ferrule Collar */}
        <mesh geometry={COLLAR_GEO} material={SPATULA_COLLAR_MAT} position={[-0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]} dispose={null} />
        {/* Cylindrical Steel Neck */}
        <mesh geometry={SHAFT_GEO} material={SPATULA_STEEL_MAT} position={[0.07, 0, 0]} rotation={[0, 0, Math.PI / 2]} dispose={null} />
        {/* U-Shaped Curved Scoopula Trough (concave upward to cradle solid grains/pellets/powder) */}
        <mesh geometry={SCOOP_GEO} material={SPATULA_STEEL_MAT} position={[0.36, 0.085, 0]} rotation={[Math.PI / 2, 0, -Math.PI / 2]} dispose={null} />
        <mesh geometry={SCOOP_BACK_GEO} material={SPATULA_STEEL_MAT} position={[0.09, 0.085, 0]} rotation={[0, -Math.PI / 2, Math.PI]} dispose={null} />
        {/* Authentic Solid Reagent Payload seated inside the scoop */}
        <AutoSolidDonor experiment={e} index={index} onSpatula />
      </group>
    </group>
  );
}

export function AutoSolidFlights({ experiment: e, index }: { experiment: AutoExperiment; index: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null), donor = e.donors[index];
  const solid = autoSolid(donor.row.formula), material = useSolidMaterial(donor.row.formula);
  const object = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    if (!mesh.current || !donor.solid) return;
    let count = 0;
    if (e.donorIndex === index && e.phase === 'dose') for (const flight of donor.solid.flights) {
      if (flight.arrived) continue;
      solidFlightPosition(flight, e.phaseTime, object.position);
      object.quaternion.copy(flight.rotation); object.scale.setScalar(flight.scale); object.updateMatrix();
      mesh.current.setMatrixAt(count++, object.matrix);
    }
    mesh.current.count = count; mesh.current.visible = count > 0;
    if (count) mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} name={`auto_transfer_solid_${index}`} args={[solid.geometry, material, Math.max(1, donor.solid?.pieces.length ?? 0)]}
    count={0} frustumCulled={false} dispose={null} />;
}
