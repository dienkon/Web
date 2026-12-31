import * as THREE from 'three';
import type { SolidMorphology } from '../types/chemistry';

export function stockSolidChunkCount(morphology: SolidMorphology, formula = ''): number {
  return morphology === 'NAIL' ? 1 : morphology === 'FOIL' ? 2 : morphology === 'RIBBON' ? 3
    : morphology === 'TURNINGS' ? (formula.startsWith('Cu (coil ') ? 1 : formula === 'Cu (turnings)' ? 6 : 12) : morphology === 'FILINGS' ? 48 : morphology === 'PELLET' ? 5
    : morphology === 'POWDER' ? 28 : 22;
}

/** Signed tetrahedra of a closed surface. This is also used by the coverage
 * audit: every stock model must enclose a finite material volume. */
export function geometryVolume(geometry: THREE.BufferGeometry): number {
  const p = geometry.getAttribute('position'), index = geometry.index;
  let volume = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const count = index?.count ?? p.count;
  for (let i = 0; i < count; i += 3) {
    a.fromBufferAttribute(p, index ? index.getX(i) : i);
    b.fromBufferAttribute(p, index ? index.getX(i + 1) : i + 1);
    c.fromBufferAttribute(p, index ? index.getX(i + 2) : i + 2);
    volume += a.dot(b.cross(c)) / 6;
  }
  return Math.abs(volume);
}

/** A bent, rectangular strip, unlike the round wire used for copper turnings. */
function ribbonGeometry() {
  const strip = new THREE.Shape();
  strip.absarc(0, 0, 0.8, 0, Math.PI * 1.35, false);
  strip.lineTo(Math.cos(Math.PI * 1.35) * 0.73, Math.sin(Math.PI * 1.35) * 0.73);
  strip.absarc(0, 0, 0.73, Math.PI * 1.35, 0, true);
  strip.closePath();
  const g = new THREE.ExtrudeGeometry(strip, { depth: 0.32, bevelEnabled: false, curveSegments: 24 });
  g.computeBoundingBox();
  const center = g.boundingBox!.getCenter(new THREE.Vector3());
  g.translate(-center.x, -center.y, -center.z);
  const points = strip.extractPoints(24).shape;
  const outer = points.filter(point => Math.abs(point.length() - 0.8) < 1e-7).slice(0, -1);
  const inner = points.filter(point => Math.abs(point.length() - 0.73) < 1e-7).reverse();
  // Each straight inner contour edge needs its own convex sector. Use the
  // exact same contour stations as ExtrudeGeometry: 48 disjoint quadrilateral
  // prisms instead of 96 cap-triangle prisms, with no filled ribbon hole.
  g.userData.stockConvexParts = outer.slice(0, -1).map((point, i) => {
    const polygon = [point, outer[i + 1], inner[i + 1], inner[i]];
    const area = Math.abs(polygon.reduce((sum, p, j) => {
      const q = polygon[(j + 1) % polygon.length]; return sum + p.x * q.y - p.y * q.x;
    }, 0)) / 2;
    return { vertices: [0, 0.32].flatMap(z => polygon.flatMap(p =>
      [Math.fround(Math.fround(p.x) - center.x), Math.fround(Math.fround(p.y) - center.y), Math.fround(Math.fround(z) - center.z)])), volume: area * 0.32 };
  });
  return g;
}

/** The front cap triangulation partitions an extruded sheet without filling
 * its bend or folded void. Extruding each cap triangle gives disjoint convex
 * prisms whose union is exactly the closed rendered material. */
function sheetConvexParts(geometry: THREE.BufferGeometry) {
  const positions = geometry.getAttribute('position'), indices = geometry.index;
  let minimumZ = Infinity, maximumZ = -Infinity;
  for (let i = 0; i < positions.count; i++) {
    minimumZ = Math.min(minimumZ, positions.getZ(i));
    maximumZ = Math.max(maximumZ, positions.getZ(i));
  }
  const parts: { vertices: number[]; volume: number }[] = [];
  const count = indices?.count ?? positions.count;
  for (let i = 0; i < count; i += 3) {
    const ids = [0, 1, 2].map(offset => indices ? indices.getX(i + offset) : i + offset);
    if (ids.some(id => Math.abs(positions.getZ(id) - minimumZ) > 1e-7)) continue;
    const triangle = ids.map(id => [positions.getX(id), positions.getY(id)]);
    const [a, b, c] = triangle;
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    if (!(area > 1e-12)) continue;
    parts.push({ vertices: [minimumZ, maximumZ].flatMap(z => triangle.flatMap(([x, y]) => [x, y, z])),
      volume: area * (maximumZ - minimumZ) });
  }
  return parts;
}

/** Closed, faceted display models of macroscopic stock forms. Hydrates use
 * representative crystal habits, not a unit-cell or molecular structure. */
export function createStockSolidGeometry(morphology: SolidMorphology, formula = ''): THREE.BufferGeometry {
  let g: THREE.BufferGeometry;
  let wire: { points: THREE.Vector3[]; radius: number } | undefined;
  switch (morphology) {
    case 'NAIL':
      g = new THREE.LatheGeometry([
        new THREE.Vector2(0, -1.8), new THREE.Vector2(0.09, -1.5),
        new THREE.Vector2(0.09, 1.45), new THREE.Vector2(0.26, 1.45),
        new THREE.Vector2(0.26, 1.56), new THREE.Vector2(0, 1.56),
      ], 12); break;
    case 'FOIL': {
      // A folded thin sheet: rectangular section preserved through each fold.
      const shape = new THREE.Shape();
      shape.moveTo(-1, -0.18); shape.lineTo(-0.3, 0.05); shape.lineTo(0.4, -0.1); shape.lineTo(1, 0.2);
      shape.lineTo(1, 0.22); shape.lineTo(0.4, -0.08); shape.lineTo(-0.3, 0.07); shape.lineTo(-1, -0.16);
      shape.closePath();
      g = new THREE.ExtrudeGeometry(shape, { depth: 1.1, bevelEnabled: false }); g.center(); break;
    }
    case 'RIBBON': g = ribbonGeometry(); break;
    case 'TURNINGS': {
      const wire = new THREE.Shape(); wire.absarc(0, 0, 0.06, 0, Math.PI * 2, false);
      const single = formula.startsWith('Cu (coil ');
      const turns = single ? Number(formula.charAt(9)) : .9;
      const segments = single ? turns*24 : 32;
      const path = new THREE.CatmullRomCurve3(Array.from({ length: segments+1 }, (_, i) => {
        const angle = i / segments * 2 * Math.PI * turns;
        return new THREE.Vector3(Math.cos(angle) * 0.7, i / segments * 0.25 * (single ? turns : 1), Math.sin(angle) * 0.7);
      }));
      g = new THREE.ExtrudeGeometry(wire, { extrudePath: path, steps: segments, curveSegments: single ? 5 : 8, bevelEnabled: false });
      g.computeBoundingBox();
      const center = g.boundingBox!.getCenter(new THREE.Vector3());
      g.translate(-center.x, -center.y, -center.z);
      // Same spaced stations and center transform used by ExtrudeGeometry.
      // The contact model keeps the coil's hole instead of convex-filling it.
      g.userData.stockWire = { points: path.getSpacedPoints(segments).map(point => point.sub(center)), radius: 0.06 };
      break;
    }
    case 'FILINGS': g = new THREE.BoxGeometry(0.14, 0.23, 0.065); break;
    case 'PELLET': g = new THREE.SphereGeometry(0.55, 12, 8); break;
    case 'CUBIC_CRYSTAL': g = new THREE.BoxGeometry(0.85, 0.85, 0.85); break;
    case 'PRISMATIC_CRYSTAL': g = new THREE.OctahedronGeometry(0.7); g.scale(0.42, 1.8, 0.65); break;
    case 'TABULAR_CRYSTAL': g = new THREE.BoxGeometry(0.85, 0.23, 1.1); g.rotateZ(0.15); break;
    case 'HYDRATE_CRYSTAL': {
      // Distinguish vitriol's oblique habit, hexahydrate prisms and green
      // heptahydrate plates. No claim that a display mesh is crystallography.
      const nickel = formula.startsWith('NiSO4');
      if (formula.startsWith('CuSO4')) {
        // A broad resting face and clipped corners. The same closed hull is
        // used for volume, packing, contact, and rendering at every dose.
        const face = new THREE.Shape();
        face.moveTo(-0.45, -0.18);
        face.lineTo(-0.33, -0.29);
        face.lineTo(0.32, -0.29);
        face.lineTo(0.48, 0.12);
        face.lineTo(0.36, 0.27);
        face.lineTo(-0.28, 0.27);
        face.closePath();
        g = new THREE.ExtrudeGeometry(face, { depth: 0.29, steps: 1, bevelSegments: 1,
          bevelEnabled: true, bevelThickness: 0.067, bevelSize: 0.05 });
        g.center().rotateX(-Math.PI / 2);
        g.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.22, 0.14, 0, 0));
        break;
      }
      g = nickel ? new THREE.OctahedronGeometry(0.8) : new THREE.BoxGeometry(0.65, 0.95, 0.48);
      if (formula.startsWith('FeSO4')) g.scale(1.3, 0.5, 1);
      else if (formula.startsWith('CoCl2')) g.scale(0.6, 1.6, 0.8);
      break;
    }
    case 'LUSTROUS_PLATES': g = new THREE.BoxGeometry(1, 0.11, 0.65); break;
    case 'CHIPS': g = new THREE.DodecahedronGeometry(0.7); g.scale(1, 0.7, 0.85); break;
    case 'GRANULES': g = new THREE.IcosahedronGeometry(0.65, 0); g.scale(1, 0.8, 0.9); break;
    default: g = new THREE.IcosahedronGeometry(0.6, 0); break;
  }
  if(morphology==='TURNINGS' && formula.startsWith('Cu (coil ')) g.userData.dosePieces = stockSolidChunkCount(morphology,formula);
  const volume = geometryVolume(g);
  if (!(volume > 0)) { g.dispose(); throw new Error(`Invalid closed stock geometry: ${morphology}`); }
  const normalization = Math.cbrt(1 / volume);
  g.scale(normalization, normalization, normalization);
  wire = g.userData.stockWire;
  if (wire) g.userData.stockWire = { points: wire.points.map(point => point.multiplyScalar(normalization).toArray()),
    radius: wire.radius * normalization };
  if (morphology === 'RIBBON') g.userData.stockConvexParts = g.userData.stockConvexParts.map((part: { vertices: number[]; volume: number }) => ({
    vertices: part.vertices.map(value => Math.fround(value * normalization)), volume: part.volume * normalization ** 3,
  }));
  else if (morphology === 'FOIL') g.userData.stockConvexParts = sheetConvexParts(g);
  g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}
