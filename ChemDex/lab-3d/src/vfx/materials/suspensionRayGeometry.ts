/** Fast flat raymarch for vessel-clipped volumetric suspension optics.
 * Evaluates the exact piecewise-linear vessel contour, tilted free surface plane,
 * and spinning vortex meniscus without triple-nested slab/bisection loops that
 * trigger multi-second D3D11/ANGLE FXC unrolling stalls. */
export const SUSPENSION_RAY_GEOMETRY = `
  float vesselContourRadiusAt(float y) {
    int count = uAppearanceContourCount;
    if (count < 2) return 0.0;
    if (y < uAppearanceContour[0].y || y > uAppearanceContour[count - 1].y) return -1.0;
    int lo = 0;
    int hi = count - 1;
    // 5-step binary search covers up to 32 sorted contour nodes in O(log N)
    for (int k = 0; k < 5; k++) {
      int mid = (lo + hi) / 2;
      if (uAppearanceContour[mid].y <= y) lo = mid; else hi = mid;
    }
    vec2 a = uAppearanceContour[lo];
    vec2 b = uAppearanceContour[min(lo + 1, count - 1)];
    float dy = b.y - a.y;
    float t = dy > 0.000001 ? clamp((y - a.y) / dy, 0.0, 1.0) : 0.0;
    return mix(a.x, b.x, t);
  }
  vec4 integrateVesselSuspension(vec3 origin, vec3 ray, float enter, float leave) {
    float span = leave - enter;
    if (span <= 0.000001) return vec4(0.0);
    // Analytically tighten ray interval against flat liquid surface when non-vortex
    if (uAppearanceVortex.w < 0.5) {
      float depth = uAppearanceSurface.w - dot(uAppearanceSurface.xyz, origin);
      float slope = dot(uAppearanceSurface.xyz, ray);
      if (slope > 0.00000001) leave = min(leave, depth / slope);
      else if (slope < -0.00000001) enter = max(enter, depth / slope);
      else if (depth < 0.0) return vec4(0.0);
      span = leave - enter;
      if (span <= 0.000001) return vec4(0.0);
    }
    float transmission = 1.0;
    vec3 scattered = vec3(0.0);
    float ds = span / 12.0;
    for (int i = 0; i < 12; i++) {
      if (transmission < 0.0001) break;
      vec3 q = origin + ray * (enter + (float(i) + 0.5) * ds);
      float r2 = dot(q.xz, q.xz);
      // Clip against spinning vortex surface when active
      float lightDepth = uAppearanceSurface.w - dot(uAppearanceSurface.xyz, q);
      if (uAppearanceVortex.w >= 0.5) {
        float vortexY = uAppearanceVortex.z + uAppearanceVortex.y * r2 / max(0.000001, uAppearanceVortex.x + r2);
        if (q.y > vortexY) continue;
        lightDepth = vortexY - q.y;
      }
      float maxR = vesselContourRadiusAt(q.y);
      if (maxR < 0.0 || r2 > maxR * maxR) continue;
      vec4 optics = uHasSuspensionAtlas ? sampleAppearanceAtlas(uSuspensionAtlas, q)
        : vec4(uAppearanceSuspension, 1.0) * -log(max(0.0001, 1.0 - sampleLiquidAppearance(q).a));
      float alpha = 1.0 - exp(-optics.a * ds * uOpticalPathScale);
      // Approximate diffuse illumination from the open rim. The local
      // extinction is a proxy for the column above this sample. Preserve
      // transmitted light and the measured mass field independently.
      float depthTau = optics.a * max(0.0, lightDepth) * uOpticalPathScale;
      float sky = 1.0 / (1.0 + 0.22 * depthTau);
      float rim = smoothstep(0.48, 1.0, r2 / max(0.000001, maxR * maxR));
      float illumination = (0.64 + 0.36 * sky) * (1.0 - 0.16 * rim);
      scattered += transmission * alpha * illumination * optics.rgb / max(0.000001, optics.a);
      transmission *= 1.0 - alpha;
    }
    return vec4(scattered / max(0.000001, 1.0 - transmission), 1.0 - transmission);
  }
`;
