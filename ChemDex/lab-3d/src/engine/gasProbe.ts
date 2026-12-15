import type { VesselState } from '../types/chemistry';
import { ambientGasPressure, headspaceVolumeMl, IDEAL_GAS_R_L_ATM, isFreeHeadspaceGas } from './headspacePressure';
import { identifySpecies } from '../science/speciesIdentity';

// Passive tracer for the exhaust still passing through the open mouth. This
// is not inventory and can never be poured, weighed or consumed as reagent.
export type Tracer = { o2: number; co2: number; inert: number; unknown: number };
export type Tool = 'match' | 'ember' | 'lime';
export type Probe = {
  tool: Tool;
  depth: number;
  target: number;
  fuel: number;
  glow: number;
  flame: number;
  exposure: number;
  dose: number;
  result: 'ready' | 'steady' | 'dim' | 'out' | 'bright' | 'relit' | 'spent' | 'clear' | 'cloudy' | 'clearing';
};
export const probeTypes = ['beaker', 'test_tube', 'flask', 'cylinder'];
export const gases = {
  air: { o2: 0, co2: 0, inert: 0, unknown: 0 },
  oxygen: { o2: 0.9, co2: 0, inert: 0, unknown: 0 },
  carbon: { o2: 0, co2: 0.92, inert: 0, unknown: 0 },
  nitrogen: { o2: 0, co2: 0, inert: 0.94, unknown: 0 },
};
export function oxygenFraction(t: Tracer) {
  return t.o2 + 0.2095 * Math.max(0, 1 - t.o2 - t.co2 - t.inert - t.unknown);
}
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function add(row: Tracer, key: string, n: number) {
  if (!(n > 0) || !Number.isFinite(n)) return;
  const f = identifySpecies(key).formula;
  if (f === 'O2') row.o2 += n;
  else if (f === 'CO2') row.co2 += n;
  else if (['N2', 'He', 'Ne', 'Ar'].includes(f)) row.inert += n;
  else if (f !== 'H2O') row.unknown += n;
}
const total = (t: Tracer) => t.o2 + t.co2 + t.inert + t.unknown;
function scale(t: Tracer, m: number): Tracer {
  return { o2: t.o2 * m, co2: t.co2 * m, inert: t.inert * m, unknown: t.unknown * m };
}
export function traceMouth(
  v: VesselState,
  previous: Tracer | undefined,
  dt: number,
  vent = false,
): Tracer | undefined {
  if (v.isShattered || !probeTypes.includes(v.type) || (v.isSealed && !vent)) return;
  if (!(dt > 0) || !Number.isFinite(dt)) return previous;
  const input = { ...gases.air };
  if (vent) {
    for (const c of v.contents) if (isFreeHeadspaceGas(c)) add(input, c.formula, c.moles / dt);
  } else {
    for (const [key, rate] of Object.entries(v.gasFlux?.escaped_mol_s ?? {})) add(input, key, rate);
  }
  const rate = total(input);
  if (!previous && !rate) return;
  const capacity =
    (ambientGasPressure(v) * Math.max(0, headspaceVolumeMl(v))) /
    1000 /
    (IDEAL_GAS_R_L_ATM * (v.temperature_c + 273.15));
  if (!(capacity > 0) || !Number.isFinite(capacity)) return;
  // Constant volume, well mixed exhaust with a simultaneous air exchange.
  // Time constants are qualitative visual parameters, not detection limits.
  const exchange = v.type === 'beaker' ? 0.42 : v.type === 'flask' ? 0.16 : 0.22;
  const k = rate / capacity + exchange;
  const retained = Math.exp(-k * dt);
  const next = scale(previous ?? gases.air, retained);
  const inc = scale(input, (1 - retained) / (k * capacity));
  for (const key of Object.keys(next) as (keyof Tracer)[]) next[key] += inc[key];
  return total(next) > 1e-5 ? next : undefined;
}
export function probeBlock(v: VesselState, occupied = false) {
  if (v.isShattered || !probeTypes.includes(v.type)) return 'Dụng cụ này không hỗ trợ thử khí.';
  if (v.isSealed || occupied) return 'Miệng bình đang có nút hoặc dụng cụ khác.';
  if (Math.abs(v.rotationZ ?? 0) > 0.08 || v.physicalMotion) return 'Đặt bình thẳng đứng trên bàn.';
  if (v.isBoiling || v.temperature_c >= 85 || (v.fumingIntensity ?? 0) > 0.01)
    return 'Bình nóng hoặc có hơi thoát mạnh.';
  if (!(headspaceVolumeMl(v) - (v.foam_ml ?? 0) > v.capacity_ml * 0.08))
    return 'Không đủ khoảng trống phía trên chất lỏng.';
  if (
    (v.probeAir?.unknown ?? 0) > 1e-5 ||
    v.contents.some(
      (c) =>
        isFreeHeadspaceGas(c) &&
        c.moles > 1e-10 &&
        !['O2', 'N2', 'Ar', 'CO2', 'He', 'Ne', 'H2O'].includes(identifySpecies(c.formula).formula),
    )
  )
    return 'Mô hình không hỗ trợ thử hỗn hợp khí này.';
  return '';
}
export function freshProbe(tool: Tool): Probe {
  return {
    tool,
    depth: 0,
    target: 0,
    fuel: 1,
    glow: tool === 'lime' ? 0 : 1,
    flame: tool === 'match' ? 1 : 0,
    exposure: 0,
    dose: 0,
    result: 'ready',
  };
}
export function cloudiness(dose: number) {
  return clamp(dose / 0.9) * (1 - clamp((dose - 1.45) / 2.4));
}
// Substeps keep transitions and thresholds stable when the time scale changes.
export function advanceProbe(p: Probe, air: Tracer, seconds: number): Probe {
  if (!(seconds > 0) || !Number.isFinite(seconds)) return p;
  const a = { ...p };
  for (let left = Math.min(seconds, 30); left > 1e-8; left -= 1 / 60) {
    const dt = Math.min(left, 1 / 60);
    a.depth += Math.sign(a.target - a.depth) * Math.min(Math.abs(a.target - a.depth), dt * 1.25);
    const mix = clamp((a.depth - 0.27) / 0.32);
    const oxygen = 0.2095 + (oxygenFraction(air) - 0.2095) * mix;
    const inside = mix > 0.05;
    if (a.tool === 'lime') {
      a.exposure += mix * dt;
      a.dose = Math.min(4, a.dose + mix * air.co2 * dt * 0.68);
      a.result = a.dose >= 1.45 ? 'clearing' : a.dose > 0.12 ? 'cloudy' : a.exposure > 0.6 ? 'clear' : 'ready';
      continue;
    }
    if (a.result === 'out' || a.result === 'spent') continue;
    const burning = a.tool === 'match' || a.result === 'relit';
    a.fuel = Math.max(0, a.fuel - dt * (burning ? 0.044 : 0.021) * (1 + Math.max(0, oxygen - 0.21) * 2.6));
    if (!a.fuel) {
      a.result = 'spent';
      a.flame = 0;
      a.glow = 0;
      continue;
    }
    if (oxygen < 0.15) {
      a.exposure = Math.min(0, a.exposure) - dt;
      a.flame = Math.max(0, a.flame - dt * 4);
      a.glow = Math.max(0, a.glow - dt * 1.65);
      if (a.glow === 0) {
        a.result = 'out';
        a.flame = 0;
      } else if (a.result !== 'relit') a.result = 'dim';
      continue;
    }
    a.exposure = oxygen > 0.32 ? Math.max(0, a.exposure) + dt : 0;
    if (!burning && a.exposure >= 0.32) a.result = 'relit';
    const lit = burning || a.result === 'relit';
    a.glow = Math.min(1, a.glow + dt * 3);
    const target = lit ? Math.min(1.85, oxygen / 0.2095) : 0;
    a.flame += (target - a.flame) * (1 - Math.exp(-dt * 9));
    if (a.result !== 'relit') a.result = !inside ? 'ready' : lit && oxygen > 0.32 ? 'bright' : 'steady';
  }
  return a;
}
export function probeActive(p?: Probe) {
  if (!p) return false;
  if (p.target !== p.depth) return true;
  return p.tool === 'lime' ? p.depth > 0.27 && p.dose < 4 : p.result !== 'out' && p.result !== 'spent';
}
export function stepObservation(v: VesselState, prev: VesselState, dt: number, occupied = false): VesselState {
  if (
    !v.gasProbe &&
    !prev.gasProbe &&
    !prev.probeAir &&
    !v.probeAir &&
    !Object.keys(v.gasFlux?.escaped_mol_s ?? {}).length
  )
    return v;
  const probeAir = traceMouth(v, prev.probeAir, dt);
  const probe = prev.gasProbe ?? v.gasProbe;
  const gasProbe =
    probe && !probeBlock({ ...v, probeAir }, occupied)
      ? probeActive(probe)
        ? advanceProbe(probe, probeAir ?? gases.air, dt)
        : probe
      : undefined;
  if (v.probeAir === probeAir && v.gasProbe === gasProbe) return v;
  return { ...v, probeAir, gasProbe };
}
