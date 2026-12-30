import { resolveBurnerChemicalReaction } from '../src/engine/burnerFlameReactions';
import { freePrecipitateCohorts } from '../src/science/freePrecipitateCohorts';
import { getVesselVisualChannels, updateVesselVisualChannels } from '../src/vfx/visualChannels';
import { it, expect } from 'vitest';
import { AUTO_EXPERIMENTS } from '../src/vfx/autoplay/AutoExperiment';
import { CHEMICAL_DATABASE as db } from '../src/data/chemicals';
import { matchesReagent } from '../src/science/speciesIdentity';
import { useAppStore } from '../src/store/useAppStore';
import { writeFileSync } from 'node:fs';
const g = useAppStore.getState,
  id = 'beaker_1',
  v = () => g().vessels[id];
// Exercise the actual workbench store. Never prepare an automatic specimen.
// Thermal cases set the sample thermometer directly; this is not a heater/UI test.
it('matches every automatic experiment against finite manual shelf doses', async () => {
  const original = g();
  try {
    const list = [];
    for (const { id: key, program: p } of AUTO_EXPERIMENTS) {
      g().resetWorkbench();
      g().setSimulationPaused(false);
      const c = p.chemistry,
        inputs = c.species
          .map((s) => ({ ...s }))
          .filter((s) => s.role !== 'product' && !/^In_|^HIn_/.test(s.formula));
      if (key.endsWith('_dissolution'))
        inputs.unshift({ formula: 'H2O', role: 'spectator', coeff: 1, phase: 'l' });
      if (key === 'sucrose_hydrolysis' || key === 'starch_hydrolysis')
        inputs.push({ formula: 'HCl', role: 'spectator', coeff: 1, phase: 'aq' });
      if (key === 'ethyl_acetate_synthesis')
        inputs.push({ formula: 'H2SO4', role: 'catalyst', coeff: 1, phase: 'aq' });
      inputs.sort((a, b) => Number(a.phase === 'g') - Number(b.phase === 'g'));
      if (['ethene_water', 'ethene_hydrogen', 'ethanol_dehydration'].includes(key))
        inputs.unshift({
          formula: key === 'ethene_water' ? 'H3PO4' : key === 'ethene_hydrogen' ? 'Ni' : 'H2SO4 (conc)',
          phase: key === 'ethene_hydrogen' ? 's' : 'aq',
          role: 'catalyst',
          coeff: 1,
        });
      if (['cu_hno3_dil', 'cu_hno3_dilute', 'fe_hno3_dil'].includes(key))
        for (const s of inputs) if (s.formula === 'HNO3') s.formula = 'HNO3 (dil)';
      if (key === 'h2so4_dilution') inputs.reverse();
      if (key === 'golden_rain') inputs.unshift({ formula: 'H2O', role: 'spectator', coeff: 1, phase: 'l' });
      if (key === 'glucose_complex_alkaline')
        inputs.splice(
          0,
          1,
          { formula: 'C6H12O6', phase: 'aq', role: 'reactant', coeff: 1 },
          { formula: 'Cu(OH)2', phase: 's', role: 'reactant', coeff: 1 },
        );
      if (key === 'fe_cl2_burn') inputs[0] = { ...inputs[0], formula: 'Fe (wire)' };
      const activate =
        c.conditions?.activation === 'ignition' ||
        key.endsWith('_combustion') ||
        [
          'na_cl2_synthesis',
          'glucose_fermentation',
          'ethene_water',
          'ethene_hydrogen',
          'ethanol_dehydration',
          'ethanol_cuo',
          'caco3_heat',
        ].includes(key);
      const stocks = inputs.map((s) =>
        db.find(
          (d) =>
            (s.formula !== 'Fe (wire)' || d.formula === s.formula) &&
            matchesReagent(d.formula, s.formula === 'C3H8O3' ? 'C3H5(OH)3' : s.formula) &&
            (s.formula !== 'C2H5OH' || s.phase === 'aq' || d.formula === 'C2H5OH (l)') &&
            (s.formula !== 'H2SO4' ||
              !['cu_conc_h2so4', 'kcl_conc_h2so4', 'h2so4_dilution', 'water_into_h2so4'].includes(key) ||
              d.formula.includes('conc')) &&
            d.type === (s.phase === 'g' ? 'gas' : s.phase === 's' ? 'solid' : 'liquid') &&
            (s.phase !== 'aq' || !!d.defaultConcentration),
        ),
      );
      const missing = inputs.filter((_, i) => !stocks[i]).map((s) => s.formula + ':' + s.phase);
      const seen = new Set<string>(),
        products = new Set<string>();
      let error = '';
      let light = false,
        gasPort = false;
      const has = (f: string, phase: string) =>
        v().contents.some((r) => r.moles > 1e-10 && r.formula === f && r.phase === phase);
      function check() {
        const k = g().activeKinetics[id];
        if (k) seen.add(k.reactionId);
        if (k?.reactionId === 'luminol_chemiluminescence' && k.progress > 0 && k.progress < 1) light = true;
        if (v().lastReactionId) seen.add(v().lastReactionId!);
        for (const s of c.species)
          if (
            s.role === 'product' &&
            v().contents.some(
              (r) => r.moles > 1e-10 && matchesReagent(r.formula, s.formula) && r.phase === s.phase,
            )
          )
            products.add(s.formula);
      }
      function tick(n: number) {
        for (let i = 0; i < n; i++) {
          g().tickSimulation(0.2);
          check();
          if (i > 2 && !g().activeKinetics[id]) break;
        }
      }
      if (key.startsWith('flame_') && stocks[0])
        seen.add(resolveBurnerChemicalReaction(stocks[0].formula, true).flameTestElement || '');
      else if (!missing.length)
        try {
          for (const d of stocks) {
            if (!d) continue;
            if (
              d.type === 'gas' &&
              (inputs.filter((s) => s.phase === 'g').length > 1 ||
                c.conditions?.activation === 'ignition' ||
                [
                  'ethene_water',
                  'ethene_hydrogen',
                  'ethanol_combustion',
                  'na_cl2_synthesis',
                  'white_p4_autoignite',
                ].includes(key))
            ) {
              gasPort = true;
              if (!v().isSealed) g().sealVessel(id);
              error = g().operateBench(id, { kind: 'gas', formula: d.formula, volume_ml: 5 }) || error;
            } else
              await g().mixSubstances(
                id,
                d.formula,
                d.type === 'solid'
                  ? d.formula === 'Cu(OH)2'
                    ? 0.025
                    : 0.05
                  : d.type === 'gas'
                    ? 10
                    : key === 'golden_rain'
                      ? d.formula === 'H2O'
                        ? 60
                        : 2
                      : key === 'al2so43_naoh' && d.formula === 'NaOH'
                        ? 2
                        : 5,
              );
            if (g().mixError) error = g().mixError!;
            check();
            tick(75);
          }
          if (key === 'golden_rain') {
            const solid = () =>
              v()
                .contents.filter((r) => r.formula === 'PbI2' && r.phase === 's')
                .reduce((n, r) => n + r.mass_g, 0);
            const initial = solid();
            g().setVesselState(id, { temperature_c: 95 });
            for (let i = 0; i < 35; i++) g().tickSimulation(0.2);
            const hot = solid();
            g().setVesselState(id, { temperature_c: 22 });
            for (let i = 0; i < 80; i++) g().tickSimulation(0.2);
            if (!(initial > hot && solid() > hot)) error = 'golden rain ' + [initial, hot, solid()].join(' ');
          }
          if (key === 'glucose_fermentation') g().setVesselState(id, { temperature_c: 33 });
          if (activate) {
            error =
              g().operateBench(id, {
                kind: 'activate',
                id: key,
                temperature_c: c.conditions?.minTemp_c,
                pressure_bar: key === 'ethene_water' ? 65 : undefined,
              }) || error;
            check();
            tick(30);
          } else if (c.conditions?.minTemp_c) {
            g().setVesselState(id, { temperature_c: c.conditions.minTemp_c + 8 });
            tick(25);
          }
        } catch (e) {
          error = String(e);
        }

      const colors: Record<string, string> = {
        phenolphthalein_naoh: '#ec4899',
        methyl_orange_hcl: '#ef4444',
        bromothymol_blue_base: '#1d4ed8',
        i2_starch: '#0f172a',
        iodine_clock: '#0f172a',
      };
      const alternatives: Record<string, [string, string]> = {
        nh4cl_naoh: ['NH3', 'NH3'],
        fecl3_3kscn: ['Fe(SCN)3', '[Fe(SCN)]Cl2'],
        glycerol_cuoh2: ['Cu(C3H7O3)2', '(C3H7O3)2Cu'],
        glucose_cuoh2_cold: ['Cu(C6H11O6)2', '(C6H11O6)2Cu'],
      };
      const alternative = alternatives[key];
      if (alternative && !has(alternative[1], 'aq')) error = 'missing ' + alternative[1];
      const escaped = Object.keys(v().escapedGas_g ?? {}).filter((f) => v().escapedGas_g![f] > 1e-12);
      const absent = c.species.filter(
        (s) =>
          s.role === 'product' &&
          s.formula !== 'H2O' &&
          s.formula !== alternative?.[0] &&
          !products.has(s.formula) &&
          !(s.phase === 'g' && escaped.includes(s.formula)),
      );
      if (colors[key]) {
        if (v().liquidColor !== colors[key]) error = 'indicator color';
        if (key === 'iodine_clock' && !has('I2', 'aq')) error = 'missing iodine';
      } else if (key.startsWith('flame_')) {
        if (![...seen].some((s) => s && 'flame_' + s.toLowerCase() === key)) error = 'wrong flame';
      } else if (key === 'luminol_chemiluminescence') {
        if (!light || g().activeKinetics[id]) error = 'cold light';
      } else if (!seen.size || absent.length)
        error = error || 'missing ' + absent.map((s) => s.formula).join(',');
      if (key === 'h2_o2_pop_test' && !products.has('H2O')) error = 'missing water vapor';
      if (g().activeKinetics[id]?.unmetConditions?.length) error = 'stalled';
      const observed =
        colors[key] ??
        (key.startsWith('flame_')
          ? 'Ngọn lửa ' + [...seen][0]
          : light
            ? 'Ánh sáng xanh, tắt dần'
            : key === 'golden_rain'
              ? 'PbI₂ tan khi nóng, kết tinh khi nguội'
              : [
                  ...new Set([
                    ...products,
                    ...escaped.filter((f) => c.species.some((s) => s.formula === f && s.role === 'product')),
                    ...(alternative ? [alternative[1] + ' (aq)'] : []),
                  ]),
                ].join(' + '));
      list.push({
        key,
        title: AUTO_EXPERIMENTS.find((x) => x.id === key)!.title,
        gasPort,
        activated: activate,
        temp: c.conditions?.minTemp_c,
        stocks: stocks.map((d) => d?.formula),
        missing,
        seen: [...seen],
        observed,
        error,
      });
    }
    if (process.env.BENCH_AUDIT === '1') writeFileSync('../.cache/manual-results.json', JSON.stringify(list));
    expect(list.length).toBe(AUTO_EXPERIMENTS.length);
    expect(list.filter((row) => row.missing.length || row.error)).toEqual([]);
  } finally {
    useAppStore.setState(original, true);
  }
}, 600000);
it('keeps gas finite and requires explicit ignition in the virtual chamber', () => {
  const original = g();
  try {
    g().resetWorkbench();
    const gas = (formula: string, volume_ml = 5) => g().operateBench(id, { kind: 'gas', formula, volume_ml });
    const ignite = () => g().operateBench(id, { kind: 'activate', id: 'methane_combustion' });
    expect(gas('O2')).toBeTruthy();
    g().sealVessel(id);
    expect(gas('O2')).toBeNull();
    const mass = v().mass_g;
    expect(gas('O2', 200)).toBeTruthy();
    expect(gas('NaOH')).toBeTruthy();
    expect(v().mass_g).toBe(mass);
    expect(ignite()).toBeTruthy();
    expect(gas('CH4')).toBeNull();
    expect(g().activeKinetics[id]).toBeFalsy();
    expect(ignite()).toBeNull();
    expect(gas('CH4')).toBeTruthy();
    expect(g().activeKinetics[id]?.reactionId).toBe('methane_combustion');
  } finally {
    useAppStore.setState(original, true);
  }
});
it('does not turn anhydrous ethanol into ethene without acid and a virtual heat source', async () => {
  const original = g();
  try {
    g().resetWorkbench();
    g().setSimulationPaused(false);
    await g().mixSubstances(id, 'C2H5OH (l)', 2);
    const activate = (temperature_c: number) =>
      g().operateBench(id, { kind: 'activate', id: 'ethanol_dehydration', temperature_c });
    expect(activate(170)).toBeTruthy();
    expect(g().activeKinetics[id]).toBeFalsy();
    await g().mixSubstances(id, 'H2SO4 (conc)', 2);
    expect(activate(25)).toBeTruthy();
    expect(activate(170)).toBeNull();
  } finally {
    useAppStore.setState(original, true);
  }
});

it('clears the mirror and hot glow before reusing the same glass', () => {
  const original = g();
  try {
    updateVesselVisualChannels(id, { wallMirrorReflectivity: 0.91, blackbodyGlow: 0.7 });
    g().resetWorkbench();
    expect(getVesselVisualChannels(id).wallMirrorReflectivity).toBe(0);
    expect(getVesselVisualChannels(id).blackbodyGlow).toBe(0);
  } finally {
    useAppStore.setState(original, true);
  }
});

it('does not draw a second suspended cloud over a connected garden', () => {
  const row = {
    formula: 'CuSiO3',
    mass_g: 0.14,
    moles: 0.001,
    phase: 's' as const,
    solidOrigin: 'precipitate' as const,
  };
  const sample = { ...v(), contents: [row] };
  expect(freePrecipitateCohorts({ ...sample, lastReactionId: 'chemical_garden_cuso4' })).toEqual([]);
  expect(freePrecipitateCohorts(sample)[0]?.mass_g).toBe(0.14);
  expect(row.mass_g).toBe(0.14);
});

it('shows an instantaneous gas dose without creating more gas on later ticks', async () => {
  const original = g();
  try {
    g().resetWorkbench();
    g().setSimulationPaused(false);
    await g().mixSubstances(id, 'CaCO3', 0.08);
    await g().mixSubstances(id, 'HCl (dil)', 25);
    const amount = g().activeKinetics[id]?.contactGas_mol;
    expect(amount).toBeGreaterThan(0);
    g().tickSimulation(0.1);
    const escaped = v().escapedGas_g?.CO2;
    expect(escaped).toBeGreaterThan(0);
    for (let n = 0; n < 80; n++) g().tickSimulation(0.1);
    expect(v().escapedGas_g?.CO2).toBeCloseTo(escaped!, 8);
    expect(g().activeKinetics[id]?.contactGas_mol).toBeUndefined();
  } finally {
    useAppStore.setState(original, true);
  }
});

it('uses the available bromine for an open dose independently of frame time', async () => {
  const original = g();
  try {
    for (const dt of [0.016, 0.2]) {
      g().resetWorkbench();
      g().setSimulationPaused(false);
      await g().mixSubstances(id, 'Br2', 5);
      await g().mixSubstances(id, 'C2H4', 10);
      g().tickSimulation(dt);
      const product = () => v().contents.find((c) => c.formula === 'C2H4Br2')?.moles;
      expect(product()).toBeCloseTo(0.00025, 7);
      g().tickSimulation(0.2);
      expect(product()).toBeCloseTo(0.00025, 7);
    }
  } finally {
    useAppStore.setState(original, true);
  }
});

it.each([
  ['glucose_fermentation', ['C6H12O6 (aq)'], 33],
  ['nh42cr2o7_volcano', ['(NH4)2Cr2O7'], 180],
  ['kclo3_decomp', ['KClO3', 'MnO2'], 180],
] as const)('allows %s through the temperature controls with a valid sample', async (key, stocks, temp) => {
  const original = g();
  try {
    g().resetWorkbench();
    g().setSimulationPaused(false);
    const activate = (temperature_c: number) =>
      g().operateBench(id, { kind: 'activate', id: key, temperature_c });
    expect(activate(temp)).toBeTruthy();
    for (const f of stocks) {
      await g().mixSubstances(id, f, f.endsWith('(aq)') ? 5 : 0.1);
      for (let i = 0; i < 15; i++) g().tickSimulation(0.2);
    }
    expect(activate(25)).toBeTruthy();
    expect(activate(temp + 10)).toBeTruthy();
    expect(activate(temp)).toBeNull();
    expect(g().activeKinetics[id]?.reactionId).toBe(key);
  } finally {
    useAppStore.setState(original, true);
  }
});
