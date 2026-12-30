import type { AutoExperiment } from './AutoExperiment';

// Only the active, interactive run owns photos. Neither the chemistry ticker nor
// an MP4 replay needs to allocate image buffers or keep the scene alive.
export const photoLabels = {
  before: 'Trước khi thêm', adding: 'Đang thêm chất', added: 'Sau khi thêm',
  ready: 'Trước phản ứng', reaction: 'Đang phản ứng', middle: 'Diễn biến',
  hot: 'Bắt đầu nguội', cooling: 'Đang nguội', settling: 'Bắt đầu lắng',
  micro: 'Sau bốn giọt', fine: 'Trước giọt tinh chỉnh', filtered: 'Dịch lọc và bã', basin: 'Đang cô cách thủy', saturated: 'Vừa bão hòa',
  later: 'Đang lắng', after: 'Kết quả',
};
export type Moment = keyof typeof photoLabels;
export type Photo = ReturnType<typeof measure> & { image: string };

export function measure(e: AutoExperiment, moment: Moment) {
  const {sample, physics} = e;
  // Use the mass tracked in the liquid. Deposits on metal and dry combustion
  // products also have solid entries but must not get a settling percentage.
  const wet = sample.volume_ml > .05 && physics.precipitationSystems.size > 0;
  const amount = wet ? e.precipitatingMass_g : 0;
  const fraction = amount > 1e-8 ? e.settledFraction : null;
  const solid = sample.contents.reduce((g, c) => c.phase === 's' ? g + c.mass_g : g, 0);
  return {moment, time: e.elapsed, temperature: sample.temperature_c, volume: sample.volume_ml,
    solid, amount, fraction, acceleration: e.phase === 'settle' ? e.settlingScale : 1};
}

// Tests use the same trigger with a fake camera. Sample crossed thresholds
// instead of expecting any particular frame to have been rendered.
export function momentAt(e: AutoExperiment): Moment | undefined {
  const {phase, phaseTime: t, progress} = e;
  if (e.flameTest && phase === 'prepare' && e.flame && t >= 1) return 'before';
  if (e.copperSalt) {
    if (phase === 'concentrate' && !e.recovery && t >= 1) return 'filtered';
    if (phase === 'concentrate' && e.recovery && e.recovery.evaporated > 8) return 'basin';
    if (phase === 'crystallize') return t < .5 ? 'saturated' : t > 2 ? 'cooling' : undefined;
  }
  if(phase==='inspect' && t>.8) return 'micro';
  if(phase==='dose' && e.donors[e.donorIndex]?.metering && t>=7) return 'fine';
  const finalDonor = e.donorIndex === e.donors.length - 1;
  if (phase === 'carry' && finalDonor && t >= .6 && e.sample.mass_g > 0) return 'before';
  if (phase === 'dose' && finalDonor && e.donors[e.donorIndex].fraction >= .24) return 'adding';
  if (phase === 'return' && finalDonor && t >= .6) return 'added';
  if (phase === 'condition' && t >= .45 && progress < .001 && !e.protocol) return 'ready';
  if (phase === 'react' && (t >= .38 || progress > .22)) return progress > .5 && t > .5 ? 'middle' : 'reaction';
  if (phase === 'cool') return e.sample.temperature_c > 50 ? 'hot' : 'cooling';
  if (phase === 'settle') return t > .8 && e.settledFraction >= .5 ? 'later' : 'settling';
  if ((phase === 'observe' && t >= 6.5) || phase === 'complete') return 'after';
}

export class ObservationPhotos {
  readonly frames: Photo[] = [];
  private readonly seen = new Set<Moment>();
  failed = false;
  needsFrame(e: AutoExperiment) {
    if (this.failed) return false;
    const key = momentAt(e);
    return key !== undefined && !this.seen.has(key);
  }
  sample(e: AutoExperiment, take: () => string) {
    if (this.failed || e.paused) return;
    const key = momentAt(e);
    if (!key || this.seen.has(key)) return;
    try {
      const data = measure(e, key);
      const image = take();
      if (!image || image === 'data:,') throw new Error('Empty frame');
      this.frames.push({...data, image});
      this.seen.add(key);
    } catch {
      // A failed canvas readback must not stop an experiment.
      this.failed = true;
    }
  }
}

export function initialPair(frames: Photo[], id?: string) {
  const find = (key: Moment) => frames.findIndex(f => f.moment === key);
  const last = frames.length - 1;
  const order: Moment[] = id === 'cuo_h2so4_dissolve' ? ['saturated','basin','filtered','before']
    : id === 'cuso4_hydration' ? ['before','adding']
    : ['micro','fine','hot','settling','reaction','middle','ready','before'];
  const first = order
    .map(find).find(index => index >= 0 && index < last) ?? 0;
  return [first, last] as const;
}

export function timeLabel(f: Photo) {
  return photoLabels[f.moment] + ' · ' + f.time.toFixed(1) + ' s';
}

export function details(f: Photo) {
  const mass = (g: number) => g < 1 ? Number((g * 1000).toPrecision(3)) + ' mg' : Number(g.toPrecision(3)) + ' g';
  const parts = [f.temperature.toFixed(1) + ' °C'];
  if (f.volume > .05) parts.push(f.volume.toFixed(1) + ' mL');
  if (f.fraction !== null) parts.push('Kết tủa ' + mass(f.amount));
  else if (f.solid > 1e-8) parts.push('Chất rắn ' + mass(f.solid));
  return parts.join('   ·   ');
}

export function settlingLabel(f: Photo) {
  return f.fraction === null ? '' : 'Đã lắng ' + (100 * f.fraction).toFixed(1) + '%';
}
