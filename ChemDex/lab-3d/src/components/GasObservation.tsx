import React from 'react';
import { Wind } from 'lucide-react';
import { identifySpecies, sameMolecularFormula } from '../science/speciesIdentity';
import type { VesselState } from '../types/chemistry';
import { ChemicalFormula } from './ChemicalEquationView';
import { freeGasMoles, isFreeHeadspaceGas } from '../engine/headspacePressure';

const positive = (x?: number) => (x && Number.isFinite(x) && x > 0 ? x : 0);

/** Gas crossing the sample boundary may be collected downstream. Water has
 * its own thermal ledger and cannot also count as reaction exhaust here. */
export function gasReadings(
  v: Pick<
    VesselState,
    'escapedGas_g' | 'gasFlux' | 'evaporated_ml' | 'thermalVaporEnthalpy_J' | 'thermalVaporSensibleEnthalpy_J'
  >,
) {
  const masses = new Map<string, number>();
  for (const [name, g] of Object.entries(v.escapedGas_g ?? {})) {
    const key = identifySpecies(name).formula;
    masses.set(key, (masses.get(key) ?? 0) + positive(g));
  }
  const generated = v.gasFlux?.generated_mol_s ?? {};
  const escaped = v.gasFlux?.escaped_mol_s ?? {};
  const gases = [...new Set([...masses.keys(), ...Object.keys(generated), ...Object.keys(escaped)])]
    .filter((f) => !sameMolecularFormula(f, 'H2O'))
    .map((formula) => ({
      formula,
      mass: masses.get(formula) ?? 0,
      source: positive(generated[formula]) * 1000,
      out: positive(escaped[formula]) * 1000,
    }))
    .filter((row) => row.mass > 0 || row.source > 0 || row.out > 0);
  const water = positive(v.evaporated_ml);
  const latent =
    water > 0 && Number.isFinite(v.thermalVaporSensibleEnthalpy_J)
      ? positive((v.thermalVaporEnthalpy_J ?? 0) - v.thermalVaporSensibleEnthalpy_J!) / 1000
      : 0;
  return { gases, water, latent };
}

export function CollectedSample({ vessel, en }: { vessel: VesselState; en: boolean }) {
  const space = vessel.sealedHeadspace;
  if (!vessel.gasCollector || !space || !vessel.isSealed) return null;
  const mol = freeGasMoles(vessel);
  const fraction = mol / (mol + space.background_mol || 1);
  return (
    <section
      data-testid="collected-sample"
      className="rounded-xl border border-cyan-200 bg-cyan-50 p-3 space-y-2 text-xs text-cyan-950 tabular-nums"
    >
      <div className="flex justify-between gap-1 font-semibold">
        <span>{en ? 'Collected gas' : 'Khí đã thu'}</span>
        <span>{(fraction * space.referenceHeadspace_ml).toFixed(2)} mL</span>
      </div>
      <div className="h-1.5 rounded-full bg-cyan-100 overflow-hidden">
        <div className="bg-cyan-600 h-full" style={{ width: fraction * 100 + '%' }} />
      </div>
      {vessel.contents.filter(isFreeHeadspaceGas).map((c, i) => (
        <div key={i} className="flex items-center justify-between">
          <ChemicalFormula formula={c.formula} />
          <span>
            {(c.moles * 1000).toFixed(3)} mmol · {(c.mass_g * 1000).toFixed(2)} mg
          </span>
        </div>
      ))}
      <p className="text-[11px] leading-normal">
        {en
          ? 'Ideal displacement in a virtual chamber. Opening releases the sample.'
          : 'Buồng ảo mô phỏng đẩy khí nền lý tưởng. Mở nút sẽ giải phóng mẫu.'}
      </p>
    </section>
  );
}

export function GasObservation({ vessel, en }: { vessel: VesselState; en: boolean }) {
  const { gases, water, latent } = gasReadings(vessel);
  if (!gases.length && water < 0.001) return null;
  const t = (vi: string, english: string) => (en ? english : vi);
  const fmt = (x: number, n = 3) => {
    const value = x > 0 && x < 10 ** -n ? '<' + (10 ** -n).toFixed(n) : x.toFixed(n);
    return en ? value : value.replace('.', ',');
  };
  return (
    <section
      data-testid="gas-observation"
      className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5 text-[11px] text-slate-700 tabular-nums"
    >
      <h3 className="flex items-center gap-1.5 font-bold text-slate-800 text-xs">
        <Wind size={14} className="text-blue-700" />
        {t('Khí và hơi nước', 'Gas and water vapor')}
      </h3>
      {gases.map((row) => (
        <div key={row.formula} className="space-y-1.5">
          <div className="flex items-center justify-between gap-1 flex-wrap">
            <ChemicalFormula formula={row.formula} />
            <span>
              {t('Đã thoát khỏi mẫu', 'Left sample')} <strong>{fmt(row.mass, 5)} g</strong>
            </span>
          </div>
          <div className="grid grid-cols-2 rounded-lg bg-sky-50 p-2 gap-1 text-sky-900">
            <span>
              {t('Sinh ra', 'Generated')}
              <br />
              <strong>{fmt(row.source)}</strong> mmol/s
            </span>
            <span>
              {t('Thoát ra', 'Outflow')}
              <br />
              <strong>{fmt(row.out)}</strong> mmol/s
            </span>
          </div>
        </div>
      ))}
      {water >= 0.001 && (
        <div className="space-y-1">
          <div className="flex justify-between gap-1 flex-wrap">
            <span>{t('Nước đã hóa hơi', 'Water vaporized')}</span>
            <strong>≈ {fmt(water)} g</strong>
          </div>
          {latent > 0 && (
            <div className="flex justify-between gap-1 flex-wrap">
              <span>{t('Nhiệt hóa hơi đã dùng', 'Latent heat used')}</span>
              <strong>{fmt(latent)} kJ</strong>
            </div>
          )}
        </div>
      )}
      <p className="leading-relaxed text-slate-600">
        {t(
          'Khối lượng và nhiệt cộng dồn theo bình, kể cả phần thu lại được. Lưu lượng tính ở bước mô phỏng gần nhất.',
          'Mass and heat accumulate per vessel, including recovered material. Rates reflect the last simulation step.',
        )}
      </p>
    </section>
  );
}
