import React from 'react';
import { EquipmentState } from '../../types/equipment';

interface SpongeSvgProps {
  equipment: EquipmentState;
  isSelected?: boolean;
}

/**
 * Dual-layer laboratory cellulose cleaning sponge with porous yellow body & green abrasive scrub pad.
 */
export const SpongeSvg: React.FC<SpongeSvgProps> = ({ equipment, isSelected }) => {
  const { id, width, height } = equipment;

  return (
    <svg
      viewBox="0 0 64 44"
      width={width || 56}
      height={height || 38}
      className="overflow-visible select-none drop-shadow-md"
    >
      <defs>
        <linearGradient id={`spongeBody-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#eab308" />
        </linearGradient>
        <linearGradient id={`spongeScrub-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
      </defs>

      {isSelected && (
        <rect
          x="1"
          y="3"
          width="62"
          height="38"
          rx="10"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.2"
          strokeDasharray="5 3"
          className="animate-pulse"
        />
      )}

      {/* Bench contact shadow */}
      <ellipse cx="32" cy="39" rx="26" ry="3.8" fill="#0f172a" fillOpacity="0.16" />

      {/* Yellow porous cellulose sponge block */}
      <rect
        x="5"
        y="12"
        width="54"
        height="24"
        rx="6"
        fill={`url(#spongeBody-${id})`}
        stroke="#a16207"
        strokeWidth="1.5"
      />

      {/* Green top abrasive scrub pad */}
      <path
        d="M 5 16 Q 5 8 12 8 L 52 8 Q 59 8 59 16 L 59 17 L 5 17 Z"
        fill={`url(#spongeScrub-${id})`}
        stroke="#166534"
        strokeWidth="1.3"
      />
      <line x1="10" y1="11.5" x2="54" y2="11.5" stroke="#86efac" strokeWidth="1" strokeOpacity="0.45" strokeDasharray="3 3" />

      {/* Organic cellulose pores */}
      <ellipse cx="15" cy="24" rx="2.4" ry="1.8" fill="#ca8a04" opacity="0.6" />
      <circle cx="24" cy="29" r="1.7" fill="#ca8a04" opacity="0.55" />
      <ellipse cx="33" cy="23" rx="2.8" ry="2.0" fill="#ca8a04" opacity="0.58" />
      <circle cx="43" cy="28" r="2.2" fill="#ca8a04" opacity="0.6" />
      <circle cx="51" cy="23" r="1.6" fill="#ca8a04" opacity="0.55" />
      <circle cx="20" cy="21" r="1.1" fill="#fef08a" opacity="0.85" />
      <circle cx="38" cy="21" r="1.2" fill="#fef08a" opacity="0.85" />
    </svg>
  );
};
