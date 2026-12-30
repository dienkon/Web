import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useQualityStore } from '../quality';
import { useAppStore } from '../../store/useAppStore';
import { sampleFlameEmission } from '../../engine/flameEmission';
import { sampleBurnerReactionEnvelope } from '../../engine/burnerFlameReactions';
import { ALCOHOL_FLAME } from '../../science/flameGeometry';
import { simulationFrameDt } from '../../core/clock';
import { getSoftParticleTexture } from '../textures';
import { NOOP_RAYCAST } from '../../utils/raycast';

interface ProceduralFlameProps {
  burnerId: string;
  intensity?: number; // 1 to 5
  position?: [number, number, number];
  scale?: number;
}

const FlameVertexShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const FlameFragmentShader = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform vec3 uFlameColor;
uniform vec3 uSecondaryColor;
uniform float uColorOverride;
uniform float uTurbulence;
uniform float uFlareBoost;
uniform float uCobaltFilter;
uniform float uCobaltMask;
varying vec2 vUv;
varying vec3 vWorldPos;

// Fast analytical 3-octave domain-warped turbulence matching fbm [0..1] range
// without ANGLE/D3D11 3D simplex shader compile overhead
float fastFlameFbm(vec3 p) {
  float a = sin(p.x * 1.45 + p.y * 1.2 + cos(p.z * 1.7 + p.y * 0.85));
  float b = cos(p.x * 2.85 - p.y * 2.4 + sin(p.z * 2.3 + a * 0.9));
  float c = sin(p.x * 5.2 + p.y * 4.7 - p.z * 3.1 + b * 0.75);
  return 0.5 + 0.28 * a + 0.15 * b + 0.07 * c;
}

void main() {
  float h = vUv.y; // 0 (base) to 1 (flame tip)
  vec2 p = vUv - vec2(0.5, 0.0);

  // Animate multi-octave turbulence along vertical flame axis
  float speed = 2.6 * uTurbulence;
  float n1 = fastFlameFbm(vec3(p.x * 4.5, h * 3.2 - uTime * speed, uTime * 0.45));
  float n2 = fastFlameFbm(vec3(p.x * 8.5, h * 5.8 - uTime * (speed * 1.35), uTime * 0.9 + 3.1));
  float n = mix(n1, n2, 0.28);

  float widthBoost = mix(1.0, 1.38, clamp((uFlareBoost - 1.0) / 1.4, 0.0, 1.0));
  float width = mix(0.28, 0.015, pow(h, 0.72)) * (0.75 + 0.35 * uIntensity) * widthBoost;

  float sway = (n - 0.5) * (0.28 + 0.14 * (uTurbulence - 1.0)) * h;
  float d = abs(p.x + sway) / max(0.001, width);
  float tipMask = 1.0 - smoothstep(0.48, 1.0, h + (n - 0.5) * 0.28);
  float body = (1.0 - smoothstep(0.0, 1.0, d)) * tipMask;

  // Inner reduction cone (clean blue base)
  float innerCone = (1.0 - smoothstep(0.0, 0.45, d)) * (1.0 - smoothstep(0.05, 0.38, h));

  // Real laboratory alcohol flame: clean blue base, bright core, warm plume tip
  vec3 defaultCol = mix(vec3(0.20, 0.56, 1.0), vec3(1.0, 0.88, 0.38), smoothstep(0.05, 0.42, h));
  defaultCol = mix(defaultCol, vec3(1.0, 0.42, 0.08), smoothstep(0.55, 0.95, h));

  // Rich dual-tone atomic / combustion reaction mantle
  vec3 emissionCol = mix(vec3(0.18, 0.48, 0.98), uFlameColor, smoothstep(0.06, 0.32, h));
  emissionCol = mix(emissionCol, mix(uFlameColor, uSecondaryColor, 0.32), smoothstep(0.42, 0.86, h));
  vec3 col = mix(defaultCol, emissionCol, uColorOverride);

  // Subtle blue ethanol inner cone near wick unless overwhelmed by intense flare
  col = mix(col, vec3(0.24, 0.64, 1.0), innerCone * (0.55 - 0.35 * clamp(uFlareBoost - 1.0, 0.0, 1.0)));

  // Authentic Cobalt Glass optical filter:
  // Absorbs 589 nm Na yellow glare strongly while transmitting K lilac & deep blue-violet
  if (uCobaltFilter > 0.01) {
    vec3 cobaltDefault = vec3(col.r * 0.38, col.g * 0.24, col.b * 1.48);
    // Masked sodium: heavy 589nm yellow attenuation leaving dim bluish wick glow
    vec3 cobaltMasked = vec3(col.r * 0.08, col.g * 0.09, max(col.b * 1.2, 0.22));
    // Enhanced potassium: crisp violet-magenta transmission
    vec3 cobaltEnhanced = vec3(min(1.3, col.r * 1.05 + 0.15), col.g * 0.42, min(1.6, col.b * 1.5 + 0.25));
    vec3 filtered = uCobaltMask < -0.5 ? cobaltMasked : (uCobaltMask > 0.5 ? cobaltEnhanced : cobaltDefault);
    col = mix(col, filtered, uCobaltFilter);
  }

  // High intensity core glow for bloom capture
  float coreGlow = (1.0 - smoothstep(0.0, 0.58, d)) * (1.0 - h * 0.45);
  float brightnessBoost = 1.4 + 2.5 * coreGlow + max(0.0, uFlareBoost - 1.0) * 1.35;
  // The three intersecting sheets must retain the emission hue over a light bench.
  vec3 finalColor = col * mix(brightnessBoost, 1.0 + 0.24 * coreGlow, uColorOverride);
  float alpha = body * 0.93;

  gl_FragColor = vec4(finalColor, alpha);
  #include <colorspace_fragment>
}
`;

// Zero-FBO refractive shimmer shader for convective heat haze above the flame.
// Replaces drei MeshTransmissionMaterial (which re-renders the entire 3D scene
// into a separate FBO every frame per lit burner).
const HeatHazeFragmentShader = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
varying vec2 vUv;

void main() {
  vec2 p = vUv - vec2(0.5, 0.5);
  float radial = 1.0 - smoothstep(0.08, 0.48, length(vec2(p.x * 1.45, p.y)));
  float vert = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
  float wave1 = sin(vUv.y * 22.0 - uTime * 9.5 + sin(vUv.x * 14.0 + uTime * 3.1) * 1.4);
  float wave2 = cos(vUv.y * 34.0 - uTime * 13.0 - vUv.x * 18.0);
  float shimmer = 0.5 + 0.35 * wave1 + 0.15 * wave2;
  float alpha = radial * vert * (0.045 + 0.04 * shimmer) * clamp(uIntensity * 0.35, 0.4, 1.35);
  vec3 tint = mix(vec3(0.95, 0.97, 1.0), vec3(1.0, 0.93, 0.82), shimmer * 0.6);
  gl_FragColor = vec4(tint, alpha);
}
`;

export const ProceduralFlame = React.memo(function ProceduralFlame({
  burnerId,
  intensity = 3,
  position = [0, 0, 0],
  scale = 1.0,
}: ProceduralFlameProps) {
  const groupRef = useRef<THREE.Group>(null);
  const flamePivotRef = useRef<THREE.Group>(null);
  const meshRef1 = useRef<THREE.Mesh>(null);
  const meshRef2 = useRef<THREE.Mesh>(null);
  const meshRef3 = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const hazeRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const effectiveTier = useQualityStore(s => s.effectiveTier);

  const targetPrimaryRef = useRef(new THREE.Color('#fb923c'));
  const targetSecondaryRef = useRef(new THREE.Color('#fde047'));
  const defaultLightColor = useMemo(() => new THREE.Color('#fb923c'), []);
  const cobaltLightColor = useMemo(() => new THREE.Color('#4f46e5'), []);
  const worldPosScratch = useMemo(() => new THREE.Vector3(), []);
  const pausedEmissionMixRef = useRef(0);
  const smoothFlareRef = useRef(1.0);

  const haloTexture = useMemo(() => getSoftParticleTexture(64), []);
  const haloMaterial = useMemo(() => new THREE.MeshBasicMaterial({
    map: haloTexture,
    color: '#fb923c',
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }), [haloTexture]);

  // Shader uniforms
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uIntensity: { value: intensity },
    uFlameColor: { value: new THREE.Color('#fb923c') },
    uSecondaryColor: { value: new THREE.Color('#fde047') },
    uColorOverride: { value: 0.0 },
    uTurbulence: { value: 1.0 },
    uFlareBoost: { value: 1.0 },
    uCobaltFilter: { value: 0.0 },
    uCobaltMask: { value: 0.0 },
  }), []);

  const flameMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: FlameVertexShader,
      fragmentShader: FlameFragmentShader,
      uniforms,
      transparent: true,
      blending: THREE.NormalBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
  }, [uniforms]);

  const hazeMaterial = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: FlameVertexShader,
    fragmentShader: HeatHazeFragmentShader,
    uniforms: {
      uTime: uniforms.uTime,
      uIntensity: uniforms.uIntensity,
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }), [uniforms]);

  // Pre-allocated cross plane geometry
  const planeGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(ALCOHOL_FLAME.radius * 2, ALCOHOL_FLAME.height, 12, 16);
    geom.translate(0, ALCOHOL_FLAME.height / 2, 0);
    return geom;
  }, []);

  useEffect(() => () => {
    flameMaterial.dispose();
    hazeMaterial.dispose();
    planeGeom.dispose();
    haloMaterial.dispose();
  }, [flameMaterial, hazeMaterial, planeGeom, haloMaterial]);

  useFrame((state, delta) => {
    const live = useAppStore.getState();
    const burner = live.burners[burnerId];
    const emission = burner?.flameEmission;
    const reaction = burner?.activeReaction;
    const dt = simulationFrameDt(delta, live);
    const t = flameMaterial.uniforms.uTime.value + dt;
    flameMaterial.uniforms.uTime.value = t;
    flameMaterial.uniforms.uIntensity.value = intensity;

    // Sample flame emission (legacy + flame test) and rich active burner reaction
    const emissionMix = live.isSimulationPaused && emission?.elapsed_s === undefined
      ? pausedEmissionMixRef.current
      : sampleFlameEmission(emission, performance.now());
    pausedEmissionMixRef.current = emissionMix;

    const reactionMix = sampleBurnerReactionEnvelope(reaction);
    const overrideMix = Math.max(emissionMix, reactionMix);
    flameMaterial.uniforms.uColorOverride.value = overrideMix;

    // Resolve target colors, flare boost, and turbulence
    let desiredFlare = 1.0;
    let desiredTurbulence = 1.0 + (intensity - 3) * 0.08;
    let cobaltMask = 0.0;

    if (reaction && reactionMix > 0.001) {
      targetPrimaryRef.current.set(reaction.primaryColor);
      targetSecondaryRef.current.set(reaction.secondaryColor);
      desiredFlare = THREE.MathUtils.lerp(1.0, reaction.flareBoost, reactionMix);
      desiredTurbulence = THREE.MathUtils.lerp(desiredTurbulence, reaction.turbulence, reactionMix);
      if (reaction.cobaltBehavior === 'masked') cobaltMask = -1.0;
      else if (reaction.cobaltBehavior === 'enhanced') cobaltMask = 1.0;
    } else if (emission && emissionMix > 0.001) {
      targetPrimaryRef.current.set(emission.color);
      targetSecondaryRef.current.set(emission.color).offsetHSL(0, 0, 0.12);
      if (emission.element === 'Na') cobaltMask = -1.0;
      else if (emission.element === 'K') cobaltMask = 1.0;
    }

    if (overrideMix > 0.001) {
      flameMaterial.uniforms.uFlameColor.value.copy(targetPrimaryRef.current);
      flameMaterial.uniforms.uSecondaryColor.value.copy(targetSecondaryRef.current);
    }

    const smoothRate = 1 - Math.exp(-Math.max(0.001, delta) * 7.5);
    smoothFlareRef.current = THREE.MathUtils.lerp(smoothFlareRef.current, desiredFlare, smoothRate);
    flameMaterial.uniforms.uFlareBoost.value = smoothFlareRef.current;
    flameMaterial.uniforms.uTurbulence.value = desiredTurbulence;
    flameMaterial.uniforms.uCobaltFilter.value = live.cobaltGlassActive ? 1.0 : 0.0;
    flameMaterial.uniforms.uCobaltMask.value = cobaltMask;

    // Physically stretch flame geometry vertically & radially during flare surges or steam dips
    if (flamePivotRef.current) {
      const sy = smoothFlareRef.current * (0.86 + intensity * 0.07 + emissionMix * .75);
      const sxz = 0.85 + emissionMix * .42 + (smoothFlareRef.current - 1.0) * 0.45 + intensity * 0.04;
      flamePivotRef.current.scale.set(Math.max(0.55, sxz), Math.max(0.5, sy), Math.max(0.55, sxz));
    }

    // Dynamic ambient illumination from flame
    const flicker = Math.sin(t * 14) * 0.16 + Math.cos(t * 23) * 0.11;
    if (lightRef.current) {
      const flareLightScale = 1.0 + Math.max(0, smoothFlareRef.current - 1.0) * 1.45;
      const cobaltAtten = live.cobaltGlassActive && cobaltMask < -0.5 ? 0.35 : 1.0;
      lightRef.current.intensity = (2.35 + flicker) * (intensity / 3) * (1.0 + overrideMix * 0.45) * flareLightScale * cobaltAtten;
      lightRef.current.color.copy(defaultLightColor).lerp(targetPrimaryRef.current, overrideMix);
      if (live.cobaltGlassActive) {
        lightRef.current.color.lerp(cobaltLightColor, cobaltMask < -0.5 ? 0.72 : 0.25);
      }
      lightRef.current.distance = 4.8 + Math.max(0, smoothFlareRef.current - 1.0) * 3.5;
    }

    // Volumetric soft bloom halo behind the flame
    if (haloRef.current) {
      haloMaterial.color.copy(defaultLightColor).lerp(targetPrimaryRef.current, overrideMix);
      if (live.cobaltGlassActive && cobaltMask < -0.5) {
        haloMaterial.color.set('#3b82f6');
      }
      const haloScale = (0.72 + intensity * 0.08) * (0.9 + (smoothFlareRef.current - 1.0) * 0.85) + flicker * 0.06;
      haloRef.current.scale.set(haloScale, haloScale * 1.25, 1);
      haloMaterial.opacity = Math.min(0.65, (0.2 + overrideMix * 0.18 + Math.max(0, smoothFlareRef.current - 1.0) * 0.22) * (live.cobaltGlassActive && cobaltMask < -0.5 ? 0.4 : 1.0));
      haloRef.current.quaternion.copy(state.camera.quaternion);
    }

    // True world-space cylindrical yaw so the 3-plane radial star and heat haze face the camera cleanly
    let yaw = state.camera.rotation.y;
    if (groupRef.current) {
      groupRef.current.getWorldPosition(worldPosScratch);
      yaw = Math.atan2(state.camera.position.x - worldPosScratch.x, state.camera.position.z - worldPosScratch.z);
    }
    if (meshRef1.current && meshRef2.current && meshRef3.current) {
      meshRef1.current.rotation.y = yaw;
      meshRef2.current.rotation.y = yaw + Math.PI / 3;
      meshRef3.current.rotation.y = yaw + (2 * Math.PI) / 3;
    }
    if (hazeRef.current) {
      hazeRef.current.rotation.y = yaw;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      <group ref={flamePivotRef}>
        {/* Volumetric 3-Plane Radial Star Procedural Flame (0°, 60°, 120°) */}
        <mesh ref={meshRef1} geometry={planeGeom} material={flameMaterial} raycast={NOOP_RAYCAST} dispose={null} />
        <mesh ref={meshRef2} geometry={planeGeom} material={flameMaterial} raycast={NOOP_RAYCAST} dispose={null} />
        <mesh ref={meshRef3} geometry={planeGeom} material={flameMaterial} raycast={NOOP_RAYCAST} dispose={null} />

        {/* Radiant Bloom Halo Sprite */}
        <mesh ref={haloRef} position={[0, 0.36, 0]} material={haloMaterial} raycast={NOOP_RAYCAST} renderOrder={8}>
          <planeGeometry args={[0.95, 0.95]} />
        </mesh>
      </group>

      {/* Illuminating Flame Point Light */}
      <pointLight
        ref={lightRef}
        position={[0, 0.38, 0]}
        color="#fb923c"
        intensity={2.4 * (intensity / 3)}
        distance={5.0}
        decay={2}
        castShadow={false}
      />

      {/* Lightweight Zero-FBO Camera-Facing Heat-Haze Shimmer above flame */}
      {(effectiveTier === 'high' || effectiveTier === 'ultra') && (
        <mesh
          ref={hazeRef}
          name={`burner-heat-haze:${burnerId}`}
          position={[0, 0.88, 0]}
          material={hazeMaterial}
          raycast={NOOP_RAYCAST}
          renderOrder={9}
        >
          <planeGeometry args={[0.38 * scale, 0.48]} />
        </mesh>
      )}
    </group>
  );
});
