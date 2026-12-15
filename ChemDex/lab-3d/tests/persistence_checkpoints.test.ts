import { afterEach, expect, it, vi } from 'vitest';
import { instrumentRecoveryWarning, clearHistory, debounceSaveLocalState, getHistoryList, loadPersistedLabState, pushHistorySnapshot } from '../src/store/persistence';
import type { LabMaterialSnapshot, TitrationPoint } from '../src/types/chemistry';

afterEach(() => {
  clearHistory();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('checkpoints even when updates keep resetting the idle timer, then writes the final state', () => {
  vi.useFakeTimers();
  const storage = new Map<string, string>();
  const setItem = vi.fn((key: string, value: string) => { storage.set(key, value); });
  vi.stubGlobal('window', {});
  vi.stubGlobal('localStorage', { setItem, getItem: (key: string) => storage.get(key) ?? null });
  const base: LabMaterialSnapshot = { inFlightPours: [], spills: {}, wasteMass_g: 0, wasteContents: [] };
  for (let i = 1; i <= 10; i++) {
    debounceSaveLocalState({}, {}, { ...base, wasteMass_g: i });
    vi.advanceTimersByTime(500);
  }
  expect(setItem).toHaveBeenCalledTimes(1);
  expect(loadPersistedLabState()?.materials?.wasteMass_g).toBe(10);
  debounceSaveLocalState({}, {}, { ...base, wasteMass_g: 11 });
  vi.advanceTimersByTime(1000);
  expect(setItem).toHaveBeenCalledTimes(2);
  expect(loadPersistedLabState()?.materials?.wasteMass_g).toBe(11);
  vi.advanceTimersByTime(6000);
  expect(setItem).toHaveBeenCalledTimes(2);
});

it('retains an immutable curve by reference without sharing mutable inventory', () => {
  const point: TitrationPoint = { volumeAdded_ml: .05, ph: 7, color: '#fff', temperature_c: 25, timestamp: 0 };
  const observed = [point] as const;
  const contents = [{ formula: 'H2O', mass_g: 1, moles: 1 / 18.015 }];
  pushHistorySnapshot('TITRATE', {}, {}, '', '', {
    inFlightPours: [], spills: {}, wasteMass_g: 1, wasteContents: contents, titrationHistory: observed,
  });
  const saved = getHistoryList()[0].snapshot.materials!;
  expect(saved.titrationHistory).toBe(observed);
  contents[0].mass_g = 0;
  expect(saved.wasteContents[0].mass_g).toBe(1);
});


it.each([false, true])('protects malformed instrument state even when saving a backup fails (%s)', full => {
  vi.useFakeTimers();
  const key = 'chemlab_physical_state_v4';
  const original = JSON.stringify({ vessels: {}, burners: {}, materials: { pipetteFlights: [{}] } });
  const storage = new Map([[key, original]]);
  vi.stubGlobal('window', {});
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => storage.get(name) ?? null,
    setItem: (name: string, value: string) => {
      if (full && name.includes('_recovery_')) throw Error('quota');
      storage.set(name, value);
    },
  });
  expect(loadPersistedLabState()).toBeNull();
  expect(instrumentRecoveryWarning).toContain('lỗi chuyển mẫu');
  debounceSaveLocalState({}, {});
  vi.advanceTimersByTime(1100);
  if (full) expect(storage.get(key)).toBe(original);
  else expect([...storage].find(([name]) => name.includes('_recovery_'))?.[1]).toBe(original);
  storage.set(key, JSON.stringify({ vessels: {}, burners: {}, materials: {} }));
  expect(loadPersistedLabState()?.materials).toEqual({});
  expect(instrumentRecoveryWarning).toBeNull();
});
