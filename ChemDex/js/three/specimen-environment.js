import * as THREE from 'three';

function createSoftShadowTexture() {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.03,
    size * 0.5,
    size * 0.5,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.30)');
  grad.addColorStop(0.36, 'rgba(15, 23, 42, 0.14)');
  grad.addColorStop(0.70, 'rgba(15, 23, 42, 0.03)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Seamless infinite geological studio contact shadow & shadow-catcher.
// Zero distracting props, zero hard horizon line, strictly separate from specimen coordinates.
export function specimenEnvironment(object, up = 'y') {
  const bounds = new THREE.Box3().setFromObject(object);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const footprint =
    up === 'z'
      ? Math.max(size.x, size.y, 0.8)
      : Math.max(size.x, size.z, 0.8);
  const scale = Math.max(size.x, size.y, size.z, 1);

  const studio = new THREE.Group();
  studio.name = 'Phông trưng bày khoáng vật';

  // Soft radial ambient-occlusion contact shadow directly under specimen footprint
  const shadowTex = createSoftShadowTexture();
  if (shadowTex) {
    const contactGeo = new THREE.PlaneGeometry(footprint * 2.05, footprint * 2.05);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    const contactMesh = new THREE.Mesh(contactGeo, contactMat);
    contactMesh.position.set(0, -0.004 * scale, 0);
    studio.add(contactMesh);
  }

  // Seamless directional shadow-catcher plane (invisible outside cast shadow -> infinite cyclorama!)
  const shadowReceiverGeo = new THREE.CircleGeometry(scale * 3.2, 48);
  shadowReceiverGeo.rotateX(-Math.PI / 2);
  const shadowReceiverMat = new THREE.ShadowMaterial({
    color: '#0f172a',
    opacity: 0.20,
  });
  const shadowReceiver = new THREE.Mesh(shadowReceiverGeo, shadowReceiverMat);
  shadowReceiver.receiveShadow = true;
  shadowReceiver.position.set(0, -0.001 * scale, 0);
  studio.add(shadowReceiver);

  if (up === 'z') {
    studio.rotation.x = Math.PI / 2;
    studio.position.set(center.x, center.y, bounds.min.z - scale * 0.008);
  } else {
    studio.position.set(center.x, bounds.min.y - scale * 0.008, center.z);
  }

  studio.userData.interpretation =
    'Seamless geological studio contact shadow catcher; not part of measured crystal coordinates or specimen geometry.';
  return studio;
}
