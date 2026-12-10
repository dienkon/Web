import type { VesselState } from '../types/chemistry';
import type { PourParcel } from './pourTransport';
import { scalePourSample } from './pourTransport';
import { DEFAULT_LAB_ENVIRONMENT } from '../science/labEnvironment';
import { waterSaturationPressurePa } from '../science/waterSurface';
import { wallDropCap } from '../science/wallDropletGeometry';
import { evaporateWallFilm } from '../science/wallFilmEvaporation';
import { condenseWallFilm } from '../science/wallFilmCondensation';
import { waterLatentHeatJ_G } from '../science/waterThermodynamics';
import { WATER_CP_J_G_K } from './waterProperties';
import { sameMolecularFormula } from '../science/speciesIdentity';
import { vesselLiquidUp } from '../science/vesselLiquidBoundary';

/** Boundary receipts survive detachment, collection and removal of the support.
 * Positive masses/energies record the two directions separately. */
export interface SurfaceWaterExchange {
  collected_g: number;
  released_g: number;
  receivedEnergy_J: number;
  releasedEnergy_J: number;
  /** Signed conductive heat received by caps; dry credit reverses their share
   * of the already integrated dry-vessel cooling, not a second heat source. */
  heatFromSupport_J?: number;
  heatFromAir_J?: number;
  dryHeatReplaced_J?: number;
}
export const emptySurfaceWaterExchange = (): SurfaceWaterExchange => ({ collected_g: 0, released_g: 0,
  receivedEnergy_J: 0, releasedEnergy_J: 0, heatFromSupport_J: 0, heatFromAir_J: 0, dryHeatReplaced_J: 0 });
export function addSurfaceWaterExchange(a: SurfaceWaterExchange, b: SurfaceWaterExchange): SurfaceWaterExchange {
  return { collected_g: a.collected_g + b.collected_g, released_g: a.released_g + b.released_g,
    receivedEnergy_J: a.receivedEnergy_J + b.receivedEnergy_J, releasedEnergy_J: a.releasedEnergy_J + b.releasedEnergy_J,
    heatFromSupport_J: (a.heatFromSupport_J ?? 0) + (b.heatFromSupport_J ?? 0),
    heatFromAir_J: (a.heatFromAir_J ?? 0) + (b.heatFromAir_J ?? 0),
    dryHeatReplaced_J: (a.dryHeatReplaced_J ?? 0) + (b.dryHeatReplaced_J ?? 0) };
}

/** Finite water/room exchange, operator-split from motion. Evaporation uses
 * the shrinking cap; condensation uses its start-of-step area. The retained
 * water supplies/receives latent enthalpy. Support/air conduction is advanced
 * separately by stepWetWallThermal on the accepted thermal clock. Freezing,
 * vapor shielding and room humidity depletion are outside this segment. */
export function exchangeSurfaceDropWater(parcel: PourParcel, dt: number, target?: VesselState | null) {
  const receipt = emptySurfaceWaterExchange(), s = parcel.surfaceDrop;
  const unchanged = { parcel, receipt };
  if (!(dt > 0) || !Number.isFinite(dt) || parcel.stage !== 'surface' || !s || !target || target.isShattered
    || target.type !== s.support.type || target.capacity_ml !== s.support.capacity_ml
    || (target.bodyRevision ?? 0) !== (s.support.bodyRevision ?? 0)
    || !target.position.every(Number.isFinite) || !vesselLiquidUp(target)
    || s.kind === 'plane' && s.planeNormal !== -1 && !target.isSealed) return unchanged;
  const marked = (limit?: string) => ({ ...parcel, surfaceDrop: { ...s,
    waterExchangeModel: 'adiabatic-cap/pressure-driven' as const, waterExchangeLimit: limit } });
  const env = { ...DEFAULT_LAB_ENVIRONMENT, ...target.environment, ...target.effectsEnvironment };
  const rh = env.relativeHumidity ?? .5, sample = parcel.sample;
  if (![env.temperature_c, env.airSpeed_m_s, rh, sample.mass_g, sample.volume_ml, sample.temperature_c].every(Number.isFinite)
    || env.temperature_c < 0 || env.temperature_c >= 373.946 || env.airSpeed_m_s < 0 || rh < 0 || rh > 1
    || sample.mass_g <= 0 || sample.volume_ml <= 0 || sample.temperature_c < 0 || sample.temperature_c >= 373.946
    || !sample.contents.length || sample.contents.some(c => !sameMolecularFormula(c.formula, 'H2O')
      || (c.phase ?? c.state ?? 'l') !== 'l' || !Number.isFinite(c.mass_g) || c.mass_g < 0 || !Number.isFinite(c.moles) || c.moles < 0)
    || Math.abs(sample.contents.reduce((sum, c) => sum + (c.mass_g ?? 0), 0) - sample.mass_g) > sample.mass_g * 1e-8)
    return { parcel: marked('unsupported-water-or-room-state'), receipt };
  const boundary = { gasTemperature_c: env.temperature_c,
    waterPressure_Pa: rh * waterSaturationPressurePa(env.temperature_c), airSpeed_m_s: env.airSpeed_m_s };
  const next = marked();
  if (boundary.waterPressure_Pa > waterSaturationPressurePa(sample.temperature_c)) {
    const step = condenseWallFilm({ mass_g: sample.mass_g, temperature_c: sample.temperature_c,
      area_m2: wallDropCap(sample.mass_g).surfaceArea_m2, dt, boundary,
      vaporSpecificEnthalpy_J_g: WATER_CP_J_G_K * env.temperature_c + waterLatentHeatJ_G(env.temperature_c) });
    if (!step.valid) return { parcel: marked(step.reason), receipt };
    receipt.collected_g = step.condensed_g; receipt.receivedEnergy_J = step.receivedVaporEnergy_J;
    if (step.condensed_g > 0) next.sample = { ...sample, mass_g: sample.mass_g + step.condensed_g,
      volume_ml: sample.volume_ml + step.condensed_g, temperature_c: step.temperature_c,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: sample.mass_g + step.condensed_g,
        moles: sample.contents.reduce((sum, c) => sum + c.moles, 0) + step.condensed_g / 18.015 }] };
  } else {
    const step = evaporateWallFilm({ masses_g: [sample.mass_g], totalMass_g: sample.mass_g,
      temperature_c: sample.temperature_c, dt, boundary });
    if (!step.valid) return { parcel: marked('evaporation-integration-unavailable'), receipt };
    receipt.released_g = step.evaporated_g; receipt.releasedEnergy_J = step.vaporEnergy_J;
    if (step.evaporated_g > 0) next.sample = { ...scalePourSample(sample, step.masses_g[0] / sample.mass_g),
      temperature_c: step.temperature_c };
    if (step.limitedBy === 'liquid-floor') next.surfaceDrop!.waterExchangeLimit = 'freezing-unavailable';
  }
  next.releasedVolume_ml = next.sample.volume_ml;
  return { parcel: next, receipt };
}
