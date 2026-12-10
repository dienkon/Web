import React from 'react';
import { EquipmentState } from '../../types/equipment';

interface HotPlateSvgProps {
  equipment: EquipmentState;
  isSelected?: boolean;
  onToggleHeat?: () => void;
  onToggleStir?: () => void;
}

export const HotPlateSvg: React.FC<HotPlateSvgProps> = ({
  equipment,
  isSelected,
  onToggleHeat,
  onToggleStir,
}) => {
  const { id } = equipment;
  const isOn = equipment.isOn ?? false;
  const temp = equipment.temperature_c ?? 25.0;
  const setPoint = equipment.setPoint_c ?? 120.0;
  const isStirring = equipment.isStirred ?? false;
  const hotSurface = temp > 50;
  const glowIntensity = Math.min(1, Math.max(isOn ? 0.35 : 0, (temp - 38) / 140));

  return (
    <svg
      viewBox="0 0 180 110"
      width={equipment.width}
      height={equipment.height}
      className="overflow-visible select-none drop-shadow-md"
    >
      <defs>
        <linearGradient id={`hotPlateChassis-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="30%" stopColor="#e2e8f0" />
          <stop offset="85%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>

        <linearGradient id={`ceramicPlate-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>

        <radialGradient id={`heatGlow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.85" />
          <stop offset="42%" stopColor="#f97316" stopOpacity="0.55" />
          <stop offset="76%" stopColor="#eab308" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={`beveledRim-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>

      {isSelected && (
        <rect
          x="4"
          y="6"
          width="172"
          height="98"
          rx="12"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeDasharray="5 3"
          className="animate-pulse"
        />
      )}

      {/* Rubber Feet */}
      <rect x="22" y="98" width="18" height="6" rx="2" fill="#334155" />
      <rect x="140" y="98" width="18" height="6" rx="2" fill="#334155" />

      {/* Main Base Housing */}
      <rect
        x="12"
        y="36"
        width="156"
        height="64"
        rx="8"
        fill={`url(#hotPlateChassis-${id})`}
        stroke="#64748b"
        strokeWidth="1.5"
      />

      {/* Ceramic Top Plate */}
      <rect
        x="10"
        y="12"
        width="160"
        height="26"
        rx="6"
        fill={`url(#beveledRim-${id})`}
        stroke="#475569"
        strokeWidth="1.2"
      />
      <rect
        x="12"
        y="14"
        width="156"
        height="22"
        rx="5"
        fill={`url(#ceramicPlate-${id})`}
      />

      {/* Heating Coil Ring & Residual Thermal Glow */}
      <ellipse
        cx="90"
        cy="25"
        rx="62"
        ry="8"
        fill="none"
        stroke={isOn || hotSurface ? '#f87171' : '#cbd5e1'}
        strokeWidth="1.5"
        strokeDasharray="4 2"
      />
      {glowIntensity > 0.05 && (
        <ellipse
          cx="90"
          cy="25"
          rx="68"
          ry="9"
          fill={`url(#heatGlow-${id})`}
          opacity={glowIntensity}
          className={isOn ? 'animate-pulse' : ''}
        />
      )}

      {/* Front Control Panel Display Window */}
      <rect
        x="22"
        y="45"
        width="84"
        height="34"
        rx="5"
        fill="#0f172a"
        stroke="#334155"
        strokeWidth="1"
      />

      {/* Digital LED Readouts */}
      <text x="27" y="57" fill="#94a3b8" fontSize="7.2" fontFamily="monospace" fontWeight="bold">
        PV:
      </text>
      <text
        x="43"
        y="58"
        fill={hotSurface ? '#ef4444' : isOn ? '#f97316' : '#22c55e'}
        fontSize="10.5"
        fontFamily="monospace"
        fontWeight="bold"
      >
        {temp.toFixed(0)}°C
      </text>

      {/* HOT Residual Surface Warning Pill */}
      {hotSurface && (
        <g className="animate-pulse">
          <rect x="78" y="48" width="24" height="10" rx="2.5" fill="#dc2626" />
          <text x="90" y="55.5" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontFamily="monospace" fontWeight="bold">
            HOT
          </text>
        </g>
      )}

      <text x="27" y="72" fill="#94a3b8" fontSize="7.2" fontFamily="monospace" fontWeight="bold">
        SP:
      </text>
      <text x="43" y="73" fill="#38bdf8" fontSize="10.5" fontFamily="monospace" fontWeight="bold">
        {setPoint.toFixed(0)}°C
      </text>

      {/* Interactive Magnetic Stirrer Rotary Knob */}
      <g
        data-interactive-control="true"
        role="button"
        tabIndex={0}
        onPointerDown={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          onToggleStir?.();
        }}
        className="cursor-pointer hover:opacity-90 transition-opacity outline-none focus:outline-none"
      >
        <title>{isStirring ? 'Tắt khuấy từ (STIR OFF)' : 'Bật khuấy từ (STIR ON)'}</title>
        <rect x="111" y="42" width="30" height="40" rx="6" fill="transparent" />
        <circle
          cx="126"
          cy="58"
          r="11.5"
          fill="none"
          stroke={isStirring ? '#06b6d4' : '#94a3b8'}
          strokeWidth={isStirring ? 2 : 1}
          opacity={isStirring ? 0.9 : 0.4}
        />
        <circle cx="126" cy="58" r="9.5" fill="#475569" stroke="#1e293b" strokeWidth="1.4" />
        <circle cx="126" cy="58" r="6" fill="#334155" />
        <line
          x1="126"
          y1="58"
          x2={isStirring ? 132 : 126}
          y2={isStirring ? 54 : 50}
          stroke={isStirring ? '#38bdf8' : '#f8fafc'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <text
          x="126"
          y="78"
          textAnchor="middle"
          fill={isStirring ? '#0284c7' : '#64748b'}
          fontSize="6.5"
          fontWeight="bold"
        >
          {isStirring ? 'STIR ON' : 'STIR'}
        </text>
      </g>

      {/* Interactive Heat Power Rocker Switch */}
      <g
        data-interactive-control="true"
        role="button"
        tabIndex={0}
        onPointerDown={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          onToggleHeat?.();
        }}
        className="cursor-pointer hover:opacity-90 transition-opacity outline-none focus:outline-none"
      >
        <title>{isOn ? 'Tắt gia nhiệt bếp điện' : 'Bật gia nhiệt bếp điện'}</title>
        <rect x="142" y="42" width="28" height="42" rx="6" fill="transparent" />
        <rect x="147" y="49" width="16" height="24" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
        <rect x="149" y={isOn ? 51 : 61} width="12" height="10" rx="2" fill={isOn ? '#ef4444' : '#475569'} />
        <circle
          cx="155"
          cy={isOn ? 56 : 66}
          r="2"
          fill={isOn ? '#ffffff' : '#94a3b8'}
          className={isOn ? 'animate-ping' : ''}
        />
      </g>
      <text x="155" y="82" textAnchor="middle" fill={isOn ? '#dc2626' : '#64748b'} fontSize="6.3" fontWeight="bold">
        {isOn ? 'HEAT ON' : 'HEAT OFF'}
      </text>

      <text x="24" y="92" fill="#64748b" fontSize="6.8" fontWeight="bold" letterSpacing="0.4">
        CHEMDEX CERAMIC STIR-PLATE
      </text>
    </svg>
  );
};
