import { AluminumGelMeter } from './AluminumGelMeter';
import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  ChevronDown,
  ChevronRight,
  Trash2,
  Flame,
  Snowflake,
  Atom,
  AlertTriangle,
  Wind,
  Zap,
  Filter,
  FlaskConical,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { ReactionHistoryEntry } from '../types/chemistry';
import { ChemicalEquationCard, ChemicalFormula } from './ChemicalEquationView';
import { detectLiveChainedReactions } from '../engine/chainedReactions';
import { getSubstanceScienceSummary } from '../data/reactionScienceData';
import { isSodiumWaterReaction } from '../science/sodiumWater';
import { uiText } from '../utils/uiText';

interface ReactionEntryCardProps {
  entry: ReactionHistoryEntry;
  defaultExpanded: boolean;
  language: 'en' | 'vi';
}

const ReactionEntryCard = React.memo(function ReactionEntryCard({
  entry,
  defaultExpanded,
  language,
}: ReactionEntryCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [selectedSpecies, setSelectedSpecies] = useState<string | null>(null);
  const vessel = useAppStore(state => state.vessels[entry.vesselId] ?? null);
  const kinetics = useAppStore(state => state.activeKinetics[entry.vesselId] ?? null);
  const interruptedSodium = entry.status === 'interrupted' && isSodiumWaterReaction(entry.reactionId);
  const setSelectedVesselId = useAppStore(state => state.setSelectedVesselId);

  const isEn = language === 'en';
  const t = (en: string, vi: string) => (isEn ? en : vi);

  const chainedSteps = useMemo(
    () => (expanded ? detectLiveChainedReactions(vessel, kinetics) : []),
    [expanded, vessel, kinetics],
  );

  const speciesList = useMemo(() => {
    const all = [...entry.reactants, ...entry.products];
    return Array.from(new Set(all.filter(Boolean))).slice(0, 8);
  }, [entry.reactants, entry.products]);

  const activeSpeciesSummary = useMemo(
    () => (selectedSpecies ? getSubstanceScienceSummary(selectedSpecies) : null),
    [selectedSpecies],
  );

  const deltaH = entry.deltaH_kJ;
  const isExothermic = typeof deltaH === 'number' && deltaH < 0;
  const isEndothermic = typeof deltaH === 'number' && deltaH > 0;
  const classification = isEn ? entry.classification_en : entry.classification_vi;
  const conditionText = isEn ? entry.condition_en : entry.condition_vi;
  const mechanismText = isEn ? entry.mechanism_en : entry.mechanism_vi;

  return (
    <article
      data-testid={`reaction-journal-entry-${entry.sequence}`}
      className={`rounded-xl border transition-all overflow-hidden ${
        expanded
          ? 'border-blue-300/90 bg-white shadow-sm'
          : 'border-slate-200 bg-slate-50/75 hover:border-slate-300'
      }`}
    >
      {/* Clickable Header */}
      <button
        type="button"
        onClick={() => setExpanded(prev => !prev)}
        className="w-full text-left px-3 py-2.5 flex items-start gap-2 hover:bg-slate-50/90 transition-colors"
      >
        <span className="mt-0.5 text-slate-400 shrink-0">
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-md bg-sky-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
              #{entry.sequence}
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                setSelectedVesselId(entry.vesselId);
              }}
              className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
              title={t('Select this vessel', uiText('Chọn bình này'))}
            >
              <FlaskConical size={10} />
              {entry.vesselName}
            </span>
            {entry.status === 'running' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {t('Active', uiText('Đang diễn ra'))}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-600">
                {entry.status === 'interrupted' ? t('Glass broke', uiText('Bình đã vỡ')) : t('Done', uiText('Hoàn tất'))}
              </span>
            )}
            {entry.source === 'gas_tube' && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-cyan-100 px-1.5 py-0.5 text-[9.5px] font-bold text-cyan-800">
                <Wind size={9} />
                {t('Gas Tube', uiText('Ống dẫn khí'))}
              </span>
            )}
            {entry.source === 'chained' && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800">
                <Zap size={9} />
                {t('Chained', uiText('Dây chuyền'))}
              </span>
            )}
          </div>

          <div className="font-mono text-[11px] font-bold text-slate-800 leading-snug break-words">
            <ChemicalFormula formula={entry.equation} />
          </div>

          {classification && (
            <div className="text-[10px] font-medium text-indigo-600 truncate">
              {classification}
            </div>
          )}
        </div>
      </button>

      {/* Expanded Full Scientific Card */}
      {expanded && (
        <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-slate-100 text-xs">
          {/* Summary */}
          {entry.summary && (
            <p className="text-[11.5px] font-semibold text-slate-800 leading-relaxed bg-slate-50 rounded-lg px-2.5 py-2 border border-slate-200/70">
              {interruptedSodium
                ? t('The vessel broke during the reaction. Remaining material was transferred to the bench.',
                  uiText('Bình vỡ khi Na phản ứng với nước. Phần chất còn lại đã tràn ra bàn.'))
                : entry.summary}
            </p>
          )}

          {/* Balanced Molecular + Ionic + Redox + Stoichiometry Card */}
          <ChemicalEquationCard
            equation={entry.equation}
            ionicEquation={entry.ionicEquation}
            deltaH_kJ={entry.deltaH_kJ ?? undefined}
            vessel={vessel}
            language={language}
            theme="light"
          />

          {/* Thermodynamics & Conditions Badges */}
          <div className="grid grid-cols-3 gap-1.5 text-[10.5px]">
            <div className={`rounded-lg border px-2 py-1.5 ${
              isExothermic
                ? 'bg-orange-50/80 border-orange-200 text-orange-900'
                : isEndothermic
                  ? 'bg-sky-50/80 border-sky-200 text-sky-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}>
              <div className="text-[9px] uppercase tracking-wider opacity-70 font-bold flex items-center gap-0.5">
                {isExothermic ? <Flame size={10} /> : isEndothermic ? <Snowflake size={10} /> : null}
                ΔH°
              </div>
              <div className="font-mono font-bold mt-0.5">
                {typeof deltaH === 'number'
                  ? `${deltaH > 0 ? '+' : ''}${deltaH} kJ`
                  : '—'}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-slate-800">
              <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                {t('Temp', uiText('Nhiệt độ'))}
              </div>
              <div className="font-mono font-bold mt-0.5">
                {entry.status === 'running' && vessel && entry.tempBefore !== undefined
                  ? `${entry.tempBefore.toFixed(0)}→${vessel.temperature_c.toFixed(1)}°C`
                  : entry.tempBefore !== undefined && entry.tempAfter !== undefined
                  ? `${entry.tempBefore.toFixed(0)}→${entry.tempAfter.toFixed(0)}°C`
                  : `${(vessel?.temperature_c ?? 25).toFixed(1)}°C`}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-slate-800">
              <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">pH</div>
              <div className="font-mono font-bold mt-0.5">
                {entry.reactionId === 'carbon_snake_sucrose' ? '—'
                  : entry.status === 'running' && vessel && entry.phBefore !== undefined && Number.isFinite(vessel.ph)
                  ? `${entry.phBefore.toFixed(1)}→${vessel.ph.toFixed(1)}`
                  : entry.phBefore !== undefined && entry.phAfter !== undefined
                  ? `${entry.phBefore.toFixed(1)}→${entry.phAfter.toFixed(1)}`
                  : (vessel?.ph ?? 7).toFixed(1)}
              </div>
            </div>
          </div>

          {/* Activation Conditions */}
          {conditionText && (
            <div className="rounded-lg bg-amber-50/60 border border-amber-200/70 px-2.5 py-1.5 text-[11px] text-amber-950">
              <span className="font-bold">{t('Condition', uiText('Điều kiện'))}: </span>
              {conditionText}
            </div>
          )}

          {/* Real-world Observable Phenomena */}
          {!interruptedSodium && entry.observableChanges && (
            <div className="space-y-1">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t('Physical Phenomena', uiText('Hiện tượng quan sát được'))}
              </h4>
              <p className="rounded-lg bg-blue-50/55 border border-blue-100 px-2.5 py-2 text-[11px] text-slate-700 leading-relaxed">
                {entry.observableChanges}
              </p>
            </div>
          )}

          {/* Scientific Mechanism */}
          {mechanismText && (
            <div className="space-y-1">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t('Chemical Mechanism & Structure', uiText('Cơ chế & Bản chất khoa học'))}
              </h4>
              <p className="rounded-lg bg-indigo-50/55 border border-indigo-100 px-2.5 py-2 text-[11px] text-slate-700 leading-relaxed">
                {mechanismText}
              </p>
            </div>
          )}

          {/* Live Chained / Concurrent Reactions */}
          {chainedSteps.length > 0 && (
            <div className="space-y-1.5" data-testid="sidebar-chained-reactions">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t('Concurrent & Chained Steps', uiText('Phản ứng đồng thời & dây chuyền'))}
              </h4>
              <div className="space-y-1.5">
                {chainedSteps.map(step => (
                  <div
                    key={step.id}
                    className={`p-2 rounded-lg border space-y-1 ${
                      step.tone === 'amber'
                        ? 'bg-amber-50/85 border-amber-200 text-amber-950'
                        : step.tone === 'rose'
                          ? 'bg-pink-50/85 border-pink-200 text-pink-950'
                          : step.tone === 'emerald'
                            ? 'bg-emerald-50/85 border-emerald-200 text-emerald-950'
                            : 'bg-cyan-50/85 border-cyan-200 text-cyan-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase">
                        ⚡ {isEn ? step.stageLabel_en : step.stageLabel_vi}
                      </span>
                      {step.active && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/80 text-slate-800">
                          {t('Live', uiText('Đang xảy ra'))}
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[10.5px] font-bold bg-white/75 rounded px-2 py-1">
                      {step.equation}
                    </div>
                    <p className="text-[10.5px] leading-snug opacity-90">
                      {isEn ? step.detail_en : step.detail_vi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Species Structural & Physical Data Chips */}
          {speciesList.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Atom size={11} className="text-sky-500" />
                {t('Species Structure & Data (Click to inspect)', uiText('Cấu tạo & thông số từng chất (nhấp để xem)'))}
              </h4>
              <div className="flex flex-wrap gap-1">
                {speciesList.map(formula => {
                  const active = selectedSpecies === formula;
                  return (
                    <button
                      key={formula}
                      type="button"
                      onClick={() => setSelectedSpecies(active ? null : formula)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-mono font-semibold border transition-colors ${
                        active
                          ? 'border-sky-500 bg-sky-50 text-sky-900 shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <ChemicalFormula formula={formula} />
                    </button>
                  );
                })}
              </div>

              {activeSpeciesSummary && (
                <div
                  data-testid="species-science-detail-card"
                  className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5 space-y-1 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      {isEn ? activeSpeciesSummary.name_en : activeSpeciesSummary.name_vi}
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-sky-700 border border-sky-200">
                      {isEn ? activeSpeciesSummary.phaseLabel_en : activeSpeciesSummary.phaseLabel_vi}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-slate-700 leading-snug">
                    {isEn ? activeSpeciesSummary.crystalOrBond_en : activeSpeciesSummary.crystalOrBond_vi}
                  </p>
                  <div className="font-mono text-[10px] text-sky-900 bg-white/80 rounded px-2 py-1 border border-sky-100">
                    {isEn ? activeSpeciesSummary.physicalConstants_en : activeSpeciesSummary.physicalConstants_vi}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Safety Warning */}
          {(entry.isDangerous || entry.safetyNotes) && (
            <div className="rounded-lg border border-rose-200 bg-rose-50/80 px-2.5 py-2 text-[11px] text-rose-900 flex items-start gap-2">
              <AlertTriangle size={14} className="text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-snug">
                <span className="font-bold">{t('Safety Note', uiText('Cảnh báo an toàn'))}: </span>
                {entry.safetyNotes || t('Hazardous reaction — wear goggles and use fume hood.', uiText('Phản ứng nguy hiểm — cần đeo kính bảo hộ và thao tác cẩn thận.'))}
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
});

export const ReactionJournalPanel = React.memo(function ReactionJournalPanel() {
  const reactionHistory = useAppStore(state => state.reactionHistory);
  const clearReactionHistory = useAppStore(state => state.clearReactionHistory);
  const isMixing = useAppStore(state => state.isMixing);
  const mixError = useAppStore(state => state.mixError);
  const selectedVesselId = useAppStore(state => state.selectedVesselId);
  const language = useAppStore(state => state.language);

  const [onlySelectedVessel, setOnlySelectedVessel] = useState(false);

  const t = (en: string, vi: string) => (language === 'en' ? en : vi);

  const visibleEntries = useMemo(() => {
    if (!onlySelectedVessel || !selectedVesselId) return reactionHistory;
    return reactionHistory.filter(e => e.vesselId === selectedVesselId);
  }, [reactionHistory, onlySelectedVessel, selectedVesselId]);

  return (
    <div className="space-y-3" data-testid="reaction-journal-panel">
      <AluminumGelMeter />
      {/* Sticky Journal Header */}
      {reactionHistory.length > 0 && (
        <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
          <div className="flex items-center gap-1.5">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              {t('Reaction Journal', uiText('Nhật ký phản ứng'))}
            </span>
            <span className="rounded-full bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-700">
              {visibleEntries.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {selectedVesselId && (
              <button
                type="button"
                onClick={() => setOnlySelectedVessel(v => !v)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold border transition-colors ${
                  onlySelectedVessel
                    ? 'border-blue-400 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
                title={t('Filter by selected vessel', uiText('Chỉ xem phản ứng của bình đang chọn'))}
              >
                <Filter size={10} />
                {onlySelectedVessel ? t('Selected', uiText('Bình này')) : t('All', uiText('Tất cả'))}
              </button>
            )}
            <button
              type="button"
              onClick={clearReactionHistory}
              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
              title={t('Clear journal', uiText('Xóa nhật ký phản ứng'))}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      )}

      {isMixing && (
        <div className="flex flex-col items-center justify-center py-6">
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-2" />
          <p className="text-xs text-slate-500 font-medium animate-pulse">
            {t('Analyzing chemical dynamics...', uiText('Đang tính toán động học phản ứng...'))}
          </p>
        </div>
      )}

      {mixError && (
        <div className="p-3 bg-red-50 text-red-600 text-xs rounded-xl border border-red-200">
          {t('Error', uiText('Lỗi'))}: {mixError}
        </div>
      )}

      {!isMixing && visibleEntries.length === 0 && !mixError && (
        <div className="text-center py-10 px-3 space-y-2.5">
          <div className="w-10 h-10 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto">
            <Sparkles size={20} />
          </div>
          <h4 className="text-xs font-bold text-slate-700">
            {t('Awaiting Experiment Action', uiText('Đang đợi thao tác thí nghiệm'))}
          </h4>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            {t(
              'Every reaction — direct mixing, chained cascades, or gas-tube sparging — is logged here with balanced equations, mechanisms, thermodynamics, and species structure data.',
              uiText('Mỗi phản ứng (pha trộn trực tiếp, phản ứng dây chuyền, hay dẫn khí qua ống) sẽ được ghi thành từng thẻ chi tiết tại đây cùng phương trình cân bằng, cơ chế và cấu tạo chất.'),
            )}
          </p>
        </div>
      )}

      {/* Chronological Stacked Reaction Cards (newest expanded by default) */}
      {visibleEntries.length > 0 && (
        <div className="space-y-2.5">
          {visibleEntries.map((entry, idx) => (
            <ReactionEntryCard
              key={entry.id}
              entry={entry}
              defaultExpanded={idx === 0}
              language={language}
            />
          ))}
        </div>
      )}
    </div>
  );
});
