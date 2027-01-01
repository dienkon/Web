import { bulkMass, liveSolidPieces } from '../engine/solidPieces';
import { quickHeatPatch } from '../engine/quickHeat';
import { useTrayVessel } from './KnttBench';
import { freePrecipitateCohorts } from '../science/freePrecipitateCohorts';
import React, { useMemo, useState } from 'react';
import { Flame, Sparkles, ShieldAlert, RefreshCw, FileText, ChevronRight, X, Zap } from 'lucide-react';
import { HOT_PLATE_RECEIVERS, STUDY_PLATE_TARGET, onHotPlate } from '../engine/hotPlateEnergy';
import { useAppStore } from '../store/useAppStore';
import { useLabTour } from '../store/useLabTour';
import { identifySpecies, sameMolecularFormula } from '../science/speciesIdentity';
import { analyzeChemicalEquation } from '../science/equationAnalyzer';
import { detectLiveChainedReactions } from '../engine/chainedReactions';
import { ChemicalFormula } from './ChemicalEquationView';
import type { VesselState } from '../types/chemistry';

export type GuidanceKind =
  | 'passivation'
  | 'heat_required'
  | 'catalyst_hint'
  | 'extraction_hint'
  | 'acid_dilution_safety';

export interface WorkbenchGuidanceItem {
  id: string;
  kind: GuidanceKind;
  vesselId: string;
  vesselName: string;
  title: string;
  detail: string;
  targetTemp_c?: number;
  plateTarget_c?: number;
  suggestChemical?: string;
}

function hasSpecies(vessel: Pick<VesselState, 'contents' | 'substances'>, formula: string): boolean {
  return (
    vessel.contents.some(c => c.moles > 1e-6 && sameMolecularFormula(c.formula, formula)) ||
    vessel.substances.some(s => sameMolecularFormula(s, formula))
  );
}

function hasConcentratedAcid(
  vessel: Pick<VesselState, 'contents' | 'substances'>,
  acidFormula: 'H2SO4' | 'HNO3'
): boolean {
  return (
    vessel.contents.some(c => {
      if (c.moles <= 1e-6) return false;
      const id = identifySpecies(c.formula);
      return id.formula === acidFormula && id.concentration === 'concentrated';
    }) ||
    vessel.substances.some(s => {
      const id = identifySpecies(s);
      return id.formula === acidFormula && id.concentration === 'concentrated';
    })
  );
}

/**
 * Pure diagnostic engine inspecting workbench vessels to explain *why* a mixture is dormant
 * (e.g., cold-acid passivation, thermal activation threshold) or suggest high-value actions.
 */
export function diagnoseWorkbenchGuidance(
  vessels: Record<string, VesselState>,
  activeKinetics: Record<string, { reactionId?: string; progress: number }>,
  language: 'en' | 'vi' = 'vi'
): WorkbenchGuidanceItem[] {
  const t = (en: string, vi: string) => (language === 'en' ? en : vi);
  const items: WorkbenchGuidanceItem[] = [];

  for (const vessel of Object.values(vessels)) {
    if (!vessel || vessel.isShattered) continue;
    const isActivelyReacting = Boolean(activeKinetics[vessel.id] && activeKinetics[vessel.id].progress < 0.98);
    if (isActivelyReacting) continue;

    const temp = vessel.temperature_c ?? 25;
    const hasConcHno3 = hasConcentratedAcid(vessel, 'HNO3');
    const hasConcH2so4 = hasConcentratedAcid(vessel, 'H2SO4');

    // 1. Cold Concentrated Oxidizing Acid Passivation (Fe, Al, Cr)
    const passivatedMetal = ['Fe', 'Al', 'Cr'].find(m =>
      vessel.contents.some(c => c.phase === 's' && c.mass_g > 1e-4 && sameMolecularFormula(c.formula, m))
    );
    if (passivatedMetal && (hasConcHno3 || hasConcH2so4) && temp < 45) {
      const acidLabel = hasConcHno3 ? 'HNO₃ đặc nguội' : 'H₂SO₄ đặc nguội';
      const acidLabelEn = hasConcHno3 ? 'cold conc. HNO₃' : 'cold conc. H₂SO₄';
      items.push({
        id: `passivation-${vessel.id}`,
        kind: 'passivation',
        vesselId: vessel.id,
        vesselName: vessel.name,
        targetTemp_c: 55,
        title: t(
          `${passivatedMetal} is passivated in ${acidLabelEn}`,
          `${passivatedMetal} bị thụ động hóa trong ${acidLabel}`
        ),
        detail: t(
          `A dense protective oxide film prevents gas evolution below 45 °C. Heat above 50 °C to break passivation.`,
          `Màng oxit bảo vệ bền chắc ngăn kim loại tan và sủi bọt ở nhiệt độ thường. Đun nóng > 50 °C để phá màng thụ động.`
        ),
      });
      continue;
    }

    // 2. Cu + H2SO4 (conc) needing heat (>= 65-80 °C)
    const hasSolidCu = vessel.contents.some(
      c => c.phase === 's' && c.mass_g > 1e-4 && sameMolecularFormula(c.formula, 'Cu')
    );
    if (hasSolidCu && hasConcH2so4 && temp < 65) {
      items.push({
        id: `heat-cu-h2so4-${vessel.id}`,
        kind: 'heat_required',
        vesselId: vessel.id,
        vesselName: vessel.name,
        targetTemp_c: 80,
        title: t(
          `Cu + conc. H₂SO₄ requires heating (> 65 °C)`,
          `Cu + H₂SO₄ đặc cần đun nóng (> 65 °C)`
        ),
        detail: t(
          `Copper sits below H in the activity series and only reduces concentrated H₂SO₄ to SO₂↑ when heated.`,
          `Đồng đứng sau H nên không phản ứng ở nhiệt độ thường; hãy dùng đèn cồn hoặc bếp gia nhiệt đun nóng để giải phóng khí SO₂↑.`
        ),
      });
      continue;
    }

    // 3. Tollens / Glucose + Cu(OH)2 thermal activation
    const hasGlucoseOrAldehyde = hasSpecies(vessel, 'C6H12O6') || hasSpecies(vessel, 'CH3CHO') || hasSpecies(vessel, 'HCHO') || hasSpecies(vessel, 'HCOOH');
    const hasTollens = hasSpecies(vessel, '[Ag(NH3)2]OH') || hasSpecies(vessel, '[Ag(NH3)2]NO3');
    const hasTollensOrCuOh2 = hasTollens || hasSpecies(vessel, 'Cu(OH)2');
    if (hasGlucoseOrAldehyde && hasTollensOrCuOh2 && temp < 55) {
      items.push({
        id: `heat-aldehyde-${vessel.id}`,
        kind: 'heat_required',
        vesselId: vessel.id,
        vesselName: vessel.name,
        targetTemp_c: 65,
        title: hasTollens ? t('Warm the sample for the silver mirror', 'Gia nhiệt để tráng bạc')
          : t('Warm the alkaline sample', 'Đun nóng mẫu trong môi trường kiềm'),
        detail: hasTollens
          ? t('Watch for a reflective silver film on the glass.', 'Quan sát lớp bạc phản chiếu trên thành bình.')
          : t('Watch for brick-red Cu₂O.', 'Quan sát kết tủa Cu₂O đỏ gạch.'),
      });
      continue;
    }

    // 4. Dry CuSO4·5H2O dehydration or dry I2(s) sublimation
    const hasDryHydrate =
      vessel.volume_ml < 0.5 &&
      vessel.contents.some(c => c.phase === 's' && c.mass_g > 1e-3 && c.formula.includes('CuSO4·5H2O'));
    if (hasDryHydrate && temp < 105 && !vessel.isSealed && !vessel.isLocked && !vessel.id.startsWith('lesson_vessel_')) {
      const supported = HOT_PLATE_RECEIVERS.includes(vessel.type);
      if (Object.values(vessels).some(p => p.hotPlate?.isOn && onHotPlate(p, vessel))) continue;
      items.push({
        id: `heat-hydrate-${vessel.id}`,
        kind: 'heat_required',
        vesselId: vessel.id,
        vesselName: vessel.name,
        targetTemp_c: 105,
        plateTarget_c: supported ? STUDY_PLATE_TARGET.hydrate : undefined,
        title: t(
          `Watch blue CuSO₄·5H₂O lose water as it heats`,
          `Quan sát CuSO₄·5H₂O đổi màu khi nóng dần`
        ),
        detail: t(
          `Heating drives off water of crystallization, turning blue pentahydrate crystals into white anhydrous CuSO₄.`,
          `Tinh thể xanh lam mất dần H₂O và xuất hiện những mảng bột trắng.`
        ),
      });
      continue;
    }

    const hasDryIodine =
      vessel.volume_ml < 0.5 &&
      vessel.contents.some(c => c.phase === 's' && c.mass_g > 1e-3 && sameMolecularFormula(c.formula, 'I2'));
    if (hasDryIodine && temp < 45) {
      items.push({
        id: `heat-iodine-${vessel.id}`,
        kind: 'heat_required',
        vesselId: vessel.id,
        vesselName: vessel.name,
        targetTemp_c: 55,
        title: t(
          `Warm solid I₂ (> 50 °C) to observe violet sublimation`,
          `Đun nhẹ tinh thể I₂ (> 50 °C) để quan sát thăng hoa hơi tím`
        ),
        detail: t(
          `Iodine crystals sublime into violet vapor and re-deposit as glittery platelets on the cooler upper glass wall.`,
          `Tinh thể I₂ sẽ thăng hoa thành luồng hơi tím hoa cà và kết tinh lại trên thành bình phía trên nguội hơn.`
        ),
      });
      continue;
    }

    // 5. Immiscible liquid-liquid extraction hint (I2 / Br2 with organic solvent)
    if ((vessel.immiscibleOrganicVolume_ml ?? 0) > 0.2 && (hasSpecies(vessel, 'I2') || hasSpecies(vessel, 'Br2'))) {
      items.push({
        id: `extract-${vessel.id}`,
        kind: 'extraction_hint',
        vesselId: vessel.id,
        vesselName: vessel.name,
        title: t(
          `Two immiscible layers detected — Stir to accelerate extraction`,
          `Hệ 2 lớp dung môi phân tách — Khuấy để tăng tốc chiết halogen`
        ),
        detail: t(
          `Nonpolar I₂/Br₂ partitions strongly into the organic phase (K_D ≫ 1). Stir or agitate to reach Nernst equilibrium faster.`,
          `I₂/Br₂ tan tốt gấp hàng chục lần trong dung môi hữu cơ không phân cực. Nhấn Khuấy để đạt cân bằng phân bố nhanh hơn.`
        ),
      });
      continue;
    }

    // 6. H2O2 alone -> suggest MnO2 catalyst
    if (
      hasSpecies(vessel, 'H2O2') &&
      !hasSpecies(vessel, 'MnO2') &&
      !hasSpecies(vessel, 'KI') &&
      !hasSpecies(vessel, 'KMnO4') &&
      !hasSpecies(vessel, 'FeCl3')
    ) {
      items.push({
        id: `catalyst-h2o2-${vessel.id}`,
        kind: 'catalyst_hint',
        vesselId: vessel.id,
        vesselName: vessel.name,
        suggestChemical: 'MnO2',
        title: t(
          `H₂O₂ decomposes very slowly without a catalyst`,
          `H₂O₂ tự phân hủy rất chậm khi chưa có chất xúc tác`
        ),
        detail: t(
          `Add a pinch of solid MnO₂ catalyst to lower activation energy and trigger vigorous O₂↑ effervescence.`,
          `Thêm một ít bột MnO₂ làm xúc tác giúp giảm năng lượng hoạt hóa, giải phóng khí O₂↑ sủi bọt mạnh ngay lập tức.`
        ),
      });
      continue;
    }

    // 7. Concentrated H2SO4 alone -> safety rule reminder
    if (hasConcH2so4 && vessel.substances.length === 1) {
      items.push({
        id: `safety-h2so4-${vessel.id}`,
        kind: 'acid_dilution_safety',
        vesselId: vessel.id,
        vesselName: vessel.name,
        title: t(
          `Safety Rule: Never pour water into concentrated H₂SO₄`,
          `Quy tắc vàng: Tuyệt đối KHÔNG đổ nước vào H₂SO₄ đặc`
        ),
        detail: t(
          `Always pour concentrated acid slowly into water while stirring to dissipate hydration heat safely.`,
          `Khi pha loãng, luôn rót từ từ axit đặc vào bình chứa sẵn nước và khuấy đều để tản nhiệt an toàn.`
        ),
      });
    }
  }

  return items;
}

export const ContextualLabGuideHUD = React.memo(function ContextualLabGuideHUD({
  onOpenReactionInspector,
}: {
  onOpenReactionInspector: () => void;
}) {
  // Keep hints readable without intercepting native chemical drops over the glass.
  const trayVessel = useTrayVessel();
  const draggingStock = useAppStore(s => !!s.isDraggingChemical);
  const tourActive = useLabTour(s => s.active);
  const isPresentationMode = useAppStore(s => s.isPresentationMode);
  const language = useAppStore(s => s.language);
  const selectedId = useAppStore(s => s.selectedVesselId);

  // Coarse diagnostic signature prevents 60 Hz thermal/kinetics ticks from triggering React re-renders
  const diagnosticSignature = useAppStore(s => {
    if (s.isPresentationMode) return '';
    const parts: string[] = [];
    for (const id of s.vesselIds) {
      const v = s.vessels[id];
      if (!v || v.isShattered) continue;
      if (v.type === 'hot_plate') {
        parts.push(id + (v.hotPlate?.isOn ? '|on|' + v.position.join(',') : '|off'));
        continue;
      }
      const tempBucket = Math.floor((v.temperature_c ?? 25) / 5);
      const hasOrg = (v.immiscibleOrganicVolume_ml ?? 0) > 0.2 ? '1' : '0';
      const dryFlag = v.volume_ml < 0.5 ? 'd' : 'w';
      const kin = s.activeKinetics[id];
      const kinBucket = kin ? `${kin.startTime}:${kin.reactionId}:${Math.round((kin.progress ?? 0) * 20)}` : '';
      const sealFlag = v.isSealed ? 's' : 'o';
      const airOxBucket = Math.round((v.airOxygenAbsorbed_g ?? 0) * 1000);
      const noFluxFlag = (v.gasFlux?.generated_mol_s?.NO ?? 0) > 1e-8 ? 'n' : '';
      parts.push(`${id}|${v.substances.join(',')}|${tempBucket}|${hasOrg}|${dryFlag}|${sealFlag}|${airOxBucket}|${noFluxFlag}|${kinBucket}`);
    }
    return parts.join(';');
  });

  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({});
  const [dismissedRun, setDismissedRun] = useState<string | null>(null);

  const guidanceItems = useMemo(() => {
    if (tourActive || isPresentationMode) return [];
    const st = useAppStore.getState();
    return diagnoseWorkbenchGuidance(st.vessels, st.activeKinetics, language);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagnosticSignature, tourActive, isPresentationMode, language]);

  const activeKinInfo = useMemo(() => {
    if (tourActive || isPresentationMode) return null;
    const st = useAppStore.getState();
    const entries = Object.entries(st.activeKinetics).sort(([a], [b]) => Number(b === selectedId) - Number(a === selectedId));
    for (const [vesselId, kin] of entries) {
      if (kin && (kin.progress ?? 0) < 1) {
        return {
          vesselId,
          vesselName: st.vessels[vesselId]?.name ?? vesselId,
          equation: kin.equation || kin.program?.chemistry.equation,
          run: `${vesselId}:${kin.startTime}:${kin.reactionId}`,
          ionic: st.lastMixResult?.equation === kin.equation ? st.lastMixResult.ionic_equation : undefined,
          hasGas: kin.hasGas,
          hasPrecipitate: kin.hasPrecipitate && !!st.vessels[vesselId] && freePrecipitateCohorts(st.vessels[vesselId]).length > 0
            && (kin.equation.includes('↓')
            || (st.vessels[vesselId]?.precipitateAmount_g ?? 0) > (kin.initialVesselBaseline?.precipitateAmount_g ?? 0)
              && !!kin.initialVesselBaseline),
          deltaH: kin.program?.chemistry.deltaH_kJ_per_mol ?? null,
          progress: kin.progress ?? 0,
        };
      }
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagnosticSignature, selectedId, tourActive, isPresentationMode]);

  const remainingSolid=useAppStore(s=>{
    const v=activeKinInfo && s.vessels[activeKinInfo.vesselId];
    if (!v || (!v.preparedSolidProfiles && !v.solidPieces)) return '';
    return Object.keys({ ...v.preparedSolidProfiles, ...v.solidPieces }).flatMap(formula => {
      const grams = bulkMass(v, formula);
      if (grams <= 1e-9) return [];
      const count = liveSolidPieces(v, formula, grams).length;
      const label = count > 1 ? ' × ' + count : '';
      return [formula + label + ' · ' + (grams * 1000).toLocaleString(s.language === 'vi' ? 'vi-VN' : 'en-US', {maximumSignificantDigits:4}) + ' mg'];
    }).join(' · ');
  });

  const activeChainedSteps = useMemo(() => {
    if (tourActive || isPresentationMode) return [];
    const st = useAppStore.getState();
    const targetId = activeKinInfo?.vesselId;
    const vessel = targetId && st.vessels[targetId];
    return vessel ? detectLiveChainedReactions(vessel, st.activeKinetics[vessel.id]) : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagnosticSignature, activeKinInfo?.vesselId, tourActive, isPresentationMode]);

  if (tourActive || isPresentationMode) return null;

  const t = (en: string, vi: string) => (language === 'en' ? en : vi);
  const topGuidance = guidanceItems.find(item => !dismissedIds[item.id]) ?? null;

  const displayEquation = activeKinInfo?.equation ?? null;
  const showReactionBanner = Boolean(displayEquation && activeKinInfo?.vesselId !== trayVessel && dismissedRun !== activeKinInfo?.run);
  const analyzedBanner = displayEquation ? analyzeChemicalEquation(displayEquation, activeKinInfo?.ionic) : null;

  return (
    <>
      {/* Top-Right Contextual Scientific Hint Pill */}
      {topGuidance && (
        <div
          style={{ pointerEvents: draggingStock ? 'none' : undefined }}
          data-testid="contextual-lab-guide"
          className="absolute top-14 right-3 z-20 max-w-xs sm:max-w-sm pointer-events-auto animate-in fade-in duration-200"
        >
          <div
            className={`rounded-2xl border backdrop-blur-xl p-3 shadow-[0_12px_32px_rgba(15,23,42,0.12)] text-xs space-y-2 ${
              topGuidance.kind === 'passivation'
                ? 'bg-white/95 border-indigo-200 text-slate-800'
                : topGuidance.kind === 'acid_dilution_safety'
                  ? 'bg-white/95 border-amber-300 text-slate-800'
                  : 'bg-white/95 border-sky-200 text-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold leading-snug text-slate-900">
                {topGuidance.kind === 'passivation' ? (
                  <ShieldAlert size={14} className="text-indigo-600 shrink-0" />
                ) : topGuidance.kind === 'heat_required' ? (
                  <Flame size={14} className="text-amber-500 shrink-0" />
                ) : topGuidance.kind === 'extraction_hint' ? (
                  <RefreshCw size={14} className="text-emerald-600 shrink-0" />
                ) : topGuidance.kind === 'acid_dilution_safety' ? (
                  <ShieldAlert size={14} className="text-amber-600 shrink-0" />
                ) : (
                  <Sparkles size={14} className="text-sky-600 shrink-0" />
                )}
                <span>{topGuidance.title}</span>
              </div>
              <button
                type="button"
                aria-label={t('Dismiss hint', 'Ẩn gợi ý')}
                onClick={() => setDismissedIds(prev => ({ ...prev, [topGuidance.id]: true }))}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-0.5 rounded cursor-pointer"
              >
                <X size={13} />
              </button>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-600">{topGuidance.detail}</p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <span className="text-[10px] font-mono text-slate-500 truncate">
                📍 {topGuidance.vesselName}
              </span>

              {(topGuidance.kind === 'heat_required' || topGuidance.kind === 'passivation') && (
                <button
                  type="button"
                  onClick={() => {
                    const st = useAppStore.getState();
                    st.openVesselInfo(topGuidance.vesselId);
                    if (topGuidance.plateTarget_c) {
                      if (st.setStudyHeat(topGuidance.vesselId, topGuidance.plateTarget_c))
                        st.focusVessel(topGuidance.vesselId, true);
                      return;
                    }
                    const sample = st.vessels[topGuidance.vesselId];
                    const target = topGuidance.targetTemp_c;
                    if (sample && target && target <= 100 && !sample.isSealed && !sample.isLocked &&
                        !sample.isShattered && !st.pouringChemical && !st.isMixing && sample.temperature_c < target) {
                      const patch = quickHeatPatch(sample, 'warm', target);
                      if (patch) st.setVesselState(sample.id, patch);
                    }
                    st.focusVessel(topGuidance.vesselId, true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] shadow-xs transition-colors cursor-pointer"
                >
                  <Flame size={11} />
                  <span>
                    {topGuidance.plateTarget_c
                      ? t('Heat on plate', 'Bật bếp') + ' · ' + topGuidance.plateTarget_c + ' °C'
                      : topGuidance.targetTemp_c && topGuidance.targetTemp_c <= 100
                        ? t('Simulate heating', 'Gia nhiệt ảo') + ' · ' + topGuidance.targetTemp_c + ' °C'
                        : t('Inspect vessel', 'Xem bình')}
                  </span>
                </button>
              )}

              {topGuidance.kind === 'catalyst_hint' && topGuidance.suggestChemical && (
                <button
                  type="button"
                  onClick={() => {
                    const st = useAppStore.getState();
                    st.setSelectedVesselId(topGuidance.vesselId);
                    st.setPendingDispense({
                      chemical: topGuidance.suggestChemical!,
                      targetVesselId: topGuidance.vesselId,
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] shadow-xs transition-colors cursor-pointer"
                >
                  <Sparkles size={11} />
                  <span>{t('Add MnO₂ catalyst', '+ Thêm xúc tác MnO₂')}</span>
                </button>
              )}

              {topGuidance.kind === 'extraction_hint' && (
                <button
                  type="button"
                  onClick={() => {
                    const st = useAppStore.getState();
                    st.setSelectedVesselId(topGuidance.vesselId);
                    st.stirVessel(topGuidance.vesselId);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] shadow-xs transition-colors cursor-pointer"
                >
                  <RefreshCw size={11} />
                  <span>{t('Stir to extract', 'Khuấy chiết ngay')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Center Live Reaction Equation & Quick-Action Floating Pill */}
      {showReactionBanner && analyzedBanner && (
        <div
          style={{ pointerEvents: draggingStock ? 'none' : undefined }}
          data-testid="live-reaction-hud"
          className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 w-[min(94%,34rem)] pointer-events-auto"
        >
          <div className="rounded-2xl border border-slate-200/95 bg-white/95 backdrop-blur-xl px-3.5 py-2.5 text-slate-800 shadow-[0_14px_34px_rgba(15,23,42,0.12)] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-emerald-700">
                  <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${activeKinInfo ? 'animate-ping' : ''}`} />
                  {language === 'en' ? analyzedBanner.classification_en : analyzedBanner.classification_vi}
                </span>
                {analyzedBanner.isRedox && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-50 border border-amber-200 text-amber-700 font-semibold">
                    <Zap size={9} /> e⁻
                  </span>
                )}
                {activeKinInfo?.hasPrecipitate && (
                  <span className="px-1.5 py-0.2 rounded bg-amber-50 border border-amber-200 text-amber-700 font-semibold">
                    ↓ {t('Precipitate', 'Kết tủa')}
                  </span>
                )}
                {activeKinInfo?.hasGas && (
                  <span className="px-1.5 py-0.2 rounded bg-sky-50 border border-sky-200 text-sky-700 font-semibold">
                    ↑ {t('Gas', 'Khí')}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenReactionInspector}
                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 border border-sky-200/90 text-sky-700 text-[10px] font-semibold transition-colors cursor-pointer"
                >
                  <span>{t('Ion & Redox', 'Ion & Cân bằng e')}</span>
                  <ChevronRight size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => useAppStore.getState().setLabReportOpen(true)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-700 text-[10px] font-semibold transition-colors cursor-pointer"
                  title={t('Insert into Lab Report', 'Ghi vào Báo cáo thí nghiệm')}
                >
                  <FileText size={10} />
                  <span className="hidden sm:inline">{t('Report', 'Báo cáo')}</span>
                </button>
                <button
                  type="button"
                  aria-label={t('Dismiss reaction banner', 'Đóng thanh phương trình')}
                  onClick={() => setDismissedRun(activeKinInfo?.run ?? null)}
                  className="p-0.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            {/* Formatted Compact Molecular Equation */}
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-semibold text-slate-900 leading-snug">
              {analyzedBanner.reactants.map((r, i) => (
                <React.Fragment key={`br-${i}`}>
                  {i > 0 && <span className="text-slate-400">+</span>}
                  <span>
                    {r.coeffText && <b className="text-sky-700 mr-0.5">{r.coeffText}</b>}
                    <ChemicalFormula formula={`${r.formula}${r.symbol ?? ''}`} />
                  </span>
                </React.Fragment>
              ))}
              <span className="text-sky-600 font-bold mx-0.5">{analyzedBanner.isReversible ? '⇌' : '→'}</span>
              {analyzedBanner.products.map((p, i) => (
                <React.Fragment key={`bp-${i}`}>
                  {i > 0 && <span className="text-slate-400">+</span>}
                  <span>
                    {p.coeffText && <b className="text-sky-700 mr-0.5">{p.coeffText}</b>}
                    <ChemicalFormula formula={`${p.formula}${p.symbol ?? ''}`} />
                  </span>
                </React.Fragment>
              ))}
            </div>

            {remainingSolid && activeKinInfo && (
              <button type="button" data-testid="prep-focus-solid"
                onClick={()=>useAppStore.getState().focusVessel(activeKinInfo.vesselId,true)}
                className="flex w-full items-center justify-between gap-2 rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-900 hover:bg-sky-100">
                <span className="tabular-nums">{t('Remaining solid','Chất rắn còn lại')} · {remainingSolid}</span>
                <span className="shrink-0 text-sky-700">{t('Close-up','Xem cận cảnh')} ↗</span>
              </button>
            )}
            {activeChainedSteps.length > 0 && (
              <div
                data-testid="live-chained-reactions"
                className="pt-1.5 mt-1 border-t border-slate-200/80 space-y-1"
              >
                {activeChainedSteps.slice(0, 2).map(step => (
                  <div
                    key={step.id}
                    className={`flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-lg px-2 py-1 text-[10.5px] border ${
                      step.tone === 'amber'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : step.tone === 'rose'
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : step.tone === 'emerald'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-sky-50 border-sky-200 text-sky-900'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 font-bold shrink-0">
                      <Zap size={10} className="shrink-0" />
                      {language === 'en' ? step.stageLabel_en : step.stageLabel_vi}
                    </span>
                    <span className="font-mono text-[10.5px] font-semibold tracking-tight opacity-95">
                      {step.equation}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeKinInfo && (
              <div className="h-1 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.max(3, activeKinInfo.progress * 100))}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
});
