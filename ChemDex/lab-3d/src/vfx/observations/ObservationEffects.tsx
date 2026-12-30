import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createProceduralFlameMaterial } from '../materials/flameShader';
import { turnProfile } from '../../components/three/labGlassGeometry';
import { getSoftParticleTexture } from '../textures';
import {
  studySignals,
  solutionSignals,
  burnProfiles,
  burnState,
  type Burn,
  type SceneId,
  metalPosition,
  ramp,
} from './observations';

export type Clock = { current: number };
type ParticleKind = SceneId | Burn | 'pink' | 'froth' | 'zincMist' | 'copperBubbles';
const flameShape = turnProfile(
  [
    [0, -0.14],
    [0.052, -0.127],
    [0.094, -0.08],
    [0.106, -0.014],
    [0.097, 0.05],
    [0.09, 0.105],
    [0.071, 0.16],
    [0.059, 0.23],
    [0.038, 0.3],
    [0.021, 0.38],
    [0.009, 0.45],
    [0, 0.52],
  ],
  24,
);
const count = 144;
const fraction = (x: number) => x - Math.floor(x);
const seed = (i: number) => fraction(Math.sin(i * 423.147 + 31.181) * 43758.5453);
const samples = Array.from({ length: count }, (_, i) => [seed(i), seed(i + 178), seed(i + 313), seed(i + 739)]);
const vertexShader = `
 attribute vec2 params;
 attribute vec3 center;
 varying vec2 coord;
 varying float opacity;
 void main(){
   vec4 p = modelViewMatrix * vec4(center, 1.);
   p.xy += (uv-.5)*params.x;
   gl_Position = projectionMatrix*p;
   opacity = params.y;
   coord=uv*2.-1.;
 }`;
const fragmentShader = `
 varying vec2 coord;
 varying float opacity;
 uniform vec3 tint;
 uniform bool bubble;
 void main(){
   float r=dot(coord,coord);
   if(r>=1.) discard;
   float shade=pow(1.-r,2.4);
   vec3 rgb=tint;
   if (!bubble) {
     vec2 p = coord*4.;
     float curl = sin(p.x+sin(2.*p.y)) * cos(p.y*2.1+cos(p.x));
     shade *= .74+.23*curl+.13*sin(3.*p.y+curl*3.+p.x);
   }
   if (bubble) {
     float glint=1.-smoothstep(.01,.16,distance(coord,vec2(-.32,.47)));
     shade=(.11+.8*smoothstep(.4,.77,r)+glint)*(1.-smoothstep(.8,1.,r));
     rgb=mix(tint,vec3(.12,.29,.41),smoothstep(.4,.83,r)*.68)+glint;
   }
   gl_FragColor=vec4(rgb,shade*opacity);
   #include <colorspace_fragment>
 }`;

// Single instanced draw. Each particle has an analytic age so reverse seeks do
// not inherit positions, emissions or random numbers from the preceding frame.
export function Particles({ kind, clock }: { kind: ParticleKind; clock: Clock }) {
  const cloud =
    kind in burnProfiles ||
    ['ironWool', 'cold', 'nitric', 'steam', 'pink', 'permanganate', 'zincMist'].includes(kind);
  const uniform = useMemo(
    () => ({
      tint: { value: new THREE.Color(kind === 'nitric' ? '#ae501e' : kind === 'pink' ? '#eb187d' : '#effaff') },
      bubble: { value: !cloud },
    }),
    [kind, cloud],
  );
  const geo = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry();
    g.index = plane.index;
    g.setAttribute('position', plane.attributes.position);
    g.setAttribute('uv', plane.attributes.uv);
    for (const [key, n] of [
      ['center', 3],
      ['params', 2],
    ] as const)
      g.setAttribute(
        key,
        new THREE.InstancedBufferAttribute(new Float32Array(count * n), n).setUsage(THREE.DynamicDrawUsage),
      );
    return g;
  }, []);
  useFrame(() => {
    const t = clock.current,
      time = t * 10;
    const fire = kind in burnProfiles ? burnState(kind as Burn, t) : null;
    const delay = kind === 'beryllium' ? 0.36 : kind === 'aluminate' ? 0.25 : 0.045;
    const { hot, foam } = solutionSignals(t);
    const rate =
      kind === 'limewater'
        ? ramp(t, 0.13, 0.195) * (1 - ramp(t, 0.86, 0.935))
        : kind === 'mgWater'
          ? hot
          : kind === 'aluminate'
            ? foam
            : kind === 'cathode'
              ? ramp(t, 0.55, 0.65)
              : kind === 'zinc'
                ? ramp(t, 0.22, 0.62)
                : ramp(t, delay, delay + 0.13) * (1 - ramp(t, 0.68, 0.96));
    const metal = kind === 'liWater' || kind === 'naWater' || kind === 'naIndicator';
    const electrodes = kind === 'cathode' || kind === 'brine';
    let n = 0;
    for (let i = 0; i < count; i++) {
      const [a, b, c, d] = samples[i];
      const age = fraction(time * (0.42 + 0.32 * d) + a);
      const angle = b * 6.283185,
        dx = Math.cos(angle),
        dz = Math.sin(angle);
      let x = 0,
        y = 0,
        z = 0,
        diameter = 0,
        opacity = 0;
      if (cloud) {
        const flicker = Math.sin(3 * time + angle + age * 5);
        const w = (0.07 + 0.33 * age) * c;
        x = w * dx + 0.11 * age * flicker;
        z = w * dz;
        y = -0.27 + 2.5 * age;
        if (fire && (kind === 'magnesium' || kind === 'carbon')) {
          y = -0.4 + fire.spent * 0.92 + age * 2.1;
          diameter *= 0.8;
          opacity *= 0.57;
        }
        diameter = 0.25 + age * 0.88;
        opacity = (fire?.smoke ?? rate) * 0.19 * Math.sin(Math.PI * age);
        if (kind === 'ironWool') {
          y = -0.52 + age * 2.25;
          const width = 0.45 + 0.55 * ramp(y, 0.98, 1.52);
          x *= width;
          z *= width;
          diameter *= width;
          opacity = studySignals(t).haze * 0.088 * Math.sin(Math.PI * age);
        } else if (kind === 'cold') {
          const rad = 0.45 + 0.94 * age + 0.14 * c;
          x = dx * rad;
          z = dz * rad;
          y = 1.09 + 0.08 * flicker - 1.87 * ramp(age, 0.56, 1);
          diameter = 0.52 + 0.46 * c;
          opacity = rate * 0.21 * Math.sin(Math.PI * age);
        } else if (kind === 'nitric') {
          y = 0.24 + age * 1.26;
          x *= 0.59;
          z *= 0.59;
          diameter = 0.44 + age * 0.24;
          opacity = ramp(t, 0.15, 0.39) * (1 - ramp(t, 0.72, 0.9) * 0.88) * 0.31 * (1 - age);
        } else if (kind === 'zincMist') {
          x = dx * c * 0.77;
          z = dz * c * 0.77;
          y = -0.79 + age * 0.84;
          diameter = 0.44;
          opacity = 0.11 * ramp(t, 0.32, 0.96);
        } else if (kind === 'permanganate') {
          y = -0.47 + age * 2.9;
          const width = 0.43 * (1 - ramp(age, 0.12, 0.58)) + 0.08 + 0.57 * ramp(age, 0.76, 1);
          x = dx * c * width;
          z = dz * c * width;
          diameter = 0.38 + width;
          opacity = 0.41 * ramp(t, 0.53, 0.61) * (1 - ramp(t, 0.69, 0.98) * (0.53 + age * 0.47));
        } else if (kind === 'pink') {
          y = -0.64 + 0.85 * age;
          x = -0.38 + dx * (0.065 + 0.13 * t) * c + 0.04 * flicker;
          z = 0.16 * dz * c;
          diameter = 0.14 + 0.44 * age * t;
          opacity = ramp(t, 0.56, 0.72) * 0.24;
          if (i > 65) {
            const spread = ramp(t, 0.67, 0.98);
            x = -0.38 * (1 - spread) + dx * 0.81 * c * spread;
            z = dz * 0.81 * c * spread;
            y = 0.17 - 0.21 * a * spread;
            diameter = 0.42;
            opacity = 0.45 * spread;
          }
        } else if (kind === 'steam') {
          y = 0.25 + 2.2 * age;
          diameter = 0.26 + 0.69 * age;
          opacity = ramp(t, 0.09, 0.16) * (1 - ramp(t, 0.25, 0.65)) * 0.31 * (1 - age);
        }
      } else if (metal) {
        const p = metalPosition(
          kind === 'naWater' || kind === 'naIndicator',
          Math.max(0, t - age * (kind === 'naWater' || kind === 'naIndicator' ? 0.048 : 0.025)),
        );
        const r = p.radius * (1 + 0.7 * c) + 0.037 * age;
        x = p.x + dx * r;
        z = p.z + dz * r;
        y = 0.193 + 0.015 * b;
        diameter = (0.017 + 0.032 * d) * (1 - age);
        opacity = rate * (1 - age * 0.6);
        if (Math.hypot(x, z) + diameter * 0.5 > 0.958) continue;
        if (i > (kind === 'naWater' || kind === 'naIndicator' ? 92 : 40)) break;
      } else {
        if (
          i >=
          (kind === 'froth' ? foam : rate) *
            (kind === 'aluminate' ? 144 : kind === 'peroxide' ? 98 : kind === 'beryllium' ? 26 : 72)
        )
          break;
        const anode = electrodes && i % 3 === 2;
        const rise = Math.max(0, (age - 0.16) / 0.84);
        const offset = electrodes ? 0.38 * (anode ? 1 : -1) : 0;
        const r = electrodes ? 0.07 : 0.19 * Math.sqrt(c) * (1 - 0.44 * t);
        x = offset + dx * r + 0.035 * rise * Math.sin(8 * time + angle);
        z = dz * r + 0.026 * rise * Math.sin(5 * time + angle);
        const base = kind === 'limewater' ? -0.74 : electrodes ? -0.66 + 0.5 * c : -0.83;
        y = base + (0.185 - base) * rise;
        diameter =
          (0.018 + 0.045 * d) * (kind === 'aluminate' ? 1.42 : 1) * ramp(age, 0, 0.16) * (1 - ramp(age, 0.91, 1));
        opacity = 0.91;
        if (kind === 'froth') {
          x = 0.23 * dx * c;
          z = 0.23 * dz * c;
          y = 0.16 + a * 0.39 * foam;
          diameter = (0.09 + 0.14 * d) * foam;
          opacity = 0.94;
        }
        if (Math.hypot(x, z) + diameter * 0.5 > 0.958) continue;
      }
      if (opacity < 0.001 || diameter <= 0) continue;
      geo.attributes.center.setXYZ(n, x, y, z);
      geo.attributes.params.setXY(n++, diameter, opacity);
    }
    geo.instanceCount = n;
    geo.attributes.center.needsUpdate = geo.attributes.params.needsUpdate = true;
  });
  return (
    <mesh geometry={geo} frustumCulled={false} renderOrder={5}>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniform}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

export function Flame({ kind, clock }: { kind: Burn; clock: Clock }) {
  const light = useRef<THREE.PointLight>(null),
    glow = useRef<THREE.Sprite>(null);
  const core = useRef<THREE.Mesh>(null);
  const plume = useRef<THREE.Mesh>(null);
  const root = useRef<THREE.Group>(null);
  const material = useMemo(() => {
    const color = new THREE.Color(burnProfiles[kind][0]);
    const core = color.clone().lerp(new THREE.Color(1, 1, 1), 0.24);
    return createProceduralFlameMaterial({
      baseColor: [color.r, color.g, color.b],
      coreColor: [core.r, core.g, core.b],
      tipColor: [color.r, color.g, color.b],
      alphaScale: 0.78,
    });
  }, [kind]);
  React.useEffect(() => () => material.dispose(), [material]);
  const tex = useMemo(() => getSoftParticleTexture(128), []);
  useFrame(() => {
    const t = clock.current;
    const { color, light: power, active, spent } = burnState(kind, t);
    if (!light.current || !glow.current || !plume.current || !root.current) return;
    root.current.position.y =
      kind === 'magnesium' || kind === 'carbon' ? -0.4 + spent * 0.92 : kind === 'flash' ? 1.02 : -0.32;
    light.current.color.set(color);
    light.current.intensity = power * (kind === 'magnesium' ? 4 : 1.5);
    glow.current.material.color.set(color);
    glow.current.material.opacity = power * 0.88;
    glow.current.scale.setScalar((kind === 'magnesium' || kind === 'flash' ? 2.15 : 1.5) * Math.sqrt(power));
    const ribbon = kind === 'magnesium' || kind === 'carbon';
    plume.current.visible = !ribbon && kind !== 'graphite' && active > 0.005;
    const extent = kind === 'borate' || kind === 'sulfur' ? power : active;
    plume.current.scale.set(1.56, 1.45 * extent, 1.56);
    plume.current.position.y = extent * 0.11;
    if (core.current) {
      core.current.visible = ribbon && power > 0.008;
      core.current.scale.set(0.12 * power, 0.18 * power, 0.09 * power);
    }
    material.uniforms.uIntensity.value = power * 1.5;
    material.uniforms.uTime.value = t * 11;
  });
  return (
    <group ref={root}>
      <pointLight ref={light} distance={3} />
      <mesh ref={core} visible={false}>
        <sphereGeometry args={[1, 18, 14]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <sprite ref={glow} renderOrder={8}>
        <spriteMaterial map={tex} blending={THREE.AdditiveBlending} transparent depthWrite={false} />
      </sprite>
      <mesh ref={plume} material={material} renderOrder={7}>
        <primitive object={flameShape} attach="geometry" dispose={null} />
      </mesh>
    </group>
  );
}
