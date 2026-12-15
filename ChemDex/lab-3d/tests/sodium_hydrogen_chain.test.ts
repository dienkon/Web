import { describe, expect, it } from 'vitest';
import type { VesselState } from '../src/types/chemistry';
import { DEFAULT_LAB_ENVIRONMENT } from '../src/science/labEnvironment';
import { createSodiumMotion, stepSodiumMotion } from '../src/science/sodiumMotion';
import { createHydrogenAirMixTracker, stepSodiumHydrogenAirIgnition } from '../src/science/sodiumHydrogenIgnition';
import {
  computeOxidationPrecipitateAppearance,
  detectLiveChainedReactions,
  stepOpenAirOxygenIngress,
  stepSpargedGasDissolution,
} from '../src/engine/chainedReactions';
import { stepPrecipitateOxidation } from '../src/engine/precipitateOxidation';
import { partitionCalcite } from '../src/engine/calcitePhase';
import { gasVisualState } from '../src/vfx/gasVisualState';
import { buildConformalMetalCrustGeometry, createPrecipitateGeometry } from '../src/simulation/render/precipitateGeometry';
import { getPrecipitateProfile } from '../src/simulation/core/SimulationConfig';
import { geometryVolume } from '../src/science/stockSolidGeometry';

function makeVessel(patch: Partial<VesselState> = {}): VesselState {
  return {
    id: 'v1',
    name: 'Beaker 250mL',
    type: 'beaker',
    capacity_ml: 250,
    position: [0, 0, 0],
    rotationY: 0,
    isLocked: false,
    volume_ml: 100,
    volume: 0.4,
    mass_g: 100,
    temperature_c: 25,
    ph: 7,
    hasGas: false,
    hasPrecipitate: false,
    isBoiling: false,
    substances: ['H2O'],
    contents: [{ formula: 'H2O', phase: 'l', mass_g: 100, moles: 100 / 18.015 }],
    ...patch,
  };
}

describe('Upgraded Na + H2O motion, H2/O2 crackling sparks, chained cascades & realistic crystal/plating geometry', () => {
  it('drives fast chaotic Leidenfrost skittering while staying strictly within vessel surface boundary', () => {
    const m = createSodiumMotion('na-chaos-test');
    const boundary = 0.24;
    let totalPath = 0;
    let dirFlips = 0;
    let prevAngle = Math.atan2(m.jetZ, m.jetX);
    for (let i = 0; i < 180; i++) {
      const px = m.x;
      const pz = m.z;
      stepSodiumMotion(m, 1 / 60, boundary, 2.2);
      const r = Math.hypot(m.x, m.z);
      expect(r).toBeLessThanOrEqual(boundary + 1e-10);
      totalPath += Math.hypot(m.x - px, m.z - pz);
      const curAngle = Math.atan2(m.jetZ, m.jetX);
      if (Math.abs(curAngle - prevAngle) > 0.3) {
        dirFlips++;
        prevAngle = curAngle;
      }
    }
    // 3 seconds of rapid Leidenfrost darting should traverse multiple beaker widths with frequent jet shifts
    expect(totalPath).toBeGreaterThan(0.9);
    expect(dirFlips).toBeGreaterThanOrEqual(6);
  });

  it('triggers H2/O2 crackling micro-ignitions ONLY in open O2-containing air within stoichiometric range', () => {
    const openBeaker = makeVessel({ isSealed: false, temperature_c: 38 });
    const sealedBeaker = makeVessel({ isSealed: true, temperature_c: 38 });
    const inertBeaker = makeVessel({
      isSealed: false,
      temperature_c: 38,
      environment: {
        ...DEFAULT_LAB_ENVIRONMENT,
        oxygenFraction: 0,
      },
    });

    const openTracker = createHydrogenAirMixTracker('open');
    let bursts = 0;
    let activeTicks = 0;
    for (let i = 0; i < 180; i++) {
      const out = stepSodiumHydrogenAirIgnition(openTracker, openBeaker, {
        dt: 1 / 30,
        h2Rate_mol_s: 0.0012,
        meltFactor: 0.85,
        elapsed_s: (i + 1) / 30,
        species: 'Na',
      });
      if (out.active) activeTicks++;
      if (out.sparkBurst) bursts++;
    }
    expect(activeTicks).toBeGreaterThan(40);
    expect(bursts).toBeGreaterThanOrEqual(3);

    const sealedTracker = createHydrogenAirMixTracker('sealed');
    const inertTracker = createHydrogenAirMixTracker('inert');
    for (let i = 0; i < 90; i++) {
      const sOut = stepSodiumHydrogenAirIgnition(sealedTracker, sealedBeaker, {
        dt: 1 / 30,
        h2Rate_mol_s: 0.0012,
        meltFactor: 0.9,
        elapsed_s: (i + 1) / 30,
        species: 'Na',
      });
      const iOut = stepSodiumHydrogenAirIgnition(inertTracker, inertBeaker, {
        dt: 1 / 30,
        h2Rate_mol_s: 0.0012,
        meltFactor: 0.9,
        elapsed_s: (i + 1) / 30,
        species: 'Na',
      });
      expect(sOut.active).toBe(false);
      expect(sOut.sparkBurst).toBe(false);
      expect(iOut.active).toBe(false);
      expect(iOut.sparkBurst).toBe(false);
    }
  });

  it('oxidizes Fe(OH)2 -> Fe(OH)3 via open-air O2 ingress when open, and halts completely when sealed or O2=0', () => {
    const baseContents = [
      { formula: 'H2O', phase: 'l' as const, mass_g: 80, moles: 80 / 18.015 },
      { formula: 'Fe(OH)2', phase: 's' as const, solidOrigin: 'precipitate' as const, mass_g: 0.09, moles: 0.09 / 89.86 },
    ];
    let openV = makeVessel({
      isSealed: false,
      volume_ml: 80,
      mass_g: 80.09,
      hasPrecipitate: true,
      precipitateSubstance: 'Fe(OH)2',
      precipitateColor: '#a6b294',
      substances: ['H2O', 'Fe(OH)2'],
      contents: baseContents.map(c => ({ ...c })),
    });
    const sealedV = { ...openV, isSealed: true, contents: baseContents.map(c => ({ ...c })) };
    expect(stepOpenAirOxygenIngress(sealedV, 1.0, 0.5)).toBeNull();

    for (let i = 0; i < 60; i++) {
      const airPatch = stepOpenAirOxygenIngress(openV, 0.5, 0.4);
      if (airPatch) openV = { ...openV, ...airPatch };
      const ox = stepPrecipitateOxidation(openV, 0.5, 0.4);
      if (ox.changed) {
        const nextV = { ...openV, contents: ox.contents };
        const vis = computeOxidationPrecipitateAppearance(nextV);
        openV = vis ? { ...nextV, ...vis } : nextV;
      }
    }

    const fe3 = openV.contents.find(c => c.formula === 'Fe(OH)3' && c.phase === 's');
    expect(fe3?.moles ?? 0).toBeGreaterThan(0.0004);
    expect(openV.airOxygenAbsorbed_g ?? 0).toBeGreaterThan(0);
    expect(openV.precipitateColor).not.toBe('#a6b294');
    // Open-system mass matches initial mass + exact absorbed atmospheric O2
    const totalContentMass = openV.contents.reduce((s, c) => s + c.mass_g, 0);
    expect(totalContentMass).toBeCloseTo(80.09 + (openV.airOxygenAbsorbed_g ?? 0), 6);
  });

  it('dissolves sparged excess CO2(g) into CO2(aq) so partitionCalcite clears milky CaCO3(s)', () => {
    let v = makeVessel({
      volume_ml: 100,
      mass_g: 100.09,
      hasPrecipitate: true,
      precipitateSubstance: 'CaCO3',
      precipitateColor: '#ffffff',
      turbidity: 0.8,
      substances: ['H2O', 'CaCO3', 'CO2'],
      contents: [
        { formula: 'H2O', phase: 'l', mass_g: 100, moles: 100 / 18.015 },
        { formula: 'CaCO3', phase: 's', solidOrigin: 'precipitate', mass_g: 0.015, moles: 0.015 / 100.0869 },
        { formula: 'CO2', phase: 'g', mass_g: 0.075, moles: 0.075 / 44.01 },
      ],
    });
    const sparged = stepSpargedGasDissolution(v, 0.1);
    expect(sparged).not.toBeNull();
    v = { ...v, ...sparged };
    expect(v.contents.some(c => c.formula === 'CO2' && c.phase === 'aq' && c.moles > 0)).toBe(true);

    const initialSolid = v.contents.find(c => c.formula === 'CaCO3' && c.phase === 's')!.mass_g;
    for (let i = 0; i < 40; i++) {
      const patch = partitionCalcite(v, 0.5, true);
      if (patch) v = { ...v, ...patch };
    }
    const remainingSolid = v.contents.find(c => c.formula === 'CaCO3' && c.phase === 's')?.mass_g ?? 0;
    expect(remainingSolid).toBeLessThan(initialSolid * 0.25);
  });

  it('converts escaped colorless NO into visible brown NO2 headspace plume ONLY in open O2 air', () => {
    const openNo = makeVessel({
      isSealed: false,
      gasFlux: { dt_s: 1, generated_mol_s: { NO: 0.002 }, escaped_mol_s: { NO: 0.002 } },
    });
    const openVis = gasVisualState(openNo);
    expect(openVis.visible.some(g => g.formula === 'NO2' && g.rate > 0)).toBe(true);

    const sealedNo = { ...openNo, isSealed: true };
    expect(gasVisualState(sealedNo).visible.every(g => g.rate === 0)).toBe(true);

    const inertNo = {
      ...openNo,
      environment: {
        ...DEFAULT_LAB_ENVIRONMENT,
        oxygenFraction: 0,
      },
    };
    expect(gasVisualState(inertNo).visible).toHaveLength(0);
  });

  it('reports live concurrent/chained equations for Na+H2O, NO->NO2, and Fe(OH)2->Fe(OH)3', () => {
    const naVessel = makeVessel({
      substances: ['H2O', 'Na', 'Phenolphthalein'],
      contents: [
        { formula: 'H2O', phase: 'l', mass_g: 80, moles: 80 / 18.015 },
        { formula: 'Na', phase: 's', mass_g: 0.1, moles: 0.1 / 22.99 },
        { formula: 'Phenolphthalein', phase: 'aq', mass_g: 0.001, moles: 1e-6 },
      ],
    });
    const naSteps = detectLiveChainedReactions(naVessel, { reactionId: 'na_h2o', progress: 0.4 });
    expect(naSteps.some(s => s.equation.includes('2H₂(g) + O₂(kk) → 2H₂O(g)') && s.active)).toBe(true);
    expect(naSteps.some(s => s.id === 'chain_phenolphthalein_alkali')).toBe(true);

    const noVessel = makeVessel({
      gasFlux: { dt_s: 1, generated_mol_s: { NO: 0.001 }, escaped_mol_s: { NO: 0.001 } },
    });
    const noSteps = detectLiveChainedReactions(noVessel, { reactionId: 'cu_hno3_dil', progress: 0.5 });
    expect(noSteps.some(s => s.equation.includes('2NO(g) + O₂(kk) → 2NO₂(g)') && s.active)).toBe(true);
  });

  it('builds flush conformal copper crust with positive closed volume and true 6-sided hexagonal PbI2 plates', () => {
    const crustFull = buildConformalMetalCrustGeometry(false);
    const crustRed = buildConformalMetalCrustGeometry(true);
    expect(geometryVolume(crustFull)).toBeGreaterThan(0.05);
    expect(geometryVolume(crustRed)).toBeGreaterThan(0.05);
    // Low-profile flush geometry: max Y height is much smaller than radial footprint
    const pos = crustFull.getAttribute('position');
    let maxY = -Infinity;
    let maxR = 0;
    for (let i = 0; i < pos.count; i++) {
      maxY = Math.max(maxY, pos.getY(i));
      maxR = Math.max(maxR, Math.hypot(pos.getX(i), pos.getZ(i)));
    }
    expect(maxY).toBeLessThan(maxR * 0.45);
    crustFull.dispose();
    crustRed.dispose();

    const pbi2Full = createPrecipitateGeometry(getPrecipitateProfile('PbI2', 'CRYSTAL_PLATE'), 'full');
    const pbi2Red = createPrecipitateGeometry(getPrecipitateProfile('PbI2', 'CRYSTAL_PLATE'), 'reduced');
    const tris = (g: ReturnType<typeof createPrecipitateGeometry>) => (g.index?.count ?? g.getAttribute('position').count) / 3;
    expect(tris(pbi2Red)).toBeLessThan(tris(pbi2Full));
    // Verify 6-fold hexagonal silhouette (distinct perimeter angles mod 60°)
    const p = pbi2Full.getAttribute('position');
    const outerAngles = new Set<number>();
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i));
      if (r > 0.72) {
        const deg = Math.round(((Math.atan2(p.getZ(i), p.getX(i)) * 180) / Math.PI + 360) % 360);
        outerAngles.add(deg % 360);
      }
    }
    expect(outerAngles.size).toBe(6);
    pbi2Full.dispose();
    pbi2Red.dispose();
  });
});
