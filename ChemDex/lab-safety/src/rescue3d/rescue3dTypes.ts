import {
  INITIAL_COLLIDER_BOXES,
  INITIAL_COLLIDER_CYLINDERS,
  LAB_BOUNDS,
  resolveCapsuleMovement,
} from '../core/simulation/CollisionSystem';

export type RescueToolId =
  | 'co2'
  | 'blanket'
  | 'sand'
  | 'spill_kit'
  | 'sulfur'
  | 'water_bucket';

export type RescueHazardKind =
  | 'ethanol_fire'
  | 'acid_spill'
  | 'sodium_fire'
  | 'mercury_spill'
  | 'chlorine_leak'
  | 'gas_valve_open'
  | 'eyewash_needed';

export type RescueCameraMode = 'fps' | 'overview';

export type RescuePhase = 'briefing' | 'playing' | 'victory' | 'failed';

export interface Vec2 {
  x: number;
  z: number;
}

export interface AABB {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RescueToolDef {
  id: RescueToolId;
  hotkey: number;
  name: string;
  shortName: string;
  color: string;
  accentColor: string;
  description: string;
  usageHint: string;
  stationPos: [number, number, number];
  interactPos: [number, number];
  iconKey: 'flame' | 'shield' | 'layers' | 'flask' | 'sparkles' | 'droplet';
}

export interface RescueHazardConfig {
  id: string;
  kind: RescueHazardKind;
  title: string;
  shortLabel: string;
  zoneLabel: string;
  position: [number, number, number];
  interactPos: [number, number];
  /** Accepted tools or 'direct' for built-in station controls (fume hood, gas valve, eyewash). */
  acceptedTools: (RescueToolId | 'direct')[];
  /** Damage per second to Lab Integrity while active. */
  damagePerSec: number;
  /** Scientific hint shown if player asks or approaches. */
  hint: string;
  /** Scientific summary displayed upon neutralizing this hazard. */
  solvedNote: string;
  /** Chemical equation / safety rule badge. */
  formulaNote: string;
}

export interface RescueHazardRuntime extends RescueHazardConfig {
  /** 0 = neutralized/safe, 1 = full active intensity. */
  intensity: number;
  /** 0 = untouched, 1 = fully suppressed/neutralized. */
  progress: number;
  solved: boolean;
  /** Timestamp (ms) for temporary flare-up animation when wrong tool is used. */
  flareUntil: number;
}

export interface RescueFocusTarget {
  kind: 'hazard' | 'tool' | 'ppe';
  id: string;
  title: string;
  subtitle: string;
  actionHint: string;
  mode: 'instant' | 'hold';
  distance: number;
  progress?: number;
  isBaseAim?: boolean;
}

export interface RescueMissionDef {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  badge: string;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Khẩn cấp' | 'Báo động đỏ';
  timeLimitSec: number;
  briefing: string;
  scientificPrinciple: string;
  keyTakeaway: string;
  hazards: RescueHazardConfig[];
  spawnPos: [number, number];
  spawnYaw?: number;
}

export interface RescueFeedbackToast {
  id: number;
  tone: 'safe' | 'danger' | 'info' | 'warning';
  title: string;
  detail: string;
  equation?: string;
}

export interface RescueMistakeEntry {
  hazardTitle: string;
  actionLabel: string;
  consequence: string;
  equation?: string;
  penalty: number;
}

export interface RescueProgressRecord {
  completedMissionIds: string[];
  bestScores: Record<string, number>;
  bestStars: Record<string, number>;
}

/** Matches Mode 1's Grand Modern Chemical Laboratory: 20m wide (X: -10..+10) x 15m deep (Z: -7.5..+7.5) */
export const RESCUE_ROOM = {
  width: 20,
  depth: 15,
  halfW: 10,
  halfD: 7.5,
  wallHeight: 3.8,
  playerRadius: 0.28,
} as const;

const OBSTACLE_LABELS: Record<string, string> = {
  bench_1: 'Bàn 1 · Phân tích (Tây Bắc)',
  bench_2: 'Bàn 2 · Gia nhiệt (Đông Bắc)',
  bench_3: 'Bàn 3 · Vô cơ & Kiềm (Tây Nam)',
  bench_4: 'Bàn 4 · Pha loãng Acid (Đông Nam)',
  bench_teacher: 'Bàn Giảng Viên (Bắc)',
  fume_hood: 'Tủ Hút Khí Độc (Đông)',
  ppe_locker: 'Tủ Bảo Hộ PPE (Nam)',
  sink_handwash: 'Bồn Rửa Tay (Đông Nam)',
  bag_rack: 'Giá Cất Cặp (Tây Nam)',
  mirror_stand: 'Gương Kiểm Tra PPE',
};

/** Exact Mode 1 furniture & fixture colliders for minimap floorplan & smooth capsule sliding */
export const RESCUE_OBSTACLES: AABB[] = INITIAL_COLLIDER_BOXES.map((box) => ({
  id: box.id,
  label: OBSTACLE_LABELS[box.id] ?? 'Tủ Hóa Chất GHS',
  minX: box.minX,
  maxX: box.maxX,
  minZ: box.minZ,
  maxZ: box.maxZ,
}));

export const RESCUE_PPE_STATION = {
  position: [-3.0, 0, 7.1] as [number, number, number],
  interactPos: [-3.0, 6.1] as [number, number],
  label: 'Tủ Bảo Hộ Cá Nhân (PPE)',
};

export const RESCUE_TOOLS: Record<RescueToolId, RescueToolDef> = {
  co2: {
    id: 'co2',
    hotkey: 1,
    name: 'Bình Chữa Cháy CO₂',
    shortName: 'Bình CO₂',
    color: '#dc2626',
    accentColor: '#fecaca',
    description: 'Khí CO₂ lạnh dập cháy chất lỏng dễ cháy (cồn Ethanol, dung môi) & thiết bị điện. CẤM xịt vào kim loại kiềm Na/K!',
    usageHint: 'Giữ Chuột trái hoặc Giữ [E] quét loa phun vào GỐC ngọn lửa (P.A.S.S)',
    stationPos: [-9.85, 0.65, -1.5],
    interactPos: [-8.85, -1.5],
    iconKey: 'flame',
  },
  blanket: {
    id: 'blanket',
    hotkey: 2,
    name: 'Chăn Chữa Cháy Sợi Thủy Tinh',
    shortName: 'Chăn lửa',
    color: '#ea580c',
    accentColor: '#fed7aa',
    description: 'Chăn sợi thủy tinh phủ kín cách ly O₂ dập tắt đèn cồn Ethanol hoặc quần áo bén lửa an toàn tuyệt đối.',
    usageHint: 'Tiếp cận đám cháy cồn và Giữ Chuột trái / [E] để phủ kín ngọn lửa',
    stationPos: [-9.85, 1.13, -0.4],
    interactPos: [-8.85, -0.4],
    iconKey: 'shield',
  },
  sand: {
    id: 'sand',
    hotkey: 3,
    name: 'Xô Cát Khô SiO₂ (Loại D)',
    shortName: 'Cát khô',
    color: '#ca8a04',
    accentColor: '#fef08a',
    description: 'Cát khô SiO₂ hoàn toàn trơ với kim loại kiềm — chuyên trị đám cháy Natri (Na), Kali (K), Magie (Mg).',
    usageHint: 'Giữ Chuột trái / [E] xúc cát phủ kín toàn bộ chậu kim loại đang cháy',
    stationPos: [-9.35, 0, 1.2],
    interactPos: [-8.35, 1.2],
    iconKey: 'layers',
  },
  spill_kit: {
    id: 'spill_kit',
    hotkey: 4,
    name: 'Bộ Xử Lý Tràn Spill Kit (NaHCO₃)',
    shortName: 'Spill Kit',
    color: '#0284c7',
    accentColor: '#bae6fd',
    description: 'Bột trung hòa nhẹ NaHCO₃ kèm xẻng & chổi thu gom chuyên dụng cho sự cố tràn axit đặc H₂SO₄ / HCl.',
    usageHint: 'Giữ Chuột trái / [E] rắc đều NaHCO₃ từ rìa vào tâm vũng axit đến khi hết sủi bọt',
    stationPos: [-9.3, 0, 3.0],
    interactPos: [-8.25, 3.0],
    iconKey: 'flask',
  },
  sulfur: {
    id: 'sulfur',
    hotkey: 5,
    name: 'Lọ Bột Lưu Huỳnh (S₈)',
    shortName: 'Bột Lưu huỳnh',
    color: '#eab308',
    accentColor: '#fef9c3',
    description: 'Phản ứng hóa học trực tiếp với giọt thủy ngân lỏng ở nhiệt độ phòng tạo rắn HgS không bay hơi (Hg + S → HgS).',
    usageHint: 'Giữ Chuột trái / [E] rắc bột lưu huỳnh vàng phủ kín các giọt thủy ngân trên sàn',
    stationPos: [0.85, 0.902, -5.25],
    interactPos: [0.85, -4.35],
    iconKey: 'sparkles',
  },
  water_bucket: {
    id: 'water_bucket',
    hotkey: 6,
    name: 'Xô Nước Sạch',
    shortName: 'Xô nước',
    color: '#06b6d4',
    accentColor: '#cffafe',
    description: 'CẨN TRỌNG! Nước làm cồn Ethanol cháy loang rộng, làm H₂SO₄ đặc sôi bắn dữ dội và gây NỔ H₂ khi gặp Natri!',
    usageHint: 'Chỉ dùng cho vật liệu rắn thông thường — tuyệt đối tránh Cồn, Kim loại kiềm & Axit đặc!',
    stationPos: [2.15, 0, 6.85],
    interactPos: [2.15, 5.95],
    iconKey: 'droplet',
  },
};

export const RESCUE_TOOL_LIST: RescueToolDef[] = Object.values(RESCUE_TOOLS);

/**
 * Resolves 2D player position against Mode 1's 20x15m room walls, benches, cabinets, and stools.
 * Guaranteed to push out any coordinate placed inside an obstacle AABB or outside room bounds.
 */
export function resolveRescueCollision(
  x: number,
  z: number,
  prevPos?: [number, number, number]
): [number, number] {
  const r = RESCUE_ROOM.playerRadius;
  const minRoomX = LAB_BOUNDS.minX + r;
  const maxRoomX = LAB_BOUNDS.maxX - r;
  const minRoomZ = LAB_BOUNDS.minZ + r;
  const maxRoomZ = LAB_BOUNDS.maxZ - r;

  if (prevPos) {
    const stepped = resolveCapsuleMovement(prevPos, x, z, r, INITIAL_COLLIDER_BOXES, INITIAL_COLLIDER_CYLINDERS);
    return [stepped.x, stepped.z];
  }

  let nx = Math.max(minRoomX, Math.min(maxRoomX, x));
  let nz = Math.max(minRoomZ, Math.min(maxRoomZ, z));

  for (let pass = 0; pass < 3; pass++) {
    for (const box of INITIAL_COLLIDER_BOXES) {
      const closestX = Math.max(box.minX, Math.min(nx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(nz, box.maxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < r * r) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = r - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          const candidates: Array<{ x: number; z: number; cost: number }> = [];
          if (box.minX - r >= minRoomX) candidates.push({ x: box.minX - r, z: nz, cost: Math.abs(nx - (box.minX - r)) });
          if (box.maxX + r <= maxRoomX) candidates.push({ x: box.maxX + r, z: nz, cost: Math.abs(box.maxX + r - nx) });
          if (box.minZ - r >= minRoomZ) candidates.push({ x: nx, z: box.minZ - r, cost: Math.abs(nz - (box.minZ - r)) });
          if (box.maxZ + r <= maxRoomZ) candidates.push({ x: nx, z: box.maxZ + r, cost: Math.abs(box.maxZ + r - nz) });
          candidates.sort((a, b) => a.cost - b.cost);
          if (candidates[0]) {
            nx = candidates[0].x;
            nz = candidates[0].z;
          }
        }
      }
    }
    for (const cyl of INITIAL_COLLIDER_CYLINDERS) {
      const dx = nx - cyl.x;
      const dz = nz - cyl.z;
      const distSq = dx * dx + dz * dz;
      const minDist = r + cyl.radius;
      if (distSq < minDist * minDist && distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        nx = cyl.x + (dx / dist) * minDist;
        nz = cyl.z + (dz / dist) * minDist;
      }
    }
    nx = Math.max(minRoomX, Math.min(maxRoomX, nx));
    nz = Math.max(minRoomZ, Math.min(maxRoomZ, nz));
  }

  return [nx, nz];
}

export function dist2D(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}
