# React Three Fiber v9 & Scientific Lab Architecture

## 1. Zero-Re-Render Zustand Subscriptions
- Never subscribe a Three.js mesh component to the entire `vessels` dictionary (`useAppStore(s => s.vessels)`).
- Subscribe atomically to primitive scalars or specific vessel fields (`useAppStore(s => s.vessels[id]?.temperature_c)`), or read `useAppStore.getState()` directly inside `useFrame` for continuous physics/animation interpolation!

## 2. Deterministic Frame Order
Maintain strict `useFrame(..., priority)` ordering:
1. Chemistry & thermodynamics tick (`FRAME_ORDER.chemistry`)
2. Physics & pour kinematics (`FRAME_ORDER.physics`)
3. Visual liquid/particle/shader updates
4. Camera smoothing & raycast synchronization

## 3. Clean Pointer & Raycasting UX
- Attach `raycast={NOOP_RAYCAST}` to decorative decals, graduation cylinders, meniscus overlays, steam, and floor rings so pointer clicks always select the actual vessel reliably.
- Cache `canvas.getBoundingClientRect()` via `ResizeObserver` instead of forcing layout reflow on every `pointermove` / `dragover`.

## 4. WebGL Context Loss Recovery
- Listen for `webglcontextlost` (`e.preventDefault()`) and `webglcontextrestored` to rebuild procedural `<Environment>` cubemaps and force shadow map regeneration cleanly.
