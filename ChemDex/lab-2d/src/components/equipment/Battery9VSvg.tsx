import React from 'react';
import { EquipmentState } from '../../types/equipment';

interface Battery9VSvgProps {
  equipment: EquipmentState;
  isSelected: boolean;
}

/**
 * Realistic Yellow-and-Black 9V Carbon-Zinc Laboratory Electrolysis Battery (6F22 9V).
 * Drop into an aqueous NaCl + Phenolphthalein beaker to trigger authentic cathode H2 bubbling
 * and a swirling magenta-pink alkaline plume forming a stratified top band.
 */
export const Battery9VSvg: React.FC<Battery9VSvgProps> = React.memo(({ equipment, isSelected }) => {
  const { width, height, isSubmerged } = equipment;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 54 82"
      className={`overflow-visible select-none transition-all duration-150 ${
        isSelected ? 'drop-shadow-[0_0_8px_rgba(250,204,21,0.75)]' : 'drop-shadow-sm'
      }`}
    >
      <defs>
        <linearGradient id={`batBody_${equipment.id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#eab308" />
          <stop offset="28%" stopColor="#fde047" />
          <stop offset="72%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
        <linearGradient id={`batCap_${equipment.id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#09090b" />
          <stop offset="35%" stopColor="#27272a" />
          <stop offset="100%" stopColor="#09090b" />
        </linearGradient>
      </defs>

      {/* Top Anode (+) circular snap & Cathode (-) hexagonal snap terminals */}
      <rect x="11" y="3" width="10" height="9" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
      <rect x="31" y="2" width="12" height="10" rx="2.5" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
      <text x="16" y="10" textAnchor="middle" fontSize="7" fontWeight="900" fill="#1e293b">+</text>
      <text x="37" y="10" textAnchor="middle" fontSize="8" fontWeight="900" fill="#0f172a">−</text>

      {/* Main Battery Casing */}
      <rect
        x="5"
        y="12"
        width="44"
        height="66"
        rx="4"
        fill={`url(#batBody_${equipment.id})`}
        stroke="#713f12"
        strokeWidth="1.4"
      />
      {/* Iconic Black Upper Header Band */}
      <path
        d="M 5 16 Q 5 12 9 12 L 45 12 Q 49 12 49 16 L 49 32 L 5 32 Z"
        fill={`url(#batCap_${equipment.id})`}
      />
      <rect x="5" y="32" width="44" height="3" fill="#dc2626" />

      {/* Crisp Label Print */}
      <text x="27" y="25" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#facc15" letterSpacing="0.4">
        CHEMDEX
      </text>
      <text x="27" y="51" textAnchor="middle" fontSize="14" fontWeight="900" fill="#18181b">
        9V
      </text>
      <text x="27" y="63" textAnchor="middle" fontSize="6" fontWeight="700" fill="#422006">
        DC ELECTROLYSIS
      </text>
      <text x="27" y="72" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#713f12">
        6F22 · HEAVY DUTY
      </text>

      {/* Active Immersion Indicator Glow */}
      {isSubmerged && (
        <circle cx="37" cy="6" r="4.5" fill="#d946ef" opacity="0.65">
          <animate attributeName="r" values="3;6;3" dur="1.1s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.75;0.25;0.75" dur="1.1s" repeatCount="indefinite" />
        </circle>
      )}
    </svg>
  );
});
