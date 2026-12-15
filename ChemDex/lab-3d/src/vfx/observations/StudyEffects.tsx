import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftParticleTexture } from '../textures';
import { ramp, studySignals, type SceneId } from './observations';
import { type Clock, Particles } from './ObservationEffects';
import { turnProfile } from '../../components/three/labGlassGeometry';

const count = 280;
const seed = (i: number) => {
  const a = Math.sin(i * 63.159 + 1.26) * 1746.27;
  return a - Math.floor(a);
};
const bulb = turnProfile([
  [0, -1],
  [0.45, -1],
  [0.61, -0.93],
  [0.8, -0.78],
  [0.96, -0.5],
  [1.02, -0.23],
  [1, -0.02],
  [0.9, 0.24],
  [0.66, 0.54],
  [0.31, 0.75],
  [0.25, 0.83],
  [0.25, 1.28],
  [0.29, 1.32],
  [0.29, 1.35],
  [0.22, 1.35],
  [0.22, 0.8],
]);
const fluid = turnProfile([
  [0, -0.964],
  [0.435, -0.964],
  [0.59, -0.9],
  [0.78, -0.75],
  [0.93, -0.48],
  [0.99, -0.23],
  [0.97, -0.02],
  [0.9, 0.16],
  [0, 0.16],
]);
const nozzle = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.19, 1.4, 0),
  new THREE.Vector3(-0.2, 1.4, 0),
  new THREE.Vector3(0, 1.3, 0),
  new THREE.Vector3(0, 0.86, 0),
  new THREE.Vector3(0, -0.74, 0),
]);
const filament = new THREE.CatmullRomCurve3(
  Array.from(
    { length: 251 },
    (_, i) =>
      new THREE.Vector3(
        0.16 * Math.sin(i * 0.72) * Math.cos(i * 0.154),
        0.18 * Math.sin(i * 0.43),
        0.16 * Math.cos(i * 0.72),
      ),
  ),
  false,
);
function Crystallization({ clock }: { clock: Clock }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const d = useMemo(() => new THREE.Object3D(), []);
  const white = useRef<THREE.MeshPhysicalMaterial>(null);
  const stem = useRef<THREE.Mesh>(null);
  const sites = useMemo(
    () =>
      Array.from({ length: 560 }, (_, i) => {
        const y = seed(i) * 1.03 - 0.914;
        const r = Math.min(0.874, Math.sqrt(1 - (y + 0.24) ** 2)) * 0.948 * Math.sqrt(seed(i + 661));
        const angle = i * 2.4;
        return [r * Math.sin(angle), y, r * Math.cos(angle), Math.hypot(r, y + 0.24) * 0.84];
      }).sort((a, b) => a[3] - b[3]),
    [],
  );
  useFrame(() => {
    const t = clock.current;
    const f = studySignals(t).needles;
    if (!ref.current || !white.current || !stem.current) return;
    white.current.opacity = 0.18 + 0.67 * ramp(t, 0.25, 0.415);
    white.current.roughness = 0.04 + 0.68 * f;
    stem.current.position.y = 1.95 - 1.12 * ramp(t, 0.08, 0.21);
    let n = 0;
    for (const [x, y, z, start] of sites) {
      if (f <= start) break;
      const size = ramp(f, start, start + 0.17);
      d.position.set(x, y, z);
      d.rotation.set(seed(n) * 3, seed(n + 8) * 5, seed(n + 16) * 3);
      d.scale.set(0.074 * size, 0.17 * size, 0.061 * size);
      d.updateMatrix();
      ref.current.setMatrixAt(n++, d.matrix);
    }
    ref.current.count = n;
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <mesh geometry={bulb} renderOrder={10}>
        <meshPhysicalMaterial
          color="#dceefe"
          transparent
          opacity={0.19}
          clearcoat={1}
          roughness={0.065}
          depthWrite={false}
        />
      </mesh>
      <mesh geometry={fluid} renderOrder={3}>
        <meshPhysicalMaterial ref={white} color="#fffdec" transparent depthWrite={false} />
      </mesh>
      <mesh ref={stem}>
        <cylinderGeometry args={[0.028, 0.028, 2.14, 14]} />
        <meshStandardMaterial color="#adb9bc" />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, sites.length]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#f5f1d8" roughness={0.33} flatShading />
      </instancedMesh>
    </>
  );
}
function Iron({ clock }: { clock: Clock }) {
  const sparks = useRef<THREE.InstancedMesh>(null),
    wool = useRef<THREE.Mesh>(null),
    lamp = useRef<THREE.PointLight>(null),
    halo = useRef<THREE.Sprite>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    if (!sparks.current || !wool.current || !lamp.current || !halo.current) return;
    const t = clock.current;
    const { iron } = studySignals(t),
      y = 1.24 - 2.018 * ramp(t, 0.175, 0.288);
    wool.current.position.y = y;
    wool.current.scale.setScalar(1 - 0.34 * ramp(t, 0.2, 0.47));
    const mat = wool.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = iron * 5 + 0.18 * (1 - ramp(t, 0.37, 0.58));
    lamp.current.position.y = y;
    lamp.current.intensity = iron * 4;
    halo.current.position.y = y;
    halo.current.scale.setScalar(1.6 * iron + 0.45);
    halo.current.material.opacity = iron;
    let n = 0;
    for (let i = 0; i < 110; i++) {
      const born = 0.14 + seed(i) * 0.16;
      const age = (t - born) * 12;
      if (age < 0 || age > 0.62) continue;
      const h = 1.24 - 2.018 * ramp(born, 0.175, 0.288) + age * (seed(i + 230) * 2) - 4.9 * age ** 2;
      const r = age * (0.44 + seed(i + 127) * 1.32);
      if (h < -0.9 || r > (h < 1.14 ? 0.312 : 0.64)) continue;
      dummy.position.set(r * Math.sin(i), h, r * Math.cos(i));
      dummy.rotation.set(0.42 * Math.cos(i), 0, -0.42 * Math.sin(i));
      dummy.scale.set(0.009, 0.018 + 0.124 * age, 0.009);
      dummy.updateMatrix();
      sparks.current.setMatrixAt(n++, dummy.matrix);
    }
    sparks.current.count = n;
    sparks.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <mesh ref={wool}>
        <tubeGeometry args={[filament, 390, 0.012, 6, false]} />
        <meshStandardMaterial emissive="#ff5712" color="#262426" roughness={0.75} />
      </mesh>
      <pointLight ref={lamp} color="#ff9222" distance={3} />
      <sprite ref={halo} renderOrder={9}>
        <spriteMaterial
          map={getSoftParticleTexture(128)}
          depthWrite={false}
          transparent
          blending={THREE.AdditiveBlending}
          color="#ffb34e"
        />
      </sprite>
      <instancedMesh ref={sparks} args={[undefined, undefined, 110]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#fff09b" toneMapped={false} />
      </instancedMesh>
      <Particles kind="ironWool" clock={clock} />
    </>
  );
}
export function StudyEffects({ kind, clock }: { kind: SceneId; clock: Clock }) {
  const mirror = useRef<THREE.Mesh>(null),
    powder = useRef<THREE.InstancedMesh>(null);
  const d = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const t = clock.current;
    if (mirror.current) {
      const f = studySignals(t).mirror;
      const mat = mirror.current.material as THREE.MeshStandardMaterial;
      mat.opacity = f;
      mat.roughness = 0.61 - 0.505 * f;
      mirror.current.scale.y = 0.18 + 0.82 * f;
      mirror.current.position.y = -0.72 + 0.79 * mirror.current.scale.y;
    }
    if (powder.current) {
      const f = studySignals(t).black;
      const n = Math.round(count * f);
      for (let i = 0; i < n; i++) {
        const h = (seed(i + 3) * 0.87 + 0.035 * Math.sin(53 * t + i)) * (1 - ramp(t, 0.75, 0.93));
        const r = 0.194 * Math.sqrt(seed(i));
        d.position.set(r * Math.cos(i), -0.849 + h + 0.024 * seed(i + 34), r * Math.sin(i));
        d.rotation.set(i, 3 * i, 0);
        d.scale.setScalar(0.016 + seed(i + 80) * 0.023);
        d.updateMatrix();
        powder.current.setMatrixAt(i, d.matrix);
      }
      powder.current.count = n;
      powder.current.instanceMatrix.needsUpdate = true;
    }
  });
  if (kind === 'crystal') return <Crystallization clock={clock} />;
  if (kind === 'ironWool') return <Iron clock={clock} />;
  if (kind === 'mirror')
    return (
      <mesh ref={mirror} renderOrder={6}>
        <cylinderGeometry args={[0.323, 0.323, 1.58, 48, 1, true]} />
        <meshStandardMaterial color="#eff2ff" metalness={0.69} envMapIntensity={2.1} transparent depthWrite={false} />
      </mesh>
    );
  if (kind === 'oxide')
    return (
      <instancedMesh ref={powder} args={[undefined, undefined, count]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#161517" flatShading />
      </instancedMesh>
    );
  if (kind === 'limewater')
    return (
      <>
        <mesh>
          <tubeGeometry args={[nozzle, 56, 0.028, 12, false]} />
          <meshPhysicalMaterial color="#9abecf" transparent opacity={0.72} depthWrite={false} />
        </mesh>
        <Particles kind="limewater" clock={clock} />
      </>
    );
  return null;
}
