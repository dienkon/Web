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
        <div className="pointer-events-auto w-full rounded-2xl border border-slate-200/95 bg-white/95 backdrop-blur-xl p-3 text-slate-800 shadow-[0_14px_34px_rgba(15,23,42,0.12)] space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <span
                className="w-3 h-3 mt-0.5 rounded-full shrink-0 border border-slate-300/80 shadow-xs"
                style={{
                  backgroundColor: displayReaction.primaryColor,
                  boxShadow: `0 0 8px ${displayReaction.primaryColor}80`,
                }}
              />
              <span className="text-xs font-bold leading-snug text-slate-900">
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
              className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-0.5 rounded cursor-pointer"
            >
              <X size={13} />
            </button>
          </div>

          {/* Equation pill */}
          <div className="rounded-lg bg-amber-50/90 border border-amber-200/80 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-900 break-words">
            {displayReaction.equation}
          </div>

          {/* Visual 380–780 nm Atomic Emission Spectrum Bar */}
          {displayReaction.spectralLines_nm.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono">
                <span>{t('Emission Spectrum (380–780 nm)', uiText('Phổ vạch phát xạ (380–780 nm)'))}</span>
                <span className="text-sky-700 font-semibold">
                  {displayReaction.spectralLines_nm.map(w => `${w} nm`).join(' · ')}
                </span>
              </div>
              <div className="relative h-3.5 rounded-md overflow-hidden bg-slate-900 border border-slate-300/90">
                <div
                  className="absolute inset-0 opacity-30"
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
                <p className="text-[10px] text-indigo-700 font-medium">
                  {t('Cobalt glass absorbs the 589 nm Na⁺ line.', uiText('🔮 Kính lọc Coban đang hấp thụ vạch vàng 589 nm của Na⁺!'))}
                </p>
              )}
              {cobaltGlassActive && displayReaction.cobaltBehavior === 'enhanced' && (
                <p className="text-[10px] text-purple-700 font-medium">
                  {t('Cobalt glass unmasks the violet K⁺ emission!', uiText('🔮 Kính lọc Coban làm nổi bật sắc tím hoa cà của K⁺!'))}
                </p>
              )}
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-slate-600">
            {vi ? displayReaction.observation_vi : displayReaction.observation_en}
          </p>

          {displayReaction.safetyNote_vi && (
            <div className="flex items-start gap-1.5 rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[10px] text-rose-800 leading-snug">
              <AlertTriangle size={13} className="text-rose-600 shrink-0 mt-0.5" />
              <span>{vi ? displayReaction.safetyNote_vi : displayReaction.safetyNote_en}</span>
            </div>
          )}
        </div>
      )}

      {/* Expandable Flame-Test Quick Lab Tray */}
      {expanded && (
        <div className="pointer-events-auto w-full rounded-2xl border border-slate-200/95 bg-white/95 backdrop-blur-xl p-3 text-slate-800 shadow-[0_14px_34px_rgba(15,23,42,0.12)] space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700">
              <Sparkles size={13} className="text-amber-500" />
              <span>{t('Quick Flame Reactions', uiText('Thử nhanh phản ứng với lửa'))}</span>
            </div>
            <span className="text-[10px] text-slate-500">
              {t('Or drag from catalog → burner', uiText('Hoặc kéo chất từ kho → đèn cồn'))}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_FLAME_SAMPLES.map(sample => (
              <button
                key={sample.formula}
                type="button"
                onClick={() => handleQuickSample(sample.formula)}
                className="flex items-center gap-2 rounded-lg border border-slate-200/90 bg-slate-50/80 hover:bg-amber-50/70 hover:border-amber-300 px-2 py-1.5 text-left text-[11px] font-medium text-slate-800 transition-all active:scale-95 cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-300/80"
                  style={{ backgroundColor: sample.swatch, boxShadow: `0 0 6px ${sample.swatch}70` }}
                />
                <span className="truncate">{vi ? sample.label_vi : sample.label_en}</span>
              </button>
            ))}
          </div>

          {/* Fuel bar + multi-burner picker */}
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/80 text-[10px] text-slate-600">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Fuel size={12} className={fuelPct < 20 ? 'text-rose-500 animate-pulse' : 'text-sky-600'} />
              <div className="flex-1 h-1.5 rounded-full bg-slate-200/90 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${fuelPct < 20 ? 'bg-rose-500' : 'bg-sky-500'}`}
                  style={{ width: `${fuelPct}%` }}
                />
              </div>
              <span className="font-mono text-[10px] font-semibold text-slate-700 shrink-0">{fuel.toFixed(0)}/{maxFuel} mL</span>
            </div>
            <button
              type="button"
              onClick={() => useAppStore.getState().refillBurner(activeBurnerId, 60)}
              className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 font-bold text-[10px] transition-colors cursor-pointer shrink-0"
              title={t('Refill ethanol safely (burner must be off)', uiText('Nạp thêm cồn 96° (cần tắt đèn trước)'))}
            >
              + {t('Refill', uiText('Nạp cồn'))}
            </button>
          </div>

          {burnerIds.length > 1 && (
            <div className="flex items-center gap-1 flex-wrap pt-1.5 border-t border-slate-200/80">
              {burnerIds.map((bid, idx) => (
                <button
                  key={bid}
                  type="button"
                  onClick={() => useAppStore.getState().setSelectedBurnerId(bid)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    bid === activeBurnerId
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
      <div
        className={`pointer-events-auto flex items-center gap-1.5 rounded-full backdrop-blur-xl px-2 py-1.5 whitespace-nowrap transition-all ${
          isLit
            ? 'border border-amber-300/90 bg-white/95 text-slate-800 shadow-[0_10px_28px_rgba(245,158,11,0.18)]'
            : expanded
              ? 'border border-slate-300/90 bg-white/95 text-slate-800 shadow-[0_10px_28px_rgba(15,23,42,0.12)]'
              : 'border border-slate-200/90 bg-white/92 text-slate-700 shadow-sm hover:bg-white'
        }`}
      >
        {/* Big One-Click Ignite / Snuff Toggle */}
        <button
          type="button"
          data-testid="burner-quick-toggle"
          onClick={() => useAppStore.getState().toggleBurner(activeBurnerId)}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer ${
            isLit
              ? 'bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-sm shadow-orange-500/25'
              : 'bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200/80'
          }`}
          title={t('Ignite or snuff alcohol burner (Shortcut: B)', uiText('Bật hoặc đậy nắp tắt đèn cồn (Phím tắt: B)'))}
        >
          {isLit ? <Flame size={14} className="animate-pulse" /> : <FlameKindling size={14} className="text-orange-500" />}
          <span>{isLit ? t('Snuff', uiText('Tắt đèn')) : t('Burner', uiText('Đèn cồn'))}</span>
          <kbd className={`hidden sm:inline-block rounded px-1 py-0.2 text-[9px] font-mono ${
            isLit ? 'bg-white/20 text-white' : 'bg-white text-orange-600 border border-orange-200/80'
          }`}>B</kbd>
        </button>

        {/* Wick Power, Cobalt Glass & Focus appear cleanly when lit or expanded */}
        {(isLit || expanded) && (
          <>
            <div className="flex items-center gap-0.5 rounded-full bg-slate-100 border border-slate-200/90 px-1.5 py-0.5">
              <button
                type="button"
                aria-label={t('Lower wick', uiText('Giảm lửa'))}
                disabled={burner.intensity <= 1}
                onClick={() => useAppStore.getState().setBurnerIntensity(activeBurnerId, burner.intensity - 1)}
                className="p-1 rounded-full hover:bg-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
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
                        ? (isLit ? 'bg-amber-500 shadow-[0_0_5px_#f59e0b]' : 'bg-sky-500')
                        : 'bg-slate-300'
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
                className="p-1 rounded-full hover:bg-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
              >
                <Plus size={11} />
              </button>
              <span className={`ml-0.5 pr-1 font-mono text-[10px] font-bold ${isLit ? 'text-amber-700' : 'text-slate-500'}`}>
                {tempDisplay}°
              </span>
            </div>

            <button
              type="button"
              data-testid="cobalt-glass-toggle"
              aria-pressed={cobaltGlassActive}
              onClick={() => useAppStore.getState().toggleCobaltGlass()}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                cobaltGlassActive
                  ? 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-300'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80'
              }`}
              title={t('Cobalt Glass optical filter — blocks 589 nm Na⁺ glare to view K⁺ lilac (C)', uiText('Kính lọc Coban — chặn ánh vàng 589 nm Na⁺ để soi tím K⁺ (Phím C)'))}
            >
              <Eye size={13} />
              <span className="hidden md:inline">{t('Cobalt', uiText('Coban'))}</span>
            </button>

            <button
              type="button"
              onClick={() => useAppStore.getState().focusBurner(activeBurnerId)}
              className="p-1.5 rounded-full bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-700 border border-slate-200/80 transition-colors cursor-pointer"
              title={t('Focus camera on burner', uiText('Tập trung góc nhìn vào đèn cồn'))}
              aria-label={t('Focus camera on burner', uiText('Tập trung góc nhìn vào đèn cồn'))}
            >
              <Focus size={13} />
            </button>
          </>
        )}

        {/* Expand Quick Flame Lab Samples */}
        <button
          type="button"
          data-testid="flame-lab-expand"
          aria-expanded={expanded}
          onClick={() => setExpanded(prev => !prev)}
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            expanded
              ? 'bg-amber-50 text-amber-700 border border-amber-300'
              : isLit
                ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200'
                : 'bg-slate-100/90 hover:bg-slate-200/80 text-slate-600'
          }`}
          title={t('Flame test & quick reactions tray', uiText('Mở khay thử phản ứng ngọn lửa & nạp cồn'))}
        >
          <Beaker size={12} />
          <span className="hidden sm:inline">{t('Flame Lab', uiText('Thử lửa'))}</span>
          {expanded ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
        </button>
      </div>
    </div>
  );
});
