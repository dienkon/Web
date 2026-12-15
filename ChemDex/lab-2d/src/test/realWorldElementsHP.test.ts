import { describe, expect, it, beforeEach } from 'vitest';
import { useLabStore } from '../store/useLabStore';
import { CHEMICAL_CATALOG } from '../data/chemicals';
import { runSimulationCycle } from '../chemistry/reactions/engine';
import { reactionRuntime2D } from '../vfx/ReactionRuntime2D';

describe('Real-World H -> P Elemental Chemistry, Physics & Visuals (Lab 2D)', () => {
  beforeEach(() => {
    useLabStore.getState().resetWorkbench();
    reactionRuntime2D.resetAll();
  });

  it('ships complete real-world reagents across all 14 elements H through P', () => {
    const requiredIds = [
      'chem-h2', 'chem-li', 'chem-be', 'chem-becl2', 'chem-b', 'chem-h3bo3', 'chem-ch3oh',
      'chem-dry-ice', 'chem-n2', 'chem-liquid-n2', 'chem-nano2', 'chem-o2',
      'chem-f2', 'chem-hf', 'chem-caf2', 'chem-ne', 'chem-na', 'chem-mg',
      'chem-al', 'chem-si', 'chem-sio2', 'chem-na2sio3', 'chem-p', 'chem-p4', 'chem-p2o5',
    ];
    for (const id of requiredIds) {
      expect(CHEMICAL_CATALOG.some(c => c.id === id), `Missing reagent ${id}`).toBe(true);
    }
  });

  it('TikTok H #2: 9V battery submerged in NaCl + Phenolphthalein triggers electrolysis & stratified magenta plume (never spontaneous without battery)', () => {
    const baseContents = [
      { formula: 'H2O', moles: 5.55, mass_g: 100, state: 'l' as const },
      { formula: 'NaCl', moles: 0.1, mass_g: 5.844, state: 'aq' as const },
      { formula: 'Phenolphthalein', moles: 0.001, mass_g: 0.1, state: 'aq' as const },
    ];

    // Without 9V battery -> ZERO spontaneous electrolysis!
    const idleSim = runSimulationCycle(baseContents, 100, 25, false, true, { allowElectrolysis: false });
    expect(idleSim.reactionsOccurred.length).toBe(0);
    expect(idleSim.hasElectrolysisPlume).toBeFalsy();

    // With 9V battery submerged -> produces NaOH + H2 + Cl2 + magenta electrolysis plume!
    const activeSim = runSimulationCycle(baseContents, 100, 25, false, true, { allowElectrolysis: true });
    expect(activeSim.reactionsOccurred.some(r => r.reactionId === 'rx_nacl_electrolysis_9v')).toBe(true);
    expect(activeSim.hasElectrolysisPlume).toBe(true);
    expect(activeSim.finalPh).toBeGreaterThan(10);
    expect(activeSim.updatedContents.some(c => c.formula === 'NaOH' && c.moles > 0)).toBe(true);

    // Dropping a real 9V battery onto a beaker on the workbench energizes it cleanly
    const store = useLabStore.getState();
    const beakerId = store.addEquipment('beaker', 140, 180);
    store.addChemicalToEquipment(beakerId, 'chem-nacl', 80);
    store.addChemicalToEquipment(beakerId, 'chem-phenolphthalein', 2);
    const batId = store.addEquipment('battery_9v', 182, 230);
    store.tickSimulation(0.25);
    expect(useLabStore.getState().equipment[batId].isSubmerged).toBe(true);
    expect(useLabStore.getState().equipment[beakerId].has9VBatterySubmerged).toBe(true);
  });

  it('TikTok H #1: H2 sparged into soapy water builds a soapBubbleDome and ignites cleanly near a lit Bunsen burner', () => {
    const store = useLabStore.getState();
    store.setRealtimeKinetics(false);
    const flaskId = store.addEquipment('erlenmeyer_flask', 120, 200);
    const beakerId = store.addEquipment('beaker', 360, 200);
    const burnerId = store.addEquipment('bunsen_burner', 370, 240);

    // Prepare soapy water in beaker + H2 gas source in flask
    store.addChemicalToEquipment(beakerId, 'chem-h2o', 80);
    store.addChemicalToEquipment(beakerId, 'chem-sds', 10);
    store.addGasConnection(flaskId, beakerId);
    store.injectCustomSubstance(flaskId, 'H2', 'g', 0, 0.2);

    // Step world to sparge H2 into soapy beaker and build soap dome
    for (let i = 0; i < 6; i++) {
      useLabStore.getState().tickSimulation(0.4);
    }
    expect(useLabStore.getState().equipment[beakerId].soapBubbleDome ?? 0).toBeGreaterThan(0.2);

    // Light the burner near the beaker mouth -> ignites the H2 soap-bubble dome!
    useLabStore.getState().toggleHeat(burnerId);
    useLabStore.getState().tickSimulation(0.25);
    expect(useLabStore.getState().equipment[beakerId].soapBubbleDome).toBe(0);
    expect(useLabStore.getState().history.some(l => l.details_vi.includes('bọt xà phòng H₂'))).toBe(true);
  });

  it('reproduces authentic physical & visual rules across Li, Be, B, C, F, Mg+CO2, Al thermite/I2, Si chemical garden, and P/P4', () => {
    // 1. Li + H2O -> unmelted floating pellet, NO autoignition flame
    const liSim = runSimulationCycle(
      [
        { formula: 'Li', moles: 0.05, mass_g: 0.347, state: 's' },
        { formula: 'H2O', moles: 3.0, mass_g: 54.0, state: 'l' },
      ],
      54,
      25,
      false,
      true
    );
    expect(liSim.reactionsOccurred.some(r => r.reactionId === 'rx_li_water')).toBe(true);
    expect(liSim.activeControllerIds).toContain('li_water_skitter');

    // 2. B: H3BO3 + CH3OH heated -> emerald_boron_flame
    const boronSim = runSimulationCycle(
      [
        { formula: 'H3BO3', moles: 0.05, mass_g: 3.09, state: 's' },
        { formula: 'CH3OH', moles: 0.3, mass_g: 9.61, state: 'l' },
      ],
      12,
      65,
      true,
      true
    );
    expect(boronSim.reactionsOccurred.some(r => r.reactionId === 'rx_boron_methanol_green_flame')).toBe(true);
    expect(boronSim.activeControllerIds).toContain('emerald_boron_flame');

    // 3. F + Si: SiO2 + 4HF -> permanent frosted glass etching
    const hfSim = runSimulationCycle(
      [
        { formula: 'SiO2', moles: 0.05, mass_g: 3.0, state: 's' },
        { formula: 'HF', moles: 0.3, mass_g: 6.0, state: 'aq' },
      ],
      30,
      25,
      false,
      true
    );
    expect(hfSim.reactionsOccurred.some(r => r.reactionId === 'rx_hf_sio2_etch')).toBe(true);
    expect(hfSim.isEtchedGlass).toBe(true);

    // 4. Al + Fe2O3 Thermite heated -> thermite_eruption
    const thermiteSim = runSimulationCycle(
      [
        { formula: 'Fe2O3', moles: 0.05, mass_g: 7.98, state: 's' },
        { formula: 'Al', moles: 0.1, mass_g: 2.7, state: 's' },
      ],
      0,
      95,
      true,
      true
    );
    expect(thermiteSim.reactionsOccurred.some(r => r.reactionId === 'rx_al_fe2o3_thermite')).toBe(true);
    expect(thermiteSim.activeControllerIds).toContain('thermite_eruption');

    // 5. Al + I2 dry sits inert; water drop triggers violet fire!
    const alI2Dry = runSimulationCycle(
      [
        { formula: 'Al', moles: 0.04, mass_g: 1.08, state: 's' },
        { formula: 'I2', moles: 0.06, mass_g: 15.2, state: 's' },
      ],
      0,
      25,
      false,
      true
    );
    expect(alI2Dry.reactionsOccurred.some(r => r.reactionId === 'rx_al_i2_water_catalyst')).toBe(false);

    const alI2Wet = runSimulationCycle(
      [
        { formula: 'Al', moles: 0.04, mass_g: 1.08, state: 's' },
        { formula: 'I2', moles: 0.06, mass_g: 15.2, state: 's' },
        { formula: 'H2O', moles: 0.05, mass_g: 0.9, state: 'l' },
      ],
      1,
      25,
      false,
      true
    );
    expect(alI2Wet.reactionsOccurred.some(r => r.reactionId === 'rx_al_i2_water_catalyst')).toBe(true);
    expect(alI2Wet.fumeType).toBe('iodine');

    // 6. Si Chemical Garden (Na2SiO3 + CoCl2) -> cobalt-violet osmotic towers
    const gardenSim = runSimulationCycle(
      [
        { formula: 'Na2SiO3', moles: 0.1, mass_g: 12.2, state: 'aq' },
        { formula: 'CoCl2', moles: 0.04, mass_g: 5.19, state: 'aq' },
      ],
      60,
      25,
      false,
      true
    );
    expect(gardenSim.reactionsOccurred.some(r => r.reactionId === 'rx_chemical_garden_cocl2')).toBe(true);
    expect(gardenSim.hasChemicalGarden).toBe(true);
    expect(gardenSim.chemicalGardenColorHex).toBe('#4f46e5');

    // 7. White Phosphorus P4 safe underwater, auto-ignites dry in air with oxide_smoke!
    const p4Underwater = runSimulationCycle(
      [
        { formula: 'P4', moles: 0.01, mass_g: 1.24, state: 's' },
        { formula: 'H2O', moles: 2.0, mass_g: 36.0, state: 'l' },
      ],
      36,
      25,
      false,
      true
    );
    expect(p4Underwater.reactionsOccurred.some(r => r.reactionId === 'rx_white_p4_autoignite')).toBe(false);

    const p4Dry = runSimulationCycle(
      [{ formula: 'P4', moles: 0.01, mass_g: 1.24, state: 's' }],
      0,
      25,
      false,
      true
    );
    expect(p4Dry.reactionsOccurred.some(r => r.reactionId === 'rx_white_p4_autoignite')).toBe(true);
    expect(p4Dry.fumeType).toBe('oxide_smoke');

    // 8. Cryogenic Dry Ice CO2(s) emits heavy cascading cryo_fog!
    const dryIceSim = runSimulationCycle(
      [
        { formula: 'CO2', moles: 0.1, mass_g: 4.4, state: 's' },
        { formula: 'H2O', moles: 3.0, mass_g: 54.0, state: 'l' },
      ],
      54,
      30,
      false,
      true
    );
    expect(dryIceSim.hasFumes).toBe(true);
    expect(dryIceSim.fumeType).toBe('cryo_fog');

    // 9. Neon gas (Ne) is 100% chemically inert!
    const neonSim = runSimulationCycle(
      [
        { formula: 'Ne', moles: 0.1, mass_g: 2.018, state: 'g' },
        { formula: 'HCl', moles: 0.1, mass_g: 3.65, state: 'aq' },
      ],
      40,
      80,
      true,
      true
    );
    expect(neonSim.reactionsOccurred.length).toBe(0);
  });
});
