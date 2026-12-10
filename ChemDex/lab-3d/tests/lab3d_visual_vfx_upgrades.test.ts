import { describe, expect, it, beforeEach } from 'vitest';
import { ProgramPlayer } from '../src/vfx/programs/player/ProgramPlayer';
import { getProgramById } from '../src/vfx/programs/library';
import { programToRecipe } from '../src/vfx/recipes/reactionVfx';
import { QUALITY_CONFIGS } from '../src/vfx/quality';
import { vesselContours } from '../src/science/vesselContours';
import { contourRadius } from '../src/science/vesselDimensions';
import { balancePanVesselPosition, restingVesselHeight, BALANCE_PAN_OFFSET_Z, BALANCE_PAN_TOP_OFFSET_Y } from '../src/handling/vesselRest';
import { alignSelectedVessel, balanceOccupant, balanceReading, positionInstrument } from '../src/handling/instrumentOperations';
import { useAppStore } from '../src/store/useAppStore';
import { useInstrumentStore } from '../src/handling/instrumentState';
import { useToolDockStore } from '../src/handling/toolDock';
import { LAB_PHYSICS } from '../src/engine/interactionEngine';
import type { VesselState } from '../src/types/chemistry';

function makeVessel(id: string, type: VesselState['type'], capacity_ml: number, position: [number, number, number]): VesselState {
  return {
    id,
    name: id,
    type,
    capacity_ml,
    volume_ml: 25,
    volume: 25 / capacity_ml,
    mass_g: 25,
    temperature_c: 25,
    ph: 7,
    position,
    rotationY: 0,
    isLocked: false,
    substances: ['H2O'],
    contents: [{ formula: 'H2O', phase: 'l', mass_g: 25, moles: 25 / 18.015 }],
    hasGas: false,
    hasPrecipitate: false,
    isBoiling: false,
  };
}

describe('Lab 3D visual, geometry, VFX & thermochemistry upgrades', () => {
  beforeEach(() => {
    useInstrumentStore.setState({ balanceTare_g: 0, notices: [], sequence: 0 });
    useToolDockStore.setState({ positions: {}, dragging: null });
    useAppStore.setState({ draggingVesselId: null, isSimulationPaused: false, moveMode: false });
  });

  it('keeps ProgramPlayer vessel position and SI dimensions live as a vessel moves or fills', () => {
    const player = new ProgramPlayer();
    const program = getProgramById('cacl2_na2co3')!;
    const s1 = player.ensureProgram('v1', program, 'run:1', {
      position: [1, -0.175, 0],
      dimensions: { radius: 0.03, height: 0.08, liquidY: 0.02, mouthY: 0.08 },
    });
    const s2 = player.ensureProgram('v1', program, 'run:1', {
      position: [3.5, 0.16, -2.65],
      dimensions: { radius: 0.03, height: 0.08, liquidY: 0.055, mouthY: 0.08 },
    });
    expect(s2).toBe(s1);
    expect(s2.ctx.position).toEqual([3.5, 0.16, -2.65]);
    expect(s2.ctx.dimensions.liquidY).toBeCloseTo(0.055, 6);
    player.dispose();
  });

  it('places every vessel shape flush and centered on the analytical balance pan', () => {
    const balancePos: [number, number, number] = [7.5, LAB_PHYSICS.TABLE_SURFACE_Y, -2.5];
    const panTopY = balancePos[1] + BALANCE_PAN_TOP_OFFSET_Y;
    const cases: Array<[VesselState['type'], number]> = [
      ['beaker', 100],
      ['beaker', 250],
      ['flask', 250],
      ['test_tube', 50],
      ['cylinder', 100],
      ['watch_glass', 20],
      ['evaporating_dish', 60],
      ['crucible', 30],
    ];
    for (const [type, capacity_ml] of cases) {
      const pos = balancePanVesselPosition(balancePos, type, capacity_ml);
      const localBottomY = LAB_PHYSICS.TABLE_SURFACE_Y - restingVesselHeight(type, capacity_ml);
      expect(pos[0]).toBeCloseTo(balancePos[0], 6);
      expect(pos[2]).toBeCloseTo(balancePos[2] + BALANCE_PAN_OFFSET_Z, 6);
      expect(pos[1] + localBottomY).toBeCloseTo(panTopY, 6);
    }
  });

  it('aligns a vessel cleanly onto the balance pan and ignores actively dragged vessels', () => {
    const beaker = makeVessel('beaker_test', 'beaker', 100, [0, restingVesselHeight('beaker', 100), 0]);
    useAppStore.setState({
      vessels: { beaker_test: beaker },
      vesselIds: ['beaker_test'],
      selectedVesselId: 'beaker_test',
    });
    positionInstrument('balance', [7.5, LAB_PHYSICS.TABLE_SURFACE_Y, -2.5]);
    expect(alignSelectedVessel('balance').ok).toBe(true);
    const placed = useAppStore.getState().vessels.beaker_test;
    expect(placed.position[2]).toBeCloseTo(-2.65, 6);
    expect(balanceOccupant()?.id).toBe('beaker_test');
    expect(balanceReading()).toBeGreaterThan(25);

    // Lifting/dragging the vessel must immediately remove load from the balance reading
    useAppStore.setState({ draggingVesselId: 'beaker_test' });
    expect(balanceOccupant()).toBeNull();
    expect(balanceReading()).toBeNull();
  });

  it('derives tapered Erlenmeyer flask outer radii so graduations hug the conical slope', () => {
    const outer = vesselContours('flask').outer;
    const yOffset = -0.24;
    const height = 1.32;
    const rTop = contourRadius(outer, yOffset + height / 2);
    const rBot = contourRadius(outer, yOffset - height / 2);
    expect(rBot).toBeGreaterThan(1.15);
    expect(rTop).toBeLessThan(0.65);
    expect(rBot - rTop).toBeGreaterThan(0.5);
  });

  it('projects endothermicFrost and canonical VFX atoms cleanly in programToRecipe', () => {
    const nh4no3 = getProgramById('nh4no3_dissolution')!;
    const recipe = programToRecipe(nh4no3);
    expect(recipe.specialEffect).toBe('frost');

    const cuso4Naoh = getProgramById('cuso4_naoh')!;
    const gelRecipe = programToRecipe(cuso4Naoh);
    expect(gelRecipe.precipitate?.substance).toBe('Cu(OH)2');
  });

  it('provides verified NBS/OpenStax Hess standard enthalpies for newly covered reactions', () => {
    expect(getProgramById('ch3cooh_naoh')!.chemistry.deltaH_kJ_per_mol).toBeCloseTo(-56.08, 2);
    expect(getProgramById('acetic_carbonate')!.chemistry.deltaH_kJ_per_mol).toBeCloseTo(-2.74, 2);
    expect(getProgramById('acetic_bicarbonate')!.chemistry.deltaH_kJ_per_mol).toBeGreaterThan(10);
    expect(getProgramById('aloh3_hcl')!.chemistry.deltaH_kJ_per_mol).toBeCloseTo(-112.49, 2);
    expect(getProgramById('cac2_h2o')!.chemistry.deltaH_kJ_per_mol).toBeCloseTo(-126.34, 2);
    expect(getProgramById('al_naoh_h2')!.chemistry.deltaH_kJ_per_mol).toBeCloseTo(-830.14, 2);
    expect(getProgramById('kmno4_na2c2o4_titration')!.chemistry.deltaH_kJ_per_mol).toBeCloseTo(-1455.04, 2);
  });

  it('enables SMAA anti-aliasing on default medium hardware quality tier', () => {
    expect(QUALITY_CONFIGS.medium.usePostFX).toBe(true);
    expect(QUALITY_CONFIGS.medium.useSMAA).toBe(true);
    expect(QUALITY_CONFIGS.low.usePostFX).toBe(false);
    expect(QUALITY_CONFIGS.potato.usePostFX).toBe(false);
  });
});
