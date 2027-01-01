import React, { useEffect, useState } from 'react';
import { Layers, Sun } from 'lucide-react';
import type { VesselState } from '../types/chemistry';
import { useAppStore } from '../store/useAppStore';
import { freePrecipitateCohorts } from '../science/freePrecipitateCohorts';
import { metalSurfaceAppearances } from '../science/metalSurfaceAppearance';
import { SimulationEngine } from '../simulation/core/SimulationEngine';
import { getPrecipitateProfile } from '../simulation/core/SimulationConfig';
import { ChemicalFormula } from './ChemicalEquationView';

type Cohorts = ReturnType<typeof freePrecipitateCohorts>;
type Deposit = ReturnType<typeof metalSurfaceAppearances>[number];
type Population = { representedMass_g: number; sedimentBed: { amount_g: number }; effectiveColor: string };

/** Do not report newly dosed or removed mass as a measurement from an older frame. */
export function solidDistribution(cohorts: Cohorts, systems?: ReadonlyMap<string, Population>) {
  return cohorts.map((c) => {
    const system = systems?.get(c.key);
    const current =
      system && Math.abs(system.representedMass_g - c.mass_g) <= Math.max(1e-10, c.mass_g * 1e-6);
    const profile = getPrecipitateProfile(c.formula, c.formation);
    const measured = current ? Math.min(c.mass_g, Math.max(0, system.sedimentBed.amount_g)) : null;
    const bed = measured !== null && c.mass_g - measured < c.mass_g * 1e-12 ? c.mass_g : measured;
    return {
      ...c,
      bed,
      suspended: bed === null ? null : c.mass_g - bed,
      photosensitive: (profile.photodarkeningRate ?? 0) > 0,
      color: current ? system.effectiveColor : profile.color,
    };
  });
}

const modes = ['shade', 'ambient', 'lamp'] as const;

export function SolidObservation({
  vessel,
  cohorts,
  deposits,
  en,
}: {
  vessel: VesselState;
  cohorts: Cohorts;
  deposits: Deposit[];
  en: boolean;
}) {
  const id = vessel.id,
    monitor = cohorts.length > 0 && vessel.volume_ml > 0.05;
  const scale = vessel.settlingPreview === true ? 60 : vessel.settlingPreview || 1;
  // The transport engine can keep settling while the chemistry snapshot is idle.
  // Poll just the displayed sample at four readings/second, independently of FPS.
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!monitor) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !useAppStore.getState().isSimulationPaused) refresh((i) => i + 1);
    }, 250);
    return () => window.clearInterval(timer);
  }, [id, monitor]);
  const rows = solidDistribution(
    cohorts,
    monitor ? SimulationEngine.findManager(id)?.precipitationSystems : undefined,
  );
  const t = (vi: string, eng: string) => (en ? eng : vi);
  const mass = (g: number) => {
    const value = g > 0 && g < 0.00005 ? '<0.0001' : g.toFixed(4);
    return (en ? value : value.replace('.', ',')) + ' g';
  };
  return (
    <section
      data-testid="solid-observation"
      className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5 text-[11px] text-slate-700"
    >
      <h3 className="flex items-center gap-1.5 font-bold text-slate-800 text-xs">
        <Layers size={14} className="text-teal-700" />
        {t('Theo dõi chất rắn', 'Solid products')}
      </h3>
      {deposits.map((d) => (
        <div
          key={d.substrate + '/' + d.product}
          className="flex flex-wrap justify-between gap-1 items-center"
        >
          <span className="flex items-center gap-1">
            <span
              className="size-3 rounded-full border border-black/15"
              style={{ backgroundColor: d.color }}
            />
            <ChemicalFormula formula={d.product} />
            {t('bám trên', 'on')}
            <ChemicalFormula formula={d.substrate} />
          </span>
          <strong className="tabular-nums">{mass(d.attachedMass_g)}</strong>
        </div>
      ))}
      {rows.map((r) => (
        <div key={r.key} className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <span
              data-testid="solid-color"
              className="size-3 rounded-full border border-black/15"
              style={{ backgroundColor: r.color }}
            />
            <ChemicalFormula formula={r.formula} className="text-xs" />
            <strong className="ml-auto tabular-nums">{mass(r.mass_g)}</strong>
          </div>
          {r.bed !== null && r.suspended !== null && (
            <>
              <div className="flex h-1.5 rounded-full overflow-hidden bg-indigo-500" aria-hidden="true">
                <div className="h-full bg-teal-500" style={{ width: (r.suspended / r.mass_g) * 100 + '%' }} />
              </div>
              <div className="flex justify-between gap-1 tabular-nums">
                <span className="text-teal-800">
                  {t('Lơ lửng', 'Suspended')}
                  <br />
                  {mass(r.suspended)}
                </span>
                <span className="text-indigo-800 text-right">
                  {t('Đã lắng', 'Settled')}
                  <br />
                  {mass(r.bed)}
                </span>
              </div>
            </>
          )}
        </div>
      ))}
      {monitor && (
        <div className="border-t border-slate-200 pt-2 space-y-1.5">
          <div className="font-semibold">{t('Tốc độ lắng', 'Settling speed')}</div>
          <div
            className="grid grid-cols-3 gap-1"
            role="group"
            aria-label={t('Tốc độ lắng', 'Settling speed')}
          >
            {([1, 60, 3600] as const).map((factor) => (
              <button
                key={factor}
                type="button"
                data-testid={'solid-settle-' + factor}
                aria-pressed={scale === factor}
                className="rounded-lg py-2 px-1 bg-slate-100 text-slate-700 aria-pressed:bg-teal-700 aria-pressed:text-white font-semibold"
                onClick={() =>
                  useAppStore
                    .getState()
                    .setVesselState(id, { settlingPreview: factor === 3600 ? 3600 : factor === 60 })
                }
              >
                ×{factor}
              </button>
            ))}
          </div>
          <p className="leading-relaxed text-slate-600">
            {t(
              'Chỉ tua quá trình lắng khi để yên và ngừng đun. Tốc độ phản ứng giữ nguyên.',
              'Settling speeds up only when still and unheated. Reaction speed stays the same.',
            )}
          </p>
        </div>
      )}
      {rows.some((r) => r.photosensitive) && (
        <div className="border-t border-slate-200 pt-2 space-y-1.5">
          <div className="font-semibold flex items-center gap-1">
            <Sun size={13} />
            {t('Ánh sáng trên mẫu', 'Sample lighting')}
          </div>
          <div
            className="grid grid-cols-3 gap-1"
            role="group"
            aria-label={t('Ánh sáng trên mẫu', 'Sample lighting')}
          >
            {modes.map((mode, i) => (
              <button
                key={mode}
                type="button"
                data-testid={'solid-light-' + mode}
                className="rounded-lg py-2 px-1 bg-slate-100 text-slate-700 aria-pressed:bg-teal-700 aria-pressed:text-white font-semibold"
                aria-pressed={(vessel.precipitateLight ?? 'ambient') === mode}
                onClick={() => useAppStore.getState().setVesselState(id, { precipitateLight: mode })}
              >
                {(en ? ['Shade', 'Room', 'Lamp'] : ['Che tối', 'Trong phòng', 'Chiếu sáng'])[i]}
              </button>
            ))}
          </div>
          <p className="leading-relaxed text-slate-600">
            {t(
              'Màu sẫm dần khi chiếu sáng. Che tối giữ màu hiện tại. Hiệu ứng chỉ minh họa sự đổi màu.',
              'Light gradually darkens the sample. Shade preserves its current color. This is a visual model only.',
            )}
          </p>
        </div>
      )}
    </section>
  );
}
