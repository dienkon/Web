import type { SubstanceContent, VesselState } from '../types/chemistry';
import { assessAcidDilutionOrderHazard, type AcidDilutionOrderAssessment } from './sulfuricDilutionEnthalpy';
import { sameMolecularFormula } from './speciesIdentity';
import { withdrawAliquot, type LiquidAliquot } from '../handling/aliquot';
import { vesselInterior } from './vesselDimensions';
import { vesselLocalToWorld } from './vesselScale';
import { LAB_PHYSICS } from '../engine/interactionEngine';

export interface SulfuricDilutionEvaluation extends AcidDilutionOrderAssessment {
  violentSplatter: boolean;
  incomingWater_ml: number;
  splatterVolume_ml: number;
  dropletCount: number;
  splatterSpeed: number;
  surfaceFlashTemp_c: number;
}

export interface SulfuricSplatterOutcome {
  vessel: VesselState;
  ejected: LiquidAliquot | null;
  splatterSites: Array<[number, number, number]>;
  mouthWorldPos: [number, number, number];
  dropletCount: number;
  splatterSpeed: number;
  violentSplatter: boolean;
  warning_vi?: string;
  warning_en?: string;
}

function incomingWaterVolumeMl(contents: readonly SubstanceContent[]): number {
  let mass_g = 0;
  for (const item of contents) {
    if (item.location && item.location !== 'bulk') continue;
    if (sameMolecularFormula(item.formula, 'H2O') && Number.isFinite(item.mass_g) && item.mass_g > 0) {
      mass_g += item.mass_g;
    }
  }
  return mass_g; // ~1 g/mL for H2O
}

/**
 * Evaluates whether a real liquid-into-vessel addition represents:
 * - Undiluted stock into an empty vessel (no dilution hazard)
 * - Safe order: concentrated H2SO4 added slowly into excess water (smooth warming, no violent splatter)
 * - Wrong order: water / dilute aqueous liquid poured into concentrated H2SO4 (>= 70% w/w),
 *   trapping lighter water at the top interface so hydration heat flashes surface boiling (>100 °C)
 *   and violently ejects hot corrosive acid droplets outward!
 */
export function evaluateSulfuricDilutionContact(
  receiverBefore: Pick<VesselState, 'contents' | 'volume_ml' | 'temperature_c'>,
  incomingContents: readonly SubstanceContent[],
  incomingVolume_ml: number,
): SulfuricDilutionEvaluation {
  // Pouring concentrated H2SO4 into a dry/empty vessel is NOT mixing with added water.
  if (!(receiverBefore.volume_ml > 0.05) || !(incomingVolume_ml > 1e-6)) {
    return {
      applicable: false,
      waterIntoConcentratedAcid: false,
      heatReleased_J: 0,
      adiabaticDeltaT_K: 0,
      localContactDeltaT_K: 0,
      violentSplatter: false,
      incomingWater_ml: 0,
      splatterVolume_ml: 0,
      dropletCount: 0,
      splatterSpeed: 0,
      surfaceFlashTemp_c: receiverBefore.temperature_c,
    };
  }

  const assessment = assessAcidDilutionOrderHazard(receiverBefore.contents, incomingContents);
  const incomingWater_ml = incomingWaterVolumeMl(incomingContents);
  const surfaceFlashTemp_c = receiverBefore.temperature_c + assessment.localContactDeltaT_K;

  // Violent flash-boil splatter occurs when water/dilute liquid hits concentrated H2SO4 (>=70% w/w)
  // and interfacial hydration heat spikes the top layer past boiling (~100 °C).
  const violentSplatter =
    assessment.applicable &&
    assessment.waterIntoConcentratedAcid &&
    incomingWater_ml >= 0.08 &&
    surfaceFlashTemp_c >= 96;

  const intensity = violentSplatter
    ? Math.max(0.35, Math.min(1.0, (surfaceFlashTemp_c - 90) / 140 + Math.sqrt(incomingWater_ml) * 0.14))
    : 0;

  const splatterVolume_ml = violentSplatter
    ? Math.max(0.45, Math.min(7.5, 0.85 + incomingWater_ml * 0.32 * intensity))
    : 0;

  return {
    ...assessment,
    violentSplatter,
    incomingWater_ml,
    splatterVolume_ml,
    dropletCount: violentSplatter ? Math.round(44 + intensity * 52) : 0,
    splatterSpeed: violentSplatter ? 4.2 + intensity * 1.8 : 0,
    surfaceFlashTemp_c,
  };
}

/**
 * Applies physical thermal warming and—for wrong-order water-into-conc.-H2SO4—
 * withdraws a real, finite mass-conserving fraction of hot corrosive liquid to
 * scatter onto the workbench as ballistic acid splatter.
 */
export function applySulfuricDilutionHazard(
  vesselAfterMix: VesselState,
  evaluation: SulfuricDilutionEvaluation,
  now_ms = Date.now(),
): SulfuricSplatterOutcome | null {
  if (!evaluation.applicable) return null;

  const topLocalY = vesselInterior(vesselAfterMix.type)?.topY ?? 0.9;
  const mouthWorldPos = vesselLocalToWorld(vesselAfterMix, [0, topLocalY, 0]);

  // SAFE ORDER (conc. H2SO4 poured into water): dense acid sinks and disperses heat across
  // the water bulk -> smooth exothermic warming + light steam if hot, NEVER violent splatter.
  if (!evaluation.violentSplatter) {
    const bulkDelta = Math.min(68, Math.max(0, evaluation.adiabaticDeltaT_K));
    const nextTemp = Math.round(Math.min(99.2, Math.max(vesselAfterMix.temperature_c, vesselAfterMix.temperature_c + bulkDelta)) * 10) / 10;
    const fuming = nextTemp >= 68 ? Math.min(0.42, (nextTemp - 65) / 80) : (vesselAfterMix.fumingIntensity ?? 0);
    return {
      vessel: {
        ...vesselAfterMix,
        temperature_c: nextTemp,
        fumingIntensity: fuming,
        fumingColor: fuming > 0 ? '#f8fafc' : vesselAfterMix.fumingColor,
        condensationMist: Math.max(vesselAfterMix.condensationMist ?? 0, nextTemp >= 55 ? Math.min(0.65, (nextTemp - 52) / 55) : 0),
      },
      ejected: null,
      splatterSites: [],
      mouthWorldPos,
      dropletCount: 0,
      splatterSpeed: 0,
      violentSplatter: false,
    };
  }

  // WRONG ORDER (H2O poured into conc. H2SO4): violent surface flash-boiling & ballistic splatter!
  const maxEjectable = Math.max(0, vesselAfterMix.volume_ml * 0.22);
  const ejectVol = Math.min(evaluation.splatterVolume_ml, maxEjectable);
  let nextVessel = vesselAfterMix;
  let ejected: LiquidAliquot | null = null;

  if (ejectVol > 0.05) {
    const withdrawn = withdrawAliquot(vesselAfterMix, ejectVol);
    if (withdrawn.sample.volume_ml > 1e-6) {
      nextVessel = withdrawn.vessel;
      ejected = {
        ...withdrawn.sample,
        temperature_c: Math.max(withdrawn.sample.temperature_c, 106),
        color: '#e2e8f0',
      };
    }
  }

  const bulkDelta = Math.max(42, Math.min(88, evaluation.adiabaticDeltaT_K + 22));
  const nextTemp = Math.round(Math.min(132, Math.max(104, nextVessel.temperature_c + bulkDelta)) * 10) / 10;

  // Deterministic scattered landing ring around the vessel on the workbench surface
  const siteCount = ejectVol >= 1.6 ? 5 : 4;
  const seed = (now_ms % 997) * 0.017;
  const splatterSites: Array<[number, number, number]> = [];
  for (let i = 0; i < siteCount; i++) {
    const angle = seed + (i / siteCount) * Math.PI * 2 + (i % 2 === 0 ? 0.24 : -0.19);
    const radial = 0.58 + ((i * 37 + (now_ms % 19)) % 12) * 0.105;
    splatterSites.push([
      nextVessel.position[0] + Math.cos(angle) * radial,
      LAB_PHYSICS.TABLE_SURFACE_Y,
      nextVessel.position[2] + Math.sin(angle) * radial,
    ]);
  }

  return {
    vessel: {
      ...nextVessel,
      temperature_c: nextTemp,
      isBoiling: true,
      boilingIntensity: 1.0,
      bumpingSurge: true,
      acidSplatterUntil_ms: now_ms + 4500,
      fumingIntensity: 0.98,
      fumingColor: '#f8fafc',
      condensationMist: Math.max(nextVessel.condensationMist ?? 0, 0.92),
    },
    ejected,
    splatterSites,
    mouthWorldPos,
    dropletCount: evaluation.dropletCount,
    splatterSpeed: evaluation.splatterSpeed,
    violentSplatter: true,
    warning_vi:
      'NGUY HIỂM CỰC ĐỘ: Rót nước vào H₂SO₄ đặc gây sôi nổ cục bộ trên bề mặt và bắn tung tóe axit ăn mòn ra bàn! Nguyên tắc vàng: Luôn rót từ từ axit đặc vào nước, tuyệt đối không làm ngược lại.',
    warning_en:
      'CRITICAL HAZARD: Pouring water into concentrated H2SO4 flashes surface boiling and violently splatters corrosive acid droplets! Always add acid slowly into water, never water into acid.',
  };
}
