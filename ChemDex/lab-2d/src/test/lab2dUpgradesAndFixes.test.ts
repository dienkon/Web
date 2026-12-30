import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeBallisticStream2D,
  computeOptimalPourPose,
  getRotatedSpoutBench,
  getTestTubeRackSlotBench,
  getVesselMouthBench,
} from '../engine/vesselGeometry2D';
import {
  checkKspPrecipitationThreshold,
  computeCalorimetricMixTemp,
  diagnoseSmartUnmetReactionConditions,
  isMetalPassivatedInColdConcAcid,
} from '../chemistry/reactions/reactionIntelligence';
import { runSimulationCycle } from '../chemistry/reactions/engine';
import { kineticRuntime2D } from '../chemistry/reactions/kineticsSolver';
import { burnerHeatToVessel, hotPlateHeatToVessel, stepHotPlateThermal } from '../engine/simulationTick';
import { useLabStore } from '../store/useLabStore';
import { EquipmentState } from '../types/equipment';

function makeEq(overrides: Partial<EquipmentState>): EquipmentState {
  return {
    id: 'eq_1',
    name: '250 mL Beaker',
    name_vi: 'Cốc 250 mL',
    type: 'beaker',
    x: 160,
    y: 160,
    width: 140,
    height: 160,
    capacity_ml: 250,
    isContainer: true,
    temperature_c: 25,
    contents: [],
    volume_ml: 100,
    mass_g: 195,
    tare_g: 95,
    ph: 7,
    ...overrides,
  };
}

describe('Lab-2D Upgrades: Exact Pouring Pos, Smart Chemistry, Realistic Physics & Fixed Controls', () => {
  beforeEach(() => {
    kineticRuntime2D.resetAll();
    useLabStore.getState().resetWorkbench();
    useLabStore.getState().setRealtimeKinetics(false);
  });

  describe('1. Exact-Position Pouring Kinematics & Ballistic Gravity Stream', () => {
    it('places rotated spout directly over target mouth with clean vertical clearance for both left and right sides', () => {
      const target = makeEq({ id: 'tgt', x: 320, y: 200, width: 140, height: 160, volume_ml: 40 });
      const tgtMouth = getVesselMouthBench(target);

      // Source on left -> should pour clockwise ('right' side)
      const leftSrc = makeEq({ id: 'src_l', x: 80, y: 200, volume_ml: 80 });
      const poseR = computeOptimalPourPose(leftSrc, target, false);
      expect(poseR.pourSide).toBe('right');
      expect(poseR.targetTiltDeg).toBeGreaterThan(25);
      const spoutR = getRotatedSpoutBench({ ...leftSrc, x: poseR.poseX, y: poseR.poseY }, poseR.targetTiltDeg, 'right');
      expect(Math.abs(spoutR.x - tgtMouth.centerX)).toBeLessThanOrEqual(tgtMouth.width * 0.45);
      expect(spoutR.y).toBeLessThan(tgtMouth.y - 10);

      // Source on right -> should pour counter-clockwise ('left' side)
      const rightSrc = makeEq({ id: 'src_r', x: 520, y: 200, type: 'erlenmeyer_flask', width: 150, height: 180, volume_ml: 80 });
      const poseL = computeOptimalPourPose(rightSrc, target, false);
      expect(poseL.pourSide).toBe('left');
      expect(poseL.targetTiltDeg).toBeLessThan(-25);
      const spoutL = getRotatedSpoutBench({ ...rightSrc, x: poseL.poseX, y: poseL.poseY }, poseL.targetTiltDeg, 'left');
      expect(Math.abs(spoutL.x - tgtMouth.centerX)).toBeLessThanOrEqual(tgtMouth.width * 0.45);
      expect(spoutL.y).toBeLessThan(tgtMouth.y - 10);
    });

    it('solves strictly downward gravity parabola (no upward arc!) and classifies liquid landing', () => {
      const target = makeEq({ id: 'tgt', x: 300, y: 210, volume_ml: 50 });
      const src = makeEq({ id: 'src', x: 100, y: 210, volume_ml: 80 });
      const pose = computeOptimalPourPose(src, target, false);
      const spout = getRotatedSpoutBench({ ...src, x: pose.poseX, y: pose.poseY }, pose.targetTiltDeg, pose.pourSide);

      const stream = computeBallisticStream2D(spout.x, spout.y, target, pose.pourSide, {
        contactXNorm: pose.contactXNorm,
      });
      expect(stream.landingKind).toBe('liquid');
      expect(stream.points.length).toBeGreaterThanOrEqual(10);
      for (let i = 1; i < stream.points.length; i++) {
        // Strictly descending under gravity (never arcs upward above startY!)
        expect(stream.points[i].y).toBeGreaterThan(stream.points[i - 1].y);
      }
    });

    it('executes full 3-phase pour (approach -> pour -> return), mixes temperature calorimetrically, and restores origin pose', () => {
      const store = useLabStore.getState();
      const hotId = store.addEquipment('beaker', 120, 200);
      const coldId = store.addEquipment('beaker', 380, 200);
      store.addChemicalToEquipment(hotId, 'chem-h2o', 60);
      store.addChemicalToEquipment(coldId, 'chem-h2o', 60);

      // Heat source beaker to 85°C
      useLabStore.setState(s => ({
        equipment: {
          ...s.equipment,
          [hotId]: { ...s.equipment[hotId], temperature_c: 85 },
          [coldId]: { ...s.equipment[coldId], temperature_c: 25 },
        },
      }));

      useLabStore.getState().triggerDirectPour(hotId, coldId, 40, false);
      expect(useLabStore.getState().activePour?.pourPhase).toBe('approach');

      let sawPouringVfx = false;
      for (let i = 0; i < 65; i++) {
        useLabStore.getState().tickSimulation(0.06);
        const st = useLabStore.getState();
        if (st.activePourVfx) {
          sawPouringVfx = true;
          // Stream must go downward from spout to target
          expect(st.activePourVfx.endY).toBeGreaterThan(st.activePourVfx.startY);
        }
      }

      const finalState = useLabStore.getState();
      expect(sawPouringVfx).toBe(true);
      expect(finalState.activePour).toBeNull();
      expect(finalState.activePourVfx).toBeNull();
      // Source returns cleanly to original bench position & upright angle
      expect(finalState.equipment[hotId].x).toBeCloseTo(120, 0);
      expect(finalState.equipment[hotId].y).toBeCloseTo(200, 0);
      expect(finalState.equipment[hotId].tilt_deg ?? 0).toBe(0);
      expect(finalState.equipment[hotId].isPouring).toBe(false);
      // Target gained ~40 mL and warmed up calorimetrically (between 35°C and 65°C)
      expect(finalState.equipment[coldId].volume_ml).toBeGreaterThan(95);
      expect(finalState.equipment[coldId].temperature_c).toBeGreaterThan(36);
      expect(finalState.equipment[coldId].temperature_c).toBeLessThan(65);
    });

    it('supports animated solid-only pouring from Watch Glass into Beaker', () => {
      const store = useLabStore.getState();
      const dishId = store.addEquipment('watch_glass', 120, 220);
      const beakerId = store.addEquipment('beaker', 360, 200);
      store.addChemicalToEquipment(dishId, 'chem-zn', 0, 2.0);
      store.addChemicalToEquipment(beakerId, 'chem-h2o', 40);

      useLabStore.getState().triggerDirectPour(dishId, beakerId, 2.0, true);
      expect(useLabStore.getState().activePour?.isSolidPour).toBe(true);

      for (let i = 0; i < 50; i++) {
        useLabStore.getState().tickSimulation(0.06);
      }

      const finalBeaker = useLabStore.getState().equipment[beakerId];
      expect(finalBeaker.contents.some(c => c.formula.toUpperCase() === 'ZN' && c.mass_g > 1.5)).toBe(true);
      expect(useLabStore.getState().activePour).toBeNull();
    });

    it('aligns all 6 test_tube_rack slots to exact SVG hole positions', () => {
      const rack = makeEq({ type: 'test_tube_rack', x: 100, y: 240, width: 200, height: 110, isContainer: false });
      const expectedHolesX = [132, 158, 184, 210, 236, 262];
      expectedHolesX.forEach((ex, idx) => {
        const pt = getTestTubeRackSlotBench(rack, idx);
        expect(pt.x).toBeCloseTo(ex, 1);
      });
    });
  });

  describe('2. Smart Lab-3D-Parity Chemistry Intelligence', () => {
    it('passivates Al & Fe in cold concentrated HNO3 (< 45°C), emits PASSIVATED_METAL hint, and reacts when heated', () => {
      const coldConcContents = [
        { formula: 'Al', moles: 0.05, mass_g: 1.35, state: 's' as const },
        { formula: 'HNO3', moles: 0.7, mass_g: 44.1, concentration_M: 14, state: 'aq' as const },
        { formula: 'H2O', moles: 1.5, mass_g: 27, state: 'l' as const },
      ];

      expect(isMetalPassivatedInColdConcAcid(coldConcContents, 50, 25).passivated).toBe(true);
      const coldSim = runSimulationCycle(coldConcContents, 50, 25, false, true);
      expect(coldSim.reactionsOccurred.length).toBe(0);

      const diag = diagnoseSmartUnmetReactionConditions(coldConcContents, 50, 25, false, 0.2095);
      expect(diag?.code).toBe('PASSIVATED_METAL');
      expect(diag?.label_vi).toContain('thụ động');

      // Once heated above 45°C, passivation layer breaks down and Al dissolves in conc. HNO3!
      expect(isMetalPassivatedInColdConcAcid(coldConcContents, 50, 65).passivated).toBe(false);
      const hotSim = runSimulationCycle(coldConcContents, 50, 65, true, true);
      expect(hotSim.reactionsOccurred.length).toBeGreaterThan(0);
    });

    it('enforces Ksp supersaturation threshold (blocks ultra-trace sub-saturated ions, permits lab concentrations)', () => {
      // Trace 1e-8 M Ag+ and Cl- -> Q = 1e-16 << Ksp(AgCl)=1.8e-10
      const trace = [
        { formula: 'AgNO3', moles: 1e-9, mass_g: 1.7e-7, concentration_M: 1e-8, state: 'aq' as const },
        { formula: 'NaCl', moles: 1e-9, mass_g: 5.8e-8, concentration_M: 1e-8, state: 'aq' as const },
        { formula: 'H2O', moles: 5.5, mass_g: 100, state: 'l' as const },
      ];
      expect(checkKspPrecipitationThreshold('AgCl', trace, 100, 25).supersaturated).toBe(false);

      // Standard 0.1 M AgNO3 + 0.1 M NaCl -> Q = 0.01 >> Ksp(AgCl)
      const normal = [
        { formula: 'AgNO3', moles: 0.01, mass_g: 1.7, concentration_M: 0.1, state: 'aq' as const },
        { formula: 'NaCl', moles: 0.01, mass_g: 0.58, concentration_M: 0.1, state: 'aq' as const },
        { formula: 'H2O', moles: 5.5, mass_g: 100, state: 'l' as const },
      ];
      expect(checkKspPrecipitationThreshold('AgCl', normal, 100, 25).supersaturated).toBe(true);
    });

    it('emits smart diagnostic hints for dry ionic solids needing H2O and inert N2 atmosphere', () => {
      const drySolids = [
        { formula: 'CuSO4', moles: 0.01, mass_g: 1.6, state: 's' as const },
        { formula: 'NaOH', moles: 0.02, mass_g: 0.8, state: 's' as const },
      ];
      const dryDiag = diagnoseSmartUnmetReactionConditions(drySolids, 0, 25, false, 0.2095);
      expect(dryDiag?.code).toBe('DRY_SOLIDS_NEED_WATER');

      const mgInNitrogen = [{ formula: 'Mg', moles: 0.02, mass_g: 0.48, state: 's' as const }];
      const inertDiag = diagnoseSmartUnmetReactionConditions(mgInNitrogen, 0, 300, true, 0);
      expect(inertDiag?.code).toBe('INERT_ATMOSPHERE');
    });

    it('computes accurate calorimetric mixing temperature', () => {
      const tMix = computeCalorimetricMixTemp(100, 80, 4184, 100, 20, 4184);
      expect(tMix).toBeCloseTo(50, 1);
    });
  });

  describe('3. Fixed Controls, Stirring Persistence, Hot Plate Inertia & Apparatus Actions', () => {
    it('preserves manual toggleStir across tickSimulation ticks (fixing the 80ms wipe bug)', () => {
      const store = useLabStore.getState();
      const id = store.addEquipment('beaker', 150, 180);
      store.addChemicalToEquipment(id, 'chem-h2o', 80);

      store.toggleStir(id);
      expect(useLabStore.getState().equipment[id].isStirred).toBe(true);
      expect(useLabStore.getState().equipment[id].manualStir).toBe(true);

      // Advance simulation 20 ticks (1.6 seconds) — stir MUST remain active!
      for (let i = 0; i < 20; i++) {
        useLabStore.getState().tickSimulation(0.08);
      }
      expect(useLabStore.getState().equipment[id].isStirred).toBe(true);

      // Toggling off disables stir cleanly
      useLabStore.getState().toggleStir(id);
      expect(useLabStore.getState().equipment[id].isStirred).toBe(false);
    });

    it('models hot_plate ceramic inertia, retains custom setpoint, and toggles magnetic stir independently', () => {
      const store = useLabStore.getState();
      const plateId = store.addEquipment('hot_plate', 220, 320);

      store.setHotPlateSetpoint(plateId, 180);
      store.toggleHeat(plateId);
      expect(useLabStore.getState().equipment[plateId].setPoint_c).toBe(180);

      // Ceramic surface heats smoothly over time
      const plate = useLabStore.getState().equipment[plateId];
      const heated = stepHotPlateThermal(plate, 6.0, 25);
      // 600 W for six seconds adds at most 9 K to a 400 J/K plate.
      expect(heated).toBeCloseTo(25 + (plate.temperature_c + 9 - 25) * Math.exp(-1.2 * 6 / 400), 9);

      // Residual heat still warms vessel even immediately after power is switched OFF
      const hotOffPlate = { ...useLabStore.getState().equipment[plateId], isOn: false, temperature_c: 140 };
      const seatedBeaker = makeEq({ x: 240, y: 170, width: 140, height: 160 });
      expect(hotPlateHeatToVessel(hotOffPlate, seatedBeaker)).toBeGreaterThan(50);

      // Independent stir toggle
      const initialStir = useLabStore.getState().equipment[plateId].isStirred;
      store.toggleHotPlateStir(plateId);
      expect(useLabStore.getState().equipment[plateId].isStirred).toBe(!initialStir);
    });

    it('switches Bunsen burner air-collar flame mode (roaring vs luminous) and refuels cleanly', () => {
      const store = useLabStore.getState();
      const burnerId = store.addEquipment('bunsen_burner', 220, 320);
      store.toggleHeat(burnerId);

      const vessel = makeEq({ x: 200, y: 160, width: 140, height: 160 });
      const roaringPower = burnerHeatToVessel(useLabStore.getState().equipment[burnerId], vessel);

      store.toggleBurnerFlameMode(burnerId);
      expect(useLabStore.getState().equipment[burnerId].burnerFlameMode).toBe('luminous');
      const luminousPower = burnerHeatToVessel(useLabStore.getState().equipment[burnerId], vessel);
      expect(luminousPower).toBeLessThan(roaringPower * 0.7);

      // Refuel restores full 120 mL
      useLabStore.setState(s => ({
        equipment: { ...s.equipment, [burnerId]: { ...s.equipment[burnerId], fuelLevel_ml: 10 } },
      }));
      store.refuelBurner(burnerId);
      expect(useLabStore.getState().equipment[burnerId].fuelLevel_ml).toBe(120);
    });

    it('fixes Balance ZERO vs TARE, Burette stopcock close no-dispense, Spatula vessel scoop & pH meter controls', () => {
      const store = useLabStore.getState();
      // Balance ZERO vs TARE
      const balId = store.addEquipment('analytical_balance', 200, 300);
      const bId = store.addEquipment('beaker', 240, 175);
      store.addChemicalToEquipment(bId, 'chem-h2o', 50);
      store.tareEquipment(balId);
      expect(useLabStore.getState().equipment[balId].tare_g).toBeGreaterThan(100);
      store.zeroEquipment(balId);
      expect(useLabStore.getState().equipment[balId].tare_g).toBe(0);

      // Burette stopcock: OPEN dispenses, CLOSE does NOT dispense!
      const burId = store.addEquipment('burette', 460, 40);
      const flkId = store.addEquipment('erlenmeyer_flask', 440, 260);
      store.addChemicalToEquipment(burId, 'chem-naoh', 40);
      store.toggleBuretteStopcock(burId); // Open
      const volAfterOpen = useLabStore.getState().equipment[burId].volume_ml;
      expect(volAfterOpen).toBeLessThan(40);
      store.toggleBuretteStopcock(burId); // Close -> MUST NOT dispense!
      expect(useLabStore.getState().equipment[burId].volume_ml).toBe(volAfterOpen);
      expect(useLabStore.getState().equipment[burId].stopcockOpen).toBe(false);

      // Precision single-drop burette dispense (+0.05 mL)
      store.dispenseBuretteIncrement(burId, 0.05);
      expect(useLabStore.getState().equipment[burId].volume_ml).toBeCloseTo(volAfterOpen - 0.05, 2);

      // Spatula scoop solid from vessel
      const solidBeaker = store.addEquipment('beaker', 60, 200);
      store.addChemicalToEquipment(solidBeaker, 'chem-zn', 0, 2.0);
      const scooped = store.scoopSolidFromVessel(solidBeaker, 0.5);
      expect(scooped).toBe(true);
      expect(useLabStore.getState().spatulaScoop?.formula.toUpperCase()).toBe('ZN');
      expect(useLabStore.getState().spatulaScoop?.mass_g).toBeCloseTo(0.5, 2);

      // pH meter Power & Calibrate
      const phId = store.addEquipment('ph_meter', 600, 120);
      store.togglePhMeterPower(phId);
      expect(useLabStore.getState().equipment[phId].isOn).toBe(false);
      store.calibratePhMeter(phId);
      expect(useLabStore.getState().equipment[phId].isOn).toBe(true);
      expect(useLabStore.getState().equipment[phId].ph).toBe(7.0);
      expect(useLabStore.getState().equipment[phId].isCalibrated).toBe(true);
    });
  });
});
