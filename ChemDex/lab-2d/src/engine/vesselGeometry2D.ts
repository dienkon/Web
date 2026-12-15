/**
 * Exact 2D Laboratory Equipment Geometry & Ballistic Pour Kinematics
 *
 * Single source of truth connecting SVG viewBox coordinates, bench-space positions,
 * rotated pouring lips, live liquid meniscus heights, gravity-parabolic stream trajectories,
 * and support/snap anchor points across all 2D apparatus.
 */

import type { EquipmentState, EquipmentType } from '../types/equipment';

export interface Point2D {
  x: number;
  y: number;
}

export interface VesselProfile2D {
  viewBoxW: number;
  viewBoxH: number;
  /** Left & right pouring lip points in SVG viewBox coordinates */
  leftSpout: Point2D;
  rightSpout: Point2D;
  /** Opening rim horizontal span and Y in SVG viewBox coordinates */
  mouthLeftX: number;
  mouthRightX: number;
  mouthY: number;
  /** Inner cavity bottom and top Y for liquid column in SVG viewBox coordinates */
  liquidBaseY: number;
  maxLiquidHeight: number;
  /** Exponent mapping fillRatio -> heightRatio (1.0 cylinder, 0.7 conical flask) */
  heightExponent: number;
  /** Optional bottom delivery nozzle tip (burette, separatory funnel, funnel, wash bottle, pipette) */
  deliveryTip?: Point2D;
  /** Inner cavity bounds for liquid tilt clipping */
  innerLeftX: number;
  innerRightX: number;
  innerTopY: number;
  innerBottomY: number;
  /** Opening diameter in cm (for granular Beverloo flow & glug heuristics) */
  mouthDiameter_cm: number;
}

export const VESSEL_PROFILES_2D: Record<EquipmentType, VesselProfile2D> = {
  beaker: {
    viewBoxW: 140,
    viewBoxH: 165,
    leftSpout: { x: 15, y: 18 },
    rightSpout: { x: 123, y: 18 },
    mouthLeftX: 22,
    mouthRightX: 118,
    mouthY: 20,
    liquidBaseY: 138,
    maxLiquidHeight: 112,
    heightExponent: 1.0,
    innerLeftX: 22,
    innerRightX: 118,
    innerTopY: 22,
    innerBottomY: 144,
    mouthDiameter_cm: 6.8,
  },
  erlenmeyer_flask: {
    viewBoxW: 150,
    viewBoxH: 185,
    leftSpout: { x: 60, y: 24 },
    rightSpout: { x: 90, y: 24 },
    mouthLeftX: 61,
    mouthRightX: 89,
    mouthY: 24,
    liquidBaseY: 162,
    maxLiquidHeight: 98,
    heightExponent: 0.7,
    innerLeftX: 18,
    innerRightX: 132,
    innerTopY: 24,
    innerBottomY: 164,
    mouthDiameter_cm: 3.0,
  },
  test_tube: {
    viewBoxW: 52,
    viewBoxH: 185,
    leftSpout: { x: 11, y: 18 },
    rightSpout: { x: 41, y: 18 },
    mouthLeftX: 12,
    mouthRightX: 40,
    mouthY: 18,
    liquidBaseY: 162,
    maxLiquidHeight: 135,
    heightExponent: 1.0,
    innerLeftX: 12,
    innerRightX: 40,
    innerTopY: 18,
    innerBottomY: 168,
    mouthDiameter_cm: 1.8,
  },
  graduated_cylinder: {
    viewBoxW: 70,
    viewBoxH: 225,
    leftSpout: { x: 15, y: 20 },
    rightSpout: { x: 55, y: 20 },
    mouthLeftX: 20,
    mouthRightX: 50,
    mouthY: 22,
    liquidBaseY: 192,
    maxLiquidHeight: 162,
    heightExponent: 1.0,
    innerLeftX: 20,
    innerRightX: 50,
    innerTopY: 24,
    innerBottomY: 194,
    mouthDiameter_cm: 2.6,
  },
  evaporating_dish: {
    viewBoxW: 130,
    viewBoxH: 80,
    leftSpout: { x: 9, y: 22 },
    rightSpout: { x: 118, y: 22 },
    mouthLeftX: 16,
    mouthRightX: 114,
    mouthY: 24,
    liquidBaseY: 56,
    maxLiquidHeight: 26,
    heightExponent: 1.0,
    innerLeftX: 18,
    innerRightX: 112,
    innerTopY: 20,
    innerBottomY: 64,
    mouthDiameter_cm: 8.0,
  },
  watch_glass: {
    viewBoxW: 110,
    viewBoxH: 50,
    leftSpout: { x: 11, y: 18 },
    rightSpout: { x: 99, y: 18 },
    mouthLeftX: 14,
    mouthRightX: 96,
    mouthY: 18,
    liquidBaseY: 34,
    maxLiquidHeight: 14,
    heightExponent: 1.0,
    innerLeftX: 14,
    innerRightX: 96,
    innerTopY: 16,
    innerBottomY: 38,
    mouthDiameter_cm: 7.5,
  },
  burette: {
    viewBoxW: 115,
    viewBoxH: 325,
    leftSpout: { x: 43, y: 36 },
    rightSpout: { x: 67, y: 36 },
    mouthLeftX: 43,
    mouthRightX: 67,
    mouthY: 36,
    liquidBaseY: 228,
    maxLiquidHeight: 180,
    heightExponent: 1.0,
    deliveryTip: { x: 55, y: 275 },
    innerLeftX: 47,
    innerRightX: 63,
    innerTopY: 44,
    innerBottomY: 230,
    mouthDiameter_cm: 1.4,
  },
  separatory_funnel: {
    viewBoxW: 130,
    viewBoxH: 260,
    leftSpout: { x: 50, y: 45 },
    rightSpout: { x: 80, y: 45 },
    mouthLeftX: 50,
    mouthRightX: 80,
    mouthY: 45,
    liquidBaseY: 180,
    maxLiquidHeight: 135,
    heightExponent: 1.0,
    deliveryTip: { x: 65, y: 246 },
    innerLeftX: 24,
    innerRightX: 106,
    innerTopY: 45,
    innerBottomY: 185,
    mouthDiameter_cm: 2.2,
  },
  funnel: {
    viewBoxW: 100,
    viewBoxH: 145,
    leftSpout: { x: 10, y: 20 },
    rightSpout: { x: 90, y: 20 },
    mouthLeftX: 14,
    mouthRightX: 86,
    mouthY: 20,
    liquidBaseY: 70,
    maxLiquidHeight: 35,
    heightExponent: 0.75,
    deliveryTip: { x: 50, y: 136 },
    innerLeftX: 18,
    innerRightX: 82,
    innerTopY: 24,
    innerBottomY: 70,
    mouthDiameter_cm: 6.0,
  },
  pipette: {
    viewBoxW: 32,
    viewBoxH: 265,
    leftSpout: { x: 16, y: 252 },
    rightSpout: { x: 16, y: 252 },
    mouthLeftX: 11,
    mouthRightX: 21,
    mouthY: 66,
    liquidBaseY: 225,
    maxLiquidHeight: 155,
    heightExponent: 1.0,
    deliveryTip: { x: 16, y: 252 },
    innerLeftX: 11,
    innerRightX: 21,
    innerTopY: 66,
    innerBottomY: 226,
    mouthDiameter_cm: 0.4,
  },
  dropper: {
    viewBoxW: 32,
    viewBoxH: 265,
    leftSpout: { x: 16, y: 252 },
    rightSpout: { x: 16, y: 252 },
    mouthLeftX: 11,
    mouthRightX: 21,
    mouthY: 66,
    liquidBaseY: 225,
    maxLiquidHeight: 155,
    heightExponent: 1.0,
    deliveryTip: { x: 16, y: 252 },
    innerLeftX: 11,
    innerRightX: 21,
    innerTopY: 66,
    innerBottomY: 226,
    mouthDiameter_cm: 0.3,
  },
  wash_bottle: {
    viewBoxW: 100,
    viewBoxH: 200,
    leftSpout: { x: 82, y: 44 },
    rightSpout: { x: 82, y: 44 },
    mouthLeftX: 32,
    mouthRightX: 58,
    mouthY: 60,
    liquidBaseY: 175,
    maxLiquidHeight: 95,
    heightExponent: 1.0,
    deliveryTip: { x: 82, y: 44 },
    innerLeftX: 18,
    innerRightX: 72,
    innerTopY: 72,
    innerBottomY: 180,
    mouthDiameter_cm: 0.3,
  },
  reagent_bottle: {
    viewBoxW: 90,
    viewBoxH: 150,
    leftSpout: { x: 35, y: 14 },
    rightSpout: { x: 55, y: 14 },
    mouthLeftX: 36,
    mouthRightX: 54,
    mouthY: 14,
    liquidBaseY: 138,
    maxLiquidHeight: 96,
    heightExponent: 1.0,
    innerLeftX: 16,
    innerRightX: 74,
    innerTopY: 36,
    innerBottomY: 140,
    mouthDiameter_cm: 2.0,
  },
  analytical_balance: {
    viewBoxW: 220,
    viewBoxH: 145,
    leftSpout: { x: 110, y: 25 },
    rightSpout: { x: 110, y: 25 },
    mouthLeftX: 54,
    mouthRightX: 166,
    mouthY: 25,
    liquidBaseY: 25,
    maxLiquidHeight: 0,
    heightExponent: 1,
    innerLeftX: 54,
    innerRightX: 166,
    innerTopY: 25,
    innerBottomY: 25,
    mouthDiameter_cm: 10,
  },
  bunsen_burner: {
    viewBoxW: 110,
    viewBoxH: 155,
    leftSpout: { x: 55, y: 46 },
    rightSpout: { x: 55, y: 46 },
    mouthLeftX: 47,
    mouthRightX: 63,
    mouthY: 46,
    liquidBaseY: 46,
    maxLiquidHeight: 0,
    heightExponent: 1,
    innerLeftX: 47,
    innerRightX: 63,
    innerTopY: 46,
    innerBottomY: 46,
    mouthDiameter_cm: 1.5,
  },
  hot_plate: {
    viewBoxW: 180,
    viewBoxH: 110,
    leftSpout: { x: 90, y: 14 },
    rightSpout: { x: 90, y: 14 },
    mouthLeftX: 14,
    mouthRightX: 166,
    mouthY: 14,
    liquidBaseY: 14,
    maxLiquidHeight: 0,
    heightExponent: 1,
    innerLeftX: 14,
    innerRightX: 166,
    innerTopY: 14,
    innerBottomY: 14,
    mouthDiameter_cm: 14,
  },
  ph_meter: {
    viewBoxW: 54,
    viewBoxH: 240,
    leftSpout: { x: 27, y: 204 },
    rightSpout: { x: 27, y: 204 },
    mouthLeftX: 22,
    mouthRightX: 32,
    mouthY: 204,
    liquidBaseY: 204,
    maxLiquidHeight: 0,
    heightExponent: 1,
    deliveryTip: { x: 27, y: 206 },
    innerLeftX: 22,
    innerRightX: 32,
    innerTopY: 204,
    innerBottomY: 204,
    mouthDiameter_cm: 1,
  },
  thermometer: {
    viewBoxW: 46,
    viewBoxH: 250,
    leftSpout: { x: 23, y: 216 },
    rightSpout: { x: 23, y: 216 },
    mouthLeftX: 18,
    mouthRightX: 28,
    mouthY: 216,
    liquidBaseY: 216,
    maxLiquidHeight: 0,
    heightExponent: 1,
    deliveryTip: { x: 23, y: 220 },
    innerLeftX: 18,
    innerRightX: 28,
    innerTopY: 216,
    innerBottomY: 216,
    mouthDiameter_cm: 0.8,
  },
  stirring_rod: {
    viewBoxW: 30,
    viewBoxH: 210,
    leftSpout: { x: 15, y: 198 },
    rightSpout: { x: 15, y: 198 },
    mouthLeftX: 10,
    mouthRightX: 20,
    mouthY: 198,
    liquidBaseY: 198,
    maxLiquidHeight: 0,
    heightExponent: 1,
    deliveryTip: { x: 15, y: 198 },
    innerLeftX: 10,
    innerRightX: 20,
    innerTopY: 198,
    innerBottomY: 198,
    mouthDiameter_cm: 0.6,
  },
  spatula: {
    viewBoxW: 30,
    viewBoxH: 160,
    leftSpout: { x: 15, y: 150 },
    rightSpout: { x: 15, y: 150 },
    mouthLeftX: 10,
    mouthRightX: 20,
    mouthY: 150,
    liquidBaseY: 150,
    maxLiquidHeight: 0,
    heightExponent: 1,
    deliveryTip: { x: 15, y: 150 },
    innerLeftX: 10,
    innerRightX: 20,
    innerTopY: 150,
    innerBottomY: 150,
    mouthDiameter_cm: 1,
  },
  test_tube_rack: {
    viewBoxW: 200,
    viewBoxH: 120,
    leftSpout: { x: 100, y: 41 },
    rightSpout: { x: 100, y: 41 },
    mouthLeftX: 20,
    mouthRightX: 180,
    mouthY: 41,
    liquidBaseY: 104,
    maxLiquidHeight: 0,
    heightExponent: 1,
    innerLeftX: 20,
    innerRightX: 180,
    innerTopY: 41,
    innerBottomY: 104,
    mouthDiameter_cm: 2,
  },
  ph_paper: {
    viewBoxW: 34,
    viewBoxH: 130,
    leftSpout: { x: 17, y: 122 },
    rightSpout: { x: 17, y: 122 },
    mouthLeftX: 6,
    mouthRightX: 28,
    mouthY: 122,
    liquidBaseY: 122,
    maxLiquidHeight: 0,
    heightExponent: 1,
    deliveryTip: { x: 17, y: 120 },
    innerLeftX: 6,
    innerRightX: 28,
    innerTopY: 122,
    innerBottomY: 122,
    mouthDiameter_cm: 1,
  },
  condenser: {
    viewBoxW: 84,
    viewBoxH: 190,
    leftSpout: { x: 42, y: 184 },
    rightSpout: { x: 42, y: 184 },
    mouthLeftX: 33,
    mouthRightX: 51,
    mouthY: 4,
    liquidBaseY: 184,
    maxLiquidHeight: 0,
    heightExponent: 1,
    deliveryTip: { x: 42, y: 184 },
    innerLeftX: 35,
    innerRightX: 49,
    innerTopY: 18,
    innerBottomY: 184,
    mouthDiameter_cm: 1.4,
  },
  sponge: {
    viewBoxW: 60,
    viewBoxH: 40,
    leftSpout: { x: 30, y: 20 },
    rightSpout: { x: 30, y: 20 },
    mouthLeftX: 4,
    mouthRightX: 56,
    mouthY: 20,
    liquidBaseY: 34,
    maxLiquidHeight: 0,
    heightExponent: 1,
    innerLeftX: 4,
    innerRightX: 56,
    innerTopY: 8,
    innerBottomY: 34,
    mouthDiameter_cm: 5,
  },
  flame_loop: {
    viewBoxW: 28,
    viewBoxH: 170,
    leftSpout: { x: 14, y: 162 },
    rightSpout: { x: 14, y: 162 },
    mouthLeftX: 8,
    mouthRightX: 20,
    mouthY: 162,
    liquidBaseY: 162,
    maxLiquidHeight: 0,
    heightExponent: 1,
    deliveryTip: { x: 14, y: 162 },
    innerLeftX: 8,
    innerRightX: 20,
    innerTopY: 154,
    innerBottomY: 168,
    mouthDiameter_cm: 0.6,
  },
  battery_9v: {
    viewBoxW: 54,
    viewBoxH: 82,
    leftSpout: { x: 18, y: 8 },
    rightSpout: { x: 36, y: 8 },
    mouthLeftX: 12,
    mouthRightX: 42,
    mouthY: 8,
    liquidBaseY: 78,
    maxLiquidHeight: 0,
    heightExponent: 1,
    deliveryTip: { x: 27, y: 10 },
    innerLeftX: 6,
    innerRightX: 48,
    innerTopY: 10,
    innerBottomY: 78,
    mouthDiameter_cm: 2.6,
  },
  neon_tube: {
    viewBoxW: 190,
    viewBoxH: 64,
    leftSpout: { x: 24, y: 32 },
    rightSpout: { x: 166, y: 32 },
    mouthLeftX: 24,
    mouthRightX: 166,
    mouthY: 22,
    liquidBaseY: 44,
    maxLiquidHeight: 0,
    heightExponent: 1,
    innerLeftX: 26,
    innerRightX: 164,
    innerTopY: 20,
    innerBottomY: 44,
    mouthDiameter_cm: 2.2,
  },
};

export function getVesselProfile2D(type: EquipmentType): VesselProfile2D {
  return VESSEL_PROFILES_2D[type] ?? VESSEL_PROFILES_2D.beaker;
}

/** Converts an SVG viewBox point inside `eq` into local rendered pixels (0..width, 0..height). */
export function viewBoxToLocalPx(eq: EquipmentState, pt: Point2D): Point2D {
  const prof = getVesselProfile2D(eq.type);
  return {
    x: (pt.x / prof.viewBoxW) * eq.width,
    y: (pt.y / prof.viewBoxH) * eq.height,
  };
}

/** Converts an SVG viewBox point inside `eq` into unrotated bench coordinates. */
export function viewBoxToBenchPx(eq: EquipmentState, pt: Point2D): Point2D {
  const local = viewBoxToLocalPx(eq, pt);
  return { x: eq.x + local.x, y: eq.y + local.y };
}

/** Exact bench-space mouth span and center Y of a vessel. */
export function getVesselMouthBench(eq: EquipmentState): {
  leftX: number;
  rightX: number;
  centerX: number;
  y: number;
  width: number;
} {
  const prof = getVesselProfile2D(eq.type);
  const sx = eq.width / prof.viewBoxW;
  const sy = eq.height / prof.viewBoxH;
  const leftX = eq.x + prof.mouthLeftX * sx;
  const rightX = eq.x + prof.mouthRightX * sx;
  return {
    leftX,
    rightX,
    centerX: (leftX + rightX) * 0.5,
    y: eq.y + prof.mouthY * sy,
    width: Math.max(8, rightX - leftX),
  };
}

/** Exact bench-space liquid meniscus Y (or inner bottom if empty), matching SVG components pixel-for-pixel. */
export function getVesselLiquidSurfaceYBench(eq: EquipmentState): number {
  const prof = getVesselProfile2D(eq.type);
  const sy = eq.height / prof.viewBoxH;
  const cap = Math.max(1, eq.capacity_ml || 250);
  const fillRatio = Math.max(0, Math.min(1, (eq.volume_ml || 0) / cap));
  const liqH = fillRatio > 0 ? Math.pow(fillRatio, prof.heightExponent) * prof.maxLiquidHeight : 0;
  const svgY = prof.liquidBaseY - liqH;
  return eq.y + svgY * sy;
}

/** Exact bench-space delivery nozzle tip for burettes, separatory funnels, funnels, wash bottles, pipettes. */
export function getDeliveryTipBench(eq: EquipmentState): Point2D {
  const prof = getVesselProfile2D(eq.type);
  const tip = prof.deliveryTip ?? { x: prof.viewBoxW * 0.5, y: prof.viewBoxH };
  return viewBoxToBenchPx(eq, tip);
}

/**
 * Exact bench-space contact point `(x, y)` on a vessel's mouth given contactXNorm (-1..1).
 * Clamped strictly inside the actual mouth rim width so streams never pass through glass walls.
 */
export function getMouthContactBench(eq: EquipmentState, contactXNorm = 0): Point2D {
  const mouth = getVesselMouthBench(eq);
  const clamped = Math.max(-0.72, Math.min(0.72, contactXNorm));
  return {
    x: mouth.centerX + clamped * (mouth.width * 0.42),
    y: mouth.y,
  };
}

/**
 * Exact 2D rotation pivot in local pixels for tilting a vessel during pour.
 * Uses the geometric center so CSS `transformOrigin: '50% 50%'` matches our math identically.
 */
export function getVesselPivotLocal(eq: EquipmentState): Point2D {
  return { x: eq.width * 0.5, y: eq.height * 0.5 };
}

/**
 * Computes the EXACT bench-space `(x, y)` coordinate of the tilted vessel's pouring lip
 * when rendered with `transformOrigin: '50% 50%'` and `rotate(${tiltDeg}deg)`.
 *
 * Sign convention (CSS/SVG clockwise-positive):
 *   - `side === 'right'` -> `tiltDeg > 0` (tilts clockwise toward right target)
 *   - `side === 'left'`  -> `tiltDeg < 0` (tilts counter-clockwise toward left target)
 */
export function getRotatedSpoutBench(
  eq: EquipmentState,
  tiltDeg: number,
  side: 'left' | 'right'
): Point2D {
  const prof = getVesselProfile2D(eq.type);
  const localSpout = viewBoxToLocalPx(eq, side === 'left' ? prof.leftSpout : prof.rightSpout);
  const pivot = getVesselPivotLocal(eq);
  const rad = (tiltDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = localSpout.x - pivot.x;
  const dy = localSpout.y - pivot.y;
  return {
    x: eq.x + pivot.x + dx * cos - dy * sin,
    y: eq.y + pivot.y + dx * sin + dy * cos,
  };
}

/**
 * Computes the minimum tilt angle (magnitude in degrees, 28..88°) required for liquid
 * to reach the lip and pour steadily given fill fraction, plus solid angle-of-repose floor.
 */
export function computeTargetPourTiltDeg(src: EquipmentState, isSolidOnly: boolean): number {
  if (isSolidOnly) {
    // Dry solids require tilting past angle of repose (~48-68°) to cascade cleanly over rim
    return 66;
  }
  const cap = Math.max(1, src.capacity_ml || 250);
  const fill = Math.max(0, Math.min(1, (src.volume_ml || 0) / cap));
  // Full vessel pours gently (~38°); nearly empty vessel tilts steeper (~78°) to drain
  return Math.round(78 - fill * 38);
}

/**
 * Computes the exact hovering position `(poseX, poseY)` and pour side/angle for `src`
 * so that when tilted by `signedTiltDeg`, its rotated pouring lip sits directly above
 * `tgt`'s mouth opening with clean vertical clearance (no glass interpenetration!).
 */
export function computeOptimalPourPose(
  src: EquipmentState,
  tgt: EquipmentState,
  isSolidOnly = false
): {
  pourSide: 'left' | 'right';
  targetTiltDeg: number;
  poseX: number;
  poseY: number;
  contactXNorm: number;
} {
  const srcCenterX = src.x + src.width * 0.5;
  const tgtMouth = getVesselMouthBench(tgt);
  // If source starts to the left of target, hover on the left & pour clockwise from right spout.
  // If source starts to the right of target, hover on the right & pour counter-clockwise from left spout.
  const pourSide: 'left' | 'right' = srcCenterX <= tgtMouth.centerX ? 'right' : 'left';
  const tiltMag = computeTargetPourTiltDeg(src, isSolidOnly);
  const targetTiltDeg = pourSide === 'right' ? tiltMag : -tiltMag;

  // Desired world coordinates of the rotated spout lip right above the target mouth
  const clearanceY = Math.max(24, Math.min(42, tgtMouth.width * 0.45));
  const horizontalLead = (pourSide === 'right' ? -1 : 1) * Math.min(10, tgtMouth.width * 0.16);
  const desiredSpoutX = tgtMouth.centerX + horizontalLead;
  const desiredSpoutY = tgtMouth.y - clearanceY;

  // Invert getRotatedSpoutBench to find exact (poseX, poseY) placing spout at (desiredSpoutX, desiredSpoutY)
  const spoutAtOrigin = getRotatedSpoutBench({ ...src, x: 0, y: 0 }, targetTiltDeg, pourSide);
  const poseX = Math.max(-18, Math.min(720 - src.width + 18, desiredSpoutX - spoutAtOrigin.x));
  const poseY = Math.max(4, Math.min(490 - src.height, desiredSpoutY - spoutAtOrigin.y));

  const contactXNorm = Math.max(
    -0.55,
    Math.min(0.55, (desiredSpoutX - tgtMouth.centerX) / Math.max(12, tgtMouth.width * 0.5))
  );

  return {
    pourSide,
    targetTiltDeg,
    poseX: Math.round(poseX * 10) / 10,
    poseY: Math.round(poseY * 10) / 10,
    contactXNorm,
  };
}

export type StreamLandingKind2D = 'liquid' | 'wall_inner' | 'rim' | 'table';

export interface BallisticStream2D {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  vx: number;
  vy: number;
  gravity_px_s2: number;
  flightTime_s: number;
  landingKind: StreamLandingKind2D;
  /** Sampled SVG path points along true gravity parabola */
  points: Point2D[];
}

export const GRAVITY_2D_PX_S2 = 980; // ~100 px = 10 cm => 9.81 m/s^2 ≈ 980 px/s^2

/**
 * Solves a true gravity-governed parabolic liquid stream trajectory from exact spout `(startX, startY)`
 * down to the target vessel's live meniscus `(endX, endY)` (or bench surface on miss).
 * Guarantees downward gravity acceleration (NEVER arcs upward artificially!).
 */
export function computeBallisticStream2D(
  startX: number,
  startY: number,
  target: EquipmentState | null,
  pourSide: 'left' | 'right',
  options?: {
    contactXNorm?: number;
    benchFloorY?: number;
    initialVy?: number;
    samples?: number;
  }
): BallisticStream2D {
  const g = GRAVITY_2D_PX_S2;
  const vy0 = Math.max(18, options?.initialVy ?? 48);
  const samples = options?.samples ?? 14;
  const benchFloorY = options?.benchFloorY ?? 452;

  let endX = startX + (pourSide === 'right' ? 14 : -14);
  let endY = benchFloorY;
  let landingKind: StreamLandingKind2D = 'table';

  if (target && target.isContainer && !target.isShattered) {
    const mouth = getVesselMouthBench(target);
    const liquidY = getVesselLiquidSurfaceYBench(target);
    const desiredEndX =
      options?.contactXNorm !== undefined
        ? getMouthContactBench(target, options.contactXNorm).x
        : Math.max(mouth.leftX + 5, Math.min(mouth.rightX - 5, startX + (pourSide === 'right' ? 8 : -8)));

    const withinMouth = desiredEndX >= mouth.leftX - 8 && desiredEndX <= mouth.rightX + 8;
    if (target.isSealed) {
      endX = Math.max(mouth.leftX, Math.min(mouth.rightX, desiredEndX));
      endY = mouth.y;
      landingKind = 'rim';
    } else if (withinMouth) {
      endX = Math.max(mouth.leftX + 4, Math.min(mouth.rightX - 4, desiredEndX));
      endY = Math.max(startY + 12, liquidY);
      const nearWall = Math.abs(endX - mouth.centerX) > mouth.width * 0.42;
      landingKind = nearWall ? 'wall_inner' : 'liquid';
    } else {
      endX = startX + (pourSide === 'right' ? 22 : -22);
      endY = Math.max(startY + 20, target.y + target.height - 6);
      landingKind = 'table';
    }
  } else {
    endY = Math.max(startY + 20, benchFloorY);
  }

  const dy = Math.max(8, endY - startY);
  // Solve 0.5*g*t^2 + vy0*t - dy = 0 for positive flight time t
  const disc = vy0 * vy0 + 2 * g * dy;
  const flightTime_s = Math.max(0.04, (-vy0 + Math.sqrt(disc)) / g);
  const vx = (endX - startX) / flightTime_s;

  const points: Point2D[] = [];
  for (let i = 0; i <= samples; i++) {
    const frac = i / samples;
    const t = frac * flightTime_s;
    points.push({
      x: startX + vx * t,
      y: startY + vy0 * t + 0.5 * g * t * t,
    });
  }

  return {
    startX,
    startY,
    endX,
    endY,
    vx,
    vy: vy0,
    gravity_px_s2: g,
    flightTime_s,
    landingKind,
    points,
  };
}

/**
 * Exact 6 test-tube-rack slot centers in bench pixels, matched to `TestTubeRackSvg` holes [32, 58, 84, 110, 136, 162].
 */
export function getTestTubeRackSlotBench(rack: EquipmentState, slotIdx: number): { x: number; topY: number; wellBottomY: number } {
  const holes = [32, 58, 84, 110, 136, 162];
  const clampedIdx = Math.max(0, Math.min(holes.length - 1, slotIdx));
  const sx = rack.width / 200;
  const sy = rack.height / 120;
  return {
    x: rack.x + holes[clampedIdx] * sx,
    topY: rack.y + 41 * sy,
    wellBottomY: rack.y + 104 * sy,
  };
}
