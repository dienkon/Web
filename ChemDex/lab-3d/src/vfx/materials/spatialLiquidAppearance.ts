import * as THREE from 'three';
import { LiquidAppearanceField } from '../../simulation/effects/LiquidAppearanceField';
import type { ParticleBounds } from '../../simulation/effects/particleBounds';
import { metersPerModelUnit } from '../../science/sceneUnits';
import { SUSPENSION_REFERENCE_PATH_M } from '../../science/opticalDepth';
import { SUSPENSION_RAY_GEOMETRY } from './suspensionRayGeometry';

export interface SpatialLiquidOpticalEffects {
  schlierenIntensity?: number;
  tyndallOpalescence?: number;
  copperComplexFilter?: number;
  reactionFrontWave?: number;
  reactionFrontColor?: string;
}

export function createSpatialLiquidAppearance(field: LiquidAppearanceField) {
  const texture = new THREE.DataTexture(field.pixels, field.size ** 2, field.size, THREE.RGBAFormat);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false; texture.needsUpdate = true;
  const opticalPixels = new Uint16Array(field.suspensionOptics.length);
  const opticalTexture = new THREE.DataTexture(opticalPixels, field.size ** 2, field.size, THREE.RGBAFormat, THREE.HalfFloatType);
  opticalTexture.minFilter = opticalTexture.magFilter = THREE.LinearFilter;
  opticalTexture.generateMipmaps = false; opticalTexture.needsUpdate = true;
  const uniforms = {
    uAppearanceAtlas: { value: texture },
    uAppearanceMin: { value: new THREE.Vector3() },
    uAppearanceSize: { value: new THREE.Vector3(2, 1, 2) },
    uAppearanceSuspension: { value: new THREE.Color('white') },
    uAppearanceWorldToLocal: { value: new THREE.Matrix4() },
    uAppearanceContour: { value: Array.from({ length: 32 }, () => new THREE.Vector2()) },
    uAppearanceContourCount: { value: 0 },
    uAppearanceSurface: { value: new THREE.Vector4(0, 1, 0, 1e6) },
    uAppearanceVortex: { value: new THREE.Vector4(1, 0, 0, 0) },
    uSuspensionAtlas: { value: opticalTexture },
    uHasSuspensionAtlas: { value: false },
    uHasVisibleSuspension: { value: false },
    uOpticalPathScale: { value: 1 },
    uAppearanceTime: { value: 0 },
    uSchlierenIntensity: { value: 0 },
    uTyndallScatter: { value: 0 },
    uCopperComplexFilter: { value: 0 },
    uReactionWaveProgress: { value: 0 },
    uReactionWaveColor: { value: new THREE.Color('#020617') },
    uIsUniformAppearance: { value: false },
    uUniformColor: { value: new THREE.Color('#ffffff') },
  };
  let revision = -1;
  let suspensionRevision = -1;
  let spatialVisible = false, fallbackVisible = false;
  let isUniformPixels = false;
  let contourProfile: ParticleBounds['vesselProfile'];
  let contourKey: string | undefined;
  return {
    uniforms,
    texture,
    opticalTexture,
    dispose() { texture.dispose(); opticalTexture.dispose(); },
    update(
      suspension: string,
      matrixWorld?: THREE.Matrix4,
      bounds?: ParticleBounds,
      time_s?: number,
      effects?: SpatialLiquidOpticalEffects,
    ) {
      if (typeof time_s === 'number' && Number.isFinite(time_s)) uniforms.uAppearanceTime.value = time_s;
      uniforms.uSchlierenIntensity.value = Math.max(0, Math.min(1, effects?.schlierenIntensity ?? 0));
      uniforms.uTyndallScatter.value = Math.max(0, Math.min(1, effects?.tyndallOpalescence ?? 0));
      uniforms.uCopperComplexFilter.value = effects?.copperComplexFilter ?? 0;
      uniforms.uReactionWaveProgress.value = Math.max(0, Math.min(1, effects?.reactionFrontWave ?? 0));
      if (effects?.reactionFrontColor) uniforms.uReactionWaveColor.value.set(effects.reactionFrontColor);
      uniforms.uAppearanceMin.value.set(-field.radius, field.baseY, -field.radius);
      uniforms.uAppearanceSize.value.set(2 * field.radius, field.depth, 2 * field.radius);
      uniforms.uAppearanceSuspension.value.set(suspension);
      uniforms.uHasSuspensionAtlas.value = field.usesSpatialSuspension;
      uniforms.uOpticalPathScale.value = metersPerModelUnit(bounds?.vesselProfile) / SUSPENSION_REFERENCE_PATH_M;
      if (suspensionRevision !== field.suspensionRevision) {
        spatialVisible = false;
        for (let i = 0; i < opticalPixels.length; i += 4) {
          const scale = Math.min(1, 65504 / Math.max(1, field.suspensionOptics[i + 3]));
          spatialVisible ||= field.suspensionOptics[i + 3] > 0;
          for (let c = 0; c < 4; c++) opticalPixels[i + c] = THREE.DataUtils.toHalfFloat(field.suspensionOptics[i + c] * scale);
        }
        opticalTexture.needsUpdate = true; suspensionRevision = field.suspensionRevision;
      }
      if (matrixWorld) uniforms.uAppearanceWorldToLocal.value.copy(matrixWorld).invert();
      const key = `${bounds?.vesselProfile?.type}:${field.radius}:${field.baseY}:${field.depth}`;
      if (key !== contourKey || contourProfile !== bounds?.vesselProfile) {
        const points = bounds?.vesselProfile?.contour ?? (bounds?.vesselProfile
          ? Array.from({ length: 32 }, (_, i) => {
            const y = field.baseY + field.depth * i / 31;
            return [bounds.vesselProfile!.r(y), y];
          }) : [[field.radius, field.baseY], [field.radius, field.baseY + field.depth]]);
        if (points.length > 32) throw new Error('Liquid optical contour exceeds 32 nodes');
        points.forEach(([r, y], i) => uniforms.uAppearanceContour.value[i].set(r, y));
        uniforms.uAppearanceContourCount.value = points.length;
        contourKey = key; contourProfile = bounds?.vesselProfile;
      }
      const plane = bounds?.surfacePlane, vortex = plane?.vortex;
      uniforms.uAppearanceSurface.value.set(plane?.normal[0] ?? 0, plane?.normal[1] ?? 1, plane?.normal[2] ?? 0,
        plane?.offset ?? bounds?.surfaceY ?? field.baseY + field.depth);
      uniforms.uAppearanceVortex.value.set((vortex?.coreRadius ?? 1) ** 2, vortex?.amplitude ?? 0, vortex?.offset ?? 0, vortex ? 1 : 0);
      if (revision !== field.revision) {
        texture.needsUpdate = true; revision = field.revision;
        fallbackVisible = false;
        const px = field.pixels;
        const r0 = px[0] ?? 255, g0 = px[1] ?? 255, b0 = px[2] ?? 255;
        isUniformPixels = px.length >= 4;
        for (let i = 0; i < px.length; i += 4) {
          if (px[i + 3] > 0) fallbackVisible = true;
          if (isUniformPixels && (
            Math.abs(px[i] - r0) > 2 ||
            Math.abs(px[i + 1] - g0) > 2 ||
            Math.abs(px[i + 2] - b0) > 2
          )) {
            isUniformPixels = false;
          }
        }
        if (isUniformPixels) {
          uniforms.uUniformColor.value.setRGB(r0 / 255, g0 / 255, b0 / 255);
        }
      }
      uniforms.uHasVisibleSuspension.value = field.usesSpatialSuspension ? spatialVisible : fallbackVisible;
      uniforms.uIsUniformAppearance.value =
        isUniformPixels &&
        uniforms.uSchlierenIntensity.value <= 0.01 &&
        uniforms.uReactionWaveProgress.value <= 0.01;
    },
  };
}

export function shadeSpatialLiquid(shader: THREE.WebGLProgramParametersWithUniforms,
  uniforms: ReturnType<typeof createSpatialLiquidAppearance>['uniforms'], position: string, surface: boolean) {
  Object.assign(shader.uniforms, uniforms);
  shader.fragmentShader = `
    uniform sampler2D uAppearanceAtlas, uSuspensionAtlas;
    uniform bool uHasSuspensionAtlas, uHasVisibleSuspension, uIsUniformAppearance;
    uniform float uOpticalPathScale, uAppearanceTime;
    uniform float uCopperComplexFilter, uSchlierenIntensity, uTyndallScatter, uReactionWaveProgress;
    uniform vec3 uReactionWaveColor, uUniformColor;
    uniform vec3 uAppearanceMin, uAppearanceSize, uAppearanceSuspension;
    uniform mat4 uAppearanceWorldToLocal;
    uniform vec2 uAppearanceContour[32];
    uniform int uAppearanceContourCount;
    uniform vec4 uAppearanceSurface, uAppearanceVortex;
    vec4 sampleAppearanceAtlas(sampler2D atlas, vec3 p) {
      vec3 g = clamp((p - uAppearanceMin) / uAppearanceSize, 0.0, 1.0) * 11.0;
      float z = floor(g.z);
      vec2 a = vec2((g.x + z * 12.0 + 0.5) / 144.0, (g.y + 0.5) / 12.0);
      vec2 b = vec2((g.x + min(11.0, z + 1.0) * 12.0 + 0.5) / 144.0, a.y);
      return mix(texture2D(atlas, a), texture2D(atlas, b), fract(g.z));
    }
    vec4 sampleLiquidAppearance(vec3 p) { return sampleAppearanceAtlas(uAppearanceAtlas, p); }
    ${SUSPENSION_RAY_GEOMETRY}
    vec3 liquidFluidCurl(vec3 q, float t) {
      vec3 s = (q - uAppearanceMin) / max(vec3(0.0001), uAppearanceSize) * 6.2831853;
      float cx = sin(s.y * 1.7 + t * 0.85) * cos(s.z * 1.4 - t * 0.55);
      float cy = sin(s.z * 1.6 - t * 0.7) * cos(s.x * 1.5 + t * 0.6);
      float cz = sin(s.x * 1.7 + t * 0.8) * cos(s.y * 1.5 - t * 0.5);
      return vec3(cx, cy * 0.65, cz);
    }
    float schlierenFilament(vec3 q, float t) {
      vec3 normQ = (q - uAppearanceMin) / max(vec3(0.0001), uAppearanceSize);
      float plume = sin(normQ.x * 22.0 + sin(normQ.y * 14.0 - t * 2.6) * 1.8)
                  * cos(normQ.z * 20.0 + cos(normQ.y * 12.0 - t * 2.2) * 1.6);
      return plume;
    }
    // Treat the appearance tint as an illustrative diameter-path measurement.
    // A shallow layer should transmit more light than a full-width column.
    float pathAbsorption(float tint, float span) {
      float path = span / max(0.001, max(uAppearanceSize.x, uAppearanceSize.z));
      float referenceTransmission = 1.0 - clamp(tint, 0.0, 0.98);
      return 1.0 - pow(referenceTransmission, max(0.0, path));
    }
    vec4 integrateLiquidColor(vec3 p, vec3 ray, float enter, float leave) {
      float span = leave - enter;
      if (span <= 0.00001) return sampleLiquidAppearance(p);
      // O(1) uniform-solution fast path: skips 6-step raymarch + 12-24 atlas fetches
      // when liquid is well-mixed without schlieren or an active reaction wavefront.
      if (uIsUniformAppearance) {
        vec3 avgColor = uUniformColor;
        if (uTyndallScatter > 0.01) {
          avgColor = mix(avgColor, clamp(avgColor * 0.84 + vec3(0.74, 0.88, 0.99) * 0.28, 0.0, 1.0), uTyndallScatter * 0.36);
        }
        float chroma = max(avgColor.r, max(avgColor.g, avgColor.b)) - min(avgColor.r, min(avgColor.g, avgColor.b));
        float absorb = max(chroma, 1.0 - max(avgColor.r, max(avgColor.g, avgColor.b)));
        return vec4(avgColor, pathAbsorption(absorb, span));
      }
      float ds = span / 6.0;
      vec3 accumColor = vec3(0.0);
      float accumWeight = 0.0;
      float maxAbsorb = 0.0;
      float schlierenAccum = 0.0;
      vec3 prevSample = sampleLiquidAppearance(p).rgb;
      vec3 boxCenter = uAppearanceMin + uAppearanceSize * vec3(0.5, 0.45, 0.5);
      float maxRad = max(0.001, length(uAppearanceSize) * 0.55);
      for (int i = 0; i < 6; i++) {
        vec3 q = p + ray * (enter + (float(i) + 0.5) * ds);
        vec3 baseCol = sampleLiquidAppearance(q).rgb;
        float grad = length(baseCol - prevSample);
        float warpAmp = 0.062 * clamp(grad * 5.2 + uSchlierenIntensity * 0.78, 0.0, 1.0);
        vec3 col = warpAmp > 0.002
          ? sampleLiquidAppearance(q + liquidFluidCurl(q, uAppearanceTime) * uAppearanceSize * warpAmp).rgb
          : baseCol;
        prevSample = baseCol;

        // Spatial 3D clock / autocatalytic wavefront sweep
        if (uReactionWaveProgress > 0.01 && uReactionWaveProgress < 0.99) {
          float normDist = length(q - boxCenter) / maxRad;
          float swirlPerturb = 0.095 * sin(q.x * 18.0 + uAppearanceTime * 2.2) * cos(q.z * 18.0 - uAppearanceTime * 1.4);
          float frontMask = 1.0 - smoothstep(uReactionWaveProgress - 0.13, uReactionWaveProgress + 0.09, normDist + swirlPerturb);
          col = mix(col, uReactionWaveColor, frontMask * 0.82);
        }

        if (uSchlierenIntensity > 0.01) {
          schlierenAccum += schlierenFilament(q, uAppearanceTime);
        }

        float chroma = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
        float absorb = max(chroma, 1.0 - max(col.r, max(col.g, col.b)));
        float w = 0.15 + absorb * 2.4;
        accumColor += col * w;
        accumWeight += w;
        maxAbsorb = max(maxAbsorb, absorb);
      }
      vec3 avgColor = accumColor / max(0.0001, accumWeight);
      if (uSchlierenIntensity > 0.01) {
        float shimmer = (schlierenAccum / 6.0) * uSchlierenIntensity * 0.105;
        avgColor = clamp(avgColor + vec3(shimmer * 0.88, shimmer * 0.96, shimmer * 1.12), 0.0, 1.0);
      }
      if (uTyndallScatter > 0.01) {
        avgColor = mix(avgColor, clamp(avgColor * 0.84 + vec3(0.74, 0.88, 0.99) * 0.28, 0.0, 1.0), uTyndallScatter * 0.36);
      }
      float effAbsorb = pathAbsorption(maxAbsorb, span);
      return vec4(avgColor, effAbsorb);
    }
    vec3 _appRay;
    float _appEnter, _appLeave;
    void computeAppearanceRay(vec3 p) {
      vec3 eye = (uAppearanceWorldToLocal * vec4(cameraPosition, 1.0)).xyz;
      vec3 cameraForward = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
      _appRay = isOrthographic ? normalize(mat3(uAppearanceWorldToLocal) * cameraForward) : normalize(p - eye);
      vec3 safeRay = mix(mix(vec3(-0.00001), vec3(0.00001), step(vec3(0.0), _appRay)), _appRay, step(vec3(0.00001), abs(_appRay)));
      vec3 a = (uAppearanceMin - p) / safeRay;
      vec3 b = (uAppearanceMin + uAppearanceSize - p) / safeRay;
      vec3 nearBox = min(a, b), farBox = max(a, b);
      _appEnter = max(0.0, max(nearBox.x, max(nearBox.y, nearBox.z)));
      _appLeave = min(farBox.x, min(farBox.y, farBox.z));
    }
    vec4 suspendedOptics(vec3 p) {
      if (!uHasVisibleSuspension || _appLeave <= _appEnter) return vec4(0.0);
      return integrateVesselSuspension(p, _appRay, _appEnter, _appLeave);
    }
    vec4 volumetricLiquidColor(vec3 p) {
      if (_appLeave <= _appEnter) return uIsUniformAppearance ? vec4(uUniformColor, 0.0) : sampleLiquidAppearance(p);
      return integrateLiquidColor(p, _appRay, _appEnter, _appLeave);
    }
  ` + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    computeAppearanceRay(${position});
    vec4 localAppearance = volumetricLiquidColor(${position});
    vec4 suspension = suspendedOptics(${position});
    float absorption = localAppearance.a;
    localAppearance.a = suspension.a;
    // The free surface is blended over the liquid shell and glass base.
    // Keep a low normal-incidence floor so submerged solids remain visible.
    float clearAlpha = ${surface ? '0.085' : '0.055'} + absorption * 0.72;
    float localAlpha = mix(clearAlpha, 0.96, localAppearance.a);
    // Scattered light traverses some of the remaining blue solution. Estimate
    // a half path in linear RGB. Only the particulate contribution is filtered.
    if (uCopperComplexFilter > 0.0 && suspension.a > 0.0) {
      suspension.rgb *= mix(vec3(1.0), sqrt(max(vec3(0.003), localAppearance.rgb)), uCopperComplexFilter);
    }
    diffuseColor.rgb = mix(localAppearance.rgb, suspension.rgb, 0.96 * localAppearance.a / max(0.001, localAlpha));
    diffuseColor.a = localAlpha;
  `);
}
