import { expect, it } from 'vitest';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { momentAt } from '../src/vfx/autoplay/observationPhotos';

it.each(['Na','Cu','K','Li','Ba','Sr','Ca'])('compares the clean loop with %s only in the flame', element => {
  const e = new AutoExperiment('flame_' + element.toLowerCase(), false);
  const mass = e.accountedMass_g;
  expect(e.flameElement).toBe(element);
  expect(e.steps).toHaveLength(6);
  let blank = false, loaded = false, bright = false;
  for (let i = 0; i < 240 && e.phase !== 'complete'; i++) {
    e.tick(.1);
    expect(e.accountedMass_g).toBeCloseTo(mass, 10);
    if (e.phase !== 'react') expect(e.flameSignal).toBe(0);
    if (momentAt(e) === 'before') {
      expect(e.sample.mass_g).toBe(0);
      expect(e.flame).toBe(true);
      blank = true;
    }
    if (e.phase === 'dose' && e.donors[0].fraction === 1) {
      expect(blank).toBe(true);
      expect(e.loopTip).toEqual([1.05, expect.closeTo(.16), .1]);
      expect(e.sample.mass_g).toBe(mass);
      loaded = true;
    }
    if (e.flameSignal > 0) {
      expect(loaded && e.flame).toBe(true);
      expect(e.loopTip).toEqual([0, .96, 0]);
      bright ||= e.flameSignal === 1;
    }
  }
  expect(bright).toBe(true);
  expect(e.phase).toBe('complete');
  expect(e.trace.events.map(row => row.text)).toEqual([
    expect.stringContaining('Vòng dây sạch'), expect.stringContaining(e.donors[0].row.formula),
    expect.stringContaining(e.flameAppearance.observation), expect.stringContaining('tắt đèn'),
  ]);
  expect(e.flame).toBe(false);
  e.stocks.dispose();
});
