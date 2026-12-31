import * as THREE from 'three';

// One continuous, pitted surface. Build once and grow via the parent transform.
export function charSurface() {
  const rings = 72,
    slices = 48;
  const shape = new THREE.LatheGeometry(
    Array.from({ length: rings + 1 }, (_, j) => {
      const y = j / rings;
      const dome = Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 0.76) / 0.24) ** 2));
      return new THREE.Vector2(dome, y);
    }),
    slices,
  );
  const points = shape.attributes.position;
  const colors = new Float32Array(points.count * 3);
  for (let i = 0; i < points.count; i++) {
    const a = (Math.floor(i / (rings + 1)) * Math.PI * 2) / slices;
    const y = points.getY(i);
    const hash = Math.sin((i % (rings + 1)) * 29.351 + (Math.floor(i / (rings + 1)) % slices) * 16.372) * 30137.62;
    const pore = hash - Math.floor(hash) - 0.5;
    const ridge = Math.sin(a * 4 + y * 7) * Math.sin(y * 16 - a * 3);
    // Unit envelope. Keep the basal foam against the wall and let the
    // irregularities open up on the freer, upper part of the column.
    const relief = 0.017 + 0.032 * y * y;
    const radius = 1 - relief * (1.9 - 0.65 * ridge - 1.4 * pore - 0.5 * Math.cos(a * 6 - y * 24));
    const rim = Math.min(1, (1 - y) * 9);
    points.setXYZ(
      i,
      points.getX(i) * radius,
      y + 0.014 * pore * rim * Math.min(1, y * 12),
      points.getZ(i) * radius,
    );
    const shade = 0.014 + 0.021 * pore * rim + 0.003 * ridge * rim;
    colors.set([shade, shade * 0.9, shade * 0.84], i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  shape.userData.profile = points.array.slice();
  return shape;
}

/** Constrain each ring to the glass at its actual height, including a flask neck.
 * Reuse the pristine surface so growing and replaying never compound a deformation. */
export function fitCharToGlass(
  shape: THREE.LatheGeometry,
  radius: number,
  height: number,
  limitAt: (h: number) => number,
) {
  if (radius <= 0 || height <= 0) return;
  const pos = shape.attributes.position;
  const source: Float32Array = shape.userData.profile;
  const stride = shape.parameters.points.length;
  for (let row = 0; row < stride; row++) {
    const middle = row / (stride - 1);
    // The porous vertices are offset vertically by up to 0.007 of the height.
    const fraction = Math.min(
      1,
      limitAt(height * middle) / radius,
      limitAt(height * Math.min(1, middle + 0.007)) / radius,
      limitAt(height * Math.max(0, middle - 0.007)) / radius,
    );
    for (let i = row; i < pos.count; i += stride) {
      pos.setX(i, source[i * 3] * fraction);
      pos.setZ(i, source[i * 3 + 2] * fraction);
    }
  }
  pos.needsUpdate = true;
  shape.computeVertexNormals();
}
