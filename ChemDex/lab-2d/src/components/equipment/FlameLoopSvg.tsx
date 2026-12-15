import React from 'react';
import { EquipmentState } from '../../types/equipment';

interface FlameLoopSvgProps {
  equipment: EquipmentState;
  isSelected?: boolean;
}

/**
 * Nichrome / Platinum Flame Test Wire Loop with insulated handle and glistening salt droplet.
 * Dip into any metal-salt solution, then hold tip in a lit Bunsen flame to observe atomic emission!
 */
export const FlameLoopSvg: React.FC<FlameLoopSvgProps> = React.memo(({ equipment, isSelected }) => {
  const { id, loadedFlameColorHex, loadedSaltFormula, isSubmerged } = equipment;
  const hasSample = Boolean(loadedFlameColorHex);

  return (
    <svg
      viewBox="0 0 28 170"
      width={equipment.width || 28}
      height={equipment.height || 170}
      className="overflow-visible select-none drop-shadow-sm"
    >
      <defs>
        <linearGradient id={`loopHandle-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="35%" stopColor="#475569" />
          <stop offset="70%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`loopWire-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="50%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>

      {isSelected && (
        <rect
          x="2"
          y="2"
          width="24"
          height="166"
          rx="10"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2"
          strokeDasharray="4 3"
          className="animate-pulse"
        />
      )}

      {/* Insulated Heat-Resistant Handle */}
      <rect
        x="10"
        y="6"
        width="8"
        height="72"
        rx="4"
        fill={`url(#loopHandle-${id})`}
        stroke="#0f172a"
        strokeWidth="1"
      />
      {/* Knurled grip ridges */}
      <g stroke="#94a3b8" strokeWidth="0.7" opacity="0.5">
        <line x1="11" y1="22" x2="17" y2="22" />
        <line x1="11" y1="28" x2="17" y2="28" />
        <line x1="11" y1="34" x2="17" y2="34" />
        <line x1="11" y1="40" x2="17" y2="40" />
      </g>

      {/* Glass-sealed ferrule collar */}
      <rect x="11" y="76" width="6" height="8" rx="1.5" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.8" />

      {/* Fine Nichrome / Platinum Wire Stem */}
      <line
        x1="14"
        y1="84"
        x2="14"
        y2="152"
        stroke={`url(#loopWire-${id})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />

      {/* Coiled Circular Loop Tip */}
      <circle
        cx="14"
        cy="158"
        r="5.5"
        fill={hasSample ? loadedFlameColorHex : 'none'}
        fillOpacity={hasSample ? 0.42 : 0}
        stroke={hasSample ? loadedFlameColorHex : '#94a3b8'}
        strokeWidth="2"
      />

      {/* Glistening Loaded Salt Sample Droplet */}
      {hasSample && (
        <g>
          <circle
            cx="14"
            cy="158"
            r="3.4"
            fill={loadedFlameColorHex}
            fillOpacity="0.9"
            className={isSubmerged ? '' : 'animate-pulse'}
          />
          <circle cx="12.8" cy="156.6" r="1.1" fill="#ffffff" fillOpacity="0.85" />
          {loadedSaltFormula && (
            <g transform="translate(14, -8)">
              <rect
                x="-22"
                y="-8"
                width="44"
                height="13"
                rx="6"
                fill="#0f172a"
                fillOpacity="0.9"
                stroke={loadedFlameColorHex}
                strokeWidth="1"
              />
              <text
                x="0"
                y="1.5"
                textAnchor="middle"
                fill={loadedFlameColorHex}
                fontSize="7"
                fontFamily="monospace"
                fontWeight="bold"
              >
                {loadedSaltFormula.slice(0, 7)}
              </text>
            </g>
          )}
        </g>
      )}
    </svg>
  );
});
FlameLoopSvg.displayName = 'FlameLoopSvg';
