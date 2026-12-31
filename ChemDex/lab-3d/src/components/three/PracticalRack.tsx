import React, { useLayoutEffect, useMemo, useRef } from 'react';
import type { OrbitControls } from 'three-stdlib';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { simulationFrameDt } from '../../core/clock';
import { useAppStore } from '../../store/useAppStore';
import { usePractical, tickPractical } from '../PracticalBench';
import { clamp, observe, playRun, seekRun, type Sample, type BenchRun } from '../../engine/schoolPractical';

type Point = [number, number, number];
const dark = '#213b4b',
  steel = '#94a6b0',
  teal = '#16847c',
  copper = '#c66c3d',
  gold = '#e6a731';
function Deck({ p, size, color = dark }: { p: Point; size: Point; color?: string }) {
  return (
    <mesh position={p} scale={size} castShadow receiveShadow>
      <boxGeometry />
      <meshStandardMaterial color={color} roughness={0.52} />
    </mesh>
  );
}
function Rod({
  p,
  r,
  h,
  color = steel,
  metal = 0,
}: {
  p: Point;
  r: number;
  h: number;
  color?: string;
  metal?: number;
}) {
  return (
    <mesh position={p} scale={[r, h, r]} castShadow>
      <cylinderGeometry args={[1, 1, 1, 48]} />
      <meshStandardMaterial color={color} metalness={metal} roughness={0.34} />
    </mesh>
  );
}
function Line({ points, r, color }: { points: Point[]; r: number; color: string }) {
  const signature = points.flat().join();
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
    [signature],
  );
  return (
    <mesh>
      <tubeGeometry args={[curve, 30, r, 10, false]} />
      <meshStandardMaterial color={color} metalness={0.16} />
    </mesh>
  );
}
function Rim({ r, y, color = '#d3f4ff' }: { r: number; y: number; color?: string }) {
  return (
    <mesh position-y={y} rotation-x={Math.PI / 2} scale={r} renderOrder={6}>
      <torusGeometry args={[1, 0.028, 10, 64]} />
      <meshStandardMaterial transparent opacity={0.78} color={color} roughness={0.18} depthWrite={false} />
    </mesh>
  );
}
function Glass({ r, h, closed = false }: { r: number; h: number; closed?: boolean }) {
  return (
    <group>
      <mesh position-y={h / 2} scale={[r, h, r]} renderOrder={5}>
        <cylinderGeometry args={[1, 1, 1, 64, 1, true]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          vertexShader={`
 varying vec3 facing;
 varying vec3 eye;
 varying vec2 coord;
 void main(){
   coord=uv;
   facing=normalMatrix*normal;
   vec4 v=modelViewMatrix*vec4(position,1.);
   eye=-v.xyz;
   gl_Position=projectionMatrix*v;
 }`}
          fragmentShader={`
 varying vec3 facing;
 varying vec3 eye;
 varying vec2 coord;
 void main(){
   vec3 n=normalize(facing);
   float z=abs(dot(n,normalize(eye)));
   float edge=pow(1.-z,3.8);
   float soft=pow(max(0.,1.-abs(n.x+.64)),14.)+.7*pow(max(0.,1.-abs(n.x-.83)),38.);
   float spec=soft*(.25+.75*smoothstep(.12,.95,coord.y));
   vec3 col=mix(vec3(.27,.48,.57),vec3(.95,.99,1.),clamp(spec*2.+edge,.0,1.));
   gl_FragColor=vec4(col,clamp(.052+edge*.47+spec*.47,.0,.65));
   #include <colorspace_fragment>
 }`}
        />
      </mesh>
      <Rim r={r} y={h} />
      <Rim r={r} y={0.025} />
      {closed && <Rod p={[0, h + 0.028, 0]} r={r * 1.025} h={0.065} color={dark} />}
      <group rotation-y={-0.63}>
        {Array.from({ length: 9 }, (_, j) => (
          <mesh
            key={j}
            position={[0, h * (0.15 + j * 0.087), r + 0.004]}
            scale={[r * (j % 2 ? 0.17 : 0.33), 0.009, 0.005]}
            renderOrder={7}
          >
            <boxGeometry />
            <meshBasicMaterial color="#476579" />
          </mesh>
        ))}
      </group>
    </group>
  );
}
function Liquid({
  r,
  height,
  y,
  color,
  opacity,
}: {
  r: number;
  height: number;
  y: number;
  color: string;
  opacity: number;
}) {
  if (height < 0.001) return null;
  return (
    <group position-y={y}>
      <mesh position-y={height / 2} scale={[r, height, r]} renderOrder={2}>
        <cylinderGeometry args={[1, 1, 1, 64]} />
        <meshStandardMaterial
          transparent
          depthWrite={false}
          color={color}
          opacity={opacity}
          roughness={0.24}
        />
      </mesh>
      <mesh position-y={height} rotation-x={-Math.PI / 2} scale={r} renderOrder={3}>
        <circleGeometry args={[1, 64]} />
        <meshStandardMaterial
          transparent
          color={color}
          depthWrite={false}
          opacity={Math.min(0.65, opacity * 0.64)}
          roughness={0.14}
        />
      </mesh>
      <Rim r={r * 0.993} y={height + 0.006} color={opacity < 0.36 ? '#6899aa' : color} />
    </group>
  );
}
const seed = (i: number) => (((i * 1664525 + 1013904223) >>> 0) % 65521) / 65521;
function Particles({
  sample: s,
  r,
  h,
  run,
  index,
}: {
  sample: Sample;
  r: number;
  h: number;
  run: BenchRun;
  index: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const grain = s.particles;
  const count = Math.round(110 * (grain?.amount ?? 0));
  const kind = grain?.kind;
  const x = run.cursor;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m || !grain) return;
    m.count = count;
    for (let i = 0; i < count; i++) {
      const t = i * 2.39996,
        u = seed(i * 39 + 3),
        v = seed(i * 7 + 17);
      const distance = r * 0.8 * Math.sqrt(v);
      let px = distance * Math.cos(t),
        pz = distance * Math.sin(t);
      const base = 0.05 + 0.046 * u + 0.055 * (1 - v);
      let py = base + (1 - grain.settled) * u * h * Math.max(0.22, s.fill - 0.12);
      let width = 0.032 + u * 0.02,
        length = width,
        depth = width;
      if (kind === 'crystal') {
        width = 0.023;
        length = 0.06 + 0.07 * u;
        depth = 0.021;
        py += 0.047;
      }
      if (kind === 'film') {
        const film = run.key === 'addition';
        if (film) {
          px = Math.cos(t) * r * (0.35 + 0.59 * grain.settled);
          pz = Math.sin(t) * r * (0.35 + 0.59 * grain.settled);
          py = 0.22 + 0.76 * h * u;
        } else py = 0.048;
      }
      if (kind === 'fiber') {
        px *= 0.73;
        pz *= 0.73;
        py = 0.12 + u * 0.17 + s.fill * h * (0.22 + 0.53 * (1 - grain.settled));
        if (run.key === 'schweizer') {
          const enter = clamp(x - 1),
            dissolve = clamp(x - 2);
          // Lower a tuft through the meniscus, then pull strands into the liquid.
          px *= 0.76;
          pz *= 0.76;
          py = 0.04 + s.fill * h + 0.6 * (1 - enter) - 0.24 * dissolve + 0.19 * (u - 0.27);
        }
        width = run.key === 'schweizer' ? 0.021 : 0.013;
        length = 0.085 + 0.08 * v;
        depth = width;
      }
      if (kind === 'flake') {
        width = 0.042;
        length = 0.063;
        depth = 0.039;
      }
      if (kind === 'rust') {
        const drop = i % 5 === 0;
        if (!drop) {
          px = 0.059 * Math.cos(t);
          pz = 0.059 * Math.sin(t);
          py = 0.05 + h * s.fill * (0.23 + 0.8 * Math.sqrt(u));
        }
        width = 0.016 + 0.022 * u;
        depth = width;
        length = width;
      }
      if (run.key === 'soil' && x > 1) {
        py = 0.065 + 0.12 * u;
        px *= 0.8;
        pz *= 0.8;
      }
      if (run.key === 'bromide' && index === 2) py += 0.03;
      dummy.position.set(px, py, pz);
      dummy.scale.set(width, length, depth);
      dummy.rotation.set(i * 0.646, t, v * 2.5);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count, kind, r, h, x, s.fill, grain?.settled, run.key, index]);
  if (!grain || !count) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 110]} frustumCulled={false}>
      {kind === 'crystal' ? <octahedronGeometry /> : <icosahedronGeometry args={[1, 0]} />}
      <meshStandardMaterial color={grain.color} roughness={kind === 'crystal' ? 0.18 : 0.75} flatShading />
    </instancedMesh>
  );
}
function Bubbles({
  r,
  level,
  strength,
  phase,
  split = false,
}: {
  r: number;
  level: number;
  strength: number;
  phase: number;
  split?: boolean;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    m.count = Math.ceil(54 * strength);
    for (let i = 0; i < m.count; i++) {
      const y = (i * 0.618 + phase * 3) % 1,
        t = i * 2.39;
      const radial = r * (0.23 + 0.48 * seed(i * 27));
      dummy.position.set(
        split ? (i % 2 ? -0.44 : 0.44) * r + 0.035 * Math.cos(t) : radial * Math.cos(t),
        0.06 + level * 0.92 * y,
        0.6 * radial * Math.sin(t),
      );
      dummy.scale.setScalar(0.011 + 0.022 * y);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [r, level, strength, phase, split]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 54]} frustumCulled={false} renderOrder={4}>
      <sphereGeometry args={[1, 10, 7]} />
      <meshStandardMaterial color="#edfbff" transparent opacity={0.67} depthWrite={false} roughness={0.1} />
    </instancedMesh>
  );
}
// Nested curved, translucent flame sheets. Displacement is a function of
// height and simulation phase so that pausing also freezes the hot front.
const flameVertex = `
varying vec2 tex;
uniform float clockTime;
void main(){
  tex=uv;
  vec3 p=position;
  float h=uv.y;
  float wave=sin(uv.x*12.566 + h*6. - clockTime*2.);
  float taper=pow(max(.0,1.-h),.68)*(.8+.23*sin(h*5.2)+.11*wave);
  p.xz*=taper;
  p.x+=h*h*.32*sin(h*5.-clockTime);
  p.z+=h*h*.27*cos(h*4.-clockTime*1.4);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const flameFragment = `
varying vec2 tex;
uniform float clockTime;
uniform float lean;
void main(){
  float t=tex.y;
  float az=tex.x*6.283185;
  float turbulence=.12*sin(az*4.+t*5.-clockTime)+.07*sin(az*7.-t*14.+clockTime*2.);
  float heat=t+turbulence*t;
  float opacity=(1.-smoothstep(.37,1.0,heat))*smoothstep(.0,.12,t);
  vec3 base=vec3(.11,.34,1.);
  vec3 core=mix(vec3(1.,.57,.038),vec3(1.,.88,.35),lean);
  vec3 color=mix(base,core,smoothstep(.02,.28,heat));
  color=mix(color,vec3(1.,.16,.01),smoothstep(.29,.84,heat));
  gl_FragColor=vec4(color,.83*opacity);
  #include <colorspace_fragment>
}`;
function Flame({ power, phase, blue }: { power: number; phase: number; blue: boolean }) {
  const uniforms = useMemo(() => ({ clockTime: { value: 0 }, lean: { value: 0 } }), []);
  uniforms.clockTime.value = phase * 24;
  uniforms.lean.value = blue ? 1 : 0;
  if (power < 0.001) return null;
  return (
    <group scale={Math.sqrt(power)}>
      <pointLight color="#ffa11c" intensity={0.69 * power} distance={1.9} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = i * 2.4,
          dx = 0.142 * Math.sin(a),
          z = 0.142 * Math.cos(a);
        const height = (0.94 + 0.22 * Math.sin(phase * 45 + i * 21)) * (1 - i * 0.044);
        return (
          <mesh
            key={i}
            rotation-y={a}
            position={[dx, height * 0.5, z]}
            scale={[0.143, height, 0.143]}
            renderOrder={8}
          >
            <cylinderGeometry args={[1, 1, 1, 32, 20, true]} />
            <shaderMaterial
              uniforms={uniforms}
              transparent
              depthWrite={false}
              vertexShader={flameVertex}
              fragmentShader={flameFragment}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}
function Nail({ h, zinc, on, amount }: { h: number; zinc: boolean; on: boolean; amount: number }) {
  return (
    <group position-y={(1 - amount) * (h * 0.58 + 0.055)}>
      <Rod p={[0, h * 0.55, 0]} h={h * 1.03} r={0.051} color="#697b84" metal={0.52} />
      <Rod p={[0, h * 1.065, 0]} h={0.056} r={0.113} color={steel} metal={0.55} />
      {zinc && (
        <group position-x={on ? 0 : 0.216}>
          {on ? (
            Array.from({ length: 4 }, (_, i) => (
              <mesh key={i} position-y={h * (0.255 + i * 0.045)} rotation-x={Math.PI / 2}>
                <torusGeometry args={[0.08, 0.028, 10, 36]} />
                <meshStandardMaterial color="#b2bec6" metalness={0.58} roughness={0.45} />
              </mesh>
            ))
          ) : (
            <Rod p={[0, 0.31, 0]} r={0.044} h={0.5} />
          )}
        </group>
      )}
    </group>
  );
}
function Vessel({ s, r, h, run, index }: { s: Sample; r: number; h: number; run: BenchRun; index: number }) {
  const { key: k, cursor: x, option } = run;
  const dish = ['hexane', 'nitrate', 'aluminium'].includes(k);
  const closed = ['chlorine', 'addition', 'phenol'].includes(k);
  const height = dish ? 0.32 : h;
  const fill = s.fill * height;
  const a = clamp(x),
    b = clamp(x - 1),
    c = clamp(x - 2),
    d = clamp(x - 3);
  const y = 0.042;
  const brine = k === 'brine';
  return (
    <group>
      {dish ? <Rod p={[0, 0.025, 0]} h={0.053} r={r} color="#798391" /> : null}
      <Glass r={r} h={height} closed={closed} />
      <Liquid r={r * 0.967} y={y} height={fill} color={s.color} opacity={s.opacity} />
      {s.top && (
        <Liquid
          r={r * 0.968}
          y={y + fill}
          height={s.top.height * h}
          color={s.top.color}
          opacity={s.top.opacity}
        />
      )}
      {s.particles && <Particles sample={s} r={r} h={height} run={run} index={index} />}
      {!!s.foam && <Bubbles r={r} level={fill} strength={s.foam} phase={x} split={brine} />}
      {(s.gas || k === 'chlorine') && (
        <mesh position-y={height * 0.56} scale={[r * 0.97, height * 0.84, r * 0.97]} renderOrder={3}>
          <cylinderGeometry args={[1, 1, 1, 48]} />
          <meshBasicMaterial transparent depthWrite={false} color="#b7b943" opacity={s.gas ?? 0.24} />
        </mesh>
      )}
      {s.paper &&
        (brine ? (
          <group position={[0, h * (1.11 - 0.68 * d), 0.15]}>
            {Array.from({ length: 6 }, (_, i) => (
              <mesh
                key={i}
                position={[0.11 * Math.sin((i * Math.PI) / 3), 0.11 * Math.cos((i * Math.PI) / 3), 0]}
                scale={[0.085, 0.085, 0.035]}
              >
                <sphereGeometry args={[1, 16, 10]} />
                <meshStandardMaterial color={s.paper} />
              </mesh>
            ))}
            <Rod p={[0, 0.35, 0]} h={0.66} r={0.014} color="#2e7345" />
          </group>
        ) : (
          <group position-y={h * (1.04 - 0.48 * a)}>
            <Deck p={[0, 0, 0.015]} size={[0.28, 0.76, 0.016]} color={s.paper} />
            <Rod p={[0, 0.48, 0.015]} r={0.025} h={0.26} color={steel} />
          </group>
        ))}
      {brine && (
        <group>
          <Deck p={[0, 1.47, -0.52]} size={[0.74, 0.29, 0.135]} color={dark} />
          <Deck
            p={[0, 1.47, -0.444]}
            size={[0.26, 0.082, 0.018]}
            color={option && b > 0 && c < 1 ? '#48f8aa' : '#657781'}
          />
          {[-1, 1].map((sign) => (
            <Line
              key={sign}
              color={sign < 0 ? '#314f89' : '#a62e26'}
              r={0.014}
              points={[
                [sign * 0.26, 1.47, -0.455],
                [sign * 0.46, 1.75, -0.24],
                [sign * r * 0.44, h * (0.66 + 0.68 * (1 - a + d)) + 0.61, 0],
              ]}
            />
          ))}
        </group>
      )}
      {brine &&
        [-1, 1].map((sign) => (
          <group key={sign} position={[sign * r * 0.44, h * (0.66 + 0.68 * (1 - a + d)), 0]}>
            <Rod p={[0, 0, 0]} h={1.25} r={0.046} color="#343b40" />
            <Rod p={[0, 0.61, 0]} h={0.105} r={0.062} color={sign < 0 ? '#163bad' : '#cd3526'} />
          </group>
        ))}
      {k === 'addition' && x > 0 && x < 2 && option && (
        <mesh position-y={0.66} scale={[r * 0.94, 0.47, r * 0.94]} renderOrder={4}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial
            transparent
            opacity={0.52 * Math.sin(x * Math.PI * 0.5)}
            color="#fff"
            depthWrite={false}
          />
        </mesh>
      )}
      {s.rod === 'Fe' && <Nail h={h} zinc={k === 'zinc' && index === 1} on={option} amount={a} />}
      {s.rod && s.rod !== 'Fe' && (
        <Deck
          p={[0, h * 0.65, 0]}
          size={[0.183 + (s.rod === 'Cu' ? 1 : -1) * 0.032 * c * (option ? 1 : 0), h * 0.99, 0.064]}
          color={s.rod === 'Cu' ? copper : s.rod === 'Pt' ? '#d6dbe1' : steel}
        />
      )}
      {k === 'soil' && index === 1 && x >= 2 && (
        <group position-y={1.35 - 0.71 * c}>
          <Rod p={[0, 0.26, 0]} r={0.041} h={0.85} color="#415267" />
          <Rod p={[0, 0.72, 0]} r={0.108} h={0.38} color={teal} />
          <Rod p={[0, -0.16, 0]} r={0.045} h={0.12} color="#eff7f6" />
        </group>
      )}
      {k === 'addition' && option && a > 0 && (
        <pointLight position={[0, h * 0.55, 0]} intensity={0.23 * (1 - b)} color="#9ab1ff" distance={2} />
      )}
      {k === 'aluminium' &&
        Array.from({ length: 9 }, (_, j) => (
          <Rod
            key={j}
            p={[0.2 * Math.sin(j * 4), 0.1, 0.24 * Math.cos(j * 4)]}
            r={0.05}
            h={0.05}
            color={b < 0.5 ? steel : '#d9cbb4'}
          />
        ))}
      {!!s.glow && (
        <group position-y={0.13}>
          <pointLight color="#ff7828" intensity={s.glow * 2} distance={1.9} />
          <mesh scale={[r * 0.72, 0.116, r * 0.72]}>
            <sphereGeometry args={[1, 32, 16]} />
            <meshStandardMaterial
              color="#ffbf67"
              emissive="#ff7317"
              emissiveIntensity={s.glow * 4}
              transparent
              opacity={s.glow}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
      {!!s.flame && (
        <group position-y={dish ? 0.17 : height}>
          <Flame power={s.flame} phase={x} blue={option && k === 'hexane'} />
        </group>
      )}
    </group>
  );
}
function Circuit({ run, volts }: { run: BenchRun; volts?: number }) {
  const { key: k, cursor: x, option } = run;
  const lemon = k === 'lemon',
    a = clamp(x),
    b = clamp(x - 1),
    c = clamp(x - 2),
    d = clamp(x - 3);
  const left = k === 'reference' && !option ? '#cc3041' : '#162e48',
    right = left === '#162e48' ? '#cc3041' : '#162e48';
  return (
    <group>
      {!lemon && (
        <group position-y={(1 - a) * 0.36 + (!option && k === 'daniell' ? 0.64 : 0)}>
          <Line
            r={0.046}
            color="#bde6de"
            points={[
              [-0.34, 0.51, 0],
              [-0.34, 1.34, 0],
              [-0.25, 1.49, 0],
              [0.25, 1.49, 0],
              [0.34, 1.34, 0],
              [0.34, 0.51, 0],
            ]}
          />
        </group>
      )}
      {lemon &&
        [-1, 1].map((side, i) => (
          <group key={side} position={[side * 0.56, 0.34, 0]}>
            <mesh scale={[0.5, 0.33, 0.34]} castShadow>
              <sphereGeometry args={[1, 48, 32]} />
              <meshStandardMaterial color="#ffd132" roughness={0.88} />
            </mesh>
            <mesh position-x={side * 0.465} scale={[0.07, 0.072, 0.069]}>
              <sphereGeometry args={[1, 20, 14]} />
              <meshStandardMaterial color="#b4ae29" />
            </mesh>
            {[-1, 1].map((s) => (
              <Deck
                key={s}
                p={[0.145 * s, 0.78 - 0.33 * a, 0]}
                size={[0.108, 0.56, 0.046]}
                color={s * (i === 1 && !option ? -1 : 1) > 0 ? copper : steel}
              />
            ))}
          </group>
        ))}
      {lemon && c > 0 && (
        <Line
          color={dark}
          r={0.019}
          points={[
            [-0.415, 1.07, 0],
            [0, 1.34, 0],
            [0.415, 1.07 + 0.3 * (1 - c), 0],
          ]}
        />
      )}
      {[-1, 1].map((sign) => (
        <Line
          key={sign}
          r={0.018}
          color={sign < 0 ? left : right}
          points={[
            [
              lemon ? (sign < 0 ? -0.705 : -0.415 + 1.12 * c) : 0.56 * sign,
              (lemon ? 1.07 : 1.25) + 0.26 * (1 - b),
              0,
            ],
            [sign * 0.8, 1.57, -0.04],
            [sign * 0.61, 1.82, -0.24],
            [sign * 0.39, 1.7, -0.32],
          ]}
        />
      ))}
      <Deck p={[0, 1.7, -0.32]} size={[0.83, 0.43, 0.12]} />
      <Deck
        p={[0, 1.7, -0.25]}
        size={[0.71, 0.33, 0.022]}
        color={volts === undefined ? '#718178' : '#dcf3c1'}
      />
      <group position={[0, 1.6, -0.226]} rotation-z={volts === undefined ? 0.95 : -0.85 * volts}>
        <Deck p={[0, 0.11, 0]} size={[0.016, 0.22, 0.012]} color="#9d2a27" />
      </group>
      {Array.from({ length: 9 }, (_, i) => (
        <Deck key={i} p={[-0.29 + 0.0725 * i, 1.8, -0.228]} size={[0.01, i % 2 ? 0.032 : 0.057, 0.01]} />
      ))}
      {k === 'daniell' && (
        <mesh position={[0.5, 1.67, -0.29]}>
          <sphereGeometry args={[0.081, 24, 12]} />
          <meshStandardMaterial
            color="#fff4cd"
            emissive="#ffb026"
            emissiveIntensity={option ? c * (1 - d) * 2 : 0}
          />
        </mesh>
      )}
    </group>
  );
}
function Separation({ run, samples, bands }: { run: BenchRun; samples: Sample[]; bands?: number[] }) {
  const { key: k, cursor: x } = run,
    a = clamp(x),
    b = clamp(x - 1),
    c = clamp(x - 2),
    d = clamp(x - 3),
    e = clamp(x - 4);
  const column = k === 'column',
    drain = k === 'carrot' ? d : c;
  const selected = column ? 0.34 - 0.68 * d : 0;
  const h = column ? 0.48 : 0.63;
  const stream = column ? Math.sin(Math.PI * c) + Math.sin(Math.PI * e) : Math.sin(Math.PI * drain);
  return (
    <group>
      <Rod p={[-0.79, 1, -0.21]} r={0.036} h={2.02} />
      <Deck p={[-0.43, 1.45, -0.21]} size={[0.76, 0.067, 0.095]} />
      <Deck p={[-0.8, 0.045, -0.2]} size={[0.32, 0.09, 0.5]} />
      {column ? (
        <group>
          <group position-y={0.84}>
            <Glass r={0.162} h={1.09} />
            <Rod p={[0, 0.5, 0]} r={0.116} h={0.97} color="#f3e6d2" />
            {bands?.map((y, i) =>
              y < 1.02 && a > 0 ? (
                <Rod
                  key={i}
                  p={[0, 1 - 0.938 * y, 0]}
                  r={0.127}
                  h={0.102 * a}
                  color={i ? '#1577c9' : '#fa8126'}
                />
              ) : null,
            )}
          </group>
          {samples.map((s, i) => (
            <group key={i} position={[selected + (i ? 1 : -1) * 0.34, 0, 0]}>
              <Vessel s={s} r={0.256} h={h} run={run} index={i} />
            </group>
          ))}
        </group>
      ) : (
        <group>
          <group
            position={[0, 0.994, 0]}
            rotation-z={k === 'carrot' ? 0.17 * Math.sin(28 * x) * 4 * b * (1 - b) : 0}
          >
            <mesh position-y={0.13} renderOrder={5}>
              <cylinderGeometry args={[0.374, 0.058, 0.26, 48, 1, true]} />
              <meshStandardMaterial
                transparent
                opacity={0.24}
                depthWrite={false}
                color="#bfe4f4"
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position-y={0.13} scale={[1, 1, 1]} renderOrder={2}>
              <cylinderGeometry args={[0.362, 0.046, 0.26, 48]} />
              <meshStandardMaterial
                transparent
                opacity={0.58}
                depthWrite={false}
                color={drain === 1 ? samples[0].top?.color : samples[0].color}
              />
            </mesh>
            <group position-y={0.26}>
              <Glass r={0.375} h={0.68} closed={true} />
              <Liquid
                r={0.362}
                y={0}
                height={samples[0].fill * 0.78}
                opacity={samples[0].opacity}
                color={samples[0].color}
              />
              <Liquid
                r={0.362}
                y={samples[0].fill * 0.78}
                height={(samples[0].top?.height ?? 0) * 0.78}
                opacity={samples[0].top?.opacity ?? 0}
                color={samples[0].top?.color ?? steel}
              />
              {!!samples[0].foam && <Bubbles r={0.32} level={0.47} strength={samples[0].foam} phase={x} />}
            </group>
          </group>
          <Vessel s={samples[1]} r={0.325} h={h} run={run} index={1} />
        </group>
      )}
      <Rod p={[0, column ? 0.75 : 0.875, 0]} r={0.036} h={column ? 0.2 : 0.27} color="#badbea" />
      <group position={[0, column ? 0.81 : 0.94, 0.047]} rotation-z={stream * 1.57}>
        <Deck p={[0, 0, 0]} size={[0.235, 0.054, 0.052]} color={teal} />
      </group>
      {stream > 0.001 && (
        <Rod
          p={[0, 0.5, 0]}
          h={column ? 0.33 : 0.51}
          r={0.015 * stream}
          color={column ? (e > 0 ? '#237bb5' : '#f8871d') : samples[1].color}
        />
      )}
    </group>
  );
}
function Still({ run, samples }: { run: BenchRun; samples: Sample[] }) {
  const { cursor: x } = run,
    a = clamp(x),
    b = clamp(x - 1),
    d = clamp(x - 3);
  return (
    <group>
      <Deck p={[-0.68, 0.08, 0]} size={[0.88, 0.16, 0.82]} />
      <Deck p={[-0.68, 0.135, 0.41]} size={[0.58, 0.05, 0.015]} color={b ? '#ff692e' : steel} />
      <group position={[-0.68, 0.17, 0]}>
        <Vessel s={samples[0]} r={0.37} h={1.05} run={run} index={0} />
      </group>
      <Rod p={[-0.68, 1.24, 0]} r={0.38} h={0.054} color={dark} />
      <Line
        points={[
          [-0.68, 1.24, 0],
          [-0.68, 1.64, 0],
          [-0.41, 1.65, 0],
          [0.73, 0.99, 0],
          [0.74, 0.8, 0],
        ]}
        r={0.037}
        color="#99bbce"
      />
      <Line
        points={[
          [-0.38, 1.63, 0],
          [0.1, 1.35, 0],
          [0.55, 1.095, 0],
        ]}
        r={0.098}
        color={a ? '#46b7cd' : steel}
      />
      <Line
        points={[
          [-0.32, 1.62, 0],
          [-0.29, 1.81, 0],
          [-0.16, 1.8, -0.4],
        ]}
        r={0.033}
        color="#196998"
      />
      <Line
        points={[
          [0.48, 1.16, 0],
          [0.41, 0.99, 0],
          [0.21, 0.9, -0.55],
        ]}
        r={0.033}
        color="#196998"
      />
      <group position={[0.74, 0, 0]}>
        <Vessel s={samples[1]} r={0.316} h={0.693} run={run} index={1} />
      </group>
      {x > 2 && d < 1 && (
        <mesh position={[0.74, 0.79 - ((x * 10) % 1) * 0.58, 0]} scale={[0.029, 0.044, 0.029]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#9ecedf" />
        </mesh>
      )}
    </group>
  );
}
function Apparatus({ run }: { run: BenchRun }) {
  const { samples, volts, bands } = observe(run);
  const { key: k, cursor: x } = run;
  if (k === 'distill') return <Still run={run} samples={samples} />;
  if (['carrot', 'nitrobenzene', 'column'].includes(k))
    return <Separation run={run} samples={samples} bands={bands} />;
  const n = samples.length;
  const dish = ['hexane', 'nitrate', 'aluminium'].includes(k),
    electric = ['daniell', 'reference', 'lemon'].includes(k);
  const h = electric ? 1.08 : dish ? 0.32 : k === 'brine' || k === 'soil' ? 1.03 : 1.28;
  const r = n === 1 ? 0.57 : n === 2 ? 0.389 : 0.29;
  const centers = n === 3 ? 0.72 : electric ? 1.12 : 1.02;
  const heating =
    (k === 'arene' && run.option && x > 1) ||
    (k === 'protein' && x > 0) ||
    (k === 'hydrolysis' && x > 3 && x < 4) ||
    (k === 'soap' && x > 0 && x < 1) ||
    (k === 'sugar' && x > 2 && x < 3);
  const stirring =
    (k === 'soap' && x < 1) ||
    (k === 'schweizer' && x > 2) ||
    (k === 'sugar' && x < 1) ||
    (k === 'soil' && x < 1);
  return (
    <group>
      {k !== 'lemon' &&
        samples.map((s, i) => (
          <group key={i} position={[(i - (n - 1) / 2) * centers, 0, 0]}>
            {heating && !(k === 'protein' && i) && <Rim r={r + 0.035} y={0.02} color="#ff6529" />}
            <Vessel s={s} r={r} h={h} run={run} index={i} />
            {stirring && i === 0 && (
              <group
                position={[0.21 * Math.cos(21 * x), h * 0.72, 0.21 * Math.sin(21 * x)]}
                rotation-z={-0.13}
              >
                <Rod p={[0, 0, 0]} r={0.027} h={1.47} color="#86afbe" />
              </group>
            )}
            {k === 'cabbage' && x < 1 && (
              <group position-y={1.39}>
                <Rod p={[0, 0.14, 0]} h={0.32} r={0.04} color="#8849ad" />
                <Rod p={[0, 0.37, 0]} h={0.17} r={0.061} color={dark} />
                {x > 0 && (
                  <mesh position-y={-((x * 7) % 1) * 0.77}>
                    <sphereGeometry args={[0.034, 16, 10]} />
                    <meshStandardMaterial color="#7c2887" />
                  </mesh>
                )}
              </group>
            )}
            {k === 'soil' && i === 1 && x >= 1 && x < 2 && (
              <group position-y={h + 0.1}>
                <mesh>
                  <cylinderGeometry args={[0.33, 0.026, 0.3, 48]} />
                  <meshStandardMaterial color="#fcf3df" />
                </mesh>
                <Rod p={[0, -0.27, 0]} r={0.02} h={0.35} color="#bab295" />
              </group>
            )}
          </group>
        ))}
      {electric && <Circuit run={run} volts={volts} />}
    </group>
  );
}
// Dragging on the glass operates the current stage; outside the rack the
// normal camera controls stay available. Capture on window so a release
// beyond the WebGL canvas cannot leave the rig or camera stuck.
function useRigGesture() {
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const cleanup = useRef<(() => void) | null>(null);
  React.useEffect(() => () => cleanup.current?.(), []);
  return (ev: ThreeEvent<PointerEvent>) => {
    const { run, id } = usePractical.getState();
    const app = useAppStore.getState();
    if (!run || ev.button !== 0 || !ev.isPrimary || app.moveMode || app.isDraggingChemical || cleanup.current)
      return;
    ev.stopPropagation();
    const startY = ev.clientY,
      startX = ev.clientX,
      pointer = ev.pointerId;
    const prior = controls?.enabled;
    if (controls) controls.enabled = false;
    const events = new AbortController();
    let dragged = false;
    const restore = () => {
      events.abort();
      if (controls && prior !== undefined) controls.enabled = prior;
      cleanup.current = null;
    };
    cleanup.current = restore;
    const current = () => {
      const live = usePractical.getState();
      return live.id === id && live.run?.key === run.key && live.run.option === run.option;
    };
    const set = (value: BenchRun) => usePractical.setState({ run: value });
    set(seekRun(run, run.cursor));
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      if (!current()) {
        restore();
        return;
      }
      const dy = event.clientY - startY;
      if (Math.abs(dy) > 5 || Math.abs(event.clientX - startX) > 5) dragged = true;
      if (dragged) set(seekRun(run, run.cursor + dy / 120));
    };
    const finish = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      restore();
      if (dragged || !current() || run.goal > run.cursor || event.type === 'pointercancel') return;
      if (useAppStore.getState().isSimulationPaused) useAppStore.getState().setSimulationPaused(false);
      set(playRun(run));
    };
    const options = { capture: true, signal: events.signal };
    window.addEventListener('pointermove', move, options);
    window.addEventListener('pointerup', finish, options);
    window.addEventListener('pointercancel', finish, options);
    window.addEventListener('blur', restore, options);
  };
}
export function PracticalRack({ position }: { position: Point }) {
  const begin = useRigGesture();
  const run = usePractical((s) => s.run);
  const narrow = useThree((s) => s.size.width < 600);
  useFrame((_, dt) => tickPractical(simulationFrameDt(dt, useAppStore.getState())));
  if (!run) return null;
  const tall = ['column', 'carrot', 'nitrobenzene', 'soil', 'brine', 'zinc', 'rust'].includes(run.key);
  const scale = (narrow ? 0.708 : 0.873) * (tall ? 0.91 : 1);
  return (
    <group position={[position[0], position[1] - 0.985, position[2]]} scale={scale}>
      <Deck p={[0, 0.05, 0]} size={[2.32, 0.105, 1.29]} />
      <Deck p={[0, 0.113, 0]} size={[2.28, 0.029, 1.26]} color="#89a4b4" />
      <Deck p={[0, 0.061, 0.648]} size={[2.2, 0.025, 0.009]} color={teal} />
      <Deck p={[0, 0.95, -0.62]} size={[2.28, 1.72, 0.038]} color="#cad9e2" />
      <group position-y={0.132} onPointerDown={begin}>
        <mesh position-y={0.73}>
          <boxGeometry args={[2.05, 1.45, 1.12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
        <Apparatus run={run} />
      </group>
    </group>
  );
}
