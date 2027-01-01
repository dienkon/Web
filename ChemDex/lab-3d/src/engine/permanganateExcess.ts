import type { VesselState } from '../types/chemistry';
import { availableReagent } from '../science/reagentAvailability';
import { partitionDryStock } from '../physical/stockLiquidContact';
import { allocateStockConsumption } from '../physical/stockConsumption';
import { transferSolidPhase } from './solidPhaseTransfer';
import { calculateBeerLambertColor } from './ledger';

// Room-temperature endpoint estimate after redox. ICSC 0672 reports
// 6.4 g/100 mL water at 20 C. Approximate 1 g water as 1 mL here.
// This is not a solubility curve or an activity model for mixed salts.
// https://www.inchem.org/documents/icsc/icsc/eics0672.htm
export function dissolvePermanganateExcess(v: VesselState): VesselState {
  if (
    !(v.volume_ml > 0 && v.temperature_c >= 15 && v.temperature_c <= 35) ||
    !v.contents.some((c) => availableReagent(c, 'KMnO4', 's'))
  )
    return v;
  const { reactiveContents: wet, inertContents } = partitionDryStock(v);
  let water = 0,
    dissolved = 0,
    dissolvedMass = 0,
    solid = 0,
    solidMass = 0;
  for (const c of wet) {
    if (availableReagent(c, 'H2O', 'l')) water += c.mass_g;
    if (availableReagent(c, 'KMnO4', 'aq') && c.phase === 'aq') {
      dissolved += c.moles;
      dissolvedMass += c.mass_g;
    }
    if (availableReagent(c, 'KMnO4', 's') && c.phase === 's') {
      solid += c.moles;
      solidMass += c.mass_g;
    }
  }
  const capacity = water * 0.064 - dissolvedMass;
  if (!(capacity > 0 && solidMass > 0 && solid > 0)) return v;
  const target = dissolved + solid * Math.min(1, capacity / solidMass);
  const contents = [...transferSolidPhase(wet, 'KMnO4', target, v.volume_ml), ...inertContents];
  return {
    ...v,
    contents,
    stockMotion: allocateStockConsumption(v, contents),
    liquidColor: calculateBeerLambertColor(contents, v.volume_ml, v.liquidColor),
    substances: [...new Set(contents.filter((c) => c.moles > 1e-12).map((c) => c.formula))],
  };
}
