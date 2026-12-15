import type * as THREE from 'three';

/**
 * Shared zero-cost no-op raycast callback for decorative, fluid, particle,
 * instanced VFX, and overlay meshes so R3F pointer-move raycasting skips
 * hundreds of thousands of non-interactive triangles every frame.
 */
export const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => {};
