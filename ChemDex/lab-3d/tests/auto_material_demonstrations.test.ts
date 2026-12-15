import { describe, expect, it } from 'vitest';
import { AUTO_EXPERIMENTS, AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { ION_GALLERY } from '../src/vfx/programs/library';
import { copperHydration, ironChlorine } from '../src/vfx/programs/library/materialDemonstrations';
import { ReactionProgramSchema } from '../src/shared/programSchema';
import { auditEquation } from '../src/science/balance';
import { assessProgramConditions } from '../src/science/conditions';
import { createStudioSample } from '../src/engine/studioProgram';
import { autoSolid } from '../src/vfx/autoplay/autoSolid';
import { continueLibraryProgram, launchLibraryProgram } from '../src/engine/libraryLaunch';
import { useAppStore } from '../src/store/useAppStore';
import { vesselLocalToWorld } from '../src/science/vesselScale';
import { vesselInterior } from '../src/science/vesselDimensions';
import { findChemical } from '../src/data/chemicals';

describe('Automatic material demonstrations', () => {
  it('uses unique IDs, balanced molecular equations and finite aqueous stocks', () => {
    expect(new Set(AUTO_EXPERIMENTS.map(e => e.id)).size).toBe(AUTO_EXPERIMENTS.length);
    expect(ION_GALLERY.length).toBeGreaterThanOrEqual(90);
    for (const program of [...ION_GALLERY, ironChlorine, copperHydration]) {
      const { species } = program.chemistry;
      ReactionProgramSchema.parse(program);
      const side = (role: string) => species.filter(s => s.role === role)
        .map(s => ({ formula: s.formula, coefficient: s.coeff }));
      expect(auditEquation(side('reactant'), side('product')).valid, program.id).toBe(true);
      for (const s of species.filter(s => s.phase === 'aq' && s.role === 'reactant')) {
        expect(findChemical(`${s.formula} (aq)`).defaultConcentration, s.formula).toBeGreaterThan(0);
      }
    }
  });
  it('keeps wire, chlorine gas, water and dry salt distinct from their aqueous stocks', () => {
    const shell = new AutoExperiment('fe_cl2_burn', false).sample;
    const sample = createStudioSample(ironChlorine, shell);
    const env = { temperature_c: 25, isSealed: true, requireInventory: true };
    expect(assessProgramConditions(ironChlorine, sample.contents, env).ready).toBe(false);
    const ignited = { ...env, ignitedProgramId: ironChlorine.id };
    expect(assessProgramConditions(ironChlorine, sample.contents, ignited).ready).toBe(true);
    expect(assessProgramConditions(ironChlorine, sample.contents.map(c => c.phase === 'g'
      ? { ...c, phase: 'aq' as const } : c), ignited).ready).toBe(false);
    expect(autoSolid('Fe (wire)').morphology).toBe('TURNINGS');
    expect(autoSolid('CuSO4 (solid)').morphology).toBe('POWDER');
    expect(findChemical('CuSO4').type).toBe('liquid');
    const e = new AutoExperiment(copperHydration.id, false);
    expect(e.donors.map(d => d.row.formula)).toEqual(['CuSO4 (solid)', 'H2O']);
    const initial = e.accountedMass_g;
    for (let i = 0; i < 400 && e.phase !== 'complete'; i++) e.tick(0.1);
    expect(e.sample.contents.find(c => c.formula === 'CuSO4·5H2O' && c.phase === 's')?.moles).toBeGreaterThan(0.009);
    expect(e.accountedMass_g).toBeCloseTo(initial, 7);
    expect(e.sample.hasPrecipitate).toBe(false);
  });
  it('runs the manual iron specimen only after the virtual ignition event', () => {
    const saved = useAppStore.getState();
    try {
      useAppStore.setState({ vessels: {}, vesselIds: [], burners: {}, activeKinetics: {}, isSimulationPaused: true });
      const prepared = launchLibraryProgram(ironChlorine.id);
      expect(prepared.status).toBe('conditions');
      const id = prepared.vesselId!;
      const vessel = useAppStore.getState().vessels[id];
      expect(vessel.isSealed).toBe(true);
      expect(continueLibraryProgram(id).status).toBe('conditions');
      const mouth = vesselLocalToWorld(vessel, [0, vesselInterior(vessel.type).topY, 0]);
      useAppStore.setState({ burners: { test: { id: 'test', isOn: true, intensity: 3, fuelLevel_ml: 1,
        position: [mouth[0], mouth[1] - 1.1, mouth[2]] } } });
      expect(continueLibraryProgram(id).status).toBe('running');
      expect(useAppStore.getState().activeKinetics[id].initialVesselBaseline?.ignitedProgramId).toBe(ironChlorine.id);
    } finally { useAppStore.setState(saved); }
  });
  it('keeps the stirrer off by default and supports manual override only in liquid', () => {
    const e = new AutoExperiment('cuso4_naoh', false);
    e.phase = 'react'; e.sample.volume_ml = 30;
    expect(e.stirringDrive).toBe(0);
    e.stirringIntensity = 0.65;
    expect(e.stirringDrive).toBe(0.65);
    e.phase = 'settle';
    expect(e.stirringDrive).toBe(0);
    expect(new AutoExperiment('fe_cl2_burn', false).canStir).toBe(false);
    expect(new AutoExperiment('naoh_dissolution', false).stirringIntensity).toBeGreaterThan(0);
  });
  it('transports a blue suspension into the bed while retaining the complete inventory', () => {
    const e = new AutoExperiment('cuso4_naoh');
    let peak = 0, sawSettling = false;
    const initial = e.accountedMass_g;
    for (let i = 0; i < 650 && e.phase !== 'complete'; i++) {
      e.tick(0.1);
      peak = Math.max(peak, e.physics.cloudiness);
      if (e.phase === 'settle') sawSettling = true;
    }
    expect(e.phase).toBe('complete');
    expect(sawSettling).toBe(true);
    expect(e.settlingScale).toBeGreaterThan(1);
    expect(e.settledFraction).toBeGreaterThan(0.85);
    expect(e.physics.cloudiness).toBeLessThan(peak);
    expect(e.physics.sedimentBed.amount_g).toBeLessThanOrEqual(e.sample.precipitateAmount_g! + 1e-9);
    expect(e.accountedMass_g).toBeCloseTo(initial, 6);
  }, 45_000);
});
