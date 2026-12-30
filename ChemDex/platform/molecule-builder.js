import * as THREE from "three";
import { escape, toast } from "./common.js";
import { CPK_COLORS } from "./viewer-canvas.js";

// ============================================================================
// ATOMIC DATA, ELECTRONEGATIVITY, COVALENT RADII & KNOWN MOLECULES
// ============================================================================
const ATOM_PALETTE = [
  { elem: "C", name: "Carbon", valence: 4, mass: 12.011, en: 2.55, r: 0.43, vdw: 0.92, color: "#334155", text: "#ffffff" },
  { elem: "H", name: "Hydrogen", valence: 1, mass: 1.008, en: 2.20, r: 0.27, vdw: 0.64, color: "#f1f5f9", text: "#0f172a" },
  { elem: "O", name: "Oxygen", valence: 2, mass: 15.999, en: 3.44, r: 0.39, vdw: 0.82, color: "#ef4444", text: "#ffffff" },
  { elem: "N", name: "Nitrogen", valence: 3, mass: 14.007, en: 3.04, r: 0.40, vdw: 0.85, color: "#3b82f6", text: "#ffffff" },
  { elem: "Cl", name: "Chlorine", valence: 1, mass: 35.45, en: 3.16, r: 0.49, vdw: 0.96, color: "#22c55e", text: "#052e16" },
  { elem: "S", name: "Sulfur", valence: 2, mass: 32.06, en: 2.58, r: 0.51, vdw: 0.98, color: "#eab308", text: "#1e293b" },
  { elem: "P", name: "Phosphorus", valence: 3, mass: 30.974, en: 2.19, r: 0.50, vdw: 0.98, color: "#f97316", text: "#ffffff" },
  { elem: "F", name: "Fluorine", valence: 1, mass: 18.998, en: 3.98, r: 0.35, vdw: 0.78, color: "#84cc16", text: "#1a2e05" },
  { elem: "Br", name: "Bromine", valence: 1, mass: 79.904, en: 2.96, r: 0.54, vdw: 1.02, color: "#b45309", text: "#ffffff" },
];

const ATOM_INFO = Object.fromEntries(ATOM_PALETTE.map((a) => [a.elem, a]));

const KNOWN_MOLECULES = {
  H2: { name: "Hydrogen (H₂)", geometry: "Đường thẳng", angle: "180°", hybrid: "s–s", polarity: "Không phân cực", note: "Liên kết cộng hóa trị không cực H—H (1 σ)." },
  O2: { name: "Oxygen (O₂)", geometry: "Đường thẳng", angle: "180°", hybrid: "sp²", polarity: "Không phân cực", note: "Liên kết đôi O=O gồm 1 liên kết σ và 1 liên kết π." },
  N2: { name: "Nitrogen (N₂)", geometry: "Đường thẳng", angle: "180°", hybrid: "sp", polarity: "Không phân cực", note: "Liên kết ba N≡N rất bền (945 kJ/mol), trơ ở nhiệt độ thường." },
  Cl2: { name: "Chlorine (Cl₂)", geometry: "Đường thẳng", angle: "180°", hybrid: "p–p", polarity: "Không phân cực", note: "Liên kết đơn Cl—Cl đối xứng." },
  HCl: { name: "Hydrogen chloride (HCl)", geometry: "Đường thẳng", angle: "180°", hybrid: "sp³", polarity: "Phân cực mạnh", note: "Cặp e dùng chung lệch mạnh về phía Cl (Δχ = 0,96)." },
  H2O: { name: "Nước (H₂O)", geometry: "Hình góc (chữ V)", angle: "104,5°", hybrid: "sp³", polarity: "Phân cực mạnh (1,85 D)", note: "Nguyên tử O lai hóa sp³ có 2 cặp electron chưa liên kết ép góc H—O—H xuống 104,5°." },
  H2O2: { name: "Hydrogen peroxide (H₂O₂)", geometry: "Gấp khúc không phẳng", angle: "94,8° / 111°", hybrid: "sp³", polarity: "Phân cực mạnh (1,57 D)", note: "Chứa cầu nối peroxide —O—O— kém bền, dễ phân hủy thành H₂O và O₂." },
  H2S: { name: "Hydrogen sulfide (H₂S)", geometry: "Hình góc (chữ V)", angle: "92,1°", hybrid: "sp³", polarity: "Phân cực yếu", note: "Tương tự nước nhưng nguyên tử S lớn hơn, góc liên kết gần 92°." },
  NH3: { name: "Ammonia (NH₃)", geometry: "Chóp tam giác", angle: "107,0°", hybrid: "sp³", polarity: "Phân cực (1,47 D)", note: "Nguyên tử N lai hóa sp³ còn 1 cặp electron tự do đẩy 3 liên kết N—H." },
  CH4: { name: "Methane (CH₄)", geometry: "Tứ diện đều", angle: "109,5°", hybrid: "sp³", polarity: "Không phân cực (0 D)", note: "Alkane đơn giản nhất: 4 liên kết C—H hoàn toàn đối xứng." },
  CO2: { name: "Carbon dioxide (CO₂)", geometry: "Đường thẳng", angle: "180°", hybrid: "sp", polarity: "Không phân cực (0 D)", note: "Hai liên kết đôi O=C=O ngược chiều nhau nên tổng momen lưỡng cực bằng 0." },
  SO2: { name: "Sulfur dioxide (SO₂)", geometry: "Hình góc (chữ V)", angle: "119°", hybrid: "sp²", polarity: "Phân cực (1,62 D)", note: "Nguyên tử S còn 1 cặp electron tự do làm phân tử gấp khúc chữ V." },
  C2H6: { name: "Ethane (C₂H₆)", geometry: "Hai tứ diện nối nhau", angle: "109,5°", hybrid: "sp³", polarity: "Không phân cực", note: "Alkane no có 1 liên kết đơn C—C tự do quay quanh trục." },
  C2H4: { name: "Ethene / Ethylene (C₂H₄)", geometry: "Phẳng tam giác", angle: "120°", hybrid: "sp²", polarity: "Không phân cực", note: "Alkene đơn giản nhất với 1 nối đôi C=C (1 σ + 1 π); cả 6 nguyên tử đồng phẳng." },
  C2H2: { name: "Ethyne / Acetylene (C₂H₂)", geometry: "Đường thẳng", angle: "180°", hybrid: "sp", polarity: "Không phân cực", note: "Alkyne chứa liên kết ba C≡C (1 σ + 2 π); cả 4 nguyên tử thẳng hàng." },
  CH2O: { name: "Methanal / Formaldehyde (HCHO)", geometry: "Phẳng tam giác", angle: "120°", hybrid: "sp²", polarity: "Phân cực mạnh (2,33 D)", note: "Aldehyde đơn giản nhất với nhóm carbonyl C=O phân cực mạnh." },
  CH4O: { name: "Methanol (CH₃OH)", geometry: "Tứ diện (C) + Góc (O)", angle: "109,5° / 104,5°", hybrid: "sp³", polarity: "Phân cực (1,70 D)", note: "Alcohol đơn giản nhất, tạo liên kết hydrogen mạnh giữa các phân tử." },
  C2H6O: { name: "Ethanol (C₂H₅OH) / Dimethyl ether", geometry: "Tứ diện (C) + Góc (O)", angle: "109,5° / 104,5°", hybrid: "sp³", polarity: "Phân cực (1,69 D)", note: "Phân tử alcohol quen thuộc hoặc đồng phân ether tùy vị trí nguyên tử O." },
  C2H4O2: { name: "Acetic acid (CH₃COOH)", geometry: "Tứ diện (CH₃) + Phẳng (COOH)", angle: "109,5° / 120°", hybrid: "sp³ / sp²", polarity: "Phân cực (1,74 D)", note: "Acid carboxylic có trong giấm ăn, nhóm —COOH phẳng." },
  C3H8: { name: "Propane (C₃H₈)", geometry: "Mạch gấp khúc tứ diện", angle: "109,5°", hybrid: "sp³", polarity: "Không phân cực", note: "Khí đốt hóa lỏng LPG có khung carbon zig-zag tứ diện." },
  C6H6: { name: "Benzene (C₆H₆)", geometry: "Lục giác đều phẳng", angle: "120°", hybrid: "sp²", polarity: "Không phân cực (0 D)", note: "Vòng thơm 6 cạnh phẳng với hệ liên hợp 6 electron π giải tỏa đều." },
  CHCl3: { name: "Chloroform (CHCl₃)", geometry: "Tứ diện lệch", angle: "109,5°", hybrid: "sp³", polarity: "Phân cực (1,04 D)", note: "Ba nguyên tử Cl hút electron về một phía tạo lưỡng cực ròng." },
  CCl4: { name: "Carbon tetrachloride (CCl₄)", geometry: "Tứ diện đều", angle: "109,5°", hybrid: "sp³", polarity: "Không phân cực (0 D)", note: "Bốn liên kết C—Cl đối xứng tuyệt đối nên momen lưỡng cực triệt tiêu." },
  HCN: { name: "Hydrogen cyanide (HCN)", geometry: "Đường thẳng", angle: "180°", hybrid: "sp", polarity: "Phân cực mạnh (2,98 D)", note: "Chứa liên kết ba C≡N phân cực mạnh." },
  PH3: { name: "Phosphine (PH₃)", geometry: "Chóp tam giác", angle: "93,5°", hybrid: "sp³", polarity: "Phân cực yếu", note: "Tương tự NH₃ nhưng góc liên kết nhỏ gần 93,5°." },
};

const BUILD_CHALLENGES = [
  { id: "h2o", formula: "H2O", title: "Nước (H₂O)", level: "Cơ bản", hint: "Chọn H rồi chạm hai khớp của O." },
  { id: "nh3", formula: "NH3", title: "Ammonia (NH₃)", level: "Cơ bản", hint: "Đặt 1 nguyên tử N, gắn 3 nguyên tử H vào 3 khớp 3D hình chóp tam giác." },
  { id: "ch4", formula: "CH4", title: "Methane (CH₄)", level: "Cơ bản", hint: "Đặt 1 nguyên tử C tứ diện rồi bấm Điền H hoặc gắn 4 H quanh C." },
  { id: "co2", formula: "CO2", title: "Carbon dioxide (CO₂)", level: "Cơ bản", hint: "Chọn C ở tâm, chọn Liên kết đôi (=) và nguyên tử O, bấm vào 2 khớp 3D đối xứng tạo O=C=O." },
  { id: "ch2o", formula: "CH2O", title: "Formaldehyde (HCHO)", level: "Trung bình", hint: "Từ C tâm, gắn 1 O bằng Liên kết đôi (=), rồi bấm Điền H để hoàn thiện 2 H!" },
  { id: "c2h4", formula: "C2H4", title: "Ethene (C₂H₄)", level: "Trung bình", hint: "Nối 2 nguyên tử C bằng Liên kết đôi (=), sau đó bấm Điền H — xem 6 nguyên tử tự dàn phẳng 120°!" },
  { id: "c2h2", formula: "C2H2", title: "Ethyne (C₂H₂)", level: "Trung bình", hint: "Nối 2 nguyên tử C bằng Liên kết ba (≡), rồi bấm Điền H để thấy hình học đường thẳng 180°!" },
  { id: "h2o2", formula: "H2O2", title: "Hydrogen peroxide (H₂O₂)", level: "Trung bình", hint: "Nối 2 nguyên tử O bằng liên kết đơn (O—O), rồi bấm Điền H!" },
  { id: "c2h6o", formula: "C2H6O", title: "Ethanol (C₂H₅OH)", level: "Nâng cao", hint: "Xây mạch C—C—O bằng liên kết đơn trên các khớp 3D, rồi bấm Điền H!" },
  { id: "c2h4o2", formula: "C2H4O2", title: "Acetic acid (CH₃COOH)", level: "Nâng cao", hint: "Xây C—C, từ C thứ hai nối đôi (=) với 1 O và nối đơn (—) với 1 O nữa, rồi bấm Điền H!" },
  { id: "ccl4", formula: "CCl4", title: "Carbon tetrachloride (CCl₄)", level: "Nâng cao", hint: "Đặt C tâm, chọn nguyên tử Cl và gắn đủ 4 khớp tứ diện — kiểm tra momen lưỡng cực triệt tiêu!" },
  { id: "c6h6", formula: "C6H6", title: "Vòng Benzene (C₆H₆)", level: "Thử thách", hint: "Nối 6 C thành vòng 6 cạnh xen kẽ nối đôi (=) và đơn (—) bằng chế độ Nối vòng, rồi bấm Điền H (hoặc mở Mẫu Benzen để quan sát)!" },
];

function createBenzeneTemplate() {
  const atoms = [];
  const bonds = [];
  const R = 1.40;
  const RH = 2.48;
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3;
    atoms.push({ id: i + 1, elem: "C", x: R * Math.cos(ang), y: R * Math.sin(ang), z: 0 });
  }
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3;
    atoms.push({ id: i + 7, elem: "H", x: RH * Math.cos(ang), y: RH * Math.sin(ang), z: 0 });
    bonds.push({ a: i + 1, b: ((i + 1) % 6) + 1, order: i % 2 === 0 ? 2 : 1 });
    bonds.push({ a: i + 1, b: i + 7, order: 1 });
  }
  return { atoms, bonds };
}

const TEMPLATES_3D = {
  H2O: {
    atoms: [
      { id: 1, elem: "O", x: 0, y: 0.16, z: 0 },
      { id: 2, elem: "H", x: -0.76, y: -0.43, z: 0 },
      { id: 3, elem: "H", x: 0.76, y: -0.43, z: 0 },
    ],
    bonds: [
      { a: 1, b: 2, order: 1 },
      { a: 1, b: 3, order: 1 },
    ],
  },
  CH4: {
    atoms: [
      { id: 1, elem: "C", x: 0, y: 0, z: 0 },
      { id: 2, elem: "H", x: 0.63, y: 0.63, z: 0.63 },
      { id: 3, elem: "H", x: 0.63, y: -0.63, z: -0.63 },
      { id: 4, elem: "H", x: -0.63, y: 0.63, z: -0.63 },
      { id: 5, elem: "H", x: -0.63, y: -0.63, z: 0.63 },
    ],
    bonds: [
      { a: 1, b: 2, order: 1 },
      { a: 1, b: 3, order: 1 },
      { a: 1, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 },
    ],
  },
  CO2: {
    atoms: [
      { id: 1, elem: "C", x: 0, y: 0, z: 0 },
      { id: 2, elem: "O", x: -1.22, y: 0, z: 0 },
      { id: 3, elem: "O", x: 1.22, y: 0, z: 0 },
    ],
    bonds: [
      { a: 1, b: 2, order: 2 },
      { a: 1, b: 3, order: 2 },
    ],
  },
  C2H4: {
    atoms: [
      { id: 1, elem: "C", x: -0.67, y: 0, z: 0 },
      { id: 2, elem: "C", x: 0.67, y: 0, z: 0 },
      { id: 3, elem: "H", x: -1.24, y: 0.92, z: 0 },
      { id: 4, elem: "H", x: -1.24, y: -0.92, z: 0 },
      { id: 5, elem: "H", x: 1.24, y: 0.92, z: 0 },
      { id: 6, elem: "H", x: 1.24, y: -0.92, z: 0 },
    ],
    bonds: [
      { a: 1, b: 2, order: 2 },
      { a: 1, b: 3, order: 1 },
      { a: 1, b: 4, order: 1 },
      { a: 2, b: 5, order: 1 },
      { a: 2, b: 6, order: 1 },
    ],
  },
  C2H5OH: {
    atoms: [
      { id: 1, elem: "C", x: -1.18, y: -0.25, z: 0.04 },
      { id: 2, elem: "C", x: 0.25, y: 0.24, z: -0.02 },
      { id: 3, elem: "O", x: 1.18, y: -0.82, z: 0.04 },
      { id: 4, elem: "H", x: 2.08, y: -0.45, z: -0.04 },
      { id: 5, elem: "H", x: -1.85, y: 0.61, z: -0.01 },
      { id: 6, elem: "H", x: -1.39, y: -0.78, z: 0.97 },
      { id: 7, elem: "H", x: -1.40, y: -0.92, z: -0.80 },
      { id: 8, elem: "H", x: 0.45, y: 0.80, z: -0.94 },
      { id: 9, elem: "H", x: 0.46, y: 0.92, z: 0.81 },
    ],
    bonds: [
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 1 },
      { a: 3, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 },
      { a: 1, b: 6, order: 1 },
      { a: 1, b: 7, order: 1 },
      { a: 2, b: 8, order: 1 },
      { a: 2, b: 9, order: 1 },
    ],
  },
  C6H6: createBenzeneTemplate(),
};

function bondLengthFor(e1, e2, order = 1) {
  if (e1 === "H" || e2 === "H") return 1.09;
  if (order === 3) return 1.21;
  if (order === 2) return 1.34;
  if (e1 === "Cl" || e2 === "Cl" || e1 === "S" || e2 === "S" || e1 === "P" || e2 === "P" || e1 === "Br" || e2 === "Br") {
    return 1.78;
  }
  if (e1 === "O" || e2 === "O") return 1.43;
  return 1.54;
}

function computeFormula(atoms) {
  const counts = {};
  for (const a of atoms) counts[a.elem] = (counts[a.elem] || 0) + 1;
  const keys = Object.keys(counts);
  const ordered = [];
  if (counts.C) {
    ordered.push("C");
    if (counts.H) ordered.push("H");
    keys.filter((k) => k !== "C" && k !== "H").sort().forEach((k) => ordered.push(k));
  } else {
    keys.sort().forEach((k) => ordered.push(k));
  }
  return ordered.map((k) => `${k}${counts[k] > 1 ? counts[k] : ""}`).join("");
}

function formatFormulaSub(formula) {
  return escape(formula).replace(/(\d+)/g, "<sub>$1</sub>");
}

function computeMolarMass(atoms) {
  return atoms.reduce((sum, a) => sum + (ATOM_INFO[a.elem]?.mass ?? 12), 0);
}

/** Compute VSEPR open 3D attachment unit vectors for an unsaturated atom based on existing neighbors. */
function computeOpenSocketDirs(atom, neighborPositions, maxOrderLeft, totalBondsCount, hasTriple, hasDouble) {
  if (maxOrderLeft <= 0) return [];
  const existingDirs = neighborPositions.map((p) => {
    const v = new THREE.Vector3(p.x - atom.x, p.y - atom.y, p.z - atom.z);
    if (v.lengthSq() < 1e-6) return new THREE.Vector3(1, 0, 0);
    return v.normalize();
  });

  // Determine ideal steric slots (linear=2, trigonal=3, tetrahedral=4)
  const lonePairs = atom.elem === "O" || atom.elem === "S" ? 2 : atom.elem === "N" || atom.elem === "P" ? 1 : 0;
  let idealDegree = Math.min(4, existingDirs.length + maxOrderLeft);
  if (hasTriple || (atom.elem === "C" && existingDirs.length === 1 && hasDouble && maxOrderLeft === 2)) {
    idealDegree = 2;
  } else if (hasDouble && atom.elem === "C") {
    idealDegree = 3;
  } else if (atom.elem === "O" || atom.elem === "S") {
    idealDegree = 2;
  } else if (atom.elem === "N" || atom.elem === "P") {
    idealDegree = Math.min(3, existingDirs.length + maxOrderLeft);
  }
  const slotsNeeded = Math.max(1, Math.min(maxOrderLeft, idealDegree - existingDirs.length));

  // Case 0: isolated atom — return canonical VSEPR frame
  if (existingDirs.length === 0) {
    if (atom.elem === "O" || atom.elem === "S") {
      const half = (104.5 * Math.PI) / 360;
      return [
        new THREE.Vector3(Math.sin(half), -Math.cos(half), 0).normalize(),
        new THREE.Vector3(-Math.sin(half), -Math.cos(half), 0).normalize(),
      ].slice(0, slotsNeeded);
    }
    if (atom.elem === "N" || atom.elem === "P") {
      return [
        new THREE.Vector3(0.94, -0.34, 0).normalize(),
        new THREE.Vector3(-0.47, -0.34, 0.81).normalize(),
        new THREE.Vector3(-0.47, -0.34, -0.81).normalize(),
      ].slice(0, slotsNeeded);
    }
    if (slotsNeeded === 1) return [new THREE.Vector3(1, 0, 0)];
    if (slotsNeeded === 2) return [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0)];
    if (slotsNeeded === 3) {
      return [
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(-0.5, 0.866, 0),
        new THREE.Vector3(-0.5, -0.866, 0),
      ];
    }
    return [
      new THREE.Vector3(1, 1, 1).normalize(),
      new THREE.Vector3(1, -1, -1).normalize(),
      new THREE.Vector3(-1, 1, -1).normalize(),
      new THREE.Vector3(-1, -1, 1).normalize(),
    ];
  }

  // Build orthonormal basis around existingDirs[0]
  const d0 = existingDirs[0].clone().normalize();
  const refUp = Math.abs(d0.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(d0, refUp).normalize();
  const v = new THREE.Vector3().crossVectors(d0, u).normalize();

  if (existingDirs.length === 1) {
    if (idealDegree === 2 && lonePairs === 0) {
      return [d0.clone().negate()];
    }
    if (atom.elem === "O" || atom.elem === "S") {
      // Bent 104.5°
      const ang = (104.5 * Math.PI) / 180;
      return [d0.clone().multiplyScalar(Math.cos(ang)).addScaledVector(u, Math.sin(ang)).normalize()];
    }
    if (idealDegree === 3 && lonePairs === 0) {
      // Trigonal planar 120°
      const ang = (120 * Math.PI) / 180;
      return [
        d0.clone().multiplyScalar(Math.cos(ang)).addScaledVector(u, Math.sin(ang)).normalize(),
        d0.clone().multiplyScalar(Math.cos(ang)).addScaledVector(u, -Math.sin(ang)).normalize(),
      ].slice(0, slotsNeeded);
    }
    // Tetrahedral / pyramidal ~109.5°
    const ang = (109.47 * Math.PI) / 180;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const res = [];
    for (let k = 0; k < Math.min(3, slotsNeeded); k++) {
      const phi = (k * 2 * Math.PI) / 3;
      const dir = d0
        .clone()
        .multiplyScalar(c)
        .addScaledVector(u, s * Math.cos(phi))
        .addScaledVector(v, s * Math.sin(phi))
        .normalize();
      res.push(dir);
    }
    return res;
  }

  if (existingDirs.length === 2) {
    const bisector = existingDirs[0].clone().add(existingDirs[1]);
    if (bisector.lengthSq() < 1e-4) {
      return [u.clone(), u.clone().negate()].slice(0, slotsNeeded);
    }
    bisector.normalize().negate();
    if (slotsNeeded === 1 && idealDegree <= 3 && lonePairs === 0) {
      return [bisector];
    }
    const normal = new THREE.Vector3().crossVectors(existingDirs[0], existingDirs[1]);
    if (normal.lengthSq() < 1e-4) normal.copy(v);
    else normal.normalize();
    const halfSpread = (54.735 * Math.PI) / 180;
    if (slotsNeeded === 1) {
      return [
        bisector.clone().multiplyScalar(Math.cos(halfSpread)).addScaledVector(normal, Math.sin(halfSpread)).normalize(),
      ];
    }
    return [
      bisector.clone().multiplyScalar(Math.cos(halfSpread)).addScaledVector(normal, Math.sin(halfSpread)).normalize(),
      bisector.clone().multiplyScalar(Math.cos(halfSpread)).addScaledVector(normal, -Math.sin(halfSpread)).normalize(),
    ];
  }

  // 3 existing neighbors -> 4th tetrahedral position opposite sum
  const sum = new THREE.Vector3();
  for (const d of existingDirs) sum.add(d);
  if (sum.lengthSq() < 1e-4) return [v.clone()];
  return [sum.negate().normalize()];
}

/** 3D VSEPR + spring relaxation step (mutates atoms in place for smooth real-time animation). */
function stepRelax3D(atoms, bonds, iterations = 1, stepScale = 0.16) {
  if (atoms.length <= 1) return;
  const idxMap = new Map(atoms.map((a, i) => [a.id, i]));
  const adj = atoms.map(() => []);
  const normBonds = [];
  for (const b of bonds) {
    const i = idxMap.get(b.a);
    const j = idxMap.get(b.b);
    if (i === undefined || j === undefined || i === j) continue;
    adj[i].push({ to: j, order: b.order });
    adj[j].push({ to: i, order: b.order });
    normBonds.push({ a: i, b: j, order: b.order });
  }

  for (let iter = 0; iter < iterations; iter++) {
    const fx = new Float64Array(atoms.length);
    const fy = new Float64Array(atoms.length);
    const fz = new Float64Array(atoms.length);

    // 1. Bond length harmonic springs
    for (const b of normBonds) {
      const A = atoms[b.a];
      const B = atoms[b.b];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const dz = B.z - A.z;
      const dist = Math.hypot(dx, dy, dz) || 0.001;
      const target = bondLengthFor(A.elem, B.elem, b.order);
      const force = ((dist - target) / dist) * 0.42;
      fx[b.a] += dx * force;
      fy[b.a] += dy * force;
      fz[b.a] += dz * force;
      fx[b.b] -= dx * force;
      fy[b.b] -= dy * force;
      fz[b.b] -= dz * force;
    }

    // 2. VSEPR angular target distance between 1-3 geminal neighbors
    for (let c = 0; c < atoms.length; c++) {
      const nbs = adj[c];
      if (nbs.length < 2) continue;
      const center = atoms[c];
      const maxOrder = Math.max(...nbs.map((n) => n.order));
      const doubleCount = nbs.filter((n) => n.order === 2).length;
      let idealDeg = 109.47;
      if (maxOrder === 3 || doubleCount >= 2 || (nbs.length === 2 && center.elem === "C" && maxOrder === 2 && nbs.every((n) => n.order === 2))) {
        idealDeg = 180;
      } else if (maxOrder === 2 && center.elem === "C") {
        idealDeg = 120;
      } else if (center.elem === "O" || center.elem === "S") {
        idealDeg = nbs.length === 2 ? 104.5 : 109.5;
      } else if (center.elem === "N" || center.elem === "P") {
        idealDeg = 107.0;
      } else if (nbs.length === 3 && maxOrder === 2) {
        idealDeg = 120;
      }
      const rad = (idealDeg * Math.PI) / 180;

      for (let p = 0; p < nbs.length; p++) {
        for (let q = p + 1; q < nbs.length; q++) {
          const i = nbs[p].to;
          const j = nbs[q].to;
          const l1 = bondLengthFor(center.elem, atoms[i].elem, nbs[p].order);
          const l2 = bondLengthFor(center.elem, atoms[j].elem, nbs[q].order);
          const targetSep = Math.sqrt(Math.max(0.04, l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(rad)));
          const dx = atoms[j].x - atoms[i].x;
          const dy = atoms[j].y - atoms[i].y;
          const dz = atoms[j].z - atoms[i].z;
          const dist = Math.hypot(dx, dy, dz) || 0.001;
          const k = ((dist - targetSep) / dist) * 0.24;
          fx[i] += dx * k;
          fy[i] += dy * k;
          fz[i] += dz * k;
          fx[j] -= dx * k;
          fy[j] -= dy * k;
          fz[j] -= dz * k;
        }
      }

      // Gentle planarity for sp² carbon centers (3 neighbors with a double bond)
      if (center.elem === "C" && nbs.length === 3 && maxOrder === 2) {
        const a0 = atoms[nbs[0].to];
        const a1 = atoms[nbs[1].to];
        const a2 = atoms[nbs[2].to];
        const ux = a1.x - a0.x, uy = a1.y - a0.y, uz = a1.z - a0.z;
        const vx = a2.x - a0.x, vy = a2.y - a0.y, vz = a2.z - a0.z;
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const nl = Math.hypot(nx, ny, nz);
        if (nl > 1e-4) {
          nx /= nl; ny /= nl; nz /= nl;
          const signed = (center.x - a0.x) * nx + (center.y - a0.y) * ny + (center.z - a0.z) * nz;
          fx[c] -= nx * signed * 0.35;
          fy[c] -= ny * signed * 0.35;
          fz[c] -= nz * signed * 0.35;
        }
      }
    }

    // 3. Soft steric repulsion for non-bonded pairs
    for (let i = 0; i < atoms.length; i++) {
      for (let j = i + 1; j < atoms.length; j++) {
        if (adj[i].some((n) => n.to === j)) continue;
        const dx = atoms[j].x - atoms[i].x;
        const dy = atoms[j].y - atoms[i].y;
        const dz = atoms[j].z - atoms[i].z;
        const d2 = dx * dx + dy * dy + dz * dz + 0.04;
        if (d2 < 7.5) {
          const push = 0.08 / (d2 * Math.sqrt(d2));
          fx[i] -= dx * push;
          fy[i] -= dy * push;
          fz[i] -= dz * push;
          fx[j] += dx * push;
          fy[j] += dy * push;
          fz[j] += dz * push;
        }
      }
    }

    // Integrate + gently recenter molecule centroid to origin
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < atoms.length; i++) {
      atoms[i].x += Math.max(-0.22, Math.min(0.22, fx[i] * stepScale));
      atoms[i].y += Math.max(-0.22, Math.min(0.22, fy[i] * stepScale));
      atoms[i].z += Math.max(-0.22, Math.min(0.22, fz[i] * stepScale));
      cx += atoms[i].x;
      cy += atoms[i].y;
      cz += atoms[i].z;
    }
    cx /= atoms.length;
    cy /= atoms.length;
    cz /= atoms.length;
    for (let i = 0; i < atoms.length; i++) {
      atoms[i].x -= cx;
      atoms[i].y -= cy;
      atoms[i].z -= cz;
    }
  }
}

/** Estimate molecular net dipole vector (in arbitrary Debye-calibrated scale) from bond electronegativity deltas. */
function computeNetDipole(atoms, bonds) {
  const byId = new Map(atoms.map((a) => [a.id, a]));
  const dip = new THREE.Vector3();
  for (const b of bonds) {
    const A = byId.get(b.a);
    const B = byId.get(b.b);
    if (!A || !B) continue;
    const enA = ATOM_INFO[A.elem]?.en ?? 2.5;
    const enB = ATOM_INFO[B.elem]?.en ?? 2.5;
    const delta = enB - enA; // points from A -> B when B is more electronegative
    if (Math.abs(delta) < 0.05) continue;
    const v = new THREE.Vector3(B.x - A.x, B.y - A.y, B.z - A.z);
    if (v.lengthSq() < 1e-6) continue;
    v.normalize().multiplyScalar(delta * (1 + (b.order - 1) * 0.25));
    dip.add(v);
  }
  return dip;
}

/** Analyze central atom geometry, bond angles, hybridization, sigma/pi counts. */
function analyzeMoleculeGeometry(atoms, bonds) {
  const byId = new Map(atoms.map((a) => [a.id, a]));
  const adj = new Map(atoms.map((a) => [a.id, []]));
  let sigmaCount = 0;
  let piCount = 0;
  for (const b of bonds) {
    if (!byId.has(b.a) || !byId.has(b.b)) continue;
    adj.get(b.a).push({ to: b.b, order: b.order });
    adj.get(b.b).push({ to: b.a, order: b.order });
    sigmaCount += 1;
    piCount += Math.max(0, b.order - 1);
  }

  // Pick main heavy central atom (highest degree)
  let center = atoms[0] ?? null;
  let bestDeg = -1;
  for (const a of atoms) {
    const deg = adj.get(a.id)?.length ?? 0;
    const score = deg * 10 + (a.elem !== "H" ? 5 : 0);
    if (score > bestDeg) {
      bestDeg = score;
      center = a;
    }
  }

  let measuredAngle = null;
  let hybrid = "—";
  if (center) {
    const nbs = adj.get(center.id) ?? [];
    const maxOrder = nbs.reduce((m, x) => Math.max(m, x.order), 1);
    const doubleCount = nbs.filter((x) => x.order === 2).length;
    if (center.elem === "C") {
      hybrid = maxOrder === 3 || doubleCount >= 2 ? "sp" : maxOrder === 2 ? "sp²" : nbs.length >= 1 ? "sp³" : "—";
    } else if (center.elem === "O" || center.elem === "N" || center.elem === "S" || center.elem === "P") {
      hybrid = maxOrder === 3 ? "sp" : maxOrder === 2 ? "sp²" : "sp³";
    }
    if (nbs.length >= 2) {
      const a1 = byId.get(nbs[0].to);
      const a2 = byId.get(nbs[1].to);
      if (a1 && a2) {
        const v1 = new THREE.Vector3(a1.x - center.x, a1.y - center.y, a1.z - center.z).normalize();
        const v2 = new THREE.Vector3(a2.x - center.x, a2.y - center.y, a2.z - center.z).normalize();
        measuredAngle = (Math.acos(Math.max(-1, Math.min(1, v1.dot(v2)))) * 180) / Math.PI;
      }
    }
  }

  return { sigmaCount, piCount, measuredAngle, hybrid, center };
}

// ============================================================================
// FLAGSHIP THREE.JS PBR 3D INTERACTIVE MOLECULE BUILDER
// ============================================================================
export function mountMoleculeBuilder(container) {
  let nextId = 100;
  let atoms = [{id:1,elem:"O",x:0,y:0,z:0}];
  let bonds = [];
  let selectedElem = "H";
  let bondOrder = 1;
  let toolMode = "build"; // 'build' | 'link' | 'erase'
  let displayStyle = "ball-stick"; // 'ball-stick' | 'space-fill' | 'wire'
  let showSockets = true;
  let showLabels = true;
  let showMeasure = false;
  let showDipole = true;
  let autoSpin = false;
  let linkFirstAtomId = null;
  let selectedAtomId = atoms[0]?.id ?? null;
  let activeChallengeIdx = 0;
  let completedChallenges = new Set();
  let relaxFramesLeft = 40;
  let celebrateUntil = 0;

  try {
    const saved = JSON.parse(localStorage.getItem("chemdex:mb-completed:v2") || "[]");
    if (Array.isArray(saved)) completedChallenges = new Set(saved);
  } catch {}

  const usedValence = (atomId) =>
    bonds.reduce((sum, b) => (b.a === atomId || b.b === atomId ? sum + b.order : sum), 0);

  const isDarkTheme = () => document.documentElement.dataset.theme !== "light";

  container.innerHTML = `
    <div class="mb-shell mb3d-studio">
      <!-- Mission Bar -->
      <div class="panel mb-challenges-bar">
        <div class="mb-bar-head">
          <div>
            <h3>Chọn phân tử để ghép</h3>
          </div>
          <div class="mb3d-score-pill" id="mb-score-pill">🏆 0/${BUILD_CHALLENGES.length} thử thách</div>
        </div>
        <div class="mb-challenge-chips" id="mb-challenge-chips"></div>
        <div class="mb3d-mission-strip" id="mb-challenge-hint"></div>
      </div>

      <!-- Main 3D Studio Layout -->
      <div class="mb3d-layout">
        <!-- Left: Full Interactive Three.js 3D Stage -->
        <section class="panel mb3d-stage-panel">
          <!-- Top Palette & Mode Toolbar -->
          <div class="mb3d-controls-top">
            <div class="mb-group" aria-label="Chọn nguyên tử">
              <span class="mb-group-label">Nguyên tử:</span>
              ${ATOM_PALETTE.map(
                (a) => `
                <button type="button" class="mb-atom-btn ${a.elem === selectedElem ? "is-active" : ""}" data-elem="${a.elem}" title="${a.name} (Hóa trị ${a.valence})">
                  <span class="mb-dot" style="background:${a.color}"></span>
                  <span>${a.elem}</span>
                  <small>${a.valence}</small>
                </button>`
              ).join("")}
            </div>

            <div class="mb-group" aria-label="Bậc liên kết">
              <span class="mb-group-label">Liên kết:</span>
              <button type="button" class="button is-active" data-order="1" title="Liên kết đơn (1 σ)">— Đơn</button>
              <button type="button" class="button" data-order="2" title="Liên kết đôi (1 σ + 1 π)">= Đôi</button>
              <button type="button" class="button" data-order="3" title="Liên kết ba (1 σ + 2 π)">≡ Ba</button>
            </div>

            <div class="mb-group" aria-label="Chế độ thao tác">
              <span class="mb-group-label">Chế độ:</span>
              <button type="button" class="button is-active" data-mode="build" title="Nhấp vào khớp 3D phát sáng để gắn nguyên tử mới">Gắn</button>
              <button type="button" class="button" data-mode="link" title="Nhấp 2 nguyên tử để nối liên kết hoặc đóng vòng (VD: Benzen)">Nối</button>
              <button type="button" class="button" data-mode="erase" title="Nhấp nguyên tử hoặc liên kết để xóa">Xóa</button>
            </div>
          </div>

          <!-- Interactive Three.js 3D Canvas Container -->
          <div class="mb3d-viewport" id="mb3d-viewport">
            <div class="mb3d-hud-top-left">
              <span class="mb3d-formula-badge" id="mb3d-formula-badge">O</span>
              <span class="mb3d-sub-badge" id="mb3d-status-badge">✓ Đủ hóa trị</span>
            </div>

            <div class="mb3d-hud-top-right">
              <button type="button" class="mb3d-pill-btn is-active" id="mb-toggle-sockets" title="Hiện/ẩn các khớp hóa trị 3D có thể nhấp để gắn">⊕ Khớp 3D</button>
              <button type="button" class="mb3d-pill-btn " id="mb-toggle-measure" title="Hiện độ dài liên kết & góc liên kết">📏 Đo góc</button>
              <button type="button" class="mb3d-pill-btn is-active" id="mb-toggle-dipole" title="Hiện vector momen lưỡng cực phân tử">⚡ Lưỡng cực</button>
              <button type="button" class="mb3d-pill-btn" id="mb-toggle-spin" title="Bật/tắt tự động xoay 360°">↻ Xoay</button>
              <select id="mb-style-select" class="mb3d-style-select" aria-label="Kiểu hiển thị mô hình 3D">
                <option value="ball-stick">Cầu &amp; Thanh</option>
                <option value="space-fill">Đám mây VdW</option>
                <option value="wire">Khung dây</option>
              </select>
            </div>

            <!-- Projected 2D Crisp Labels & Measurements Layer -->
            <div class="mb3d-overlay-labels" id="mb3d-labels"></div>

            <!-- Victory Banner Overlay -->
            <div class="mb3d-celebration" id="mb3d-celebration" hidden>
              <span>🎉 Xuất sắc! Bạn vừa lắp ghép chuẩn xác phân tử thử thách!</span>
            </div>

            <div class="mb3d-hud-bottom">
              <span>Chọn nguyên tử · Chạm khớp để gắn · Kéo để xoay</span>
            </div>
          </div>

          <!-- Bottom Action & Template Strip -->
          <div class="mb3d-actions-row">
            <div class="mb-actions">
              <button type="button" class="button primary" id="mb-auto-h">Điền H</button>
              <button type="button" class="button" id="mb-relax">Chỉnh hình học</button>
              <button type="button" class="button" id="mb-add-seed">➕ Thêm tâm ${selectedElem}</button>
              <button type="button" class="button" id="mb-reset-cam">Căn giữa</button>
              <button type="button" class="button" id="mb-clear">Làm lại</button>
            </div>
            <div class="mb-quick-presets">
              <span>Mẫu 3D nhanh:</span>
              <button type="button" class="chip" data-tpl="H2O">H₂O</button>
              <button type="button" class="chip" data-tpl="CH4">CH₄</button>
              <button type="button" class="chip" data-tpl="CO2">CO₂</button>
              <button type="button" class="chip" data-tpl="C2H4">C₂H₄</button>
              <button type="button" class="chip" data-tpl="C2H5OH">C₂H₅OH</button>
              <button type="button" class="chip" data-tpl="C6H6">C₆H₆ Benzen</button>
            </div>
          </div>
        </section>

        <!-- Right: Deep Scientific Molecular Telemetry & Octet Validator -->
        <aside class="panel mb3d-inspector">
          <div class="mb3d-inspector-head">
            <span class="eyebrow">PHÂN TÍCH PHÂN TỬ THỜI GIAN THỰC</span>
            <h4 id="mb-mol-name">Methane (CH₄)</h4>
          </div>

          <div class="mb-validation-box" id="mb-validation"></div>

          <div class="mb3d-metrics-grid" id="mb3d-metrics"></div>

          <div class="mb3d-vsepr-card" id="mb-info-strip"></div>

          <div class="mb3d-atom-list-card">
            <div class="mb3d-section-title">Trạng thái hóa trị từng nguyên tử</div>
            <div class="mb3d-atom-chips" id="mb3d-atom-chips"></div>
          </div>
        </aside>
      </div>
    </div>
  `;

  const viewportEl = container.querySelector("#mb3d-viewport");
  const labelsLayer = container.querySelector("#mb3d-labels");
  const validationEl = container.querySelector("#mb-validation");
  const metricsEl = container.querySelector("#mb3d-metrics");
  const infoStripEl = container.querySelector("#mb-info-strip");
  const atomChipsEl = container.querySelector("#mb3d-atom-chips");
  const molNameEl = container.querySelector("#mb-mol-name");
  const formulaBadgeEl = container.querySelector("#mb3d-formula-badge");
  const statusBadgeEl = container.querySelector("#mb3d-status-badge");
  const challengeChipsEl = container.querySelector("#mb-challenge-chips");
  const challengeHintEl = container.querySelector("#mb-challenge-hint");
  const scorePillEl = container.querySelector("#mb-score-pill");
  const celebrationEl = container.querySelector("#mb3d-celebration");
  const addSeedBtn = container.querySelector("#mb-add-seed");

  // ── THREE.JS SCENE INITIALIZATION ──
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 100);
  let camTheta = 0.62;
  let camPhi = 1.18;
  let camRadius = 6.2;
  let targetCamTheta = camTheta;
  let targetCamPhi = camPhi;
  let targetCamRadius = camRadius;

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = "mb3d-webgl-canvas";
    viewportEl.prepend(renderer.domElement);
  } catch {
    const fallback = document.createElement("div");
    fallback.className = "mb3d-fallback";
    fallback.textContent = "Trình duyệt chưa hỗ trợ WebGL 3D. Hãy bật tăng tốc phần cứng để trải nghiệm đầy đủ.";
    viewportEl.prepend(fallback);
  }

  // Studio 3-Point + Rim + Hemisphere Lighting
  const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x1e293b, 1.05);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
  keyLight.position.set(6, 9, 7);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.9);
  fillLight.position.set(-7, 3, -5);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xc084fc, 0.65);
  rimLight.position.set(0, -6, -6);
  scene.add(rimLight);

  // Subtle floating studio grid pedestal below molecule
  let gridHelper = new THREE.GridHelper(10, 16, 0x38bdf8, 0x334155);
  gridHelper.position.y = -2.35;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.28;
  scene.add(gridHelper);

  const moleculeGroup = new THREE.Group();
  scene.add(moleculeGroup);
  const socketsGroup = new THREE.Group();
  scene.add(socketsGroup);
  const dipoleGroup = new THREE.Group();
  scene.add(dipoleGroup);

  // Shared geometries & caches
  const sphereGeo = new THREE.SphereGeometry(1, 32, 24);
  const socketGeo = new THREE.SphereGeometry(0.24, 18, 14);
  const socketRingGeo = new THREE.TorusGeometry(0.24, 0.025, 10, 24);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 20, 1);
  const selectionRingGeo = new THREE.TorusGeometry(1.24, 0.06, 12, 32);

  const atomMeshMap = new Map(); // atomId -> { mesh, halo, elem, targetScale, curScale }
  let bondMeshes = [];
  let socketEntries = []; // { mesh, ring, parentAtomId, dir: THREE.Vector3, pos: THREE.Vector3 }
  let hoveredSocket = null;
  let hoveredAtomId = null;

  const atomMatCache = new Map();
  function getAtomMaterial(elem, style) {
    const key = `${elem}:${style}`;
    if (atomMatCache.has(key)) return atomMatCache.get(key);
    const hex = ATOM_INFO[elem]?.color || CPK_COLORS[elem] || "#94a3b8";
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      roughness: style === "space-fill" ? 0.34 : 0.22,
      metalness: elem === "C" ? 0.14 : 0.06,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
      transparent: style === "wire",
      opacity: style === "wire" ? 0.35 : 1,
      wireframe: style === "wire",
    });
    atomMatCache.set(key, mat);
    return mat;
  }

  const socketMatIdle = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.48,
    roughness: 0.25,
  });
  const socketMatHover = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.15,
    transparent: true,
    opacity: 0.92,
    roughness: 0.15,
  });
  const socketRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.65,
  });
  const selectHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.9,
  });

  function applySceneTheme() {
    const dark = isDarkTheme();
    scene.background = new THREE.Color(dark ? 0x0b1322 : 0xeff6ff);
    gridHelper.material.opacity = dark ? 0.24 : 0.18;
    hemiLight.intensity = dark ? 1.05 : 1.35;
    keyLight.intensity = dark ? 2.05 : 2.15;
  }
  applySceneTheme();

  function resizeViewport() {
    if (!renderer || !viewportEl) return;
    const w = Math.max(260, viewportEl.clientWidth);
    const h = Math.max(320, viewportEl.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const ro = new ResizeObserver(resizeViewport);
  ro.observe(viewportEl);
  resizeViewport();

  function clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }

  const UP_VEC = new THREE.Vector3(0, 1, 0);

  function addCylinderBetween(parent, p1, p2, radius, colorHex, bondIndex) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 1e-4) return;
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex),
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 0.5,
    });
    const mesh = new THREE.Mesh(cylGeo, mat);
    mesh.scale.set(radius, len, radius);
    mesh.position.copy(p1).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(UP_VEC, dir.clone().normalize());
    mesh.userData = { kind: "bond", bondIndex };
    parent.add(mesh);
    bondMeshes.push(mesh);
  }

  function rebuild3DScene() {
    clearGroup(moleculeGroup);
    clearGroup(socketsGroup);
    clearGroup(dipoleGroup);
    atomMeshMap.clear();
    bondMeshes = [];
    socketEntries = [];

    const byId = new Map(atoms.map((a) => [a.id, a]));
    const adj = new Map(atoms.map((a) => [a.id, []]));
    bonds.forEach((b) => {
      if (byId.has(b.a) && byId.has(b.b)) {
        adj.get(b.a).push({ to: b.b, order: b.order });
        adj.get(b.b).push({ to: b.a, order: b.order });
      }
    });

    // 1. Atoms
    for (const a of atoms) {
      const info = ATOM_INFO[a.elem] ?? ATOM_INFO.C;
      const rad = displayStyle === "space-fill" ? info.vdw : displayStyle === "wire" ? info.r * 0.65 : info.r;
      const mesh = new THREE.Mesh(sphereGeo, getAtomMaterial(a.elem, displayStyle));
      mesh.position.set(a.x, a.y, a.z);
      mesh.scale.setScalar(rad);
      mesh.userData = { kind: "atom", atomId: a.id };
      moleculeGroup.add(mesh);

      const halo = new THREE.Mesh(selectionRingGeo, selectHaloMat);
      halo.position.set(a.x, a.y, a.z);
      halo.scale.setScalar(rad);
      halo.visible = a.id === selectedAtomId || a.id === linkFirstAtomId;
      moleculeGroup.add(halo);

      atomMeshMap.set(a.id, { mesh, halo, rad, atom: a });
    }

    // 2. Multi-order Split-Color Bonds
    if (displayStyle !== "space-fill") {
      bonds.forEach((b, bondIdx) => {
        const A = byId.get(b.a);
        const B = byId.get(b.b);
        if (!A || !B) return;
        const pA = new THREE.Vector3(A.x, A.y, A.z);
        const pB = new THREE.Vector3(B.x, B.y, B.z);
        const axis = new THREE.Vector3().subVectors(pB, pA);
        if (axis.lengthSq() < 1e-6) return;
        axis.normalize();
        const ref = Math.abs(axis.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        const perp1 = new THREE.Vector3().crossVectors(axis, ref).normalize();
        const perp2 = new THREE.Vector3().crossVectors(axis, perp1).normalize();

        const offsets =
          b.order === 1
            ? [new THREE.Vector3(0, 0, 0)]
            : b.order === 2
              ? [perp1.clone().multiplyScalar(0.105), perp1.clone().multiplyScalar(-0.105)]
              : [
                  perp1.clone().multiplyScalar(0.125),
                  perp1.clone().multiplyScalar(-0.062).addScaledVector(perp2, 0.108),
                  perp1.clone().multiplyScalar(-0.062).addScaledVector(perp2, -0.108),
                ];

        const cylRadius = b.order === 1 ? 0.095 : b.order === 2 ? 0.068 : 0.056;
        const colA = ATOM_INFO[A.elem]?.color || "#94a3b8";
        const colB = ATOM_INFO[B.elem]?.color || "#94a3b8";
        const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);

        for (const off of offsets) {
          addCylinderBetween(moleculeGroup, pA.clone().add(off), mid.clone().add(off), cylRadius, colA, bondIdx);
          addCylinderBetween(moleculeGroup, mid.clone().add(off), pB.clone().add(off), cylRadius, colB, bondIdx);
        }
      });
    }

    // 3. Interactive 3D Valence Attachment Sockets
    if (showSockets && toolMode === "build") {
      const targetValence = ATOM_INFO[selectedElem]?.valence ?? 1;
      const effectiveOrder = Math.min(bondOrder, targetValence);
      for (const a of atoms) {
        const maxV = ATOM_INFO[a.elem]?.valence ?? 4;
        const used = usedValence(a.id);
        const left = maxV - used;
        if (left < effectiveOrder) continue;

        const nbs = adj.get(a.id) ?? [];
        const nbPositions = nbs.map((n) => byId.get(n.to)).filter(Boolean);
        const hasTriple = nbs.some((n) => n.order === 3);
        const hasDouble = nbs.some((n) => n.order === 2);
        const dirs = computeOpenSocketDirs(a, nbPositions, left, nbs.length, hasTriple, hasDouble);
        const len = bondLengthFor(a.elem, selectedElem, effectiveOrder);

        for (const dir of dirs) {
          const pos = new THREE.Vector3(a.x + dir.x * len, a.y + dir.y * len, a.z + dir.z * len);
          // Avoid placing a socket directly on top of an existing atom
          if (atoms.some((other) => other.id !== a.id && Math.hypot(other.x - pos.x, other.y - pos.y, other.z - pos.z) < 0.72)) {
            continue;
          }
          const sMesh = new THREE.Mesh(socketGeo, socketMatIdle);
          sMesh.position.copy(pos);
          sMesh.userData = { kind: "socket", parentAtomId: a.id, dir: dir.clone(), pos: pos.clone() };
          socketsGroup.add(sMesh);

          const ring = new THREE.Mesh(socketRingGeo, socketRingMat);
          ring.position.copy(pos);
          socketsGroup.add(ring);

          // Thin dashed guide stem
          const stemGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(a.x, a.y, a.z),
            pos,
          ]);
          const stemMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 });
          const stem = new THREE.Line(stemGeo, stemMat);
          socketsGroup.add(stem);

          socketEntries.push({ mesh: sMesh, ring, parentAtomId: a.id, dir, pos });
        }
      }
    }

    // 4. Net 3D Molecular Dipole Vector Arrow
    if (showDipole && atoms.length >= 2) {
      const dip = computeNetDipole(atoms, bonds);
      const mag = dip.length();
      if (mag > 0.18) {
        const dir = dip.clone().normalize();
        const arrowLen = Math.min(2.6, 0.9 + mag * 0.75);
        const start = dir.clone().multiplyScalar(-arrowLen * 0.45);
        const arrow = new THREE.ArrowHelper(dir, start, arrowLen, 0xf59e0b, 0.42, 0.24);
        dipoleGroup.add(arrow);
      }
    }
  }

  function sync3DPositionsOnly() {
    const byId = new Map(atoms.map((a) => [a.id, a]));
    for (const [id, entry] of atomMeshMap.entries()) {
      const a = byId.get(id);
      if (!a) continue;
      entry.mesh.position.set(a.x, a.y, a.z);
      entry.halo.position.set(a.x, a.y, a.z);
    }
  }

  function updateProjectedLabels() {
    if (!renderer || !labelsLayer) return;
    if (!showLabels && !showMeasure) {
      labelsLayer.innerHTML = "";
      return;
    }
    const w = viewportEl.clientWidth;
    const h = viewportEl.clientHeight;
    const v = new THREE.Vector3();
    const parts = [];

    if (showLabels) {
      for (const a of atoms) {
        v.set(a.x, a.y, a.z).project(camera);
        if (v.z > 1) continue;
        const sx = (v.x * 0.5 + 0.5) * w;
        const sy = (-v.y * 0.5 + 0.5) * h;
        const maxV = ATOM_INFO[a.elem]?.valence ?? 4;
        const used = usedValence(a.id);
        const over = used > maxV;
        const open = used < maxV;
        parts.push(
          `<span class="mb3d-atom-tag ${over ? "is-over" : open ? "is-open" : "is-ok"}" style="transform:translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)">${a.elem}</span>`
        );
      }
    }

    if (showMeasure && bonds.length <= 16) {
      const byId = new Map(atoms.map((a) => [a.id, a]));
      for (const b of bonds) {
        const A = byId.get(b.a);
        const B = byId.get(b.b);
        if (!A || !B) continue;
        const dist = Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z);
        v.set((A.x + B.x) * 0.5, (A.y + B.y) * 0.5, (A.z + B.z) * 0.5).project(camera);
        if (v.z > 1) continue;
        const sx = (v.x * 0.5 + 0.5) * w;
        const sy = (-v.y * 0.5 + 0.5) * h;
        parts.push(
          `<span class="mb3d-dist-tag" style="transform:translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)">${dist.toFixed(2)} Å</span>`
        );
      }
    }

    labelsLayer.innerHTML = parts.join("");
  }

  function renderTelemetry() {
    const formula = computeFormula(atoms);
    const known = KNOWN_MOLECULES[formula];
    const molarMass = computeMolarMass(atoms);
    const { sigmaCount, piCount, measuredAngle, hybrid } = analyzeMoleculeGeometry(atoms, bonds);
    const dipole = computeNetDipole(atoms, bonds);
    const dipoleDebye = dipole.length() * 1.12;
    const isPolar = dipoleDebye > 0.25;

    // Valence & connectivity validation
    const errors = [];
    const incomplete = [];
    let openValences = 0;
    for (const a of atoms) {
      const used = usedValence(a.id);
      const maxV = ATOM_INFO[a.elem]?.valence ?? 4;
      if (used > maxV) errors.push(`${a.elem}#${a.id} vượt hóa trị (${used}/${maxV})`);
      else if (used < maxV) {
        openValences += maxV - used;
        incomplete.push(`${a.elem} còn trống ${maxV - used} liên kết`);
      }
    }

    let disconnected = false;
    if (atoms.length > 1) {
      const visited = new Set([atoms[0].id]);
      const queue = [atoms[0].id];
      while (queue.length) {
        const cur = queue.shift();
        for (const b of bonds) {
          const nb = b.a === cur ? b.b : b.b === cur ? b.a : null;
          if (nb !== null && !visited.has(nb)) {
            visited.add(nb);
            queue.push(nb);
          }
        }
      }
      disconnected = visited.size !== atoms.length;
    }

    const isValid = atoms.length > 0 && errors.length === 0 && incomplete.length === 0 && !disconnected;

    formulaBadgeEl.innerHTML = formula ? formatFormulaSub(formula) : "Trống";
    if (errors.length) {
      statusBadgeEl.textContent = "⚠ Vượt hóa trị";
      statusBadgeEl.className = "mb3d-sub-badge is-err";
    } else if (isValid) {
      statusBadgeEl.textContent = "✓ Đủ hóa trị";
      statusBadgeEl.className = "mb3d-sub-badge is-ok";
    } else {
      statusBadgeEl.textContent = disconnected ? "Cần nối các nhóm" : `○ Còn ${openValences} khớp mở`;
      statusBadgeEl.className = "mb3d-sub-badge is-open";
    }

    molNameEl.textContent = known
      ? known.name
      : formula
        ? `Phân tử ${formula}`
        : "Chưa có nguyên tử nào";

    if (!atoms.length) {
      validationEl.innerHTML = `<div class="mb-status neutral">Bấm <strong>➕ Thêm tâm ${selectedElem}</strong> hoặc chọn mẫu 3D bên dưới để bắt đầu lắp ghép.</div>`;
    } else if (errors.length) {
      validationEl.innerHTML = `<div class="mb-status warn">⚠ <strong>Vi phạm hóa trị:</strong> ${escape(errors.join("; "))}. Hãy chuyển chế độ Xóa hoặc giảm bậc liên kết.</div>`;
    } else if (disconnected) {
      validationEl.innerHTML = `<div class="mb-status warn">⚠ Các nguyên tử đang rời nhau — chuyển sang <strong>Nối</strong> để nối lại thành một phân tử thống nhất.</div>`;
    } else if (incomplete.length) {
      validationEl.innerHTML = `<div class="mb-status neutral">🧩 Còn nguyên tử chưa bão hòa (${escape(incomplete.slice(0, 3).join(", "))}). Nhấp vào các <strong>khớp 3D phát sáng</strong> hoặc bấm <strong>✨ Điền H</strong>!</div>`;
    } else {
      validationEl.innerHTML = `<div class="mb-status ok">✅ <strong>Hợp lệ 100%!</strong> Mọi nguyên tử đều thỏa quy tắc hóa trị &amp; cấu trúc 3D VSEPR.</div>`;
    }

    // Check active challenge completion!
    const currentChallenge = BUILD_CHALLENGES[activeChallengeIdx];
    if (isValid && currentChallenge && formula === currentChallenge.formula) {
      const newlySolved = !completedChallenges.has(currentChallenge.id);
      completedChallenges.add(currentChallenge.id);
      try {
        localStorage.setItem("chemdex:mb-completed:v2", JSON.stringify([...completedChallenges]));
      } catch {}
      if (newlySolved) {
        celebrateUntil = performance.now() + 3600;
        toast(`🎉 Hoàn thành thử thách 3D: ${currentChallenge.title}!`);
      }
    }

    metricsEl.innerHTML = `
      <div class="mb3d-metric"><span>Công thức</span><strong>${formula ? formatFormulaSub(formula) : "—"}</strong></div>
      <div class="mb3d-metric"><span>Phân tử khối</span><strong>${molarMass > 0 ? `${molarMass.toFixed(2)} g/mol` : "—"}</strong></div>
      <div class="mb3d-metric"><span>Lai hóa tâm</span><strong>${escape(known?.hybrid ?? hybrid)}</strong></div>
      <div class="mb3d-metric"><span>Góc liên kết</span><strong>${measuredAngle !== null ? `${measuredAngle.toFixed(1)}°` : (known?.angle ?? "—")}</strong></div>
      <div class="mb3d-metric"><span>Liên kết σ / π</span><strong>${sigmaCount} σ · ${piCount} π</strong></div>
      <div class="mb3d-metric"><span>Độ phân cực</span><strong>${atoms.length >= 2 ? (isPolar ? `Phân cực (~${dipoleDebye.toFixed(2)} D)` : "Không phân cực") : "—"}</strong></div>
    `;

    infoStripEl.innerHTML = `
      <div class="mb3d-section-title">Hình học không gian &amp; Bản chất liên kết</div>
      <div class="mb3d-vsepr-row"><strong>Dạng hình học:</strong> <span>${escape(known?.geometry ?? (atoms.length <= 2 ? "Đường thẳng" : "Tối ưu 3D VSEPR"))}</span></div>
      <div class="mb3d-vsepr-row"><strong>Tính phân cực:</strong> <span>${escape(known?.polarity ?? (isPolar ? "Phân cực (có vector lưỡng cực ròng)" : "Không phân cực / đối xứng"))}</span></div>
      <p class="mb3d-vsepr-note">${escape(known?.note ?? "Nhấp vào bất kỳ khớp 3D phát sáng nào để mở rộng khung phân tử, sau đó bật Vector Lưỡng cực để quan sát chiều hút electron!")}</p>
    `;

    atomChipsEl.innerHTML = atoms
      .map((a) => {
        const used = usedValence(a.id);
        const maxV = ATOM_INFO[a.elem]?.valence ?? 4;
        const cls = used > maxV ? "is-err" : used === maxV ? "is-ok" : "is-open";
        const col = ATOM_INFO[a.elem]?.color ?? "#64748b";
        return `<button type="button" class="mb3d-atom-pill ${cls} ${a.id === selectedAtomId ? "is-selected" : ""}" data-select-atom="${a.id}">
          <span class="mb-dot" style="background:${col}"></span>
          <strong>${a.elem}</strong>
          <small>${used}/${maxV}</small>
        </button>`;
      })
      .join("");

    atomChipsEl.querySelectorAll("[data-select-atom]").forEach((btn) => {
      btn.onclick = () => {
        selectedAtomId = Number(btn.dataset.selectAtom);
        rebuild3DScene();
        renderTelemetry();
      };
    });

    // Mission bar chips & score
    scorePillEl.textContent = `🏆 ${completedChallenges.size}/${BUILD_CHALLENGES.length} thử thách`;
    challengeChipsEl.innerHTML = BUILD_CHALLENGES.map((ch, idx) => {
      const done = completedChallenges.has(ch.id);
      return `<button type="button" class="chip ${idx === activeChallengeIdx ? "is-active" : ""} ${done ? "is-done" : ""}" data-ch="${idx}">
        ${done ? "✓ " : ""}${escape(ch.title)}
      </button>`;
    }).join("");
    challengeChipsEl.querySelectorAll("[data-ch]").forEach((btn) => {
      btn.onclick = () => {
        activeChallengeIdx = Number(btn.dataset.ch);
        renderTelemetry();
      };
    });

    const cur = BUILD_CHALLENGES[activeChallengeIdx];
    const curDone = completedChallenges.has(cur.id);
    challengeHintEl.innerHTML = `
      <span class="mb3d-level-badge">${escape(cur.level)}</span>
      <span>${escape(cur.hint)}</span>
      ${curDone ? `<span class="mb3d-done-tag">✓ Đã chinh phục!</span>` : ""}
    `;
  }

  function refreshAll(relaxSteps = 28) {
    if (relaxSteps > 0) {
      stepRelax3D(atoms, bonds, Math.min(10, relaxSteps), 0.2);
      relaxFramesLeft = Math.max(relaxFramesLeft, relaxSteps);
    }
    rebuild3DScene();
    renderTelemetry();
  }

  // ── 3D RAYCASTING & ORBIT CAMERA INTERACTION ──
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let isDragging = false;
  let dragMoved = false;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let lastX = 0;
  let lastY = 0;

  function setPointerFromEvent(ev) {
    const rect = viewportEl.getBoundingClientRect();
    pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function handleCanvasClick(ev) {
    if (!renderer) return;
    setPointerFromEvent(ev);
    raycaster.setFromCamera(pointerNDC, camera);

    // 1. In Build mode: prioritize clicking a glowing 3D Valence Socket!
    if (toolMode === "build" && showSockets && socketEntries.length > 0) {
      const socketMeshes = socketEntries.map((s) => s.mesh);
      const hits = raycaster.intersectObjects(socketMeshes, false);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        const parent = atoms.find((a) => a.id === hitData.parentAtomId);
        if (parent) {
          const maxVParent = ATOM_INFO[parent.elem]?.valence ?? 4;
          const maxVChild = ATOM_INFO[selectedElem]?.valence ?? 1;
          const effOrder = Math.min(bondOrder, maxVParent - usedValence(parent.id), maxVChild);
          if (effOrder >= 1) {
            const newId = ++nextId;
            atoms.push({
              id: newId,
              elem: selectedElem,
              x: hitData.pos.x,
              y: hitData.pos.y,
              z: hitData.pos.z,
            });
            bonds.push({ a: parent.id, b: newId, order: effOrder });
            selectedAtomId = newId;
            refreshAll(42);
            return;
          }
        }
      }
    }

    // 2. Check atom hit
    const atomMeshes = [...atomMeshMap.values()].map((v) => v.mesh);
    const atomHits = raycaster.intersectObjects(atomMeshes, false);
    if (atomHits.length > 0) {
      const clickedId = atomHits[0].object.userData.atomId;
      if (toolMode === "erase") {
        atoms = atoms.filter((a) => a.id !== clickedId);
        bonds = bonds.filter((b) => b.a !== clickedId && b.b !== clickedId);
        if (selectedAtomId === clickedId) selectedAtomId = atoms[0]?.id ?? null;
        if (linkFirstAtomId === clickedId) linkFirstAtomId = null;
        refreshAll(30);
        return;
      }
      if (toolMode === "link") {
        if (linkFirstAtomId === null) {
          linkFirstAtomId = clickedId;
          selectedAtomId = clickedId;
          rebuild3DScene();
          renderTelemetry();
        } else if (linkFirstAtomId === clickedId) {
          linkFirstAtomId = null;
          rebuild3DScene();
        } else {
          const existing = bonds.find(
            (b) => (b.a === linkFirstAtomId && b.b === clickedId) || (b.a === clickedId && b.b === linkFirstAtomId)
          );
          if (existing) {
            existing.order = existing.order >= 3 ? 1 : existing.order + 1;
          } else {
            bonds.push({ a: linkFirstAtomId, b: clickedId, order: bondOrder });
          }
          linkFirstAtomId = null;
          selectedAtomId = clickedId;
          refreshAll(45);
        }
        return;
      }
      // Build mode clicking an atom selects it
      selectedAtomId = clickedId;
      rebuild3DScene();
      renderTelemetry();
      return;
    }

    // 3. Check bond hit (cycle order or erase!)
    if (bondMeshes.length > 0) {
      const bondHits = raycaster.intersectObjects(bondMeshes, false);
      if (bondHits.length > 0) {
        const bIdx = bondHits[0].object.userData.bondIndex;
        const bond = bonds[bIdx];
        if (bond) {
          if (toolMode === "erase") {
            bonds.splice(bIdx, 1);
          } else {
            bond.order = bond.order >= 3 ? 1 : bond.order + 1;
          }
          refreshAll(35);
          return;
        }
      }
    }
  }

  if (renderer) {
    const dom = renderer.domElement;
    dom.style.touchAction = "none";
    let pointer = null;
    const release = (ev) => {
      if (pointer !== ev.pointerId) return;
      pointer = null;
      isDragging = false;
    };
    dom.addEventListener("pointercancel", release);
    dom.addEventListener("lostpointercapture", release);
    dom.addEventListener("pointerdown", (ev) => {
      if (!ev.isPrimary) return;
      pointer = ev.pointerId;
      if (ev.button !== 0 && ev.pointerType === "mouse") return;
      isDragging = true;
      dragMoved = false;
      pointerStartX = ev.clientX;
      pointerStartY = ev.clientY;
      lastX = ev.clientX;
      lastY = ev.clientY;
      dom.setPointerCapture?.(ev.pointerId);
    });

    dom.addEventListener("pointermove", (ev) => {
      if (isDragging && ev.pointerId !== pointer) return;
      if (isDragging) {
        const dx = ev.clientX - lastX;
        const dy = ev.clientY - lastY;
        if (Math.hypot(ev.clientX - pointerStartX, ev.clientY - pointerStartY) > 5) {
          dragMoved = true;
          autoSpin = false;
          container.querySelector("#mb-toggle-spin")?.classList.remove("is-active");
        }
        targetCamTheta -= dx * 0.012;
        targetCamPhi = Math.max(0.18, Math.min(Math.PI - 0.18, targetCamPhi - dy * 0.012));
        lastX = ev.clientX;
        lastY = ev.clientY;
        return;
      }

      // Hover highlight on glowing 3D sockets
      setPointerFromEvent(ev);
      raycaster.setFromCamera(pointerNDC, camera);
      let nextHovered = null;
      if (toolMode === "build" && showSockets && socketEntries.length) {
        const hits = raycaster.intersectObjects(socketEntries.map((s) => s.mesh), false);
        if (hits.length) nextHovered = hits[0].object;
      }
      if (hoveredSocket !== nextHovered) {
        if (hoveredSocket) {
          hoveredSocket.material = socketMatIdle;
          hoveredSocket.scale.setScalar(1);
        }
        hoveredSocket = nextHovered;
        if (hoveredSocket) {
          hoveredSocket.material = socketMatHover;
          hoveredSocket.scale.setScalar(1.38);
          dom.style.cursor = "pointer";
        } else {
          dom.style.cursor = toolMode === "erase" ? "crosshair" : "grab";
        }
      }
    });

    dom.addEventListener("pointerup", (ev) => {
      if (!isDragging || ev.pointerId !== pointer) return;
      release(ev);
      if (!dragMoved) handleCanvasClick(ev);
    });

    dom.addEventListener(
      "wheel",
      (ev) => {
        ev.preventDefault();
        targetCamRadius = Math.max(2.6, Math.min(14, targetCamRadius * (ev.deltaY > 0 ? 1.08 : 0.92)));
      },
      { passive: false }
    );
  }

  // ── UI TOOLBAR EVENTS ──
  container.querySelectorAll("[data-elem]").forEach((btn) => {
    btn.onclick = () => {
      selectedElem = btn.dataset.elem;
      toolMode = "build";
      linkFirstAtomId = null;
      container.querySelectorAll("[data-elem]").forEach((b) => b.classList.toggle("is-active", b === btn));
      container.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("is-active", b.dataset.mode === "build"));
      if (addSeedBtn) addSeedBtn.textContent = `➕ Thêm tâm ${selectedElem}`;
      rebuild3DScene();
    };
  });

  container.querySelectorAll("[data-order]").forEach((btn) => {
    btn.onclick = () => {
      bondOrder = Number(btn.dataset.order);
      container.querySelectorAll("[data-order]").forEach((b) => b.classList.toggle("is-active", b === btn));
      rebuild3DScene();
    };
  });

  container.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.onclick = () => {
      toolMode = btn.dataset.mode;
      linkFirstAtomId = null;
      container.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("is-active", b === btn));
      rebuild3DScene();
    };
  });

  container.querySelector("#mb-toggle-sockets").onclick = (e) => {
    showSockets = !showSockets;
    e.currentTarget.classList.toggle("is-active", showSockets);
    rebuild3DScene();
  };
  container.querySelector("#mb-toggle-measure").onclick = (e) => {
    showMeasure = !showMeasure;
    e.currentTarget.classList.toggle("is-active", showMeasure);
    updateProjectedLabels();
  };
  container.querySelector("#mb-toggle-dipole").onclick = (e) => {
    showDipole = !showDipole;
    e.currentTarget.classList.toggle("is-active", showDipole);
    rebuild3DScene();
  };
  container.querySelector("#mb-toggle-spin").onclick = (e) => {
    autoSpin = !autoSpin;
    e.currentTarget.classList.toggle("is-active", autoSpin);
  };
  container.querySelector("#mb-style-select").onchange = (e) => {
    displayStyle = e.target.value;
    rebuild3DScene();
  };

  container.querySelector("#mb-auto-h").onclick = () => {
    let added = 0;
    const snapshot = [...atoms];
    for (const a of snapshot) {
      const maxV = ATOM_INFO[a.elem]?.valence ?? 4;
      const missing = maxV - usedValence(a.id);
      if (missing <= 0) continue;
      const nbs = bonds
        .filter((b) => b.a === a.id || b.b === a.id)
        .map((b) => atoms.find((x) => x.id === (b.a === a.id ? b.b : b.a)))
        .filter(Boolean);
      const hasTriple = bonds.some((b) => (b.a === a.id || b.b === a.id) && b.order === 3);
      const hasDouble = bonds.some((b) => (b.a === a.id || b.b === a.id) && b.order === 2);
      const dirs = computeOpenSocketDirs(a, nbs, missing, nbs.length, hasTriple, hasDouble);
      const len = bondLengthFor(a.elem, "H", 1);
      for (let k = 0; k < missing; k++) {
        const d = dirs[k] ?? new THREE.Vector3(Math.cos(k * 2.1), Math.sin(k * 2.1), (k % 2 ? 0.5 : -0.5)).normalize();
        const hid = ++nextId;
        atoms.push({ id: hid, elem: "H", x: a.x + d.x * len, y: a.y + d.y * len, z: a.z + d.z * len });
        bonds.push({ a: a.id, b: hid, order: 1 });
        added++;
      }
    }
    if (added > 0) {
      refreshAll(55);
      toast(`✨ Đã tự động gắn ${added} nguyên tử H & tối ưu hình học 3D!`);
    } else {
      toast("Tất cả nguyên tử đều đã bão hòa hóa trị.");
    }
  };

  container.querySelector("#mb-relax").onclick = () => {
    stepRelax3D(atoms, bonds, 45, 0.24);
    refreshAll(35);
    toast("⚡ Đã tối ưu góc liên kết VSEPR 3D!");
  };

  container.querySelector("#mb-add-seed").onclick = () => {
    const newId = ++nextId;
    const offset = atoms.length ? 2.2 : 0;
    atoms.push({ id: newId, elem: selectedElem, x: offset, y: 0, z: 0 });
    selectedAtomId = newId;
    refreshAll(12);
  };

  container.querySelector("#mb-reset-cam").onclick = () => {
    targetCamTheta = 0.62;
    targetCamPhi = 1.18;
    targetCamRadius = Math.max(4.6, Math.min(9.5, 4.2 + atoms.length * 0.25));
  };

  container.querySelector("#mb-clear").onclick = () => {
    atoms = [{ id: ++nextId, elem: selectedElem, x: 0, y: 0, z: 0 }];
    bonds = [];
    selectedAtomId = atoms[0].id;
    linkFirstAtomId = null;
    refreshAll(0);
  };

  container.querySelectorAll("[data-tpl]").forEach((btn) => {
    btn.onclick = () => {
      const tpl = TEMPLATES_3D[btn.dataset.tpl];
      if (!tpl) return;
      atoms = tpl.atoms.map((a) => ({ ...a }));
      bonds = tpl.bonds.map((b) => ({ ...b }));
      nextId = Math.max(100, ...atoms.map((a) => a.id)) + 1;
      selectedAtomId = atoms[0]?.id ?? null;
      linkFirstAtomId = null;
      targetCamRadius = btn.dataset.tpl === "C6H6" || btn.dataset.tpl === "C2H5OH" ? 7.6 : 5.8;
      refreshAll(16);
    };
  });

  const onThemeChange = () => applySceneTheme();
  window.addEventListener("chemdex:theme-change", onThemeChange);

  // ── 60 FPS RENDER & CONTINUOUS RELAXATION LOOP ──
  let rafId = 0;
  let lastNow = performance.now();

  let inView=true;
  const visibility=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting});
  visibility.observe(viewportEl);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  function animate(now) {
    if (!viewportEl.isConnected) {
      cancelAnimationFrame(rafId);
      visibility.disconnect();
      ro.disconnect();
      window.removeEventListener("chemdex:theme-change", onThemeChange);
      renderer?.dispose();
      return;
    }
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;

    if (!inView || document.hidden) { rafId=requestAnimationFrame(animate); return; }
    if (autoSpin) targetCamTheta += dt * 0.45;
    camTheta += (targetCamTheta - camTheta) * Math.min(1, dt * 10);
    camPhi += (targetCamPhi - camPhi) * Math.min(1, dt * 10);
    camRadius += (targetCamRadius - camRadius) * Math.min(1, dt * 10);

    camera.position.set(
      camRadius * Math.sin(camPhi) * Math.sin(camTheta),
      camRadius * Math.cos(camPhi),
      camRadius * Math.sin(camPhi) * Math.cos(camTheta)
    );
    camera.lookAt(0, 0, 0);

    // Smoothly orient selection halos & pulsing 3D sockets toward camera
    const pulse = reducedMotion.matches ? 1 : 1 + Math.sin(now * 0.0055) * 0.1;
    for (const entry of atomMeshMap.values()) {
      if (entry.halo.visible) entry.halo.quaternion.copy(camera.quaternion);
    }
    for (const s of socketEntries) {
      s.ring.quaternion.copy(camera.quaternion);
      if (s.mesh !== hoveredSocket) {
        s.ring.scale.setScalar(pulse);
      }
    }

    // Smooth real-time VSEPR relaxation
    if (relaxFramesLeft > 0) {
      stepRelax3D(atoms, bonds, 2, 0.16);
      relaxFramesLeft--;
      if (relaxFramesLeft === 0) {
        rebuild3DScene();
        renderTelemetry();
      } else {
        sync3DPositionsOnly();
        if (relaxFramesLeft % 4 === 0) rebuild3DScene();
      }
    }

    if (celebrationEl) {
      celebrationEl.hidden = now > celebrateUntil;
    }

    if (renderer && viewportEl.offsetParent !== null) {
      renderer.render(scene, camera);
      updateProjectedLabels();
    }

    rafId = requestAnimationFrame(animate);
  }

  refreshAll(12);
  rafId = requestAnimationFrame(animate);
}

// ============================================================================
// 3D Atomic Orbital & Subshell Visualizer (Survey Row 69 & Row 13)
// ============================================================================
const ORBITALS = [
  {
    id: "1s",
    name: "Orbital 1s",
    subshell: "Phân lớp s (tối đa 2e)",
    level: "gdpt2018",
    levelLabel: "Chuẩn GDPT 2018 (Hóa 10)",
    quantum: "n = 1, l = 0, mₗ = 0",
    shape: "Hình cầu đối xứng quanh hạt nhân",
    desc: "Mật độ xác suất tìm thấy electron cao nhất gần hạt nhân và giảm dần đều theo mọi hướng. Lớp K (n = 1) chỉ có 1 AO 1s duy nhất.",
  },
  {
    id: "2s",
    name: "Orbital 2s",
    subshell: "Phân lớp s (tối đa 2e)",
    level: "gdpt2018",
    levelLabel: "Chuẩn GDPT 2018 (Hóa 10)",
    quantum: "n = 2, l = 0, mₗ = 0",
    shape: "Hình cầu lớn hơn 1s, có 1 mặt nút xuyên tâm",
    desc: "Kích thước đám mây electron lớn hơn 1s, năng lượng cao hơn 1s và có một vùng cầu ở giữa mật độ xác suất bằng 0.",
  },
  {
    id: "2px",
    name: "Orbital 2pₓ",
    subshell: "Phân lớp p (3 AO · tối đa 6e)",
    level: "gdpt2018",
    levelLabel: "Chuẩn GDPT 2018 (Hóa 10)",
    quantum: "n = 2, l = 1, mₗ = +1",
    shape: "Hình số 8 nổi định hướng dọc trục Ox",
    desc: "Gồm 2 thùy đối xứng ngược pha (+ / −) qua mặt phẳng nút yOz đi qua hạt nhân.",
  },
  {
    id: "2py",
    name: "Orbital 2pᵧ",
    subshell: "Phân lớp p (3 AO · tối đa 6e)",
    level: "gdpt2018",
    levelLabel: "Chuẩn GDPT 2018 (Hóa 10)",
    quantum: "n = 2, l = 1, mₗ = -1",
    shape: "Hình số 8 nổi định hướng dọc trục Oy",
    desc: "Vuông góc với 2pₓ và 2p_z, có cùng mức năng lượng với các AO 2p còn lại trong nguyên tử tự do.",
  },
  {
    id: "2pz",
    name: "Orbital 2p_z",
    subshell: "Phân lớp p (3 AO · tối đa 6e)",
    level: "gdpt2018",
    levelLabel: "Chuẩn GDPT 2018 (Hóa 10)",
    quantum: "n = 2, l = 1, mₗ = 0",
    shape: "Hình số 8 nổi định hướng dọc trục Oz",
    desc: "Thường được quy ước là trục tạo liên kết σ (sigma) khi hai nguyên tử tiến lại gần nhau.",
  },
  {
    id: "3dz2",
    name: "Orbital 3d_z²",
    subshell: "Phân lớp d (5 AO · tối đa 10e)",
    level: "extended",
    levelLabel: "Mở rộng · HSG / Đại học",
    quantum: "n = 3, l = 2, mₗ = 0",
    shape: "Hai thùy dọc trục Oz kèm vòng xuyến trong mặt phẳng xOy",
    desc: "Đặc trưng quan trọng trong hóa học kim loại chuyển tiếp (nhóm B) và thuyết trường tinh thể phức chất.",
  },
  {
    id: "3dxy",
    name: "Orbital 3d_xy",
    subshell: "Phân lớp d (5 AO · tối đa 10e)",
    level: "extended",
    levelLabel: "Mở rộng · HSG / Đại học",
    quantum: "n = 3, l = 2, mₗ = -2",
    shape: "4 thùy hình hoa bốn cánh nằm giữa trục Ox và Oy",
    desc: "Bốn thùy xen kẽ dấu pha (+ / −) nằm trên các đường phân giác góc 45° trong mặt phẳng xOy.",
  },
];

function sampleOrbitalPoints(id) {
  const pts = [];
  const pushLobe = (cx, cy, cz, rx, ry, rz, phase, count) => {
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const sx = Math.sin(phi) * Math.cos(theta);
      const sy = Math.sin(phi) * Math.sin(theta);
      const sz = Math.cos(phi);
      pts.push({ x: cx + sx * rx, y: cy + sy * ry, z: cz + sz * rz, phase });
    }
  };

  if (id === "1s") {
    pushLobe(0, 0, 0, 0.95, 0.95, 0.95, 1, 320);
  } else if (id === "2s") {
    pushLobe(0, 0, 0, 0.45, 0.45, 0.45, -1, 140);
    pushLobe(0, 0, 0, 1.25, 1.25, 1.25, 1, 320);
  } else if (id === "2px") {
    pushLobe(0.72, 0, 0, 0.68, 0.45, 0.45, 1, 190);
    pushLobe(-0.72, 0, 0, 0.68, 0.45, 0.45, -1, 190);
  } else if (id === "2py") {
    pushLobe(0, 0.72, 0, 0.45, 0.68, 0.45, 1, 190);
    pushLobe(0, -0.72, 0, 0.45, 0.68, 0.45, -1, 190);
  } else if (id === "2pz") {
    pushLobe(0, 0, 0.72, 0.45, 0.45, 0.68, 1, 190);
    pushLobe(0, 0, -0.72, 0.45, 0.45, 0.68, -1, 190);
  } else if (id === "3dz2") {
    pushLobe(0, 0, 0.78, 0.36, 0.36, 0.72, 1, 160);
    pushLobe(0, 0, -0.78, 0.36, 0.36, 0.72, 1, 160);
    for (let i = 0; i < 200; i++) {
      const u = (i / 200) * Math.PI * 2 * 13;
      const v = (i / 200) * Math.PI * 2;
      const R = 0.68;
      const r = 0.2;
      pts.push({
        x: (R + r * Math.cos(u)) * Math.cos(v),
        y: (R + r * Math.cos(u)) * Math.sin(v),
        z: r * Math.sin(u),
        phase: -1,
      });
    }
  } else if (id === "3dxy") {
    const diag = 0.62;
    pushLobe(diag, diag, 0, 0.42, 0.42, 0.32, 1, 110);
    pushLobe(-diag, -diag, 0, 0.42, 0.42, 0.32, 1, 110);
    pushLobe(diag, -diag, 0, 0.42, 0.42, 0.32, -1, 110);
    pushLobe(-diag, diag, 0, 0.42, 0.42, 0.32, -1, 110);
  }
  return pts;
}

export function mountOrbitalViewer(container) {
  let activeId = "2pz";
  let rotX = -0.45;
  let rotY = 0.65;
  let autoSpin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rafId = 0;
  let points = sampleOrbitalPoints(activeId);

  container.innerHTML = `
    <div class="orb-shell">
      <div class="panel orb-selector">
        <div class="orb-head">
          <div>
            <span class="eyebrow">HÌNH DẠNG ORBITAL &amp; PHÂN LỚP ELECTRON 3D</span>
            <h3>Quan sát đám mây xác suất electron (AO s, p, d)</h3>
          </div>
          <button type="button" class="button" id="orb-spin-btn">⏸ Dừng xoay</button>
        </div>
        <div class="orb-buttons" id="orb-buttons"></div>
      </div>

      <div class="orb-grid">
        <section class="panel orb-stage-card">
          <canvas id="orb-canvas" width="520" height="360" class="orb-canvas" aria-label="Mô hình 3D orbital nguyên tử có thể xoay"></canvas>
          <p class="muted" style="text-align:center;font-size:12px;margin:8px 0 0">
            Kéo bằng chuột hoặc ngón tay để xoay 360° · Màu xanh lam (+) và màu san hô (−) biểu thị hai pha sóng của orbital
          </p>
        </section>

        <section class="panel orb-info-card" id="orb-info"></section>
      </div>

      <div class="panel orb-aufbau">
        <div class="section-label">THỨ TỰ MỨC NĂNG LƯỢNG PHÂN LỚP (NGUYÊN LÝ VỮNG BỀN — GDPT 2018)</div>
        <div class="orb-aufbau-strip" role="list" aria-label="Dãy năng lượng phân lớp electron từ 1s² đến 5s²">
          <span role="listitem">1s<sup>2</sup></span><i aria-hidden="true">→</i><span role="listitem">2s<sup>2</sup></span><i aria-hidden="true">→</i><span role="listitem">2p<sup>6</sup></span><i aria-hidden="true">→</i><span role="listitem">3s<sup>2</sup></span><i aria-hidden="true">→</i><span role="listitem">3p<sup>6</sup></span><i aria-hidden="true">→</i><span role="listitem">4s<sup>2</sup></span><i aria-hidden="true">→</i><span role="listitem">3d<sup>10</sup></span><i aria-hidden="true">→</i><span role="listitem">4p<sup>6</sup></span><i aria-hidden="true">→</i><span role="listitem">5s<sup>2</sup></span>
        </div>
        <p class="muted" style="margin:8px 0 0;font-size:12px">
          Số AO tối đa mỗi phân lớp: <strong>s (1 AO · 2e)</strong> · <strong>p (3 AO · 6e)</strong> · <strong>d (5 AO · 10e)</strong> · <strong>f (7 AO · 14e)</strong>.
        </p>
      </div>
    </div>
  `;

  const canvas = container.querySelector("#orb-canvas");
  const ctx = canvas.getContext("2d");
  const infoEl = container.querySelector("#orb-info");
  const buttonsEl = container.querySelector("#orb-buttons");
  const spinBtn = container.querySelector("#orb-spin-btn");

  function project(p) {
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const cx = Math.cos(rotX), sx = Math.sin(rotX);
    const x1 = p.x * cy - p.z * sy;
    const z1 = p.x * sy + p.z * cy;
    const y2 = p.y * cx - z1 * sx;
    const z2 = p.y * sx + z1 * cx;
    const scale = 290 / (3.4 - z2);
    return {
      x: canvas.width / 2 + x1 * scale,
      y: canvas.height / 2 - y2 * scale,
      z: z2,
      scale,
    };
  }

  function draw() {
    if (!canvas.isConnected) {
      cancelAnimationFrame(rafId);
      return;
    }
    if (autoSpin) rotY += 0.008;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const grad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 10, canvas.width / 2, canvas.height / 2, 220);
    grad.addColorStop(0, "rgba(56, 189, 248, 0.16)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const origin = project({ x: 0, y: 0, z: 0 });
    const axes = [
      { to: { x: 1.55, y: 0, z: 0 }, label: "x", color: "#f87171" },
      { to: { x: 0, y: 1.55, z: 0 }, label: "y", color: "#4ade80" },
      { to: { x: 0, y: 0, z: 1.55 }, label: "z", color: "#60a5fa" },
    ];
    for (const ax of axes) {
      const p = project(ax.to);
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = ax.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = ax.color;
      ctx.font = "bold 13px monospace";
      ctx.fillText(ax.label, p.x + 5, p.y + 4);
    }

    const projected = points.map((pt) => ({ ...project(pt), phase: pt.phase })).sort((a, b) => a.z - b.z);
    for (const pt of projected) {
      const radius = Math.max(2, (pt.scale / 85) * 3.1);
      const alpha = Math.max(0.22, Math.min(0.92, (pt.z + 1.8) / 3.1));
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = pt.phase > 0 ? `rgba(56, 189, 248, ${alpha})` : `rgba(251, 113, 133, ${alpha})`;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fde047";
    ctx.fill();

    rafId = requestAnimationFrame(draw);
  }

  function renderOrbitalInfo() {
    const item = ORBITALS.find((o) => o.id === activeId) ?? ORBITALS[0];
    buttonsEl.innerHTML = ORBITALS.map(
      (o) => `<button type="button" class="chip ${o.id === activeId ? "is-active" : ""}" data-orb="${o.id}">${escape(o.name)}</button>`
    ).join("");
    buttonsEl.querySelectorAll("[data-orb]").forEach((btn) => {
      btn.onclick = () => {
        activeId = btn.dataset.orb;
        points = sampleOrbitalPoints(activeId);
        renderOrbitalInfo();
      };
    });

    infoEl.innerHTML = `
      <span class="badge ${item.level === "gdpt2018" ? "orb-badge-gdpt" : "orb-badge-ext"}">${escape(item.levelLabel)}</span>
      <h3 style="margin:10px 0 4px">${escape(item.name)}</h3>
      <p class="muted" style="margin:0 0 12px">${escape(item.subshell)}</p>
      <div class="orb-detail-list">
        <div><strong>Hình dạng:</strong> ${escape(item.shape)}</div>
        <div><strong>Bộ số lượng tử (mở rộng HSG):</strong> <code>${escape(item.quantum)}</code></div>
        <div><strong>Giải thích:</strong> ${escape(item.desc)}</div>
      </div>
    `;
  }

  let dragging = false, lx = 0, ly = 0;
  canvas.addEventListener("pointerdown", (ev) => {
    dragging = true;
    autoSpin = false;
    spinBtn.textContent = "↻ Tự xoay";
    lx = ev.clientX;
    ly = ev.clientY;
    canvas.setPointerCapture?.(ev.pointerId);
  });
  canvas.addEventListener("pointermove", (ev) => {
    if (!dragging) return;
    rotY += (ev.clientX - lx) * 0.012;
    rotX += (ev.clientY - ly) * 0.012;
    lx = ev.clientX;
    ly = ev.clientY;
  });
  canvas.addEventListener("pointerup", () => {
    dragging = false;
  });

  spinBtn.onclick = () => {
    autoSpin = !autoSpin;
    spinBtn.textContent = autoSpin ? "⏸ Dừng xoay" : "↻ Tự xoay";
  };

  renderOrbitalInfo();
  draw();
}
