import React from 'react';
import { EquipmentState } from '../../types/equipment';
import { BURNER_FUEL_CAPACITY_ML } from '../../engine/simulationTick';

interface BurnerSvgProps {
  equipment: EquipmentState;
  isSelected?: boolean;
  onToggleFlame?: () => void;
  onToggleFlameMode?: () => void;
}

export const BurnerSvg: React.FC<BurnerSvgProps> = ({
  equipment,
  isSelected,
  onToggleFlame,
  onToggleFlameMode,
}) => {
  const { isOn, id, gasColorHex, burnerFlameMode = 'roaring' } = equipment;
  const fuelPct = Math.max(0, Math.min(1, (equipment.fuelLevel_ml ?? BURNER_FUEL_CAPACITY_ML) / BURNER_FUEL_CAPACITY_ML));
  const isOutOfFuel = fuelPct <= 0.005;
  const isLuminous = burnerFlameMode === 'luminous';
  const isFlameTestActive = Boolean(gasColorHex);
  const flameEmissionColor = gasColorHex || (isLuminous ? '#f59e0b' : '#38bdf8');

  return (
    <svg
      viewBox="0 0 110 155"
      width={equipment.width}
      height={equipment.height}
      className="overflow-visible select-none drop-shadow-md"
    >
      <defs>
        <linearGradient id={`burnerMetal-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="25%" stopColor="#e2e8f0" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="80%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>

        <linearGradient id={`burnerBrass-${id}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="35%" stopColor="#fef08a" />
          <stop offset="70%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>

        <radialGradient id={`flameGlow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={flameEmissionColor} stopOpacity="0.52" />
          <stop offset="60%" stopColor={flameEmissionColor} stopOpacity="0.2" />
          <stop offset="100%" stopColor={flameEmissionColor} stopOpacity="0" />
        </radialGradient>

        <filter id={`burnerShimmer-${id}`} x="-20%" y="-40%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="1.5" />
        </filter>
      </defs>

      {isSelected && (
        <rect
          x="12"
          y="15"
          width="86"
          height="130"
          rx="12"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeDasharray="5 3"
          className="animate-pulse"
        />
      )}

      {/* Ambient Thermal Glow & Flame Test Badge */}
      {isOn && (
        <g>
          <ellipse
            cx="55"
            cy="20"
            rx="52"
            ry="38"
            fill={`url(#flameGlow-${id})`}
            className="animate-pulse"
          />
          {isFlameTestActive && (
            <g transform="translate(55, -28)">
              <rect
                x="-36"
                y="-10"
                width="72"
                height="16"
                rx="8"
                fill="#0f172a"
                fillOpacity="0.85"
                stroke={flameEmissionColor}
                strokeWidth="1.2"
              />
              <text
                x="0"
                y="1.5"
                fill={flameEmissionColor}
                fontSize="8.5"
                fontFamily="sans-serif"
                fontWeight="bold"
                textAnchor="middle"
              >
                FLAME TEST 🔥
              </text>
            </g>
          )}
        </g>
      )}

      {/* Base Shadow */}
      <ellipse cx="55" cy="146" rx="42" ry="6" fill="#0f172a" fillOpacity="0.18" />

      {/* Heavy Cast Iron Triangular Base */}
      <polygon
        points="18,142 92,142 82,125 28,125"
        fill="#334155"
        stroke="#1e293b"
        strokeWidth="2"
      />
      <rect x="22" y="142" width="66" height="5" fill="#1e293b" rx="1" />

      {/* Live Gas Fuel Bar on Base */}
      <rect x="28" y="143" width="54" height="3" rx="1.5" fill="#0f172a" />
      <rect
        x="28"
        y="143"
        width={Math.max(0, 54 * fuelPct)}
        height="3"
        rx="1.5"
        fill={fuelPct > 0.3 ? '#38bdf8' : fuelPct > 0.12 ? '#f59e0b' : '#ef4444'}
      />

      {/* Gas Supply Inlet Nipple */}
      <rect x="12" y="128" width="16" height="8" rx="2" fill="#64748b" stroke="#334155" strokeWidth="1.5" />
      <circle cx="14" cy="132" r="3" fill="#1e293b" />

      {/* Interactive Knurled Brass Air Collar (Click to toggle Roaring Blue vs Luminous Yellow flame) */}
      <g
        data-interactive-control="true"
        role="button"
        tabIndex={0}
        onPointerDown={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          onToggleFlameMode?.();
        }}
        className="cursor-pointer hover:opacity-95 outline-none focus:outline-none"
      >
        <title>
          {isLuminous
            ? 'Vòng gió đóng (Ngọn lửa vàng dịu ~55% công suất) — Bấm để mở gió (ngọn lửa xanh mạnh)'
            : 'Vòng gió mở (Ngọn lửa xanh mạnh 100%) — Bấm để đóng bớt gió (ngọn lửa vàng)'}
        </title>
        <rect x="40" y="106" width="30" height="22" rx="4" fill="transparent" />
        <rect
          x="47"
          y="110"
          width="16"
          height="16"
          rx="2"
          fill={`url(#burnerBrass-${id})`}
          stroke="#78350f"
          strokeWidth="1.2"
        />
        {/* Air Hole Port: wide open in roaring mode, slit in luminous mode */}
        <ellipse
          cx="55"
          cy="118"
          rx={isLuminous ? 1.4 : 4.2}
          ry="3.5"
          fill="#0f172a"
          stroke="#78350f"
          strokeWidth="0.6"
        />
      </g>

      {/* Nickel-Plated Chimney Barrel */}
      <rect
        x="49"
        y="50"
        width="12"
        height="60"
        fill={`url(#burnerMetal-${id})`}
        stroke="#334155"
        strokeWidth="1.8"
      />
      <rect x="47" y="46" width="16" height="5" rx="1" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />

      {/* Flame Graphics when Lit */}
      {isOn && !isOutOfFuel && (
        <g>
          <g filter={`url(#burnerShimmer-${id})`} stroke={flameEmissionColor} strokeWidth="1.2" fill="none" className="heat-shimmer">
            <path d="M 46 0 Q 42 -15 48 -30 Q 42 -45 46 -60" />
            <path d="M 55 -5 Q 59 -20 54 -35 Q 58 -50 55 -65" />
            <path d="M 64 0 Q 68 -15 62 -30 Q 68 -45 64 -60" />
          </g>

          {isFlameTestActive || isLuminous ? (
            <>
              {/* Luminous Yellow Safety Flame or Characteristic Flame Test Emission */}
              <path
                d="M 55 46 C 26 26, 38 4, 55 -16 C 72 4, 84 26, 55 46 Z"
                fill={flameEmissionColor}
                fillOpacity={isFlameTestActive ? 0.92 : 0.85}
                className="flame-flicker"
              />
              <path
                d="M 55 46 C 36 30, 44 12, 55 -2 C 66 12, 74 30, 55 46 Z"
                fill={isFlameTestActive ? flameEmissionColor : '#fef08a'}
                fillOpacity="0.92"
                className="flame-flicker"
              />
              <path
                d="M 55 46 C 46 38, 49 26, 55 20 C 61 26, 64 38, 55 46 Z"
                fill="#38bdf8"
                fillOpacity="0.88"
                className="flame-core"
              />
            </>
          ) : (
            <>
              {/* Authentic Roaring Bunsen Blue Double-Cone Flame */}
              <path
                d="M 55 46 C 35 28, 42 4, 55 -18 C 68 4, 75 28, 55 46 Z"
                fill="#38bdf8"
                fillOpacity="0.62"
                className="flame-flicker"
              />
              <path
                d="M 55 46 C 42 32, 46 12, 55 0 C 64 12, 68 32, 55 46 Z"
                fill="#0ea5e9"
                fillOpacity="0.88"
                className="flame-flicker"
              />
              {/* Crisp Bright Inner Reduction Cone */}
              <path
                d="M 55 46 C 48 37, 50 22, 55 15 C 60 22, 62 37, 55 46 Z"
                fill="#e0f2fe"
                fillOpacity="0.95"
                className="flame-core"
              />
              <path
                d="M 55 46 C 50 40, 51 30, 55 24 C 59 30, 60 40, 55 46 Z"
                fill="#0284c7"
                className="flame-core"
              />
            </>
          )}

          <g fill={flameEmissionColor} opacity="0.9">
            <circle cx="47" cy="8" r="1.5" className="ember-rise" />
            <circle cx="64" cy="-2" r="1.8" className="ember-rise" style={{ animationDelay: '0.22s' }} />
            <circle cx="53" cy="-10" r="1.3" className="ember-rise" style={{ animationDelay: '0.45s' }} />
          </g>
        </g>
      )}

      {/* Clickable Piezo Ignition Control Button */}
      <g
        data-interactive-control="true"
        className="cursor-pointer transition-transform hover:scale-110 active:scale-95 outline-none focus:outline-none"
        onPointerDown={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          onToggleFlame?.();
        }}
        role="button"
        tabIndex={0}
      >
        <title>{isOn ? 'Bấm để tắt ngọn lửa đèn Bunsen' : 'Bấm để đánh lửa đèn Bunsen'}</title>
        <circle
          cx="55"
          cy="134"
          r="8"
          fill={isOutOfFuel ? '#64748b' : isOn ? '#22c55e' : '#ef4444'}
          stroke="#ffffff"
          strokeWidth="2"
        />
        <circle cx="55" cy="134" r="3.8" fill="#ffffff" fillOpacity="0.85" />
      </g>
    </svg>
  );
};
