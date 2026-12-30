---
name: threejs-lab
description: >-
  Author, upgrade, debug, and optimize photorealistic Three.js (r185+) and React Three Fiber v9
  3D virtual chemistry laboratory scenes: PBR borosilicate glassware, real-time liquids & menisci,
  Beer-Lambert optics, studio IBL lighting, crisp shadows, AgX/ACESFilmic post-processing,
  instanced chemical VFX (bubbles, plumes, precipitates, flames), and WebGL memory/FPS budgets.
  Use whenever modifying Lab 3D rendering, shaders, vessels, lighting, camera, or 3D molecular viewers.
---

# Three.js & React Three Fiber Scientific Lab Skill (r185+ / R3F v9)

Use this skill when building or upgrading high-precision 3D scientific scenes in ChemDex (`lab-3d/` and `js/three/`).

## Core Visual Quality Standards

1. **Crisp Resolution & Anti-Aliasing**
   - Always clamp DPR responsibly for crisp retina glassware: `low: 1.25`, `medium: 1.5`, `high: 2.0`, `ultra: 2.0` (software renderers stay at `0.75–1.0`).
   - Enable `SMAA` (or native MSAA when PostFX is off) so thin glass rims, graduation markings, and burette tips have zero stair-step aliasing.
   - Use **AgX** (`ToneMappingMode.AGX`) or **ACESFilmic** tone mapping with `SRGBColorSpace` output; keep `toneMapped: false` only on selective HDR bloom emitters (flame core, magnesium sparks).

2. **Borosilicate 3.3 Laboratory Glassware (Pyrex/Duran)**
   - Refractive index: `ior = 1.474`, physical reflectance $F_0 \approx 0.0367$.
   - Keep central line-of-sight crystal clear (`alpha ~ 0.04`) so internal liquids, precipitates, and bubbles remain 100% legible.
   - Apply Schlick Fresnel + subtle borosilicate green-cyan rim absorption at grazing angles (`pow(1.0 - abs(dot(V, N)), 3.4)`), plus high-gloss clearcoat (`clearcoat: 1.0`, `clearcoatRoughness: 0.015`).
   - Use `segments >= 48` on `LatheGeometry` for beakers, Erlenmeyer flasks, volumetric flasks, and cylinders so curved silhouettes never look faceted.
   - Use `depthWrite: false` on front/back transparent glass shells and deterministic `renderOrder` layering: opaque internals -> liquid body -> meniscus -> precipitates/bubbles -> inner glass back -> outer glass front -> graduation decals.

3. **Studio Laboratory IBL & Shadow Precision**
   - Bake static procedural `<Environment resolution={256} frames={1}>` with dual longitudinal overhead fluorescent `<Lightformer>` strips (produces authentic twin vertical specular streaks along cylindrical/conical glass walls), a warm overhead softbox, cool sky fill, and a dark contrast blocker behind the camera.
   - Shadow maps: `2048x2048` on High/Ultra, `1024x1024` on Medium/Low; tune `shadow-bias={-0.00025}` and `shadow-normalBias={0.018}` with a tight orthographic frustum covering only the lab bench so vessels sit solidly with zero peter-panning or shadow acne.
   - Gate `gl.shadowMap.needsUpdate` so static frames skip redundant shadow passes while moving/pouring/spawning refreshes instantaneously.

4. **Real-Time Liquid, Meniscus & Beer-Lambert Optics**
   - Render concave aqueous meniscus ring along the inner vessel wall (`surfaceTension > 0` for water, convex for mercury) with sharp specular rim.
   - Compute optical absorption using Beer-Lambert law $T = 10^{-\varepsilon c \ell}$ mapped to linear RGB so dilute solutions stay luminous translucent while concentrated `KMnO4` / `CuSO4` / `FeCl3` deepen realistically without clipping to muddy black.
   - Apply anisotropic filtering (`anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())`) on ceramic benchtop, backsplash tiles, and etched glass graduation textures.

5. **Zero-GC Frame Loop & Disposal Hygiene**
   - Never allocate `new THREE.Vector3()`, `Matrix4()`, `Color()`, or `Euler()` inside `useFrame`. Hoist reusable scratch objects at module scope.
   - Use `InstancedMesh` with pooled matrices for bubbles, droplets, precipitates, foam, and sparks.
   - Always `.dispose()` procedurally created `BufferGeometry`, `Material`, and `CanvasTexture` on unmount or cache them in a shared singleton registry.
   - Avoid deprecated Three.js APIs: use `SRGBColorSpace` (not `sRGBEncoding`), `useFrame` delta clamping (`Math.min(delta, 0.05)`), and `BufferGeometry` exclusively.

## Reference Guides

Read the relevant reference file before deep modifications:
- [PBR Glassware, Liquids & Meniscus](./references/pbr-glassware-liquids.md)
- [Studio Lighting, Shadows, PostFX & Performance](./references/lighting-postfx-performance.md)
- [React Three Fiber v9 & Scientific Lab Architecture](./references/r3f-v9-scientific-lab.md)

## Verification Checklist

Before finishing any Three.js / Lab 3D change:
1. Run `lab-3d` TypeScript check (`tsc --noEmit`) and unit tests (`vitest run`).
2. Verify zero WebGL shader compilation warnings and zero console errors in headless or real browser.
3. Visually inspect glassware clarity, shadow grounding, graduation legibility, liquid color/meniscus, and FPS stability across desktop and mobile viewports.
