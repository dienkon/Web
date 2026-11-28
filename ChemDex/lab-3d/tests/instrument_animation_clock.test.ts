import { afterEach, describe, expect, it, vi } from 'vitest';
import { Group } from 'three';
import type { ReactElement } from 'react';
import type { VesselState } from '../src/types/chemistry';

const harness = vi.hoisted(() => ({
  frame: null as null | ((state: unknown, delta: number) => void),
  cleanups: [] as Array<() => void>,
  refs: [] as { current: any }[], cursor: 0,
}));
vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react');
  const hooks = { memo: (fn: unknown) => fn,
    useRef: (value: unknown) => harness.refs[harness.cursor++] ?? (harness.refs[harness.cursor - 1] = { current: value }),
    useEffect: (effect: () => void | (() => void)) => {
      const cleanup = effect();
      if (cleanup) harness.cleanups.push(cleanup);
    },
    useMemo: (factory: () => unknown) => factory(), useState: (value: unknown) => [value, vi.fn()] };
  return { ...actual, ...hooks, default: { ...actual, ...hooks } };
});
vi.mock('@react-three/fiber', () => ({ useFrame: (frame: typeof harness.frame) => { harness.frame = frame; } }));
vi.mock('@react-three/drei', () => ({ Text: 'text' }));
vi.mock('../src/handling/toolDock', async () => ({
  ...await vi.importActual('../src/handling/toolDock'),
  useToolDock: (_id: string, position: number[]) => ({ position, visible: true, moveMode: false, onPointerDown() {} }),
}));
vi.mock('../src/store/useAppStore', async () => {
  const actual = await vi.importActual<typeof import('../src/store/useAppStore')>('../src/store/useAppStore');
  const store = actual.useAppStore;
  return { ...actual, useAppStore: Object.assign((selector: (state: ReturnType<typeof store.getState>) => unknown) => selector(store.getState()), store) };
});
vi.mock('../src/handling/instrumentState', async () => {
  const actual = await vi.importActual<typeof import('../src/handling/instrumentState')>('../src/handling/instrumentState');
  const store = actual.useInstrumentStore;
  return { ...actual, useInstrumentStore: Object.assign((selector: (state: ReturnType<typeof store.getState>) => unknown) => selector(store.getState()), store) };
});
vi.mock('../src/store/useLabEnvironment', async () => {
  const actual = await vi.importActual<typeof import('../src/store/useLabEnvironment')>('../src/store/useLabEnvironment');
  const store = actual.useLabEnvironment;
  return { ...actual, useLabEnvironment: Object.assign((selector: (state: ReturnType<typeof store.getState>) => unknown) => selector(store.getState()), store) };
});

import { useAppStore } from '../src/store/useAppStore';
import { useInstrumentStore } from '../src/handling/instrumentState';
import { InteractiveDigitalBalance } from '../src/components/three/interactions/InteractiveDigitalBalance';
import { InteractiveThermometer } from '../src/components/three/interactions/InteractiveThermometer';
import { InteractivePhMeter } from '../src/components/three/interactions/InteractivePhMeter';
import { LAB_PHYSICS, getBalanceDisplayValue } from '../src/engine/interactionEngine';
import { balancePanVesselPosition } from '../src/handling/vesselRest';
import { readInstrument } from '../src/handling/instrumentReadings';

type Element = ReactElement<{ children?: unknown; ref?: { current: any }; name?: string;
  onPointerDown?: (event: { stopPropagation(): void }) => void }>;
const before = useAppStore.getState(), instruments = useInstrumentStore.getState();
function unmount() {
  for (const cleanup of harness.cleanups.splice(0)) cleanup();
}
afterEach(() => {
  unmount(); useAppStore.setState(before, true); useInstrumentStore.setState(instruments, true);
  harness.refs = []; harness.cursor = 0; vi.restoreAllMocks();
});
function setup() {
  unmount();
  harness.refs = []; harness.cursor = 0;
  const water = { id: 'water', name: 'water', type: 'beaker', capacity_ml: 250, volume_ml: 150, volume: 0.6,
    mass_g: 150, temperature_c: 80, ph: 7,
    position: balancePanVesselPosition(LAB_PHYSICS.BALANCE_POSITION, 'beaker', 250), rotationY: 0,
    isLocked: false, isBoiling: false, hasGas: false, hasPrecipitate: false, substances: ['H2O'],
    contents: [{ formula: 'H2O', phase: 'l', mass_g: 150, moles: 150 / 18.015 }] } as VesselState;
  useAppStore.setState({ vessels: { water }, selectedVesselId: 'water', isSimulationPaused: false, timeScale: 1, moveMode: false });
  useInstrumentStore.setState({ balanceTare_g: 0 });
}
function render(component: unknown, props = {}) {
  harness.cursor = 0;
  return (component as (props: {}) => Element)(props);
}
function nodes(tree: unknown): Element[] {
  if (!tree || typeof tree !== 'object' || !('props' in tree)) return [];
  const node = tree as Element;
  return [node, ...[node.props.children].flat(Infinity).flatMap(nodes)];
}
function frame(delta = 1 / 60, wall = 1000) { harness.frame!({ clock: { elapsedTime: wall } }, delta); }

describe('Instrument renderers share the simulation clock', () => {
  it.each([InteractiveThermometer, InteractivePhMeter])('freezes probe pose during pause and resumes without jumping to wall time', component => {
    setup(); useAppStore.setState({ activeTool: component === InteractiveThermometer ? 'thermometer' : 'ph_meter' });
    const tree = render(component), group = new Group(); tree.props.ref!.current = group;
    const label = nodes(tree).find(node => node.type === 'text' && node.props.ref)!;
    label.props.ref!.current = { text: '' };
    frame(); group.updateMatrix(); const snapshot = group.matrix.elements.slice(), reading = label.props.ref!.current.text;
    useAppStore.setState({ isSimulationPaused: true });
    for (let i = 0; i < 10; i++) frame(1, 1e6 + i);
    group.updateMatrix(); expect(group.matrix.elements).toEqual(snapshot); expect(label.props.ref!.current.text).toBe(reading);
    useAppStore.setState({ isSimulationPaused: false }); frame(); group.updateMatrix(); const resumed = group.matrix.elements.slice();
    setup(); useAppStore.setState({ activeTool: component === InteractiveThermometer ? 'thermometer' : 'ph_meter' });
    const reference = render(component), expected = new Group(); reference.props.ref!.current = expected;
    frame(); frame(); expected.updateMatrix(); expect(resumed).toEqual(expected.matrix.elements);
  });

  it.each([InteractiveThermometer, InteractivePhMeter])('moves a probe along the same path at equal simulated time across frame rates and speeds', component => {
    const run = (fps: number, speed: number) => {
      setup(); useAppStore.setState({ timeScale: speed, activeTool: component === InteractiveThermometer ? 'thermometer' : 'ph_meter' });
      const tree = render(component), group = new Group(); tree.props.ref!.current = group;
      for (let i = 0; i < fps * 0.8 / speed; i++) frame(1 / fps);
      return group.position.toArray();
    };
    const reference = run(60, 1);
    for (const [fps, speed] of [[10, 1], [30, 1], [120, 1], [30, 4], [60, 8]]) {
      run(fps, speed).forEach((value, i) => expect(value).toBeCloseTo(reference[i], 10));
    }
  });

  it.each([InteractiveThermometer, InteractivePhMeter])('publishes a settled practice reading only at the sample and clears it on unmount', component => {
    setup();
    const tool = component === InteractiveThermometer ? 'thermometer' : 'ph_meter';
    const vessel: VesselState = { ...useAppStore.getState().vessels.water, id: 'beaker_1', temperature_c: 25,
      neutralizationPractice: { attemptId: 'practice', sampleRevision: 0, received_ml: 0 } };
    useAppStore.setState({ vessels: { beaker_1: vessel }, selectedVesselId: vessel.id, activeTool: tool });
    const tree = render(component, { publishReadings: true }), group = new Group(); tree.props.ref!.current = group;
    frame();
    expect(useInstrumentStore.getState().practiceProbe).toBeNull();
    for (let i = 0; i < 150; i++) frame();
    expect(useInstrumentStore.getState().practiceProbe).toMatchObject({
      tool, attemptId: 'practice', value: tool === 'thermometer' ? 25 : 7, settled: true,
    });
    unmount();
    expect(useInstrumentStore.getState().practiceProbe).toBeNull();
  });

  it.each([InteractiveThermometer, InteractivePhMeter])('waits for the ordinary probe to arrive before sensing the sample', component => {
    setup();
    useAppStore.setState({ activeTool: component === InteractiveThermometer ? 'thermometer' : 'ph_meter' });
    const tree = render(component), group = new Group();
    group.position.set(8, 3, 5);
    tree.props.ref!.current = group;
    const display = nodes(tree).find(node => node.type === 'text' && node.props.ref)!;
    display.props.ref!.current = { text: '' };
    frame();
    const first = display.props.ref!.current.text;
    expect(first).toBe(component === InteractiveThermometer ? '25.0°C' : 'pH ---');
    useAppStore.setState({ isSimulationPaused: true });
    for (let i = 0; i < 10; i++) frame();
    expect(display.props.ref!.current.text).toBe(first);
    useAppStore.setState({ isSimulationPaused: false });
    for (let i = 0; i < 240; i++) frame();
    const settled = display.props.ref!.current.text;
    if (component === InteractiveThermometer) expect(Number.parseFloat(settled)).toBeGreaterThan(65);
    else expect(settled).toMatch(/^pH \d/);
  });

  it.each([InteractiveThermometer, InteractivePhMeter])('shares the probe display with the panel and rejects an old sample or timeline', component => {
    setup();
    const tool = component === InteractiveThermometer ? 'thermometer' : 'ph_meter';
    useAppStore.setState({ activeTool: tool });
    const tree = render(component, { publishReadings: true }), group = new Group();
    group.position.set(8, 3, 5); tree.props.ref!.current = group;
    const display = nodes(tree).find(node => node.type === 'text' && node.props.ref)!;
    display.props.ref!.current = { text: '' };
    frame();
    const first = readInstrument(tool);
    expect(first.valid).toBe(false);
    expect(first.value).toBe(tool === 'thermometer' ? '25.0' : '---');
    useAppStore.setState({ isSimulationPaused: true });
    for (let i = 0; i < 60; i++) frame();
    expect(readInstrument(tool)).toEqual(first);
    useAppStore.setState({ isSimulationPaused: false });
    for (let i = 0; i < 1200; i++) frame();
    const settled = readInstrument(tool);
    expect(settled.valid).toBe(true);
    expect(display.props.ref!.current.text).toBe(tool === 'thermometer' ? `${settled.value}°C` : `pH ${settled.value}`);
    useAppStore.setState(state => ({ pourEpoch: state.pourEpoch + 1 }));
    expect(readInstrument(tool)).toMatchObject({ valid: false, value: tool === 'thermometer' ? '—' : '---' });
    frame();
    useAppStore.setState(state => ({ vessels: { water: { ...state.vessels.water, effectSampleRevision: 1 } } }));
    expect(readInstrument(tool).valid).toBe(false);
    unmount();
    expect(useInstrumentStore.getState().probeDisplays[tool]).toBeUndefined();
  });

  it('waits until the rounded thermometer display also meets the measurement tolerance', () => {
    setup();
    useAppStore.setState(state => ({ activeTool: 'thermometer', vessels: { water: { ...state.vessels.water, temperature_c: 25.151 } } }));
    const tree = render(InteractiveThermometer, { publishReadings: true }), group = new Group();
    tree.props.ref!.current = group;
    let stable = false;
    for (let i = 0; i < 300; i++) {
      frame();
      const display = useInstrumentStore.getState().probeDisplays.thermometer!;
      if (display.status === 'stable') {
        stable = true;
        expect(Math.abs(display.value! - 25.151)).toBeLessThanOrEqual(.15);
      }
    }
    expect(stable).toBe(true);
  });

  it.each([InteractiveThermometer, InteractivePhMeter])('does not publish readings from a probe model preview', component => {
    setup();
    const tree = render(component), group = new Group(); tree.props.ref!.current = group;
    frame();
    expect(useInstrumentStore.getState().probeDisplays).toEqual({});
    expect(useInstrumentStore.getState().practiceProbe).toBeNull();
  });

  function changedBalance() {
    setup(); render(InteractiveDigitalBalance);
    useInstrumentStore.setState({ balanceTare_g: 100 });
    const tree = render(InteractiveDigitalBalance), display = nodes(tree).find(node => node.type === 'text' && node.props.ref)!;
    display.props.ref!.current = { text: '' };
    return () => display.props.ref!.current.text as string;
  }
  it('publishes the LCD value and waits again when an equal-mass cup replaces the sample', () => {
    setup();
    render(InteractiveDigitalBalance, { publishReadings: true }); frame();
    expect(useInstrumentStore.getState().balanceObservation).toMatchObject({ vesselId: 'water', value_g: 235, settled: true });
    useAppStore.setState(state => ({ vessels: { equal: { ...state.vessels.water, id: 'equal' } } }));
    render(InteractiveDigitalBalance, { publishReadings: true }); frame();
    expect(useInstrumentStore.getState().balanceObservation).toMatchObject({ vesselId: 'equal', target_g: 235, settled: false });
    useAppStore.setState({ isSimulationPaused: true });
    for (let i = 0; i < 120; i++) frame();
    expect(useInstrumentStore.getState().balanceObservation?.settled).toBe(false);
    useAppStore.setState({ isSimulationPaused: false });
    for (let i = 0; i < 60; i++) frame();
    expect(useInstrumentStore.getState().balanceObservation?.settled).toBe(true);
    unmount();
    expect(useInstrumentStore.getState().balanceObservation).toBeNull();
  });
  it('does not publish measurements from a balance model preview', () => {
    setup();
    render(InteractiveDigitalBalance); frame();
    expect(useInstrumentStore.getState().balanceObservation).toBeNull();
  });
  it('shares the empty-pan response with the instrument panel and holds it while paused', () => {
    setup();
    render(InteractiveDigitalBalance, { publishReadings: true }); frame();
    useInstrumentStore.setState({ balanceTare_g: 235 });
    useAppStore.setState({ vessels: {} });
    render(InteractiveDigitalBalance, { publishReadings: true }); frame();
    const moving = useInstrumentStore.getState().balanceObservation!;
    expect(moving).toMatchObject({ vesselId: null, point: null, target_g: -235, settled: false });
    expect(moving.value_g).toBeGreaterThan(-235);
    expect(readInstrument('balance')).toMatchObject({ value: moving.value_g.toFixed(2), valid: false });
    useAppStore.setState({ isSimulationPaused: true });
    for (let i = 0; i < 60; i++) frame();
    expect(useInstrumentStore.getState().balanceObservation).toEqual(moving);
    useAppStore.setState({ isSimulationPaused: false });
    for (let i = 0; i < 120; i++) frame();
    expect(readInstrument('balance')).toMatchObject({ value: '-235.00', valid: true });
  });
  it('resolves a one-centigram net load on either side of zero', () => {
    expect(getBalanceDisplayValue(.01, 0, true)).toBe('0.01 g');
    expect(getBalanceDisplayValue(-.01, 0, true)).toBe('-0.01 g');
    expect(getBalanceDisplayValue(-.004, 0, true)).toBe('0.00 g');
    expect(getBalanceDisplayValue(.01, .3, false)).toBe('0.00 g');
  });
  it('uses live load validation when the 3D TARE button fires before the next render', () => {
    setup();
    const tree = render(InteractiveDigitalBalance);
    const tare = nodes(tree).find(node => node.props.name === 'balance-tare')!;
    useInstrumentStore.setState({ balanceTare_g: 50 });
    useAppStore.setState(state => ({ vessels: { ...state.vessels,
      second: { ...state.vessels.water, id: 'second' } } }));
    tare.props.onPointerDown!({ stopPropagation() {} });
    expect(useInstrumentStore.getState().balanceTare_g).toBe(50);
    useAppStore.setState({ vessels: {} });
    tare.props.onPointerDown!({ stopPropagation() {} });
    expect(useInstrumentStore.getState().balanceTare_g).toBe(0);
  });
  it('clears an invalid 3D balance reading even during pause and recovers after the load is removed', () => {
    setup();
    const initial = render(InteractiveDigitalBalance);
    nodes(initial).filter(node => node.props.ref).forEach(node => { node.props.ref!.current = { text: '' }; });
    frame();
    useAppStore.setState(state => ({ isSimulationPaused: true, vessels: { ...state.vessels,
      second: { ...state.vessels.water, id: 'second' } } }));
    const invalid = render(InteractiveDigitalBalance);
    frame();
    const read = (name: string) => nodes(invalid).find(node => node.props.name === name)!.props.ref!.current.text;
    expect(read('balance-reading')).toBe('— g');
    expect(read('balance-status')).toBe('Chỉ đặt một bình');
    useAppStore.setState(state => ({ isSimulationPaused: false, vessels: { water: state.vessels.water } }));
    render(InteractiveDigitalBalance);
    for (let i = 0; i < 120; i++) frame();
    expect(read('balance-reading')).toBe('235.00 g');
    expect(read('balance-status')).toBe('Đã ổn định');
  });
  it('never overshoots a new balance mass after a long frame and freezes its noise while paused', () => {
    const read = changedBalance(); frame(1);
    const mass = Number.parseFloat(read());
    expect(mass).toBeGreaterThan(135); expect(mass).toBeLessThan(235);
    useAppStore.setState({ isSimulationPaused: true }); const snapshot = read();
    for (let i = 0; i < 10; i++) frame(1, 1e6 + i);
    expect(read()).toBe(snapshot);
  });
  it('settles the balance to the same displayed mass at equal simulation time', () => {
    const run = (fps: number, speed: number) => {
      const read = changedBalance(); useAppStore.setState({ timeScale: speed });
      for (let i = 0; i < fps * 0.8 / speed; i++) frame(1 / fps, i / fps);
      return read();
    };
    const reference = run(60, 1);
    for (const [fps, speed] of [[10, 1], [30, 1], [120, 1], [30, 4], [60, 8]]) expect(run(fps, speed)).toBe(reference);
  });
});
