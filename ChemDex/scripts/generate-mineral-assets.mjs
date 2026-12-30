import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import * as THREE from 'three';

const root = path.resolve(import.meta.dirname, '..');
const output = path.join(root, 'assets/periodic-table/minerals');
await fs.mkdir(output, { recursive: true });
await fs.mkdir(path.join(root, 'assets/periodic-table/diagrams'), { recursive: true });

const catalog = JSON.parse(await fs.readFile(path.join(root, 'data/mineral-models.json'), 'utf8'));

// ============================================================================
// Pure-JS PNG Encoder (zero native dependencies, embeds crisp PBR maps in GLB)
// ============================================================================
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ============================================================================
// Deterministic 3D FBM Noise + Natural Geological Normal/Roughness Maps
// ============================================================================
function hash3(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function smoothstep(t) { return t * t * (3 - 2 * t); }
function noise3D(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = smoothstep(x - xi), yf = smoothstep(y - yi), zf = smoothstep(z - zi);
  const lerp = (a, b, t) => a + (b - a) * t;
  const c000 = hash3(xi, yi, zi), c100 = hash3(xi + 1, yi, zi);
  const c010 = hash3(xi, yi + 1, zi), c110 = hash3(xi + 1, yi + 1, zi);
  const c001 = hash3(xi, yi, zi + 1), c101 = hash3(xi + 1, yi, zi + 1);
  const c011 = hash3(xi, yi + 1, zi + 1), c111 = hash3(xi + 1, yi + 1, zi + 1);
  return lerp(
    lerp(lerp(c000, c100, xf), lerp(c010, c110, xf), yf),
    lerp(lerp(c001, c101, xf), lerp(c011, c111, xf), yf),
    zf,
  );
}
function fbm3(x, y, z, octaves = 4) {
  let sum = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3D(x * freq, y * freq, z * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return sum;
}

function buildNormalAndRoughnessMaps(style, baseRough, baseMetal, size = 128) {
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      const ax = Math.cos(u * Math.PI * 2), ay = Math.sin(u * Math.PI * 2);
      const bx = Math.cos(v * Math.PI * 2), by = Math.sin(v * Math.PI * 2);
      let h = 0.5;
      if (style === 'striated') {
        // Subtle organic horizontal quartz growth striations (no artificial zebra bands)
        const warp = fbm3(ax * 2.2, ay * 2.2, bx * 2.2 + by * 1.4, 3) * 0.4;
        h = 0.5 + 0.14 * Math.sin((v * 14 + warp) * Math.PI * 2) + 0.08 * fbm3(ax * 4, ay * 4, bx * 4, 3);
      } else if (style === 'cleavage') {
        // Clean terraced metallic crystal cleavage (isotropic stepped plateaus, ZERO sine stripes!)
        const macro = fbm3(ax * 2.4 + 4.1, ay * 2.4 - 1.3, bx * 2.4 + by * 1.8, 4);
        const micro = fbm3(ax * 7.5 + 1.2, ay * 7.5, bx * 7.5 + by * 5.2, 3);
        const terrace = Math.floor(macro * 5) / 5;
        h = terrace * 0.55 + macro * 0.25 + micro * 0.20;
      } else if (style === 'foliated') {
        // Organic anisotropic laminated graphite shear grain (irregular non-periodic streaks)
        const n1 = fbm3(ax * 1.6 + 3.1, ay * 1.6, bx * 6.8 + by * 4.5, 4);
        const n2 = fbm3(ax * 3.8, ay * 3.8 + 2.7, bx * 11.5, 3);
        h = n1 * 0.68 + n2 * 0.32;
      } else if (style === 'pisolitic') {
        // Coarse porous laterite earth & granular rock matrix
        const n1 = fbm3(ax * 4.5, ay * 4.5, bx * 4.5 + by * 3.1, 4);
        const n2 = fbm3(ax * 12 + 7, ay * 12, bx * 12 + 3, 3);
        h = n1 * 0.62 + n2 * 0.38;
      } else if (style === 'pitted_metal') {
        // Organic hammered / crystalline sulfide & native metal micro-relief
        const n1 = fbm3(ax * 3.8 + 2.2, ay * 3.8, bx * 3.8 + by * 2.4, 4);
        const ridge = 1 - Math.abs(n1 * 2 - 1);
        h = ridge * 0.62 + fbm3(ax * 9.5, ay * 9.5, bx * 9.5, 2) * 0.38;
      } else if (style === 'etched_glass') {
        // Pure isotropic micro-frosted crystal etch (ZERO waffle/checkerboard grid!)
        const fine = fbm3(ax * 8.5 + 3.3, ay * 8.5, bx * 8.5 + by * 6.1, 4);
        const micro = fbm3(ax * 18, ay * 18, bx * 18 + 2, 2);
        h = fine * 0.65 + micro * 0.35;
      }
      height[y * size + x] = h;
    }
  }

  const strength =
    style === 'striated' ? 0.9 :
    style === 'etched_glass' ? 0.75 :
    style === 'cleavage' ? 1.15 :
    style === 'foliated' ? 1.85 :
    style === 'pitted_metal' ? 1.9 : 2.6;

  const normalRgba = Buffer.alloc(size * size * 4);
  const mrRgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size, xp = (x + 1) % size;
      const ym = (y - 1 + size) % size, yp = (y + 1) % size;
      const dx = (height[y * size + xp] - height[y * size + xm]) * strength;
      const dy = (height[yp * size + x] - height[ym * size + x]) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const idx = (y * size + x) * 4;
      normalRgba[idx] = Math.round(((-dx * inv) * 0.5 + 0.5) * 255);
      normalRgba[idx + 1] = Math.round(((-dy * inv) * 0.5 + 0.5) * 255);
      normalRgba[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      normalRgba[idx + 3] = 255;

      const hVal = height[y * size + x];
      const roughVar = THREE.MathUtils.clamp(baseRough + (0.5 - hVal) * 0.18, 0.05, 0.98);
      const metalVar = THREE.MathUtils.clamp(baseMetal + (hVal - 0.5) * 0.06, 0.0, 1.0);
      mrRgba[idx] = 255;
      mrRgba[idx + 1] = Math.round(roughVar * 255);
      mrRgba[idx + 2] = Math.round(metalVar * 255);
      mrRgba[idx + 3] = 255;
    }
  }
  return {
    normalPng: encodePNG(size, size, normalRgba),
    mrPng: encodePNG(size, size, mrRgba),
  };
}

// ============================================================================
// Seeded PRNG & Custom BufferGeometry Helpers
// ============================================================================
let seed = 1;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const randRange = (a, b) => a + (b - a) * rand();

function finalizePart(geometry, colorFn, position = [0, 0, 0], scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const mat = new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
    new THREE.Vector3(...scale),
  );
  g.applyMatrix4(mat);
  g.computeVertexNormals();

  const pos = g.attributes.position;
  const norm = g.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const uvs = new Float32Array(pos.count * 2);
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(norm, i);
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    if (ay >= ax && ay >= az) {
      uvs[i * 2] = v.x * 0.72;
      uvs[i * 2 + 1] = v.z * 0.72;
    } else if (ax >= az) {
      uvs[i * 2] = v.z * 0.72;
      uvs[i * 2 + 1] = v.y * 0.72;
    } else {
      uvs[i * 2] = v.x * 0.72;
      uvs[i * 2 + 1] = v.y * 0.72;
    }
    const c = colorFn(v, n, tmpCol);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return g;
}

// Convex polyhedron builder via exact half-space plane slicing
function buildCrystalFromPlanes(planes) {
  const B = 4.0;
  let faces = [
    [[-B, -B, B], [B, -B, B], [B, B, B], [-B, B, B]],
    [[B, -B, -B], [-B, -B, -B], [-B, B, -B], [B, B, -B]],
    [[-B, B, B], [B, B, B], [B, B, -B], [-B, B, -B]],
    [[-B, -B, -B], [B, -B, -B], [B, -B, B], [-B, -B, B]],
    [[B, -B, B], [B, -B, -B], [B, B, -B], [B, B, B]],
    [[-B, -B, -B], [-B, -B, B], [-B, B, B], [-B, B, -B]],
  ].map((pts) => pts.map((p) => new THREE.Vector3(...p)));

  const EPS = 1e-6;
  for (const { normal, dist } of planes) {
    const n = normal.clone().normalize();
    const nextFaces = [];
    const capPoints = [];

    for (const poly of faces) {
      const clipped = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const da = n.dot(a) - dist;
        const db = n.dot(b) - dist;
        if (da <= EPS) clipped.push(a);
        if ((da > EPS && db < -EPS) || (da < -EPS && db > EPS)) {
          const t = da / (da - db);
          const inter = a.clone().lerp(b, t);
          clipped.push(inter);
          capPoints.push(inter);
        } else if (Math.abs(da) <= EPS) {
          capPoints.push(a);
        }
      }
      if (clipped.length >= 3) nextFaces.push(clipped);
    }

    const uniqueCap = [];
    for (const p of capPoints) {
      if (!uniqueCap.some((q) => q.distanceToSquared(p) < 1e-8)) uniqueCap.push(p.clone());
    }
    if (uniqueCap.length >= 3) {
      const centroid = uniqueCap.reduce((acc, p) => acc.add(p), new THREE.Vector3()).divideScalar(uniqueCap.length);
      const ref = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const uAxis = new THREE.Vector3().crossVectors(ref, n).normalize();
      const vAxis = new THREE.Vector3().crossVectors(n, uAxis).normalize();
      uniqueCap.sort((a, b) => {
        const da = a.clone().sub(centroid), db = b.clone().sub(centroid);
        return Math.atan2(da.dot(vAxis), da.dot(uAxis)) - Math.atan2(db.dot(vAxis), db.dot(uAxis));
      });
      nextFaces.push(uniqueCap);
    }
    faces = nextFaces;
  }

  const positions = [];
  for (const poly of faces) {
    for (let i = 1; i < poly.length - 1; i++) {
      const a = poly[0], b = poly[i], c = poly[i + 1];
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

// Custom Trigonal Quartz Prism with TRUE asymmetric r {10-11} & z {01-11} 6-face termination
function buildQuartzPrismGeometry(radius, height, tipHeight, striationAmp = 0.008) {
  const rings = 8;
  const sides = 6;
  const rOffsets = [1.0, 0.93, 1.04, 0.94, 1.02, 0.95];
  const shoulderY = [
    height * 0.95, height * 1.04, height * 0.94,
    height * 1.05, height * 0.96, height * 1.03,
  ];
  const ringVerts = [];
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const ripple = Math.sin(t * Math.PI * 12) * striationAmp;
    const row = [];
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * Math.PI * 2;
      const rad = radius * rOffsets[s] * (1 + ripple) * (1 - t * 0.05);
      row.push(new THREE.Vector3(Math.cos(ang) * rad, t * shoulderY[s], Math.sin(ang) * rad));
    }
    ringVerts.push(row);
  }
  const apex = new THREE.Vector3(radius * 0.06, height + tipHeight, -radius * 0.04);
  const baseCenter = new THREE.Vector3(0, 0, 0);
  const positions = [];
  const pushTri = (a, b, c) => positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);

  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < sides; s++) {
      const sn = (s + 1) % sides;
      const a = ringVerts[r][s], b = ringVerts[r][sn];
      const c = ringVerts[r + 1][sn], d = ringVerts[r + 1][s];
      pushTri(a, c, b);
      pushTri(a, d, c);
    }
  }
  const topRing = ringVerts[rings];
  for (let s = 0; s < sides; s++) {
    const sn = (s + 1) % sides;
    pushTri(topRing[s], apex, topRing[sn]);
  }
  const botRing = ringVerts[0];
  for (let s = 0; s < sides; s++) {
    const sn = (s + 1) % sides;
    pushTri(baseCenter, botRing[s], botRing[sn]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

// Custom sculpted jagged spire for Acanthite dendritic clusters
function buildAcanthiteSpire(baseRadius, height, bendX, bendZ, seedOff) {
  const segs = 9;
  const sides = 5;
  const rings = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const taper = Math.pow(1 - t * 0.92, 0.72);
    const stepBulge = 1 + 0.22 * Math.sin(t * Math.PI * 5 + seedOff) * (1 - t * 0.6);
    const cx = bendX * t * t;
    const cz = bendZ * t * t;
    const row = [];
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * Math.PI * 2 + t * 0.35 + seedOff;
      const asym = 0.75 + 0.45 * hash3(s + Math.floor(seedOff * 10), i, 3);
      const rad = baseRadius * taper * stepBulge * asym;
      row.push(new THREE.Vector3(
        cx + Math.cos(ang) * rad,
        t * height + (hash3(s, i, 9) - 0.5) * 0.04 * height,
        cz + Math.sin(ang) * rad,
      ));
    }
    rings.push(row);
  }
  const tip = new THREE.Vector3(bendX, height * 1.07, bendZ);
  const bot = new THREE.Vector3(0, -0.04, 0);
  const positions = [];
  const pushTri = (a, b, c) => positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < segs; i++) {
    for (let s = 0; s < sides; s++) {
      const sn = (s + 1) % sides;
      pushTri(rings[i][s], rings[i + 1][sn], rings[i][sn]);
      pushTri(rings[i][s], rings[i + 1][s], rings[i + 1][sn]);
    }
  }
  for (let s = 0; s < sides; s++) {
    const sn = (s + 1) % sides;
    pushTri(rings[segs][s], tip, rings[segs][sn]);
    pushTri(bot, rings[0][s], rings[0][sn]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildAngularRockGeometry(rx, ry, rz, detail = 3, seedOff = 0, flatBottom = true) {
  const base = new THREE.IcosahedronGeometry(1, detail);
  const geo = base.index ? base.toNonIndexed() : base;
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = fbm3(v.x * 2.1 + seedOff, v.y * 2.1 + 3.1, v.z * 2.1 - 1.7, 4);
    const ridge = 1 - Math.abs(fbm3(v.x * 3.8 - seedOff, v.y * 3.8, v.z * 3.8 + 4.2, 3) * 2 - 1);
    const disp = 0.72 + n1 * 0.44 + ridge * 0.16;
    let x = v.x * rx * disp;
    let y = v.y * ry * disp;
    let z = v.z * rz * disp;
    if (flatBottom && y < -ry * 0.52) {
      y = -ry * 0.52 + (y + ry * 0.52) * 0.20;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildCuboctahedron(size, bevelRatio = 0.34, skew = 0.04) {
  const planes = [];
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const [x, y, z] of dirs) {
    planes.push({ normal: new THREE.Vector3(x, y, z), dist: size * (1 + (rand() - 0.5) * skew) });
  }
  const dOct = Math.sqrt(3) * size * (1 - bevelRatio);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        planes.push({ normal: new THREE.Vector3(sx, sy, sz), dist: dOct * (1 + (rand() - 0.5) * 0.07) });
      }
    }
  }
  return buildCrystalFromPlanes(planes);
}

function buildSulfurDipyramid(rx, ry, rz) {
  const planes = [
    { normal: new THREE.Vector3(0, 1, 0), dist: ry * 0.72 },
    { normal: new THREE.Vector3(0, -1, 0), dist: ry * 0.72 },
  ];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        planes.push({
          normal: new THREE.Vector3(sx / rx, sy / ry, sz / rz),
          dist: (1 / Math.hypot(1 / rx, 1 / ry, 1 / rz)) * 1.18,
        });
      }
    }
  }
  return buildCrystalFromPlanes(planes);
}

function buildHematitePlate(radius, thickness) {
  const planes = [
    { normal: new THREE.Vector3(0, 1, 0), dist: thickness * 0.5 },
    { normal: new THREE.Vector3(0, -1, 0), dist: thickness * 0.5 },
  ];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const cx = Math.cos(ang), cz = Math.sin(ang);
    const rVar = radius * (0.92 + 0.16 * rand());
    planes.push({ normal: new THREE.Vector3(cx, 0, cz), dist: rVar });
    planes.push({ normal: new THREE.Vector3(cx * 0.75, 0.66, cz * 0.75), dist: rVar * 0.72 + thickness * 0.25 });
    planes.push({ normal: new THREE.Vector3(cx * 0.75, -0.66, cz * 0.75), dist: rVar * 0.72 + thickness * 0.25 });
  }
  return buildCrystalFromPlanes(planes);
}

// ============================================================================
// 9 Specimen-Specific Sculptors (Round 2 Visual Polish after 6-Angle Audit!)
// ============================================================================
function sculptAcanthite(pushMesh) {
  const colFn = (v, n, out) => {
    const noise = fbm3(v.x * 4.2, v.y * 4.2, v.z * 4.2, 3);
    const h = THREE.MathUtils.clamp((v.y + 0.55) / 1.85, 0, 1);
    const base = new THREE.Color('#323742');
    const mid = new THREE.Color('#5a6578');
    const tip = new THREE.Color('#7393ae');
    out.copy(base).lerp(mid, THREE.MathUtils.clamp(noise * 0.8 + Math.max(0, n.y) * 0.4, 0, 1));
    if (h > 0.70 && noise > 0.46) out.lerp(tip, (h - 0.70) * 1.45);
    return out;
  };
  const mat = { name: 'Acanthite', metalness: 0.76, roughness: 0.42, mapStyle: 'pitted_metal', normalScale: 0.75 };

  // Jagged angular interlocking sulfide root cluster (no smooth underside!)
  const roots = [
    [-0.74, -0.34, 0.04, 0.34, 0.24, 0.32, 0.2, 0.4, 0.3],
    [-0.24, -0.32, -0.02, 0.42, 0.28, 0.36, -0.1, 1.1, 0.12],
    [0.28, -0.28, 0.06, 0.44, 0.30, 0.38, 0.14, 2.0, -0.15],
    [0.72, -0.26, -0.04, 0.32, 0.26, 0.30, -0.2, 0.8, -0.28],
  ];
  for (let i = 0; i < roots.length; i++) {
    const [x, y, z, rx, ry, rz, ax, ay, az] = roots[i];
    pushMesh(finalizePart(buildCuboctahedron(1, 0.42, 0.22), colFn, [x, y, z], [rx, ry, rz], [ax, ay, az]), mat);
  }

  const spears = [
    [0.52, -0.18, 0.05, 0.34, 1.44, -0.06, 0.3, -0.14, 0.08, 0.04],
    [0.24, -0.22, 0.14, 0.28, 1.15, 0.12, 1.1, 0.08, -0.05, 0.06],
    [-0.08, -0.24, 0.06, 0.27, 1.02, -0.08, 2.2, 0.16, -0.06, -0.04],
    [-0.42, -0.28, 0.10, 0.25, 0.96, 0.14, 0.7, 0.22, -0.08, 0.05],
    [-0.72, -0.34, -0.04, 0.23, 0.78, -0.12, 1.8, 0.30, -0.06, -0.04],
    [-0.98, -0.40, 0.08, 0.20, 0.64, 0.10, 2.9, 0.42, -0.05, 0.03],
    [0.82, -0.24, -0.06, 0.25, 0.88, -0.14, 2.4, -0.38, 0.09, -0.04],
    [0.64, 0.42, -0.08, 0.22, 0.74, -0.20, 0.8, -0.25, 0.06, -0.05],
    [0.36, 0.28, -0.18, 0.21, 0.78, -0.26, 1.9, -0.08, 0.04, -0.07],
    [-0.24, -0.26, -0.24, 0.22, 0.82, -0.28, 0.4, 0.18, -0.05, -0.06],
    [0.08, -0.28, -0.26, 0.23, 0.88, -0.25, 2.7, -0.04, 0.02, -0.08],
    [0.44, -0.32, 0.28, 0.20, 0.68, 0.32, 1.5, -0.24, 0.05, 0.07],
    [-0.56, -0.32, -0.22, 0.19, 0.64, -0.24, 2.1, 0.28, -0.04, -0.05],
  ];
  for (let i = 0; i < spears.length; i++) {
    const [x, y, z, rad, h, rx, ry, rz, bx, bz] = spears[i];
    pushMesh(finalizePart(buildAcanthiteSpire(rad, h, bx, bz, i * 1.37), colFn, [x, y, z], [1, 1, 1], [rx, ry, rz]), mat);
  }
  for (let i = 0; i < 20; i++) {
    const t = i / 20;
    const x = -0.98 + t * 1.96;
    const y = -0.36 + Math.sin(t * Math.PI) * 0.28 + (rand() - 0.5) * 0.16;
    const z = (rand() - 0.5) * 0.64;
    const g = buildAcanthiteSpire(randRange(0.11, 0.19), randRange(0.32, 0.64), randRange(-0.07, 0.07), randRange(-0.07, 0.07), 20 + i * 0.9);
    pushMesh(finalizePart(g, colFn, [x, y, z], [1, 1, 1], [randRange(-0.55, 0.55), randRange(0, Math.PI * 2), randRange(-0.55, 0.55)]), mat);
  }
}

function sculptQuartz(pushMesh) {
  // Natural rocky crystalline quartz base (cool slate-gray/milky quartz so crisp crystals pop!)
  const baseColFn = (v, n, out) => {
    const k = fbm3(v.x * 3.8, v.y * 3.8, v.z * 3.8, 3);
    out.set('#8fa1b2').lerp(new THREE.Color('#c8d4df'), THREE.MathUtils.clamp(k * 0.72 + Math.max(0, n.y) * 0.35, 0, 1));
    return out;
  };
  const baseMat = { name: 'QuartzMatrix', metalness: 0.02, roughness: 0.58, mapStyle: 'pisolitic', normalScale: 0.55 };
  pushMesh(finalizePart(buildAngularRockGeometry(1.08, 0.32, 0.82, 3, 2.7, true), baseColFn, [0, -0.34, 0]), baseMat);

  // Crisp smoky-ice / clear vitreous quartz prisms with sharp edge contrast against studio background
  const crystalColFn = (v, n, out) => {
    const h = THREE.MathUtils.clamp((v.y + 0.30) / 1.45, 0, 1);
    const facetTone = 0.78 + 0.22 * Math.abs(n.x * 0.7 + n.y * 0.5 - n.z * 0.4);
    out.set('#9cb2c5').lerp(new THREE.Color('#e3eff8'), Math.pow(h, 0.65)).multiplyScalar(facetTone);
    return out;
  };
  const crystalMat = {
    name: 'QuartzCrystal',
    metalness: 0.04,
    roughness: 0.07,
    transmission: 0.48,
    ior: 1.544,
    opacity: 0.92,
    mapStyle: 'striated',
    normalScale: 0.32,
  };

  const heroes = [
    [-0.52, -0.32, 0.16, 0.25, 1.08, 0.32, 0.06, 0.3, 0.08],
    [0.14, -0.24, -0.10, 0.23, 1.28, 0.34, -0.12, 1.4, -0.16],
    [0.54, -0.26, -0.16, 0.26, 1.16, 0.35, -0.14, 2.1, -0.24],
    [0.16, -0.14, 0.18, 0.22, 1.06, 0.30, 0.44, 0.8, -0.58],
    [-0.12, -0.26, 0.26, 0.24, 0.92, 0.28, 0.28, 1.9, 0.24],
    [-0.78, -0.34, -0.06, 0.17, 0.72, 0.23, -0.18, 0.6, 0.34],
    [0.70, -0.30, 0.24, 0.18, 0.68, 0.22, 0.36, 2.5, -0.44],
    [-0.24, -0.30, -0.36, 0.19, 0.84, 0.25, -0.36, 1.1, 0.15],
    [0.34, -0.30, 0.42, 0.16, 0.62, 0.20, 0.52, 1.2, -0.28],
  ];
  for (const [x, y, z, r, h, tip, rx, ry, rz] of heroes) {
    pushMesh(finalizePart(buildQuartzPrismGeometry(r, h, tip, 0.008), crystalColFn, [x, y, z], [1, 1, 1], [rx, ry, rz]), crystalMat);
  }

  for (let i = 0; i < 26; i++) {
    const ang = (i / 26) * Math.PI * 2 + randRange(-0.15, 0.15);
    const dist = randRange(0.28, 0.94);
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist * 0.76;
    const tilt = randRange(0.32, 0.85);
    const g = buildQuartzPrismGeometry(randRange(0.08, 0.15), randRange(0.26, 0.58), randRange(0.10, 0.18), 0.006);
    pushMesh(finalizePart(g, crystalColFn, [x, -0.30 + randRange(-0.04, 0.12), z], [1, 1, 1], [Math.sin(ang) * tilt, randRange(0, 6.28), -Math.cos(ang) * tilt]), crystalMat);
  }
}

function sculptGalena(pushMesh) {
  const galenaColFn = (v, n, out) => {
    const noise = fbm3(v.x * 4.5, v.y * 4.5, v.z * 4.5, 3);
    const dark = new THREE.Color('#667182');
    const bright = new THREE.Color('#c2cddb');
    out.copy(dark).lerp(bright, THREE.MathUtils.clamp(0.45 + noise * 0.42 + Math.max(0, n.y) * 0.25, 0, 1));
    return out;
  };
  // Clean mirror-metallic lead-silver cleavage (normalScale 0.35, zero zebra striping!)
  const galenaMat = { name: 'Galena', metalness: 0.93, roughness: 0.17, mapStyle: 'cleavage', normalScale: 0.35 };

  const pyriteColFn = (v, _n, out) => {
    const k = fbm3(v.x * 8, v.y * 8, v.z * 8, 2);
    out.set('#b89235').lerp(new THREE.Color('#e5c868'), k);
    return out;
  };
  const pyriteMat = { name: 'PyriteAccent', metalness: 0.90, roughness: 0.22, mapStyle: 'cleavage', normalScale: 0.28 };

  const cubes = [
    [-0.12, 0.10, 0.06, 0.46, 0.34, 0.22, 0.45, 0.14],
    [-0.24, 0.56, -0.04, 0.34, 0.38, -0.18, 1.05, 0.26],
    [-0.14, 0.92, -0.10, 0.24, 0.36, 0.15, 0.22, -0.18],
    [-0.64, 0.24, 0.18, 0.30, 0.31, 0.32, 0.82, 0.42],
    [-0.86, 0.36, 0.02, 0.24, 0.35, -0.12, 1.44, 0.35],
    [0.24, -0.06, 0.16, 0.35, 0.30, 0.16, -0.35, -0.22],
    [0.64, -0.16, 0.06, 0.32, 0.35, -0.24, 0.62, -0.30],
    [0.82, 0.08, -0.08, 0.24, 0.38, 0.28, 1.18, -0.16],
    [-0.30, -0.24, 0.24, 0.31, 0.29, -0.20, 0.18, 0.12],
    [-0.18, -0.14, -0.32, 0.33, 0.33, 0.25, 2.05, -0.12],
    [0.18, 0.24, -0.28, 0.29, 0.36, -0.30, 1.65, 0.20],
    [-0.48, 0.68, -0.16, 0.22, 0.37, 0.20, 0.72, 0.30],
    [0.44, -0.30, -0.18, 0.27, 0.32, 0.14, 2.40, -0.24],
    [-0.56, -0.22, -0.14, 0.26, 0.34, -0.18, 1.25, 0.22],
  ];
  for (const [x, y, z, s, bev, rx, ry, rz] of cubes) {
    pushMesh(finalizePart(buildCuboctahedron(s, bev, 0.06), galenaColFn, [x, y, z], [1, 1, 1], [rx, ry, rz]), galenaMat);
  }

  const creviceCenters = [
    [-0.44, -0.04, 0.30], [0.06, -0.28, 0.30], [0.46, -0.02, 0.26],
    [-0.34, 0.34, 0.26], [0.08, 0.38, 0.16], [0.44, -0.26, 0.16],
    [-0.10, -0.32, -0.18], [0.36, 0.10, -0.22], [-0.52, 0.06, -0.20],
  ];
  for (const [cx, cy, cz] of creviceCenters) {
    for (let k = 0; k < 5; k++) {
      const g = buildCuboctahedron(randRange(0.058, 0.10), 0.22, 0.05);
      pushMesh(
        finalizePart(g, pyriteColFn, [cx + randRange(-0.12, 0.12), cy + randRange(-0.1, 0.1), cz + randRange(-0.1, 0.1)], [1, 1, 1], [randRange(0, 3.14), randRange(0, 3.14), randRange(0, 3.14)]),
        pyriteMat,
      );
    }
  }
}

function sculptNativeGold(pushMesh) {
  const goldColFn = (v, n, out) => {
    const ao = fbm3(v.x * 4.5, v.y * 4.5, v.z * 4.5, 3);
    const deep = new THREE.Color('#a4761c');
    const rich = new THREE.Color('#e2b339');
    const bright = new THREE.Color('#f7da74');
    const t = THREE.MathUtils.clamp(ao * 0.72 + Math.max(0, n.y) * 0.32, 0, 1);
    out.copy(deep).lerp(rich, Math.min(1, t * 1.35));
    if (t > 0.65) out.lerp(bright, (t - 0.65) * 1.4);
    return out;
  };
  const goldMat = { name: 'NativeGold', metalness: 0.96, roughness: 0.24, mapStyle: 'pitted_metal', normalScale: 0.45 };

  // Sculpted crystalline gold leaf/dendrite with branching silhouette
  const corePlates = [
    [0.0, 0.0, 0.0, 0.38, 0.82, 0.19, 0.06, 0.15, 0.04],
    [-0.12, 0.56, 0.04, 0.34, 0.56, 0.18, -0.10, -0.22, 0.14],
    [0.08, -0.52, -0.02, 0.35, 0.52, 0.19, 0.12, 0.28, -0.08],
    [0.18, 0.94, -0.04, 0.22, 0.36, 0.15, -0.14, 0.4, -0.18],
    [-0.32, 0.72, 0.02, 0.22, 0.28, 0.12, 0.12, -0.3, 0.42],
    [0.34, 0.36, -0.04, 0.24, 0.30, 0.13, -0.15, 0.3, -0.38],
  ];
  for (const [x, y, z, rx, ry, rz, ax, ay, az] of corePlates) {
    pushMesh(finalizePart(buildAngularRockGeometry(rx, ry, rz, 3, x * 7 + y * 5, false), goldColFn, [x, y, z], [1, 1, 1], [ax, ay, az]), goldMat);
  }

  for (let i = 0; i < 46; i++) {
    const h = randRange(-0.92, 1.12);
    const widthEnv = 0.64 * (1 - Math.abs(h) * 0.38);
    const x = randRange(-widthEnv, widthEnv);
    const z = randRange(-0.22, 0.22) * (1 - Math.abs(h) * 0.3);
    const leaf = buildCuboctahedron(randRange(0.10, 0.23), randRange(0.42, 0.62), 0.18);
    const scale = [randRange(0.85, 1.5), randRange(0.85, 1.6), randRange(0.24, 0.52)];
    pushMesh(
      finalizePart(leaf, goldColFn, [x, h, z], scale, [randRange(-0.6, 0.6), randRange(-0.8, 0.8), randRange(-0.7, 0.7)]),
      goldMat,
    );
  }
}

function sculptBauxite(pushMesh) {
  const rockColFn = (v, n, out) => {
    const n1 = fbm3(v.x * 4.2 + 1.2, v.y * 4.2, v.z * 4.2 + 2.4, 4);
    const n2 = fbm3(v.x * 11.5, v.y * 11.5, v.z * 11.5, 3);
    const rust = new THREE.Color('#893c22');
    const clay = new THREE.Color('#a65432');
    const dark = new THREE.Color('#532214');
    out.copy(dark).lerp(rust, THREE.MathUtils.clamp(n1 * 1.15, 0, 1));
    out.lerp(clay, THREE.MathUtils.clamp(n2 * 0.48 + Math.max(0, n.y) * 0.18, 0, 1));
    return out;
  };
  const bauxiteMat = { name: 'BauxiteLaterite', metalness: 0.02, roughness: 0.94, mapStyle: 'pisolitic', normalScale: 0.95 };

  const body = buildAngularRockGeometry(1.18, 0.72, 0.76, 4, 4.1, true);
  const bPos = body.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i), y = bPos.getY(i), z = bPos.getZ(i);
    const taper = x > 0 ? Math.max(0.45, 1 - x * 0.34) : 1.0;
    bPos.setXYZ(i, x, y * taper, z * (0.85 + 0.15 * taper));
  }
  body.computeVertexNormals();
  pushMesh(finalizePart(body, rockColFn, [0, 0, 0]), bauxiteMat);

  // Harmonized natural ferric-oxide pisolites deeply embedded into the laterite skin (no bright beads!)
  const pisoliteGeo = new THREE.IcosahedronGeometry(1, 1);
  const pisoliteColors = ['#5b2215', '#76301c', '#8f3f25', '#491a10', '#9f4d2c', '#6c2b19'];
  const used = [];
  for (let attempt = 0; attempt < 540 && used.length < 150; attempt++) {
    const idx = Math.floor(rand() * bPos.count);
    const px = bPos.getX(idx), py = bPos.getY(idx), pz = bPos.getZ(idx);
    if (py < -0.34) continue;
    const p = new THREE.Vector3(px, py, pz);
    if (used.some((u) => u.distanceToSquared(p) < 0.011)) continue;
    used.push(p);
    const r = randRange(0.026, 0.068);
    const pCol = new THREE.Color(pisoliteColors[Math.floor(rand() * pisoliteColors.length)]);
    const inset = p.clone().multiplyScalar(0.94); // deeply embedded in matrix
    pushMesh(
      finalizePart(pisoliteGeo, (_v, _n, out) => out.copy(pCol), [inset.x, inset.y, inset.z], [r, r * randRange(0.75, 1.1), r], [randRange(0, 6.28), randRange(0, 6.28), 0]),
      bauxiteMat,
    );
  }
}

function sculptFluorite(pushMesh) {
  const matColFn = (v, n, out) => {
    const k = fbm3(v.x * 4.5, v.y * 4.5, v.z * 4.5, 4);
    const cream = new THREE.Color('#d2d0c4');
    const mica = new THREE.Color('#bfb86b');
    out.copy(cream).lerp(mica, THREE.MathUtils.clamp(k * 0.72 + Math.max(0, n.y) * 0.45, 0, 1));
    return out;
  };
  const matrixMat = { name: 'MicaceousMatrix', metalness: 0.14, roughness: 0.64, mapStyle: 'pisolitic', normalScale: 0.65 };
  pushMesh(finalizePart(buildAngularRockGeometry(1.24, 0.42, 0.84, 3, 6.2, true), matColFn, [0, -0.34, 0], [1, 1, 1], [0, 0.12, -0.05]), matrixMat);

  const flakeGeo = buildHematitePlate(0.14, 0.032);
  for (let i = 0; i < 36; i++) {
    const x = randRange(-1.05, 1.05);
    const z = randRange(-0.62, 0.62);
    if (Math.hypot(x, z) < 0.36) continue;
    pushMesh(
      finalizePart(flakeGeo, (_v, _n, out) => out.set('#d2cb7e'), [x, -0.04 + randRange(-0.08, 0.08), z], [randRange(0.7, 1.3), 1, randRange(0.7, 1.3)], [randRange(-0.7, 0.7), randRange(0, 6.28), randRange(-0.7, 0.7)]),
      { name: 'MuscoviteFlake', metalness: 0.25, roughness: 0.34, mapStyle: 'cleavage', normalScale: 0.25 },
    );
  }

  // Deep emerald-green translucent cuboctahedral Fluorite with isotropic micro-etched sheen (ZERO waffle!)
  const fluorColFn = (v, n, out) => {
    const edge = 1 - Math.abs(n.y);
    const deep = new THREE.Color('#095333');
    const glow = new THREE.Color('#1f9c60');
    out.copy(deep).lerp(glow, THREE.MathUtils.clamp(edge * 0.48 + (v.y + 0.1) * 0.45, 0, 1));
    return out;
  };
  const fluorMat = {
    name: 'FluoriteEmerald',
    metalness: 0.02,
    roughness: 0.16,
    transmission: 0.56,
    ior: 1.434,
    opacity: 0.92,
    mapStyle: 'etched_glass',
    normalScale: 0.25,
  };
  pushMesh(finalizePart(buildCuboctahedron(0.54, 0.44, 0.04), fluorColFn, [0.02, 0.35, 0.04], [1, 1.04, 1], [0.10, 0.52, -0.06]), fluorMat);
  pushMesh(finalizePart(buildCuboctahedron(0.27, 0.40, 0.05), fluorColFn, [-0.14, 0.03, 0.38], [1, 0.88, 1], [0.16, 0.15, 0.10]), fluorMat);
  pushMesh(finalizePart(buildCuboctahedron(0.29, 0.42, 0.05), fluorColFn, [0.36, 0.14, -0.18], [1, 0.95, 1], [-0.12, 0.88, -0.18]), fluorMat);
}

function sculptHematite(pushMesh) {
  const hemColFn = (v, n, out) => {
    const k = fbm3(v.x * 5, v.y * 5, v.z * 5, 3);
    const dark = new THREE.Color('#2b3039');
    const steel = new THREE.Color('#6b778a');
    out.copy(dark).lerp(steel, THREE.MathUtils.clamp(0.35 + k * 0.45 + Math.max(0, n.y) * 0.3, 0, 1));
    return out;
  };
  // Mirror-black specular metallic plates (clean cleavage normalScale 0.30, zero zebra stripes!)
  const hemMat = { name: 'SpecularHematite', metalness: 0.93, roughness: 0.14, mapStyle: 'cleavage', normalScale: 0.30 };

  const plates = [
    [0.0, 0.05, 0.0, 0.74, 0.25, 0.75, 0.25, 0.20],
    [0.34, 0.18, -0.14, 0.64, 0.22, 1.05, -0.55, -0.35],
    [-0.36, 0.22, -0.08, 0.62, 0.20, 0.92, 0.75, 0.42],
    [-0.56, -0.12, 0.34, 0.50, 0.22, 1.25, 0.42, 0.18],
    [0.48, -0.18, 0.36, 0.44, 0.18, 1.18, -0.82, -0.25],
    [0.05, 0.36, -0.42, 0.56, 0.20, 1.38, 0.12, -0.10],
    [-0.12, -0.22, 0.16, 0.52, 0.22, 0.45, -0.30, 0.22],
    [0.64, -0.26, 0.05, 0.36, 0.16, 0.88, -1.15, 0.32],
    [-0.64, 0.02, -0.34, 0.42, 0.17, 1.12, 1.10, -0.22],
    [0.10, -0.15, -0.34, 0.46, 0.18, 0.58, 1.45, -0.18],
  ];
  for (const [x, y, z, r, t, rx, ry, rz] of plates) {
    pushMesh(finalizePart(buildHematitePlate(r, t), hemColFn, [x, y, z], [1, 1, 1], [rx, ry, rz]), hemMat);
  }
}

function sculptSulfur(pushMesh) {
  const rockColFn = (v, _n, out) => {
    const k = fbm3(v.x * 4, v.y * 4, v.z * 4, 3);
    out.set('#86816f').lerp(new THREE.Color('#bab49e'), k);
    return out;
  };
  const rockMat = { name: 'MarlMatrix', metalness: 0.02, roughness: 0.90, mapStyle: 'pisolitic', normalScale: 0.75 };
  const base = buildAngularRockGeometry(1.06, 0.68, 0.72, 3, 8.4, true);
  pushMesh(finalizePart(base, rockColFn, [0, -0.14, 0]), rockMat);

  const sulColFn = (v, n, out) => {
    const k = fbm3(v.x * 5, v.y * 5, v.z * 5, 2);
    const deep = new THREE.Color('#bfa40b');
    const lemon = new THREE.Color('#f7e43b');
    out.copy(deep).lerp(lemon, THREE.MathUtils.clamp(0.45 + k * 0.45 + Math.max(0, n.y) * 0.25, 0, 1));
    return out;
  };
  // Glossy translucent resinous-vitreous lemon-yellow crystals (isotropic etched_glass, zero waffle!)
  const sulMat = {
    name: 'NativeSulfur',
    metalness: 0.02,
    roughness: 0.15,
    transmission: 0.36,
    ior: 1.96,
    opacity: 0.94,
    mapStyle: 'etched_glass',
    normalScale: 0.22,
  };
  const bPos = base.attributes.position;
  const placed = [];
  for (let attempt = 0; attempt < 440 && placed.length < 74; attempt++) {
    const idx = Math.floor(rand() * bPos.count);
    const x = bPos.getX(idx), y = bPos.getY(idx) - 0.14, z = bPos.getZ(idx);
    if (y < -0.35 || (x > 0.62 && y < 0.02)) continue;
    const p = new THREE.Vector3(x, y, z);
    if (placed.some((u) => u.distanceToSquared(p) < 0.028)) continue;
    placed.push(p);
    const sc = randRange(0.12, 0.28);
    const g = buildSulfurDipyramid(sc * randRange(0.75, 1.05), sc * randRange(1.0, 1.45), sc * randRange(0.72, 1.0));
    pushMesh(
      finalizePart(g, sulColFn, [x, y + 0.04, z], [1, 1, 1], [randRange(-0.8, 0.8), randRange(0, 6.28), randRange(-0.8, 0.8)]),
      sulMat,
    );
  }
}

function sculptGraphite(pushMesh) {
  const graphColFn = (v, n, out) => {
    const k = fbm3(v.x * 4.8, v.y * 4.8, v.z * 4.8, 3);
    const dark = new THREE.Color('#23272d');
    const silver = new THREE.Color('#687280');
    out.copy(dark).lerp(silver, THREE.MathUtils.clamp(0.28 + k * 0.45 + Math.abs(n.z) * 0.28 + Math.max(0, n.y) * 0.22, 0, 1));
    return out;
  };
  const graphMat = { name: 'GraphiteFoliated', metalness: 0.76, roughness: 0.30, mapStyle: 'foliated', normalScale: 0.65 };

  // Sculpted angular terraced foliated Graphite slab (broken stepped cleavage blocks — NO concentric oval rings!)
  const mainBody = buildAngularRockGeometry(0.76, 1.08, 0.38, 4, 14.3, false);
  // Carve flat sheared cleavage steps along the slab faces
  const gp = mainBody.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), y = gp.getY(i), z = gp.getZ(i);
    // Pointed diamond-rhombic outline matching real New Hampshire graphite mass
    const taper = Math.max(0.24, 1 - Math.abs(y) * 0.56);
    const shearX = x * taper + y * 0.14;
    const stepZ = Math.round(z * 11) / 11 * 0.45 + z * 0.55;
    gp.setXYZ(i, shearX, y, stepZ);
  }
  mainBody.computeVertexNormals();
  pushMesh(finalizePart(mainBody, graphColFn, [0, 0, 0]), graphMat);

  // Overlapping broken cleaved graphite plates & stepped ridges on flanks
  const plates = [
    [-0.14, 0.24, 0.18, 0.42, 0.68, 0.08, 0.06, 0.12, -0.22],
    [0.18, -0.14, 0.16, 0.38, 0.64, 0.07, -0.04, -0.10, -0.20],
    [-0.08, -0.26, -0.18, 0.44, 0.62, 0.08, 0.05, -0.14, -0.18],
    [0.12, 0.28, -0.17, 0.36, 0.58, 0.07, -0.06, 0.10, -0.24],
    [-0.36, -0.04, 0.06, 0.24, 0.56, 0.09, 0.08, 0.24, -0.16],
    [0.36, -0.08, -0.04, 0.26, 0.52, 0.09, -0.08, -0.22, -0.20],
  ];
  for (let i = 0; i < plates.length; i++) {
    const [x, y, z, rx, ry, rz, ax, ay, az] = plates[i];
    const p = buildHematitePlate(1, 0.22);
    pushMesh(finalizePart(p, graphColFn, [x, y, z], [rx, ry, rz * 4], [Math.PI / 2 + ax, ay, az]), graphMat);
  }
}

const CUSTOM_SCULPTORS = {
  acanthite: sculptAcanthite,
  quartz: sculptQuartz,
  galena: sculptGalena,
  'native-gold': sculptNativeGold,
  bauxite: sculptBauxite,
  fluorite: sculptFluorite,
  hematite: sculptHematite,
  sulfur: sculptSulfur,
  graphite: sculptGraphite,
};

// ============================================================================
// Rich glTF 2.0 Binary (.glb) Exporter
// ============================================================================
function exportGLB(model, parts) {
  const binary = [];
  const views = [];
  const accessors = [];
  const primitives = [];
  const materials = [];
  const images = [];
  const textures = [];
  const samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
  const extensionsUsed = new Set();
  let offset = 0;

  function appendBuffer(buf, target) {
    const index = views.length;
    const view = { buffer: 0, byteOffset: offset, byteLength: buf.length };
    if (target) view.target = target;
    views.push(view);
    binary.push(buf);
    offset += buf.length;
    const pad = (4 - (offset % 4)) % 4;
    if (pad) {
      binary.push(Buffer.alloc(pad));
      offset += pad;
    }
    return index;
  }

  function appendTyped(array, type, itemSize, componentType, target) {
    const buf = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
    const bv = appendBuffer(buf, target);
    const entry = { bufferView: bv, componentType, count: array.length / itemSize, type };
    if (type === 'VEC3') {
      entry.min = [Infinity, Infinity, Infinity];
      entry.max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < array.length; i++) {
        const j = i % 3;
        if (array[i] < entry.min[j]) entry.min[j] = array[i];
        if (array[i] > entry.max[j]) entry.max[j] = array[i];
      }
    }
    accessors.push(entry);
    return accessors.length - 1;
  }

  function appendPngTexture(pngBuf) {
    const bv = appendBuffer(pngBuf, undefined);
    const imgIdx = images.length;
    images.push({ bufferView: bv, mimeType: 'image/png' });
    const texIdx = textures.length;
    textures.push({ sampler: 0, source: imgIdx });
    return texIdx;
  }

  const batches = new Map();
  for (const part of parts) {
    const m = part.material;
    const key = m.name;
    if (!batches.has(key)) {
      batches.set(key, { material: m, positions: [], normals: [], colors: [], uvs: [] });
    }
    const batch = batches.get(key);
    const pos = part.geometry.attributes.position;
    const norm = part.geometry.attributes.normal;
    const col = part.geometry.attributes.color;
    const uv = part.geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      batch.positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      batch.normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      batch.colors.push(col.getX(i), col.getY(i), col.getZ(i));
      batch.uvs.push(uv.getX(i), uv.getY(i));
    }
  }

  for (const batch of batches.values()) {
    const m = batch.material;
    const maps = buildNormalAndRoughnessMaps(m.mapStyle || 'pitted_metal', m.roughness, m.metalness, 128);
    const normalTex = appendPngTexture(maps.normalPng);
    const mrTex = appendPngTexture(maps.mrPng);

    const matDef = {
      name: m.name,
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, m.opacity ?? 1],
        metallicFactor: 1.0,
        roughnessFactor: 1.0,
        metallicRoughnessTexture: { index: mrTex },
      },
      normalTexture: { index: normalTex, scale: m.normalScale ?? 0.65 },
      doubleSided: false,
    };
    if (m.transmission && m.transmission > 0) {
      extensionsUsed.add('KHR_materials_transmission');
      extensionsUsed.add('KHR_materials_ior');
      matDef.extensions = {
        KHR_materials_transmission: { transmissionFactor: m.transmission },
        KHR_materials_ior: { ior: m.ior ?? 1.52 },
      };
    }
    const matIndex = materials.length;
    materials.push(matDef);

    const posAcc = appendTyped(new Float32Array(batch.positions), 'VEC3', 3, 5126, 34962);
    const normAcc = appendTyped(new Float32Array(batch.normals), 'VEC3', 3, 5126, 34962);
    const colAcc = appendTyped(new Float32Array(batch.colors), 'VEC3', 3, 5126, 34962);
    const uvAcc = appendTyped(new Float32Array(batch.uvs), 'VEC2', 2, 5126, 34962);

    primitives.push({
      attributes: { POSITION: posAcc, NORMAL: normAcc, COLOR_0: colAcc, TEXCOORD_0: uvAcc },
      material: matIndex,
      mode: 4,
    });
  }

  const doc = {
    asset: {
      version: '2.0',
      generator: 'ChemDex custom mineral sculptor 2026-12',
      copyright: 'ChemDex — custom sculpted geological morphology',
    },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: model.name }],
    meshes: [{ primitives }],
    materials,
    textures,
    images,
    samplers,
    accessors,
    bufferViews: views,
    buffers: [{ byteLength: offset }],
    extras: {
      mineral: model.name,
      formula: model.formula,
      crystalSystem: model.crystalSystem,
      source: model.source,
      disclaimer: model.disclaimer,
    },
  };
  if (extensionsUsed.size > 0) doc.extensionsUsed = [...extensionsUsed];

  let json = Buffer.from(JSON.stringify(doc));
  const jsonPad = (4 - (json.length % 4)) % 4;
  if (jsonPad) json = Buffer.concat([json, Buffer.alloc(jsonPad, 32)]);

  const bin = Buffer.concat(binary);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8);
  jh.writeUInt32LE(json.length, 0);
  jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8);
  bh.writeUInt32LE(bin.length, 0);
  bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jh, json, bh, bin]);
}

const idsArg = process.argv.find((a) => a.startsWith('--ids='))?.slice(6);
const targetIds = idsArg ? idsArg.split(',') : Object.keys(CUSTOM_SCULPTORS);

const stats = [];
for (const model of catalog.models) {
  if (!targetIds.includes(model.id)) continue;
  const sculptor = CUSTOM_SCULPTORS[model.id];
  if (!sculptor) continue;

  seed = [...model.id].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 17);
  const parts = [];
  sculptor((geometry, material) => parts.push({ geometry, material }));

  const totalBox = new THREE.Box3();
  for (const p of parts) {
    p.geometry.computeBoundingBox();
    totalBox.union(p.geometry.boundingBox);
  }
  const center = totalBox.getCenter(new THREE.Vector3());
  const size = totalBox.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const normScale = 2.0 / maxDim;
  const normMat = new THREE.Matrix4()
    .makeScale(normScale, normScale, normScale)
    .multiply(new THREE.Matrix4().makeTranslation(-center.x, -totalBox.min.y, -center.z));

  for (const p of parts) {
    p.geometry.applyMatrix4(normMat);
    p.geometry.computeVertexNormals();
  }

  const bytes = exportGLB(model, parts);
  await fs.writeFile(path.join(output, `${model.id}.glb`), bytes);
  const triangles = parts.reduce((sum, p) => sum + p.geometry.attributes.position.count / 3, 0);
  stats.push({ id: model.id, materials: new Set(parts.map((p) => p.material.name)).size, triangles, bytes: bytes.length });
  for (const p of parts) p.geometry.dispose();
}

console.log(JSON.stringify({ sculpted: stats.length, stats }, null, 2));
