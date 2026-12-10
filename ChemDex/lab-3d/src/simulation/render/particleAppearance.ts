import * as THREE from 'three';
import type { PhysicalBubble, PhysicalPrecipitateParticle, PrecipitateProfile } from '../core/SimulationTypes';
import { pointPlaneDepth } from '../effects/liquidParticleFrame';
import type { ParticleBounds } from '../effects/particleBounds';

const opacity = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

/** The simulation owns burst drainage and the gas envelope. Rendering only
 * uploads its opacity; there is no second lifetime or visual source of gas. */
export function bubbleOpacity(bubble: Pick<PhysicalBubble, 'opacity'>) {
  return opacity(bubble.opacity);
}

export function precipitateOpacity(particle: Pick<PhysicalPrecipitateParticle, 'opacity'>, profile: PrecipitateProfile) {
  return opacity(particle.opacity) * (profile.morphology === 'gel_like' ? 0.68 : 1);
}

/** Representative flocs below a cloudy surface fade with optical depth rather
 * than being composited on top of the water as a floating gravel layer. */
export function immersedPrecipitateOpacity(particle: PhysicalPrecipitateParticle, profile: PrecipitateProfile, bounds?: ParticleBounds, haze = 0) {
  const depth = bounds ? Math.max(0, pointPlaneDepth(particle, bounds.surfaceY, bounds.surfacePlane))
    / Math.max(0.02, bounds.surfaceY - bounds.liquidBottomY) : 0;
  return precipitateOpacity(particle, profile) * Math.exp(-depth * Math.max(0, haze) * 4);
}

export interface ParticleOpticalShaderOptions {
  glintIntensity?: number;
  tyndallFactor?: number;
}

/** One attribute is shared by all instanced optical packets. Keep Three's
 * standard lighting, fog, tone mapping and output color transform, while
 * optionally adding physical crystal-facet glints (PbI2) and Tyndall rim scatter (colloids). */
export function withParticleOpacity<T extends THREE.Material>(
  material: T,
  optics?: ParticleOpticalShaderOptions,
): T {
  const original = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  const glint = Math.max(0, optics?.glintIntensity ?? 0);
  const tyndall = Math.max(0, optics?.tyndallFactor ?? 0);
  const hasExtraOptics = glint > 1e-4 || tyndall > 1e-4;

  material.onBeforeCompile = (shader, renderer) => {
    original(shader, renderer);
    if (hasExtraOptics) {
      shader.uniforms.uGlintIntensity = { value: glint };
      shader.uniforms.uTyndallFactor = { value: tyndall };
    }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aParticleOpacity;\nvarying float vParticleOpacity;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvParticleOpacity = aParticleOpacity;'
      );

    let frag = shader.fragmentShader
      .replace(
        '#include <common>',
        hasExtraOptics
          ? '#include <common>\nvarying float vParticleOpacity;\nuniform float uGlintIntensity;\nuniform float uTyndallFactor;'
          : '#include <common>\nvarying float vParticleOpacity;'
      )
      .replace(
        '#include <alphamap_fragment>',
        '#include <alphamap_fragment>\ndiffuseColor.a *= clamp(vParticleOpacity, 0.0, 1.0);'
      );

    if (hasExtraOptics) {
      frag = frag.replace(
        '#include <tonemapping_fragment>',
        `#ifdef USE_ENVMAP
          vec3 viewDirOpt = normalize(vViewPosition);
        #else
          vec3 viewDirOpt = vec3(0.0, 0.0, 1.0);
        #endif
        #ifdef FLAT_SHADED
          vec3 optNormal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        #else
          vec3 optNormal = normalize(vNormal);
        #endif
        float facetAlign = abs(dot(optNormal, viewDirOpt));
        float glintFlash = uGlintIntensity * pow(facetAlign, 28.0) * 1.35;
        float tyndallRim = uTyndallFactor * pow(clamp(1.0 - facetAlign, 0.0, 1.0), 2.1) * 0.28;
        gl_FragColor.rgb += gl_FragColor.rgb * glintFlash + vec3(0.74, 0.88, 1.0) * tyndallRim;
        #include <tonemapping_fragment>`
      );
    }
    shader.fragmentShader = frag;
  };
  material.customProgramCacheKey = () =>
    hasExtraOptics
      ? `${key}:packet-opacity-v2:${glint.toFixed(2)}:${tyndall.toFixed(2)}`
      : `${key}:packet-opacity-v1`;
  return material;
}

/** Optical finish follows the species profile. Dielectric crystals can glint
 * without being colored as metal or emitting their own light. */
export function precipitateFinish(profile: PrecipitateProfile) {
  const crystalline = profile.morphology === 'crystalline';
  const habit = profile.visualHabit;
  const clearcoat = crystalline
    ? (habit === 'crystal_plate' ? 0.88 : 0.65)
    : profile.morphology === 'gel_like'
      ? 0.2
      : habit === 'curd'
        ? 0.12
        : 0;
  return {
    roughness: profile.roughness,
    metalness: profile.metalness ?? 0,
    specularIntensity: profile.specularReflectivity,
    clearcoat,
    clearcoatRoughness: crystalline ? (habit === 'crystal_plate' ? 0.06 : 0.1) : 0.3,
  };
}
