import React, { useRef } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { EquipmentState } from '../../types/equipment';
import { BeakerSvg } from './BeakerSvg';
import { FlaskSvg } from './FlaskSvg';
import { TestTubeSvg } from './TestTubeSvg';
import { CylinderSvg } from './CylinderSvg';
import { BuretteSvg } from './BuretteSvg';
import { BalanceSvg } from './BalanceSvg';
import { BurnerSvg } from './BurnerSvg';
import { FunnelSvg } from './FunnelSvg';
import { PipetteSvg } from './PipetteSvg';
import { WashBottleSvg } from './WashBottleSvg';
import { HotPlateSvg } from './HotPlateSvg';
import { ThermometerSvg } from './ThermometerSvg';
import { PhMeterSvg } from './PhMeterSvg';
import { EvaporatingDishSvg } from './EvaporatingDishSvg';
import { WatchGlassSvg } from './WatchGlassSvg';
import { StirringRodSvg } from './StirringRodSvg';
import { TestTubeRackSvg } from './TestTubeRackSvg';
import { SeparatoryFunnelSvg } from './SeparatoryFunnelSvg';
import { PhPaperSvg } from './PhPaperSvg';
import { CondenserSvg } from './CondenserSvg';
import { SpongeSvg } from './SpongeSvg';
import { FlameLoopSvg } from './FlameLoopSvg';
import { Battery9VSvg } from './Battery9VSvg';
import { NeonTubeSvg } from './NeonTubeSvg';

interface EquipmentRendererProps {
  equipment: EquipmentState;
  isSelected: boolean;
  isPouring?: boolean;
  onSelect: () => void;
  onToggleHeat?: () => void;
  onToggleStir?: () => void;
  onToggleFlameMode?: () => void;
  onTare?: () => void;
  onZero?: () => void;
  onToggleBurette?: () => void;
  onTogglePower?: () => void;
  onCalibrate?: () => void;
  onOpenRadialMenu?: (clientX: number, clientY: number) => void;
  targetVesselForBalance?: EquipmentState | null;
  language: 'vi' | 'en';
}

export const EquipmentRenderer: React.FC<EquipmentRendererProps> = React.memo(({
  equipment,
  isSelected,
  isPouring = false,
  onSelect,
  onToggleHeat,
  onToggleStir,
  onToggleFlameMode,
  onTare,
  onZero,
  onToggleBurette,
  onTogglePower,
  onCalibrate,
  onOpenRadialMenu,
  targetVesselForBalance,
  language,
}) => {
  const longPressRef = useRef<number | null>(null);

  const renderSvg = () => {
    switch (equipment.type) {
      case 'beaker':
        return <BeakerSvg equipment={equipment} isSelected={isSelected} />;
      case 'erlenmeyer_flask':
        return <FlaskSvg equipment={equipment} isSelected={isSelected} />;
      case 'test_tube':
        return <TestTubeSvg equipment={equipment} isSelected={isSelected} />;
      case 'graduated_cylinder':
        return <CylinderSvg equipment={equipment} isSelected={isSelected} />;
      case 'burette':
        return (
          <BuretteSvg
            equipment={equipment}
            isSelected={isSelected}
            onToggleStopcock={onToggleBurette}
          />
        );
      case 'analytical_balance':
        return (
          <BalanceSvg
            equipment={equipment}
            isSelected={isSelected}
            onTare={onTare}
            onZero={onZero}
            targetVessel={targetVesselForBalance}
          />
        );
      case 'bunsen_burner':
        return (
          <BurnerSvg
            equipment={equipment}
            isSelected={isSelected}
            onToggleFlame={onToggleHeat}
            onToggleFlameMode={onToggleFlameMode}
          />
        );
      case 'hot_plate':
        return (
          <HotPlateSvg
            equipment={equipment}
            isSelected={isSelected}
            onToggleHeat={onToggleHeat}
            onToggleStir={onToggleStir}
          />
        );
      case 'thermometer':
        return <ThermometerSvg equipment={equipment} isSelected={isSelected} />;
      case 'ph_meter':
        return (
          <PhMeterSvg
            equipment={equipment}
            isSelected={isSelected}
            onTogglePower={onTogglePower}
            onCalibrate={onCalibrate}
          />
        );
      case 'evaporating_dish':
        return <EvaporatingDishSvg equipment={equipment} isSelected={isSelected} />;
      case 'watch_glass':
        return <WatchGlassSvg equipment={equipment} isSelected={isSelected} />;
      case 'stirring_rod':
        return <StirringRodSvg equipment={equipment} isSelected={isSelected} />;
      case 'test_tube_rack':
        return <TestTubeRackSvg equipment={equipment} isSelected={isSelected} />;
      case 'funnel':
        return <FunnelSvg equipment={equipment} isSelected={isSelected} />;
      case 'pipette':
      case 'dropper':
        return <PipetteSvg equipment={equipment} isSelected={isSelected} />;
      case 'wash_bottle':
        return <WashBottleSvg equipment={equipment} isSelected={isSelected} />;
      case 'separatory_funnel':
        return (
          <SeparatoryFunnelSvg
            equipment={equipment}
            isSelected={isSelected}
            onToggleStopcock={onToggleBurette}
          />
        );
      case 'ph_paper':
        return <PhPaperSvg equipment={equipment} isSelected={isSelected} />;
      case 'condenser':
        return <CondenserSvg equipment={equipment} isSelected={isSelected} />;
      case 'sponge':
        return <SpongeSvg equipment={equipment} isSelected={isSelected} />;
      case 'flame_loop':
        return <FlameLoopSvg equipment={equipment} isSelected={isSelected} />;
      case 'battery_9v':
        return <Battery9VSvg equipment={equipment} isSelected={isSelected} />;
      case 'neon_tube':
        return (
          <NeonTubeSvg
            equipment={equipment}
            isSelected={isSelected}
            onTogglePower={onTogglePower}
          />
        );
      default:
        return <BeakerSvg equipment={equipment} isSelected={isSelected} />;
    }
  };

  const name = language === 'vi' ? equipment.name_vi : equipment.name;
  const shortName = name
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\d+\s*mL/gi, '')
    .trim()
    .slice(0, isSelected ? 18 : 13);
  const phColor = equipment.ph < 6 ? '#dc2626' : equipment.ph > 8 ? '#2563eb' : '#059669';
  const hasLiquid = equipment.isContainer && equipment.volume_ml > 0 && !equipment.isShattered;
  const solidMass_g =
    equipment.isContainer && !hasLiquid && !equipment.isShattered
      ? equipment.contents.filter(c => c.state === 's').reduce((s, c) => s + c.mass_g, 0)
      : 0;
  const hasDrySolid = solidMass_g > 0.01;

  const statusTags: string[] = [];
  if (equipment.isShattered) statusTags.push('💥');
  else {
    if (equipment.isBoiling) statusTags.push('♨️');
    else if (equipment.isBeingHeated) statusTags.push('🔥');
    if (equipment.hasGas && !equipment.isBoiling) statusTags.push('🫧');
    if (equipment.hasPrecipitate) statusTags.push('⬇');
    if (equipment.isStirred && equipment.isContainer) statusTags.push('🌀');
    if (equipment.isSealed) statusTags.push('🔒');
    if (equipment.hasSilverMirror) statusTags.push('✨');
  }

  const activelyPouring = Boolean(isPouring || equipment.isPouring);
  const tiltDeg = equipment.tilt_deg ?? (activelyPouring ? 42 : 0);
  const unmetHint = language === 'vi' ? equipment.unmetConditionHint_vi : equipment.unmetConditionHint_en;

  return (
    <div
      className="relative cursor-grab active:cursor-grabbing group"
      style={{
        width: equipment.width,
        height: equipment.height,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onSelect();
        onOpenRadialMenu?.(e.clientX, e.clientY);
      }}
      onPointerDown={(e) => {
        if (e.pointerType === 'touch' && onOpenRadialMenu) {
          const cx = e.clientX;
          const cy = e.clientY;
          longPressRef.current = window.setTimeout(() => {
            onSelect();
            onOpenRadialMenu(cx, cy);
          }, 520);
        }
      }}
      onPointerMove={() => {
        if (longPressRef.current) {
          window.clearTimeout(longPressRef.current);
          longPressRef.current = null;
        }
      }}
      onPointerUp={() => {
        if (longPressRef.current) {
          window.clearTimeout(longPressRef.current);
          longPressRef.current = null;
        }
      }}
    >
      {/* Glassware / Apparatus SVG with EXACT center pivot & smooth 60 FPS tilt interpolation */}
      <div
        className={`relative w-full h-full pointer-events-auto ${
          activelyPouring ? 'transition-transform duration-75 ease-linear' : 'transition-transform duration-200 ease-out'
        }`}
        style={{
          transform: Math.abs(tiltDeg) > 0.2 ? `rotate(${tiltDeg}deg)` : undefined,
          transformOrigin: '50% 50%',
          willChange: activelyPouring ? 'transform' : undefined,
        }}
      >
        {renderSvg()}
      </div>

      {/* Live On-Bench Burette Precision Volume & Titrated Readout Pill */}
      {equipment.type === 'burette' && (
        <div
          className="absolute top-[52%] left-[78%] z-20 px-1.5 py-0.5 rounded-md bg-slate-900/90 text-sky-200 border border-sky-400/50 text-[9px] font-mono font-bold shadow-md whitespace-nowrap pointer-events-none"
        >
          {equipment.volume_ml.toFixed(2)} mL
          {(equipment.cumulativeTitrated_ml ?? 0) > 0 && (
            <span className="ml-1 text-emerald-300">
              (Δ{(equipment.cumulativeTitrated_ml ?? 0).toFixed(2)})
            </span>
          )}
        </div>
      )}

      {/* Cross-Contamination Warning Badge on Unrinsed Probes / Pipettes */}
      {equipment.isContaminated && (
        <div
          className="absolute -top-6 left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[9px] font-bold shadow-md whitespace-nowrap pointer-events-none"
          title={language === 'vi' ? 'Nhiễm chéo — hãy xịt bình tia nước cất để tráng rửa' : 'Cross-contaminated — rinse with Wash Bottle'}
        >
          ⚠️ {language === 'vi' ? 'Cần tráng H₂O' : 'Rinse H₂O'}
        </div>
      )}

      {/* Mystery Bottle Slot Badge (Interactive Unlabeled Bottles Mode) */}
      {equipment.mysterySlot && (
        <div
          className={`absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full text-[11px] font-black shadow-md whitespace-nowrap pointer-events-none border ${
            equipment.mysteryHidden
              ? 'bg-indigo-600 text-white border-indigo-300'
              : 'bg-emerald-600 text-white border-emerald-300'
          }`}
        >
          {equipment.mysteryHidden
            ? `? Lọ ${equipment.mysterySlot}`
            : `✓ ${equipment.mysterySlot}: ${equipment.mysteryFormula ?? ''}`}
        </div>
      )}

      {/* Smart Unmet Condition Hint Chip (above selected vessel when chemistry requires heat / H2O / etc.) */}
      {isSelected && unmetHint && !activelyPouring && (
        <div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-20 px-2.5 py-1 rounded-lg bg-amber-50/95 border border-amber-300 text-[10px] font-semibold text-amber-900 shadow-sm whitespace-nowrap max-w-[240px] truncate pointer-events-none"
          title={unmetHint}
        >
          {unmetHint}
        </div>
      )}

      {/* Minimal Crisp Caption + Quick Menu Trigger (Hidden while pouring so stream stays 100% unobstructed) */}
      {!activelyPouring && (
      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 flex items-center gap-1 select-none pointer-events-auto z-10">
        <div
          className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] shadow-xs transition-colors whitespace-nowrap ${
            isSelected
              ? 'bg-slate-900 text-white border-slate-700 ring-2 ring-blue-400/50'
              : 'bg-white/92 text-slate-700 border-slate-200/85 backdrop-blur-xs'
          }`}
        >
          {(!hasLiquid || isSelected) && <span className="font-bold">{shortName}</span>}

          {hasLiquid && (
            <>
              {isSelected && <span className="text-slate-500">·</span>}
              <span className={`font-mono font-semibold ${isSelected ? 'text-sky-300' : 'text-blue-600'}`}>
                {equipment.volume_ml.toFixed(0)}mL
              </span>
              <span className={isSelected ? 'text-slate-500' : 'text-slate-300'}>·</span>
              <span className={`font-mono ${equipment.temperature_c > 50 ? 'text-orange-400 font-bold' : ''}`}>
                {equipment.temperature_c.toFixed(0)}°C
              </span>
              {isSelected && !equipment.mysteryHidden && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono font-bold text-sky-300" style={{ color: isSelected ? '#93c5fd' : phColor }}>
                    pH {equipment.ph.toFixed(1)}
                  </span>
                </>
              )}
            </>
          )}

          {hasDrySolid && (
            <>
              <span className={isSelected ? 'text-slate-500' : 'text-slate-300'}>·</span>
              <span className={`font-mono font-semibold ${isSelected ? 'text-amber-300' : 'text-amber-700'}`}>
                {solidMass_g.toFixed(1)}g
              </span>
            </>
          )}

          {statusTags.length > 0 && (
            <span className="text-[11px] leading-none tracking-tight">{statusTags.join('')}</span>
          )}
          {equipment.activeReactionProgress !== undefined && (
            <span className="inline-flex items-center gap-1 ml-0.5 text-[10px] font-mono font-bold text-amber-500">
              <span>{Math.round(equipment.activeReactionProgress * 100)}%</span>
            </span>
          )}
        </div>

        {onOpenRadialMenu && (
          <button
            type="button"
            data-interactive-control="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
              onOpenRadialMenu(e.clientX, e.clientY);
            }}
            className={`p-1.5 rounded-full border shadow-xs transition-all cursor-pointer ${
              isSelected
                ? 'flex bg-blue-600 text-white border-blue-500 hover:bg-blue-500'
                : 'hidden sm:group-hover:flex bg-white/95 text-slate-600 border-slate-200 hover:text-slate-900'
            }`}
            title={language === 'vi' ? 'Thao tác nhanh' : 'Quick actions'}
            aria-label="Open radial quick menu"
          >
            <MoreHorizontal size={13} />
          </button>
        )}
      </div>
      )}
    </div>
  );
});
EquipmentRenderer.displayName = 'EquipmentRenderer';
