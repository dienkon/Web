import React from 'react';
import type { ActiveWashJet2D } from '../../store/labStoreTypes';

interface WashBottleJetVfxProps {
  jet: ActiveWashJet2D | null;
}

/**
 * Pressurized curved distilled-water stream arcing directly from a Wash Bottle's nozzle
 * onto the target vessel or probe without spawning a floating reagent bottle.
 */
export const WashBottleJetVfx: React.FC<WashBottleJetVfxProps> = React.memo(({ jet }) => {
  if (!jet) return null;

  const ctrlX = (jet.startX + jet.endX) * 0.5;
  const ctrlY = Math.min(jet.startY, jet.endY) - 42;
  const pathD = `M ${jet.startX.toFixed(1)} ${jet.startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${jet.endX.toFixed(1)} ${jet.endY.toFixed(1)}`;

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-40 overflow-visible">
      <path
        d={pathD}
        fill="none"
        stroke="#38bdf8"
        strokeWidth="4.2"
        strokeLinecap="round"
        opacity="0.78"
      />
      <path
        d={pathD}
        fill="none"
        stroke="#e0f2fe"
        strokeWidth="2.0"
        strokeDasharray="10 10"
        strokeLinecap="round"
      >
        <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.22s" repeatCount="indefinite" />
      </path>
      <circle cx={jet.endX} cy={jet.endY} r="7" fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.8">
        <animate attributeName="r" values="3;15" dur="0.38s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.9;0" dur="0.38s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
});
WashBottleJetVfx.displayName = 'WashBottleJetVfx';
