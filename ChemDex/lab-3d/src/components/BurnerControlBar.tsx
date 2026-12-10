import React, { useMemo, useState } from 'react';
import {
  Flame, FlameKindling, Fuel, Eye, Sparkles, ChevronUp, ChevronDown,
  Focus, Minus, Plus, AlertTriangle, X, Beaker
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useLabTour } from '../store/useLabTour';
import { burnerIsBurning } from '../engine/burnerEnergy';
import { QUICK_FLAME_SAMPLES } from '../engine/burnerFlameReactions';
import { uiText } from '../utils/uiText';

function wavelengthToPercent(nm: number): number {
  return Math.max(2, Math.min(98, ((nm - 380) / (780 - 380)) * 100));
}

function wavelengthToColor(nm: number): string {
  if (nm < 440) return '#a855f7';
  if (nm < 490) return '#3b82f6';
  if (nm < 520) return '#06b6d4';
  if (nm < 565) return '#22c55e';
  if (nm < 595) return '#facc15';
  if (nm < 625) return '#f97316';
  return '#ef4444';
}

export const BurnerControlBar = React.memo(function BurnerControlBar() {
  const tourActive = useLabTour(s => s.active);
  const isPresentationMode = useAppStore(s => s.isPresentationMode);
  const language = useAppStore(s => s.language);
  const burnerIds = useAppStore(s => s.burnerIds);
  const selectedBurnerId = useAppStore(s => s.selectedBurnerId);
  const cobaltGlassActive = useAppStore(s => s.cobaltGlassActive);
  const lastBurnerReaction = useAppStore(s => s.lastBurnerReaction);

  const activeBurnerId = useMemo(() => {
    if (selectedBurnerId && burnerIds.includes(selectedBurnerId)) return selectedBurnerId;
    return burnerIds[0] ?? null;
  }, [selectedBurnerId, burnerIds]);

  const burner = useAppStore(s => (activeBurnerId ? s.burners[activeBurnerId] : undefined));
  const [expanded, setExpanded] = useState(false);
  const [dismissedReactionTs, setDismissedReactionTs] = useState<number | null>(null);

  if (tourActive || isPresentationMode || !burner || !activeBurnerId) return null;

  const vi = language !== 'en';
  const t = (en: string, viStr: string) => (vi ? viStr : en);
  const isLit = burnerIsBurning(burner);
  const fuel = burner.fuelLevel_ml ?? 120;
  const maxFuel = burner.maxFuel_ml ?? 150;
  const fuelPct = Math.max(0, Math.min(100, (fuel / maxFuel) * 100));
  const activeReaction = burner.activeReaction;
  const displayReaction = activeReaction
    ?? (lastBurnerReaction && lastBurnerReaction.burnerId === activeBurnerId && dismissedReactionTs !== lastBurnerReaction.timestamp
      ? lastBurnerReaction.reaction
      : null);

  const tempDisplay = isLit
    ? Math.round(activeReaction ? activeReaction.peakTemp_c : (burner.tempOutput_c ?? 320 + burner.intensity * 45))
    : 25;

  const handleQuickSample = (formula: string) => {
    const store = useAppStore.getState();
    const current = store.burners[activeBurnerId];
    if (!current) return;
    if (!burnerIsBurning(current)) {
      if ((current.fuelLevel_ml ?? 0) <= 0.1) {
        store.refillBurner(activeBurnerId, 100);
      }
      store.toggleBurner(activeBurnerId);
    }
    store.applyChemicalToBurner(activeBurnerId, formula, { source: 'quick' });
  };

  return (
    <div
      data-testid="burner-control-dock"
      className="absolute bottom-3 right-3 z-20 flex flex-col items-end gap-2 pointer-events-none max-w-[min(94vw,430px)]"
    >
      {/* Active Flame Reaction & Emission Spectrum Mini-Card */}
      {(displayReaction && (expanded || activeReaction || displayReaction.isDangerous)) && (
        <div className="pointer-events-auto w-full rounded-2xl border border-slate-700/80 bg-slate-950/92 backdrop-blur-md p-3 text-slate-100 shadow-2xl space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <span
                className="w-3 h-3 mt-0.5 rounded-full shrink-0 border border-white/40 shadow-sm"
                style={{
                  backgroundColor: displayReaction.primaryColor,
                  boxShadow: `0 0 10px ${displayReaction.primaryColor}`,
                }}
              />
              <span className="text-xs font-bold leading-snug">
                {vi ? displayReaction.name_vi : displayReaction.name_en}
              </span>
            </div>
            <button
              type="button"
              aria-label={t('Dismiss flame card', uiText('Đóng thẻ phản ứng lửa'))}
              onClick={() => {
                if (activeReaction) useAppStore.getState().clearBurnerReaction(activeBurnerId);
                if (lastBurnerReaction) setDismissedReactionTs(lastBurnerReaction.timestamp);
              }}
              className="text-slate-400 hover:text-white p-0.5 rounded cursor-pointer"
            >
              <X size={13} />
            </button>
          </div>

          {/* Equation pill */}
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 font-mono text-[11px] text-amber-200 break-words">
            {displayReaction.equation}
          </div>

          {/* Visual 380–780 nm Atomic Emission Spectrum Bar */}
          {displayReaction.spectralLines_nm.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[9px] text-slate-400 font-mono">
                <span>{t('Emission Spectrum (380–780 nm)', uiText('Phổ vạch phát xạ (380–780 nm)'))}</span>
                <span className="text-cyan-300">
                  {displayReaction.spectralLines_nm.map(w => `${w} nm`).join(' · ')}
                </span>
              </div>
              <div className="relative h-3.5 rounded-md overflow-hidden bg-slate-950 border border-slate-700/80">
                <div
                  className="absolute inset-0 opacity-25"
                  style={{
                    background: 'linear-gradient(90deg, #4c1d95 0%, #2563eb 20%, #06b6d4 35%, #22c55e 50%, #eab308 62%, #f97316 74%, #dc2626 95%)',
                  }}
                />
                {displayReaction.spectralLines_nm.map((nm, idx) => {
                  const suppressed = cobaltGlassActive && displayReaction.cobaltBehavior === 'masked';
                  return (
                    <span
                      key={`${nm}-${idx}`}
                      style={{
                        left: `${wavelengthToPercent(nm)}%`,
                        backgroundColor: wavelengthToColor(nm),
                        boxShadow: suppressed ? 'none' : `0 0 8px 1px ${wavelengthToColor(nm)}`,
                        opacity: suppressed ? 0.16 : 1,
                      }}
                      className="absolute top-0 bottom-0 w-1 -translate-x-1/2 transition-opacity"
                      title={`${nm} nm`}
                    />
                  );
                })}
              </div>
              {cobaltGlassActive && displayReaction.cobaltBehavior === 'masked' && (
                <p className="text-[10px] text-indigo-300">
                  {t('Cobalt glass absorbs the 589 nm Na⁺ line.', uiText('🔮 Kính lọc Coban đang hấp thụ vạch vàng 589 nm của Na⁺!'))}
                </p>
              )}
              {cobaltGlassActive && displayReaction.cobaltBehavior === 'enhanced' && (
                <p className="text-[10px] text-purple-300">
                  {t('Cobalt glass unmasks the violet K⁺ emission!', uiText('🔮 Kính lọc Coban làm nổi bật sắc tím hoa cà của K⁺!'))}
                </p>
              )}
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-slate-300">
            {vi ? displayReaction.observation_vi : displayReaction.observation_en}
          </p>

          {displayReaction.safetyNote_vi && (
            <div className="flex items-start gap-1.5 rounded-lg bg-rose-950/70 border border-rose-500/40 px-2.5 py-1.5 text-[10px] text-rose-200 leading-snug">
              <AlertTriangle size={13} className="text-rose-400 shrink-0 mt-0.5" />
              <span>{vi ? displayReaction.safetyNote_vi : displayReaction.safetyNote_en}</span>
            </div>
          )}
        </div>
      )}

      {/* Expandable Flame-Test Quick Lab Tray */}
      {expanded && (
        <div className="pointer-events-auto w-full rounded-2xl border border-slate-700/80 bg-slate-900/95 backdrop-blur-md p-3 text-slate-100 shadow-2xl space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <Sparkles size={13} />
              <span>{t('Quick Flame Reactions', uiText('Thử nhanh phản ứng với lửa'))}</span>
            </div>
            <span className="text-[10px] text-slate-400">
              {t('Or drag from catalog → burner', uiText('Hoặc kéo chất từ kho → đèn cồn'))}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_FLAME_SAMPLES.map(sample => (
              <button
                key={sample.formula}
                type="button"
                onClick={() => handleQuickSample(sample.formula)}
                className="flex items-center gap-2 rounded-lg border border-slate-700/70 bg-slate-800/80 hover:bg-slate-700/90 hover:border-amber-400/50 px-2 py-1.5 text-left text-[11px] font-medium text-slate-100 transition-all active:scale-95 cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40"
                  style={{ backgroundColor: sample.swatch, boxShadow: `0 0 6px ${sample.swatch}` }}
                />
                <span className="truncate">{vi ? sample.label_vi : sample.label_en}</span>
              </button>
            ))}
          </div>

          {/* Fuel bar + multi-burner picker */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800 text-[10px] text-slate-300">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Fuel size={12} className={fuelPct < 20 ? 'text-rose-400 animate-pulse' : 'text-sky-400'} />
              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${fuelPct < 20 ? 'bg-rose-500' : 'bg-sky-400'}`}
                  style={{ width: `${fuelPct}%` }}
                />
              </div>
              <span className="font-mono text-[10px] shrink-0">{fuel.toFixed(0)}/{maxFuel} mL</span>
            </div>
            <button
              type="button"
              onClick={() => useAppStore.getState().refillBurner(activeBurnerId, 60)}
              className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-bold text-[10px] transition-colors cursor-pointer shrink-0"
              title={t('Refill ethanol safely (burner must be off)', uiText('Nạp thêm cồn 96° (cần tắt đèn trước)'))}
            >
              + {t('Refill', uiText('Nạp cồn'))}
            </button>
          </div>

          {burnerIds.length > 1 && (
            <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-slate-800">
              {burnerIds.map((bid, idx) => (
                <button
                  key={bid}
                  type="button"
                  onClick={() => useAppStore.getState().setSelectedBurnerId(bid)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    bid === activeBurnerId
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {t(`Burner #${idx + 1}`, uiText(`Đèn #${idx + 1}`))}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Compact Always-Easy Burner Control Strip */}
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-900/92 backdrop-blur-md px-2 py-1.5 text-white shadow-2xl whitespace-nowrap">
        {/* Big One-Click Ignite / Snuff Toggle */}
        <button
          type="button"
          data-testid="burner-quick-toggle"
          onClick={() => useAppStore.getState().toggleBurner(activeBurnerId)}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer ${
            isLit
              ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-lg shadow-orange-500/30 hover:brightness-110'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600/80'
          }`}
          title={t('Ignite or snuff alcohol burner (Shortcut: B)', uiText('Bật hoặc đậy nắp tắt đèn cồn (Phím tắt: B)'))}
        >
          {isLit ? <Flame size={15} className="animate-pulse" /> : <FlameKindling size={15} className="text-amber-400" />}
          <span>{isLit ? t('Snuff', uiText('Tắt đèn')) : t('Ignite', uiText('Bật đèn cồn'))}</span>
          <kbd className={`hidden sm:inline-block rounded px-1 py-0.2 text-[9px] font-mono ${
            isLit ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-950 text-slate-400'
          }`}>B</kbd>
        </button>

        {/* Wick Power Step Controls */}
        <div className="flex items-center gap-0.5 rounded-xl bg-slate-800/90 border border-slate-700/60 px-1 py-1">
          <button
            type="button"
            aria-label={t('Lower wick', uiText('Giảm lửa'))}
            disabled={burner.intensity <= 1}
            onClick={() => useAppStore.getState().setBurnerIntensity(activeBurnerId, burner.intensity - 1)}
            className="p-1 rounded-lg hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
          >
            <Minus size={11} />
          </button>
          <div className="flex items-center gap-0.5 px-0.5" title={`${t('Wick level', uiText('Mức bấc'))}: ${burner.intensity}/5 · ${tempDisplay} °C`}>
            {[1, 2, 3, 4, 5].map(lvl => (
              <button
                key={lvl}
                type="button"
                aria-label={`${t('Wick', uiText('Bấc'))} ${lvl}`}
                onClick={() => useAppStore.getState().setBurnerIntensity(activeBurnerId, lvl)}
                className={`w-1.5 rounded-full transition-all cursor-pointer ${
                  lvl <= burner.intensity
                    ? (isLit ? 'bg-amber-400 shadow-[0_0_6px_#f59e0b]' : 'bg-sky-400/70')
                    : 'bg-slate-700'
                }`}
                style={{ height: `${8 + lvl * 2}px` }}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label={t('Raise wick', uiText('Tăng lửa'))}
            disabled={burner.intensity >= 5}
            onClick={() => useAppStore.getState().setBurnerIntensity(activeBurnerId, burner.intensity + 1)}
            className="p-1 rounded-lg hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
          >
            <Plus size={11} />
          </button>
          <span className={`ml-0.5 pr-1 font-mono text-[10px] font-bold ${isLit ? 'text-amber-300' : 'text-slate-400'}`}>
            {tempDisplay}°
          </span>
        </div>

        {/* Cobalt Glass Optical Lens Button */}
        <button
          type="button"
          data-testid="cobalt-glass-toggle"
          aria-pressed={cobaltGlassActive}
          onClick={() => useAppStore.getState().toggleCobaltGlass()}
          className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
            cobaltGlassActive
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/40 ring-1 ring-indigo-300'
              : 'bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700/70'
          }`}
          title={t('Cobalt Glass optical filter — blocks 589 nm Na⁺ glare to view K⁺ lilac (C)', uiText('Kính lọc Coban — chặn ánh vàng 589 nm Na⁺ để soi tím K⁺ (Phím C)'))}
        >
          <Eye size={13} />
          <span className="hidden md:inline">{t('Cobalt', uiText('Coban'))}</span>
        </button>

        {/* Focus Camera on Burner */}
        <button
          type="button"
          onClick={() => useAppStore.getState().focusBurner(activeBurnerId)}
          className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 border border-slate-700/70 transition-colors cursor-pointer"
          title={t('Focus camera on burner', uiText('Tập trung góc nhìn vào đèn cồn'))}
          aria-label={t('Focus camera on burner', uiText('Tập trung góc nhìn vào đèn cồn'))}
        >
          <Focus size={14} />
        </button>

        {/* Expand Quick Flame Lab Samples */}
        <button
          type="button"
          data-testid="flame-lab-expand"
          aria-expanded={expanded}
          onClick={() => setExpanded(prev => !prev)}
          className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            expanded
              ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
              : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700/70'
          }`}
          title={t('Flame test & quick reactions tray', uiText('Mở khay thử phản ứng ngọn lửa & nạp cồn'))}
        >
          <Beaker size={13} />
          <span className="hidden sm:inline">{t('Flame Lab', uiText('Thử lửa'))}</span>
          {expanded ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
        </button>
      </div>
    </div>
  );
});
