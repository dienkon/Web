import React from 'react';
import { EquipmentState } from '../../types/equipment';

interface BalanceSvgProps {
  equipment: EquipmentState;
  isSelected?: boolean;
  onTare?: () => void;
  onZero?: () => void;
  targetVessel?: EquipmentState | null;
}

export const BalanceSvg: React.FC<BalanceSvgProps> = ({
  equipment,
  isSelected,
  onTare,
  onZero,
  targetVessel,
}) => {
  const { id } = equipment;
  const grossMass = targetVessel ? targetVessel.mass_g : 0;
  const tareWeight = equipment.tare_g || 0;
  const displayedMass = grossMass - tareWeight;
  const panDip = targetVessel ? Math.min(2.2, 0.7 + grossMass / 250) : 0;

  return (
    <svg
      viewBox="0 0 220 145"
      width={equipment.width}
      height={equipment.height}
      className="overflow-visible select-none drop-shadow-md"
    >
      <defs>
        <radialGradient id={`panGrad-${id}`} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#f1f5f9" />
          <stop offset="85%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </radialGradient>

        <linearGradient id={`balanceChassis-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="40%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>

      {isSelected && (
        <rect
          x="8"
          y="8"
          width="204"
          height="130"
          rx="12"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeDasharray="5 3"
          className="animate-pulse"
        />
      )}

      <ellipse cx="110" cy="136" rx="96" ry="6" fill="#0f172a" fillOpacity="0.16" />

      {/* Main Chassis */}
      <rect
        x="15"
        y="45"
        width="190"
        height="85"
        rx="8"
        fill={`url(#balanceChassis-${id})`}
        stroke="#94a3b8"
        strokeWidth="2"
      />
      <path d="M 15 125 L 205 125 L 200 130 L 20 130 Z" fill="#64748b" />
      <rect x="25" y="130" width="16" height="4" rx="2" fill="#1e293b" />
      <rect x="179" y="130" width="16" height="4" rx="2" fill="#1e293b" />

      {/* Pan Support Pillar + Weighing Pan with realistic micro-depression when loaded */}
      <g transform={`translate(0, ${panDip.toFixed(1)})`}>
        <rect x="104" y="24" width="12" height="22" fill="#64748b" stroke="#475569" strokeWidth="1" />
        <ellipse cx="110" cy="25" rx="56" ry="11" fill={`url(#panGrad-${id})`} stroke="#64748b" strokeWidth="2" />
        <ellipse cx="110" cy="24" rx="51" ry="8.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
      </g>

      {/* Glass Draft Shield */}
      <rect
        x="36"
        y="4"
        width="148"
        height="42"
        rx="3"
        fill="#ffffff"
        fillOpacity="0.12"
        stroke="#94a3b8"
        strokeWidth="1.5"
        strokeDasharray="4 2"
      />

      {/* Backlit LCD Display */}
      <rect x="38" y="65" width="144" height="38" rx="6" fill="#090d16" stroke="#334155" strokeWidth="1.8" />

      <circle cx="48" cy="76" r="3" fill="#22c55e" className="animate-pulse" />
      <text x="54" y="78" fontSize="7.5" fill="#64748b" fontFamily="monospace">
        STABLE
      </text>
      {Math.abs(tareWeight) > 0.001 && (
        <g>
          <rect x="148" y="69" width="27" height="10" rx="2" fill="#1d4ed8" />
          <text x="161.5" y="76.5" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#e0f2fe" fontFamily="monospace">
            NET
          </text>
        </g>
      )}

      <text
        x="150"
        y="94"
        fontSize="20.5"
        fontFamily="Courier, monospace"
        fontWeight="bold"
        fill="#38bdf8"
        textAnchor="end"
        className="tracking-wider"
      >
        {displayedMass.toFixed(3)}
      </text>
      <text x="166" y="94" fontSize="13" fontFamily="sans-serif" fontWeight="bold" fill="#38bdf8">
        g
      </text>

      {/* TARE Button */}
      <g
        data-interactive-control="true"
        className="cursor-pointer transition-transform hover:scale-105 active:scale-95 outline-none focus:outline-none"
        onPointerDown={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          onTare?.();
        }}
        role="button"
        tabIndex={0}
      >
        <title>Trừ bì (TARE) — Đặt mốc khối lượng hiện tại về 0.000 g</title>
        <rect x="44" y="108" width="62" height="18" rx="4" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1" />
        <text x="75" y="120" fontSize="10" fontFamily="sans-serif" fontWeight="bold" fill="#ffffff" textAnchor="middle">
          TARE
        </text>
      </g>

      {/* ZERO Button (Clears Tare Offset back to 0.000 gross!) */}
      <g
        data-interactive-control="true"
        className="cursor-pointer transition-transform hover:scale-105 active:scale-95 outline-none focus:outline-none"
        onPointerDown={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          (onZero ?? onTare)?.();
        }}
        role="button"
        tabIndex={0}
      >
        <title>Xóa trừ bì (ZERO) — Hiển thị lại tổng khối lượng thực</title>
        <rect x="114" y="108" width="62" height="18" rx="4" fill="#475569" stroke="#334155" strokeWidth="1" />
        <text x="145" y="120" fontSize="10" fontFamily="sans-serif" fontWeight="bold" fill="#ffffff" textAnchor="middle">
          ZERO
        </text>
      </g>
    </svg>
  );
};
