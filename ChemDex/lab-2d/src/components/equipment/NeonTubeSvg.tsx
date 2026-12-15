import React from 'react';
import { EquipmentState } from '../../types/equipment';

interface NeonTubeSvgProps {
  equipment: EquipmentState;
  isSelected: boolean;
  onTogglePower?: () => void;
}

/**
 * Sealed Low-Pressure Neon Gas Discharge Tube (Element 10 — Ne, 585–640 nm).
 * Chemically 100% inert; toggling the high-voltage switch excites Neon atoms into
 * their unmistakable luminous reddish-orange plasma glow.
 */
export const NeonTubeSvg: React.FC<NeonTubeSvgProps> = React.memo(({ equipment, isSelected, onTogglePower }) => {
  const { width, height, isOn } = equipment;
  const lit = Boolean(isOn);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 190 64"
      className={`overflow-visible select-none transition-all duration-200 ${
        isSelected ? 'drop-shadow-[0_0_8px_rgba(255,87,34,0.7)]' : 'drop-shadow-sm'
      }`}
    >
      <defs>
        <filter id={`neGlow_${equipment.id}`} x="-35%" y="-80%" width="170%" height="260%">
          <feGaussianBlur stdDeviation="5.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id={`nePlasma_${equipment.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffedd5" />
          <stop offset="28%" stopColor="#ff5722" />
          <stop offset="50%" stopColor="#fff7ed" />
          <stop offset="72%" stopColor="#ea580c" />
          <stop offset="100%" stopColor="#dc2626" />
        </linearGradient>
      </defs>

      {/* Power Base & Stand Pillars */}
      <rect x="14" y="46" width="162" height="14" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
      <rect x="24" y="34" width="10" height="14" rx="2" fill="#334155" />
      <rect x="156" y="34" width="10" height="14" rx="2" fill="#334155" />

      {/* Outer Ambient Red-Orange Neon Bloom when HV is ON */}
      {lit && (
        <rect
          x="28"
          y="13"
          width="134"
          height="24"
          rx="12"
          fill="#ff5722"
          opacity="0.42"
          filter={`url(#neGlow_${equipment.id})`}
        >
          <animate attributeName="opacity" values="0.36;0.52;0.38" dur="0.35s" repeatCount="indefinite" />
        </rect>
      )}

      {/* Borosilicate Sealed Glass Tube */}
      <rect
        x="22"
        y="16"
        width="146"
        height="18"
        rx="9"
        fill={lit ? `url(#nePlasma_${equipment.id})` : 'rgba(226, 232, 240, 0.25)'}
        stroke={lit ? '#fdba74' : '#94a3b8'}
        strokeWidth="1.5"
        filter={lit ? `url(#neGlow_${equipment.id})` : undefined}
      />

      {/* Left & Right Metal Electrodes */}
      <rect x="20" y="17" width="12" height="16" rx="3" fill="#64748b" stroke="#334155" strokeWidth="1" />
      <rect x="158" y="17" width="12" height="16" rx="3" fill="#64748b" stroke="#334155" strokeWidth="1" />

      {/* Specular Glass Highlight */}
      <line x1="36" y1="20" x2="154" y2="20" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity={lit ? 0.85 : 0.45} />

      {/* Interactive High-Voltage Toggle Button on Base */}
      <g
        onClick={(e) => {
          e.stopPropagation();
          onTogglePower?.();
        }}
        className="cursor-pointer"
      >
        <rect
          x="22"
          y="48.5"
          width="48"
          height="9"
          rx="3"
          fill={lit ? '#ea580c' : '#334155'}
          stroke={lit ? '#fed7aa' : '#64748b'}
          strokeWidth="0.9"
        />
        <text x="46" y="55" textAnchor="middle" fontSize="6.2" fontWeight="800" fill="#ffffff">
          {lit ? '⚡ HV ON' : 'HV OFF'}
        </text>
      </g>

      {/* Emission Spectrum Label */}
      <text x="122" y="55" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={lit ? '#fdba74' : '#94a3b8'}>
        {lit ? 'Ne (Z=10) · 640.2 nm' : 'Ne · Khí trơ (Ấn HV)'}
      </text>
    </svg>
  );
});
