import { StudyEffects } from './StudyEffects';
import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  studySignals,
  solutionSignals,
  burnProfiles,
  burnState,
  metalPosition,
  ramp,
  type Burn,
  type SceneId,
} from './observations';
import { Particles, Flame, type Clock } from './ObservationEffects';
import { createVesselLatheGeometry, getGlassMaterials } from '../materials/glass';
import { turnProfile, createPlug } from '../../components/three/labGlassGeometry';
import { getSoftParticleTexture } from '../textures';

type Props = { kind: SceneId; clock: Clock };
const dish = turnProfile([
  [0, 0],
  [0.21, 0],
  [0.34, 0.085],
  [0.35, 0.11],
  [0.33, 0.13],
  [0.2, 0.04],
  [0, 0.04],
]);
const liquid = turnProfile([
  [0, -0.955],
  [0.956, -0.955],
  [0.959, 0.225],
  [0.941, 0.205],
  [0.89, 0.2],
  [0, 0.2],
]);
const flaskLiquid = turnProfile([
  [0, -0.95],
  [1.19, -0.95],
  [0.9, -0.39],
  [0.85, -0.405],
  [0, -0.405],
]);
const tubeLiquid = turnProfile([
  [0, -0.953],
  [0.13, -0.93],
  [0.24, -0.85],
  [0.31, -0.74],
  [0.326, -0.62],
  [0.326, 0.217],
  [0.315, 0.2],
  [0, 0.2],
]);
const tubeWall = turnProfile([
  [0, -1],
  [0.146, -0.97],
  [0.27, -0.88],
  [0.345, -0.76],
  [0.36, -0.62],
  [0.36, 1.08],
  [0.39, 1.11],
  [0.387, 1.134],
  [0.335, 1.14],
  [0.33, 1.094],
  [0.33, -0.62],
  [0.31, -0.74],
  [0.24, -0.85],
  [0.13, -0.93],
  [0, -0.953],
]);
const stopper = createPlug('flask');
const flaskKinds: SceneId[] = ['traffic', 'blueBottle', 'permanganate', 'redP', 'magnesium'];
const tubeKinds: SceneId[] = ['ironWool', 'mirror', 'oxide', 'limewater', 'copper', 'mgWater', 'aluminate', 'nitric'];
const spiral = new THREE.CatmullRomCurve3(
  Array.from({ length: 121 }, (_, i) => {
    const a = i * 0.28;
    return new THREE.Vector3(0.255 * Math.cos(a), i * 0.012 - 0.81, 0.255 * Math.sin(a));
  }),
);
const platingCount = 650;
const silver = '#becad4';
export function Glass({ kind }: { kind: SceneId }) {
  const flask = flaskKinds.includes(kind);
  const surfaces = useMemo(() => createVesselLatheGeometry(flask ? 'flask' : 'beaker', 64), [flask]);
  const mats = getGlassMaterials('medium');
  useEffect(
    () => () => {
      surfaces.outer.dispose();
      surfaces.inner.dispose();
    },
    [surfaces],
  );
  if (tubeKinds.includes(kind))
    return <mesh geometry={tubeWall} material={mats.front} renderOrder={10} dispose={null} />;
  if (flask)
    return (
      <>
        <mesh geometry={surfaces.outer} material={mats.front} renderOrder={10} dispose={null} />
        <mesh geometry={surfaces.inner} material={mats.back} renderOrder={1} dispose={null} />
        {(kind === 'blueBottle' || kind === 'traffic') && (
          <mesh position={[0, 1.5, 0]}>
            <primitive object={stopper} attach="geometry" dispose={null} />
            <meshStandardMaterial color="#85522f" roughness={0.77} />
          </mesh>
        )}
      </>
    );
  return (
    <>
      <mesh geometry={surfaces.outer} material={mats.front} renderOrder={10} dispose={null} />
      <mesh geometry={surfaces.inner} material={mats.back} renderOrder={1} dispose={null} />
      {[-0.972, 0.992].map((y) => (
        <mesh key={y} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
          <torusGeometry args={[y < 0 ? 0.964 : 1.01, 0.024, 8, 64]} />
          <meshPhysicalMaterial color="#d6efff" roughness={0.085} transparent opacity={0.42} depthWrite={false} />
        </mesh>
      ))}
      {Array.from({ length: 13 }, (_, i) => (
        <mesh key={i} position={[-0.28, -0.74 + i * 0.13, 0.965]} rotation={[0, -0.285, 0]}>
          <boxGeometry args={[i % 3 === 0 ? 0.19 : 0.077, 0.009, 0.006]} />
          <meshBasicMaterial color="#c4dbe5" transparent opacity={0.68} />
        </mesh>
      ))}
    </>
  );
}

const copperBlue = new THREE.Color('#077697');
const yellow = new THREE.Color('#ebc315'),
  lime = new THREE.Color('#91c509'),
  orange = new THREE.Color('#c05212'),
  dark = new THREE.Color('#241b18');
const green = new THREE.Color('#007833'),
  azure = new THREE.Color('#063dda'),
  brown = new THREE.Color('#321819'),
  magenta = new THREE.Color('#dc209e');
function Solution({ kind, clock }: Props) {
  const ref = useRef<THREE.MeshPhysicalMaterial>(null);
  const start = useMemo(
    () => new THREE.Color(kind === 'copper' ? '#09b9ec' : kind === 'fluoride' ? '#b22712' : '#d2edfb'),
    [kind],
  );
  const end = useMemo(
    () => new THREE.Color(kind === 'nitric' ? '#009fff' : kind === 'copper' ? '#f4ebbd' : '#e6f6ff'),
    [kind],
  );
  useFrame(() => {
    if (!ref.current) return;
    const t = clock.current;
    const blend = kind === 'copper' ? ramp(t, 0.35, 0.74) : ramp(t, 0.09, 0.89);
    ref.current.color.copy(start).lerp(end, blend);
    ref.current.opacity =
      kind === 'copper'
        ? 0.67 - 0.36 * blend
        : kind === 'fluoride'
          ? 0.9 - 0.68 * blend
          : kind === 'nitric'
            ? 0.2 + 0.48 * blend
            : 0.22;
    const mat = ref.current;
    const { diluted, blue, pink } = solutionSignals(t);
    if (kind === 'limewater') {
      mat.color.set('#f1f8ff');
      mat.opacity = 0.16 + 0.8 * studySignals(t).milk;
    } else if (kind === 'oxide') {
      const f = studySignals(t);
      mat.color
        .copy(start)
        .lerp(copperBlue, f.blueCopper)
        .lerp(dark, 0.85 * f.black);
      mat.opacity = 0.2 + 0.67 * ramp(t, 0.125, 0.22);
    } else if (kind === 'mirror') {
      mat.color.copy(start).lerp(dark, studySignals(t).soot);
      mat.opacity = 0.16 + 0.68 * studySignals(t).soot;
    } else if (kind === 'traffic') {
      const f = studySignals(t);
      mat.color.copy(yellow).lerp(lime, f.green).lerp(orange, f.red).lerp(yellow, f.yellow);
      mat.opacity = 0.86;
    } else if (kind === 'nitric') {
      mat.color
        .copy(start)
        .lerp(green, ramp(t, 0.07, 0.18))
        .lerp(end, diluted);
      mat.opacity = 0.14 + 0.71 * ramp(t, 0.06, 0.21) - 0.18 * diluted;
    } else if (kind === 'blueBottle') {
      mat.color.copy(start).lerp(azure, blue);
      mat.opacity = 0.2 + 0.74 * blue;
    } else if (kind === 'permanganate') {
      mat.color.copy(start).lerp(brown, ramp(t, 0.5, 0.59));
      mat.opacity = 0.2 + 0.55 * ramp(t, 0.5, 0.59);
    } else if (kind === 'mgWater' || kind === 'naIndicator') {
      const f = kind === 'mgWater' ? pink : ramp(t, 0.1, 0.72);
      mat.color.copy(start).lerp(magenta, f);
      mat.opacity = 0.18 + 0.58 * f;
    } else if (kind === 'aluminate') mat.opacity = 0.21 + 0.24 * solutionSignals(t).foam;
    else if (kind === 'zinc') mat.opacity = 0.17 + 0.28 * ramp(t, 0.31, 0.9);
  });
  return (
    <mesh renderOrder={3}>
      <primitive
        object={flaskKinds.includes(kind) ? flaskLiquid : tubeKinds.includes(kind) ? tubeLiquid : liquid}
        attach="geometry"
        dispose={null}
      />
      <meshPhysicalMaterial ref={ref} roughness={0.11} transparent depthWrite={false} clearcoat={0.65} />
    </mesh>
  );
}

function Metals({ kind, clock }: Props) {
  const ref = useRef<THREE.Mesh>(null);
  const shape = useMemo(() => {
    const geo = new THREE.BoxGeometry(1.55, 1.45, 1.65, 8, 8, 8);
    geo.morphAttributes.position = [geo.attributes.position.clone()];
    const rounded = geo.morphAttributes.position[0];
    const point = new THREE.Vector3();
    for (let i = 0; i < rounded.count; i++) {
      point.fromBufferAttribute(geo.attributes.position, i).normalize();
      rounded.setXYZ(i, point.x, point.y, point.z);
    }
    return geo;
  }, []);
  useEffect(() => () => shape.dispose(), [shape]);
  const na = kind === 'naWater' || kind === 'naIndicator',
    floating = na || kind === 'liWater';
  const color = kind === 'nitric' ? '#cc6930' : kind === 'peroxide' || kind === 'steam' ? '#2a2323' : silver;
  useFrame(() => {
    const obj = ref.current;
    if (!obj) return;
    const t = clock.current;
    if (floating) {
      const { x, z, radius } = metalPosition(na, t);
      obj.position.set(x, 0.203 + radius * (na ? 0.1 : 0.39), z);
      obj.scale.setScalar(radius);
      if (na && obj.morphTargetInfluences) obj.morphTargetInfluences[0] = ramp(t, 0.045, 0.23);
      obj.rotation.y = t * (na ? 31 : 11);
      obj.visible = radius > 0;
    } else {
      const f =
        kind === 'peroxide' || kind === 'steam'
          ? 1
          : 1 - 0.63 * ramp(t, kind === 'beryllium' ? 0.36 : kind === 'aluminate' ? 0.25 : 0.06, 0.96);
      obj.position.y = (tubeKinds.includes(kind) ? -0.88 : -0.95) + 0.1 * f;
      obj.scale.set(0.26 * f, 0.105 * f, 0.22 * f);
      if (kind === 'aluminate') {
        obj.position.y = -0.31 + solutionSignals(t).foam * 0.42;
        const a = 1 - ramp(t, 0.32, 0.84);
        obj.scale.set(0.19 * a, 0.55 * a, 0.15 * a);
      }
    }
  });
  return (
    <>
      <mesh ref={ref} args={na ? [shape] : []} rotation={[0, 0.34, 0]}>
        {!na && <dodecahedronGeometry args={[1, 0]} />}
        <meshStandardMaterial color={color} metalness={0.72} roughness={na ? 0.21 : 0.43} flatShading />
      </mesh>
      <Particles kind={kind === 'steam' ? 'peroxide' : kind === 'nitric' ? 'copperBubbles' : kind} clock={clock} />
    </>
  );
}

function Coil({ clock }: { clock: Clock }) {
  const plating = useRef<THREE.InstancedMesh>(null);
  const sites = useMemo(
    () => Array.from({ length: platingCount }, (_, i) => spiral.getPointAt(((i * 0.61803) % 1) * 0.68)),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    if (!plating.current) return;
    let n = 0;
    for (let i = 0; i < sites.length; i++) {
      const f = ramp(clock.current, 0.36 + (i / platingCount) * 0.38, 0.49 + (i / platingCount) * 0.38);
      if (f === 0) break;
      dummy.position.copy(sites[i]);
      dummy.rotation.set(i * 2.3, i, 0);
      const size = f * (0.035 + 0.011 * Math.sin(i * 74.7));
      dummy.scale.set(size, size * 1.19, size * 1.09);
      dummy.updateMatrix();
      plating.current.setMatrixAt(n++, dummy.matrix);
    }
    plating.current.count = n;
    plating.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <mesh>
        <tubeGeometry args={[spiral, 256, 0.032, 10, false]} />
        <meshStandardMaterial metalness={0.8} color={silver} roughness={0.25} />
      </mesh>
      <instancedMesh ref={plating} args={[undefined, undefined, platingCount]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#a54b29" roughness={0.62} metalness={0.43} flatShading />
      </instancedMesh>
    </>
  );
}

function Discharge({ clock }: { clock: Clock }) {
  const light = useRef<THREE.PointLight>(null),
    plasma = useRef<THREE.MeshBasicMaterial>(null),
    halo = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const t = clock.current;
    const f = solutionSignals(t).neon * (0.97 + 0.03 * Math.sin(t * 242));
    if (light.current) light.current.intensity = f * 2;
    if (plasma.current) plasma.current.opacity = f;
    if (halo.current) halo.current.opacity = f * 0.25;
  });
  return (
    <group scale={0.88} position={[0, 0.158, 0]}>
      <mesh>
        <capsuleGeometry args={[0.21, 1.96, 10, 36]} />
        <meshPhysicalMaterial
          color="#e6faff"
          clearcoat={1}
          roughness={0.06}
          transparent
          opacity={0.23}
          depthWrite={false}
        />
      </mesh>
      {[-1, 1].map((d) => (
        <group position={[0, d * 0.91, 0]} key={d}>
          <mesh>
            <cylinderGeometry args={[0.145, 0.145, 0.25, 32]} />
            <meshStandardMaterial color="#7f8f9e" roughness={0.33} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.2 * d, 0]}>
            <cylinderGeometry args={[0.027, 0.027, 0.36, 12]} />
            <meshStandardMaterial color="#bbbbbb" />
          </mesh>
        </group>
      ))}
      <mesh>
        <capsuleGeometry args={[0.122, 1.32, 10, 24]} />
        <meshBasicMaterial ref={plasma} color="#ff531c" toneMapped={false} transparent depthWrite={false} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.198, 0.198, 1.53, 32]} />
        <meshBasicMaterial
          ref={halo}
          color="#ff410c"
          blending={THREE.AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, -1.23, 0]}>
        <cylinderGeometry args={[0.29, 0.36, 0.165, 32]} />
        <meshStandardMaterial color="#1d2531" />
      </mesh>
      <pointLight ref={light} color="#ff541b" distance={2.6} />
    </group>
  );
}

function Combustion({ kind, clock }: { kind: Burn; clock: Clock }) {
  const sample = useRef<THREE.Mesh>(null),
    residue = useRef<THREE.Group>(null);
  const ribbon = kind === 'magnesium' || kind === 'carbon';
  const initial =
    kind === 'redP'
      ? '#853528'
      : kind === 'sulfur'
        ? '#efc339'
        : kind === 'whiteP'
          ? '#eadcad'
          : kind === 'graphite'
            ? '#34343a'
            : silver;
  useFrame(() => {
    const { spent: f, light } = burnState(kind, clock.current);
    if (sample.current) {
      const scale = Math.cbrt(1 - f);
      const mat = sample.current.material as THREE.MeshStandardMaterial;
      mat.emissive.set(kind === 'graphite' ? '#fc4009' : kind === 'lithium' ? '#ff8518' : '#fff8dc');
      mat.emissiveIntensity = light * 2.6;
      if (ribbon) {
        sample.current.scale.set(0.11, 0.92 * (1 - f), 0.022);
        sample.current.position.y = 0.06 + 0.46 * f;
      } else {
        sample.current.position.y = -0.43 + 0.1 * scale;
        sample.current.scale.set(0.235 * scale, 0.095 * scale, 0.18 * scale);
        if (kind === 'sulfur') {
          const melt = ramp(clock.current, 0.13, 0.26);
          sample.current.scale.y *= 1 - 0.78 * melt;
          sample.current.position.y -= 0.073 * melt * scale;
          mat.color.setRGB(1 - 0.72 * melt, 0.6 - 0.57 * melt, 0.02);
          mat.roughness = 0.55 - 0.39 * melt;
        }
      }
    }
    if (residue.current) residue.current.scale.setScalar(Math.cbrt(f));
  });
  return (
    <>
      {kind !== 'flash' && (
        <>
          <mesh position={[0, -0.48, 0]}>
            <primitive object={dish} attach="geometry" dispose={null} />
            <meshStandardMaterial color="#8e969a" metalness={0.68} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.73, 0]}>
            <cylinderGeometry args={[0.04, 0.061, 0.5, 20]} />
            <meshStandardMaterial color={silver} metalness={0.68} />
          </mesh>
          {ribbon && (
            <group>
              <mesh position={[0, kind === 'magnesium' ? 1.52 : 1.021, 0]}>
                <boxGeometry args={[kind === 'magnesium' ? 0.96 : 2.22, 0.04, 0.092]} />
                <meshStandardMaterial color="#969994" metalness={0.76} roughness={0.25} />
              </mesh>
              <mesh position={[0, kind === 'magnesium' ? 1.04 : 0.79, 0]}>
                <cylinderGeometry args={[0.019, 0.019, kind === 'magnesium' ? 0.96 : 0.47, 16]} />
                <meshStandardMaterial color="#7c8590" metalness={0.65} />
              </mesh>
              <mesh position={[0, 0.515, 0]}>
                <boxGeometry args={[0.15, 0.11, 0.054]} />
                <meshStandardMaterial color="#545f6a" metalness={0.68} roughness={0.42} />
              </mesh>
            </group>
          )}
          <mesh ref={sample}>
            {ribbon ? <boxGeometry /> : <dodecahedronGeometry args={[1, 0]} />}
            <meshStandardMaterial
              color={initial}
              roughness={0.5}
              metalness={initial === silver ? 0.65 : 0.08}
              flatShading
            />
          </mesh>
          {['magnesium', 'carbon', 'lithium'].includes(kind) && (
            <group ref={residue} position={[0, -0.425, 0]}>
              {Array.from({ length: 15 }, (_, i) => (
                <mesh
                  key={i}
                  position={[0.16 * Math.cos(i * 2.4), 0.01 * (i % 3), 0.14 * Math.sin(i * 2.4)]}
                  rotation={[i, i, 0]}
                >
                  <dodecahedronGeometry args={[0.068, 0]} />
                  <meshStandardMaterial
                    color={kind === 'carbon' && i % 3 === 0 ? '#211e20' : '#fafafa'}
                    flatShading
                  />
                </mesh>
              ))}
            </group>
          )}
        </>
      )}
      <Flame kind={kind} clock={clock} />
      {burnProfiles[kind][3] > 0 && <Particles kind={kind} clock={clock} />}
    </>
  );
}

function Rocks({ kind, clock }: Props) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.rotation.y = clock.current * Math.PI * 2;
  });
  return (
    <group ref={ref} position={[0, -0.39, 0]}>
      <mesh position={[0, -0.54, 0]}>
        <cylinderGeometry args={[1.06, 1.14, 0.14, 64]} />
        <meshStandardMaterial color="#acbec6" roughness={0.62} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <mesh
          key={i}
          position={[i ? 0.57 * Math.cos(i * 2.4) : 0, i ? -0.19 : 0.03, i ? 0.57 * Math.sin(i * 2.4) : 0]}
          rotation={[i * 0.56, i * 1.35, i * 0.41]}
        >
          <icosahedronGeometry args={[i ? 0.31 : 0.49, 0]} />
          <meshStandardMaterial
            color={kind === 'silicon' ? '#888ba0' : '#29262b'}
            roughness={kind === 'silicon' ? 0.24 : 0.55}
            metalness={0.68}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}

function Specimen({ clock }: { clock: Clock }) {
  const tube = useRef<THREE.Group>(null),
    balls = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.current;
    if (tube.current) tube.current.rotation.z = Math.PI / 2 + 0.42 * Math.sin(t * 11);
    if (balls.current) balls.current.position.y = 0.458 * Math.tanh(4 * Math.sin(t * 11 - 0.42));
  });
  return (
    <group ref={tube}>
      <mesh>
        <capsuleGeometry args={[0.304, 1.96, 8, 32]} />
        <meshPhysicalMaterial
          color="#e3f6ff"
          clearcoat={1}
          transparent
          opacity={0.18}
          roughness={0.09}
          depthWrite={false}
        />
      </mesh>
      <group ref={balls}>
        {[0.18, 0.13, 0.19, 0.087].map((r, i) => (
          <mesh key={i} position={[[0.03, -0.025, 0.05, -0.06][i], [-0.45, -0.14, 0.18, 0.46][i], 0.01]}>
            <sphereGeometry args={[r, 24, 16]} />
            <meshStandardMaterial color="#a5a3a0" metalness={0.8} roughness={0.48} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
function Soap({ clock }: { clock: Clock }) {
  const foam = useRef<THREE.InstancedMesh>(null);
  const obj = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    if (!foam.current) return;
    const t = clock.current;
    const f = ramp(t, 0.38, 0.61) * (1 - ramp(t, 0.65, 0.67));
    const n = Math.floor(f * 84);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = 0.84 * Math.sqrt((i % 42) / 42);
      obj.position.set(Math.cos(a) * r, 0.88 + Math.floor(i / 42) * 0.14 + 0.047 * Math.sin(i * 12), Math.sin(a) * r);
      obj.scale.setScalar(0.081 + 0.062 * Math.abs(Math.cos(i * 3.7)));
      obj.updateMatrix();
      foam.current.setMatrixAt(i, obj.matrix);
    }
    foam.current.count = n;
    foam.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <group scale={[1, 1.56, 1]} position={[0, 0.535, 0]}>
        <Solution kind="flash" clock={clock} />
      </group>
      <instancedMesh ref={foam} args={[undefined, undefined, 84]} frustumCulled={false}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshPhysicalMaterial
          color="#d4f7ff"
          transparent
          opacity={0.34}
          depthWrite={false}
          iridescence={0.83}
          roughness={0.08}
        />
      </instancedMesh>
    </>
  );
}
function TestPaper({ clock }: { clock: Clock }) {
  const strip = useRef<THREE.Group>(null);
  const reagent = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    const t = clock.current;
    if (!strip.current || !reagent.current) return;
    strip.current.visible = t > 0.5;
    strip.current.position.y = 1.85 - 1.31 * ramp(t, 0.5, 0.65) + 0.68 * ramp(t, 0.72, 0.86);
    reagent.current.color.set(t < 0.65 ? '#f9d955' : t < 0.84 ? '#493a29' : '#d7c679');
  });
  return (
    <group ref={strip} position={[0.58, 1.9, 0.2]} rotation={[0, 0, -0.19]}>
      <mesh>
        <boxGeometry args={[0.17, 0.72, 0.01]} />
        <meshStandardMaterial color="#f9d955" />
      </mesh>
      <mesh position={[0, -0.49, 0]}>
        <boxGeometry args={[0.17, 0.26, 0.01]} />
        <meshStandardMaterial ref={reagent} />
      </mesh>
    </group>
  );
}
function BenchSample({ kind, clock, children }: Props & { children: React.ReactNode }) {
  const body = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!body.current) return;
    if (kind === 'mirror') {
      const t = clock.current;
      const shaking = ramp(t, 0.7, 0.78) * (1 - ramp(t, 0.91, 0.97));
      body.current.rotation.z = 0.205 * shaking * Math.sin(t * 145);
      body.current.position.y = 0.1 * shaking;
      return;
    }
    if (kind === 'traffic') {
      const a = ramp(clock.current, 0.015, 0.045) * (1 - ramp(clock.current, 0.07, 0.12));
      body.current.rotation.z = a * 0.17 * Math.sin(clock.current * 133);
      body.current.position.y = 0.09 * a;
      return;
    }
    if (kind !== 'blueBottle') return;
    const t = clock.current;
    const { shake } = solutionSignals(t);
    body.current.position.x = 0.16 * shake * Math.sin(t * 173);
    body.current.position.y = 0.08 * shake;
    body.current.rotation.z = 0.16 * shake * Math.sin(t * 173 + 0.4);
  });
  return (
    <group ref={body}>
      {kind === 'brine' && <TestPaper clock={clock} />}
      <Glass kind={kind} />
      {tubeKinds.includes(kind) && (
        <group>
          <mesh position={[0, -0.928, 0]}>
            <cylinderGeometry args={[0.47, 0.52, 0.15, 48]} />
            <meshStandardMaterial color="#223342" roughness={0.48} />
          </mesh>
          <mesh position={[0, -0.811, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.36, 0.063, 12, 48]} />
            <meshStandardMaterial color="#495966" roughness={0.6} />
          </mesh>
          {kind !== 'ironWool' && (
            <mesh position={[0, 0.201, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
              <torusGeometry args={[0.317, 0.006, 8, 48]} />
              <meshBasicMaterial transparent depthWrite={false} opacity={0.44} color="#ddfaff" />
            </mesh>
          )}
        </group>
      )}
      {children}
      {kind === 'flash' && <Soap clock={clock} />}
      {kind === 'zinc' && <Particles kind="zincMist" clock={clock} />}
      {kind === 'aluminate' && <Particles kind="froth" clock={clock} />}
      {kind === 'permanganate' && <Particles kind="permanganate" clock={clock} />}
    </group>
  );
}
function Stage({ kind, clock }: Props) {
  const rock = kind === 'boron' || kind === 'silicon';
  const burn = kind in burnProfiles;
  const electrodes = kind === 'brine' || kind === 'cathode';
  return (
    <>
      <color attach="background" args={['#102031']} />
      <hemisphereLight intensity={1.4} color="#ebf7ff" groundColor="#546273" />
      <directionalLight position={[3, 5, 2]} intensity={2.1} />
      <Environment resolution={128} frames={1}>
        <Lightformer position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[5, 3, 1]} intensity={2} />
        <Lightformer position={[-3, 1, 0]} rotation-y={Math.PI / 2} scale={[0.6, 5, 1]} intensity={5} />
        <Lightformer position={[3, 1, -2]} rotation-y={-Math.PI / 2} scale={[1, 5, 1]} intensity={4} />
      </Environment>
      <mesh position={[0, -1.07, 0]}>
        <cylinderGeometry args={[2.25, 2.3, 0.13, 80]} />
        <meshStandardMaterial color="#415467" metalness={0.33} roughness={0.45} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]}>
        <planeGeometry args={[3.7, 3.7]} />
        <meshBasicMaterial
          color="black"
          map={getSoftParticleTexture(64)}
          transparent
          opacity={0.73}
          depthWrite={false}
        />
      </mesh>
      {kind === 'crystal' ? (
        <StudyEffects kind={kind} clock={clock} />
      ) : kind === 'beSample' ? (
        <Specimen clock={clock} />
      ) : rock ? (
        <Rocks kind={kind} clock={clock} />
      ) : kind === 'neon' ? (
        <Discharge clock={clock} />
      ) : (
        <BenchSample kind={kind} clock={clock}>
          {burn ? (
            <Combustion kind={kind as Burn} clock={clock} />
          ) : (
            <>
              {kind !== 'ironWool' && <Solution kind={kind} clock={clock} />}
              {['ironWool', 'limewater', 'oxide', 'mirror'].includes(kind) && (
                <StudyEffects kind={kind} clock={clock} />
              )}
              {electrodes && (
                <>
                  {[-1, 1].map((d) => (
                    <group key={d} position={[d * 0.38, 0.26, 0]}>
                      <mesh>
                        <cylinderGeometry args={[0.067, 0.067, 1.87, 20]} />
                        <meshStandardMaterial color="#252830" />
                      </mesh>
                      <mesh position={[0, 0.94, 0]}>
                        <cylinderGeometry args={[0.09, 0.09, 0.22, 24]} />
                        <meshStandardMaterial color={d === 1 ? '#de4231' : '#2985e3'} />
                      </mesh>
                    </group>
                  ))}
                  <Particles kind={kind} clock={clock} />
                  {kind === 'cathode' && <Particles kind="pink" clock={clock} />}
                </>
              )}
              {kind === 'copper' && <Coil clock={clock} />}
              {[
                'zinc',
                'aluminate',
                'beryllium',
                'nitric',
                'peroxide',
                'naWater',
                'liWater',
                'steam',
                'mgWater',
                'naIndicator',
              ].includes(kind) && <Metals kind={kind} clock={clock} />}
              {['cold', 'steam', 'nitric'].includes(kind) && <Particles kind={kind} clock={clock} />}
            </>
          )}
        </BenchSample>
      )}
      <OrbitControls makeDefault enablePan={false} minDistance={2.6} maxDistance={9} maxPolarAngle={Math.PI * 0.52} />
    </>
  );
}
export function ObservationScene({
  invalidate,
  ...props
}: Props & { invalidate: React.MutableRefObject<() => void> }) {
  return (
    <Canvas
      frameloop="demand"
      onCreated={(state) => {
        invalidate.current = state.invalidate;
      }}
      camera={{ position: [2.15, 1.58, 4.65], fov: 36 }}
      dpr={[1, 1.55]}
      gl={{ antialias: true }}
    >
      <Stage key={props.kind} {...props} />
    </Canvas>
  );
}
