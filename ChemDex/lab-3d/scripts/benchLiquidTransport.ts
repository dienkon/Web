// Run with node --import tsx scripts/benchLiquidTransport.ts in lab-3d.
import { LiquidAppearanceField } from '../src/simulation/effects/LiquidAppearanceField';

const clear = { color: '#ffffff', turbidity: 0, radius: 1, baseY: -1, fillY: 0 };
const jet = { ...clear, color: '#c54227', contact: [0.41, 0, -0.1], contactColor: '#580817' };
const vortex = {
  coreRadius: 0.31,
  amplitude: 0.2,
  offset: 0,
  radius: 1,
  angularSpeed_rad_s: 21,
  meanLevel: 0,
  phase_rad: 0,
};
const mixing = { ...jet, vortex, agitation: 0.8 };
for (const [scenario, load] of [
  ['jet', jet],
  ['swirl', mixing],
] as const) {
  const times = [];
  let revisions = 0;
  for (let pass = 0; pass < 9; pass++) {
    const f = new LiquidAppearanceField();
    f.advance(0, clear);
    const start = performance.now();
    for (let i = 0; i < 180; i++) f.advance(0.1, load);
    const end = performance.now();
    if (pass >= 2) times.push(end - start);
    revisions = f.revision;
  }
  times.sort((a, b) => a - b);
  console.log({ scenario, simulatedSeconds: 18, median_ms: times[3], revisions });
}
