import React from 'react';
import { ActiveExternalPour2D, EquipmentState } from '../../types/equipment';
import { findChemicalById } from '../../data/chemicals';
import {
  getMouthContactBench,
  getVesselLiquidSurfaceYBench,
} from '../../engine/vesselGeometry2D';

interface PouringBottle2DProps {
  dose: ActiveExternalPour2D;
  targetEq: EquipmentState;
}

const AMBER_GLASS_FORMULAS = new Set([
  'AGNO3',
  'HNO3',
  'KMNO4',
  'H2O2',
  'BR2',
  'I2',
  'K2CR2O7',
  'CL2',
  'KI',
]);

/**
 * Animated 2D Reagent Bottle / Pasteur Dropper / Stainless Spatula overlay.
 *
 * Uses EXACT tip-pinned local `(0, 0)` geometry anchored directly to `getMouthContactBench(targetEq)`
 * and `getVesselLiquidSurfaceYBench(targetEq)`, so tilting by any angle keeps the bottle lip,
 * dropper tip, or spatula blade locked pixel-accurately onto the stream origin!
 */
export const PouringBottle2D: React.FC<PouringBottle2DProps> = ({ dose, targetEq }) => {
  const approach = Math.max(0, Math.min(1, dose.approachProgress));
  const frac = Math.max(0, Math.min(1, dose.deliveredFraction));
  const easeOut = 1 - Math.pow(1 - approach, 3);
  // Smooth ease-back at the very end (frac > 0.92)
  const retract = frac > 0.92 ? (frac - 0.92) / 0.08 : 0;

  const mouthPt = getMouthContactBench(targetEq, dose.contactXNorm);
  const mouthX = mouthPt.x;
  const mouthY = mouthPt.y;
  const hitY = Math.max(mouthY + 12, getVesselLiquidSurfaceYBench(targetEq));

  const isFlowing = approach >= 0.85 && frac < 0.96;
  const phase = frac * 18;
  const safeId = dose.id.replace(/[^a-zA-Z0-9_-]/g, '');

  // ── 1. SPATULA MODE: Tip pinned at local (0, 0), positioned directly over target mouth ──
  if (dose.deliveryMode === 'spatula') {
    const tipX = mouthX + (1 - easeOut) * 28 + retract * 18;
    const tipY = mouthY - 16 - (1 - easeOut) * 22 - retract * 14;
    const tiltDeg = -8 - easeOut * (28 + frac * 18) * (1 - retract * 0.7);
    const remMoundScale = Math.max(0, 1 - frac * 1.08);
    const solidColor = dose.colorHex || '#cbd5e1';

    return (
      <g style={{ pointerEvents: 'none' }}>
        {/* Falling faceted solid grains / crystals right off spatula blade tip (tipX, tipY) */}
        {isFlowing &&
          Array.from({ length: 14 }).map((_, idx) => {
            const pT = (frac * 4.8 + idx / 14) % 1;
            const py = tipY + 2 + pT * pT * Math.max(22, hitY - tipY);
            const px = tipX - pT * 5 + Math.sin(idx * 2.3 + pT * 4) * (2.5 + pT * 4.5);
            const size = 2.0 + (idx % 3) * 0.85;
            return (
              <rect
                key={idx}
                x={px - size * 0.5}
                y={py - size * 0.5}
                width={size}
                height={size}
                rx={idx % 2 === 0 ? 0.4 : 1.3}
                transform={`rotate(${idx * 37 + pT * 210} ${px} ${py})`}
                fill={solidColor}
                stroke="#475569"
                strokeWidth="0.45"
                opacity={1 - pT * 0.3}
              />
            );
          })}

        {/* Stainless Steel Spatula with scoop tip anchored at EXACT local (0, 0) */}
        <g transform={`translate(${tipX.toFixed(1)}, ${tipY.toFixed(1)}) rotate(${tiltDeg.toFixed(1)})`}>
          {/* Chamfered stainless steel scoop blade extending right from (0,0) */}
          <path
            d="M 0 0 Q 2 -4 9 -4.5 L 36 -2.6 L 36 2.2 L 9 3.6 Q 2 3.2 0 0 Z"
            fill="#e2e8f0"
            stroke="#475569"
            strokeWidth="1.05"
          />
          <line x1="5" y1="-2.2" x2="32" y2="-1.2" stroke="#ffffff" strokeWidth="0.9" opacity="0.8" />
          {/* Ergonomic handle */}
          <rect x="34" y="-4" width="52" height="8" rx="4" fill="#334155" stroke="#0f172a" strokeWidth="1" />
          <line x1="38" y1="-1.8" x2="80" y2="-1.8" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
          {/* Shrinking solid chemical heap resting inside scoop */}
          {remMoundScale > 0.05 && (
            <path
              d={`M ${3} ${-2.5} Q ${11} ${-2.5 - 8.5 * remMoundScale} ${20 * Math.max(0.45, remMoundScale)} ${-2.2} Z`}
              fill={solidColor}
              stroke="#475569"
              strokeWidth="0.6"
            />
          )}
        </g>
      </g>
    );
  }

  // ── 2. DROPPER MODE: Capillary nozzle tip pinned at local (0, 0) straight above mouthX ──
  if (dose.deliveryMode === 'dropper') {
    const tipX = mouthX + (1 - easeOut) * 20;
    const tipY = mouthY - 14 - (1 - easeOut) * 24 - retract * 16;
    const tiltDeg = -4 - (1 - easeOut) * 14;
    const squeezePulse = isFlowing ? 0.84 + 0.14 * Math.sin(phase * 1.8) : 1;
    const dropColor = dose.colorHex && dose.colorHex !== '#f8fafc' ? dose.colorHex : '#38bdf8';
    const pendantR = isFlowing ? 1.4 + 1.5 * ((phase * 0.65) % 1) : 0;

    return (
      <g style={{ pointerEvents: 'none' }}>
        {/* Gravity-accelerated falling droplets directly from tip (tipX, tipY) to hitY */}
        {isFlowing &&
          [0, 0.33, 0.66].map((offset, idx) => {
            const pT = (frac * 3.8 + offset) % 1;
            const py = tipY + 2 + pT * pT * Math.max(16, hitY - tipY - 2);
            const stretch = 1 + pT * 0.35;
            return (
              <path
                key={idx}
                d={`M ${tipX} ${py - 3.8 * stretch} Q ${tipX + 3.0} ${py + 1.4} ${tipX} ${py + 3.6} Q ${tipX - 3.0} ${py + 1.4} ${tipX} ${py - 3.8 * stretch} Z`}
                fill={dropColor}
                stroke="rgba(255,255,255,0.72)"
                strokeWidth="0.55"
              />
            );
          })}

        {isFlowing && (
          <ellipse
            cx={tipX}
            cy={hitY}
            rx={5 + ((phase * 3.5) % 11)}
            ry={1.5 + ((phase * 1.1) % 3)}
            fill="none"
            stroke={dropColor}
            strokeWidth="1.2"
            opacity={Math.max(0.1, 0.8 - ((phase % 3) / 3) * 0.6)}
          />
        )}

        {/* Pasteur Glass Dropper anchored with tapered nozzle tip at EXACT local (0, 0) */}
        <g transform={`translate(${tipX.toFixed(1)}, ${tipY.toFixed(1)}) rotate(${tiltDeg.toFixed(1)})`}>
          {/* Pendant drop clinging to tip */}
          {pendantR > 0.5 && (
            <ellipse cx="0" cy={pendantR * 0.9} rx={pendantR * 0.85} ry={pendantR * 1.1} fill={dropColor} opacity="0.92" />
          )}
          {/* Inner reagent column */}
          <path
            d={`M -1.5 -3 L -4.2 ${-14 - 16 * Math.max(0.12, 1 - frac * 0.8)} L 4.2 ${-14 - 16 * Math.max(0.12, 1 - frac * 0.8)} L 1.5 -3 Z`}
            fill={dropColor}
            opacity="0.82"
          />
          {/* Borosilicate glass pipette barrel */}
          <path
            d="M -1.4 0 L -4.8 -14 L -5.4 -36 L 5.4 -36 L 4.8 -14 L 1.4 0 Z"
            fill="rgba(241, 245, 249, 0.55)"
            stroke="#475569"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          {/* Glass specular highlight */}
          <line x1="-2.8" y1="-34" x2="-2.2" y2="-13" stroke="#ffffff" strokeWidth="1.2" opacity="0.8" strokeLinecap="round" />
          {/* Graduated marks */}
          <line x1="1.2" y1="-20" x2="4.2" y2="-20" stroke="#64748b" strokeWidth="0.7" />
          <line x1="1.2" y1="-26" x2="4.2" y2="-26" stroke="#64748b" strokeWidth="0.7" />
          <line x1="1.2" y1="-32" x2="4.2" y2="-32" stroke="#64748b" strokeWidth="0.7" />
          {/* Squeezing red rubber bulb */}
          <path
            d={`M -6 -36 L 6 -36 C ${8.5 * squeezePulse} -42, ${8 * squeezePulse} -58, 0 -61 C ${-8 * squeezePulse} -58, ${-8.5 * squeezePulse} -42, -6 -36 Z`}
            fill="#e11d48"
            stroke="#9f1239"
            strokeWidth="1.1"
          />
          <ellipse cx={-2.5 * squeezePulse} cy="-48" rx="1.6" ry="5" fill="#fda4af" opacity="0.55" />
        </g>
      </g>
    );
  }

  // ── 3. REAGENT BOTTLE MODE: Left pouring lip pinned at EXACT local (0, 0) ──
  // Bottle approaches from the right of target mouth and tilts counter-clockwise so lip at (0,0) pours right into mouthX!
  const lipX = mouthX + 6 + (1 - easeOut) * 32 + retract * 20;
  const lipY = mouthY - 22 - (1 - easeOut) * 20 - retract * 14;
  // Smooth tilt: -14° approach -> -108° pouring -> steeper as bottle drains (-118°) -> retract
  const tiltDeg = (-14 - easeOut * (94 + frac * 12)) * (1 - retract * 0.65);
  const remainingFluidFrac = Math.max(0.14, 1 - frac * 0.8);
  const streamColor = dose.colorHex && dose.colorHex !== '#f8fafc' ? dose.colorHex : '#93c5fd';
  const isAmberBottle = AMBER_GLASS_FORMULAS.has(dose.formula.toUpperCase());
  const bottleGlassFill = isAmberBottle ? 'rgba(146, 64, 14, 0.72)' : 'rgba(241, 245, 249, 0.68)';
  const bottleStroke = isAmberBottle ? '#78350f' : '#475569';
  const clipId = `ext-bottle-clip-${safeId}`;

  // True downward gravity parabola from exact lip (lipX, lipY) down to (mouthX, hitY)
  const ctrlX = lipX + (mouthX - lipX) * 0.68;
  const ctrlY = lipY + (hitY - lipY) * 0.24;
  const streamTopW = Math.max(2.6, 5.0 - frac * 1.3);

  return (
    <g style={{ pointerEvents: 'none' }}>
      <defs>
        <clipPath id={clipId}>
          {/* Inner bottle cavity in local lip-pinned coords (neck center x=+7, body x=[-9..+23], y=[17..73]) */}
          <path d="M 1.5 2 L 12.5 2 L 13.5 16 Q 22 20 22 27 L 22 68 Q 22 73 17 73 L -3 73 Q -8 73 -8 68 L -8 27 Q -8 20 0.5 16 Z" />
        </clipPath>
      </defs>

      {/* True Gravity-Accelerated Pouring Liquid Stream starting EXACTLY at lip (lipX, lipY) */}
      {isFlowing && (
        <g>
          <path
            d={`M ${lipX} ${lipY} Q ${ctrlX} ${ctrlY} ${mouthX} ${hitY}`}
            fill="none"
            stroke={streamColor}
            strokeWidth={streamTopW}
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d={`M ${lipX - 0.6} ${lipY} Q ${ctrlX - 0.6} ${ctrlY} ${mouthX - 0.5} ${hitY}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeDasharray="9 6"
            strokeDashoffset={-phase * 15}
            opacity="0.74"
          />
          <circle cx={lipX} cy={lipY} r={streamTopW * 0.52} fill={streamColor} opacity="0.9" />
          {/* Impact ripples & crown droplets at live liquid surface hitY */}
          <ellipse
            cx={mouthX}
            cy={hitY}
            rx={6 + ((phase * 4) % 13)}
            ry={1.9 + ((phase * 1.1) % 3)}
            fill="none"
            stroke={streamColor}
            strokeWidth="1.4"
            opacity="0.78"
          />
          <ellipse cx={mouthX} cy={hitY} rx="5.5" ry="1.8" fill={streamColor} opacity="0.52" />
          {[-1, 1].map(dir => {
            const pT = (phase * 0.72 + (dir > 0 ? 0.45 : 0)) % 1;
            const dx = mouthX + dir * (3.5 + pT * 10);
            const dy = hitY - Math.sin(pT * Math.PI) * 9.5;
            return (
              <circle
                key={dir}
                cx={dx}
                cy={dy}
                r={1.65 * (1 - pT * 0.45)}
                fill={streamColor}
                opacity={0.85 * (1 - pT)}
              />
            );
          })}
        </g>
      )}

      {/* Reagent Bottle anchored with left pouring rim at EXACT local (0, 0) — 60 FPS smooth transform */}
      <g
        style={{
          transform: `translate(${lipX.toFixed(1)}px, ${lipY.toFixed(1)}px) rotate(${tiltDeg.toFixed(1)}deg)`,
          transition: 'transform 75ms linear',
          willChange: 'transform',
        }}
      >
        {/* Gravity-horizontal inner reagent liquid (counter-rotated by -tiltDeg around bottle center (7, 45)) */}
        <g clipPath={`url(#${clipId})`}>
          <g transform={`rotate(${(-tiltDeg).toFixed(1)} 7 45)`}>
            <rect
              x="-60"
              y={78 - remainingFluidFrac * 74}
              width="140"
              height="110"
              fill={streamColor}
              opacity={isAmberBottle ? '0.62' : '0.84'}
            />
            <line
              x1="-60"
              y1={78 - remainingFluidFrac * 74}
              x2="80"
              y2={78 - remainingFluidFrac * 74}
              stroke="#ffffff"
              strokeWidth="1.4"
              opacity="0.65"
            />
          </g>
        </g>

        {/* Outer glass bottle silhouette (left rim sits precisely at (0, 0)) */}
        <path
          d="M 0 0 L 14 0 L 14 4 L 13 4 L 14 16 Q 24 20 24 27 L 24 69 Q 24 75 18 75 L -4 75 Q -10 75 -10 69 L -10 27 Q -10 20 0 16 L 1 4 L 0 4 Z"
          fill={bottleGlassFill}
          stroke={bottleStroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Rolled glass lip flange */}
        <rect x="-1.5" y="-2" width="17" height="4" rx="2" fill={isAmberBottle ? '#92400e' : '#64748b'} />
        {/* Borosilicate vertical specular sheen */}
        <path d="M -6.5 27 L -6.5 67" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity={isAmberBottle ? '0.32' : '0.72'} />
        <path d="M 19.5 29 L 19.5 65" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" opacity="0.32" />

        {/* Authentic laboratory reagent label */}
        <rect x="-7" y="32" width="28" height="24" rx="2.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.9" />
        <rect x="-7" y="32" width="28" height="4.2" rx="1" fill={isAmberBottle ? '#d97706' : '#0284c7'} />
        <text
          x="7"
          y="47"
          textAnchor="middle"
          fontSize="7.5"
          fontWeight="800"
          fill="#0f172a"
          fontFamily="monospace"
        >
          {dose.formula.slice(0, 7)}
        </text>
        <text
          x="7"
          y="53.5"
          textAnchor="middle"
          fontSize="4.6"
          fontWeight="700"
          fill="#64748b"
        >
          {isAmberBottle ? 'AMBER AR' : 'REAGENT'}
        </text>
      </g>
    </g>
  );
};

interface ChemicalGhostCursorProps {
  chemicalId: string;
  clientX: number;
  clientY: number;
  hoveredVesselName?: string;
}

/**
 * Floating reagent bottle / dropper / spatula preview badge following pointer drags.
 */
export const ChemicalGhostCursor: React.FC<ChemicalGhostCursorProps> = ({
  chemicalId,
  clientX,
  clientY,
  hoveredVesselName,
}) => {
  const chem = findChemicalById(chemicalId);
  if (!chem) return null;
  const isSolid = chem.phase_STP === 'solid';
  const isDropper =
    !isSolid &&
    (chem.category === 'indicator' || chem.formula.toUpperCase().includes('PHENOL'));

  return (
    <div
      className="fixed z-[120] pointer-events-none select-none flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-sky-300 shadow-lg backdrop-blur-md"
      style={{
        left: clientX + 14,
        top: clientY - 18,
      }}
    >
      <span
        className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
        style={{ backgroundColor: chem.colorHex || '#38bdf8' }}
      />
      <div className="flex flex-col leading-tight">
        <span className="text-xs font-extrabold text-slate-900">
          {isSolid ? '🥄' : isDropper ? '💧' : '🧪'} {chem.formula}
        </span>
        <span className="text-[10px] font-semibold text-sky-700">
          {hoveredVesselName ? `Thả vào: ${hoveredVesselName}` : chem.name_vi}
        </span>
      </div>
    </div>
  );
};
