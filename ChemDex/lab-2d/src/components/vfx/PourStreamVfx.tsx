import React from 'react';
import { EquipmentState } from '../../types/equipment';
import {
  GRAVITY_2D_PX_S2,
  getDeliveryTipBench,
  getVesselLiquidSurfaceYBench,
} from '../../engine/vesselGeometry2D';

export interface PourStreamVfxProps {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  liquidColorHex: string;
  viscosity_mPa_s?: number;
  flowRate_ml_s?: number;
  isSolidStream?: boolean;
  solidColorHex?: string;
}

/**
 * Samples a true gravity-accelerated parabola from (startX, startY) to (endX, endY).
 * Guarantees downward gravity acceleration (NEVER arcs upward above the pouring lip).
 */
function sampleGravityParabola(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  steps = 16
): Array<{ x: number; y: number; tNorm: number; speedRatio: number }> {
  const dy = Math.max(8, endY - startY);
  const dx = endX - startX;
  const vy0 = 42; // gentle downward initial lip exit velocity (px/s)
  const g = GRAVITY_2D_PX_S2;
  const flightT = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * g * dy)) / g;
  const vx = dx / Math.max(0.04, flightT);

  const pts: Array<{ x: number; y: number; tNorm: number; speedRatio: number }> = [];
  const v0 = Math.hypot(vx, vy0);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const t = u * flightT;
    const x = startX + vx * t;
    const y = startY + vy0 * t + 0.5 * g * t * t;
    const vy = vy0 + g * t;
    const speedRatio = Math.hypot(vx, vy) / Math.max(1, v0);
    pts.push({ x, y, tNorm: u, speedRatio });
  }
  return pts;
}

/**
 * Builds a continuity-tapered SVG polygon around the ballistic centerline
 * (wider at lip where flow is slower, narrowing smoothly as gravity accelerates stream).
 */
function buildTaperedRibbonPath(
  pts: Array<{ x: number; y: number; speedRatio: number }>,
  baseHalfWidth: number
): { ribbonD: string; centerD: string } {
  const leftSide: string[] = [];
  const rightSide: string[] = [];
  const centerPts: string[] = [];

  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    // Unit normal perpendicular to stream tangent
    const nx = -ty / len;
    const ny = tx / len;

    // Continuity equation: r(y) ~ r0 / speedRatio^0.32 (gentler taper for crisp 2D legibility)
    const hw = Math.max(1.15, baseHalfWidth / Math.pow(Math.max(1, pts[i].speedRatio), 0.28));
    leftSide.push(`${(pts[i].x + nx * hw).toFixed(1)} ${(pts[i].y + ny * hw).toFixed(1)}`);
    rightSide.push(`${(pts[i].x - nx * hw).toFixed(1)} ${(pts[i].y - ny * hw).toFixed(1)}`);
    centerPts.push(`${i === 0 ? 'M' : 'L'} ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`);
  }

  const ribbonD = `M ${leftSide[0]} L ${leftSide.slice(1).join(' L ')} L ${rightSide.reverse().join(' L ')} Z`;
  return { ribbonD, centerD: centerPts.join(' ') };
}

export const PourStreamVfx: React.FC<PourStreamVfxProps> = ({
  startX,
  startY,
  endX,
  endY,
  liquidColorHex,
  viscosity_mPa_s = 0.9,
  flowRate_ml_s = 28,
  isSolidStream = false,
  solidColorHex = '#e2e8f0',
}) => {
  const pts = sampleGravityParabola(startX, startY, endX, endY, 16);

  // Solid crystal / powder cascade stream mode
  if (isSolidStream) {
    const color = solidColorHex || '#e2e8f0';
    return (
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-40 overflow-visible">
        {Array.from({ length: 14 }).map((_, idx) => {
          const baseU = idx / 14;
          const pA = pts[Math.min(pts.length - 1, Math.floor(baseU * (pts.length - 1)))];
          const spread = ((idx % 5) - 2) * 2.2;
          const size = 2.4 + (idx % 3) * 0.9;
          const dur = (0.36 + (idx % 4) * 0.05).toFixed(2);
          return (
            <rect
              key={idx}
              x={pA.x + spread - size * 0.5}
              y={pA.y - size * 0.5}
              width={size}
              height={size}
              rx={idx % 2 === 0 ? 0.5 : 1.2}
              fill={color}
              stroke="#475569"
              strokeWidth="0.45"
              opacity="0.92"
            >
              <animate
                attributeName="y"
                from={startY}
                to={endY}
                dur={`${dur}s`}
                begin={`-${(baseU * 0.36).toFixed(2)}s`}
                repeatCount="indefinite"
              />
              <animate
                attributeName="x"
                from={startX + spread * 0.3}
                to={endX + spread * 1.4}
                dur={`${dur}s`}
                begin={`-${(baseU * 0.36).toFixed(2)}s`}
                repeatCount="indefinite"
              />
            </rect>
          );
        })}
        <ellipse cx={endX} cy={endY} rx="9" ry="2.6" fill={color} fillOpacity="0.42" />
      </svg>
    );
  }

  const color = liquidColorHex && liquidColorHex !== '#f8fafc' ? liquidColorHex : '#93c5fd';
  const viscScale = Math.max(0.85, Math.min(1.6, Math.pow(Math.max(0.5, viscosity_mPa_s) / 0.9, 0.22)));
  const flowScale = Math.max(0.75, Math.min(1.35, Math.pow(Math.max(8, flowRate_ml_s) / 28, 0.22)));
  const baseHalfW = 3.2 * viscScale * flowScale;
  const { ribbonD, centerD } = buildTaperedRibbonPath(pts, baseHalfW);

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-40 overflow-visible">
      <defs>
        <linearGradient id="streamGrad2D" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.92" />
          <stop offset="55%" stopColor={color} stopOpacity="0.95" />
          <stop offset="100%" stopColor={color} stopOpacity="0.86" />
        </linearGradient>
      </defs>

      {/* Continuity-Tapered Laminar Gravity Stream */}
      <path d={ribbonD} fill="url(#streamGrad2D)" />
      {/* Subtle glossy edge contour */}
      <path d={ribbonD} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.65" />

      {/* Animated Specular Flow Streaks Along Ballistic Path */}
      <path
        d={centerD}
        fill="none"
        stroke="#ffffff"
        strokeWidth={Math.max(1.2, baseHalfW * 0.42)}
        strokeOpacity="0.72"
        strokeDasharray="9 13"
        strokeLinecap="round"
      >
        <animate attributeName="stroke-dashoffset" from="22" to="0" dur="0.28s" repeatCount="indefinite" />
      </path>

      {/* Spout attachment bead */}
      <circle cx={startX} cy={startY} r={baseHalfW * 0.95} fill={color} fillOpacity="0.9" />

      {/* Rayleigh-Plateau Necking Breakup & Splash Crown Droplets */}
      <g opacity="0.9">
        <circle cx={endX - 4.5} cy={endY - 12} r={1.8 * viscScale} fill={color}>
          <animate attributeName="cy" values={`${endY - 20};${endY - 1}`} dur="0.32s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.92;0.18" dur="0.32s" repeatCount="indefinite" />
        </circle>
        <circle cx={endX + 4} cy={endY - 8} r={1.5 * viscScale} fill={color}>
          <animate attributeName="cy" values={`${endY - 15};${endY}`} dur="0.26s" repeatCount="indefinite" />
        </circle>
        {/* Tiny upward splash crown beads on impact */}
        <circle cx={endX - 7} cy={endY - 4} r="1.4" fill={color}>
          <animate attributeName="cy" values={`${endY};${endY - 9};${endY - 1}`} dur="0.38s" repeatCount="indefinite" />
          <animate attributeName="cx" values={`${endX - 2};${endX - 8};${endX - 11}`} dur="0.38s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.85;0.75;0" dur="0.38s" repeatCount="indefinite" />
        </circle>
        <circle cx={endX + 7} cy={endY - 4} r="1.3" fill={color}>
          <animate attributeName="cy" values={`${endY};${endY - 8};${endY - 1}`} dur="0.34s" begin="0.14s" repeatCount="indefinite" />
          <animate attributeName="cx" values={`${endX + 2};${endX + 7};${endX + 10}`} dur="0.34s" begin="0.14s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.85;0.75;0" dur="0.34s" begin="0.14s" repeatCount="indefinite" />
        </circle>
      </g>

      {/* Concentric Surface Impact Ripples */}
      <ellipse
        cx={endX}
        cy={endY}
        rx="14"
        ry="4.2"
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        opacity="0.78"
      >
        <animate attributeName="rx" values="4;18" dur="0.44s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.85;0" dur="0.44s" repeatCount="indefinite" />
      </ellipse>
      <ellipse cx={endX} cy={endY} rx="6.5" ry="2.2" fill={color} fillOpacity="0.58" />
    </svg>
  );
};

interface ApparatusDripStreamVfxProps {
  equipmentList: EquipmentState[];
}

/**
 * Renders live tip-to-meniscus falling drops/streams for active burettes, separatory funnels,
 * and dripping filter funnels aligned above receiving vessels (exact SVG tip -> live meniscus).
 */
export const ApparatusDripStreamVfx: React.FC<ApparatusDripStreamVfxProps> = ({ equipmentList }) => {
  const activeStreams: Array<{
    key: string;
    tipX: number;
    tipY: number;
    endY: number;
    color: string;
    isContinuous: boolean;
  }> = [];

  for (const src of equipmentList) {
    const isActiveBurette = src.type === 'burette' && src.stopcockOpen && src.volume_ml > 0.05;
    const isActiveSep = src.type === 'separatory_funnel' && src.stopcockOpen && src.volume_ml > 0.05;
    const isActiveFunnel = src.type === 'funnel' && src.volume_ml > 0.05;
    if (!isActiveBurette && !isActiveSep && !isActiveFunnel) continue;

    const tip = getDeliveryTipBench(src);
    const receiver = equipmentList.find(
      e =>
        e.id !== src.id &&
        e.isContainer &&
        Math.abs(e.x + e.width / 2 - tip.x) < Math.max(60, e.width * 0.55) &&
        e.y > src.y
    );

    const endY = receiver ? getVesselLiquidSurfaceYBench(receiver) : Math.min(485, tip.y + 72);
    if (endY <= tip.y + 4) continue;

    const color =
      src.liquidColorHex && src.liquidColorHex !== '#f8fafc' ? src.liquidColorHex : '#7dd3fc';
    const isContinuous = Boolean(
      (isActiveBurette && (src.dispenseRate_ml_s ?? 0.35) >= 1.2) || isActiveSep
    );

    activeStreams.push({
      key: src.id,
      tipX: tip.x,
      tipY: tip.y,
      endY,
      color,
      isContinuous,
    });
  }

  if (activeStreams.length === 0) return null;

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-40 overflow-visible">
      {activeStreams.map(st => {
        const span = st.endY - st.tipY;
        const dropDur = Math.max(0.28, Math.min(0.62, Math.sqrt((2 * span) / GRAVITY_2D_PX_S2) * 1.15));
        return (
          <g key={st.key}>
            {st.isContinuous ? (
              <>
                <line
                  x1={st.tipX}
                  y1={st.tipY}
                  x2={st.tipX}
                  y2={st.endY}
                  stroke={st.color}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  opacity="0.88"
                />
                <line
                  x1={st.tipX - 0.5}
                  y1={st.tipY}
                  x2={st.tipX - 0.5}
                  y2={st.endY}
                  stroke="#ffffff"
                  strokeWidth="0.9"
                  strokeDasharray="6 8"
                  opacity="0.7"
                >
                  <animate attributeName="stroke-dashoffset" from="14" to="0" dur="0.25s" repeatCount="indefinite" />
                </line>
              </>
            ) : (
              [0, 0.5].map((phase, idx) => (
                <g key={idx}>
                  <path
                    d={`M ${st.tipX} ${st.tipY - 3.5} Q ${st.tipX + 2.6} ${st.tipY + 1.5} ${st.tipX} ${st.tipY + 3.5} Q ${st.tipX - 2.6} ${st.tipY + 1.5} ${st.tipX} ${st.tipY - 3.5} Z`}
                    fill={st.color}
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="0.5"
                  >
                    <animateTransform
                      attributeName="transform"
                      type="translate"
                      from="0 0"
                      to={`0 ${span.toFixed(1)}`}
                      dur={`${dropDur.toFixed(2)}s`}
                      begin={`${(phase * dropDur).toFixed(2)}s`}
                      repeatCount="indefinite"
                    />
                  </path>
                </g>
              ))
            )}
            <ellipse
              cx={st.tipX}
              cy={st.endY}
              rx="8"
              ry="2.2"
              fill="none"
              stroke={st.color}
              strokeWidth="1.2"
              opacity="0.7"
            >
              <animate attributeName="rx" values="2.5;11" dur={`${dropDur.toFixed(2)}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0" dur={`${dropDur.toFixed(2)}s`} repeatCount="indefinite" />
            </ellipse>
          </g>
        );
      })}
    </svg>
  );
};
