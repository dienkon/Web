import React from 'react';
import { createRoot } from 'react-dom/client';
import { AutoExperiment, AUTO_EXPERIMENTS } from '../src/vfx/autoplay/AutoExperiment';
import { AutoExperimentScene } from '../src/vfx/autoplay/AutoExperimentScene';
import type { MovieCapture } from '../src/vfx/autoplay/AutoMovie';

document.body.innerHTML =
  '<div id="app"></div><style>body{margin:0}#app,#app>div{width:460px;height:330px}</style>';
const root = createRoot(document.querySelector('#app')!);
export const catalog = AUTO_EXPERIMENTS.map(({ id, title, category, program: p }) => ({
  id,
  title,
  category,
  eq: p.chemistry.equation,
  obs: p.explain.observation_vi,
  after: p.visual.after,
}));
export function run(id: string) {
  return new Promise((resolve, reject) => {
    const e = new AutoExperiment(id);
    const data: unknown[] = [];
    let frames = 0,
      stage = 0,
      iterations = 0;
    const capture: MovieCapture = {
      ready: false,
      fail: reject,
      advance() {
        if (frames > 0) return;
        const target = () => {
          if (e.phase === 'error')
            throw Error(
              [
                e.error,
                e.progress,
                e.sample.temperature_c,
                e.renderKinetics?.unmetConditions,
                e.sample.volume_ml,
                e.sample.stockMotion?.grains.length,
              ].join(' '),
            );
          if (e.phase === 'complete') return true;
          if (stage === 0)
            return e.donors.length
              ? e.donorIndex >= e.donors.length - 1 &&
                  ((e.phase === 'dose' && (e.phaseTime > 1.8 || e.donors[e.donorIndex].fraction > 0.25)) ||
                    e.phase === 'return' ||
                    e.phase === 'condition')
              : e.phase === 'prepare' && e.phaseTime > 1;
          if (stage === 1)
            return (
              (e.phase === 'react' && (e.progress >= 0.32 || e.phaseTime > 4)) ||
              ['cool', 'settle', 'observe'].includes(e.phase)
            );
          if (stage === 2)
            return (
              e.phase === 'observe' ||
              (e.phase === 'settle' && e.phaseTime > 4) ||
              (e.phase === 'cool' && e.sample.temperature_c < 45)
            );
          return e.phase === 'observe' && e.phaseTime > 6;
        };
        const start = performance.now();
        while (!target() && performance.now() - start < 250) {
          if (++iterations > 24000) throw Error('Timeout ' + e.phase);
          e.tick(0.1);
        }
        if (target()) frames = 1;
      },
      frame(canvas) {
        if (frames === 0) {
          capture.ready = true;
          return;
        }
        if (frames++ < 8) {
          capture.ready = true;
          return;
        }
        data.push({
          phase: e.phase,
          t: e.elapsed,
          p: e.progress,
          v: e.sample.volume_ml,
          solid: e.sample.precipitateAmount_g,
          color: e.sample.precipitateColor,
          species: [...e.physics.precipitationSystems.keys()],
          bed: e.physics.sedimentBed.amount_g,
          f: e.settledFraction,
          cloud: e.physics.cloudiness,
          contents: e.sample.contents.map((c) => [c.formula, c.phase, c.mass_g]),
          image: canvas.toDataURL('image/jpeg', 0.91).split(',')[1],
        });
        frames = 0;
        if (++stage === 3) {
          e.stocks.dispose();
          resolve(data);
        } else capture.ready = true;
      },
    };
    root.render(<AutoExperimentScene experiment={e} capture={capture} runKey={id} />);
  });
}
