import React from 'react';
import { EquipmentState } from '../../types/equipment';
import { VesselPhysicsOverlay } from '../vfx/VesselPhysicsOverlay';

interface BeakerSvgProps {
  equipment: EquipmentState;
  isSelected?: boolean;
}

export const BeakerSvg: React.FC<BeakerSvgProps> = ({ equipment, isSelected }) => {
  const {
    id,
    volume_ml,
    capacity_ml = 250,
    liquidColorHex = '#f8fafc',
    liquidOpacity = 0.92,
    hasPhaseSeparation,
    organicLayerVolume_ml = 0,
    organicLayerColorHex = '#f8fafc',
    isBeingHeated,
    hasTripod,
    hasOpenFlame,
    hasSilverMirror,
    silverMirrorProgress,
  } = equipment;
  const showOpenFlame = hasOpenFlame ?? Boolean(isBeingHeated && hasTripod);
  const lickColor = equipment.flameLickColorHex || equipment.flameTestColorHex || '#f59e0b';
  const lickCoreColor = lickColor === '#38bdf8' ? '#e0f2fe' : lickColor === '#f59e0b' ? '#fef08a' : '#ffffff';
  const mirrorOpacity = Math.max(0, Math.min(1, silverMirrorProgress ?? (hasSilverMirror ? 1 : 0)));
  const tiltDeg = equipment.tilt_deg ?? 0;
  const isTilted = Math.abs(tiltDeg) > 0.5;
  const pressureAtm = equipment.internalPressure_atm ?? 1.0;
  const pressureColor = pressureAtm > 1.6 ? '#ef4444' : pressureAtm > 1.2 ? '#f59e0b' : '#38bdf8';

  const fillRatio = Math.min(1.0, Math.max(0, volume_ml / capacity_ml));
  const maxLiquidHeight = 112; // Max liquid height inside beaker
  const totalLiquidHeight = fillRatio * maxLiquidHeight;
  const liquidY = 138 - totalLiquidHeight;

  // Organic layer calculation if immiscible
  const organicRatio = hasPhaseSeparation && volume_ml > 0
    ? Math.min(0.5, organicLayerVolume_ml / volume_ml)
    : 0;
  const organicHeight = organicRatio * totalLiquidHeight;
  const aqueousHeight = totalLiquidHeight - organicHeight;
  const aqueousY = 138 - aqueousHeight;

  return (
    <svg
      viewBox="0 0 140 165"
      width={equipment.width}
      height={equipment.height}
      className="overflow-visible select-none drop-shadow-md"
    >
      <defs>
        {/* 3D Glass Cylindrical Gradient */}
        <linearGradient id={`beakerGlass-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="12%" stopColor="#f1f5f9" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#e2e8f0" stopOpacity="0.12" />
          <stop offset="88%" stopColor="#cbd5e1" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.75" />
        </linearGradient>

        {/* Liquid Shading (Depth & Volume) */}
        <linearGradient id={`beakerLiquidGrad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={liquidColorHex} stopOpacity="0.75" />
          <stop offset="65%" stopColor={liquidColorHex} stopOpacity="0.88" />
          <stop offset="100%" stopColor={liquidColorHex} stopOpacity="0.96" />
        </linearGradient>

        {/* Organic Upper Phase Layer */}
        <linearGradient id={`beakerOrganicGrad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={organicLayerColorHex} stopOpacity="0.8" />
          <stop offset="100%" stopColor={organicLayerColorHex} stopOpacity="0.9" />
        </linearGradient>

        {/* Inner Glass Clip Path */}
        <clipPath id={`beakerClip-${id}`}>
          <path d="M 22 22 L 22 136 Q 22 144 32 144 L 108 144 Q 118 144 118 136 L 118 22 Z" />
        </clipPath>

        {/* Thermal Bottom Radiant Glow Gradient */}
        <radialGradient id={`beakerThermalGlow-${id}`} cx="50%" cy="100%" r="60%">
          <stop offset="0%" stopColor={lickColor} stopOpacity="0.85" />
          <stop offset="50%" stopColor={lickColor} stopOpacity="0.38" />
          <stop offset="100%" stopColor={lickColor} stopOpacity="0" />
        </radialGradient>

        {/* Silver Mirror Coating Gradient */}
        <linearGradient id={`silverMirrorGrad-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.9" />
          <stop offset="25%" stopColor="#f8fafc" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#cbd5e1" stopOpacity="0.85" />
          <stop offset="75%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#64748b" stopOpacity="0.9" />
        </linearGradient>

      </defs>

      {/* Laboratory Tripod Stand with Wire Gauze (When supported over burner) */}
      {hasTripod && (
        <g className="select-none pointer-events-none">
          {/* Ceramic Center Wire Gauze */}
          <rect x="12" y="145" width="116" height="4" rx="1.5" fill="#475569" stroke="#334155" strokeWidth="1" />
          <ellipse cx="70" cy="147" rx="30" ry="2" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="0.8" />
          {/* Iron Tripod Ring & 3 Heavy Triangular Legs */}
          <line x1="16" y1="148" x2="2" y2="200" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
          <line x1="124" y1="148" x2="138" y2="200" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
          <line x1="70" y1="148" x2="70" y2="195" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* Thermal Flame Licking & Heating Glow when positioned over active burner / hot plate */}
      {isBeingHeated && (
        <g className="flame-flicker">
          {/* Bottom Radiant Glass Heat Glow */}
          <ellipse cx="70" cy="144" rx="52" ry="14" fill={`url(#beakerThermalGlow-${id})`} />
          {showOpenFlame && (
            <>
              {/* Left Flame Tongue licking beaker curve */}
              <path
                d="M 22 144 C 15 136, 14 122, 19 114 C 22 124, 25 134, 26 144 Z"
                fill={lickColor}
                fillOpacity="0.85"
              />
              <path
                d="M 22 144 C 17 138, 16 128, 20 120 C 22 127, 24 135, 25 144 Z"
                fill={lickCoreColor}
              />
              {/* Right Flame Tongue licking beaker curve */}
              <path
                d="M 118 144 C 125 136, 126 122, 121 114 C 118 124, 115 134, 114 144 Z"
                fill={lickColor}
                fillOpacity="0.85"
              />
              <path
                d="M 118 144 C 123 138, 124 128, 120 120 C 118 127, 116 135, 115 144 Z"
                fill={lickCoreColor}
              />
            </>
          )}
        </g>
      )}

      {/* Selection Glow Indicator */}
      {isSelected && (
        <rect
          x="12"
          y="12"
          width="116"
          height="140"
          rx="14"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeDasharray="6 4"
          className="animate-pulse"
        />
      )}

      {/* Bench Shadow Beneath Beaker */}
      <ellipse cx="70" cy="148" rx="50" ry="6" fill="#0f172a" fillOpacity="0.12" />

      {/* Liquid Contents Clipped to Glass Interior (Gravity-Compensated When Tilted!) */}
      <g clipPath={`url(#beakerClip-${id})`}>
        {totalLiquidHeight > 0 && (
          <g>
            <g transform={isTilted ? `rotate(${(-tiltDeg).toFixed(1)} 70 ${liquidY.toFixed(1)})` : undefined}>
              {/* Aqueous Phase Body */}
              <rect
                x={isTilted ? -120 : 20}
                y={aqueousY}
                width={isTilted ? 380 : 100}
                height={aqueousHeight + (isTilted ? 180 : 10)}
                fill={`url(#beakerLiquidGrad-${id})`}
                fillOpacity={liquidOpacity}
              />

              {/* Aqueous Meniscus */}
              {!isTilted ? (
                <>
                  <ellipse
                    cx="70"
                    cy={aqueousY}
                    rx="48"
                    ry="4.5"
                    fill={liquidColorHex}
                    fillOpacity={Math.min(0.95, liquidOpacity * 1.05)}
                  />
                  <path
                    d={`M 22 ${aqueousY} Q 70 ${aqueousY + 3.5} 118 ${aqueousY}`}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                    strokeOpacity="0.65"
                  />
                </>
              ) : (
                <line
                  x1="-120"
                  y1={aqueousY}
                  x2="260"
                  y2={aqueousY}
                  stroke="#ffffff"
                  strokeWidth="1.8"
                  strokeOpacity="0.7"
                />
              )}

              {/* Immiscible Organic Layer (if ester/oil present) */}
              {hasPhaseSeparation && organicHeight > 0 && (
                <g>
                  <rect
                    x={isTilted ? -120 : 20}
                    y={liquidY}
                    width={isTilted ? 380 : 100}
                    height={organicHeight + 2}
                    fill={`url(#beakerOrganicGrad-${id})`}
                  />
                  {!isTilted && (
                    <>
                      <ellipse
                        cx="70"
                        cy={liquidY}
                        rx="48"
                        ry="4.5"
                        fill="#ffffff"
                        fillOpacity="0.4"
                      />
                      <path
                        d={`M 22 ${liquidY} Q 70 ${liquidY + 3.5} 118 ${liquidY}`}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        strokeOpacity="0.75"
                      />
                      <path
                        d={`M 22 ${liquidY + organicHeight} Q 70 ${liquidY + organicHeight + 2.5} 118 ${liquidY + organicHeight}`}
                        fill="none"
                        stroke="#94a3b8"
                        strokeWidth="1"
                        strokeOpacity="0.5"
                        strokeDasharray="2 1"
                      />
                    </>
                  )}
                </g>
              )}
            </g>

            {/* Specular Silver Mirror Metallic Coating (Tollens test) */}
            {(hasSilverMirror || mirrorOpacity > 0.04) && (
              <path
                d="M 22 35 L 22 136 Q 22 144 32 144 L 108 144 Q 118 144 118 136 L 118 35 L 113 35 L 113 133 Q 113 139 105 139 L 35 139 Q 27 139 27 133 L 27 35 Z"
                fill={`url(#silverMirrorGrad-${id})`}
                fillOpacity={mirrorOpacity}
                className="drop-shadow-sm transition-opacity duration-300"
              />
            )}

            {/* Magnetic Stirring Vortex & Flea */}
            {equipment.isStirred && (
              <g>
                <ellipse
                  cx="70"
                  cy={liquidY + 2}
                  rx="14"
                  ry="4"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeOpacity="0.8"
                />
                <g className="animate-spin" style={{ transformOrigin: '70px 140px', animationDuration: '0.35s' }}>
                  <rect
                    x="56"
                    y="138"
                    width="28"
                    height="5"
                    rx="2.5"
                    fill="#ffffff"
                    stroke="#64748b"
                    strokeWidth="1"
                    className="drop-shadow-xs"
                  />
                  <rect x="68" y="138" width="4" height="5" fill="#94a3b8" />
                </g>
              </g>
            )}
          </g>
        )}
      </g>

      {/* Beaker Glass Base (Thick Pyrex Bottom) */}
      <path
        d="M 22 136 L 22 143 Q 22 145 32 145 L 108 145 Q 118 145 118 143 L 118 136 Z"
        fill="#cbd5e1"
        fillOpacity="0.4"
        stroke="#64748b"
        strokeWidth="1.5"
      />

      {/* Main Beaker Glass Walls */}
      <VesselPhysicsOverlay
        equipment={equipment}
        innerX={22}
        innerY={22}
        innerWidth={96}
        innerHeight={122}
        liquidSurfaceY={liquidY}
        liquidHeight={totalLiquidHeight}
        clipPathId={`beakerClip-${id}`}
      />
      {equipment.isSealed && (
        <g className={pressureAtm > 1.6 ? 'animate-pulse' : ''}>
          <polygon points="19,15 121,15 116,26 24,26" fill="#44403c" stroke="#1c1917" strokeWidth="1.5" />
          <line x1="25" y1="18" x2="115" y2="18" stroke="#a8a29e" strokeWidth="1.2" opacity="0.6" />
          <rect x="44" y="2" width="52" height="11" rx="4" fill="#0f172a" fillOpacity="0.88" stroke={pressureColor} strokeWidth="0.9" />
          <text x="70" y="10" textAnchor="middle" fontSize="7.2" fontWeight="bold" fill={pressureColor} fontFamily="monospace">
            {pressureAtm.toFixed(2)} atm
          </text>
        </g>
      )}
      {equipment.isShattered ? (
        <g>
          {/* Jagged shattered beaker silhouette & spiderweb fracture lines */}
          <path
            d="M 22 72 L 32 58 L 46 78 L 62 52 L 80 80 L 98 60 L 118 74 L 118 136 Q 118 144 108 144 L 32 144 Q 22 144 22 136 Z"
            fill={`url(#beakerGlass-${id})`}
            stroke="#64748b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M 46 78 L 58 112 L 34 138 M 62 52 L 70 102 L 106 136 M 80 80 L 92 108"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <polygon points="10,148 22,140 28,150" fill="#cbd5e1" fillOpacity="0.75" stroke="#64748b" strokeWidth="0.9" />
          <polygon points="116,149 128,141 134,151" fill="#e2e8f0" fillOpacity="0.75" stroke="#64748b" strokeWidth="0.9" />
        </g>
      ) : (
        <path
          d="M 16 18 L 22 22 L 22 136 Q 22 144 32 144 L 108 144 Q 118 144 118 136 L 118 22 L 122 18"
          fill={`url(#beakerGlass-${id})`}
          stroke="#475569"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Pouring Spout Detail */}
      <path
        d="M 14 18 Q 20 20 24 19"
        stroke="#475569"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M 116 19 Q 120 20 124 18"
        stroke="#475569"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Beaker Rim Highlight */}
      <path
        d="M 24 22 L 116 22"
        stroke="#ffffff"
        strokeWidth="2"
        strokeOpacity="0.8"
        strokeLinecap="round"
      />

      {/* Frosted Marking Area Window */}
      <rect
        x="62"
        y="60"
        width="28"
        height="22"
        rx="2"
        fill="#ffffff"
        fillOpacity="0.35"
        stroke="#cbd5e1"
        strokeWidth="0.8"
      />
      <text
        x="76"
        y="72"
        fontSize="6"
        fill="#64748b"
        fontFamily="sans-serif"
        fontWeight="bold"
        textAnchor="middle"
      >
        PYREX
      </text>
      <text
        x="76"
        y="79"
        fontSize="5"
        fill="#64748b"
        fontFamily="sans-serif"
        textAnchor="middle"
      >
        250 mL
      </text>

      {/* Laser-Etched Graduations (50, 100, 150, 200 mL) */}
      <g stroke="#475569" fontFamily="monospace" fontSize="8" fontWeight="bold">
        {/* 50 mL */}
        <line x1="22" y1="116" x2="38" y2="116" strokeWidth="1.5" />
        <text x="42" y="119" fill="#475569">50</text>

        {/* 100 mL */}
        <line x1="22" y1="92" x2="44" y2="92" strokeWidth="2" />
        <text x="48" y="95" fill="#334155">100</text>

        {/* 150 mL */}
        <line x1="22" y1="68" x2="38" y2="68" strokeWidth="1.5" />
        <text x="42" y="71" fill="#475569">150</text>

        {/* 200 mL */}
        <line x1="22" y1="44" x2="44" y2="44" strokeWidth="2" />
        <text x="48" y="47" fill="#334155">200</text>
      </g>

      {/* Primary Specular Light Glint Streak (Right Wall) */}
      <path
        d="M 112 28 L 112 132"
        stroke="#ffffff"
        strokeWidth="3.5"
        strokeOpacity="0.85"
        strokeLinecap="round"
      />
      <path
        d="M 114 36 L 114 124"
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeOpacity="0.95"
        strokeLinecap="round"
      />

      {/* Secondary Rim Glint Streak (Left Wall) */}
      <path
        d="M 25 32 L 25 130"
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeOpacity="0.5"
        strokeLinecap="round"
      />

    </svg>
  );
};
