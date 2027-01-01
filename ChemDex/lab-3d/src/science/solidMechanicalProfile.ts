import * as THREE from 'three';
import type { SolidMorphology } from '../types/chemistry';
import { identifySpecies } from './speciesIdentity';
import { geometryVolume } from './stockSolidGeometry';

export type SpecimenActionMode = 'cut' | 'bend' | 'cleave' | 'scoop';
export type SpecimenBendShape = 'block' | 'straight' | 'l_bend' | 'hook' | 'coil' | 'zigzag' | 'free';

export interface SolidMechanicalProfile {
  formula: string;
  actionMode: SpecimenActionMode;
  canCut: boolean;
  canBend: boolean;
  canCleave: boolean;
  mohsHardness: number;
  crystalSystem_vi: string;
  crystalSystem_en: string;
  bondType_vi: string;
  bondType_en: string;
  ductilityNote_vi: string;
  ductilityNote_en: string;
  /** Mirror-bright newly exposed metallic cross-section color (for Na, K, Li, Pb, Ca). */
  freshCutColor: string;
  /** Oxidized/tarnished outer skin color in open air. */
  oxidizedColor: string;
  /** Half-life (s) for fresh metallic sheen to tarnish in open air (0 = does not rapidly tarnish). */
  tarnishHalfLife_s: number;
  /** Default piece mass (g) when placed onto the 3D cutting/shaping prep pad. */
  defaultPrepMass_g: number;
  minPieceMass_g: number;
  defaultShape: SpecimenBendShape;
  availableShapes: SpecimenBendShape[];
  meltingPoint_c?: number;
  boilingPoint_c?: number;
  density_g_cm3?: number;
}

const PROFILES: Record<string, Omit<SolidMechanicalProfile, 'formula'>> = {
  Na: {
    actionMode: 'cut',
    canCut: true,
    canBend: false,
    canCleave: false,
    mohsHardness: 0.5,
    crystalSystem_vi: 'Lập phương tâm khối (BCC)',
    crystalSystem_en: 'Body-Centered Cubic (BCC)',
    bondType_vi: 'Liên kết kim loại yếu (1e hóa trị 3s¹)',
    bondType_en: 'Soft metallic bonding (3s¹)',
    ductilityNote_vi: 'Cực mềm như sáp bơ, dễ cắt bằng dao mổ; mặt cắt sáng ánh bạc lập tức xỉn mờ ngoài không khí tạo lớp Na₂O.',
    ductilityNote_en: 'Butter-soft alkali metal easily sliced with a scalpel; freshly cut mirror-silver face rapidly tarnishes in air to dull Na₂O.',
    freshCutColor: '#f1f5f9',
    oxidizedColor: '#9ca3af',
    tarnishHalfLife_s: 14,
    defaultPrepMass_g: 0.1,
    minPieceMass_g: 0.04,
    defaultShape: 'block',
    availableShapes: ['block'],
    meltingPoint_c: 97.8,
    boilingPoint_c: 883,
    density_g_cm3: 0.971,
  },
  K: {
    actionMode: 'cut',
    canCut: true,
    canBend: false,
    canCleave: false,
    mohsHardness: 0.4,
    crystalSystem_vi: 'Lập phương tâm khối (BCC)',
    crystalSystem_en: 'Body-Centered Cubic (BCC)',
    bondType_vi: 'Liên kết kim loại rất yếu (4s¹)',
    bondType_en: 'Very soft metallic bonding (4s¹)',
    ductilityNote_vi: 'Mềm hơn cả Na, cắt cực nhẹ tay; mặt cắt ánh bạc xanh xỉn màu rất nhanh ngoài O₂ không khí.',
    ductilityNote_en: 'Even softer than Na; silvery fresh cut tarnishes within seconds in ambient oxygen.',
    freshCutColor: '#f4f6fa',
    oxidizedColor: '#8d96a5',
    tarnishHalfLife_s: 8,
    defaultPrepMass_g: 0.3,
    minPieceMass_g: 0.03,
    defaultShape: 'block',
    availableShapes: ['block'],
    meltingPoint_c: 63.5,
    boilingPoint_c: 759,
    density_g_cm3: 0.862,
  },
  Li: {
    actionMode: 'cut',
    canCut: true,
    canBend: false,
    canCleave: false,
    mohsHardness: 0.6,
    crystalSystem_vi: 'Lập phương tâm khối (BCC)',
    crystalSystem_en: 'Body-Centered Cubic (BCC)',
    bondType_vi: 'Liên kết kim loại nhẹ nhất (2s¹)',
    bondType_en: 'Lightest metallic bonding (2s¹)',
    ductilityNote_vi: 'Kim loại nhẹ nhất (0.534 g/cm³), cắt chắc tay hơn Na một chút; mặt cắt bạc sáng rồi xỉn xám đậm.',
    ductilityNote_en: 'Lightest metal (0.534 g/cm³); cuts cleanly with a firm blade stroke, tarnishing to dark grey oxide/nitride.',
    freshCutColor: '#e9eef5',
    oxidizedColor: '#7b8491',
    tarnishHalfLife_s: 20,
    defaultPrepMass_g: 0.25,
    minPieceMass_g: 0.03,
    defaultShape: 'block',
    availableShapes: ['block'],
    meltingPoint_c: 180.5,
    boilingPoint_c: 1342,
    density_g_cm3: 0.534,
  },
  Ca: {
    actionMode: 'cut',
    canCut: true,
    canBend: false,
    canCleave: false,
    mohsHardness: 1.75,
    crystalSystem_vi: 'Lập phương tâm mặt (FCC)',
    crystalSystem_en: 'Face-Centered Cubic (FCC)',
    bondType_vi: 'Liên kết kim loại kiềm thổ (4s²)',
    bondType_en: 'Alkaline-earth metallic bonding (4s²)',
    ductilityNote_vi: 'Cứng hơn Na/K nhưng vẫn cắt được thành mẩu nhỏ bằng dao kìm; lớp vỏ xám mờ bọc lõi xám bạc.',
    ductilityNote_en: 'Firmer than alkali metals yet cuttable into small pellets; dull grey oxide coat over silvery interior.',
    freshCutColor: '#dce2e8',
    oxidizedColor: '#8b929a',
    tarnishHalfLife_s: 35,
    defaultPrepMass_g: 1.0,
    minPieceMass_g: 0.1,
    defaultShape: 'block',
    availableShapes: ['block'],
    meltingPoint_c: 842,
    boilingPoint_c: 1484,
    density_g_cm3: 1.55,
  },
  Pb: {
    actionMode: 'cut',
    canCut: true,
    canBend: true,
    canCleave: false,
    mohsHardness: 1.5,
    crystalSystem_vi: 'Lập phương tâm mặt (FCC)',
    crystalSystem_en: 'Face-Centered Cubic (FCC)',
    bondType_vi: 'Liên kết kim loại nặng đặc khít',
    bondType_en: 'Dense heavy-metal FCC bonding',
    ductilityNote_vi: 'Kim loại nặng nhưng rất mềm dẻo, vừa cắt lát vừa uốn cong dễ dàng; mặt cắt ánh xanh bạc.',
    ductilityNote_en: 'Very dense yet soft and malleable; cuts and bends easily, exposing bright bluish-silver metal.',
    freshCutColor: '#cbd5e1',
    oxidizedColor: '#64748b',
    tarnishHalfLife_s: 45,
    defaultPrepMass_g: 2.0,
    minPieceMass_g: 0.2,
    defaultShape: 'straight',
    availableShapes: ['straight', 'l_bend', 'hook', 'coil', 'zigzag', 'free'],
    meltingPoint_c: 327.5,
    boilingPoint_c: 1749,
    density_g_cm3: 11.34,
  },
  Cu: {
    actionMode: 'bend',
    canCut: true,
    canBend: true,
    canCleave: false,
    mohsHardness: 3.0,
    crystalSystem_vi: 'Lập phương tâm mặt (FCC)',
    crystalSystem_en: 'Face-Centered Cubic (FCC)',
    bondType_vi: 'Liên kết kim loại dẻo cao (3d¹⁰ 4s¹)',
    bondType_en: 'High-ductility FCC metallic bonding (3d¹⁰ 4s¹)',
    ductilityNote_vi: 'Rất dẻo và dễ uốn thành móc chữ U, cuộn lò xo xoắn ốc hoặc dây ziczac để tăng diện tích tiếp xúc dung dịch.',
    ductilityNote_en: 'Highly ductile metal easily bent into U-hooks, spiral coils, or zigzags to expose clean copper surface.',
    freshCutColor: '#e0895c',
    oxidizedColor: '#b8633d',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 1.5,
    minPieceMass_g: 0.15,
    defaultShape: 'straight',
    availableShapes: ['straight', 'l_bend', 'hook', 'coil', 'zigzag', 'free'],
    meltingPoint_c: 1084.6,
    boilingPoint_c: 2562,
    density_g_cm3: 8.96,
  },
  Mg: {
    actionMode: 'bend',
    canCut: true,
    canBend: true,
    canCleave: false,
    mohsHardness: 2.5,
    crystalSystem_vi: 'Lục phương chặt khít (HCP)',
    crystalSystem_en: 'Hexagonal Close-Packed (HCP)',
    bondType_vi: 'Liên kết kim loại nhẹ (3s²)',
    bondType_en: 'Light HCP metallic bonding (3s²)',
    ductilityNote_vi: 'Dạng dải băng mỏng sáng bạc, dễ uốn cuộn thành vòng lò xo hoặc cắt ngắn thành đoạn vừa phản ứng.',
    ductilityNote_en: 'Flexible silvery ribbon easily coiled into spirals or snipped into exact measured lengths.',
    freshCutColor: '#e5ebf2',
    oxidizedColor: '#b4bcc8',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 0.5,
    minPieceMass_g: 0.05,
    defaultShape: 'straight',
    availableShapes: ['straight', 'l_bend', 'hook', 'coil', 'zigzag', 'free'],
    meltingPoint_c: 650,
    boilingPoint_c: 1091,
    density_g_cm3: 1.738,
  },
  Al: {
    actionMode: 'bend',
    canCut: true,
    canBend: true,
    canCleave: false,
    mohsHardness: 2.75,
    crystalSystem_vi: 'Lập phương tâm mặt (FCC)',
    crystalSystem_en: 'Face-Centered Cubic (FCC)',
    bondType_vi: 'Liên kết kim loại nhẹ + màng Al₂O₃ bảo vệ',
    bondType_en: 'Light FCC metallic bonding with native Al₂O₃ film',
    ductilityNote_vi: 'Rất nhẹ và dễ gấp khúc, uốn móc hoặc cắt lá nhỏ; vết cắt mới làm lộ lớp nhôm tươi giàu hoạt tính.',
    ductilityNote_en: 'Lightweight ductile foil/wire; folding, coiling, or cutting exposes fresh reactive aluminum beneath Al₂O₃.',
    freshCutColor: '#e2e8f0',
    oxidizedColor: '#cbd5e1',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 0.8,
    minPieceMass_g: 0.08,
    defaultShape: 'straight',
    availableShapes: ['straight', 'l_bend', 'hook', 'coil', 'zigzag', 'free'],
    meltingPoint_c: 660.3,
    boilingPoint_c: 2470,
    density_g_cm3: 2.7,
  },
  Fe: {
    actionMode: 'bend',
    canCut: true,
    canBend: true,
    canCleave: false,
    mohsHardness: 4.0,
    crystalSystem_vi: 'Lập phương tâm khối (α-Fe BCC)',
    crystalSystem_en: 'Body-Centered Cubic (α-Fe BCC)',
    bondType_vi: 'Liên kết kim loại chuyển tiếp bền chắc',
    bondType_en: 'Strong transition-metal BCC bonding',
    ductilityNote_vi: 'Đinh/dây sắt cứng hơn đồng nhưng vẫn uốn cong góc móc để treo ngập một phần trong dung dịch CuSO₄ quan sát rõ ranh giới mạ đồng.',
    ductilityNote_en: 'Strong steel wire/nail bendable into a dipping hook so half stays submerged in CuSO₄ to highlight the copper plating waterline.',
    freshCutColor: '#b0b8c2',
    oxidizedColor: '#7d848b',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 1.5,
    minPieceMass_g: 0.2,
    defaultShape: 'straight',
    availableShapes: ['straight', 'l_bend', 'hook', 'zigzag', 'free'],
    meltingPoint_c: 1538,
    boilingPoint_c: 2862,
    density_g_cm3: 7.874,
  },
  Zn: {
    actionMode: 'bend',
    canCut: true,
    canBend: true,
    canCleave: false,
    mohsHardness: 2.5,
    crystalSystem_vi: 'Lục phương chặt khít (HCP)',
    crystalSystem_en: 'Hexagonal Close-Packed (HCP)',
    bondType_vi: 'Liên kết kim loại bán dẻo (3d¹⁰ 4s²)',
    bondType_en: 'Semi-ductile HCP metallic bonding',
    ductilityNote_vi: 'Kẽm lá/hạt ánh xanh lam nhạt, có thể cắt nhỏ hoặc uốn nhẹ thành thanh dẹt.',
    ductilityNote_en: 'Bluish-silver zinc strip/granules that can be snipped or bent into clean flat strips.',
    freshCutColor: '#cfd8e3',
    oxidizedColor: '#94a3b8',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 1.5,
    minPieceMass_g: 0.15,
    defaultShape: 'straight',
    availableShapes: ['straight', 'l_bend', 'hook', 'zigzag', 'free'],
    meltingPoint_c: 419.5,
    boilingPoint_c: 907,
    density_g_cm3: 7.14,
  },
  S: {
    actionMode: 'cleave',
    canCut: false,
    canBend: false,
    canCleave: true,
    mohsHardness: 2.0,
    crystalSystem_vi: 'Trực thoi phân tử (vòng S₈)',
    crystalSystem_en: 'Orthorhombic Molecular (S₈ rings)',
    bondType_vi: 'Tinh thể phân tử vòng S₈ liên kết Van der Waals',
    bondType_en: 'Molecular S₈ crown-ring crystal (Van der Waals)',
    ductilityNote_vi: 'Tinh thể giòn màu vàng chanh, dễ tách vỡ thành mảnh nhỏ khi ấn dao/chày.',
    ductilityNote_en: 'Brittle lemon-yellow S₈ crystal that cleaves cleanly into smaller grains under pressure.',
    freshCutColor: '#facc15',
    oxidizedColor: '#eab308',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 1.5,
    minPieceMass_g: 0.15,
    defaultShape: 'block',
    availableShapes: ['block'],
    meltingPoint_c: 115.2,
    boilingPoint_c: 444.6,
    density_g_cm3: 2.07,
  },
  I2: {
    actionMode: 'cleave',
    canCut: false,
    canBend: false,
    canCleave: true,
    mohsHardness: 1.5,
    crystalSystem_vi: 'Trực thoi phân tử dạng vảy ánh tím đen',
    crystalSystem_en: 'Orthorhombic Lustrous Violet-Black Flakes',
    bondType_vi: 'Tinh thể phân tử I₂ dễ thăng hoa',
    bondType_en: 'Sublimable molecular I₂ crystal',
    ductilityNote_vi: 'Vảy tinh thể giòn ánh kim tím đen, dễ tách lớp thành mảnh nhỏ để hòa tan/thăng hoa nhanh hơn.',
    ductilityNote_en: 'Brittle lustrous violet-black platelets that cleave easily along crystal planes.',
    freshCutColor: '#4c1d95',
    oxidizedColor: '#312e81',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 1.0,
    minPieceMass_g: 0.1,
    defaultShape: 'block',
    availableShapes: ['block'],
    meltingPoint_c: 113.7,
    boilingPoint_c: 184.3,
    density_g_cm3: 4.93,
  },
  CaCO3: {
    actionMode: 'cleave',
    canCut: false,
    canBend: false,
    canCleave: true,
    mohsHardness: 3.0,
    crystalSystem_vi: 'Tam phương (Calcit mặt thoi)',
    crystalSystem_en: 'Trigonal (Rhombohedral Calcite)',
    bondType_vi: 'Tinh thể ion Ca²⁺ và CO₃²⁻',
    bondType_en: 'Ionic Ca²⁺ / CO₃²⁻ calcite lattice',
    ductilityNote_vi: 'Mảnh đá vôi giòn có mặt tách thoi rõ nét; đập nhỏ làm tăng mạnh tốc độ sủi khí CO₂ trong axit.',
    ductilityNote_en: 'Brittle marble/calcite chip; cleaving into smaller fragments dramatically increases HCl effervescence rate.',
    freshCutColor: '#f8fafc',
    oxidizedColor: '#e2e8f0',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 2.0,
    minPieceMass_g: 0.2,
    defaultShape: 'block',
    availableShapes: ['block'],
    density_g_cm3: 2.71,
  },
  'CuSO4·5H2O': {
    actionMode: 'cleave',
    canCut: false,
    canBend: false,
    canCleave: true,
    mohsHardness: 2.5,
    crystalSystem_vi: 'Ba nghiêng (Triclinic xanh lam)',
    crystalSystem_en: 'Triclinic Blue Vitriol',
    bondType_vi: 'Tinh thể ion phối trí [Cu(H₂O)₄]SO₄·H₂O',
    bondType_en: 'Coordinated ionic hydrate [Cu(H₂O)₄]SO₄·H₂O',
    ductilityNote_vi: 'Tinh thể xanh lam trong đẹp mắt, giòn — tách nhỏ giúp hòa tan và tách nước khi nung nhanh hơn.',
    ductilityNote_en: 'Bright triclinic blue crystal; cleaving accelerates dissolution and thermal dehydration.',
    freshCutColor: '#2563eb',
    oxidizedColor: '#1d4ed8',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 2.0,
    minPieceMass_g: 0.2,
    defaultShape: 'block',
    availableShapes: ['block'],
    density_g_cm3: 2.286,
  },
};

export function getSolidMechanicalProfile(formula: string): SolidMechanicalProfile {
  const exact = PROFILES[formula];
  if (exact) return { formula, ...exact };
  const base = identifySpecies(formula).formula;
  const byBase = PROFILES[base];
  if (byBase) return { formula, ...byBase };

  // Intelligent generic fallback for any other crystalline/granular solid
  return {
    formula,
    actionMode: 'cleave',
    canCut: false,
    canBend: false,
    canCleave: true,
    mohsHardness: 2.5,
    crystalSystem_vi: 'Tinh thể rắn vô cơ / muối',
    crystalSystem_en: 'Crystalline inorganic solid',
    bondType_vi: 'Liên kết ion / cộng hóa trị',
    bondType_en: 'Ionic / covalent lattice',
    ductilityNote_vi: 'Chất rắn giòn có thể tách nhỏ để tăng diện tích bề mặt phản ứng trước khi thả vào bình.',
    ductilityNote_en: 'Solid crystal/granule that can be cleaved into smaller pieces before dropping into a vessel.',
    freshCutColor: '#cbd5e1',
    oxidizedColor: '#94a3b8',
    tarnishHalfLife_s: 0,
    defaultPrepMass_g: 1.5,
    minPieceMass_g: 0.15,
    defaultShape: 'block',
    availableShapes: ['block'],
  };
}

/**
 * Computes remaining mirror-bright metallic freshness (0..1) on a freshly cut
 * alkali/alkaline-earth metal surface as it tarnishes in ambient air.
 */
export function computeFreshCutSheen(
  freshCutAt_ms: number | null,
  now_ms: number,
  tarnishHalfLife_s: number,
): number {
  if (!freshCutAt_ms || !(tarnishHalfLife_s > 0)) return freshCutAt_ms ? 1 : 0;
  const age_s = Math.max(0, (now_ms - freshCutAt_ms) / 1000);
  return Math.pow(0.5, age_s / tarnishHalfLife_s);
}

export function normalizeBendPoints(points?: readonly number[]): number[] {
  return [0, .45, 0, -.45, 0].map((v, i) =>
    Number.isFinite(points?.[i]) ? Math.max(-1, Math.min(1, points![i])) : v);
}

/**
 * Parametric, volume-normalized closed 3D geometry for user-bent/shaped ductile metals
 * (Cu wire, Mg ribbon, Al foil, Fe nail/wire, Zn strip).
 * Used identically on the 3D Prep Bench AND inside vessels after drop!
 */
export function createShapedMetalGeometry(
  morphology: SolidMorphology,
  shape: SpecimenBendShape,
  bendAmount = 0.65,
  lengthScale = 1.0,
  bendPoints?: readonly number[],
): THREE.BufferGeometry {
  const b = Math.max(0.05, Math.min(1, Number.isFinite(bendAmount) ? bendAmount : 0.65));
  const lenFactor = Math.max(0.001, Math.min(1.0, Number.isFinite(lengthScale) ? lengthScale : 1.0));
  const isRibbon = morphology === 'RIBBON' || morphology === 'FOIL';
  const crossSection = new THREE.Shape();
  if (isRibbon) {
    // Chamfered metallic ribbon/foil cross-section catches realistic edge highlights
    const hw = 0.098;
    const hh = 0.024;
    const ch = 0.008;
    crossSection.moveTo(-hw + ch, -hh);
    crossSection.lineTo(hw - ch, -hh);
    crossSection.lineTo(hw, -hh + ch);
    crossSection.lineTo(hw, hh - ch);
    crossSection.lineTo(hw - ch, hh);
    crossSection.lineTo(-hw + ch, hh);
    crossSection.lineTo(-hw, hh - ch);
    crossSection.lineTo(-hw, -hh + ch);
    crossSection.closePath();
  } else {
    const r = morphology === 'NAIL' ? 0.075 : 0.068;
    crossSection.absarc(0, 0, r, 0, Math.PI * 2, false);
  }

  const pts: THREE.Vector3[] = [];
  const steps = shape === 'coil' ? 46 : shape === 'zigzag' ? 32 : 28;

  if (shape === 'free') {
    // Ordered nodes keep the metal continuous even when adjacent handles cross in height.
    const nodes = normalizeBendPoints(bendPoints);
    nodes.forEach((value, i) => pts.push(new THREE.Vector3(
      (i / (nodes.length - 1) - .5) * 1.5 * lenFactor, value * .46 * lenFactor, 0,
    )));
  } else if (shape === 'l_bend') {
    // Crisp laboratory L-bend (adjustable 20°..130° elbow with realistic minimum bend radius)
    const bendRad = (0.20 + 0.88 * b) * (Math.PI * 0.72);
    const arm = 0.72 * lenFactor;
    const R = Math.min(0.14, arm * .65);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push(new THREE.Vector3(-arm + t * (arm - R), 0, 0));
    }
    for (let i = 1; i <= 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * bendRad;
      pts.push(new THREE.Vector3(Math.cos(a) * R, R + Math.sin(a) * R, 0));
    }
    const endA = -Math.PI / 2 + bendRad;
    const ex = Math.cos(endA) * R;
    const ey = R + Math.sin(endA) * R;
    const tx = -Math.sin(endA);
    const ty = Math.cos(endA);
    for (let i = 1; i <= 8; i++) {
      const d = (i / 8) * (arm - R);
      pts.push(new THREE.Vector3(ex + tx * d, ey + ty * d, 0));
    }
  } else if (shape === 'hook') {
    // Straight dipping shaft curving smoothly into a U-hook / J-hook controlled by bendAmount
    const angleSpan = Math.PI * (0.45 + 0.72 * b);
    const R = 0.40 * (0.65 + 0.35 * lenFactor);
    const stem = 0.92 * lenFactor;
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push(new THREE.Vector3(-R, -stem * 0.8 + t * stem, 0));
    }
    for (let i = 1; i <= 16; i++) {
      const a = Math.PI - (i / 16) * angleSpan;
      pts.push(new THREE.Vector3(Math.cos(a) * R, stem * 0.2 + Math.sin(a) * R, 0));
    }
  } else if (shape === 'coil') {
    // Limit turns by wire length, section and pitch. A short offcut
    // bends into a partial loop instead of intersecting adjacent turns.
    const length = 1.5 * lenFactor;
    const pitch = isRibbon ? .23 : .18;
    const turns = Math.min(.8 + b * 1.8, length / Math.hypot(.135 * 2 * Math.PI, pitch));
    const height = pitch * turns;
    const radius = Math.sqrt(length ** 2 - height ** 2) / (2 * Math.PI * turns);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, (t - 0.5) * height, Math.sin(a) * radius));
    }
  } else if (shape === 'zigzag') {
    // Accordion / folded zigzag strip exposing crisp bent ridges
    const peaks = Math.max(2, Math.round(4 * lenFactor));
    const amp = 0.12 + b * 0.32;
    const span = 1.45 * lenFactor;
    for (let i = 0; i <= peaks * 4; i++) {
      const t = i / (peaks * 4);
      const x = (t - 0.5) * span;
      const wave = Math.sin(t * peaks * Math.PI * 2);
      pts.push(new THREE.Vector3(x, wave * amp * 0.65, Math.cos(t * peaks * Math.PI) * amp * 0.25));
    }
  } else {
    // Straight cut metal bar/ribbon with subtle natural slight bow
    const arch = b * 0.14;
    const span = 1.50 * lenFactor;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const x = (t - 0.5) * span;
      const y = Math.sin(t * Math.PI) * arch;
      pts.push(new THREE.Vector3(x, y, 0));
    }
  }

  // Bending must not draw the wire thinner. Keep its developed length and
  // section fixed, including after repeated cuts.
  const rawLength = new THREE.CatmullRomCurve3(pts).getLength();
  if (rawLength > 1e-9) for (const point of pts) point.multiplyScalar(1.5 * lenFactor / rawLength);
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.ExtrudeGeometry(crossSection, {
    extrudePath: curve,
    steps,
    curveSegments: isRibbon ? 4 : 10,
    bevelEnabled: false,
  });
  const path=curve.getSpacedPoints(steps);
  g.computeBoundingBox();
  if (g.boundingBox) {
    const c = g.boundingBox.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z);
    for(const point of path) point.sub(c);
  }

  const vol = geometryVolume(g);
  if (vol > 1e-12) {
    const norm = Math.cbrt(1 / vol);
    g.scale(norm, norm, norm);
    for(const point of path) point.multiplyScalar(norm);
  }
  g.userData.specimenPath=path;
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
