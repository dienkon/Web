import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { clearHistory } from '../src/store/persistence';
import { metalSurfaceAppearances, attachedMetalMassForRow } from '../src/science/metalSurfaceAppearance';
import { freePrecipitateCohorts } from '../src/science/freePrecipitateCohorts';
import { executeMultiStepReactions } from '../src/engine/chemistryEngine';
import { computeMolarMass } from '../src/engine/ledger';
import type { VesselState } from '../src/types/chemistry';
import { clipSheathGeometryBelowWaterline } from '../src/components/three/MetalDepositLayer';
import { createStockSolidGeometry } from '../src/science/stockSolidGeometry';
import { createStockSolidLayout } from '../src/science/stockSolidLayout';
import { liquidGeometry, solidSceneVolume } from '../src/science/vesselDimensions';
import { vesselLiquidSurfaceY } from '../src/science/vesselGeometry';
import { StockWorld } from '../src/physical/StockWorld';
import { stockContainer } from '../src/physical/stockAdapter';
import { planSolidStockDose } from '../src/handling/solidStockDose';
import { scenePointToSI } from '../src/science/sceneUnits';

const get = useAppStore.getState;
const initial = get();

describe('Fe (nail) + CuSO4 copper plating attachment (Free Lab & stale stockMotion)', () => {
  beforeEach(() => {
    get().resetWorkbench();
    clearHistory();
    useAppStore.setState({ isSimulationPaused: false, timeScale: 1 });
  });

  afterEach(() => {
    get().resetWorkbench();
    useAppStore.setState(initial, true);
    clearHistory();
  });

  it('plates Cu progressively onto Fe (nail) in Free Lab when Fe (nail) is added into CuSO4, with zero free floor pancake', async () => {
    await get().mixSubstances('beaker_1', 'CuSO4', 60);
    // Simulate a beaker that previously held a dissolved solid leaving an empty stockMotion snapshot
    get().setVesselState('beaker_1', { stockMotion: { tick: 12, grains: [] } });

    await get().mixSubstances('beaker_1', 'Fe (nail)', 4.0);
    expect(get().activeKinetics['beaker_1']?.program?.id).toBe('fe_cuso4');

    // Advance simulation so copper progressively plates onto the iron nail
    for (let i = 0; i < 40; i++) get().tickSimulation(0.25);
    // A long nail protrudes above this bath. Only its wet area plates.
    const early = metalSurfaceAppearances(get().vessels.beaker_1).find(a => a.product === 'Cu')!;
    expect(early.attachedMass_g).toBeGreaterThan(0);
    expect(early.attachedMass_g).toBeLessThan(0.5);
    for (let i = 0; i < 120; i++) get().tickSimulation(0.25);

    const beaker = get().vessels['beaker_1'];
    const appearances = metalSurfaceAppearances(beaker);
    expect(appearances.length).toBeGreaterThanOrEqual(1);
    const cuCoat = appearances.find(a => a.product === 'Cu' && a.substrate === 'Fe');
    expect(cuCoat).toBeDefined();
    expect(cuCoat!.attachedMass_g).toBeGreaterThan(0.5);

    // Attached copper must NOT leak into free precipitate cohorts (no flat red floor pancake)
    const freeCohorts = freePrecipitateCohorts(beaker);
    expect(freeCohorts.filter(c => c.formula === 'Cu')).toHaveLength(0);
  });

  it('plates Cu onto Fe (nail) when CuSO4 is poured onto an existing Fe (nail)', async () => {
    await get().mixSubstances('beaker_1', 'Fe (nail)', 4.0);
    await get().mixSubstances('beaker_1', 'CuSO4', 50);

    expect(get().activeKinetics['beaker_1']?.program?.id).toBe('fe_cuso4');
    for (let i = 0; i < 40; i++) get().tickSimulation(0.25);
    // A long nail protrudes above this bath. Only its wet area plates.
    const early = metalSurfaceAppearances(get().vessels.beaker_1).find(a => a.product === 'Cu')!;
    expect(early.attachedMass_g).toBeGreaterThan(0);
    expect(early.attachedMass_g).toBeLessThan(0.5);
    for (let i = 0; i < 120; i++) get().tickSimulation(0.25);

    const beaker = get().vessels['beaker_1'];
    const cuCoat = metalSurfaceAppearances(beaker).find(a => a.product === 'Cu');
    expect(cuCoat).toBeDefined();
    expect(cuCoat!.attachedMass_g).toBeGreaterThan(0.5);
    expect(freePrecipitateCohorts(beaker).filter(c => c.formula === 'Cu')).toHaveLength(0);
  });

  it('does not wrongly mark newly plated Cu as depositReleased when stockMotion only has empty or unrelated grains', () => {
    const vessel: VesselState = {
      id: 'stale_motion_beaker',
      name: 'Beaker',
      type: 'beaker',
      capacity_ml: 100,
      position: [0, 0, 0],
      rotationY: 0,
      volume_ml: 50,
      volume: 0.5,
      mass_g: 55,
      temperature_c: 25,
      ph: 4.5,
      isLocked: false,
      hasGas: false,
      hasPrecipitate: false,
      isBoiling: false,
      substances: ['H2O', 'CuSO4', 'Fe (filings)'],
      contents: [
        { formula: 'H2O', phase: 'l', moles: 50 / computeMolarMass('H2O'), mass_g: 50 },
        { formula: 'CuSO4', phase: 'aq', moles: 0.01, mass_g: 0.01 * computeMolarMass('CuSO4') },
        { formula: 'Fe (filings)', phase: 's', moles: 3.0 / computeMolarMass('Fe'), mass_g: 3.0 },
      ],
      stockMotion: { tick: 9, grains: [] },
    };

    const res = executeMultiStepReactions(vessel.contents, vessel.substances, 50, 25, false, 'vi', {
      preserveQuantities: true,
      vesselContact: vessel,
    });
    const next: VesselState = { ...vessel, contents: res.updatedContents, stockMotion: res.stockMotion ?? vessel.stockMotion };
    const cuRow = next.contents.find(c => c.formula === 'Cu' && c.phase === 's');
    expect(cuRow).toBeDefined();
    expect(cuRow!.depositReleased).not.toBe(true);
    expect(attachedMetalMassForRow(next, cuRow!)).toBeCloseTo(0.01 * computeMolarMass('Cu'), 4);
    expect(freePrecipitateCohorts(next).filter(c => c.formula === 'Cu')).toHaveLength(0);
  });

  it('clips conformal copper sheath geometry strictly at the liquid waterline so the dry nail head stays 100% bare steel', async () => {
    await get().mixSubstances('beaker_1', 'CuSO4', 50);
    await get().mixSubstances('beaker_1', 'Fe (nail)', 4.0);
    const beaker = get().vessels['beaker_1'];
    const waterlineY = vesselLiquidSurfaceY(beaker);
    const nailGeo = createStockSolidGeometry('NAIL', 'Fe (nail)');
    const vol = solidSceneVolume(beaker, 4.0 / 7.87);
    const layout = createStockSolidLayout(beaker.type, 'NAIL', nailGeo, vol, vol, liquidGeometry(beaker.type).floorY, true);
    expect(layout.pieces[0].bottom).toBeLessThan(waterlineY);
    expect(layout.pieces[0].top).toBeGreaterThan(waterlineY + 0.5);

    const clipped = clipSheathGeometryBelowWaterline(nailGeo, [layout.pieces[0].matrix], waterlineY);
    const pos = clipped.getAttribute('position');
    expect(pos.count).toBeGreaterThan(36);
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    expect(minY).toBeCloseTo(layout.pieces[0].bottom, 2);
    expect(maxY).toBeLessThanOrEqual(waterlineY + 1e-5);
    expect(maxY).toBeCloseTo(waterlineY, 2);

    clipped.dispose();
    nailGeo.dispose();
  });

  it('keeps a tall Fe (nail) inside a 100 mL beaker with 50 mL CuSO4 without falsely escaping StockWorld on liquid contact', async () => {
    await get().mixSubstances('beaker_1', 'CuSO4', 50);
    await get().mixSubstances('beaker_1', 'Fe (nail)', 4.0);
    const beaker = get().vessels['beaker_1'];
    const dose = planSolidStockDose(beaker, 'Fe (nail)', 4.0)!;
    expect(dose).not.toBeNull();
    const flight = dose.flights[0];
    const container = stockContainer(beaker, false)!;
    const world = await StockWorld.create();
    try {
      world.sync({
        containers: [container],
        contacts: [{
          id: 1,
          vesselId: beaker.id,
          formula: 'Fe (nail)',
          resolved: true,
          pieces: [{
            mass_g: flight.mass_g,
            position_m: scenePointToSI(flight.contact),
            rotation: flight.rotation,
            velocity_m_s: [0, -0.35, 0],
            angularVelocity_rad_s: [0, 0, 0],
          }],
        }],
        spills: [],
      });
      let snap = world.snapshot();
      expect(snap.escapes).toHaveLength(0);
      for (let i = 0; i < 45; i++) {
        snap = world.advance(1 / 30, false);
        expect(snap.escapes).toHaveLength(0);
      }
      expect(snap.grains).toHaveLength(1);
      expect(snap.grains[0].vesselId).toBe(beaker.id);
    } finally {
      world.free();
    }
  });
});
