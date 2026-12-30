# Studio Lighting, Shadows, PostFX & Performance

## 1. Procedural Studio Lab IBL (`@react-three/drei`)
- Prefer `<Environment resolution={256} frames={1}>` on hardware GPUs (falls back to `128` on software/potato tier).
- Place two narrow, intense vertical/longitudinal `<Lightformer form="rect">` strips at left-front and right-front of the bench so every beaker and flask catches twin studio reflection lines.
- Place a wide softbox overhead (`#fffaf0`) and a dark contrast card behind the camera (`intensity={0}`, `#020617`) to give glass rims crisp contrast instead of washed-out gray.

## 2. Directional Shadow Calibration
- Keep the directional light's orthographic shadow camera tightly fitted to the active workbench (`left=-11, right=11, top=8, bottom=-8, near=1, far=26`).
- Pair with `shadow-mapSize={[2048, 2048]}` (high/ultra) or `[1024, 1024]` (medium/low).
- Use `shadow-bias={-0.00025}` and `shadow-normalBias={0.018}` to prevent both shadow acne on porcelain dishes and floating gaps beneath beakers.
- Supplement with subtle `<ContactShadows>` or grounded floor contact rings under vessels for crisp bench anchoring.

## 3. Post-Processing Pipeline (`@react-three/postprocessing`)
- Order: `N8AO` (ultra only) -> `Bloom` (`mipmapBlur`, `luminanceThreshold={1.12}`, `intensity={0.38}`) -> `SMAA` -> `ToneMapping` (`ToneMappingMode.AGX`) -> subtle `Vignette` (ultra).
- Always keep `multisampling={0}` on `<EffectComposer>` when `SMAA` is active to avoid WebGL2 MSAA FBO bottlenecks on integrated GPUs.
- Keep `toneMapped={false}` strictly on HDR flame cores, embers, and incandescent sparks so `Bloom` picks them up cleanly without blooming white lab tiles.

## 4. Adaptive Quality & GPU Hygiene
- Detect software renderers (`SwiftShader`, `llvmpipe`, `Microsoft Basic`) and drop to `potato` tier safely.
- On desktop hardware GPUs, default to `high` tier (sharp `dprMax: 1.75–2.0`, `2048` shadows, `SMAA`, `Bloom`) with automatic performance decline if frame time exceeds budget.
- On mobile GPUs (`Mali`, `Adreno`, `Apple GPU`), default to `medium`/`low` with `dprMax >= 1.25` and crisp glass shaders so mobile users never see blurry vessels.
