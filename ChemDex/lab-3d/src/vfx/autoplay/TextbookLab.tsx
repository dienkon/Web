import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { palette, studies, titrate, type Study, type Sample, type Tint } from './textbook';

import { charSurface } from './charSurface';
import { observationPlan, observationFrame, titrationFrame, smoothChange } from './observationPlans';

function CharModel({ growth }: { growth: number }) {
  const mesh = React.useMemo(charSurface, []);
  useEffect(() => () => mesh.dispose(), [mesh]);
  return (
    <mesh position-y={-0.81} scale={[0.387, 0.265 + 1.61 * growth, 0.387]} geometry={mesh}>
      <meshStandardMaterial vertexColors roughness={0.92} />
    </mesh>
  );
}

function Bubbles({ count, time, fill }: { count: number; time: number; fill: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const transform = React.useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    if (!ref.current) return;
    ref.current.count = count;
    for (let i = 0; i < count; i++) {
      const f = (time * 0.52 + i * 0.618) % 1;
      transform.position.set(
        Math.cos(i * 4) * 0.22 + 0.024 * Math.sin(f * 10 + i),
        -0.77 + (fill - 0.1) * f,
        Math.sin(i * 4) * 0.22,
      );
      transform.scale.setScalar(0.013 + 0.013 * f);
      transform.updateMatrix();
      ref.current.setMatrixAt(i, transform.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh args={[undefined, undefined, 32]} ref={ref}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial color="#daffff" roughness={0.15} />
    </instancedMesh>
  );
}
function Layer({
  tint,
  initial,
  mix = 1,
  y,
  h,
  alpha = 1,
}: {
  tint: Tint;
  initial?: Tint;
  mix?: number;
  y: number;
  h: number;
  alpha?: number;
}) {
  const color = React.useMemo(
    () => new THREE.Color(palette[initial ?? tint]).lerp(new THREE.Color(palette[tint]), mix),
    [initial, tint, mix],
  );
  return (
    <mesh position={[0, y, 0]} scale-y={Math.max(0.0001, h)} renderOrder={alpha === 1 ? 0 : 2}>
      <cylinderGeometry args={[0.365, 0.365, 1, 64]} />
      <meshStandardMaterial
        color={color}
        transparent={alpha < 1}
        opacity={alpha}
        depthWrite={alpha === 1}
        roughness={0.38}
        toneMapped={false}
      />
    </mesh>
  );
}

// Each parcel follows a deterministic path from the mixing region to the bed.
// Rewinding restores the same positions, with no random motion after settling.
function Suspension({
  tint,
  age,
  fill,
  gel,
  amount,
  hot,
}: {
  tint: Tint;
  age: number;
  fill: number;
  gel: boolean;
  amount: number;
  hot?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = React.useMemo(() => new THREE.Matrix4(), []);
  React.useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    mesh.count = Math.round(192 * amount);
    for (let i = 0; i < mesh.count; i++) {
      const a = i * 2.39996,
        r = 0.33 * Math.sqrt((i * 0.75487766) % 1);
      // Use an independent sequence for height. Reusing the golden angle
      // here would arrange all particles along the same visible helix.
      const level = (i * 0.41421356237 + 0.13) % 1;
      const settle = smoothChange(age * (gel ? 0.38 : 1.35) * (0.76 + (i % 11) * 0.048));
      const y = -0.78 + (fill - 0.09) * (0.16 + 0.84 * level) * (1 - settle);
      const size = (gel ? 0.034 : hot ? 0.022 : 0.016) * (0.7 + 0.5 * ((i * 0.3267) % 1));
      mat.makeScale(size, size * (gel ? 0.86 : 0.58), size);
      const zone = hot ? smoothChange(age * 1.5) : 1;
      mat.setPosition(blend(-0.17, 0.0, zone) + Math.cos(a) * r * (0.42 + 0.58 * zone), y, Math.sin(a) * r);
      mesh.setMatrixAt(i, mat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [age, amount, fill, gel, mat, hot]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 192]} frustumCulled={false} renderOrder={3}>
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial
        color={palette[tint]}
        transparent
        opacity={gel ? 0.62 : 0.94}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
function Track({ points, tint = 'gold' }: { points: number[][]; tint?: Tint }) {
  const vectors = points.map(([x, y]) => new THREE.Vector3(x, y, 0));
  return (
    <>
      <mesh>
        <tubeGeometry args={[new THREE.CatmullRomCurve3(vectors), 40, 0.009, 8, false]} />
        <meshBasicMaterial color={palette[tint]} />
      </mesh>
      <mesh position={vectors[vectors.length - 1]}>
        <sphereGeometry args={[0.037, 16, 12]} />
        <meshBasicMaterial color={palette[tint]} />
      </mesh>
    </>
  );
}
function Molecule({ molecule }: Sample) {
  const methane = molecule === 'CH4',
    acid = molecule === 'acid';
  const atoms: React.ReactNode[] = [];
  function atom(symbol: 'C' | 'O' | 'H', x: number, y: number, z: number, from?: THREE.Vector3, order = 1) {
    const position = new THREE.Vector3(x, y, z);
    atoms.push(
      <mesh key={atoms.length} position={position}>
        <sphereGeometry args={[symbol === 'H' ? 0.115 : 0.185, 32, 24]} />
        <meshStandardMaterial color={{ C: '#718096', H: '#fff', O: '#dc2626' }[symbol]} />
      </mesh>,
    );
    if (from) {
      const axis = position.clone().sub(from).normalize();
      const normal = new THREE.Vector3(0, 0, 1).cross(axis).normalize();
      const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
      for (let i = 0; i < order; i++) {
        const center = from
          .clone()
          .lerp(position, 0.5)
          .addScaledVector(normal, (i - (order - 1) / 2) * 0.086);
        atoms.push(
          <mesh key={atoms.length} position={center} quaternion={rotation}>
            <cylinderGeometry args={[0.026, 0.026, position.distanceTo(from), 16]} />
            <meshStandardMaterial color="#a8cad9" />
          </mesh>,
        );
      }
    }
    return position;
  }
  const left = atom('C', methane ? 0 : -0.36, 0, 0);
  if (methane) {
    for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) atom('H', a, b, (a * b) / 0.4, left);
  } else {
    const right = atom('C', 0.36, 0, 0, left, molecule === 'C2H4' ? 2 : molecule === 'C2H2' ? 3 : 1);
    if (molecule === 'C2H2') {
      atom('H', -0.98, 0, 0, left);
      atom('H', 0.98, 0, 0, right);
    } else if (molecule === 'C2H4') {
      for (const y of [-0.5, 0.5]) {
        atom('H', -0.65, y, 0, left);
        atom('H', 0.65, y, 0, right);
      }
    } else {
      for (const angle of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3])
        atom('H', -0.55, 0.53 * Math.cos(angle), 0.53 * Math.sin(angle), left);
      if (acid) atom('O', 0.69, 0.56, 0, right, 2);
      else for (const z of [-0.46, 0.46]) atom('H', 0.55, 0.26, z, right);
      const oxygen = atom('O', acid ? 0.7 : 0.59, -0.6, 0, right);
      atom('H', oxygen.x + 0.46, -0.55, 0, oxygen);
    }
  }
  return <group rotation={[0.1, -0.18, 0.08]}>{atoms}</group>;
}
function Diagram({ diagram, after, fraction }: Sample & { fraction: number }) {
  if (diagram === 'lattice')
    return (
      <group rotation={[0.25, 0.55, 0.15]}>
        {Array.from({ length: 27 }, (_, i) => {
          const x = (i % 3) - 1,
            y = (Math.floor(i / 3) % 3) - 1,
            z = Math.floor(i / 9) - 1;
          const distance = Math.abs(x) + Math.abs(y) + Math.abs(z);
          if (fraction === 1 && distance > 1) return null;
          return (
            <mesh key={i} scale={distance > 1 ? 1 - fraction : 1} position={[x * 0.52, y * 0.52, z * 0.52]}>
              <sphereGeometry args={[distance % 2 ? 0.21 : 0.13, 32, 24]} />
              <meshStandardMaterial color={distance % 2 ? '#76da71' : '#c29afd'} />
            </mesh>
          );
        })}
      </group>
    );
  if (diagram === 'column')
    return (
      <group scale-x={0.55}>
        <Layer tint="cream" y={0} h={1.8} alpha={0.28} />
        <Layer tint="pink" initial="violet" mix={smoothChange(fraction * 3)} y={0.76 - 0.5 * fraction} h={0.13} />
        <Layer tint="blue" initial="violet" mix={smoothChange(fraction * 3)} y={0.63 - 1.16 * fraction} h={0.13} />
      </group>
    );
  if (diagram === 'electron')
    return (
      <>
        {[-1, 1].map((sign) => (
          <mesh key={sign} position={[0, sign * 0.54, 0]}>
            <boxGeometry args={[1.3, 0.045, 0.55]} />
            <meshStandardMaterial color={sign > 0 ? '#f58282' : '#42cfff'} />
          </mesh>
        ))}
        <Track
          tint="blue"
          points={[
            [-1.29, 0],
            [-0.66, 0],
            [0, 0.07 * fraction],
            [0.66, 0.31 * fraction],
            [1.28, 0.61 * fraction],
          ]}
        />
      </>
    );
  if (diagram === 'foil')
    return (
      <>
        <mesh>
          <boxGeometry args={[0.022, 1.68, 0.48]} />
          <meshStandardMaterial color="#ffca43" />
        </mesh>
        {[-0.55, -0.33, -0.11, 0.11, 0.33, 0.55].map((y, i) => (
          <group key={y}>
            <Track
              points={[
                [-1.25, y],
                [-0.02, y],
              ]}
            />
            {after && (
              <Track
                points={[
                  [0, y],
                  [i === 0 ? -0.86 : 1.25, i === 0 ? -0.88 : i === 5 ? 0.88 : y],
                ]}
              />
            )}
          </group>
        ))}
      </>
    );
  return (
    <>
      <Track
        points={[
          [-1.26, 0],
          [-0.16, 0],
        ]}
      />
      <mesh>
        <sphereGeometry args={[0.15, 32, 24]} />
        <meshStandardMaterial color="#65d4ce" />
      </mesh>
      {after && (
        <>
          <Track
            tint={diagram === 'proton' ? 'red' : 'grey'}
            points={[
              [0, 0],
              [1.14, 0.58],
            ]}
          />
          <Track
            tint="mint"
            points={[
              [0, 0],
              [0.45, -0.32],
            ]}
          />
          <mesh position={[0.45, -0.32, 0]}>
            <sphereGeometry args={[0.16, 32, 24]} />
            <meshStandardMaterial color="#89e4aa" />
          </mesh>
        </>
      )}
    </>
  );
}
const fillFor = (s: Sample) =>
  s.fill ?? (s.gas ? (s.compressed ? 0.85 : 1.6) : s.top ? (s.thin ? 0.95 : 0.62) : 1.06);
const blend = (a: number, b: number, t: number) => a + (b - a) * t;
function Model({
  before,
  after,
  progress,
  time,
  x,
}: {
  before: Sample;
  after: Sample;
  progress: number;
  time: number;
  x: number;
}) {
  const mix = smoothChange(progress);
  const s = mix < 0.5 ? before : after;
  if (s.molecule) return <Molecule molecule={s.molecule} />;
  if (s.diagram) return <Diagram {...s} fraction={blend(Number(!!before.after), Number(!!after.after), mix)} />;
  const initial = before.liquid ?? before.gas;
  const target = after.liquid ?? after.gas;
  const medium = target ?? initial;
  const iodine = after.gas === 'violet' && !before.gas;
  const fill = iodine ? blend(0.24, 1.6, mix) : blend(fillFor(before), fillFor(after), mix);
  const opacity = (v: Sample) =>
    v.gas ? 0.53 : v.liquid === 'clear' ? 0.15 : v.liquid === 'blueBlack' ? 0.93 : v.liquid ? 0.66 : 0;
  // Cu₂O appears in the hot zone before the blue complex disappears.
  const reducing = after.solid === 'brick' && before.liquid === 'deep';
  const dilution = reducing ? smoothChange((progress - 0.35) / 0.65) : mix;
  const alpha = blend(opacity(before), opacity(after), iodine ? smoothChange(progress * 2) : dilution);
  const solid = after.solid ?? before.solid;
  const amount = blend(Number(!!before.solid), Number(!!after.solid), mix);
  const dispersed = after.suspension === 'cloud';
  const age = dispersed
    ? 0
    : before.solid === solid && before.suspension !== 'cloud'
      ? 1
      : smoothChange((progress - 0.18) / 0.82);
  const replacing = before.solid && after.solid && before.solid !== after.solid && after.suspension;
  const gel =
    (after.suspension ?? before.suspension) === 'gel' ||
    solid === 'blue' ||
    (solid === 'brown' && after.liquid === 'gold');
  const suspended =
    !!solid &&
    !!(
      gel ||
      after.suspension ||
      before.suspension ||
      ((before.liquid || after.liquid) && !after.metal && !before.metal && !before.bubbles && !after.bubbles)
    );
  const solidTint = solid === 'blue' ? 'azure' : solid;
  const depth =
    amount * (after.deposit === 'brown' ? 0.032 : suspended ? 0.012 + age * (gel ? 0.045 : 0.092) : 0.24);
  const growth = after.porousChar ? smoothChange((progress - 0.12) / 0.88) : 0;
  const glass = !!medium || !!solid;
  const count = Math.round(blend(before.bubbles ?? 0, after.bubbles ?? 0, mix));
  const coating = after.deposit ?? before.deposit;
  const plated = blend(Number(!!before.deposit), Number(!!after.deposit), mix);
  const film = blend(Number(!!(before.mirror || before.coating)), Number(!!(after.mirror || after.coating)), mix);
  const floating = after.floating || before.floating;
  const metal = floating ? (after.metal ?? before.metal) : (s.metal ?? (after.deposit ? before.metal : undefined));
  const particle = blend(Number(!!before.metal), Number(!!after.metal), mix);
  const drift = time * (before.bubbles || after.bubbles || 1) * 0.29;
  const flame = after.flame ?? before.flame;
  const burning = blend(Number(!!before.flame), Number(!!after.flame), mix);
  const paper = after.paper ?? before.paper;
  const top = after.top ?? before.top;
  const topAmount = blend(Number(!!before.top), Number(!!after.top), mix);
  return (
    <group position={[x, 0, 0]}>
      {glass && (
        <>
          <mesh renderOrder={4}>
            <cylinderGeometry args={[0.39, 0.39, 1.68, 64, 1, true]} />
            <meshPhysicalMaterial
              ior={1.474}
              color="#b4f7ff"
              roughness={0.08}
              transparent
              opacity={0.095}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {[-0.84, 0.84, ...(s.liquid && fill > 0.003 ? [fill - 0.82] : [])].map((y) => (
            <mesh
              key={y === -0.84 ? 'base' : y === 0.84 ? 'rim' : 'level'}
              position={[0, y, 0]}
              rotation-x={Math.PI / 2}
              renderOrder={5}
            >
              <torusGeometry args={[0.386, 0.012, 10, 64]} />
              <meshStandardMaterial color="#a4d7e6" />
            </mesh>
          ))}
          {[-0.37, 0.37].map((a) => (
            <mesh key={a} position={[a, 0, 0.12]}>
              <boxGeometry args={[0.012, 1.68, 0.012]} />
              <meshBasicMaterial color="#9ac3d7" />
            </mesh>
          ))}
        </>
      )}
      {s.cross &&
        [-1, 1].map((sign) => (
          <mesh key={sign} position={[0, -0.34, -0.38]} rotation-z={(sign * Math.PI) / 4}>
            <boxGeometry args={[0.075, 0.5, 0.01]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
      {medium && alpha > 0 && fill > 0.001 && (
        <Layer tint={medium} initial={initial} mix={dilution} h={fill} y={fill / 2 - 0.82} alpha={alpha} />
      )}
      {(before.suspension === 'cloud' || dispersed) && (
        <Layer
          tint="cream"
          h={fill}
          y={fill / 2 - 0.82}
          alpha={0.94 * blend(Number(before.suspension === 'cloud'), Number(dispersed), mix)}
        />
      )}
      {top && topAmount > 0 && (
        <Layer
          tint={top}
          initial={before.top}
          mix={mix}
          h={(1.12 - fill) * topAmount}
          y={fill - 0.82 + ((1.12 - fill) * topAmount) / 2}
          alpha={blend(before.top === 'clear' ? 0.32 : 0.9, after.top === 'clear' ? 0.32 : 0.9, mix)}
        />
      )}
      {growth > 0 ? (
        <CharModel growth={growth} />
      ) : (
        solidTint &&
        amount > 0.001 && (
          <Layer
            tint={solidTint}
            initial={before.solid === 'blue' ? 'azure' : before.solid}
            mix={mix}
            y={-0.819 + depth / 2}
            h={depth}
            alpha={suspended ? Math.min(1, age * amount * 2) : 1}
          />
        )
      )}
      {replacing && <Suspension tint="azure" age={1} fill={fill} gel amount={1 - mix} />}
      {solidTint && suspended && amount > 0.001 && (
        <Suspension
          tint={solidTint}
          age={age}
          fill={fill}
          gel={gel}
          amount={replacing ? mix : amount}
          hot={reducing}
        />
      )}
      {floating && metal && particle > 0.001 && (
        <mesh
          position={[0.218 * Math.sin(drift), fill - 0.836, 0.17 * Math.cos(drift * 1.4)]}
          scale={0.084 * Math.cbrt(particle)}
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={palette[metal]} roughness={0.36} metalness={0.32} />
        </mesh>
      )}
      {metal && !floating && (
        <group position={[0, -0.12, 0.08]} rotation-z={-0.14}>
          <mesh>
            <cylinderGeometry args={[s.nail ? 0.044 : 0.074, s.nail ? 0.044 : 0.074, 1.39, 24]} />
            <meshStandardMaterial color={palette[metal]} roughness={0.44} metalness={0.28} />
          </mesh>
          {s.nail && (
            <mesh position-y={0.695}>
              <cylinderGeometry args={[0.105, 0.105, 0.043, 24]} />
              <meshStandardMaterial color={palette[metal]} roughness={0.4} metalness={0.32} />
            </mesh>
          )}
          {s.zinc && (
            <mesh position-y={-0.28}>
              <cylinderGeometry args={[0.093, 0.093, 0.35, 24]} />
              <meshStandardMaterial color="#b7ccd7" roughness={0.54} metalness={0.15} />
            </mesh>
          )}
          {coating && plated > 0 && (
            <mesh
              renderOrder={3}
              position-y={coating === 'brown' ? fill - 0.76 : -0.695 + Math.min(fill, 1.38) / 2}
              scale-y={coating === 'brown' ? 0.08 + 0.22 * plated : Math.min(fill, 1.38)}
            >
              <cylinderGeometry args={[s.nail ? 0.052 : 0.082, s.nail ? 0.052 : 0.082, 1, 32]} />
              <meshStandardMaterial
                color={palette[coating]}
                transparent
                opacity={0.85 * plated}
                depthWrite={false}
                toneMapped={false}
                roughness={0.8}
              />
            </mesh>
          )}
        </group>
      )}
      {film > 0 && (
        <mesh position={[0, -0.2, 0]} renderOrder={3}>
          <cylinderGeometry args={[0.375, 0.375, 1.22, 64, 1, true]} />
          <meshStandardMaterial
            color={s.coating ? '#fff' : '#cdd6e2'}
            transparent
            opacity={film}
            side={THREE.DoubleSide}
            metalness={s.coating ? 0 : 0.45}
            roughness={s.coating ? 0.9 : 0.18}
          />
        </mesh>
      )}
      {count > 0 && <Bubbles count={count} time={time} fill={fill} />}
      {paper && (
        <mesh position={[0, 0.57, 0.44]}>
          <boxGeometry args={[0.42, 0.65, 0.018]} />
          <meshBasicMaterial
            color={new THREE.Color(palette[before.paper ?? paper]).lerp(new THREE.Color(palette[paper]), mix)}
            toneMapped={false}
          />
        </mesh>
      )}
      {s.light !== undefined && (
        <mesh position={[0, 0.55, 0]}>
          <sphereGeometry args={[0.16, 24, 16]} />
          <meshBasicMaterial color={s.light ? '#ffe337' : '#475569'} toneMapped={false} />
        </mesh>
      )}
      {flame && burning > 0 && (
        <group
          position={[
            floating ? 0.218 * Math.sin(drift) : 0,
            floating ? fill - 0.52 : s.liquid ? 0.76 : 0,
            floating ? 0.17 * Math.cos(drift * 1.4) : 0,
          ]}
          scale={
            Math.sqrt(burning) *
            (s.liquid ? 0.65 : 1) *
            (0.97 + 0.035 * Math.sin(16 * time) + 0.02 * Math.cos(9 * time))
          }
        >
          <mesh>
            <latheGeometry
              args={[
                [
                  [0, -0.5],
                  [0.16, -0.45],
                  [0.24, -0.27],
                  [0.2, 0.04],
                  [0.08, 0.37],
                  [0, 0.73],
                ].map(([a, b]) => new THREE.Vector2(a, b)),
                48,
              ]}
            />
            <meshBasicMaterial
              color={new THREE.Color(palette[before.flame ?? flame]).lerp(new THREE.Color(palette[flame]), mix)}
              transparent
              opacity={0.89}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -0.31, 0.13]} scale={[0.11, 0.24, 0.11]}>
            <sphereGeometry />
            <meshBasicMaterial color="#fffce4" />
          </mesh>
        </group>
      )}
    </group>
  );
}
const flaskProfile = [
  [0, -0.94],
  [0.53, -0.94],
  [0.57, -0.9],
  [0.57, -0.83],
  [0.15, 0.02],
  [0.15, 0.29],
  [0.17, 0.32],
].map(([r, y]) => new THREE.Vector2(r, y));
function TitrationFlask({ dose, tint, iron, swirl }: { dose: number; tint: Tint; iron: boolean; swirl: number }) {
  // Volume of a truncated cone varies as the difference of cubed radii.
  const r = 0.55,
    slope = 0.42 / 0.85;
  const surface = Math.cbrt(r ** 3 - ((r ** 3 - 0.14 ** 3) * (10 + dose)) / 25);
  const height = (r - surface) / slope;
  return (
    <group>
      <mesh renderOrder={3}>
        <latheGeometry args={[flaskProfile, 64]} />
        <meshPhysicalMaterial
          ior={1.474}
          transparent
          depthWrite={false}
          opacity={0.16}
          color="#ccf6ff"
          side={THREE.DoubleSide}
        />
      </mesh>
      {swirl > 0 && (
        <mesh
          renderOrder={2}
          position={[0.07 * Math.sin(swirl * 6), -0.857 + height, 0]}
          scale={[0.08 + 0.19 * (1 - swirl), 0.035, 0.06 + 0.12 * (1 - swirl)]}
        >
          <sphereGeometry args={[1, 24, 12]} />
          <meshBasicMaterial
            color={palette[iron ? 'violet' : 'pink']}
            transparent
            opacity={0.85 * swirl}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
      <mesh position-y={-0.85 + height / 2}>
        <cylinderGeometry args={[surface, r, height, 64]} />
        <meshBasicMaterial
          color={palette[tint]}
          transparent
          opacity={tint === 'clear' ? 0.35 : 0.9}
          toneMapped={false}
        />
      </mesh>
      {[
        [0.17, 0.32],
        [0.57, -0.9],
        [surface, -0.85 + height],
      ].map(([radius, y]) => (
        <mesh key={y} rotation-x={Math.PI / 2} position-y={y}>
          <torusGeometry args={[radius, 0.012, 8, 64]} />
          <meshStandardMaterial color="#c6ecff" />
        </mesh>
      ))}
      <mesh position-y={0.88}>
        <cylinderGeometry args={[0.05, 0.05, 0.49, 32]} />
        <meshStandardMaterial color={iron ? '#991ddc' : '#c6ecff'} />
      </mesh>
      <mesh position-y={0.61}>
        <boxGeometry args={[0.24, 0.045, 0.07]} />
        <meshStandardMaterial color="#219fab" />
      </mesh>
      <mesh position-y={0.53}>
        <cylinderGeometry args={[0.038, 0.013, 0.15, 24]} />
        <meshStandardMaterial color="#c6ecff" />
      </mesh>
    </group>
  );
}
// A stage can change only the set of visible objects. Explicitly invalidate
// after a seek, even when no surviving mesh has changed its props.
function Redraw({ position, dose, zoom, study }: { position: number; dose: number; zoom: number; study: Study }) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  React.useLayoutEffect(() => {
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, position, dose, zoom, study]);
  return null;
}

function Viewer({ study: d }: { study: Study }) {
  const [position, seek] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [dose, setDose] = useState(0);
  const [trials, record] = useState<number[]>([]);
  const [lastStudy, setLastStudy] = useState(d);
  if (lastStudy !== d) {
    setLastStudy(d);
    seek(0);
    setPlaying(false);
    setDose(0);
    record([]);
  }
  const plan = observationPlan(d);
  const { from, to, progress, index, end } = observationFrame(d, position);
  const result = d.titration ? titrate(d.titration, dose) : undefined;
  const [elapsed, setElapsed] = useState(0);
  const endpoint =
    d.titration && result ? titrationFrame(d.titration, dose, result.target, result.tint, elapsed) : undefined;
  useEffect(() => {
    setElapsed(0);
    if (!d.titration || !dose || !result) return;
    const kind = d.titration;
    const { target, tint } = result;
    const started = performance.now();
    const tick = () => {
      const seconds = (performance.now() - started) / 1000;
      setElapsed(seconds);
      const phase = titrationFrame(kind, dose, target, tint, seconds);
      if (phase.active) timer = window.setTimeout(tick, phase.swirl > 0 ? 50 : 250);
    };
    let timer = window.setTimeout(tick, 50);
    return () => window.clearTimeout(timer);
  }, [d.titration, dose, result?.target, result?.tint]);
  const samples = d.stages[index].samples;
  const count = samples.length;
  useEffect(() => {
    if (!playing || position >= end) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(150, now - last);
      last = now;
      if (!document.hidden) seek((p) => Math.min(end, p + (dt * speed) / (1000 * plan.seconds)));
    }, 40);
    return () => window.clearInterval(id);
  }, [playing, speed, end, plan.seconds, position >= end]);
  const running = playing && position < end;
  const jump = (at: number) => {
    setPlaying(false);
    seek(at);
  };
  const [width, setWidth] = useState(0);
  const zoom = Math.min(103, width / (d.stages[0].samples[0].diagram ? 2.9 : count * 1.22));
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(viewport.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <article className="min-w-0 space-y-3">
      <h3 className="text-lg font-bold">
        {d.title}{' '}
        <small className="text-teal-700">
          · Lớp {d.grade}, tr. {d.page}
        </small>
      </h3>
      <div className="rounded-xl bg-slate-900 p-2 text-center text-white">
        <div ref={viewport} style={{ height: 240 }}>
          {width > 0 && (
            <Canvas
              orthographic
              frameloop="demand"
              camera={{
                position: [0, 1.65, 7],
                zoom,
                near: 0.1,
                far: 40,
              }}
              dpr={[1, 1.5]}
              gl={{ antialias: true }}
            >
              <Redraw position={position} dose={dose} zoom={zoom} study={d} />
              <ambientLight intensity={1.5} />
              <directionalLight intensity={2.2} position={[3, 5, 6]} />
              {result ? (
                <TitrationFlask
                  swirl={endpoint?.swirl ?? 0}
                  dose={dose}
                  tint={result.tint}
                  iron={d.titration === 'iron'}
                />
              ) : (
                from.samples.map((s, i) => (
                  <Model
                    key={i}
                    before={s}
                    after={to.samples[i]}
                    progress={progress}
                    time={position * plan.seconds}
                    x={((i - (count - 1) / 2) * width) / count / Math.min(103, width / (count * 1.22))}
                  />
                ))
              )}
            </Canvas>
          )}
        </div>
        <div className="flex pb-2 text-xs [overflow-wrap:anywhere]">
          {d.columns.map((c) => (
            <b className="flex-1" key={c}>
              {c}
            </b>
          ))}
        </div>
      </div>
      {result ? (
        <div className="space-y-2 rounded-lg bg-teal-50 p-3">
          <b>{d.stages[0].label}</b>
          <p className="text-xs text-teal-900">{plan.focus}</p>
          <label className="block">
            {d.titration === 'base' ? 'NaOH' : 'KMnO₄'} · {dose.toFixed(2)} mL
            <input
              aria-label="Thể tích thuốc thử"
              type="range"
              className="block w-full accent-teal-700"
              value={dose}
              min={0}
              max={result.target + 1}
              step={0.01}
              onChange={(e) => setDose(+e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {[0, result.target, result.target + 0.01, result.target + 0.05, result.target + 0.5].map((v, i) => (
              <button className="rounded-lg border bg-white px-2 py-1" key={v} onClick={() => setDose(v)}>
                {['Làm lại', 'Tương đương', 'Dư 0,01 mL', 'Dư 0,05 mL', 'Dư 0,50 mL'][i]}
              </button>
            ))}
          </div>
          <p>
            {dose === result.target
              ? 'Vừa đủ theo phương trình'
              : dose < result.target
                ? 'Chưa tương đương'
                : 'Thuốc thử dư'}
            {result.ph !== undefined ? ' · pH ≈ ' + result.ph.toFixed(2) + ' (25 °C)' : ''}
          </p>
          {endpoint && dose > 0 && (
            <p data-endpoint className="text-teal-900">
              {endpoint.remaining !== undefined
                ? endpoint.remaining === 0
                  ? 'Hồng nhạt bền khoảng ' + endpoint.hold + ' giây.'
                  : 'Theo dõi màu hồng nhạt · còn ' + endpoint.remaining + ' giây'
                : dose > result.target
                  ? 'Màu đậm hơn điểm cuối.'
                  : endpoint.swirl > 0
                    ? 'Màu cục bộ khi trộn…'
                    : 'Không còn màu hồng bền.'}
            </p>
          )}
          <p>Nếu lấy mốc này làm điểm cuối, nồng độ tính được là {result.concentration.toFixed(4)} M.</p>
          <button
            disabled={dose === 0}
            className="rounded-lg border bg-white p-2 disabled:opacity-50"
            onClick={() => {
              record([...trials, dose]);
              setDose(0);
            }}
          >
            Ghi lần {trials.length + 1} và thay mẫu
          </button>
          {trials.length > 0 && (
            <>
              <button className="ml-2 underline" onClick={() => record([])}>
                Xoá số liệu
              </button>
              <p className="break-words">{trials.map((v) => v.toFixed(2)).join(' · ')} mL</p>
              {trials.length >= 3 && (
                <b>
                  Nồng độ trung bình từ {trials.length} lần đo ≈{' '}
                  {titrate(d.titration!, trials.reduce((a, b) => a + b, 0) / trials.length).concentration.toFixed(
                    4,
                  )}{' '}
                  M
                </b>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-teal-50 p-2 text-xs">
            <button
              type="button"
              data-study-play
              className="rounded-lg bg-teal-800 px-3 py-2 font-semibold text-white"
              onClick={() => {
                if (position >= end) seek(0);
                setPlaying(!running);
              }}
            >
              {running ? 'Tạm dừng' : position >= end ? 'Xem lại' : position > 0 ? 'Tiếp tục' : 'Phát'}
            </button>
            <input
              type="range"
              aria-label="Diễn biến mô phỏng"
              className="min-w-20 flex-1 accent-teal-700"
              min={0}
              max={end}
              step={0.001}
              value={position}
              onChange={(e) => jump(+e.target.value)}
            />
            <select
              className="rounded-lg border bg-white p-1.5"
              aria-label="Tốc độ minh họa"
              value={speed}
              onChange={(e) => setSpeed(+e.target.value)}
            >
              {[0.25, 0.5, 1, 2].map((v) => (
                <option key={v} value={v}>
                  {v}×
                </option>
              ))}
            </select>
            <span className="basis-full text-teal-900">Thời gian minh họa · {plan.focus}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {d.stages.map((s, i) => (
              <button
                key={i}
                aria-pressed={index === i}
                onClick={() => jump(i)}
                className={
                  'rounded-lg border px-3 py-2 text-left ' + (index === i ? 'bg-teal-700 text-white' : 'bg-white')
                }
              >
                {i + 1}. {s.label}
              </button>
            ))}
          </div>
        </>
      )}
      {samples.some((s: Sample) => s.heat) && <strong className="text-orange-700">Nhiệt độ tăng ↑</strong>}
      <p className="leading-relaxed">{d.note}</p>
      {d.related === 'carbon_snake_sucrose' && (
        <p className="text-xs leading-relaxed">
          <a
            className="underline text-teal-800"
            href="https://www.youtube.com/watch?v=BCGIfjl5gE4&t=15s"
            rel="noopener noreferrer"
            target="_blank"
          >
            Video đối chiếu · Ông giáo dạy hóa ↗
          </a>{' '}
          · 0:16 ngả màu · 0:26 sẫm đen · 0:37 vượt miệng cốc.
        </p>
      )}
      {d.related === 'fe_cuso4' && (
        <p className="text-xs leading-relaxed">
          <a
            className="underline text-teal-800"
            href="https://www.youtube.com/watch?v=1yfxsbX31v0&t=34s"
            rel="noopener noreferrer"
            target="_blank"
          >
            Video đối chiếu · Fe và CuSO₄ ↗
          </a>{' '}
          · 0:35 dung dịch xanh · 0:47 lớp bám nâu đỏ. Mốc video có thể đã cắt dựng.
        </p>
      )}
      <p className="text-xs text-slate-500">
        Minh hoạ định tính theo giai đoạn. Hình khối biểu diễn mẫu, màu và pha. Kích thước, số bọt và thời gian
        không phải số đo. Chỉ dùng để quan sát trên màn hình.
      </p>
    </article>
  );
}
export default function TextbookLab({
  close,
  play,
  searchable,
}: {
  close: () => void;
  play: (id: string) => void;
  searchable: (value: string) => string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [grade, setGrade] = useState(10),
    [query, search] = useState(''),
    [idx, pick] = useState(0);
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  const matches = studies.filter(
    (d) =>
      d.grade === grade &&
      searchable(query)
        .trim()
        .split(/\s+/)
        .every((q) =>
          searchable([d.page, d.title, ...d.columns, ...d.stages.map((s) => s.label), d.note].join(' ')).includes(
            q,
          ),
        ),
  );
  const current = matches[idx];
  return createPortal(
    <dialog
      data-textbook
      aria-label="Kết nối tri thức"
      ref={ref}
      onCancel={close}
      className="m-auto max-h-[94dvh] w-[min(95vw,760px)] overflow-auto rounded-2xl bg-white p-4 text-sm text-slate-900 shadow-xl backdrop:bg-slate-950/70"
    >
      <header className="mb-3 flex items-center justify-between">
        <strong>Kết nối tri thức · Hoá học</strong>
        <button className="rounded-lg border px-3 py-1" onClick={close}>
          Đóng
        </button>
      </header>
      <div className="mb-2 flex gap-2">
        {[10, 11, 12].map((n) => (
          <button
            key={n}
            aria-pressed={grade === n}
            className={'flex-1 rounded-lg p-2 ' + (grade === n ? 'bg-teal-700 text-white' : 'bg-slate-100')}
            onClick={() => {
              setGrade(n);
              pick(0);
              search('');
            }}
          >
            Lớp {n}
          </button>
        ))}
      </div>
      <input
        className="mb-2 w-full rounded-lg border p-2"
        aria-label="Tìm trong SGK"
        placeholder="Tìm theo trang, tên chất, công thức…"
        value={query}
        onChange={(e) => {
          search(e.target.value);
          pick(0);
        }}
      />
      {current ? (
        <>
          <select
            aria-label="Thí nghiệm SGK"
            className="mb-3 w-full rounded-lg border p-2"
            value={idx}
            onChange={(e) => pick(+e.target.value)}
          >
            {matches.map((d, i) => (
              <option key={d.title} value={i}>
                {i + 1}/{matches.length} · Tr. {d.page} · {d.title}
              </option>
            ))}
          </select>
          <Viewer study={current} />
          <footer className="mt-3 flex flex-wrap justify-between gap-2">
            <button
              className="rounded-lg border p-2 disabled:opacity-40"
              disabled={!idx}
              onClick={() => pick(idx - 1)}
            >
              ← Bài trước
            </button>
            {current.related && (
              <button className="rounded-lg bg-teal-100 p-2" onClick={() => play(current.related!)}>
                Mở mô phỏng liên quan
              </button>
            )}
            <button
              className="rounded-lg border p-2 disabled:opacity-40"
              disabled={idx === matches.length - 1}
              onClick={() => pick(idx + 1)}
            >
              Bài tiếp →
            </button>
          </footer>
        </>
      ) : (
        <p>Không tìm thấy bài phù hợp trong lớp {grade}.</p>
      )}
    </dialog>,
    document.body,
  );
}
