import { BufferGeometry, Float32BufferAttribute } from 'three';
import { solidColumnIntervals } from '../../science/solidColumnIntervals';
import { vesselInterior } from '../../science/vesselDimensions';

// Static quadrature grid shared by all beds in the same vessel profile.
const grids = new Map<string, ReturnType<typeof buildGrid>>();
function buildGrid(type: string) {
  const interior = vesselInterior(type), radius = interior.maximumRadius * 0.98, rings = 24, sides = 80;
  const n = 1 + rings * sides;
  const px = new Float32Array(n), pz = new Float32Array(n);
  let idx = 1;
  for (let r = 1; r <= rings; r++) {
    const rad = radius * r / rings;
    for (let a = 0; a < sides; a++) {
      const angle = a / sides * Math.PI * 2;
      px[idx] = rad * Math.cos(angle);
      pz[idx] = rad * Math.sin(angle);
      idx++;
    }
  }
  const triCount = sides + (rings - 1) * sides * 2;
  const triangles = new Uint32Array(triCount * 3);
  let ti = 0;
  for (let a = 0; a < sides; a++) {
    triangles[ti++] = 0; triangles[ti++] = 1 + (a + 1) % sides; triangles[ti++] = 1 + a;
  }
  for (let r = 1; r < rings; r++) {
    const row = 1 + (r - 1) * sides;
    for (let a = 0; a < sides; a++) {
      const i = row + a, j = row + (a + 1) % sides;
      triangles[ti++] = i; triangles[ti++] = j + sides; triangles[ti++] = i + sides;
      triangles[ti++] = i; triangles[ti++] = j; triangles[ti++] = j + sides;
    }
  }
  const floors = new Float32Array(n), ceilings = new Float32Array(n);
  for (let r = 0; r <= rings; r++) {
    const first = solidColumnIntervals(type, radius * r / rings, undefined, true)[0];
    const begin = r ? 1 + (r - 1) * sides : 0;
    floors.fill(first?.[0] ?? interior.topY, begin, 1 + r * sides);
    ceilings.fill(first?.[1] ?? interior.topY, begin, 1 + r * sides);
  }
  const weights = new Float64Array(n);
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i], b = triangles[i + 1], c = triangles[i + 2];
    const area = Math.abs((px[b] - px[a]) * (pz[c] - pz[a]) - (pz[b] - pz[a]) * (px[c] - px[a])) * (1 / 6);
    weights[a] += area; weights[b] += area; weights[c] += area;
  }
  return { n, rings, sides, interior, triangles, px, pz, floors, ceilings, weights };
}

/** A mass-normalized continuum skin over resting coarse contact carriers.
 * The 28° repose angle / 55% packing remain explicit approximations. Moving
 * carriers are rendered separately and never counted in this bed a second time. */
export function createPowderContactGeometry(type: string, bulkVolume: number,
  anchors: { x: number; y: number; z: number; radius: number }[]) {
  if (!(bulkVolume > 0) || !anchors.length) return null;
  let grid = grids.get(type);
  if (!grid) grids.set(type, grid = buildGrid(type));
  const { n, rings, sides, interior, triangles, px, pz, floors, ceilings, weights } = grid;
  const slope = Math.tan(28 * Math.PI / 180), peaks = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = px[i], z = pz[i];
    let peak = -Infinity;
    for (let k = 0; k < anchors.length; k++) {
      const a = anchors[k];
      const h = a.y + a.radius - slope * Math.hypot(x - a.x, z - a.z);
      if (h > peak) peak = h;
    }
    peaks[i] = peak;
  }
  const volume = (shift: number) => {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const h = Math.max(floors[i], Math.min(ceilings[i], peaks[i] + shift));
      sum += (h - floors[i]) * weights[i];
    }
    return sum;
  };
  let low = -interior.height * 4, high = interior.height;
  for (let i = 0; i < 16 && volume(high) < bulkVolume; i++) high *= 2;
  for (let i = 0; i < 36; i++) { const middle = (low + high) * 0.5; if (volume(middle) < bulkVolume) low = middle; else high = middle; }
  const shift = (low + high) * 0.5;
  const vertices = new Float32Array(n * 2 * 3);
  const depths = new Float32Array(n * 2);
  let maxDepth = 0;
  const uv = new Float32Array(n * 2 * 2);
  for (let i = 0; i < n; i++) {
    const h = Math.max(floors[i], Math.min(ceilings[i], peaks[i] + shift));
    depths[i] = depths[i + n] = h - floors[i];
    maxDepth = Math.max(maxDepth, depths[i]);
    const vTop = i * 3, vBot = (i + n) * 3;
    vertices[vTop] = px[i]; vertices[vTop + 1] = h; vertices[vTop + 2] = pz[i];
    vertices[vBot] = px[i]; vertices[vBot + 1] = floors[i]; vertices[vBot + 2] = pz[i];
    const uTop = i * 2, uBot = (i + n) * 2;
    uv[uTop] = px[i] * 8; uv[uTop + 1] = pz[i] * 8;
    uv[uBot] = px[i] * 8; uv[uBot + 1] = pz[i] * 8;
  }
  const indices = new Uint32Array(triangles.length * 2 + sides * 6);
  // A column clamped to the glass has no powder. Drawing coincident top
  // and bottom triangles there paints the entire vessel floor even for a
  // trace of residue. Keep the boundary triangles that carry real volume.
  const occupied = (i: number) => vertices[3 * i + 1] > vertices[3 * (i + n) + 1];
  let ii = 0;
  for (let i = 0; i < triangles.length; i += 3) {
    if (!occupied(triangles[i]) && !occupied(triangles[i+1]) && !occupied(triangles[i+2])) continue;
    indices[ii++] = triangles[i]; indices[ii++] = triangles[i+1]; indices[ii++] = triangles[i+2];
    indices[ii++] = triangles[i] + n; indices[ii++] = triangles[i + 2] + n; indices[ii++] = triangles[i + 1] + n;
  }
  const outerRow = 1 + (rings - 1) * sides;
  for (let a = 0; a < sides; a++) {
    const i = outerRow + a, j = outerRow + (a + 1) % sides;
    if (!occupied(i) && !occupied(j)) continue;
    indices[ii++] = i; indices[ii++] = j + n; indices[ii++] = i + n;
    indices[ii++] = i; indices[ii++] = j; indices[ii++] = j + n;
  }
  const geometry = new BufferGeometry();
  // Preserve even very thin residues by scaling the feathered edge to bed depth.
  const edge = Math.min(0.006, maxDepth * 0.32);
  if (edge > 0) for (let i = 0; i < depths.length; i++) depths[i] /= edge;
  geometry.setAttribute('powderDepth', new Float32BufferAttribute(depths, 1));
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(Array.from(indices.subarray(0, ii)));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  geometry.userData.powder = { bulkVolume, representedVolume: volume(shift), reposeAngle_deg: 28, poseBasis: 'contact-carriers' };
  return geometry;
}
