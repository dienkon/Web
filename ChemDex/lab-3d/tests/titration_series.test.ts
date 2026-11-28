import { describe, expect, it } from 'vitest';
import { titrationCSV, titrationPlot, titrationRuns, titrationSlopeCSV, titrationSlopePlot, titrationSlopes, titrationTransition } from '../src/handling/titrationSeries';
import type { TitrationPoint } from '../src/types/chemistry';

const point = (i: number, ph: number | null): TitrationPoint => ({
  vesselId: 'beaker_1', volumeAdded_ml: i / 20, ph, color: '#fff', temperature_c: 22, timestamp: i,
});

const readings = (values: [volume_ml: number, ph: number | null][]): TitrationPoint[] =>
  values.map(([volume_ml, ph], i) => ({ ...point(i, ph), volumeAdded_ml: volume_ml }));

describe('titration recording and display', () => {
  it('uses original points for short curves and caps long plots without bridging missing readings', () => {
    const short = [point(1, 2), point(2, null), point(3, 7)];
    expect(titrationPlot(short)).toBe(short);
    const samples = Array.from({ length: 10_000 }, (_, i) =>
      point(i, i === 12 ? null : i === 22 ? 13 : i === 75 ? 1 : 5)
    );
    const plot = titrationPlot(samples);
    expect(plot.length).toBeLessThanOrEqual(800);
    expect(plot[0]).toBe(samples[0]);
    expect(plot.at(-1)).toBe(samples.at(-1));
    expect(plot).toContain(samples[12]);
    expect(plot).toContain(samples[22]);
    expect(plot).toContain(samples[75]);
    expect(plot.map(row => row.timestamp)).toEqual(plot.map(row => row.timestamp).sort((a, b) => a - b));
    const alternating = samples.map((row, i) => ({ ...row, ph: i % 2 ? 5 : null }));
    const alternatePlot = titrationPlot(alternating);
    for (let i = 1; i < alternatePlot.length; i++) {
      const previous = alternatePlot[i - 1], current = alternatePlot[i];
      if (previous.ph !== null && current.ph !== null) expect(current.timestamp - previous.timestamp).toBe(1);
    }
  });

  it('exports the raw points and leaves unknown pH or legacy metadata blank', () => {
    const old = point(1, null);
    const current: TitrationPoint = { ...point(2, 6.12345), dispensedVolume_ml: .023, outcome: 'received',
      reagentFormula: 'NaOH', concentration_M: .1, phBasis: 'ideal_aqueous_temperature', phReferenceTemperature_c: 22, runId: 'run-5' };
    const csv = titrationCSV([old, current, { ...point(3, 4), vesselId: ' =1+1', reagentFormula: 'A,"B"' }]);
    const lines = csv.trimEnd().split('\r\n');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toMatch(/recorded_at_utc,run_id$/);
    expect(lines[1]).toBe('"beaker_1",0.05,,,22,,,,,,"1970-01-01T00:00:00.001Z",');
    expect(lines[2]).toBe('"beaker_1",0.1,0.023,6.12345,22,"ideal_aqueous_temperature",22,"NaOH",0.1,"received","1970-01-01T00:00:00.002Z","run-5"');
    expect(lines[3]).toContain(`"' =1+1"`);
    expect(lines[3]).toContain('"A,""B"""');
  });

  it('groups interleaved records by receiver and run while preserving unassigned legacy readings', () => {
    const legacy = point(1, 7);
    const runA = { ...point(2, 8), runId: 'A' };
    const runB = { ...point(3, 5), runId: 'B' };
    const other = { ...point(4, 3), vesselId: 'beaker_2', runId: 'A' };
    const next = { ...point(5, 6), runId: 'B' };
    expect(titrationRuns([legacy, runA, runB, other, next], 'beaker_1')).toEqual([
      { id: null, points: [legacy] }, { id: 'A', points: [runA] }, { id: 'B', points: [runB, next] },
    ]);
  });
});

describe('titration slope and transition', () => {
  it('exports raw intervals at unequal volumes, signed slopes and explicit missing intervals', () => {
    const points = readings([[.5, 12], [1, 11.5], [2.5, 5.5], [3, null], [4, 4]]);
    const rows = titrationSlopeCSV(points).trimEnd().split('\r\n');
    expect(rows).toHaveLength(5);
    expect(rows[1]).toBe('"beaker_1",,0.5,1,0.75,12,11.5,-1');
    expect(rows[2]).toBe('"beaker_1",,1,2.5,1.75,11.5,5.5,-4');
    expect(rows[3]).toBe('"beaker_1",,2.5,3,2.75,5.5,,');
    expect(rows[4]).toBe('"beaker_1",,3,4,3.5,,4,');
    expect(titrationSlopeCSV([]).trimEnd().split('\r\n')).toHaveLength(1);
  });

  it('uses unequal measured volumes and preserves a falling pH', () => {
    const intervals = titrationSlopes(readings([[0.5, 12], [1, 11.5], [2.5, 5.5], [3.5, 5]]));
    expect(intervals).toEqual([
      { start_ml: 0.5, end_ml: 1, volumeAdded_ml: 0.75, slope: -1 },
      { start_ml: 1, end_ml: 2.5, volumeAdded_ml: 1.75, slope: -4 },
      { start_ml: 2.5, end_ml: 3.5, volumeAdded_ml: 3, slope: -0.5 },
    ]);
    expect(titrationTransition(intervals)).toEqual({ start_ml: 1, end_ml: 2.5, slope: -4 });
  });

  it('breaks at missing readings, spills, changed pH models, repeated volumes and new samples', () => {
    const samples = readings([[1, 4], [2, null], [3, 5], [4, 6], [5, 7], [6, 8],
      [7, 9], [7, 10], [8, 11], [9, 12]]);
    samples[3] = { ...samples[3], outcome: 'spilled' };
    samples[5] = { ...samples[5], phBasis: 'scenario' };
    samples[9] = { ...samples[9], sampleRevision: 1 };
    expect(titrationSlopes(samples).map(interval => interval.slope))
      .toEqual([null, null, null, null, null, null, null, 1, null]);
  });

  it('joins an adjacent plateau but requires a unique strongest band with both flanks', () => {
    const analyze = (ph: Array<number | null>) => titrationTransition(titrationSlopes(readings(ph.map((value, i) => [i, value]))));
    expect(analyze([2, 3, 6, 9, 10])).toEqual({ start_ml: 1, end_ml: 3, slope: 3 });
    expect(analyze([2, 5, 6, 8, 9])).toBeNull();
    expect(analyze([2, 3, 7, null, 8, 9])).toBeNull();
    expect(analyze([2, 3, 6, 7, 10, 11])).toBeNull();
    expect(analyze([2, 3, 6, 3, 4])).toBeNull();
    expect(analyze([7, 7, 7, 7])).toBeNull();
  });

  it('keeps slope extrema and curve gaps when reducing a long run', () => {
    const samples = readings(Array.from({ length: 2500 }, (_, i) => [i, i === 11 ? null : i === 16 ? 12 : 6]));
    const intervals = titrationSlopes(samples);
    const plot = titrationSlopePlot(intervals);
    expect(plot.length).toBeLessThanOrEqual(800);
    expect(plot).toContain(intervals[15]);
    expect(plot).toContain(intervals[16]);
    expect(plot.slice(0, plot.indexOf(intervals[15])).some(interval => interval.slope === null)).toBe(true);
  });
});
