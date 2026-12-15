import React from 'react';
import { EquipmentState, GasConnection2D } from '../../types/equipment';
import { getVesselLiquidSurfaceYBench, getVesselMouthBench } from '../../engine/vesselGeometry2D';

interface GasDeliveryTube2DProps {
  connections: GasConnection2D[];
  equipment: Record<string, EquipmentState>;
  onDisconnect: (connectionId: string) => void;
  language: 'vi' | 'en';
}

/**
 * Interactive 2-vessel Gas Delivery Tube overlay (CO2->Ca(OH)2, Cl2->KI, SO2->KMnO4, H2S->CuSO4).
 * Connects a 1-hole rubber stopper on the generator vessel to an immersed sparging stem inside the receiver.
 */
export const GasDeliveryTube2D: React.FC<GasDeliveryTube2DProps> = React.memo(({
  connections,
  equipment,
  onDisconnect,
  language,
}) => {
  if (connections.length === 0) return null;

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-35 overflow-visible">
      <defs>
        <linearGradient id="glassTubeWall2D" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.92" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.88" />
        </linearGradient>
      </defs>

      {connections.map((conn) => {
        const src = equipment[conn.sourceId];
        const tgt = equipment[conn.targetId];
        if (!src || !tgt) return null;

        const srcMouth = getVesselMouthBench(src);
        const tgtMouth = getVesselMouthBench(tgt);
        const tgtSurfaceY = getVesselLiquidSurfaceYBench(tgt);
        const dipTipY = tgt.volume_ml > 0.5
          ? Math.min(tgt.y + tgt.height - 18, Math.max(tgtMouth.y + 18, tgtSurfaceY + 26))
          : tgtMouth.y + 34;

        const archY = Math.min(srcMouth.y, tgtMouth.y) - 52;
        const midX = (srcMouth.centerX + tgtMouth.centerX) * 0.5;
        const tubePath = [
          `M ${srcMouth.centerX.toFixed(1)} ${(srcMouth.y + 8).toFixed(1)}`,
          `L ${srcMouth.centerX.toFixed(1)} ${(archY + 14).toFixed(1)}`,
          `Q ${srcMouth.centerX.toFixed(1)} ${archY.toFixed(1)} ${midX.toFixed(1)} ${archY.toFixed(1)}`,
          `Q ${tgtMouth.centerX.toFixed(1)} ${archY.toFixed(1)} ${tgtMouth.centerX.toFixed(1)} ${(archY + 14).toFixed(1)}`,
          `L ${tgtMouth.centerX.toFixed(1)} ${dipTipY.toFixed(1)}`,
        ].join(' ');

        const isFlowing = Boolean(conn.activeGasFormula && (conn.flowRate_mol_s ?? 0) > 0);
        const gasColor = conn.activeGasColorHex || '#38bdf8';

        return (
          <g key={conn.id}>
            {/* Outer Glass / Silicone Delivery Tube Shadow & Walls */}
            <path
              d={tubePath}
              fill="none"
              stroke="#475569"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.72"
            />
            <path
              d={tubePath}
              fill="none"
              stroke="url(#glassTubeWall2D)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Animated Flowing Gas Packets Inside Delivery Tube */}
            {isFlowing && (
              <>
                <path
                  d={tubePath}
                  fill="none"
                  stroke={gasColor}
                  strokeWidth="3.6"
                  strokeDasharray="10 14"
                  strokeLinecap="round"
                  opacity="0.92"
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from="24"
                    to="0"
                    dur="0.55s"
                    repeatCount="indefinite"
                  />
                </path>

                {/* Submerged Sparging Bubbles Emerging From Immersed Delivery Tip */}
                {[0, 1, 2, 3].map((idx) => (
                  <circle
                    key={idx}
                    cx={tgtMouth.centerX + (idx - 1.5) * 4.5}
                    cy={dipTipY - 4}
                    r={2.1 + (idx % 2) * 0.9}
                    fill={gasColor}
                    fillOpacity="0.65"
                    stroke="#ffffff"
                    strokeWidth="0.8"
                  >
                    <animate
                      attributeName="cy"
                      values={`${dipTipY};${Math.max(tgtMouth.y + 8, tgtSurfaceY)}`}
                      dur={`${(0.45 + idx * 0.08).toFixed(2)}s`}
                      begin={`${(idx * 0.12).toFixed(2)}s`}
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.95;0.15"
                      dur={`${(0.45 + idx * 0.08).toFixed(2)}s`}
                      begin={`${(idx * 0.12).toFixed(2)}s`}
                      repeatCount="indefinite"
                    />
                  </circle>
                ))}
              </>
            )}

            {/* 1-Hole Rubber Stopper Seal at Generator Mouth */}
            <rect
              x={srcMouth.centerX - 11}
              y={srcMouth.y - 4}
              width="22"
              height="10"
              rx="2.5"
              fill="#44403c"
              stroke="#1c1917"
              strokeWidth="1.2"
            />

            {/* Gas Species Label & Disconnect Pill at Arch Apex */}
            <g
              transform={`translate(${midX.toFixed(1)}, ${(archY - 12).toFixed(1)})`}
              className="pointer-events-auto cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onDisconnect(conn.id);
              }}
            >
              <title>
                {language === 'vi' ? 'Bấm để tháo ống dẫn khí' : 'Click to disconnect gas tube'}
              </title>
              <rect
                x="-42"
                y="-11"
                width="84"
                height="20"
                rx="10"
                fill="#0f172a"
                fillOpacity="0.9"
                stroke={isFlowing ? gasColor : '#64748b'}
                strokeWidth="1.2"
              />
              <text
                x="-4"
                y="2.5"
                textAnchor="middle"
                fill={isFlowing ? gasColor : '#e2e8f0'}
                fontSize="8.5"
                fontFamily="monospace"
                fontWeight="bold"
              >
                {isFlowing ? `💨 ${conn.activeGasFormula} →` : (language === 'vi' ? 'Ống dẫn khí' : 'Gas Tube')}
              </text>
              <text x="33" y="2.5" textAnchor="middle" fill="#f87171" fontSize="9" fontWeight="bold">
                ✕
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
});
GasDeliveryTube2D.displayName = 'GasDeliveryTube2D';
