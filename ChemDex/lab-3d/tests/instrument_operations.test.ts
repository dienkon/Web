import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { useInstrumentStore } from '../src/handling/instrumentState';
import { useToolDockStore } from '../src/handling/toolDock';
import { aspiratePipette, dispensePipette, tareBalance, balanceOccupant, balanceReading, alignSelectedVessel, dispenseOneBuretteDrop,
  currentInstrumentPosition, positionInstrument, returnInstrumentHome, rinseInstrument, setBuretteValve } from '../src/handling/instrumentOperations';
import { readInstrument } from '../src/handling/instrumentReadings';
import { restingToolHeight } from '../src/handling/handheldRest';
import type { VesselState } from '../src/types/chemistry';
import { LAB_GEOMETRY } from '../src/core/labGeometry';
import { BURETTE_BASE_SIZE, BURETTE_HOME, BURETTE_MIN_Z, BURETTE_POST_Z, buretteStandSupport } from '../src/handling/burettePlacement';
import { vesselWorldDimensions } from '../src/science/vesselScale';
import { balancePanVesselPosition } from '../src/handling/vesselRest';
import { balanceTargetReading } from '../src/handling/balanceObservation';

function vessel(id: string, x: number, volume = 20): VesselState {
  return {
    id, name: id, type: 'beaker', capacity_ml: 100,
    volume_ml: volume, volume: volume / 100, mass_g: volume,
    temperature_c: 25, ph: 7, position: [x, -0.135, 0],
    rotationY: 0, isLocked: false, substances: ['NaCl'],
    contents: [{ formula: 'NaCl', phase: 'aq', moles: volume * 0.0001, mass_g: volume * 0.0001 * 58.44 }],
    hasGas: false, hasPrecipitate: false, isBoiling: false,
  };
}

function publishBalanceDisplay(settled = true, value_g?: number) {
  const sample = balanceOccupant(), state = useAppStore.getState();
  const tare_g = useInstrumentStore.getState().balanceTare_g;
  const target_g = balanceTargetReading(sample, tare_g);
  useInstrumentStore.getState().publishBalanceObservation({ epoch: state.pourEpoch, vesselId: sample?.id ?? null,
    sampleRevision: sample?.effectSampleRevision ?? 0, tare_g, target_g, value_g: value_g ?? target_g,
    point: sample ? [...sample.position] : null, balancePosition: currentInstrumentPosition('balance'), settled });
}

describe('Shared keyboard and 3D instrument operations', () => {
  beforeEach(() => {
    useAppStore.setState({ vessels: { source: vessel('source', -2), receiver: vessel('receiver', 2, 0) }, vesselIds: ['source', 'receiver'], selectedVesselId: 'source', moveMode: false, isSimulationPaused: false, draggingVesselId: null, activeKinetics: {}, burners: {} });
    useInstrumentStore.setState({ balanceTare_g: 0, balanceObservation: null, notices: [], sequence: 0 });
    useInstrumentStore.getState().clearPipettePresentations();
    useAppStore.getState().setPipetteSample(null);
    useToolDockStore.setState({ positions: {}, dragging: null });
  });

  it('finishes every 0.05 mL squeeze from a 1 mL load, including floating-point tails', () => {
    useAppStore.getState().setSelectedVesselId('receiver');
    expect(aspiratePipette(1,'source').ok).toBe(true);
    for(let i=1;i<=20;i++){
      expect(dispensePipette(.05,'receiver').ok).toBe(true);
      const app=useAppStore.getState();
      expect(app.pipetteFlights).toHaveLength(1);
      expect(app.vessels.receiver.volume_ml).toBeCloseTo((i-1)*.05,10);
      app.advancePipetteFlights(30);
      const after=useAppStore.getState();
      expect(after.pipetteFlights).toHaveLength(0);
      expect(after.vessels.receiver.volume_ml).toBeCloseTo(i*.05,10);
      expect(after.vessels.source.mass_g+after.vessels.receiver.mass_g+(after.pipetteSample?.mass_g??0)).toBeCloseTo(20,10);
    }
    expect(useAppStore.getState().pipetteSample).toBeNull();
  });

  it('keeps each solute and sample mass across vessel and tool changes', () => {
    expect(aspiratePipette(10).ok).toBe(true);
    expect(useAppStore.getState().vessels.source.volume_ml).toBe(10);
    expect(rinseInstrument('pipette').ok).toBe(false);
    useAppStore.getState().setActiveTool('thermometer');
    useAppStore.getState().setSelectedVesselId('receiver');
    expect(dispensePipette(2.5).ok).toBe(true);
    useAppStore.getState().advancePipetteFlights(10);
    expect(useAppStore.getState().vessels.receiver.contents.find(item => item.formula === 'NaCl')?.moles).toBeCloseTo(0.00025, 10);
    const state = useAppStore.getState();
    expect(state.vessels.source.mass_g + state.vessels.receiver.mass_g + state.pipetteSample!.mass_g).toBeCloseTo(20, 8);
    expect(state.pipetteSample?.volume_ml).toBe(7.5);
  });

  it('dispenses finite Studio doses into the explicit target while preserving the selected source', () => {
    expect(dispensePipette(0.05, 'receiver').ok).toBe(false);
    expect(useAppStore.getState().vessels.receiver.volume_ml).toBe(0);
    expect(aspiratePipette(0.12).ok).toBe(true);
    const source = useAppStore.getState().vessels.source;
    const beforeMass = source.mass_g + useAppStore.getState().pipetteSample!.mass_g;
    for (const expected of [0.05, 0.05, 0.02]) {
      expect(dispensePipette(0.05, 'receiver').transferred_ml).toBeCloseTo(expected, 10);
      useAppStore.getState().advancePipetteFlights(10);
    }
    expect(dispensePipette(0.05, 'receiver').ok).toBe(false);
    const state = useAppStore.getState();
    expect(state.selectedVesselId).toBe('source');
    expect(state.vessels.source).toBe(source);
    expect(state.vessels.receiver.volume_ml).toBeCloseTo(0.12, 10);
    expect(state.vessels.receiver.contents.find(item => item.formula === 'NaCl')!.moles).toBeCloseTo(0.000012, 10);
    expect(source.mass_g + state.vessels.receiver.mass_g).toBeCloseTo(beforeMass, 10);
  });

  it('rejects an invalid explicit target without falling back to the selected vessel', () => {
    expect(aspiratePipette(1).ok).toBe(true);
    const sample = useAppStore.getState().pipetteSample;
    const source = useAppStore.getState().vessels.source;
    expect(dispensePipette(0.05, 'missing').ok).toBe(false);
    expect(dispensePipette(0.05, '').ok).toBe(false);
    expect(useAppStore.getState().pipetteSample).toBe(sample);
    expect(useAppStore.getState().vessels.source).toBe(source);
  });

  it('does not create liquid when source is empty, inputs invalid, or target is a lesson', () => {
    useAppStore.getState().setSelectedVesselId('receiver');
    expect(aspiratePipette().ok).toBe(false);
    useAppStore.getState().setSelectedVesselId('source');
    expect(aspiratePipette(Number.NaN).ok).toBe(false);
    useAppStore.setState({ vessels: { lesson_vessel_test: vessel('lesson_vessel_test', 0) }, selectedVesselId: 'lesson_vessel_test' });
    expect(aspiratePipette().ok).toBe(false);
    expect(useAppStore.getState().pipetteSample).toBeNull();
  });

  it('shares TARE and shows a negative reading after the tared vessel is removed', () => {
    positionInstrument('balance', [-2, -0.3, 0]);
    expect(balanceReading()).toBe(0);
    expect(alignSelectedVessel('balance').ok).toBe(true);
    expect(balanceReading()).toBe(105);
    expect(tareBalance().ok).toBe(true);
    expect(balanceReading()).toBe(0);
    useAppStore.getState().setVesselState('source', { position: [-5, -0.135, 0] });
    expect(balanceReading()).toBe(-105);
    expect(readInstrument('balance').value).toBe('—');
    publishBalanceDisplay();
    expect(readInstrument('balance').value).toBe('-105.00');
  });

  it('weighs only a single upright, steady vessel in contact with the pan', () => {
    expect(alignSelectedVessel('balance').ok).toBe(true);
    const state = useAppStore.getState();
    const supported = state.vessels.source;
    const [x, y, z] = supported.position;
    expect(balanceOccupant()?.id).toBe('source');
    for (const patch of [
      { position: [x, y + .03, z] }, { position: [x, y - .03, z] },
      { rotationZ: .1 }, { isShattered: true }, { position: [x, y, z + .81] },
      { physicalMotion: { rotation: [0, 0, 0, 1], velocity_m_s: [.1, 0, 0], angularVelocity_rad_s: [0, 0, 0], tick: 1 } },
      { physicalMotion: { rotation: [Math.sin(.05), 0, 0, Math.cos(.05)], velocity_m_s: [0, 0, 0], angularVelocity_rad_s: [0, 0, 0], tick: 1 } },
    ] as Partial<VesselState>[]) {
      useAppStore.setState({ vessels: { ...state.vessels, source: { ...supported, ...patch } } });
      expect(balanceOccupant(), JSON.stringify(patch)).toBeNull();
    }
    useAppStore.setState({ vessels: state.vessels, draggingVesselId: 'source' });
    expect(balanceOccupant()).toBeNull();
    expect(alignSelectedVessel('balance').ok).toBe(false);
    useAppStore.setState({ draggingVesselId: null });
    useToolDockStore.setState({ dragging: 'balance' });
    expect(balanceOccupant()).toBeNull();
    useToolDockStore.setState({ dragging: null });
    state.setSelectedVesselId('receiver');
    expect(alignSelectedVessel('balance').ok).toBe(false);
    useAppStore.setState({ vessels: { ...state.vessels, receiver: { ...state.vessels.receiver, position: [x, y, z] } } });
    expect(balanceOccupant()).toBeNull();
  });

  it('prepares the conservation sample on the pan after the balance has moved', () => {
    expect(positionInstrument('balance', [-4, LAB_GEOMETRY.tableTop_scene, 1.5]).ok).toBe(true);
    const balance = currentInstrumentPosition('balance');
    useAppStore.getState().setupExperimentPreset('mass_conservation_bacl2_na2so4');
    expect(balanceOccupant()?.id).toBe('beaker_1');
    expect(balanceOccupant()?.position).toEqual(balancePanVesselPosition(balance, 'beaker', 100));
    expect(readInstrument('balance')).toMatchObject({ value: '—', valid: false });
    publishBalanceDisplay();
    expect(Number(readInstrument('balance').value)).toBeGreaterThan(85);
  });

  it('keeps the tare and withholds a reading for multiple vessels, including an unsteady second load', () => {
    expect(alignSelectedVessel('balance').ok).toBe(true);
    expect(tareBalance().ok).toBe(true);
    const source = useAppStore.getState().vessels.source;
    for (const rotationZ of [0, .1]) {
      useAppStore.setState(state => ({ vessels: { ...state.vessels,
        receiver: { ...state.vessels.receiver, position: source.position, rotationZ } } }));
      expect(balanceOccupant()).toBeNull();
      expect(balanceReading()).toBeNull();
      expect(readInstrument('balance')).toMatchObject({ valid: false, value: '—', context: 'Chỉ đặt một bình' });
      expect(tareBalance().ok).toBe(false);
      expect(useInstrumentStore.getState().balanceTare_g).toBe(105);
    }
    useAppStore.setState(state => ({ vessels: { source: state.vessels.source } }));
    publishBalanceDisplay();
    expect(readInstrument('balance')).toMatchObject({ valid: true, value: '0.00', context: 'source' });
  });

  it('does not zero a moving balance or a load held at pan height', () => {
    expect(alignSelectedVessel('balance').ok).toBe(true);
    expect(tareBalance().ok).toBe(true);
    useAppStore.setState({ draggingVesselId: 'source' });
    expect(readInstrument('balance')).toMatchObject({ valid: false, value: '—', context: 'Bình chưa đứng yên' });
    expect(tareBalance().ok).toBe(false);
    expect(useInstrumentStore.getState().balanceTare_g).toBe(105);
    useAppStore.setState({ draggingVesselId: null });
    useToolDockStore.setState({ dragging: 'balance' });
    expect(readInstrument('balance')).toMatchObject({ valid: false, value: '—', context: 'Đang di chuyển cân' });
    expect(tareBalance().ok).toBe(false);
    expect(useInstrumentStore.getState().balanceTare_g).toBe(105);
    useToolDockStore.setState({ dragging: null });
    publishBalanceDisplay();
    expect(readInstrument('balance')).toMatchObject({ valid: true, value: '0.00' });
  });

  it('allows an empty pan and ignores a vessel lifted clear or being dragged elsewhere', () => {
    expect(alignSelectedVessel('balance').ok).toBe(true);
    expect(tareBalance().ok).toBe(true);
    useAppStore.setState({ draggingVesselId: 'receiver' });
    publishBalanceDisplay();
    expect(readInstrument('balance')).toMatchObject({ valid: true, value: '0.00' });
    useAppStore.setState(state => ({ draggingVesselId: 'source', vessels: { ...state.vessels,
      source: { ...state.vessels.source, position: [state.vessels.source.position[0], 3, state.vessels.source.position[2]] } } }));
    expect(readInstrument('balance')).toMatchObject({ valid: false, value: '—' });
    publishBalanceDisplay();
    expect(readInstrument('balance')).toMatchObject({ valid: true, value: '-105.00', context: 'Đĩa cân trống' });
    expect(tareBalance().ok).toBe(true);
    expect(useInstrumentStore.getState().balanceTare_g).toBe(0);
  });

  it('shows the LCD response while settling and never substitutes the instantaneous sample mass', () => {
    expect(alignSelectedVessel('balance').ok).toBe(true);
    expect(balanceReading()).toBe(105);
    publishBalanceDisplay(false, 72.34);
    expect(readInstrument('balance')).toMatchObject({ value: '72.34', valid: false, context: 'source' });
    expect(readInstrument('balance').details[0].value).toBe('Đang ổn định');
    publishBalanceDisplay();
    expect(readInstrument('balance')).toMatchObject({ value: '105.00', valid: true });
    expect(readInstrument('balance').details[0].value).toBe('Đã ổn định');
    expect(tareBalance().ok).toBe(true);
    expect(readInstrument('balance')).toMatchObject({ value: '—', valid: false });
    publishBalanceDisplay();
    expect(readInstrument('balance')).toMatchObject({ value: '0.00', valid: true });
  });

  it('clears a stale display after a timeline change and reports settling on an empty tared pan', () => {
    expect(alignSelectedVessel('balance').ok).toBe(true);
    publishBalanceDisplay();
    useAppStore.setState(state => ({ pourEpoch: state.pourEpoch + 1 }));
    expect(readInstrument('balance')).toMatchObject({ value: '—', valid: false });
    expect(readInstrument('balance').details[0].value).toBe('Chờ số đọc từ cân');
    expect(tareBalance().ok).toBe(true);
    useAppStore.setState({ vessels: {}, language: 'en' });
    publishBalanceDisplay(false, -60.12);
    expect(readInstrument('balance')).toMatchObject({ value: '-60.12', valid: false, context: 'Pan empty' });
    expect(readInstrument('balance').details[0]).toEqual({ label: 'Status', value: 'Settling' });
    publishBalanceDisplay();
    expect(readInstrument('balance')).toMatchObject({ value: '-105.00', valid: true });
    useAppStore.setState({ language: 'vi' });
  });

  it('aligns the receiver and dispenses a conserved drop at actual concentration', () => {
    useAppStore.getState().setSelectedVesselId('receiver');
    positionInstrument('burette', [4, 0, 2]);
    useAppStore.getState().updateBurette({ reagentFormula: 'NaCl', concentration_M: 0.2, currentVolume_ml: 1 });
    expect(alignSelectedVessel('burette').ok).toBe(true);
    expect(dispenseOneBuretteDrop().transferred_ml).toBeCloseTo(0.05, 8);
    useAppStore.getState().advanceBuretteFlights(1);
    expect(useAppStore.getState().vessels.receiver.contents.find(item => item.formula === 'NaCl')?.moles).toBeCloseTo(0.00001, 10);
  });

  it('raises the tip over a tall flask without lifting or disconnecting the stand', () => {
    const flask = { ...vessel('receiver', 2, 0), type: 'flask' as const, capacity_ml: 250 };
    useAppStore.setState(state => ({ vessels: { ...state.vessels, receiver: flask }, selectedVesselId: flask.id }));
    expect(positionInstrument('burette', [4, 0, 2]).ok).toBe(true);
    expect(alignSelectedVessel('burette').ok).toBe(true);
    const state = useAppStore.getState(), stand = currentInstrumentPosition('burette');
    const support = buretteStandSupport(stand[1]), glass = state.vessels.receiver;
    const { topY, bottomY } = vesselWorldDimensions(glass);
    expect(glass.position[1] + bottomY).toBeCloseTo(LAB_GEOMETRY.tableTop_scene, 12);
    expect(stand[1] - 0.1).toBeGreaterThan(glass.position[1] + topY);
    expect(stand[1] + support.baseCenterY - BURETTE_BASE_SIZE[1] / 2).toBeCloseTo(LAB_GEOMETRY.tableTop_scene, 12);
    expect(support.postCenterY - support.postHeight / 2).toBeLessThan(support.baseCenterY + BURETTE_BASE_SIZE[1] / 2);
    expect(dispenseOneBuretteDrop().ok).toBe(true);
    useAppStore.getState().advanceBuretteFlights(1);
  });

  it('uses the same stand position for drag updates, placement and return home within the tabletop', () => {
    useToolDockStore.setState({ positions: { burette: [9, 0, 0] } });
    useAppStore.getState().updateBurette({ position: [3, 2, -20] });
    const position = currentInstrumentPosition('burette');
    expect(position).toEqual([3, 2, BURETTE_MIN_Z]);
    expect(position[2] + BURETTE_POST_Z - BURETTE_BASE_SIZE[2] / 2).toBeGreaterThan(-LAB_GEOMETRY.tableHalfDepth_scene);
    expect(returnInstrumentHome('burette').ok).toBe(true);
    expect(currentInstrumentPosition('burette')).toEqual(BURETTE_HOME);
  });

  it('blocks every direct burette dispensing path while paused or moving a receiver', () => {
    useAppStore.getState().setSelectedVesselId('receiver');
    positionInstrument('burette', [4, 0, 2]);
    useAppStore.getState().updateBurette({ reagentFormula: 'NaCl', concentration_M: 0.2, currentVolume_ml: 1 });
    expect(alignSelectedVessel('burette').ok).toBe(true);
    const before = useAppStore.getState().burette.currentVolume_ml;
    useAppStore.setState({ isSimulationPaused: true });
    expect(dispenseOneBuretteDrop().ok).toBe(false);
    expect(setBuretteValve(true).ok).toBe(false);
    useAppStore.getState().toggleBuretteStopcock();
    expect(useAppStore.getState().burette.currentVolume_ml).toBe(before);
    expect(useAppStore.getState().burette.isDispensing).toBe(false);
    useAppStore.setState({ isSimulationPaused: false, draggingVesselId: 'receiver' });
    expect(dispenseOneBuretteDrop().ok).toBe(false);
    expect(setBuretteValve(true).ok).toBe(false);
    useAppStore.getState().dispenseBuretteDrop('receiver');
    expect(useAppStore.getState().burette.currentVolume_ml).toBe(before);
  });

  it('rejects nonfinite placement and preserves each fixed resting height', () => {
    expect(positionInstrument('pipette', [NaN, 0, 0]).ok).toBe(false);
    expect(positionInstrument('pipette', [100, 999, -100]).ok).toBe(true);
    expect(useToolDockStore.getState().positions.pipette).toEqual([10, restingToolHeight('pipette', 0), -4.5]);
  });

  it('reports dry pH as unavailable', () => {
    useAppStore.getState().setSelectedVesselId('receiver');
    expect(readInstrument('ph_meter').valid).toBe(false);
    expect(readInstrument('ph_meter').value).toBe('---');
  });
});
