import React from 'react';
import { EquipmentState } from '../../types/equipment';

interface PhMeterSvgProps {
  equipment: EquipmentState;
  isSelected?: boolean;
  onTogglePower?: () => void;
  onCalibrate?: () => void;
}

export const PhMeterSvg: React.FC<PhMeterSvgProps> = ({
  equipment,
  isSelected,
  onTogglePower,
  onCalibrate,
}) => {
  const { id } = equipment;
  const isOn = equipment.isOn ?? true;
  const isCalibrated = equipment.isCalibrated ?? true;
  const ph = equipment.ph ?? 7.0;

  const getPhColor = (val: number) => {
    if (val < 3) return '#ef4444';
    if (val < 6) return '#f59e0b';
    if (val <= 7.5) return '#10b981';
    if (val < 10) return '#06b6d4';
    return '#8b5cf6';
  };

  const statusColor = isOn ? getPhColor(ph) : '#64748b';

  return (
    <svg
      viewBox="0 0 54 240"
      width={equipment.width || 44}
      height={equipment.height || 220}
      className="overflow-visible select-none drop-shadow-md"
    >
      <defs>
        <linearGradient id={`phPenBody-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="35%" stopColor="#38bdf8" />
          <stop offset="70%" stopColor="#0369a1" />
          <stop offset="100%" stopColor="#075985" />
        </linearGradient>

        <linearGradient id={`lcdBg-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={isOn ? '#e2e8f0' : '#475569'} />
          <stop offset="100%" stopColor={isOn ? '#cbd5e1' : '#334155'} />
        </linearGradient>

        <radialGradient id={`electrodeBulb-${id}`} cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="40%" stopColor="#93c5fd" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.9" />
        </radialGradient>
      </defs>

      {isSelected && (
        <rect
          x="4"
          y="6"
          width="46"
          height="228"
          rx="12"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeDasharray="5 3"
          className="animate-pulse"
        />
      )}

      <rect x="18" y="10" width="18" height="10" rx="3" fill="#0f172a" />
      <circle cx="27" cy="8" r="3" fill="none" stroke="#64748b" strokeWidth="1.5" />

      <rect
        x="11"
        y="18"
        width="32"
        height="145"
        rx="6"
        fill={`url(#phPenBody-${id})`}
        stroke="#0c4a6e"
        strokeWidth="1.2"
      />

      {[35, 45, 55].map(y => (
        <line key={y} x1="12" y1={y} x2="15" y2={y} stroke="#075985" strokeWidth="1.5" strokeLinecap="round" />
      ))}
      {[35, 45, 55].map(y => (
        <line key={`r-${y}`} x1="39" y1={y} x2="42" y2={y} stroke="#0c4a6e" strokeWidth="1.5" strokeLinecap="round" />
      ))}

      {/* Digital LCD Window */}
      <rect x="15" y="38" width="24" height="32" rx="3" fill={`url(#lcdBg-${id})`} stroke="#1e293b" strokeWidth="1" />
      <text x="27" y="46" textAnchor="middle" fill={isOn ? '#475569' : '#94a3b8'} fontSize="4.8" fontFamily="sans-serif" fontWeight="bold">
        {isOn ? (isCalibrated ? 'pH · CAL' : 'pH METER') : 'OFF'}
      </text>

      <text
        x="27"
        y="61"
        textAnchor="middle"
        fill={isOn ? '#0f172a' : '#64748b'}
        fontSize="11"
        fontFamily="monospace"
        fontWeight="bold"
      >
        {isOn ? ph.toFixed(2) : '---'}
      </text>

      <rect x="17" y="65" width="20" height="3" rx="1" fill={statusColor} />

      {/* Interactive Power Button */}
      <g
        data-interactive-control="true"
        role="button"
        tabIndex={0}
        onPointerDown={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          onTogglePower?.();
        }}
        className="cursor-pointer hover:opacity-90 outline-none focus:outline-none"
      >
        <title>{isOn ? 'Tắt bút đo pH' : 'Bật bút đo pH'}</title>
        <circle cx="21" cy="84" r="5" fill="transparent" />
        <circle cx="21" cy="84" r="3.6" fill={isOn ? '#15803d' : '#1e293b'} stroke="#38bdf8" strokeWidth="0.6" />
        <text x="21" y="85.4" textAnchor="middle" fill="#f8fafc" fontSize="3.4" fontWeight="bold">
          ⏻
        </text>
      </g>

      {/* Interactive CAL Calibration Button */}
      <g
        data-interactive-control="true"
        role="button"
        tabIndex={0}
        onPointerDown={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          onCalibrate?.();
        }}
        className="cursor-pointer hover:opacity-90 outline-none focus:outline-none"
      >
        <title>Hiệu chuẩn pH 7.00 (CAL)</title>
        <circle cx="33" cy="84" r="5" fill="transparent" />
        <circle cx="33" cy="84" r="3.6" fill="#1e293b" stroke="#38bdf8" strokeWidth="0.6" />
        <text x="33" y="85.2" textAnchor="middle" fill="#f8fafc" fontSize="2.8" fontWeight="bold">
          CAL
        </text>
      </g>

      <text x="27" y="105" textAnchor="middle" fill="#e0f2fe" fontSize="5" fontFamily="sans-serif" fontWeight="bold" letterSpacing="0.5">
        CHEMDEX
      </text>
      <text x="27" y="112" textAnchor="middle" fill="#bae6fd" fontSize="4" fontFamily="monospace">
        HI-98107
      </text>

      <polygon points="13,163 41,163 36,182 18,182" fill="#0f172a" />
      <rect x="18" y="182" width="18" height="36" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
      <rect x="22" y="188" width="10" height="16" rx="2" fill="#0f172a" />

      <circle cx="27" cy="198" r="5" fill={`url(#electrodeBulb-${id})`} stroke="#60a5fa" strokeWidth="0.75" />
      <circle cx="25.5" cy="196" r="1.5" fill="#ffffff" />
      <rect x="26" y="210" width="2" height="6" fill="#cbd5e1" />
    </svg>
  );
};
