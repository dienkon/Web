import { useAppStore } from '../store/useAppStore';
import type { VesselState } from '../types/chemistry';

// Count aluminum atoms, including the two in each sulfate formula unit.
// This is the actual bulk inventory, not the predicted reaction endpoint.
export function gelReading(vessel?: VesselState) {
  if (!vessel) return '';
  let solid = 0, dissolved = 0, mass = 0;
  for (const row of vessel.contents) {
    if (row.location && row.location !== 'bulk') continue;
    if (row.phase === 's' && row.formula === 'Al(OH)3') {
      solid += row.moles;
      mass += row.mass_g;
    } else if (row.phase === 'aq') {
      if (row.formula === 'Al2(SO4)3') dissolved += 2 * row.moles;
      if (row.formula === 'AlCl3' || row.formula === 'Na[Al(OH)4]') dissolved += row.moles;
    }
  }
  const total = solid + dissolved;
  return total > 1e-12 ? [Math.round(1000 * solid / total), Number((mass * 1000).toPrecision(4))].join('|') : '';
}

export function AluminumGelMeter() {
  const reading = useAppStore(s => gelReading(s.selectedVesselId ? s.vessels[s.selectedVesselId] : undefined));
  const vi = useAppStore(s => s.language === 'vi');
  if (!reading) return null;
  const [tenths, mg] = reading.split('|').map(Number);
  const format = (n: number) => n.toLocaleString(vi ? 'vi-VN' : 'en', { maximumSignificantDigits: 4 });
  return (
    <section data-testid="aluminum-gel" className="space-y-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
      <div className="flex flex-wrap justify-between gap-1 font-semibold">
        <span>{vi ? 'Keo Al(OH)₃ trong bình' : 'Al(OH)₃ gel in vessel'}</span>
        <span className="tabular-nums">{format(mg)} mg</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-sky-200" role="meter" aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={tenths / 10} aria-label={vi ? 'Phần trăm nhôm trong kết tủa' : 'Aluminum in precipitate (%)'}>
        <div className="h-full rounded-full bg-sky-700" style={{ width: tenths / 10 + '%' }} />
      </div>
      <div className="flex flex-wrap justify-between gap-1 text-[11px] tabular-nums">
        <span>{vi ? 'Al trong keo' : 'Al in gel'} · {format(tenths / 10)}%</span>
        <span>{vi ? 'Al hòa tan' : 'Dissolved Al'} · {format((1000 - tenths) / 10)}%</span>
      </div>
    </section>
  );
}
