import React from 'react';
import { EquipmentState } from '../../types/equipment';
import { VesselPhysicsOverlay } from '../vfx/VesselPhysicsOverlay';

interface FlaskSvgProps {
  equipment: EquipmentState;
  isSelected?: boolean;
}

export const FlaskSvg: React.FC<FlaskSvgProps> = ({ equipment, isSelected }) => {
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
  // In conical flask, height increases as roughly fillRatio^0.7 for realistic liquid level
  const totalLiquidHeight = fillRatio > 0 ? Math.pow(fillRatio, 0.7) * 98 : 0;
  const liquidY = 162 - totalLiquidHeight;

  // Width of conical profile at liquid level Y
  // At y = 162 (base): half-width = 54
  // At y = 64 (neck): half-width = 14
  const t = Math.max(0, Math.min(1, (162 - liquidY) / 98));
  const halfWidthAtMeniscus = 54 - t * 40;

  // Organic layer
  const organicRatio = hasPhaseSeparation && volume_ml > 0
    ? Math.min(0.5, organicLayerVolume_ml / volume_ml)
    : 0;
  const organicHeight = organicRatio * totalLiquidHeight;
  const aqueousHeight = totalLiquidHeight - organicHeight;
  const aqueousY = 162 - aqueousHeight;
  const tAqueous = Math.max(0, Math.min(1, (162 - aqueousY) / 98));
  const halfWidthAtAqueous = 54 - tAqueous * 40;

  return (
    <svg
      viewBox="0 0 150 185"
      width={equipment.width}
      height={equipment.height}
      className="overflow-visible select-none drop-shadow-md"
    >
      <defs>
        {/* 3D Glass Conical Shading */}
        <linearGradient id={`flaskGlass-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="14%" stopColor="#f1f5f9" stopOpacity="0.32" />
          <stop offset="50%" stopColor="#e2e8f0" stopOpacity="0.12" />
          <stop offset="86%" stopColor="#cbd5e1" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.75" />
        </linearGradient>

        <linearGradient id={`flaskLiquidGrad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={liquidColorHex} stopOpacity="0.75" />
          <stop offset="60%" stopColor={liquidColorHex} stopOpacity="0.88" />
          <stop offset="100%" stopColor={liquidColorHex} stopOpacity="0.96" />
        </linearGradient>

        <linearGradient id={`flaskOrganicGrad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={organicLayerColorHex} stopOpacity="0.8" />
          <stop offset="100%" stopColor={organicLayerColorHex} stopOpacity="0.92" />
        </linearGradient>

        {/* Clip Path to Inside Profile of Erlenmeyer Flask */}
        <clipPath id={`flaskClip-${id}`}>
          <path d="M 61 24 L 61 64 L 18 156 Q 16 164 26 164 L 124 164 Q 134 164 132 156 L 89 64 L 89 24 Z" />
        </clipPath>

        {/* Thermal Bottom Radiant Glow */}
        <radialGradient id={`flaskThermalGlow-${id}`} cx="50%" cy="100%" r="60%">
          <stop offset="0%" stopColor={lickColor} stopOpacity="0.85" />
          <stop offset="50%" stopColor={lickColor} stopOpacity="0.38" />
          <stop offset="100%" stopColor={lickColor} stopOpacity="0" />
        </radialGradient>

        {/* Silver Mirror Coating Gradient */}
        <linearGradient id={`flaskSilverMirror-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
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
          <rect x="16" y="165" width="118" height="4" rx="1.5" fill="#475569" stroke="#334155" strokeWidth="1" />
          <ellipse cx="75" cy="167" rx="32" ry="2.2" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="0.8" />
          <line x1="20" y1="168" x2="6" y2="220" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
          <line x1="130" y1="168" x2="144" y2="220" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
          <line x1="75" y1="168" x2="75" y2="215" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* Thermal Flame Licking & Heating Glow when positioned over active burner / hot plate */}
      {isBeingHeated && (
        <g className="flame-flicker">
          <ellipse cx="75" cy="164" rx="55" ry="14" fill={`url(#flaskThermalGlow-${id})`} />
          {showOpenFlame && (
            <>
              {/* Flame tongues licking conical slope */}
              <path d="M 22 164 C 15 155, 16 140, 24 132 C 26 142, 28 154, 28 164 Z" fill={lickColor} fillOpacity="0.85" />
              <path d="M 22 164 C 17 156, 18 145, 23 138 C 25 145, 27 154, 27 164 Z" fill={lickCoreColor} />
              <path d="M 128 164 C 135 155, 134 140, 126 132 C 124 142, 122 154, 122 164 Z" fill={lickColor} fillOpacity="0.85" />
              <path d="M 128 164 C 133 156, 132 145, 127 138 C 125 145, 123 154, 123 164 Z" fill={lickCoreColor} />
            </>
          )}
        </g>
      )}

      {/* Selection Glow */}
      {isSelected && (
        <path
          d="M 57 18 L 57 62 L 12 158 Q 10 172 26 172 L 124 172 Q 140 172 138 158 L 93 62 L 93 18 Z"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeDasharray="6 4"
          className="animate-pulse"
        />
      )}

      {/* Tabletop Contact Shadow */}
      <ellipse cx="75" cy="168" rx="55" ry="6" fill="#0f172a" fillOpacity="0.14" />

      {/* Clipped Liquid Contents (Gravity-Compensated When Tilted!) */}
      <g clipPath={`url(#flaskClip-${id})`}>
        {totalLiquidHeight > 0 && (
          <g>
            <g transform={isTilted ? `rotate(${(-tiltDeg).toFixed(1)} 75 ${liquidY.toFixed(1)})` : undefined}>
              {/* Aqueous Liquid Body */}
              <rect
                x={isTilted ? -120 : 10}
                y={aqueousY}
                width={isTilted ? 390 : 130}
                height={aqueousHeight + (isTilted ? 200 : 15)}
                fill={`url(#flaskLiquidGrad-${id})`}
                fillOpacity={liquidOpacity}
              />

              {/* Aqueous Meniscus Ellipse */}
              {!isTilted ? (
                <>
                  <ellipse
                    cx="75"
                    cy={aqueousY}
                    rx={halfWidthAtAqueous}
                    ry="4.5"
                    fill={liquidColorHex}
                    fillOpacity={Math.min(0.95, liquidOpacity * 1.05)}
                  />
                  <path
                    d={`M ${75 - halfWidthAtAqueous} ${aqueousY} Q 75 ${aqueousY + 3.5} ${75 + halfWidthAtAqueous} ${aqueousY}`}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                    strokeOpacity="0.65"
                  />
                </>
              ) : (
                <line x1="-120" y1={aqueousY} x2="270" y2={aqueousY} stroke="#ffffff" strokeWidth="1.8" strokeOpacity="0.7" />
              )}

              {/* Immiscible Organic Layer (Ester / Oil) */}
              {hasPhaseSeparation && organicHeight > 0 && (
                <g>
                  <rect
                    x={isTilted ? -120 : 10}
                    y={liquidY}
                    width={isTilted ? 390 : 130}
                    height={organicHeight + 2}
                    fill={`url(#flaskOrganicGrad-${id})`}
                  />
                  {!isTilted && (
                    <>
                      <ellipse
                        cx="75"
                        cy={liquidY}
                        rx={halfWidthAtMeniscus}
                        ry="4"
                        fill="#ffffff"
                        fillOpacity="0.45"
                      />
                      <path
                        d={`M ${75 - halfWidthAtMeniscus} ${liquidY} Q 75 ${liquidY + 3} ${75 + halfWidthAtMeniscus} ${liquidY}`}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        strokeOpacity="0.8"
                      />
                    </>
                  )}
                </g>
              )}
            </g>

            {/* Specular Silver Mirror Coating (Tollens test) */}
            {(hasSilverMirror || mirrorOpacity > 0.04) && (
              <path
                d="M 61 40 L 61 64 L 18 156 Q 16 164 26 164 L 124 164 Q 134 164 132 156 L 89 64 L 89 40 L 84 40 L 84 62 L 125 154 Q 127 159 120 159 L 30 159 Q 23 159 25 154 L 66 62 L 66 40 Z"
                fill={`url(#flaskSilverMirror-${id})`}
                fillOpacity={mirrorOpacity}
                className="drop-shadow-xs transition-opacity duration-300"
              />
            )}

            {/* Magnetic Stirring Vortex & Flea */}
            {equipment.isStirred && (
              <g>
                <ellipse
                  cx="75"
                  cy={liquidY + 2}
                  rx="14"
                  ry="4"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeOpacity="0.8"
                />
                <g className="animate-spin" style={{ transformOrigin: '75px 158px', animationDuration: '0.35s' }}>
                  <rect
                    x="62"
                    y="156"
                    width="26"
                    height="5"
                    rx="2.5"
                    fill="#ffffff"
                    stroke="#64748b"
                    strokeWidth="1"
                    className="drop-shadow-xs"
                  />
                  <rect x="73" y="156" width="4" height="5" fill="#94a3b8" />
                </g>
              </g>
            )}
          </g>
        )}
      </g>

      {/* Flask Glass Body */}
      <VesselPhysicsOverlay
        equipment={equipment}
        innerX={18}
        innerY={24}
        innerWidth={114}
        innerHeight={140}
        liquidSurfaceY={liquidY}
        liquidHeight={totalLiquidHeight}
        clipPathId={`flaskClip-${id}`}
      />
      {equipment.isSealed && (
        <g className={pressureAtm > 1.6 ? 'animate-pulse' : ''}>
          <polygon points="58,12 92,12 88,26 62,26" fill="#44403c" stroke="#1c1917" strokeWidth="1.5" />
          <line x1="62" y1="15" x2="88" y2="15" stroke="#a8a29e" strokeWidth="1.2" opacity="0.6" />
          <rect x="49" y="-2" width="52" height="11" rx="4" fill="#0f172a" fillOpacity="0.88" stroke={pressureColor} strokeWidth="0.9" />
          <text x="75" y="6" textAnchor="middle" fontSize="7.2" fontWeight="bold" fill={pressureColor} fontFamily="monospace">
            {pressureAtm.toFixed(2)} atm
          </text>
        </g>
      )}
      {equipment.isShattered ? (
        <g>
          <path
            d="M 42 108 L 56 92 L 70 112 L 88 88 L 106 106 L 132 156 Q 134 164 124 164 L 26 164 Q 16 164 18 156 Z"
            fill={`url(#flaskGlass-${id})`}
            stroke="#64748b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M 56 92 L 66 134 L 40 160 M 88 88 L 80 132 L 114 158"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <polygon points="8,168 20,160 28,170" fill="#cbd5e1" fillOpacity="0.75" stroke="#64748b" strokeWidth="0.9" />
          <polygon points="124,169 138,161 144,171" fill="#e2e8f0" fillOpacity="0.75" stroke="#64748b" strokeWidth="0.9" />
        </g>
      ) : (
        <path
          d="M 61 24 L 61 64 L 18 156 Q 16 164 26 164 L 124 164 Q 134 164 132 156 L 89 64 L 89 24"
          fill={`url(#flaskGlass-${id})`}
          stroke="#475569"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Flanged Neck Lip with 3D Elliptical Rim */}
      <ellipse
        cx="75"
        cy="24"
        rx="15"
        ry="4.5"
        fill="#f8fafc"
        stroke="#475569"
        strokeWidth="2.5"
      />
      <ellipse
        cx="75"
        cy="24"
        rx="11"
        ry="3"
        fill="#e2e8f0"
        stroke="#cbd5e1"
        strokeWidth="1"
      />

      {/* Frosted Inscription Patch */}
      <polygon
        points="65,92 85,92 88,110 62,110"
        fill="#ffffff"
        fillOpacity="0.35"
        stroke="#cbd5e1"
        strokeWidth="0.8"
      />
      <text
        x="75"
        y="102"
        fontSize="5.5"
        fill="#64748b"
        fontFamily="sans-serif"
        fontWeight="bold"
        textAnchor="middle"
      >
        ERLEN
      </text>
      <text
        x="75"
        y="108"
        fontSize="5"
        fill="#64748b"
        fontFamily="sans-serif"
        textAnchor="middle"
      >
        250 mL
      </text>

      {/* Graduations on Conical Side */}
      <g stroke="#475569" fontFamily="monospace" fontSize="7.5" fontWeight="bold">
        {/* 50 mL */}
        <line x1="30" y1="145" x2="44" y2="145" strokeWidth="1.5" />
        <text x="47" y="148" fill="#475569">50</text>

        {/* 100 mL */}
        <line x1="39" y1="125" x2="55" y2="125" strokeWidth="2" />
        <text x="58" y="128" fill="#334155">100</text>

        {/* 150 mL */}
        <line x1="48" y1="105" x2="62" y2="105" strokeWidth="1.5" />
        <text x="65" y="108" fill="#475569">150</text>

        {/* 200 mL */}
        <line x1="56" y1="85" x2="70" y2="85" strokeWidth="2" />
        <text x="73" y="88" fill="#334155">200</text>
      </g>

      {/* Specular Light Reflection Streaks */}
      <path
        d="M 87 28 L 87 64 L 124 154"
        stroke="#ffffff"
        strokeWidth="3"
        strokeOpacity="0.8"
        strokeLinecap="round"
      />
      <path
        d="M 63 30 L 63 64 L 26 154"
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />

    </svg>
  );
};
