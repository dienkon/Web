import { escape, toast } from "./common.js";
import { toSDF } from "../shared/chemistry/structure-generator.mjs";
import { CPK_COLORS } from "./viewer-canvas.js";

const ATOM_PALETTE = [
  { elem: "C", name: "Carbon", valence: 4, color: "#475569", text: "#ffffff" },
  { elem: "H", name: "Hydrogen", valence: 1, color: "#e2e8f0", text: "#0f172a" },
  { elem: "O", name: "Oxygen", valence: 2, color: "#ef4444", text: "#ffffff" },
  { elem: "N", name: "Nitrogen", valence: 3, color: "#3b82f6", text: "#ffffff" },
  { elem: "Cl", name: "Chlorine", valence: 1, color: "#22c55e", text: "#052e16" },
  { elem: "S", name: "Sulfur", valence: 2, color: "#eab308", text: "#1e293b" },
  { elem: "P", name: "Phosphorus", valence: 3, color: "#f97316", text: "#ffffff" },
];

const VALENCE_MAP = Object.fromEntries(ATOM_PALETTE.map((a) => [a.elem, a.valence]));
const COLOR_MAP = Object.fromEntries(ATOM_PALETTE.map((a) => [a.elem, a.color]));
const TEXT_MAP = Object.fromEntries(ATOM_PALETTE.map((a) => [a.elem, a.text]));

const KNOWN_MOLECULES = {
  H2: { name: "Hydrogen", geometry: "Đường thẳng", angle: "—", polarity: "Không phân cực", note: "Liên kết cộng hóa trị không cực H—H." },
  O2: { name: "Oxygen", geometry: "Đường thẳng", angle: "—", polarity: "Không phân cực", note: "Liên kết đôi O=O." },
  N2: { name: "Nitrogen", geometry: "Đường thẳng", angle: "—", polarity: "Không phân cực", note: "Liên kết ba N≡N rất bền (năng lượng liên kết 945 kJ/mol)." },
  Cl2: { name: "Chlorine", geometry: "Đường thẳng", angle: "—", polarity: "Không phân cực", note: "Liên kết đơn Cl—Cl." },
  HCl: { name: "Hydrogen chloride", geometry: "Đường thẳng", angle: "—", polarity: "Phân cực", note: "Liên kết cộng hóa trị có cực hướng về phía Cl." },
  H2O: { name: "Water", geometry: "Hình góc (chữ V)", angle: "104,5°", polarity: "Phân cực mạnh", note: "Nguyên tử O lai hóa sp³ với 2 cặp electron chưa liên kết." },
  H2S: { name: "Hydrogen sulfide", geometry: "Hình góc (chữ V)", angle: "92,1°", polarity: "Phân cực", note: "Tương tự nước nhưng góc liên kết nhỏ hơn." },
  NH3: { name: "Ammonia", geometry: "Chóp tam giác", angle: "107°", polarity: "Phân cực", note: "Nguyên tử N lai hóa sp³ còn 1 cặp electron tự do." },
  CH4: { name: "Methane", geometry: "Tứ diện đều", angle: "109,5°", polarity: "Không phân cực", note: "Alkane đơn giản nhất, nguyên tử C lai hóa sp³." },
  CO2: { name: "Carbon dioxide", geometry: "Đường thẳng", angle: "180°", polarity: "Không phân cực", note: "Hai liên kết đôi O=C=O đối xứng nên momen lưỡng cực triệt tiêu." },
  C2H6: { name: "Ethane", geometry: "Hai tứ diện nối nhau", angle: "109,5°", polarity: "Không phân cực", note: "Alkane có 1 liên kết đơn C—C tự do quay." },
  C2H4: { name: "Ethene (Ethylene)", geometry: "Phẳng tam giác", angle: "120°", polarity: "Không phân cực", note: "Alkene đơn giản nhất, chứa 1 liên kết đôi C=C (1 σ + 1 π), cả 6 nguyên tử nằm trên cùng một mặt phẳng." },
  C2H2: { name: "Ethyne (Acetylene)", geometry: "Đường thẳng", angle: "180°", polarity: "Không phân cực", note: "Alkyne đơn giản nhất, chứa 1 liên kết ba C≡C (1 σ + 2 π), cả 4 nguyên tử thẳng hàng." },
  CH2O: { name: "Methanal (Formaldehyde)", geometry: "Phẳng tam giác", angle: "120°", polarity: "Phân cực", note: "Aldehyde đơn giản nhất chứa nhóm chức C=O." },
  CH4O: { name: "Methanol", geometry: "Tứ diện quanh C, góc quanh O", angle: "109,5° / 104,5°", polarity: "Phân cực", note: "Alcohol đơn giản nhất (CH₃OH), tạo liên kết hydrogen." },
  C2H6O: { name: "Ethanol / Methoxymethane", geometry: "Tứ diện quanh C, góc quanh O", angle: "109,5° / 104,5°", polarity: "Phân cực", note: "C₂H₅OH (ethanol) hoặc CH₃—O—CH₃ (dimethyl ether) tùy cách nối nguyên tử O." },
  C2H4O2: { name: "Ethanoic acid (Acetic acid)", geometry: "Tứ diện (CH₃) + phẳng (COOH)", angle: "109,5° / 120°", polarity: "Phân cực", note: "Acid hữu cơ quen thuộc trong giấm ăn (CH₃COOH)." },
  C3H8: { name: "Propane", geometry: "Mạch gấp khúc tứ diện", angle: "109,5°", polarity: "Không phân cực", note: "Thành phần chính của khí gas hóa lỏng (LPG)." },
  CHCl3: { name: "Trichloromethane (Chloroform)", geometry: "Tứ diện", angle: "109,5°", polarity: "Phân cực", note: "Dẫn xuất halogen của methane." },
  CCl4: { name: "Tetrachloromethane", geometry: "Tứ diện đều", angle: "109,5°", polarity: "Không phân cực", note: "Đối xứng hoàn toàn nên không phân cực." },
  HCN: { name: "Hydrogen cyanide", geometry: "Đường thẳng", angle: "180°", polarity: "Phân cực", note: "Chứa liên kết ba C≡N." },
  PH3: { name: "Phosphine", geometry: "Chóp tam giác", angle: "93,5°", polarity: "Phân cực yếu", note: "Tương tự NH₃ nhưng góc liên kết gần 90°." },
};

const BUILD_CHALLENGES = [
  { id: "ch4", formula: "CH4", title: "Methane (CH₄)", hint: "Đặt 1 C ở giữa, nối 4 liên kết đơn với 4 H (hoặc bấm Tự thêm H)." },
  { id: "h2o", formula: "H2O", title: "Water (H₂O)", hint: "Đặt 1 O, nối 2 liên kết đơn với 2 H." },
  { id: "co2", formula: "CO2", title: "Carbon dioxide (CO₂)", hint: "Đặt 1 C ở giữa và 2 O hai bên, chọn Liên kết đôi (=) nối O=C=O." },
  { id: "nh3", formula: "NH3", title: "Ammonia (NH₃)", hint: "Đặt 1 N ở giữa, nối 3 liên kết đơn với 3 H." },
  { id: "c2h4", formula: "C2H4", title: "Ethene (C₂H₄)", hint: "Đặt 2 C nối nhau bằng Liên kết đôi (=), rồi bấm Tự thêm H!" },
  { id: "c2h2", formula: "C2H2", title: "Ethyne (C₂H₂)", hint: "Đặt 2 C nối nhau bằng Liên kết ba (≡), rồi bấm Tự thêm H!" },
  { id: "c2h6o", formula: "C2H6O", title: "Ethanol (C₂H₅OH)", hint: "Nối mạch C—C—O bằng liên kết đơn, rồi bấm Tự thêm H!" },
  { id: "c2h4o2", formula: "C2H4O2", title: "Acetic acid (CH₃COOH)", hint: "Nối C—C, từ C thứ hai nối đôi (=) với 1 O và nối đơn (—) với 1 O khác, rồi bấm Tự thêm H!" },
];

const QUICK_TEMPLATES = {
  CH4: {
    atoms: [
      { id: 1, elem: "C", x: 240, y: 150 },
      { id: 2, elem: "H", x: 240, y: 78 },
      { id: 3, elem: "H", x: 240, y: 222 },
      { id: 4, elem: "H", x: 168, y: 150 },
      { id: 5, elem: "H", x: 312, y: 150 },
    ],
    bonds: [
      { a: 1, b: 2, order: 1 },
      { a: 1, b: 3, order: 1 },
      { a: 1, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 },
    ],
  },
  C2H4: {
    atoms: [
      { id: 1, elem: "C", x: 195, y: 150 },
      { id: 2, elem: "C", x: 285, y: 150 },
      { id: 3, elem: "H", x: 145, y: 95 },
      { id: 4, elem: "H", x: 145, y: 205 },
      { id: 5, elem: "H", x: 335, y: 95 },
      { id: 6, elem: "H", x: 335, y: 205 },
    ],
    bonds: [
      { a: 1, b: 2, order: 2 },
      { a: 1, b: 3, order: 1 },
      { a: 1, b: 4, order: 1 },
      { a: 2, b: 5, order: 1 },
      { a: 2, b: 6, order: 1 },
    ],
  },
  CO2: {
    atoms: [
      { id: 1, elem: "O", x: 145, y: 150 },
      { id: 2, elem: "C", x: 240, y: 150 },
      { id: 3, elem: "O", x: 335, y: 150 },
    ],
    bonds: [
      { a: 1, b: 2, order: 2 },
      { a: 2, b: 3, order: 2 },
    ],
  },
  C2H5OH: {
    atoms: [
      { id: 1, elem: "C", x: 155, y: 155 },
      { id: 2, elem: "C", x: 235, y: 155 },
      { id: 3, elem: "O", x: 310, y: 130 },
      { id: 4, elem: "H", x: 365, y: 165 },
      { id: 5, elem: "H", x: 100, y: 155 },
      { id: 6, elem: "H", x: 155, y: 95 },
      { id: 7, elem: "H", x: 155, y: 215 },
      { id: 8, elem: "H", x: 235, y: 95 },
      { id: 9, elem: "H", x: 235, y: 215 },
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
};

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

function bondLengthFor(e1, e2, order = 1) {
  if (e1 === "H" || e2 === "H") return 1.09;
  if (order === 3) return 1.20;
  if (order === 2) return 1.33;
  return 1.52;
}

/** Deterministic 3D VSEPR + force-directed relaxation converting 2D canvas graph into realistic 3D coordinates. */
function relaxGraphTo3D(atoms, bonds) {
  if (!atoms.length) return { atoms: [], bonds: [] };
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

  // Initial 3D seed from 2D coords + controlled z-offset so tetrahedral / pyramidal atoms pop cleanly into 3D
  const cx = atoms.reduce((s, a) => s + a.x, 0) / atoms.length;
  const cy = atoms.reduce((s, a) => s + a.y, 0) / atoms.length;
  const pos = atoms.map((a, i) => {
    const hasMulti = adj[i].some((nb) => nb.order >= 2);
    const zSeed = hasMulti ? 0 : (((i * 37) % 11) - 5) * 0.14;
    return {
      elem: a.elem,
      x: (a.x - cx) / 52,
      y: -(a.y - cy) / 52,
      z: zSeed,
    };
  });

  // For single central atom with 3 or 4 neighbors (e.g. CH4, NH3, H2O), give exact VSEPR initial directions
  if (atoms.length >= 3 && atoms.length <= 5) {
    const centerIdx = adj.findIndex((list) => list.length === atoms.length - 1);
    if (centerIdx >= 0) {
      const nbs = adj[centerIdx].map((e) => e.to);
      const centerEl = pos[centerIdx].elem;
      pos[centerIdx].x = 0;
      pos[centerIdx].y = 0;
      pos[centerIdx].z = 0;
      if (nbs.length === 4) {
        const dirs = [
          [1, 1, 1],
          [1, -1, -1],
          [-1, 1, -1],
          [-1, -1, 1],
        ];
        nbs.forEach((ni, k) => {
          const L = bondLengthFor(centerEl, pos[ni].elem, adj[centerIdx][k].order) / Math.sqrt(3);
          pos[ni].x = dirs[k][0] * L;
          pos[ni].y = dirs[k][1] * L;
          pos[ni].z = dirs[k][2] * L;
        });
        return { atoms: pos, bonds: normBonds };
      }
      if (nbs.length === 3 && (centerEl === "N" || centerEl === "P")) {
        // Trigonal pyramidal (~107°)
        nbs.forEach((ni, k) => {
          const L = bondLengthFor(centerEl, pos[ni].elem, 1);
          const ang = (k * 2 * Math.PI) / 3;
          pos[ni].x = Math.cos(ang) * L * 0.94;
          pos[ni].y = -L * 0.34;
          pos[ni].z = Math.sin(ang) * L * 0.94;
        });
        return { atoms: pos, bonds: normBonds };
      }
      if (nbs.length === 2 && (centerEl === "O" || centerEl === "S")) {
        // Bent (~104.5°)
        const half = (104.5 * Math.PI) / 360;
        const L0 = bondLengthFor(centerEl, pos[nbs[0]].elem, 1);
        const L1 = bondLengthFor(centerEl, pos[nbs[1]].elem, 1);
        pos[nbs[0]].x = -Math.sin(half) * L0;
        pos[nbs[0]].y = -Math.cos(half) * L0;
        pos[nbs[0]].z = 0;
        pos[nbs[1]].x = Math.sin(half) * L1;
        pos[nbs[1]].y = -Math.cos(half) * L1;
        pos[nbs[1]].z = 0;
        return { atoms: pos, bonds: normBonds };
      }
    }
  }

  // Iterative spring + VSEPR angular repulsion relaxation
  for (let iter = 0; iter < 140; iter++) {
    const forces = pos.map(() => ({ x: 0, y: 0, z: 0 }));

    // Bond length springs
    for (const b of normBonds) {
      const p1 = pos[b.a];
      const p2 = pos[b.b];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dz = p2.z - p1.z;
      const dist = Math.hypot(dx, dy, dz) || 0.001;
      const target = bondLengthFor(p1.elem, p2.elem, b.order);
      const diff = (dist - target) * 0.28;
      const fx = (dx / dist) * diff;
      const fy = (dy / dist) * diff;
      const fz = (dz / dist) * diff;
      forces[b.a].x += fx;
      forces[b.a].y += fy;
      forces[b.a].z += fz;
      forces[b.b].x -= fx;
      forces[b.b].y -= fy;
      forces[b.b].z -= fz;
    }

    // Non-bonded repulsion (pushes bonded neighbors apart into VSEPR angles!)
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const bonded = adj[i].some((nb) => nb.to === j);
        if (bonded) continue;
        const dx = pos[j].x - pos[i].x;
        const dy = pos[j].y - pos[i].y;
        const dz = pos[j].z - pos[i].z;
        const dist2 = dx * dx + dy * dy + dz * dz + 0.04;
        const dist = Math.sqrt(dist2);
        const rep = 0.22 / dist2;
        forces[i].x -= (dx / dist) * rep;
        forces[i].y -= (dy / dist) * rep;
        forces[i].z -= (dz / dist) * rep;
        forces[j].x += (dx / dist) * rep;
        forces[j].y += (dy / dist) * rep;
        forces[j].z += (dz / dist) * rep;
      }
    }

    // Keep sp2 / sp centers planar
    for (let i = 0; i < pos.length; i++) {
      if (adj[i].some((nb) => nb.order >= 2)) {
        forces[i].z -= pos[i].z * 0.35;
        for (const nb of adj[i]) {
          forces[nb.to].z -= pos[nb.to].z * 0.25;
        }
      }
    }

    for (let i = 0; i < pos.length; i++) {
      pos[i].x += Math.max(-0.25, Math.min(0.25, forces[i].x));
      pos[i].y += Math.max(-0.25, Math.min(0.25, forces[i].y));
      pos[i].z += Math.max(-0.25, Math.min(0.25, forces[i].z));
    }
  }

  return { atoms: pos, bonds: normBonds };
}

export function mountMoleculeBuilder(container) {
  let nextId = 10;
  let atoms = structuredClone(QUICK_TEMPLATES.C2H4.atoms);
  let bonds = structuredClone(QUICK_TEMPLATES.C2H4.bonds);
  let activeTool = "atom"; // 'atom' | 'bond' | 'erase'
  let activeElem = "C";
  let activeBondOrder = 1;
  let selectedAtomId = null;
  let activeChallengeId = "c2h4";
  let completedChallenges = new Set();

  container.innerHTML = `
    <div class="mb-shell">
      <div class="panel mb-challenges-bar">
        <div class="mb-bar-head">
          <div>
            <span class="eyebrow">THỬ THÁCH LẮP GHÉP PHÂN TỬ GDPT 2018</span>
            <h3>Chọn mục tiêu hoặc tự do sáng tạo phân tử 3D của bạn</h3>
          </div>
          <span id="mb-challenge-progress" class="badge">0 / ${BUILD_CHALLENGES.length} hoàn thành</span>
        </div>
        <div class="mb-challenge-chips" id="mb-challenge-chips"></div>
        <p id="mb-challenge-hint" class="muted" style="margin:6px 0 0;font-size:13px"></p>
      </div>

      <div class="mb-grid">
        <!-- Left: Interactive 2D Graph Builder -->
        <section class="panel mb-workspace">
          <div class="mb-toolbar">
            <div class="mb-group" role="group" aria-label="Chọn nguyên tử">
              <span class="mb-group-label">Nguyên tử:</span>
              ${ATOM_PALETTE.map(
                (a) =>
                  `<button type="button" class="mb-atom-btn ${a.elem === activeElem ? "is-active" : ""}" data-elem="${a.elem}" title="${a.name} (hóa trị ${a.valence})">
                    <span class="mb-dot" style="background:${a.color}"></span>${a.elem}
                  </button>`
              ).join("")}
            </div>
            <div class="mb-group" role="group" aria-label="Công cụ liên kết">
              <span class="mb-group-label">Liên kết:</span>
              <button type="button" class="button mb-tool-btn" data-bond="1">Đơn (—)</button>
              <button type="button" class="button mb-tool-btn" data-bond="2">Đôi (=)</button>
              <button type="button" class="button mb-tool-btn" data-bond="3">Ba (≡)</button>
              <button type="button" class="button mb-tool-btn" data-erase="1">🗑 Xóa</button>
            </div>
          </div>

          <div class="mb-canvas-wrap">
            <svg id="mb-svg" viewBox="0 0 480 300" class="mb-svg" role="application" aria-label="Bảng lắp ghép nguyên tử và liên kết">
              <defs>
                <pattern id="mb-grid-pat" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.12)" stroke-width="1"/>
                </pattern>
              </defs>
              <rect width="480" height="300" fill="url(#mb-grid-pat)"/>
              <g id="mb-bonds-layer"></g>
              <g id="mb-atoms-layer"></g>
            </svg>
            <div class="mb-canvas-tip" id="mb-canvas-tip">
              Chạm vùng trống để thêm nguyên tử · Chọn chế độ Liên kết rồi chạm 2 nguyên tử để nối · Kéo để di chuyển
            </div>
          </div>

          <div class="mb-actions">
            <button type="button" class="button primary" id="mb-auto-h">✨ Tự thêm H đủ hóa trị</button>
            <button type="button" class="button" id="mb-render-3d">🧊 Cập nhật mô hình 3D</button>
            <button type="button" class="button" id="mb-clear">↺ Xóa bảng</button>
            <div class="mb-quick-presets">
              <span class="muted" style="font-size:12px">Mẫu nhanh:</span>
              <button type="button" class="chip" data-preset="CH4">CH₄</button>
              <button type="button" class="chip" data-preset="C2H4">C₂H₄</button>
              <button type="button" class="chip" data-preset="CO2">CO₂</button>
              <button type="button" class="chip" data-preset="C2H5OH">C₂H₅OH</button>
            </div>
          </div>

          <div id="mb-validation-box" class="mb-validation-box"></div>
        </section>

        <!-- Right: Live 3D Viewer & Chemical Analysis -->
        <section class="panel mb-viewer-card">
          <div class="mb-info-strip" id="mb-info-strip"></div>
          <chem-structure-viewer id="mb-3d-viewer"></chem-structure-viewer>
        </section>
      </div>
    </div>
  `;

  const svg = container.querySelector("#mb-svg");
  const bondsLayer = container.querySelector("#mb-bonds-layer");
  const atomsLayer = container.querySelector("#mb-atoms-layer");
  const validationBox = container.querySelector("#mb-validation-box");
  const infoStrip = container.querySelector("#mb-info-strip");
  const viewerEl = container.querySelector("#mb-3d-viewer");

  function getUsedValence(atomId) {
    return bonds.reduce((sum, b) => (b.a === atomId || b.b === atomId ? sum + b.order : sum), 0);
  }

  function isConnectedGraph() {
    if (atoms.length <= 1) return true;
    const seen = new Set([atoms[0].id]);
    const queue = [atoms[0].id];
    while (queue.length) {
      const cur = queue.shift();
      for (const b of bonds) {
        const next = b.a === cur ? b.b : b.b === cur ? b.a : null;
        if (next && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return seen.size === atoms.length;
  }

  function updateToolbarUI() {
    container.querySelectorAll(".mb-atom-btn").forEach((btn) => {
      btn.classList.toggle("is-active", activeTool === "atom" && btn.dataset.elem === activeElem);
    });
    container.querySelectorAll("[data-bond]").forEach((btn) => {
      btn.classList.toggle("primary", activeTool === "bond" && Number(btn.dataset.bond) === activeBondOrder);
    });
    const eraseBtn = container.querySelector("[data-erase]");
    if (eraseBtn) eraseBtn.classList.toggle("primary", activeTool === "erase");
  }

  function renderChallenges() {
    const chipsHost = container.querySelector("#mb-challenge-chips");
    const hintEl = container.querySelector("#mb-challenge-hint");
    const progEl = container.querySelector("#mb-challenge-progress");
    if (progEl) progEl.textContent = `${completedChallenges.size} / ${BUILD_CHALLENGES.length} hoàn thành`;
    chipsHost.innerHTML = BUILD_CHALLENGES.map((ch) => {
      const done = completedChallenges.has(ch.id);
      const active = ch.id === activeChallengeId;
      return `<button type="button" class="chip ${active ? "is-active" : ""} ${done ? "is-done" : ""}" data-challenge="${ch.id}">
        ${done ? "✓ " : ""}${escape(ch.title)}
      </button>`;
    }).join("");
    chipsHost.querySelectorAll("[data-challenge]").forEach((btn) => {
      btn.onclick = () => {
        activeChallengeId = btn.dataset.challenge;
        renderChallenges();
      };
    });
    const active = BUILD_CHALLENGES.find((c) => c.id === activeChallengeId);
    if (hintEl && active) {
      hintEl.innerHTML = `<strong>Mục tiêu đang chọn (${escape(active.title)}):</strong> ${escape(active.hint)}`;
    }
  }

  function updateAnalysisAnd3D(shouldRender3D = true) {
    const formula = computeFormula(atoms);
    const valenceIssues = [];
    for (const a of atoms) {
      const used = getUsedValence(a.id);
      const target = VALENCE_MAP[a.elem] ?? 1;
      if (used > target) valenceIssues.push(`${a.elem}#${a.id} vượt hóa trị (${used}/${target})`);
      else if (used < target) valenceIssues.push(`${a.elem} còn thiếu ${target - used} liên kết`);
    }
    const connected = isConnectedGraph();
    const isValid = atoms.length > 0 && valenceIssues.length === 0 && connected;
    const match = isValid ? KNOWN_MOLECULES[formula] : null;

    // Check challenge completion
    if (isValid && activeChallengeId) {
      const ch = BUILD_CHALLENGES.find((c) => c.id === activeChallengeId);
      if (ch && ch.formula === formula && !completedChallenges.has(ch.id)) {
        completedChallenges.add(ch.id);
        renderChallenges();
        toast(`🎉 Xuất sắc! Bạn đã lắp đúng phân tử ${ch.title}!`);
      }
    }

    if (!atoms.length) {
      validationBox.innerHTML = `<div class="mb-status neutral">Bảng đang trống. Chọn nguyên tử (C, H, O, N...) và chạm vào bảng để bắt đầu lắp phân tử.</div>`;
    } else if (!connected) {
      validationBox.innerHTML = `<div class="mb-status warn">⚠️ Các nguyên tử chưa nối liền thành 1 phân tử duy nhất. Chọn công cụ <strong>Liên kết</strong> rồi chạm lần lượt 2 nguyên tử để nối!</div>`;
    } else if (valenceIssues.length) {
      validationBox.innerHTML = `<div class="mb-status warn"><strong>Kiểm tra hóa trị / Quy tắc Octet:</strong> ${escape(valenceIssues.slice(0, 3).join(" · "))}. Mẹo: bấm <strong>✨ Tự thêm H đủ hóa trị</strong>!</div>`;
    } else {
      validationBox.innerHTML = `<div class="mb-status ok">✅ <strong>Hợp lệ hóa trị 100%!</strong> Tất cả nguyên tử đều thỏa mãn hóa trị bền (quy tắc octet / duplet).</div>`;
    }

    infoStrip.innerHTML = `
      <div class="mb-info-head">
        <div>
          <span class="section-label">PHÂN TỬ BẠN ĐANG LẮP</span>
          <h3 style="margin:2px 0 0">${atoms.length ? formatFormulaSub(formula) : "Chưa có nguyên tử"}${match ? ` · ${escape(match.name)}` : ""}</h3>
        </div>
        <span class="badge">${atoms.length} nguyên tử · ${bonds.length} liên kết</span>
      </div>
      ${
        match
          ? `<div class="mb-vsepr-grid">
              <span><strong>Hình học VSEPR:</strong> ${escape(match.geometry)}</span>
              <span><strong>Góc liên kết:</strong> ${escape(match.angle)}</span>
              <span><strong>Tính phân cực:</strong> ${escape(match.polarity)}</span>
            </div>
            <p class="muted" style="margin:6px 0 0;font-size:12px">${escape(match.note)}</p>`
          : `<p class="muted" style="margin:6px 0 0;font-size:12px">${isValid ? "Phân tử hợp lệ! Xoay mô hình 3D bên dưới và chạm 2–3 nguyên tử để đo độ dài & góc liên kết." : "Hoàn thiện đủ hóa trị để nhận diện tên IUPAC & hình học VSEPR."}</p>`
      }
    `;

    if (shouldRender3D && atoms.length && viewerEl) {
      const model3D = relaxGraphTo3D(atoms, bonds);
      const sdf = toSDF(model3D, match?.name || formula || "Custom Molecule");
      viewerEl.open({
        id: `builder-${formula || "custom"}`,
        formula: formula || "Custom",
        name_vi: match?.name || formula || "Phân tử tự lắp ghép",
        kind: "molecule",
        inlineSDF: sdf,
        inlineModel: {
          ...model3D,
          note: "Mô hình 3D tạo trực tiếp từ sơ đồ bạn vừa lắp ghép (VSEPR + tối ưu lực đẩy 3D).",
        },
      });
    }
  }

  function renderSVG() {
    bondsLayer.innerHTML = "";
    atomsLayer.innerHTML = "";

    const byId = new Map(atoms.map((a) => [a.id, a]));
    for (const b of bonds) {
      const a1 = byId.get(b.a);
      const a2 = byId.get(b.b);
      if (!a1 || !a2) continue;
      const dx = a2.x - a1.x;
      const dy = a2.y - a1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 5;
      const ny = (dx / len) * 5;
      const offsets = b.order === 3 ? [-1, 0, 1] : b.order === 2 ? [-0.65, 0.65] : [0];
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.style.cursor = activeTool === "erase" ? "pointer" : "default";
      offsets.forEach((off) => {
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", a1.x + nx * off);
        line.setAttribute("y1", a1.y + ny * off);
        line.setAttribute("x2", a2.x + nx * off);
        line.setAttribute("y2", a2.y + ny * off);
        line.setAttribute("stroke", "#94a3b8");
        line.setAttribute("stroke-width", "3.5");
        line.setAttribute("stroke-linecap", "round");
        g.appendChild(line);
      });
      g.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (activeTool === "erase") {
          bonds = bonds.filter((x) => x !== b);
          renderSVG();
          updateAnalysisAnd3D(true);
        }
      });
      bondsLayer.appendChild(g);
    }

    for (const a of atoms) {
      const used = getUsedValence(a.id);
      const target = VALENCE_MAP[a.elem] ?? 1;
      const ringColor = used === target ? "#22c55e" : used > target ? "#ef4444" : "#f59e0b";
      const isSelected = selectedAtomId === a.id;

      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("transform", `translate(${a.x}, ${a.y})`);
      g.style.cursor = activeTool === "erase" ? "pointer" : "grab";

      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("r", a.elem === "H" ? "16" : "20");
      circle.setAttribute("fill", COLOR_MAP[a.elem] || CPK_COLORS[a.elem] || "#64748b");
      circle.setAttribute("stroke", isSelected ? "#38bdf8" : ringColor);
      circle.setAttribute("stroke-width", isSelected ? "4" : "2.5");
      g.appendChild(circle);

      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("dominant-baseline", "central");
      text.setAttribute("fill", TEXT_MAP[a.elem] || "#ffffff");
      text.setAttribute("font-weight", "800");
      text.setAttribute("font-size", a.elem === "H" ? "12" : "14");
      text.setAttribute("pointer-events", "none");
      text.textContent = a.elem;
      g.appendChild(text);

      // Valence mini badge
      const vBadge = document.createElementNS("http://www.w3.org/2000/svg", "text");
      vBadge.setAttribute("x", "16");
      vBadge.setAttribute("y", "-14");
      vBadge.setAttribute("fill", ringColor);
      vBadge.setAttribute("font-size", "10");
      vBadge.setAttribute("font-weight", "800");
      vBadge.setAttribute("pointer-events", "none");
      vBadge.textContent = used === target ? "✓" : `${used}/${target}`;
      g.appendChild(vBadge);

      let dragging = false;
      let moved = false;
      g.addEventListener("pointerdown", (ev) => {
        ev.stopPropagation();
        if (activeTool === "erase") {
          atoms = atoms.filter((x) => x.id !== a.id);
          bonds = bonds.filter((b) => b.a !== a.id && b.b !== a.id);
          if (selectedAtomId === a.id) selectedAtomId = null;
          renderSVG();
          updateAnalysisAnd3D(true);
          return;
        }
        dragging = true;
        moved = false;
        g.setPointerCapture?.(ev.pointerId);
      });
      g.addEventListener("pointermove", (ev) => {
        if (!dragging) return;
        const rect = svg.getBoundingClientRect();
        const nx = Math.max(24, Math.min(456, ((ev.clientX - rect.left) / rect.width) * 480));
        const ny = Math.max(24, Math.min(276, ((ev.clientY - rect.top) / rect.height) * 300));
        if (Math.hypot(nx - a.x, ny - a.y) > 4) moved = true;
        a.x = nx;
        a.y = ny;
        renderSVG();
      });
      g.addEventListener("pointerup", (ev) => {
        if (!dragging) return;
        dragging = false;
        g.releasePointerCapture?.(ev.pointerId);
        if (moved) {
          updateAnalysisAnd3D(false);
          return;
        }
        // Click on atom: connect bonds!
        if (selectedAtomId === null) {
          selectedAtomId = a.id;
          renderSVG();
        } else if (selectedAtomId === a.id) {
          selectedAtomId = null;
          renderSVG();
        } else {
          const orderToUse = activeTool === "bond" ? activeBondOrder : 1;
          const existing = bonds.find(
            (b) => (b.a === selectedAtomId && b.b === a.id) || (b.a === a.id && b.b === selectedAtomId)
          );
          if (existing) {
            existing.order = activeTool === "bond" ? orderToUse : (existing.order % 3) + 1;
          } else {
            bonds.push({ a: selectedAtomId, b: a.id, order: orderToUse });
          }
          selectedAtomId = null;
          renderSVG();
          updateAnalysisAnd3D(true);
        }
      });

      atomsLayer.appendChild(g);
    }
  }

  svg.addEventListener("click", (ev) => {
    if (ev.target !== svg && ev.target.tagName !== "rect") return;
    if (activeTool !== "atom") {
      selectedAtomId = null;
      renderSVG();
      return;
    }
    const rect = svg.getBoundingClientRect();
    const x = Math.max(24, Math.min(456, ((ev.clientX - rect.left) / rect.width) * 480));
    const y = Math.max(24, Math.min(276, ((ev.clientY - rect.top) / rect.height) * 300));
    const newAtom = { id: ++nextId, elem: activeElem, x, y };
    atoms.push(newAtom);
    // Auto-bond if user had an atom selected
    if (selectedAtomId !== null) {
      bonds.push({ a: selectedAtomId, b: newAtom.id, order: 1 });
      selectedAtomId = newAtom.id;
    }
    renderSVG();
    updateAnalysisAnd3D(true);
  });

  container.querySelectorAll(".mb-atom-btn").forEach((btn) => {
    btn.onclick = () => {
      activeTool = "atom";
      activeElem = btn.dataset.elem;
      updateToolbarUI();
    };
  });
  container.querySelectorAll("[data-bond]").forEach((btn) => {
    btn.onclick = () => {
      activeTool = "bond";
      activeBondOrder = Number(btn.dataset.bond);
      updateToolbarUI();
    };
  });
  container.querySelector("[data-erase]").onclick = () => {
    activeTool = "erase";
    selectedAtomId = null;
    updateToolbarUI();
    renderSVG();
  };

  container.querySelector("#mb-auto-h").onclick = () => {
    let added = 0;
    const snapshot = [...atoms];
    for (const a of snapshot) {
      if (a.elem === "H") continue;
      const target = VALENCE_MAP[a.elem] ?? 1;
      const used = getUsedValence(a.id);
      const missing = target - used;
      for (let k = 0; k < missing; k++) {
        const angle = ((k * 137.5 + a.id * 45) * Math.PI) / 180;
        const hx = Math.max(22, Math.min(458, a.x + Math.cos(angle) * 52));
        const hy = Math.max(22, Math.min(278, a.y + Math.sin(angle) * 52));
        const hAtom = { id: ++nextId, elem: "H", x: hx, y: hy };
        atoms.push(hAtom);
        bonds.push({ a: a.id, b: hAtom.id, order: 1 });
        added++;
      }
    }
    if (added) {
      toast(`Đã tự động bổ sung ${added} nguyên tử Hydrogen đủ hóa trị!`);
      renderSVG();
      updateAnalysisAnd3D(true);
    } else {
      toast("Tất cả nguyên tử đã đủ hóa trị hoặc vượt hóa trị.");
    }
  };

  container.querySelector("#mb-render-3d").onclick = () => updateAnalysisAnd3D(true);
  container.querySelector("#mb-clear").onclick = () => {
    atoms = [];
    bonds = [];
    selectedAtomId = null;
    renderSVG();
    updateAnalysisAnd3D(false);
  };

  container.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.onclick = () => {
      const preset = QUICK_TEMPLATES[btn.dataset.preset];
      if (!preset) return;
      atoms = structuredClone(preset.atoms);
      bonds = structuredClone(preset.bonds);
      nextId = Math.max(...atoms.map((a) => a.id)) + 1;
      selectedAtomId = null;
      renderSVG();
      updateAnalysisAnd3D(true);
    };
  });

  renderChallenges();
  updateToolbarUI();
  renderSVG();
  updateAnalysisAnd3D(true);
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
      // Fibonacci sphere distribution for smooth 3D appearance
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const sx = Math.sin(phi) * Math.cos(theta);
      const sy = Math.sin(phi) * Math.sin(theta);
      const sz = Math.cos(phi);
      pts.push({
        x: cx + sx * rx,
        y: cy + sy * ry,
        z: cz + sz * rz,
        phase,
      });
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
    // Torus ring in xy plane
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
  let autoSpin = true;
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
        <div class="orb-aufbau-strip">
          <span>1s²</span><i>→</i><span>2s²</span><i>→</i><span>2p⁶</span><i>→</i><span>3s²</span><i>→</i><span>3p⁶</span><i>→</i><span>4s²</span><i>→</i><span>3d¹⁰</span><i>→</i><span>4p⁶</span><i>→</i><span>5s²</span>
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

    // Subtle radial backdrop
    const grad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 10, canvas.width / 2, canvas.height / 2, 220);
    grad.addColorStop(0, "rgba(56, 189, 248, 0.14)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw coordinate axes x, y, z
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

    // Sort orbital points back-to-front
    const projected = points.map((pt) => ({ ...project(pt), phase: pt.phase })).sort((a, b) => a.z - b.z);
    for (const pt of projected) {
      const radius = Math.max(2, (pt.scale / 85) * 3.1);
      const alpha = Math.max(0.22, Math.min(0.92, (pt.z + 1.8) / 3.1));
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = pt.phase > 0 ? `rgba(56, 189, 248, ${alpha})` : `rgba(251, 113, 133, ${alpha})`;
      ctx.fill();
    }

    // Nucleus dot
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
