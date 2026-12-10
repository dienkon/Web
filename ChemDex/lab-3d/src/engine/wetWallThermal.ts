import type { VesselState } from '../types/chemistry';
import { applyThermalEnergy, sampleHeatCapacity } from './thermalState';
import { wallThermalPaths } from './wallThermalPaths';
import { DEFAULT_LAB_ENVIRONMENT, waterBoilingPointAtPressure } from '../science/labEnvironment';
import { stepWallWaterPhase } from '../science/wallWaterPhase';
import { aqueousWaterBoundary } from '../science/aqueousWaterBoundary';
import { scalePourSample, type PourParcel } from './pourTransport';
import { emptySurfaceWaterExchange } from './surfaceDropExchange';

/** Exact film segments against an implicit final bulk temperature. The scalar
 * bracket couples finite bulk heat/phase capacity without explicit overshoot.
 * First-order operator splitting; finite boiling/dryout, no glass inertia/ice. */
export function stepWetWallThermal(v: VesselState, dt: number, includedDryHeat_J = 0, enabled = true,
  surfaceCaps: readonly PourParcel[] = []) {
  const air = v.effectsEnvironment?.temperature_c ?? v.environment?.temperature_c ?? DEFAULT_LAB_ENVIRONMENT.temperature_c;
  const paths = wallThermalPaths(v, air, surfaceCaps), temperatures: { innerWall_c?: number; outerWall_c?: number } = {};
  const surfaceExchange = emptySurfaceWaterExchange();
  const empty = { temperatures, innerVapor_g: 0, innerVaporEnergy_J: 0, innerVaporTemperatureMass_c_g: 0,
    surfaceCaps, surfaceExchange };
  if (!(dt > 0) || !Number.isFinite(dt) || !v.wallCondensation && !surfaceCaps.length) return { ...empty, vessel: v };
  const marked = { ...v, ...(v.wallCondensation ? { wallCondensation: { ...v.wallCondensation,
    thermalStatus: !enabled && paths.patches.length ? 'deferred-state-transition' : paths.status } } : {}) };
  const markCaps = (reason: string) => surfaceCaps.map(p => p.targetId === v.id && p.surfaceDrop
    ? { ...p, surfaceDrop: { ...p.surfaceDrop, thermalStatus: reason } } : p);
  if (paths.patches.length + paths.surfacePatches.length === 0 || !enabled || !Number.isFinite(includedDryHeat_J))
    return { ...empty, vessel: marked, surfaceCaps: markCaps(!enabled ? 'deferred-state-transition' : paths.status === 'dry' ? 'unsupported-liquid-state' : paths.status) };
  const boiling = waterBoilingPointAtPressure(v.effectsEnvironment?.pressure_atm ?? v.environment?.pressure_atm);
  const allPatches: { side: 'inner' | 'outer'; parcelId?: string; mass_g: number; temperature_c: number;
    sample_W_K: number; air_W_K: number; replacedDry_W_K: number }[] = [...paths.patches,
    ...paths.surfacePatches.map(p => ({ ...p, side: 'outer' as const }))];
  let activePatches = allPatches, dryCredit = includedDryHeat_J, partialSealed = false;
  const evaluate = (bulk: number) => activePatches.map(p => ({ side: p.side, parcelId: p.parcelId, ...stepWallWaterPhase({
    dt, mass_g: p.mass_g, temperature_c: p.temperature_c, boiling_c: boiling,
    sample_c: bulk, air_c: air, sample_W_K: p.sample_W_K, air_W_K: p.air_W_K,
    allowBoiling: p.side === 'outer' || !v.isSealed,
  }) }));
  let anchor = evaluate(v.temperature_c);
  if (anchor.some(p => !p.valid && p.reason === 'unsupported-sealed-boiling' && p.side === 'inner')) {
    activePatches = allPatches.filter(p => p.side !== 'inner'); partialSealed = true;
    temperatures.innerWall_c = v.wallCondensation!.innerWall_c;
    dryCredit *= activePatches.reduce((s, p) => s + p.replacedDry_W_K, 0)
      / allPatches.reduce((s, p) => s + p.replacedDry_W_K, 0);
    anchor = evaluate(v.temperature_c);
  }
  const creditOnlyTemperature = applyThermalEnergy(v, dryCredit, dt).temperature_c;
  let low = Math.min(v.temperature_c, creditOnlyTemperature, air, ...allPatches.map(p => p.temperature_c));
  let high = Math.max(v.temperature_c, creditOnlyTemperature, air, ...allPatches.map(p => p.temperature_c));
  const capacity = sampleHeatCapacity(v);
  const failure = (reason: string) => ({ ...empty, surfaceCaps: markCaps(reason), vessel: { ...marked,
    ...(marked.wallCondensation ? { wallCondensation: { ...marked.wallCondensation, thermalStatus: reason } } : {}) } });
  if (activePatches.length === 0) return failure('unsupported-sealed-boiling');
  if (anchor.some(p => !p.valid)) return failure(anchor.find(p => !p.valid)!.reason);
  const candidate = v.temperature_c + (dryCredit - anchor.reduce((s, p) => s + p.fromSample_J, 0))
    / (capacity + anchor.reduce((s, p) => s + p.fromSampleSlope_J_K, 0));
  const predictedNodes = Number.isFinite(candidate) ? evaluate(candidate) : [];
  const prediction = applyThermalEnergy(v, dryCredit - predictedNodes.reduce((s, p) => s + p.fromSample_J, 0), dt);
  const linear = candidate >= low && candidate <= high && predictedNodes.every(p => p.valid)
    && Math.abs(candidate - prediction.temperature_c) < 1e-11;
  if (linear) { low = candidate; high = candidate; }
  for (let i = 0; !linear && i < 56; i++) {
    const trial = (low + high) / 2, nodes = evaluate(trial);
    if (nodes.some(p => !p.valid)) return failure(nodes.find(p => !p.valid)!.reason);
    const sampleHeat = nodes.reduce((s, p) => s + p.fromSample_J, 0);
    const response = applyThermalEnergy(v, dryCredit - sampleHeat, dt).temperature_c;
    if (!Number.isFinite(response)) return failure('numerical-limit');
    if (response > trial) low = trial; else high = trial;
  }
  const result = evaluate((low + high) / 2);
  const fromSample = result.reduce((s, p) => s + p.fromSample_J, 0), fromAir = result.reduce((s, p) => s + p.fromAir_J, 0);
  if (result.some(p => !p.valid) || ![fromSample, fromAir, ...result.map(p => p.temperature_c)].every(Number.isFinite)) return failure('numerical-limit');
  const thermal = applyThermalEnergy(v, dryCredit - fromSample, dt);
  const wallResult = result.filter(p => p.parcelId === undefined), capResult = result.filter(p => p.parcelId !== undefined);
  const wallSample = wallResult.reduce((s, p) => s + p.fromSample_J, 0), wallAir = wallResult.reduce((s, p) => s + p.fromAir_J, 0);
  const replaced = activePatches.reduce((s, p) => s + p.replacedDry_W_K, 0);
  const capCredit = replaced > 0 ? dryCredit * activePatches.filter(p => p.parcelId !== undefined)
    .reduce((s, p) => s + p.replacedDry_W_K, 0) / replaced : 0;
  surfaceExchange.heatFromSupport_J = capResult.reduce((s, p) => s + p.fromSample_J, 0);
  surfaceExchange.heatFromAir_J = capResult.reduce((s, p) => s + p.fromAir_J, 0);
  surfaceExchange.dryHeatReplaced_J = capCredit;
  for (const p of wallResult) temperatures[`${p.side}Wall_c`] = p.temperature_c;
  const oldWall = v.wallCondensation;
  const wall = oldWall ? { ...oldWall, ...temperatures,
    thermalStatus: partialSealed ? 'partial-sealed-boiling' : wallResult.some(p => p.evaporated_g > 0)
      ? wallResult.some(p => p.mass_g === 0) ? 'finite-dryout' : 'finite-boiling' : marked.wallCondensation!.thermalStatus,
    filmHeatFromSample_J: (oldWall.filmHeatFromSample_J ?? 0) + wallSample,
    filmHeatFromAir_J: (oldWall.filmHeatFromAir_J ?? 0) + wallAir,
    filmSensibleEnergyChange_J: (oldWall.filmSensibleEnergyChange_J ?? 0) + wallResult.reduce((s, p) => s + p.storedChange_J, 0),
    dryHeatReplaced_J: (oldWall.dryHeatReplaced_J ?? 0) + dryCredit - capCredit,
    heatRejected_J: oldWall.heatRejected_J - wallAir,
    heatTransferredToSample_J: oldWall.heatTransferredToSample_J - wallSample,
  } : undefined;
  const capResults = new Map(capResult.map(p => [p.parcelId!, p]));
  const updatedCaps = surfaceCaps.flatMap(p => {
    const r = capResults.get(p.id);
    if (!r) return [p.targetId === v.id && p.surfaceDrop ? { ...p, surfaceDrop: { ...p.surfaceDrop, thermalStatus: 'unsupported-liquid-state' } } : p];
    surfaceExchange.released_g += r.evaporated_g;
    surfaceExchange.releasedEnergy_J += r.vaporEnergy_J;
    if (!(r.mass_g > 0)) return [];
    const sample = { ...scalePourSample(p.sample, r.mass_g / p.sample.mass_g), temperature_c: r.temperature_c };
    return [{ ...p, sample, releasedVolume_ml: sample.volume_ml, surfaceDrop: { ...p.surfaceDrop!,
      thermalStatus: r.evaporated_g > 0 ? 'finite-boiling' : 'finite-liquid' } }];
  });
  let innerVapor_g = 0, innerVaporEnergy_J = 0, innerVaporTemperatureMass_c_g = 0;
  for (const r of wallResult) {
    const ratio = r.mass_g / oldWall![`${r.side}_g`];
    wall![`${r.side}_g`] = r.mass_g;
    if (r.evaporated_g > 0) {
      wall![`${r.side}Beads`] = wall![`${r.side}Beads`]?.map(b => ({ ...b, mass_g: b.mass_g * ratio })).filter(b => b.mass_g > 0);
      wall![`${r.side}ThermalEvaporated_g`] = (wall![`${r.side}ThermalEvaporated_g`] ?? 0) + r.evaporated_g;
      wall![`${r.side}ThermalVaporEnergy_J`] = (wall![`${r.side}ThermalVaporEnergy_J`] ?? 0) + r.vaporEnergy_J;
      if (r.side === 'inner') { innerVapor_g += r.evaporated_g; innerVaporEnergy_J += r.vaporEnergy_J;
        innerVaporTemperatureMass_c_g += r.vaporTemperatureMass_c_g; }
      else wall!.ambientReleased_g += r.evaporated_g;
    }
  }
  const lostVolume = surfaceCaps.reduce((s, p) => s + p.sample.volume_ml, 0) - updatedCaps.reduce((s, p) => s + p.sample.volume_ml, 0);
  const lostMass = surfaceCaps.reduce((s, p) => s + p.sample.mass_g, 0) - updatedCaps.reduce((s, p) => s + p.sample.mass_g, 0);
  const updated = { ...v, ...thermal,
    ...(lostMass > 0 ? { outerWallCoatingMass_g: Math.max(0, (v.outerWallCoatingMass_g ?? 0) - lostMass),
      outerWallCoating_ml: Math.max(0, (v.outerWallCoating_ml ?? 0) - lostVolume) } : {}) }, boundary = aqueousWaterBoundary(updated);
  // A zero-net film correction is not a new thermal time step. Retain the
  // already metered bulk boiling source while the corrected sample is still
  // at Tb; a real subcooling, dryout or unsupported state ends it.
  const isBoiling = !updated.isSealed && !updated.thermalModelLimit && boundary.water_g > 0
    && (v.isBoiling || thermal.isBoiling === true) && updated.temperature_c >= boundary.boiling_c - 1e-8;
  return { vessel: { ...updated, isBoiling,
    boilingIntensity: isBoiling ? Math.max(v.boilingIntensity ?? 0, thermal.boilingIntensity ?? 0) : 0,
    wallCondensation: wall }, temperatures, innerVapor_g, innerVaporEnergy_J, innerVaporTemperatureMass_c_g,
    surfaceCaps: updatedCaps, surfaceExchange };
}
