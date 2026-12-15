import type { SubstanceContent, VesselState } from '../types/chemistry';
import { identifySpecies, sameMolecularFormula } from '../science/speciesIdentity';
import { DEFAULT_LAB_ENVIRONMENT } from '../science/labEnvironment';
import { vesselLiquidSurfaceY } from '../science/vesselGeometry';
import { precipitateComponents } from '../science/precipitateInventory';

export interface ChainedReactionStep {
  id: string;
  stageLabel_vi: string;
  stageLabel_en: string;
  equation: string;
  condition_vi: string;
  condition_en: string;
  detail_vi: string;
  detail_en: string;
  tone: 'amber' | 'cyan' | 'emerald' | 'rose';
  active: boolean;
}

const M_O2 = 32.0;
const M_CO2 = 44.01;
const STRONG_ACIDS = ['HCl', 'HNO3', 'H2SO4'];

function vesselOxygenFraction(vessel: Pick<VesselState, 'environment' | 'effectsEnvironment'>): number {
  const o2 = vessel.effectsEnvironment?.oxygenFraction ?? vessel.environment?.oxygenFraction ?? DEFAULT_LAB_ENVIRONMENT.oxygenFraction;
  return Number.isFinite(o2) ? Math.max(0, Math.min(1, o2)) : DEFAULT_LAB_ENVIRONMENT.oxygenFraction;
}

function hasBulkSpecies(contents: readonly SubstanceContent[], formula: string, phases?: Array<SubstanceContent['phase']>): boolean {
  return contents.some(item =>
    item.moles > 1e-12
    && (!item.location || item.location === 'bulk')
    && (!phases || phases.includes(item.phase))
    && sameMolecularFormula(item.formula, formula)
  );
}

function bulkMoles(contents: readonly SubstanceContent[], formula: string, phases?: Array<SubstanceContent['phase']>): number {
  let total = 0;
  for (const item of contents) {
    if (
      item.moles > 0
      && (!item.location || item.location === 'bulk')
      && (!phases || phases.includes(item.phase))
      && sameMolecularFormula(item.formula, formula)
    ) {
      total += item.moles;
    }
  }
  return total;
}

/**
 * Open-air Henry-law O2(g) -> O2(aq) absorption at the air-liquid meniscus
 * strictly for open vessels containing oxygen-sensitive divalent hydroxide
 * precipitates (Fe(OH)2, Mn(OH)2).
 *
 * - Halts completely if the vessel is sealed, shattered, dry, or in inert gas (O2 <= 5%).
 * - Tracks cumulative absorbed atmospheric O2 in `airOxygenAbsorbed_g` so
 *   open-system mass accounting remains completely transparent.
 * - Feeds `stepPrecipitateOxidation`, which performs exact mass-conserving
 *   4 Fe(OH)2(s) + O2(aq) + 2 H2O(l) -> 4 Fe(OH)3(s) conversion.
 */
export function stepOpenAirOxygenIngress(
  vessel: VesselState,
  dt_s: number,
  agitation = 0,
): Partial<VesselState> | null {
  if (
    !Number.isFinite(dt_s) || dt_s <= 0
    || vessel.isSealed || vessel.isShattered
    || !(vessel.volume_ml > 1)
  ) {
    return null;
  }

  const o2Frac = vesselOxygenFraction(vessel);
  if (o2Frac <= 0.05) return null;

  const hasWater = hasBulkSpecies(vessel.contents, 'H2O', ['l']);
  if (!hasWater) return null;

  const fe2Mol = bulkMoles(vessel.contents, 'Fe(OH)2', ['s']);
  const mn2Mol = bulkMoles(vessel.contents, 'Mn(OH)2', ['s']);
  if (fe2Mol <= 1e-12 && mn2Mol <= 1e-12) return null;

  // Henry's law O2 saturation in water (~0.00026 mol/L at 25 °C, 0.2095 atm O2),
  // boosted dynamically at the surface reaction film when reactive Fe(OH)2 scavenges O2.
  const tempK = Math.max(273.15, (vessel.temperature_c ?? 25) + 273.15);
  const henryTempScale = Math.exp(1500 * (1 / tempK - 1 / 298.15));
  const volume_L = vessel.volume_ml / 1000;
  const o2Equilibrium_mol = 0.00026 * (o2Frac / 0.2095) * henryTempScale * volume_L;
  const stoichiometricDemand_mol = fe2Mol * 0.25 + mn2Mol * 0.5;
  // Cap dissolved pool to realistic equilibrium + surface reaction film demand
  const targetPool_mol = Math.min(
    Math.max(o2Equilibrium_mol, Math.min(stoichiometricDemand_mol, 0.004 * volume_L)),
    stoichiometricDemand_mol * 1.05,
  );

  const currentO2_mol = bulkMoles(vessel.contents, 'O2', ['aq']);
  const deficit_mol = targetPool_mol - currentO2_mol;
  if (deficit_mol <= 1e-13) return null;

  const mixBoost = 1 + 2.8 * Math.max(0, Math.min(1, agitation));
  // Pedagogical meniscus oxygen transfer rate (~14-24s full open-air oxidation of Fe(OH)2)
  const kLa = 0.14 * mixBoost;
  const absorbed_mol = Math.min(deficit_mol, Math.max(1e-13, deficit_mol * -Math.expm1(-kLa * dt_s)));
  if (absorbed_mol <= 1e-14) return null;

  const absorbed_g = absorbed_mol * M_O2;
  const nextContents = vessel.contents.map(c => ({ ...c }));
  const existingO2 = nextContents.find(c =>
    (!c.location || c.location === 'bulk') && c.phase === 'aq' && sameMolecularFormula(c.formula, 'O2')
  );
  if (existingO2) {
    existingO2.moles += absorbed_mol;
    existingO2.mass_g += absorbed_g;
  } else {
    nextContents.push({
      formula: 'O2',
      phase: 'aq',
      moles: absorbed_mol,
      mass_g: absorbed_g,
    });
  }

  return {
    contents: nextContents,
    mass_g: vessel.mass_g + absorbed_g,
    airOxygenAbsorbed_g: (vessel.airOxygenAbsorbed_g ?? 0) + absorbed_g,
  };
}

/**
 * Interpolates authentic laboratory Fe(OH)2 -> green rust -> Fe(OH)3 precipitate color
 * as open-air oxidation progresses.
 */
export function computeOxidationPrecipitateAppearance(
  vessel: Pick<VesselState, 'contents' | 'precipitateColor' | 'precipitateSubstance'>,
): Partial<VesselState> | null {
  const fe2Mass = vessel.contents
    .filter(c => c.phase === 's' && (!c.location || c.location === 'bulk') && sameMolecularFormula(c.formula, 'Fe(OH)2'))
    .reduce((s, c) => s + Math.max(0, c.mass_g), 0);
  const fe3Mass = vessel.contents
    .filter(c => c.phase === 's' && (!c.location || c.location === 'bulk') && sameMolecularFormula(c.formula, 'Fe(OH)3'))
    .reduce((s, c) => s + Math.max(0, c.mass_g), 0);

  const totalFe = fe2Mass + fe3Mass;
  if (totalFe <= 1e-9 || fe3Mass <= 1e-9) return null;

  const frac3 = Math.max(0, Math.min(1, fe3Mass / totalFe));
  // Real-photo Fe(OH)2 -> Fe(OH)3 progression:
  //   0.00 -> pale sage green (#a6b294)
  //   0.35 -> dark dirty green rust (#2f473a)
  //   1.00 -> rich rust-brown ochre (#8a5c24 -> #9a3412)
  const hexLerp = (a: [number, number, number], b: [number, number, number], t: number) => {
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
  };
  let color: string;
  if (frac3 < 0.35) {
    color = hexLerp([166, 178, 148], [47, 71, 58], frac3 / 0.35);
  } else {
    color = hexLerp([47, 71, 58], [138, 92, 36], (frac3 - 0.35) / 0.65);
  }

  const dominantSubstance = frac3 >= 0.45 ? 'Fe(OH)3' : 'Fe(OH)2';
  const totalPrecipMass = precipitateComponents(vessel.contents, dominantSubstance).reduce((s, p) => s + p.mass_g, 0);

  return {
    hasPrecipitate: totalPrecipMass > 1e-9,
    precipitateSubstance: dominantSubstance,
    precipitateColor: color,
    precipitateAmount_g: totalPrecipMass,
    substances: Array.from(new Set(vessel.contents.filter(c => c.moles > 1e-12).map(c => c.formula))),
  };
}

/**
 * Finite Henry-law dissolution of sparged excess CO2(g) into CO2(aq) when bubbled
 * through an aqueous CaCO3(s) suspension (no unreacted Ca(OH)2 or strong acids).
 *
 * Strictly preserves mass and moles (CO2(g) -> CO2(aq)) so `partitionCalcite`
 * can immediately drive the authentic Stage-2 equilibrium:
 *   CaCO3(s) + CO2(aq) + H2O(l) <=> Ca2+(aq) + 2 HCO3-(aq)
 */
export function stepSpargedGasDissolution(
  vessel: VesselState,
  dt_s: number,
): Partial<VesselState> | null {
  if (!Number.isFinite(dt_s) || dt_s <= 0 || vessel.isShattered || !(vessel.volume_ml > 1)) {
    return null;
  }
  const hasWater = hasBulkSpecies(vessel.contents, 'H2O', ['l']);
  if (!hasWater) return null;

  // Never hijack effervescent CO2(g) produced by strong-acid + carbonate reactions
  const hasStrongAcid = STRONG_ACIDS.some(acid => hasBulkSpecies(vessel.contents, acid, ['aq', 'l']));
  if (hasStrongAcid) return null;

  // Only dissolve excess sparged CO2(g) once CaCO3(s) is present and Ca(OH)2(aq) is already consumed
  const hasCalcite = hasBulkSpecies(vessel.contents, 'CaCO3', ['s']);
  const hasLime = hasBulkSpecies(vessel.contents, 'Ca(OH)2', ['aq']);
  if (!hasCalcite || hasLime) return null;

  const co2GasIdx = vessel.contents.findIndex(c =>
    (!c.location || c.location === 'bulk') && c.phase === 'g' && c.moles > 1e-12 && sameMolecularFormula(c.formula, 'CO2')
  );
  if (co2GasIdx < 0) return null;

  const tempK = Math.max(273.15, (vessel.temperature_c ?? 25) + 273.15);
  const henryCO2_M = 0.036 * Math.exp(2400 * (1 / tempK - 1 / 298.15));
  const maxDissolved_mol = Math.max(0.0005, henryCO2_M * (vessel.volume_ml / 1000) * 1.4);
  const currentAq_mol = bulkMoles(vessel.contents, 'CO2', ['aq']);
  const capacity_mol = Math.max(0, maxDissolved_mol - currentAq_mol);
  if (capacity_mol <= 1e-12) return null;

  const nextContents = vessel.contents.map(c => ({ ...c }));
  const co2Gas = nextContents[co2GasIdx];
  const dissolved_mol = Math.min(co2Gas.moles, capacity_mol);
  if (dissolved_mol <= 1e-14) return null;

  const dissolved_g = co2Gas.moles > 0 ? co2Gas.mass_g * (dissolved_mol / co2Gas.moles) : dissolved_mol * M_CO2;
  co2Gas.moles = Math.max(0, co2Gas.moles - dissolved_mol);
  co2Gas.mass_g = Math.max(0, co2Gas.mass_g - dissolved_g);

  const existingAq = nextContents.find(c =>
    (!c.location || c.location === 'bulk') && c.phase === 'aq' && sameMolecularFormula(c.formula, 'CO2')
  );
  if (existingAq) {
    existingAq.moles += dissolved_mol;
    existingAq.mass_g += dissolved_g;
  } else {
    nextContents.push({
      formula: 'CO2',
      phase: 'aq',
      moles: dissolved_mol,
      mass_g: dissolved_g,
    });
  }

  const cleaned = nextContents.filter(c => c.moles > 1e-15 && c.mass_g > 1e-15);
  return {
    contents: cleaned,
    substances: Array.from(new Set(cleaned.map(c => c.formula))),
  };
}

/**
 * Pure inspection of a vessel's physical chemistry state to report live
 * concurrent & chained secondary reactions occurring under current real conditions
 * (open O2 air vs sealed, excess reagent, indicator equilibrium, etc.).
 */
export function detectLiveChainedReactions(
  vessel: VesselState | null | undefined,
  kinetics?: { reactionId?: string; progress?: number } | null,
): ChainedReactionStep[] {
  if (!vessel || vessel.isShattered) return [];

  const steps: ChainedReactionStep[] = [];
  const o2Frac = vesselOxygenFraction(vessel);
  const openAir = !vessel.isSealed && o2Frac >= 0.12;
  const rxnId = (kinetics?.reactionId ?? vessel.lastReactionId ?? vessel.studioProgramId ?? '').toLowerCase();
  const inProgress = Boolean(kinetics && (kinetics.progress ?? 0) < 0.995);

  const hasWater = vessel.volume_ml > 0.4 && hasBulkSpecies(vessel.contents, 'H2O', ['l']);
  const hasNa = hasBulkSpecies(vessel.contents, 'Na', ['s']);
  const hasK = hasBulkSpecies(vessel.contents, 'K', ['s']);
  const isAlkaliWater =
    (hasWater && (hasNa || hasK))
    || (inProgress && /na_h2o|sodium_water|k_h2o|potassium_water|alkali_metal_water/.test(rxnId));

  // 1. Concurrent H2 + O2 micro-combustion & spark ignition during Na / K + H2O
  if (isAlkaliWater) {
    const metal = hasK || /k_h2o|potassium/.test(rxnId) ? 'K' : 'Na';
    const flameColorVi = metal === 'K' ? 'tím hoa cà' : 'vàng cam (589 nm)';
    const flameColorEn = metal === 'K' ? 'lilac-violet' : 'yellow-orange (589 nm)';
    steps.push({
      id: `chain_h2_o2_${metal}`,
      stageLabel_vi: openAir ? 'Đồng thời · Nổ tia lửa H₂/O₂' : 'Bị ức chế (thiếu O₂/đậy nắp)',
      stageLabel_en: openAir ? 'Concurrent · H₂/O₂ Spark Ignition' : 'Suppressed (Sealed / No O₂)',
      equation: '2H₂(g) + O₂(kk) → 2H₂O(g)  (ΔH = −484 kJ)',
      condition_vi: openAir
        ? '4%–75% H₂ trong không khí (tỉ lệ nổ tối ưu 2 H₂ : 1 O₂) + nhiệt tỏa mạnh'
        : 'Đang đậy kín hoặc thiếu O₂ không khí — khí H₂ không thể tự cháy',
      condition_en: openAir
        ? '4%–75% H₂ in air (stoichiometric peak 2 H₂ : 1 O₂) + exothermic heat'
        : 'Vessel sealed or O₂-depleted — evolved H₂ cannot ignite in air',
      detail_vi: openAir
        ? `Khí H₂ sinh ra trộn với O₂ không khí tại túi hơi nóng quanh giọt ${metal} nóng chảy, nổ lách tách xẹt tia lửa kèm ngọn lửa ${flameColorVi}.`
        : `Phản ứng chính vẫn giải phóng H₂ nhưng thiếu O₂ không khí nên không xảy ra cháy nổ phụ.`,
      detail_en: openAir
        ? `Evolved H₂ mixes with ambient O₂ in the hot vapor film around molten ${metal}, igniting in crackling sparks and a ${flameColorEn} flame.`
        : `Primary H₂ evolution continues, but secondary air combustion is prevented without open O₂.`,
      tone: openAir ? 'amber' : 'cyan',
      active: openAir,
    });

    if (hasBulkSpecies(vessel.contents, 'Phenolphthalein')) {
      steps.push({
        id: 'chain_phenolphthalein_alkali',
        stageLabel_vi: 'Liên kết · Chỉ thị kiềm',
        stageLabel_en: 'Coupled · Alkaline Indicator',
        equation: 'H₂In (không màu) + 2OH⁻ ⇌ In²⁻ (hồng cánh sen) + 2H₂O',
        condition_vi: 'pH > 8,2 dọc vệt khuếch tán NaOH/KOH sau giọt kim loại',
        condition_en: 'pH > 8.2 along the diffusing OH⁻ wake behind the skittering metal',
        detail_vi: 'Ion OH⁻ sinh ra chuyển phenolphthalein sang dạng quinoid màu hồng cánh sen rực rỡ dọc quỹ đạo di chuyển.',
        detail_en: 'Freshly released OH⁻ shifts phenolphthalein to its vivid magenta quinoid form along the skittering wake.',
        tone: 'rose',
        active: true,
      });
    }
  }

  // 2. NO(g) -> NO2(g) headspace atmospheric oxidation (Cu / Fe / Ag + dil. HNO3)
  const noFlux = (vessel.gasFlux?.generated_mol_s?.NO ?? 0) + (vessel.gasFlux?.escaped_mol_s?.NO ?? 0);
  const noEscaped = (vessel.escapedGas_g?.NO ?? 0) > 1e-6;
  const isDilNitricNo =
    noFlux > 1e-8
    || (noEscaped && inProgress)
    || (inProgress && /cu_hno3_dil|fe_hno3_dil|ag_hno3_dil|no_air/.test(rxnId));
  if (isDilNitricNo) {
    const canOxidize = !vessel.isSealed && o2Frac > 0.05;
    steps.push({
      id: 'chain_no_no2_air',
      stageLabel_vi: canOxidize ? 'Dây chuyền · Hóa nâu miệng bình' : 'Khí NO không màu (bình kín)',
      stageLabel_en: canOxidize ? 'Chained · Air Headspace Oxidation' : 'Colorless NO (No O₂ contact)',
      equation: '2NO(g) + O₂(kk) → 2NO₂(g)↑ (nâu đỏ)',
      condition_vi: canOxidize
        ? 'Khí NO không màu vừa thoát khỏi mặt thoáng gặp ngay O₂ không khí'
        : 'Đậy nắp / khí trơ không có O₂ — NO giữ nguyên trạng thái không màu',
      condition_en: canOxidize
        ? 'Colorless NO bubbles contact atmospheric O₂ immediately above the liquid'
        : 'Sealed or O₂-free atmosphere — NO remains colorless',
      detail_vi: canOxidize
        ? 'Trong dung dịch chỉ có bọt khí NO không màu; khi lên tới cổ bình gặp O₂ lập tức hóa thành làn hơi NO₂ màu nâu đỏ.'
        : 'Khi mở nắp cho không khí tràn vào, khí NO sẽ lập tức chuyển màu nâu đỏ.',
      detail_en: canOxidize
        ? 'Bubbles rising through the turquoise solution are colorless NO; upon hitting open air above the meniscus, they oxidize instantly to brown NO₂.'
        : 'Opening the vessel to ambient air will trigger instant oxidation to brown NO₂.',
      tone: canOxidize ? 'amber' : 'cyan',
      active: canOxidize,
    });
  }

  // 3. Fe(OH)2(s) -> Fe(OH)3(s) open-air oxidation cascade
  const fe2Mol = bulkMoles(vessel.contents, 'Fe(OH)2', ['s']);
  const fe3Mol = bulkMoles(vessel.contents, 'Fe(OH)3', ['s']);
  const isFeOh2Cascade = fe2Mol > 1e-10 || (fe3Mol > 1e-10 && (vessel.airOxygenAbsorbed_g ?? 0) > 1e-8);
  if (isFeOh2Cascade) {
    const canOx = !vessel.isSealed && o2Frac > 0.05 && hasWater;
    const pct = fe2Mol + fe3Mol > 0 ? Math.round((fe3Mol / (fe2Mol + fe3Mol)) * 100) : 0;
    steps.push({
      id: 'chain_feoh2_air_ox',
      stageLabel_vi: canOx
        ? (pct >= 95 ? 'Hoàn tất · Đã hóa nâu Fe(OH)₃' : `Dây chuyền · Oxy hóa không khí (${pct}%)`)
        : 'Bị chặn (bình kín / không có O₂)',
      stageLabel_en: canOx
        ? (pct >= 95 ? 'Complete · Oxidized to Fe(OH)₃' : `Chained · Air Oxidation (${pct}%)`)
        : 'Halted (Sealed / Anaerobic)',
      equation: '4Fe(OH)₂(s) + O₂(kk) + 2H₂O(l) → 4Fe(OH)₃(s)↓',
      condition_vi: canOx
        ? 'Mở nắp tiếp xúc O₂ không khí (khuấy để tăng tốc hòa tan O₂)'
        : 'Đậy nắp kín hoặc môi trường yếm khí — kết tủa giữ nguyên màu trắng xanh nhạt',
      condition_en: canOx
        ? 'Open to ambient O₂ (stirring accelerates surface O₂ transfer)'
        : 'Sealed or anaerobic — precipitate remains pale sage-green Fe(OH)₂',
      detail_vi: canOx
        ? 'Kết tủa Fe(OH)₂ trắng xanh nhạt hấp thụ O₂ từ mặt thoáng, chuyển dần sang xanh rêu sẫm rồi nâu đỏ gỉ sắt Fe(OH)₃.'
        : 'Không có O₂ khuếch tán vào dung dịch nên Fe(OH)₂ không bị oxy hóa.',
      detail_en: canOx
        ? 'Pale sage-green Fe(OH)₂ absorbs ambient O₂ across the meniscus, darkening to green rust and then rust-brown Fe(OH)₃.'
        : 'Without dissolved O₂ ingress, Fe(OH)₂ remains unoxidized.',
      tone: canOx ? 'amber' : 'emerald',
      active: canOx && pct < 99,
    });
  }

  // 4. Limewater + excess CO2 two-stage carbonate -> bicarbonate cascade
  const hasCalcite = hasBulkSpecies(vessel.contents, 'CaCO3', ['s']);
  const hasDissolvedCo2 = hasBulkSpecies(vessel.contents, 'CO2', ['aq']);
  const isLimewaterHistory = /limewater|caco3_co2/.test(rxnId) || (hasCalcite && hasDissolvedCo2);
  if (isLimewaterHistory && hasWater) {
    const dissolving = hasCalcite && hasDissolvedCo2;
    steps.push({
      id: 'chain_caco3_excess_co2',
      stageLabel_vi: dissolving ? 'Giai đoạn 2 · Kết tủa đang tan trong CO₂ dư' : 'Giai đoạn 2 · Có thể tan nếu sục CO₂ dư',
      stageLabel_en: dissolving ? 'Stage 2 · Redissolving in Excess CO₂' : 'Stage 2 · Soluble in Excess CO₂',
      equation: 'CaCO₃(s)↓ + CO₂(aq) + H₂O(l) ⇌ Ca(HCO₃)₂(aq)',
      condition_vi: dissolving
        ? 'CO₂ dư hòa tan tạo axit cacbonic chuyển CaCO₃ trắng đục thành Ca(HCO₃)₂ trong suốt'
        : 'Tiếp tục sục thêm khí CO₂ dư vào dung dịch trắng đục để thấy kết tủa tan trong lại',
      condition_en: dissolving
        ? 'Excess dissolved CO₂ converts milky CaCO₃ into crystal-clear Ca(HCO₃)₂'
        : 'Continue bubbling excess CO₂ into milky limewater to watch it clear again',
      detail_vi: dissolving
        ? 'Cân bằng cacbonat dịch chuyển tạo ion HCO₃⁻ tan hoàn toàn — độ đục giảm dần về trong suốt.'
        : 'Nước vôi trong + CO₂ là chuỗi 2 nấc kinh điển: vẩn đục tạo CaCO₃↓, rồi trong veo lại khi CO₂ dư.',
      detail_en: dissolving
        ? 'Carbonate equilibrium shifts to soluble HCO₃⁻ — turbidity drops back to crystal clear.'
        : 'Classic 2-stage limewater test: milky CaCO₃ precipitation followed by re-clearing in excess CO₂.',
      tone: 'cyan',
      active: dissolving,
    });
  }

  // 5. Amphoteric hydroxide & copper-ammine complexation cascades
  const hasAlOh3 = hasBulkSpecies(vessel.contents, 'Al(OH)3', ['s']);
  const hasZnOh2 = hasBulkSpecies(vessel.contents, 'Zn(OH)2', ['s']);
  const hasCuOh2 = hasBulkSpecies(vessel.contents, 'Cu(OH)2', ['s']);
  if (hasAlOh3 && hasWater) {
    const hasExcessBase = hasBulkSpecies(vessel.contents, 'NaOH', ['aq']) || hasBulkSpecies(vessel.contents, 'KOH', ['aq']);
    steps.push({
      id: 'chain_aloh3_amphoteric',
      stageLabel_vi: hasExcessBase ? 'Nấc 2 · Tan lưỡng tính trong kiềm dư' : 'Chuỗi lưỡng tính · Thêm NaOH dư để hòa tan',
      stageLabel_en: hasExcessBase ? 'Stage 2 · Amphoteric Dissolution' : 'Amphoteric Chain · Excess NaOH dissolves gel',
      equation: 'Al(OH)₃(s) + NaOH(aq) → Na[Al(OH)₄](aq)',
      condition_vi: 'Hydroxit lưỡng tính tan hoàn toàn trong kiềm mạnh dư tạo phức aluminat trong suốt',
      condition_en: 'Amphoteric gel dissolves completely in excess strong base to clear aluminate',
      detail_vi: 'Thêm dư NaOH vào keo trắng Al(OH)₃ sẽ hòa tan kết tủa thành dung dịch trong suốt.',
      detail_en: 'Adding excess NaOH dissolves the white Al(OH)₃ gel into a clear aluminate solution.',
      tone: 'emerald',
      active: hasExcessBase,
    });
  } else if (hasZnOh2 && hasWater) {
    const hasExcessBase = hasBulkSpecies(vessel.contents, 'NaOH', ['aq']) || hasBulkSpecies(vessel.contents, 'KOH', ['aq']);
    steps.push({
      id: 'chain_znoh2_amphoteric',
      stageLabel_vi: hasExcessBase ? 'Nấc 2 · Tan lưỡng tính trong kiềm dư' : 'Chuỗi lưỡng tính · Tan trong NaOH dư',
      stageLabel_en: hasExcessBase ? 'Stage 2 · Amphoteric Dissolution' : 'Amphoteric Chain · Soluble in excess NaOH',
      equation: 'Zn(OH)₂(s) + 2NaOH(aq) → Na₂[Zn(OH)₄](aq)',
      condition_vi: 'Kết tủa keo trắng Zn(OH)₂ tan trong kiềm mạnh dư tạo phức kẽm hydroxo',
      condition_en: 'White Zn(OH)₂ gel dissolves in excess base to form tetrahydroxozincate',
      detail_vi: 'Kết tủa trắng Zn(OH)₂ sẽ tan hết nếu tiếp tục rót thêm NaOH dư.',
      detail_en: 'Continue adding NaOH to watch the white Zn(OH)₂ precipitate redissolve cleanly.',
      tone: 'emerald',
      active: hasExcessBase,
    });
  } else if (hasCuOh2 && hasWater && (hasBulkSpecies(vessel.contents, 'NH3', ['aq', 'g']) || /cuoh2_nh3/.test(rxnId))) {
    steps.push({
      id: 'chain_cuoh2_ammine',
      stageLabel_vi: 'Nấc 2 · Tạo phức đồng ammin xanh thẫm',
      stageLabel_en: 'Stage 2 · Deep Royal-Blue Ammine Complex',
      equation: 'Cu(OH)₂(s) + 4NH₃(aq) → [Cu(NH₃)₄](OH)₂(aq)',
      condition_vi: 'NH₃ dư phối trí 4 phối tử quanh Cu²⁺ hòa tan kết tủa xanh lam',
      condition_en: 'Excess NH₃ coordinates Cu²⁺, dissolving blue Cu(OH)₂ into deep royal-blue Schweizer solution',
      detail_vi: 'Kết tủa xanh lam Cu(OH)₂ tan vào dung dịch NH₃ dư cho màu xanh lam thẫm đặc trưng.',
      detail_en: 'Sky-blue Cu(OH)₂ gel dissolves in excess NH₃ to produce intense royal-blue [Cu(NH₃)₄]²⁺.',
      tone: 'cyan',
      active: true,
    });
  }

  // Keep order deterministic and remove any step whose formula is identical to nothing
  void vesselLiquidSurfaceY;
  void identifySpecies;
  return steps;
}
