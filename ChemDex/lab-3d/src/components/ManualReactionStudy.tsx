import React, { useState } from 'react';
import { ChevronDown, Focus, Pipette } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { INDIGO, IRON_COMPLEX, trafficState } from '../science/indicatorExperiments';
import { HOT_PLATE_RECEIVERS, onHotPlate, STUDY_PLATE_TARGET } from '../engine/hotPlateEnergy';
import { bulkMoles } from '../science/benchObservation';
import type { VesselState } from '../types/chemistry';

const series = {
  traffic: 'Indigo carmine',
  iron: 'Fe³⁺ · SCN⁻',
  pink: 'Phenolphthalein',
  litmus: 'Litmus',
  orange: 'Methyl orange',
  btb: 'Bromothymol blue',
  agcl: 'AgCl · NH₃',
  fluoride: 'Ag⁺ · F⁻',
  glucose: 'Glucose · Cu(II)',
  agbr: 'AgBr · NH₃',
  agi: 'AgI · NH₃',
  fe: 'Fe · CuSO₄',
  cu: 'Cu · AgNO₃',
  hydrate: 'CuSO₄·5H₂O',
};
type Study = keyof typeof series;
type Dose = { key: string; amount: number; label: string; unit: 'g' | 'mL' | '°C' | 'action' };
const liquid = (key: string, amount: number, label: string): Dose => ({ key, amount, label, unit: 'mL' });
const halides = {
  agcl: ['KCl', 'AgCl', 1, 'KCl'],
  agbr: ['KBr', 'AgBr', 2, 'KBr'],
  agi: ['KI', 'AgI', 2, 'KI'],
} as const;
const hydrate = 'CuSO4·5H2O';
const complex = '[Ag(NH3)2]Cl';

function guide(v: VesselState, study: Study, en: boolean) {
  const t = (vi: string, eng: string) => (en ? eng : vi);
  const solid = (name: string) => bulkMoles(v, name, 's');
  const aq = (name: string) => bulkMoles(v, name, 'aq');
  const incompatible = (allowed: string[]) =>
    v.contents.some((c) => c.moles > 1e-8 && (!c.location || c.location === 'bulk') && !allowed.includes(c.formula));
  const other = t(
    'Bình đang chứa chất khác. Hãy chọn một bình sạch.',
    'Another substance is present. Choose a clean vessel.',
  );
  const doses: Dose[] = [];
  let note = '',
    label = '',
    value = 0,
    unit = 'mmol',
    blocked = false;
  if (study === 'traffic') {
    const mix = trafficState(v);
    const sugar = aq('C6H12O6 (aq)') + aq('C6H12O6');
    const base = aq('NaOH') + aq('KOH');
    blocked = incompatible(['H2O', 'C6H12O6 (aq)', 'C6H12O6', INDIGO, 'NaOH', 'KOH', 'NaCl', 'KCl']);
    if (!sugar) doses.push(liquid('C6H12O6 (aq)', 15, 'Glucose'));
    if (!base) doses.push(liquid('NaOH', 2, 'NaOH'));
    if (!aq(INDIGO)) doses.push(liquid(INDIGO, 1, 'Indigo carmine'));
    const ready = mix && mix.glucose_M > 0 && mix.base_M > 0.001;
    if (ready) doses.push({ key: 'stir', amount: 1, label: t('Khuấy bằng đũa', 'Stir with rod'), unit: 'action' });
    label = t('Màu quan sát', 'Observed colour');
    value = mix?.fraction ?? 0;
    unit = 'colour';
    note = ready
      ? t(
          'Để yên và quan sát màu xanh lục chuyển qua màu đỏ rồi màu vàng. Khuấy lại để đưa O₂ vào dung dịch.',
          'Let green change through red to yellow. Stir to introduce more oxygen.',
        )
      : t(
          'Dùng cốc mở. So sánh màu khi khuấy và khi để yên sau khi thêm đủ ba dung dịch.',
          'Use an open beaker. Compare stirring and resting after adding all three solutions.',
        );
  } else if (study === 'iron') {
    blocked = incompatible(['FeCl3', 'KSCN', 'H2O', IRON_COMPLEX, 'KCl']);
    const iron = aq('FeCl3') + aq(IRON_COMPLEX);
    const ligand = aq('KSCN') + aq(IRON_COMPLEX);
    if (v.volume_ml < 1) doses.push(liquid('H2O', 20, 'H₂O'));
    if (v.volume_ml >= 1) {
      doses.push(liquid('FeCl3', 0.5, 'FeCl₃'), liquid('KSCN', 0.5, 'KSCN'));
      if (iron && ligand) doses.push(liquid('H2O', 20, t('Pha loãng', 'Dilute')));
    }
    label = '[FeSCN]²⁺';
    value = v.volume_ml > 0 ? (1e6 * aq(IRON_COMPLEX)) / v.volume_ml : 0;
    unit = 'mmol/L';
    note =
      iron && ligand
        ? t(
            'Pha loãng mẫu đỏ, rồi thêm FeCl₃ hoặc KSCN. Nồng độ phức thay đổi thế nào?',
            'Dilute the red sample, then add FeCl₃ or KSCN. What happens to the complex concentration?',
          )
        : t(
            'Quan sát nơi hai dung dịch gặp nhau. Có chất rắn nào lắng xuống không?',
            'Watch where the solutions meet. Does any solid settle?',
          );
  } else if (study === 'pink' || study === 'litmus' || study === 'orange' || study === 'btb') {
    const indicator = { pink: 'Phenolphthalein', litmus: 'Litmus', orange: 'Methyl_Orange', btb: 'Bromothymol_Blue' }[
      study
    ];
    blocked = incompatible(['H2O', indicator, 'HCl', 'HCl (dil)', 'NaOH', 'NaCl']);
    if (v.volume_ml < 1) doses.push(liquid('H2O', 20, 'H₂O'));
    else {
      if (!aq(indicator)) doses.push(liquid(indicator, 0.1, series[study]));
      doses.push(
        liquid('HCl', 0.5, 'HCl'),
        liquid('NaOH', 0.5, 'NaOH'),
        liquid('HCl', 0.05, 'HCl'),
        liquid('NaOH', 0.05, 'NaOH'),
      );
    }
    label = t('pH của mẫu', 'Sample pH');
    value = v.ph;
    unit = '';
    note =
      study === 'pink'
        ? t(
            'Thêm chỉ thị rồi HCl. Nhỏ từng phần NaOH. So sánh vệt hồng tại điểm rơi với màu còn lại sau khi khuấy.',
            'Add the dye, then HCl. Add NaOH in portions. Compare the local pink plume with the colour after mixing.',
          )
        : t(
            'Thêm chỉ thị, thử HCl rồi thêm dần NaOH. Đối chiếu màu ở ba môi trường acid, trung tính và kiềm.',
            'Add the dye, then HCl and gradual portions of NaOH. Compare acidic, neutral and alkaline colours.',
          );
    if (v.volume_ml > 1 && aq(indicator))
      doses.push({ key: 'stir', amount: 1, label: t('Khuấy', 'Stir'), unit: 'action' });
  } else if (study === 'fe' || study === 'cu') {
    const iron = study === 'fe';
    const [salt, metal, deposit, product] = iron
      ? ['CuSO4', 'Fe (nail)', 'Cu', 'FeSO4']
      : ['AgNO3', 'Cu (turnings)', 'Ag', 'Cu(NO3)2'];
    blocked = incompatible(['H2O', salt, metal, deposit, product, iron ? 'Fe' : 'Cu']);
    label = deposit + ' (s)';
    value = 1000 * solid(deposit);
    if (!aq(salt) && value < 0.0001) doses.push(iron ? liquid(salt, 10, 'CuSO₄') : liquid(salt, 15, 'AgNO₃'));
    if (!solid(metal) && !solid(iron ? 'Fe' : 'Cu') && value < 0.0001)
      doses.push({
        key: metal,
        amount: iron ? 0.5 : 0.3,
        label: iron ? t('Đinh Fe', 'Fe nail') : t('Phoi Cu', 'Cu turnings'),
        unit: 'g',
      });
    note = iron
      ? t(
          'Quan sát lớp bám trên bề mặt đinh tiếp xúc với dung dịch. Màu xanh thay đổi thế nào?',
          'Inspect the coating on the submerged nail. How does the blue bath change?',
        )
      : t(
          'Quan sát mép phoi Cu. Tinh thể xuất hiện ở đâu trước khi thấy màu xanh nhạt?',
          'Watch the edges of the copper. Where do crystals appear before the solution turns pale blue?',
        );
  } else if (study === 'fluoride') {
    blocked = incompatible(['AgNO3', 'NaF', 'NaNO3', 'AgF', 'H2O']);
    if (aq('AgNO3') < 1e-8) doses.push(liquid('AgNO3', 10, 'AgNO₃'));
    if (aq('NaF') < 1e-8) doses.push(liquid('NaF', 2, 'NaF'));
    label = t('Kết tủa', 'Precipitate');
    value = (v.precipitateAmount_g ?? 0) * 1000;
    unit = 'mg';
    note = doses.length
      ? t(
          'So sánh F⁻ với Cl⁻, Br⁻ và I⁻ trong các cốc riêng.',
          'Compare fluoride with the other halides in separate vessels.',
        )
      : t(
          'AgF tan trong dung dịch. Cốc này vẫn trong dù đã thêm cả hai thuốc thử.',
          'AgF is soluble. The sample stays clear after both additions.',
        );
  } else if (study === 'glucose') {
    const bound = aq('(C6H11O6)2Cu');
    const sugar = aq('C6H12O6 (aq)') + aq('C6H12O6');
    const oxide = solid('Cu2O');
    const alkali = aq('NaOH');
    blocked = incompatible([
      'C6H12O6 (aq)',
      'C6H12O6',
      'Cu(OH)2',
      'NaOH',
      '(C6H11O6)2Cu',
      'Cu2O',
      'H2O',
      'C6H11O7Na',
      'Na2SO4',
    ]);
    label = 'Cu₂O (s)';
    value = 1000 * oxide;
    if (oxide < 1e-9 && bound < 1e-9) {
      if (sugar < 1e-8) doses.push(liquid('C6H12O6 (aq)', 12, 'Glucose'));
      if (sugar > 1e-8 && solid('Cu(OH)2') < 1e-8 && v.temperature_c <= 40)
        doses.push({ key: 'Cu(OH)2', amount: 0.08, label: 'Cu(OH)₂', unit: 'g' });
    }
    if (alkali < 1e-8 && oxide < 1e-9 && sugar + bound > 1e-8) doses.push(liquid('NaOH', 2, 'NaOH'));
    if (bound > 1e-8 && alkali > 1e-8 && v.temperature_c < 65)
      doses.push({ key: 'heat', amount: STUDY_PLATE_TARGET.glucose, label: t('Bật bếp', 'Heat on plate'), unit: '°C' });
    note =
      oxide > 1e-9
        ? t(
            'Quan sát phần xanh nhạt đi và hạt Cu₂O đỏ gạch xuất hiện.',
            'Watch the blue fade as brick-red Cu₂O forms.',
          )
        : t(
            'So sánh màu xanh của phức ở nhiệt độ thường với mẫu kiềm khi đun ấm.',
            'Compare the cold blue complex with the warmed alkaline sample.',
          );
  } else if (study === 'hydrate') {
    const wet = solid(hydrate),
      dry = solid('CuSO4') + solid('CuSO4 (solid)');
    blocked = incompatible([hydrate, 'CuSO4', 'CuSO4 (solid)', 'H2O']) || aq('CuSO4') > 1e-9;
    label = t('Tỉ lệ dạng ngậm H₂O', 'Hydrated crystals');
    value = wet + dry > 0 ? (100 * wet) / (wet + dry) : 0;
    unit = '%';
    if (wet + dry < 1e-9 && v.volume_ml < 0.001)
      doses.push({ key: hydrate, amount: 1, label: series.hydrate, unit: 'g' });
    if (wet > 1e-9 && v.volume_ml < 0.001 && v.temperature_c < 105)
      doses.push({ key: 'heat', amount: STUDY_PLATE_TARGET.hydrate, label: t('Bật bếp', 'Heat on plate'), unit: '°C' });
    if (dry > 1e-8 && v.temperature_c <= 35 && v.volume_ml < 0.001) doses.push(liquid('H2O', 0.3, 'H₂O'));
    note =
      v.volume_ml >= 0.001 && wet + dry < 1e-9
        ? t('Bắt đầu với bình khô.', 'Start with a dry vessel.')
        : t(
            'Theo dõi các mảng trắng. Đợi mẫu nhạt màu, làm nguội rồi thêm H₂O để xem màu xanh trở lại.',
            'Watch the white patches. Once pale, cool the sample and add water to see blue return.',
          );
  } else {
    const [salt, precip, ml, display] = halides[study];
    const precipMol = solid(precip);
    const dissolved = aq(complex);
    const ammonia = aq('NH3 (aq)') + aq('NH3');
    blocked = incompatible([
      'H2O',
      'AgNO3',
      salt,
      'KNO3',
      precip,
      'NH3 (aq)',
      'NH3',
      ...(study === 'agcl' ? [complex, 'NaCl', 'NaNO3'] : []),
    ]);
    label = precip + ' (s)';
    value = precipMol * 1000;
    if (precipMol + dissolved < 1e-8 && ammonia < 1e-9) {
      if (aq('AgNO3') < 1e-8) doses.push(liquid('AgNO3', 10, 'AgNO₃'));
      if (aq(salt) < 1e-8) doses.push(liquid(salt, ml, display));
    }
    if (precipMol > 1e-8 && (study === 'agcl' || ammonia < 1e-8)) {
      doses.push(liquid('NH3 (aq)', 2.5, 'NH₃'), liquid('NH3 (aq)', 12, 'NH₃'));
    }
    note =
      study !== 'agcl'
        ? t(
            'Dùng một bình riêng cho mỗi muối. So sánh màu cặn và độ trong sau khi thêm NH₃ với mẫu AgCl.',
            'Use separate vessels. Compare the solid and clarity after adding NH₃ with the AgCl sample.',
          )
        : dissolved > 1e-8 && precipMol > 1e-8
          ? t(
              'Còn AgCl trong bình. Quan sát lượng cặn khi thêm tiếp NH₃.',
              'AgCl remains. Watch the solid as more NH₃ is added.',
            )
          : dissolved > 1e-8
            ? t(
                'Mẫu đã trong. Ag vẫn ở trong dung dịch dưới dạng phức.',
                'The sample is clear. Silver remains in solution as a complex.',
              )
            : t(
                'Tạo kết tủa trắng. Thử ít NH₃ trước, theo dõi lượng cặn rồi so sánh với khi thêm nhiều hơn.',
                'Form a white cloud. Compare a small dose of NH₃ with a larger one.',
              );
  }
  return { note: blocked ? other : note, label, value, unit, doses: blocked ? [] : doses };
}
export function ManualReactionStudy({ id, open, toggle }: { id: string; open: boolean; toggle: () => void }) {
  const v = useAppStore((s) => s.vessels[id]);
  const closeUp = useAppStore((s) => s.detailFocusId === id);
  const en = useAppStore((s) => s.language === 'en');
  const paused = useAppStore((s) => s.isSimulationPaused);
  const pouring = useAppStore((s) => Boolean(s.pouringChemical) || s.isMixing || !!s.moveMode);
  const reacting = useAppStore((s) => !!s.activeKinetics[id]);
  const error = useAppStore((s) => s.mixError);
  const [study, setStudy] = useState<Study>('traffic');
  const thermal = study === 'hydrate' || study === 'glucose';
  const plate = useAppStore((s) => {
    const sample = s.vessels[id];
    return open && sample && (thermal || s.vessels['study_plate_' + id])
      ? Object.values(s.vessels).find((p) => onHotPlate(p, sample)) : undefined;
  });
  const stirring = useAppStore((s) => s.stirringVesselId === id);
  const startedHere = React.useRef(false);
  React.useEffect(() => {
    if (!stirring) startedHere.current = false;
  }, [stirring]);
  React.useEffect(
    () => () => {
      const store = useAppStore.getState();
      if (startedHere.current && store.stirringVesselId === id) store.setStirringVesselId(null);
      startedHere.current = false;
    },
    [id, open, study, v?.isSealed, v?.isShattered],
  );
  if (
    !v ||
    !['beaker', 'flask', 'test_tube'].includes(v.type) ||
    v.isShattered ||
    v.isLocked ||
    id.startsWith('lesson_vessel_')
  )
    return null;
  const t = (vi: string, eng: string) => (en ? eng : vi);
  const result = open ? guide(v, study, en) : null;
  const stop = v.isSealed
    ? t('Mở nắp bình để thao tác.', 'Unseal this vessel first.')
    : paused
      ? t('Tiếp tục mô phỏng để thao tác.', 'Resume the simulation.')
      : pouring
        ? t('Đang thao tác…', 'Handling…')
        : reacting
          ? t('Đang phản ứng…', 'Reacting…')
          : '';
  function add(dose: Dose) {
    const state = useAppStore.getState();
    const live = state.vessels[id];
    if (
      !live ||
      state.selectedVesselId !== id ||
      live.isShattered ||
      live.isSealed ||
      live.isLocked ||
      state.isSimulationPaused ||
      state.isMixing ||
      state.moveMode ||
      state.pouringChemical ||
      state.activeKinetics[id]
    )
      return;
    if (!guide(live, study, en).doses.some((d) => d.key === dose.key && d.amount === dose.amount)) return;
    if (dose.unit === 'action') {
      if (state.stirringVesselId === id) state.setStirringVesselId(null);
      else {
        state.stirVessel(id, true);
        startedHere.current = useAppStore.getState().stirringVesselId === id;
      }
    } else if (dose.unit === '°C') state.setStudyHeat(id, dose.amount);
    else if (dose.unit === 'g' || live.volume_ml + dose.amount <= live.capacity_ml)
      state.triggerPour(dose.key, id, dose.amount);
  }
  return (
    <section
      className="rounded-xl border border-teal-200 bg-teal-50/60 text-slate-800 text-xs overflow-hidden"
      data-testid="bench-study"
    >
      <button
        className="w-full flex items-center gap-2 px-3 py-2.5 font-bold text-teal-800 hover:bg-teal-100"
        aria-expanded={open}
        onClick={toggle}
        data-testid="study-open"
      >
        <Pipette size={15} />
        {t('Tự làm thí nghiệm', 'Hands-on experiments')}
        <ChevronDown size={15} className={'ml-auto ' + (open ? 'rotate-180' : '')} />
      </button>
      {result && (
        <div className="px-3 pb-3 space-y-2">
          <div className="flex gap-2">
            <select
              data-testid="study-select"
              aria-label={t('Chọn thí nghiệm', 'Select experiment')}
              value={study}
              onChange={(e) => setStudy(e.target.value as Study)}
              className="flex-1 min-w-0 text-sm font-bold rounded-lg p-1.5 bg-white border border-teal-200"
            >
              {Object.entries(series).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <button
              className="flex items-center gap-1 rounded-lg px-2 bg-white border border-teal-200 text-teal-800"
              aria-pressed={closeUp}
              data-testid="study-focus"
              onClick={() => useAppStore.getState().focusVessel(id, !closeUp)}
            >
              <Focus size={15} />
              {closeUp ? t('Toàn bình', 'Full view') : t('Cận cảnh', 'Close-up')}
            </button>
          </div>
          <p className="leading-relaxed">{result.note}</p>
          <div className="flex items-center justify-between gap-1 text-teal-900 bg-white rounded-lg p-2 font-semibold">
            <span className="flex gap-1 items-center">
              {!!v.liquidColor && v.volume_ml > 0 && (
                <span
                  data-testid="study-swatch"
                  className="inline-block rounded-full border border-black/10 h-4 w-4"
                  title={study === 'glucose' && result.value > 0 ? t('Kết tủa Cu₂O', 'Cu₂O precipitate') : t('Dung dịch', 'Solution')}
                  style={{ backgroundColor: study === 'glucose' && result.value > 0 ? '#b84326' : v.liquidColor }}
                />
              )}
              {result.label}
            </span>
            <output data-testid="study-value" aria-live="off" className="font-mono tabular-nums">
              {result.unit === 'colour'
                ? !trafficState(v)
                  ? '—'
                  : !result.doses.some((d) => d.key === 'stir')
                    ? t('Xanh lam', 'Blue')
                    : result.value > 0.82
                      ? t('Xanh lục', 'Green')
                      : result.value > 0.62
                        ? t('Nâu đỏ', 'Russet')
                        : result.value > 0.32
                          ? t('Đỏ', 'Red')
                          : result.value > 0.12
                            ? t('Cam', 'Orange')
                            : t('Màu vàng', 'Yellow')
                : !result.unit && (!v.volume_ml || !v.phModel)
                  ? '—'
                  : result.value.toFixed(result.unit === '%' ? 1 : result.unit ? 3 : 2) + ' ' + result.unit}
            </output>
          </div>
          {(thermal || plate) && (
            <div className="space-y-1 rounded-lg bg-slate-100 px-2 py-1.5 text-xs text-slate-700 tabular-nums">
              <div className="flex justify-between">
                <span>{t('Mẫu', 'Sample')}</span>
                <strong data-testid="study-temperature">{v.temperature_c.toFixed(1)} °C</strong>
              </div>
              {plate ? (
                <>
                  <div className="flex justify-between">
                    <span>{plate.hotPlate?.isOn ? t('Mặt bếp', 'Plate') : t('Đã tắt bếp', 'Power off')}</span>
                    <span data-testid="study-plate">{plate.temperature_c.toFixed(1)} °C
                      {plate.hotPlate?.isOn && ' / ' + plate.hotPlate.setPoint_c + ' °C'}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {plate.hotPlate?.isOn && (
                      <button
                        data-testid="study-power-off"
                        className="flex-auto rounded-md bg-amber-100 px-2 py-1.5 font-semibold text-amber-950"
                        onClick={() => useAppStore.getState().setHotPlate(plate.id, { isOn: false })}
                      >{t('Tắt bếp', 'Switch off')}</button>
                    )}
                    <button
                      data-testid="study-lift"
                      className="flex-auto rounded-md border border-slate-300 bg-white px-2 py-1.5 disabled:opacity-50"
                      disabled={paused || pouring}
                      onClick={() => useAppStore.getState().setStudyHeat(id, null)}
                    >{t('Tắt và nhấc khỏi bếp', 'Switch off and lift')}</button>
                  </div>
                </>
              ) : !HOT_PLATE_RECEIVERS.includes(v.type) ? (
                <p>{t('Dùng cốc hoặc bình tam giác để đặt lên bếp.', 'Use a beaker or flask for plate heating.')}</p>
              ) : study === 'hydrate' && v.temperature_c > 35 ? (
                <p>{t('Chờ mẫu nguội xuống 35 °C trước khi thêm nước.', 'Wait until the sample cools to 35 °C before adding water.')}</p>
              ) : null}
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {result.doses.map((d) => {
              if (d.unit === '°C' && (plate?.hotPlate?.isOn || !HOT_PLATE_RECEIVERS.includes(v.type))) return null;
              if (study === 'hydrate' && d.key === 'H2O' && plate) return null;
              const full = d.unit === 'mL' && v.volume_ml + d.amount > v.capacity_ml;
              return (
                <button
                  key={d.key + d.amount}
                  data-testid={'dose-' + d.key + '-' + d.amount}
                  className="flex-auto px-2 py-2 rounded-lg font-semibold bg-teal-700 text-white disabled:opacity-50 hover:bg-teal-800"
                  disabled={!!stop || full}
                  onClick={() => add(d)}
                >
                  {full
                    ? t('Bình đầy', 'Vessel full')
                    : d.unit === 'action'
                      ? stirring
                        ? t('Dừng khuấy', 'Stop stirring')
                        : d.label
                      : d.label + ' · ' + d.amount + ' ' + d.unit}
                </button>
              );
            })}
          </div>
          <div role="status" className="text-[11px] text-slate-600">
            {stop ||
              error ||
              t('Mô phỏng định tính · Mỗi lần bấm là một thao tác.', 'Qualitative model · One action per click.')}
          </div>
        </div>
      )}
    </section>
  );
}
