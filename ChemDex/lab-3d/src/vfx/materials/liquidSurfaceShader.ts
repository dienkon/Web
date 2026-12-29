import { MAX_SURFACE_RIPPLES } from './surfaceRipples';

/** Optical displacement only. Height and normal share exactly the same
 * bounded surface, so reflections follow waves and thin films stay bounded. */
export const LIQUID_SURFACE_GLSL = `
float liquidSurfaceHeight(vec2 point) {
  float r = clamp(length(point), 0.0, 1.0);
  float height = pow(r, 5.0) * 0.024;
  if (uSloshSpeed > 0.001) {
    height += sin(r * 26.0 - uTime * 15.0) * (1.0 - r) * min(0.045, uSloshSpeed * 0.1);
    // A dot product remains defined at the centre (unlike atan(0, 0)).
    height += dot(point, vec2(cos(uSloshAngle), sin(uSloshAngle))) * min(0.05, uSloshSpeed * 0.12);
  }
  if (uPourAgitation > 0.01) {
    height += sin(r * 32.0 - uTime * 18.0) * (1.0 - r) * uPourAgitation * 0.035;
  }
  if (uBoilingIntensity > 0.05) {
    vec2 bp = point * 8.0;
    float t = uTime * 6.0;
    float boilWave = (
      sin(bp.x * 1.35 + bp.y * 0.75 + t * 1.25) * 0.45 +
      cos(bp.x * 0.85 - bp.y * 1.55 - t * 1.45) * 0.35 +
      sin((bp.x - bp.y) * 2.1 + t * 1.85) * 0.20
    );
    height += boilWave * uBoilingIntensity * 0.035;
  }
  for (int i = 0; i < ${MAX_SURFACE_RIPPLES}; i++) {
    if (i >= uSurfaceRippleCount) break;
    vec4 ripple = uSurfaceRipples[i];
    if (abs(ripple.w) > 0.000001) {
      float distanceToRing = length(point - ripple.xy) - ripple.z;
      float envelope = 1.0 - smoothstep(0.0, 0.17, abs(distanceToRing));
      height += cos(distanceToRing * 26.0) * envelope * ripple.w * 0.028;
    }
  }
  return clamp(height, -uSurfaceWaveLimit, uSurfaceWaveLimit)
    + (uVortex.y > 0.0000001 ? vortexLevel(point * uSurfaceRadius) - uFillY : 0.0);
}
vec3 liquidSurfaceNormal(vec2 point) {
  // At rest h = min(0.024 r^5, limit). Its exact gradient avoids four
  // evaluations of the wave field per vertex, including the central ring.
  if (uSurfaceRippleCount == 0 && uVortex.y <= 0.0000001 &&
      uSloshSpeed <= 0.001 && uPourAgitation <= 0.01 && uBoilingIntensity <= 0.05) {
    float r2 = dot(point,point);
    float r3 = r2 * sqrt(r2);
    float slope = 0.024*r2*r3 < uSurfaceWaveLimit ? -0.12*r3 : 0.0;
    return normalize(vec3(point*slope,1.0));
  }
  const float e = 0.003;
  float dx = liquidSurfaceHeight(point + vec2(e, 0.0)) - liquidSurfaceHeight(point - vec2(e, 0.0));
  float dy = liquidSurfaceHeight(point + vec2(0.0, e)) - liquidSurfaceHeight(point - vec2(0.0, e));
  return normalize(vec3(-dx, -dy, 2.0 * e));
}
`;
