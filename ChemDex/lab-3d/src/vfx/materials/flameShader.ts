import * as THREE from 'three';

export interface ProceduralFlamePalette {
  baseColor?: [number, number, number];
  coreColor?: [number, number, number];
  tipColor?: [number, number, number];
  alphaScale?: number;
}

export function createProceduralFlameMaterial(palette?: ProceduralFlamePalette): THREE.ShaderMaterial {
  const base = palette?.baseColor ?? [0.12, 0.35, 0.75];
  const core = palette?.coreColor ?? [0.35, 0.58, 0.9];
  const tip = palette?.tipColor ?? [0.5, 0.65, 0.9];
  const alphaScale = palette?.alphaScale ?? 0.22;
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uBaseColor: { value: new THREE.Vector3(...base) },
      uCoreColor: { value: new THREE.Vector3(...core) },
      uTipColor: { value: new THREE.Vector3(...tip) },
      uAlphaScale: { value: alphaScale },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec3 vPosition;
      varying vec2 vUv;
      varying float vNoise;

      float fastFlameNoise(vec3 p) {
        float w1 = sin(p.x * 1.15 + p.y * 0.95 + cos(p.z * 1.3 + p.y * 0.6));
        float w2 = cos(p.z * 1.45 - p.y * 1.25 + sin(p.x * 1.1 - p.y * 0.8));
        float w3 = sin((p.x + p.z) * 1.9 + p.y * 1.7);
        return (w1 * 0.5 + w2 * 0.35 + w3 * 0.15);
      }

      void main() {
        vUv = uv;
        vPosition = position;

        // Displace vertices with fast analytical ascending flame turbulence
        float heightFactor = clamp((position.y + 0.2) / 0.8, 0.0, 1.0);
        vec3 noiseCoord = vec3(position.x * 5.0, position.y * 4.0 - uTime * 7.5, position.z * 5.0);
        float n = fastFlameNoise(noiseCoord);
        vNoise = n;

        vec3 transformed = position;
        float hPow = pow(heightFactor, 1.5);
        float wobble = n * hPow * 0.14 * uIntensity;
        transformed.x += wobble;
        transformed.z += fastFlameNoise(noiseCoord + vec3(12.5, 7.3, 4.1)) * hPow * 0.12 * uIntensity;

        // Natural tapering elongation towards tip
        transformed.y += n * 0.05 * heightFactor;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uBaseColor;
      uniform vec3 uCoreColor;
      uniform vec3 uTipColor;
      uniform float uAlphaScale;
      varying vec3 vPosition;
      varying vec2 vUv;
      varying float vNoise;

      void main() {
        // Height parameter normalized from base (0.0) to flame tip (1.0)
        float h = clamp((vPosition.y + 0.15) / 0.65, 0.0, 1.0);

        vec3 color;
        if (h < 0.25) {
          float t = h / 0.25;
          color = mix(uBaseColor, uCoreColor, t);
        } else {
          float t = (h - 0.25) / 0.75;
          color = mix(uCoreColor, uTipColor, t);
        }

        // Core brightness boost
        color += vec3(0.04, 0.04, 0.06) * (1.0 - h);

        // Alpha falloff towards the edges and tip
        float edgeDist = length(vPosition.xz) * 6.5;
        float alpha = clamp(1.0 - edgeDist + vNoise * 0.35, 0.0, 1.0);
        alpha *= (1.0 - pow(h, 2.5));

        gl_FragColor = vec4(color * uIntensity, alpha * uAlphaScale);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
