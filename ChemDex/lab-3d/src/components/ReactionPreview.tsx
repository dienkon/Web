import { useState } from 'react';
import type { ReactionEntry } from '../../../shared/chemistry/reaction-catalog.mjs';
import { SHARED_PRECIPITATE_PROFILES } from '../../../shared/chemistry/lab-species-visuals.mjs';
import { precipitates } from '../../../shared/chemistry/precipitates.mjs';
import './reaction-preview.css';

export function ReactionPreview({ entry }: { entry: ReactionEntry }) {
  const [take, replay] = useState(0);
  const { solids, gases } = entry.effects;
  const solid = entry.family === 'precipitation' && solids.length === 1
    ? precipitates.find(p => p.formula === solids[0]) : undefined;
  const profile = solid ? SHARED_PRECIPITATE_PROFILES[solid.formula] : undefined;
  const bubbles = entry.reactants.some(p => p.phase === 'aq') &&
    ['metal_acid', 'carbonate_acid', 'catalytic_decomposition'].includes(entry.family) &&
    gases.length === 1 && ['CO2', 'H2', 'O2'].includes(gases[0]);
  if (!solid && !bubbles) return null;

  return <figure className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-900 p-3 text-slate-100">
    <div key={take} aria-hidden className="rx-vessel" data-morphology={profile?.morphology}>
      {solid && <div className="rx-sediment" style={{background:profile?.colorHex}}/>}
      {Array.from({length: solid ? 32 : 14}, (_, i) => {
        const size = 2 + i*7 % (solid ? 4 : 6);
        const start = solid ? 25 + i*13 % 44 : 5 + i*7 % 32;
        return <i key={i} className={solid ? 'rx-floc' : 'rx-bubble'} style={{
          left: (6 + i*37 % 85)+'%', width:size, height:size,
          bottom: start+'%',
          '--travel': (start - (solid ? 5 : 79)) * 0.94 + 'px',
          '--drift': ((i % 7) - 3) * 1.4 + 'px',
          animationDuration: ((solid ? 2200 : 1050) + i*83 % 550)+'ms',
          background:profile?.colorHex, animationDelay:(i*137 % 1300)+'ms',
        } as React.CSSProperties}/>;
      })}
    </div>
    <figcaption className="min-w-32 flex-1 space-y-1">
      <strong>{solid ? `${solid.formula} · kết tủa ${solid.color}` : `${gases[0]} · bọt khí`}</strong>
      <p className="text-xs text-slate-300">Minh họa khi đủ điều kiện. Tốc độ và lượng chất chỉ mang tính mô phỏng.</p>
      <button type="button" className="py-1 font-semibold text-cyan-200 underline motion-reduce:hidden"
        onClick={()=>replay(n=>n+1)}>Xem lại hiện tượng</button>
    </figcaption>
  </figure>;
}
