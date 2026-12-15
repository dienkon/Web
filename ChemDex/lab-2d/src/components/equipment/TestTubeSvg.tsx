import React from 'react';
import { EquipmentState } from '../../types/equipment';
import { VesselPhysicsOverlay } from '../vfx/VesselPhysicsOverlay';

interface TestTubeSvgProps {
  equipment: EquipmentState;
  isSelected?: boolean;
}

export const TestTubeSvg: React.FC<TestTubeSvgProps> = ({ equipment, isSelected }) => {
  const {
    id,
    volume_ml,
    capacity_ml = 50,
    liquidColorHex = '#f8fafc',
    liquidOpacity = 0.92,
    isBeingHeated,
    hasOpenFlame,
    hasSilverMirror,
    silverMirrorProgress,
  } = equipment;
  const showOpenFlame = hasOpenFlame ?? Boolean(isBeingHeated);
  const mirrorOpacity = Math.max(0, Math.min(1, silverMirrorProgress ?? (hasSilverMirror ? 1 : 0)));
  const tiltDeg = equipment.tilt_deg ?? 0;
  const isTilted = Math.abs(tiltDeg) > 0.5;
  const pressureAtm = equipment.internalPressure_atm ?? 1.0;
  const pressureColor = pressureAtm > 1.6 ? '#ef4444' : pressureAtm > 1.2 ? '#f59e0b' : '#38bdf8';

  const fillRatio = Math.min(1.0, Math.max(0, volume_ml / capacity_ml));
  const maxLiquidHeight = 135;
  const totalLiquidHeight = fillRatio * maxLiquidHeight;
  const liquidY = 162 - totalLiquidHeight;

  return (
    <svg
      viewBox="0 0 52 185"
      width={equipment.width}
      height={equipment.height}
      className="overflow-visible select-none drop-shadow-md"
    >
      <defs>
        {/* 3D Glass Cylindrical Gradient */}
        <linearGradient id={`tubeGlass-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="15%" stopColor="#f1f5f9" stopOpacity="0.3" />
          <stop offset="50%" stopColor="#e2e8f0" stopOpacity="0.1" />
          <stop offset="85%" stopColor="#cbd5e1" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.75" />
        </linearGradient>

        <linearGradient id={`tubeLiquidGrad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={liquidColorHex} stopOpacity="0.75" />
          <stop offset="60%" stopColor={liquidColorHex} stopOpacity="0.88" />
          <stop offset="100%" stopColor={liquidColorHex} stopOpacity="0.96" />
        </linearGradient>

        {/* Clip Path to Inside of Test Tube with Round Bottom */}
        <clipPath id={`tubeClip-${id}`}>
          <path d="M 12 18 L 12 150 Q 12 168 26 168 Q 40 168 40 150 L 40 18 Z" />
        </clipPath>

        {/* Thermal Bottom Radiant Glow */}
        <radialGradient id={`tubeThermalGlow-${id}`} cx="50%" cy="100%" r="70%">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0.85" />
          <stop offset="60%" stopColor="#ea580c" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>

        {/* Silver Mirror Coating Gradient */}
        <linearGradient id={`tubeSilverMirror-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.9" />
          <stop offset="25%" stopColor="#f8fafc" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#cbd5e1" stopOpacity="0.85" />
          <stop offset="75%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#64748b" stopOpacity="0.9" />
        </linearGradient>

      </defs>

      {/* Thermal Flame Licking & Heating Glow when positioned over active burner */}
      {isBeingHeated && (
        <g className="flame-flicker">
          <ellipse cx="26" cy="168" rx="20" ry="8" fill={`url(#tubeThermalGlow-${id})`} />
          {showOpenFlame && (
            <>
              {/* Flame tongues licking around round bottom */}
              <path d="M 12 165 C 6 156, 7 142, 13 134 C 15 144, 16 154, 15 165 Z" fill="#f59e0b" fillOpacity="0.85" />
              <path d="M 12 165 C 8 157, 9 146, 13 140 C 14 147, 15 155, 14 165 Z" fill="#fef08a" />
              <path d="M 40 165 C 46 156, 45 142, 39 134 C 37 144, 36 154, 37 165 Z" fill="#f59e0b" fillOpacity="0.85" />
              <path d="M 40 165 C 44 157, 43 146, 39 140 C 38 147, 37 155, 38 165 Z" fill="#fef08a" />
            </>
          )}
        </g>
      )}

      {/* Selection Glow */}
      {isSelected && (
        <rect
          x="6"
          y="10"
          width="40"
          height="164"
          rx="18"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeDasharray="5 3"
          className="animate-pulse"
        />
      )}

      {/* Contact Shadow */}
      <ellipse cx="26" cy="172" rx="14" ry="4" fill="#0f172a" fillOpacity="0.12" />

      {/* Clipped Liquid Contents (Gravity-Compensated When Tilted!) */}
      <g clipPath={`url(#tubeClip-${id})`}>
        {totalLiquidHeight > 0 && (
          <g>
            <g transform={isTilted ? `rotate(${(-tiltDeg).toFixed(1)} 26 ${liquidY.toFixed(1)})` : undefined}>
              <rect
                x={isTilted ? -140 : 10}
                y={liquidY}
                width={isTilted ? 330 : 32}
                height={totalLiquidHeight + (isTilted ? 200 : 20)}
                fill={`url(#tubeLiquidGrad-${id})`}
                fillOpacity={liquidOpacity}
              />

              {/* Meniscus */}
              {!isTilted ? (
                <>
                  <ellipse
                    cx="26"
                    cy={liquidY}
                    rx="14"
                    ry="3"
                    fill={liquidColorHex}
                    fillOpacity={Math.min(0.95, liquidOpacity * 1.05)}
                  />
                  <path
                    d={`M 12 ${liquidY} Q 26 ${liquidY + 2.5} 40 ${liquidY}`}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                    strokeOpacity="0.65"
                  />
                </>
              ) : (
                <line x1="-140" y1={liquidY} x2="190" y2={liquidY} stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.72" />
              )}
            </g>

            {/* Specular Silver Mirror Coating (Tollens test inside tube) */}
            {(hasSilverMirror || mirrorOpacity > 0.04) && (
              <path
                d="M 12 30 L 12 150 Q 12 168 26 168 Q 40 168 40 150 L 40 30 L 37 30 L 37 148 Q 37 165 26 165 Q 15 165 15 148 L 15 30 Z"
                fill={`url(#tubeSilverMirror-${id})`}
                fillOpacity={mirrorOpacity}
                className="drop-shadow-xs transition-opacity duration-300"
              />
            )}
          </g>
        )}
      </g>

      {/* Test Tube Glass Body with Rounded Bottom */}
      <VesselPhysicsOverlay
        equipment={equipment}
        innerX={12}
        innerY={18}
        innerWidth={28}
        innerHeight={150}
        liquidSurfaceY={liquidY}
        liquidHeight={totalLiquidHeight}
        clipPathId={`tubeClip-${id}`}
      />
      {equipment.isSealed && (
        <g className={pressureAtm > 1.6 ? 'animate-pulse' : ''}>
          <polygon points="10,8 42,8 39,20 13,20" fill="#44403c" stroke="#1c1917" strokeWidth="1.2" />
          <line x1="13" y1="11" x2="39" y2="11" stroke="#a8a29e" strokeWidth="1" opacity="0.6" />
          <rect x="4" y="-5" width="44" height="10" rx="3.5" fill="#0f172a" fillOpacity="0.88" stroke={pressureColor} strokeWidth="0.8" />
          <text x="26" y="2.5" textAnchor="middle" fontSize="6.2" fontWeight="bold" fill={pressureColor} fontFamily="monospace">
            {pressureAtm.toFixed(2)}atm
          </text>
        </g>
      )}
      {equipment.isShattered ? (
        <g>
          <path
            d="M 12 88 L 19 76 L 26 94 L 34 78 L 40 90 L 40 150 Q 40 168 26 168 Q 12 168 12 150 Z"
            fill={`url(#tubeGlass-${id})`}
            stroke="#64748b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M 19 76 L 24 128 L 16 156 M 34 78 L 28 122 L 36 154"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <path
          d="M 12 18 L 12 150 Q 12 168 26 168 Q 40 168 40 150 L 40 18"
          fill={`url(#tubeGlass-${id})`}
          stroke="#475569"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}

      {/* Flared Mouth Lip */}
      <ellipse
        cx="26"
        cy="18"
        rx="15"
        ry="4"
        fill="#f8fafc"
        stroke="#475569"
        strokeWidth="2.2"
      />
      <ellipse
        cx="26"
        cy="18"
        rx="11"
        ry="2.5"
        fill="#e2e8f0"
        stroke="#cbd5e1"
        strokeWidth="1"
      />

      {/* Specular Light Reflection Streaks */}
      <path
        d="M 37 24 L 37 148 Q 37 162 26 164"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeOpacity="0.85"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 14 26 L 14 145"
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />

      {/* Graduation Marks */}
      <g stroke="#475569" strokeWidth="1" opacity="0.75">
        <line x1="12" y1="130" x2="18" y2="130" />
        <line x1="12" y1="105" x2="22" y2="105" strokeWidth="1.5" />
        <line x1="12" y1="80" x2="18" y2="80" />
        <line x1="12" y1="55" x2="22" y2="55" strokeWidth="1.5" />
        <line x1="12" y1="30" x2="18" y2="30" />
      </g>

    </svg>
  );
};
