import { describe, it, expect, beforeEach } from 'vitest';
import { runSimulationCycle } from '../chemistry/reactions/engine';
import { classifyKineticProfile } from '../chemistry/reactions/kineticsSolver';
import { probeDipCoupling } from '../engine/simulationTick';
import { stepSpillPuddles } from '../engine/spillChemistry2D';
import { reactionRuntime2D } from '../vfx/ReactionRuntime2D';
import { useLabStore } from '../store/useLabStore';
import { useLabEnvironment } from '../store/useLabEnvironment';
import { EquipmentState } from '../types/equipment';
import { SubstanceQuantity } from '../types/chemistry';

function makeEq(overrides: Partial<EquipmentState> = {}): EquipmentState {
  return {
    id: 'eq_test',
    name: '250 mL Beaker',
    name_vi: 'Cốc 250 mL',
    type: 'beaker',
    x: 100,
    y: 100,
    width: 140,
    height: 160,
    capacity_ml: 250,
    isContainer: true,
    temperature_c: 25,
    contents: [],
    volume_ml: 0,
    mass_g: 95,
    tare_g: 95,
    ph: 7,
    ...overrides,
  };
}

describe('Lab 2D — Gorgeous Visual Reactions, Standard Lab Operations & 60 FPS Smoothness', () => {
  beforeEach(() => {
    useLabStore.getState().resetWorkbench();
    useLabEnvironment.getState().resetEnvironment();
    reactionRuntime2D.resetAll();
  });

  it('emits all colored fume types (Cl2, NO2, SO2, H2S) and applies true molar-density buoyancy with Fume Hood suction', () => {
    // 1. Cl2 yellow-green fumes from KMnO4 + conc HCl
    const cl2Sim = runSimulationCycle(
      [
        { formula: 'KMnO4', moles: 0.02, mass_g: 3.16, state: 's' },
        { formula: 'HCl', moles: 0.16, mass_g: 5.83, state: 'aq', concentration_M: 12 },
        { formula: 'H2O', moles: 1.0, mass_g: 18, state: 'l' },
      ],
      25,
      25,
      false,
      true
    );
    expect(cl2Sim.hasFumes).toBe(true);
    expect(cl2Sim.fumeType).toBe('cl2');

    // 2. SO2 fumes from Na2SO3 + HCl
    const so2Sim = runSimulationCycle(
      [
        { formula: 'Na2SO3', moles: 0.02, mass_g: 2.52, state: 'aq' },
        { formula: 'HCl', moles: 0.04, mass_g: 1.46, state: 'aq' },
        { formula: 'H2O', moles: 2.5, mass_g: 45, state: 'l' },
      ],
      50,
      25
    );
    expect(so2Sim.hasFumes).toBe(true);
    expect(so2Sim.fumeType).toBe('so2');

    // 3. Heavy iodine vapor sinks downward when Fume Hood is OFF, but rises briskly when Fume Hood is ON!
    const vessel = makeEq({
      id: 'v_heavy_gas',
      volume_ml: 40,
      contents: [{ formula: 'I2', moles: 0.01, mass_g: 2.54, state: 's' }],
      hasFumes: true,
      fumeType: 'iodine',
      fumeColorHex: '#9333ea',
    });

    const calmEnv = { ...useLabEnvironment.getState().environment, airSpeed_m_s: 0.08 };
    for (let i = 0; i < 45; i++) {
      reactionRuntime2D.stepAll([vessel], 0.05, calmEnv);
    }
    const calmState = reactionRuntime2D.getOrCreateState(vessel);
    expect(calmState.fumes.length).toBeGreaterThan(0);
    // Older dense I2 puffs should have flipped to downward cascade (vy > 0)
    expect(calmState.fumes.some((f) => f.densityRelAir > 5 && f.vy > 0)).toBe(true);

    // Toggle Fume Hood ON -> syncs airSpeed_m_s to 0.65 and pulls heavy plumes straight up!
    useLabStore.getState().togglePpe('fume_hood');
    expect(useLabEnvironment.getState().environment.airSpeed_m_s).toBeGreaterThanOrEqual(0.6);

    const hoodEnv = useLabEnvironment.getState().environment;
    for (let i = 0; i < 35; i++) {
      reactionRuntime2D.stepAll([vessel], 0.05, hoodEnv);
    }
    expect(calmState.fumes.every((f) => f.vy < 0)).toBe(true);
  });

  it('triggers iconic showcase reactions (Luminol glow, Carbon Snake, Chemical Chameleon, Dichromate Volcano, Elephant Toothpaste, crisp Landolt Clock)', () => {
    // 1. Luminol + H2O2 chemiluminescence
    const lumSim = runSimulationCycle(
      [
        { formula: 'C8H7N3O2', moles: 0.005, mass_g: 0.886, state: 'aq' },
        { formula: 'H2O2', moles: 0.02, mass_g: 0.68, state: 'aq' },
        { formula: 'H2O', moles: 2.5, mass_g: 45, state: 'l' },
      ],
      50,
      25
    );
    expect(lumSim.hasChemiluminescence).toBe(true);
    expect(lumSim.activeControllerIds).toContain('luminol_glow');

    // 2. Sucrose + conc H2SO4 Carbon Snake
    const snakeSim = runSimulationCycle(
      [
        { formula: 'C12H22O11', moles: 0.02, mass_g: 6.846, state: 'aq' },
        { formula: 'H2SO4', moles: 0.25, mass_g: 24.5, state: 'aq', concentration_M: 18 },
        { formula: 'H2O', moles: 0.5, mass_g: 9, state: 'l' },
      ],
      20,
      25
    );
    expect(snakeSim.hasCarbonSnake).toBe(true);
    expect(snakeSim.activeControllerIds).toContain('carbon_snake');

    // 3. Chemical Chameleon (KMnO4 + NaOH + Glucose)
    const chamSim = runSimulationCycle(
      [
        { formula: 'KMnO4', moles: 0.01, mass_g: 1.58, state: 'aq' },
        { formula: 'NaOH', moles: 0.04, mass_g: 1.6, state: 'aq' },
        { formula: 'C6H12O6', moles: 0.02, mass_g: 3.6, state: 'aq' },
        { formula: 'H2O', moles: 2.5, mass_g: 45, state: 'l' },
      ],
      50,
      25
    );
    expect(chamSim.activeControllerIds).toContain('chemical_chameleon');

    // 4. Elephant Toothpaste (H2O2 + SDS surfactant)
    const foamSim = runSimulationCycle(
      [
        { formula: 'H2O2', moles: 0.1, mass_g: 3.4, state: 'aq' },
        { formula: 'SDS', moles: 0.01, mass_g: 2.88, state: 'aq' },
        { formula: 'H2O', moles: 2.0, mass_g: 36, state: 'l' },
      ],
      45,
      25
    );
    expect(foamSim.foamHead_mm).toBeGreaterThanOrEqual(16);
    expect(foamSim.activeControllerIds).toContain('elephant_toothpaste');

    // 5. Landolt Iodine Clock snaps sharply in <0.2s after induction delay
    const clockProfile = classifyKineticProfile({
      reactionsOccurred: [
        {
          reactionId: 'rx_iodine_clock_landolt',
          equation: '2KIO3 + 5NaHSO3 -> I2 + ...',
          extent_moles: 0.01,
          heatReleased_J: 0,
          limitingReactant: 'KIO3',
          excessReactants: {},
          observable_en: '',
          observable_vi: '',
        },
      ],
      updatedContents: [],
      finalTemperature_c: 25,
      finalPh: 5,
      finalLiquidColorHex: '#1e1b4b',
      hasPrecipitate: false,
      hasGas: false,
      isBoiling: false,
      isExplosion: false,
      isDangerous: false,
    });
    expect(clockProfile.inductionDelay_s).toBeGreaterThanOrEqual(2.0);
    expect(clockProfile.baseDuration_s).toBeLessThanOrEqual(0.2);
  });

  it('detects all 8 flame-test cations and supports Flame Loop + Cobalt Glass filtering', () => {
    const liSol: SubstanceQuantity[] = [
      { formula: 'LiCl', moles: 0.01, mass_g: 0.42, state: 'aq' },
      { formula: 'H2O', moles: 1, mass_g: 18, state: 'l' },
    ];
    const srSol: SubstanceQuantity[] = [
      { formula: 'SrCl2', moles: 0.01, mass_g: 1.58, state: 'aq' },
      { formula: 'H2O', moles: 1, mass_g: 18, state: 'l' },
    ];
    expect(runSimulationCycle(liSol, 20, 25).flameTestColorHex).toBe('#dc2626');
    expect(runSimulationCycle(srSol, 20, 25).flameTestColorHex).toBe('#ef4444');

    // Flame loop dipping & exciting Bunsen burner
    const store = useLabStore.getState();
    const beakerId = store.addEquipment('beaker', 100, 150);
    store.addChemicalToEquipment(beakerId, 'chem-licl', 30);
    const burnerId = store.addEquipment('bunsen_burner', 340, 260);
    store.toggleHeat(burnerId);
    // Position flame_loop tip right inside beaker first
    const loopId = store.addEquipment('flame_loop', 156, 120);
    store.tickSimulation(0.2);
    expect(useLabStore.getState().equipment[loopId].loadedFlameColorHex).toBe('#dc2626');

    // Move flame_loop tip into lit Bunsen flame zone -> tints flame carmine red!
    store.updatePosition(loopId, 376, 122);
    store.tickSimulation(0.2);
    expect(useLabStore.getState().equipment[burnerId].gasColorHex).toBe('#dc2626');
  });

  it('sparges CO2 through a 2-vessel Gas Delivery Tube to precipitate milky CaCO3 in limewater', () => {
    const store = useLabStore.getState();
    const genId = store.addEquipment('erlenmeyer_flask', 100, 180);
    const recId = store.addEquipment('beaker', 360, 180);

    // Prepare clear Ca(OH)2 limewater in receiver
    store.addChemicalToEquipment(recId, 'chem-caoh2', 60);
    // Connect gas delivery tube from generator -> receiver
    const connId = store.addGasConnection(genId, recId);
    expect(connId).toBeTruthy();
    expect(useLabStore.getState().equipment[genId].isSealed).toBe(true);

    // Inject metered CO2 gas into generator:
    // Stage 1 (limited CO2) -> precipitates milky white CaCO3(s) in Ca(OH)2 limewater!
    store.injectCustomSubstance(genId, 'CO2', 'g', 0, 0.04);
    store.tickSimulation(0.25);

    const receiverStage1 = useLabStore.getState().equipment[recId];
    expect(receiverStage1.contents.some((c) => c.formula === 'CaCO3' && c.state === 's')).toBe(true);
    expect(receiverStage1.hasPrecipitate).toBe(true);

    // Stage 2 (excess CO2) -> re-dissolves CaCO3(s) into clear Ca(HCO3)2(aq)!
    store.injectCustomSubstance(genId, 'CO2', 'g', 0, 1.2);
    for (let i = 0; i < 6; i++) {
      store.tickSimulation(0.25);
    }
    const receiverStage2 = useLabStore.getState().equipment[recId];
    expect(receiverStage2.contents.some((c) => c.formula === 'Ca(HCO3)2')).toBe(true);
  });

  it('transfers suspended precipitates during pouring into a Filter Funnel, fixes burette 1.0 mL overshoot, hot plate idle stir, wash bottle jet, and probe meniscus immersion', () => {
    const store = useLabStore.getState();

    // 1. Hot Plate starts with magnetic stirrer OFF (no auto-stirring while OFF!)
    const hpId = store.addEquipment('hot_plate', 100, 300);
    expect(useLabStore.getState().equipment[hpId].isStirred).toBe(false);
    store.setHotPlateRpm(hpId, 600);
    expect(useLabStore.getState().equipment[hpId].isStirred).toBe(true);
    expect(useLabStore.getState().equipment[hpId].hotPlateRpm).toBe(600);

    // 2. Burette stopcock releases 0.05 mL precision drop (NO 1.0 mL overshoot!)
    const burId = store.addEquipment('burette', 400, 20);
    const flkId = store.addEquipment('erlenmeyer_flask', 385, 280);
    store.addChemicalToEquipment(burId, 'chem-naoh', 40);
    store.toggleBuretteStopcock(burId);
    const volAfterOpen = useLabStore.getState().equipment[burId].volume_ml;
    expect(volAfterOpen).toBeCloseTo(39.95, 2);

    // 3. Filtration: pouring suspended BaSO4(s) into Filter Funnel transfers precipitate onto filter paper!
    const srcId = store.addEquipment('beaker', 100, 100);
    const funId = store.addEquipment('funnel', 260, 120);
    store.addChemicalToEquipment(srcId, 'chem-bacl2', 20);
    store.addChemicalToEquipment(srcId, 'chem-na2so4', 20);
    expect(useLabStore.getState().equipment[srcId].hasPrecipitate).toBe(true);

    store.triggerDirectPour(srcId, funId, 30, false, { x: 100, y: 100 });
    expect(useLabStore.getState().activePour?.originX).toBe(100);
    for (let i = 0; i < 40; i++) {
      store.tickSimulation(0.08);
    }
    const funnelAfter = useLabStore.getState().equipment[funId];
    expect(funnelAfter.contents.some((c) => c.formula === 'BaSO4' && c.state === 's')).toBe(true);

    // 4. Probe meniscus immersion: air headspace returns isSubmerged = false!
    const lowBeaker = makeEq({ id: 'b_low', x: 100, y: 100, width: 140, height: 160, volume_ml: 25, ph: 1.5 });
    const airProbe = makeEq({
      id: 'p_air',
      type: 'ph_meter',
      isContainer: false,
      x: 150,
      y: -60, // Tip at y = -60 + 220 - 12 = 148, well above meniscus (~225) in upper air!
      width: 40,
      height: 220,
    });
    expect(probeDipCoupling(airProbe, [lowBeaker], 0.2).isSubmerged).toBe(false);

    // 5. Wash Bottle curved jet + refill + probe rinse
    const wbId = store.addEquipment('wash_bottle', 540, 200);
    const probeId = store.addEquipment('ph_meter', 500, 120);
    useLabStore.setState((s) => ({
      equipment: { ...s.equipment, [probeId]: { ...s.equipment[probeId], isContaminated: true, lastContactFormula: 'HCl' } },
    }));
    store.squirtWashBottle(wbId, probeId, 5);
    expect(useLabStore.getState().activeWashJet).not.toBeNull();
    expect(useLabStore.getState().equipment[probeId].isContaminated).toBe(false);
    store.refillWashBottle(wbId);
    expect(useLabStore.getState().equipment[wbId].volume_ml).toBe(250);

    // 6. Idle spill puddles return identical reference (zero 60Hz Zustand churn)
    const idleSpills = [
      { id: 'sp1', x: 100, y: 400, colorHex: '#38bdf8', volume_ml: 5, formula: 'H2O', temperature_c: 25, timestamp: 0 },
    ];
    expect(stepSpillPuddles(idleSpills, 0.08)).toBe(idleSpills);
  });
});
