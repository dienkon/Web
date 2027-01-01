import type { ReactionProgram, SpeciesRole } from '../shared/programSchema';
import type { VesselState } from '../types/chemistry';
import { availableReagent, availableInBulk } from '../science/reagentAvailability';
import { identifySpecies } from '../science/speciesIdentity';
import { getProgramById } from '../vfx/programs/library';
import { programInputs, residualContact } from './residualContact';

// These are reactions of actual stock rows, not automatic specimens. All amounts
// are spent by the normal ledger, including when only a fraction of a drop lands.
type Term = [string, number?, SpeciesRole['phase']?];
function reaction(
  id: string,
  inputs: Term[],
  outputs: Term[],
  vi: string,
  en: string,
  solid?: string,
  heat?: number,
): ReactionProgram {
  const terms = (rows: Term[], role: SpeciesRole['role']): SpeciesRole[] =>
    rows.map(([formula, coeff = 1, phase = 'aq']) => ({
      formula,
      coeff,
      phase,
      role,
      ...(phase === 's' && role === 'product' ? { colorHex: solid } : {}),
    }));
  const format = (rows: Term[]) => rows.map(([f, n]) => (n && n > 1 ? n : '') + f).join(' + ');
  const precipitate = outputs.find((t) => t[2] === 's');
  const gas = outputs.find((t) => t[2] === 'g');
  return {
    id,
    schema: 'chemdex.program/1',
    provenance: 'handcrafted',
    chemistry: {
      equation: format(inputs) + ' → ' + format(outputs),
      species: [...terms(inputs, 'reactant'), ...terms(outputs, 'product')],
      deltaH_kJ_per_mol: null,
      kinetics: {
        model: heat ? 'heat_activated' : 'instant',
        halfTime_s: id === 'mgo_hydration' ? 9 : heat ? 3 : 0.45,
        stirSensitivity: 0.4,
      },
      ...(heat ? { conditions: { minTemp_c: heat, activation: 'warming' as const } } : {}),
    },
    visual: {
      duration_s: heat ? 6 : 3,
      timeline: [],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.8,
        turbidity: solid ? 0.4 : 0,
        ...(solid && precipitate
          ? {
              precipitate: {
                substance: precipitate[0],
                color: solid,
                morphology: 'fine_powder',
                mass_g: 'fromLedger',
              },
            }
          : {}),
        gasesOffgassed: gas ? [{ species: gas[0], escaped: true, mol: 'fromLedger' }] : [],
      },
    },
    explain: {
      observation_vi: vi,
      observation_en: en,
      why_vi: format(inputs) + ' → ' + format(outputs),
      why_en: format(inputs) + ' → ' + format(outputs),
    },
    confidence: 0.9,
  };
}
const water: Term = ['H2O', 1, 'l'],
  co2: Term = ['CO2', 1, 'g'];
export const manualPrograms = [
  reaction('cl2_fecl2', [['Cl2'], ['FeCl2', 2]], [['FeCl3', 2]],
    'Ion Fe²⁺ bị oxi hóa thành Fe³⁺. Màu vàng của dung dịch phụ thuộc vào nồng độ.',
    'Iron(II) is oxidized to iron(III). The yellow tint depends on concentration.'),
  reaction('cl2_na2so3', [['Cl2'], ['Na2SO3'], water], [['Na2SO4'], ['HCl', 2]],
    'Sulfite bị oxi hóa thành sulfate. Nước chlorine nhạt dần.',
    'Sulfite is oxidized to sulfate and the chlorine water fades.'),
  reaction('cl2_koh', [['Cl2'], ['KOH', 2]], [['KCl'], ['KClO'], water],
    'Trong kiềm loãng, nguội, chlorine tạo chloride và hypochlorite.',
    'Chlorine forms chloride and hypochlorite in cold dilute alkali.'),
  ...(['Na','K'] as const).map(metal => reaction(metal === 'Na' ? 'br2_naoh' : 'br2_koh',
    [['Br2'], [metal + 'OH', 2]], [[metal + 'Br'], [metal + 'BrO'], water],
    'Nước bromine mất màu trong kiềm loãng, nguội. Mô hình thể hiện giai đoạn tạo hypobromite.',
    'Bromine water fades in cold dilute alkali. This models the initial hypobromite stage.')),
  reaction(
    'glycerol_aqueous_cuoh2',
    [['C3H5(OH)3', 2], ['Cu(OH)2', 1, 's']],
    [['(C3H7O3)2Cu'], ['H2O', 2, 'l']],
    'Cu(OH)₂ tan dần trong dung dịch glycerol, tạo phức xanh đậm.',
    'Copper hydroxide dissolves in aqueous glycerol to form a deep blue complex.',
  ),
  // KNTT 11, p.142. Net haloform reaction. Iodine stock is measured in I2
  // equivalents. The intermediate hypoiodite is not a second source of iodine.
  ...(['CH3COCH3', 'CH3CHO'] as const).map((carbonyl) => reaction(
    carbonyl === 'CH3CHO' ? 'ethanal_iodoform' : 'acetone_iodoform',
    [[carbonyl, 1, carbonyl === 'CH3CHO' ? 'aq' : 'l'], ['I2', 3], ['NaOH', 4]],
    [[carbonyl === 'CH3CHO' ? 'HCOONa' : 'CH3COONa'], ['CHI3', 1, 's'], ['NaI', 3], ['H2O', 3, 'l']],
    'Iodine nhạt màu, xuất hiện kết tủa iodoform vàng nhạt.',
    'The iodine colour fades and pale yellow iodoform precipitates.',
    '#ffeb89',
  )),
  reaction(
    'mg_hot_water',
    [['Mg', 1, 's'], ['H2O', 2, 'l']],
    [['Mg(OH)2', 1, 's'], ['H2', 1, 'g']],
    'Trong nước nóng, có bọt khí trên Mg và huyền phù trắng. Phenolphthalein ngả hồng.',
    'Bubbles form on magnesium in hot water. Phenolphthalein turns pink in the basic suspension.',
    '#f1f5f9',
    65,
  ),
  reaction(
    'silver_oxide_ammonia',
    [['AgNO3', 2], ['NH3', 2], water],
    [
      ['Ag2O', 1, 's'],
      ['NH4NO3', 2],
    ],
    'Xuất hiện Ag₂O nâu khi lượng NH₃ còn ít.',
    'Brown silver oxide appears with limited ammonia.',
    '#774727',
  ),
  reaction(
    'silver_oxide_complex',
    [
      ['Ag2O', 1, 's'],
      ['NH4NO3', 2],
      ['NH3', 2],
    ],
    [['[Ag(NH3)2]NO3', 2], water],
    'Ag₂O tan trong NH₃ dư.',
    'Excess ammonia dissolves silver oxide.',
  ),
  reaction(
    'silver_ammine',
    [['AgNO3'], ['NH3', 2]],
    [['[Ag(NH3)2]NO3']],
    'Tạo phức bạc tan, không màu.',
    'A colourless silver complex forms.',
  ),
  reaction(
    'methylamine_copper_sulfate',
    [['CuSO4'], ['CH3NH2', 2], ['H2O', 2, 'l']],
    [['Cu(OH)2', 1, 's'], ['(CH3NH3)2SO4']],
    'Ban đầu xuất hiện Cu(OH)₂ màu xanh nhạt.',
    'Blue copper hydroxide forms first.',
    '#56b9ee',
  ),
  reaction(
    'agno3_nai',
    [['NaI'], ['AgNO3']],
    [['AgI', 1, 's'], ['NaNO3']],
    'AgI kết tủa vàng.',
    'Yellow silver iodide precipitates.',
    '#f6d848',
  ),
  reaction(
    'agno3_nabr',
    [['NaBr'], ['AgNO3']],
    [['AgBr', 1, 's'], ['NaNO3']],
    'AgBr kết tủa vàng kem.',
    'Cream silver bromide precipitates.',
    '#f5edcd',
  ),
  reaction(
    'cl2_nabr',
    [['Cl2'], ['NaBr', 2]],
    [['Br2'], ['NaCl', 2]],
    'Bromine làm dung dịch vàng cam.',
    'Orange bromine forms.',
  ),
  reaction(
    'cl2_nai',
    [['Cl2'], ['NaI', 2]],
    [['I2'], ['NaCl', 2]],
    'Iodine làm dung dịch ngả nâu.',
    'Brown iodine forms.',
  ),
  reaction(
    'br2_nai',
    [['Br2'], ['NaI', 2]],
    [['I2'], ['NaBr', 2]],
    'Iodine làm dung dịch ngả nâu.',
    'Brown iodine forms.',
  ),
  reaction(
    'cacl2_na2so4',
    [['CaCl2'], ['Na2SO4']],
    [
      ['CaSO4', 1, 's'],
      ['NaCl', 2],
    ],
    'CaSO₄ kết tủa trắng khi vượt độ tan.',
    'White calcium sulfate above saturation.',
    '#ffffff',
  ),
  reaction(
    'cacl2_cuso4',
    [['CaCl2'], ['CuSO4']],
    [['CaSO4', 1, 's'], ['CuCl2']],
    'CaSO₄ trắng trong dung dịch chứa Cu²⁺.',
    'White calcium sulfate in a blue copper solution.',
    '#ffffff',
  ),
  reaction(
    'mgo_hydration',
    [['MgO', 1, 's'], water],
    [['Mg(OH)2', 1, 's']],
    'MgO hydrat hoá chậm, tạo huyền phù trắng có tính kiềm.',
    'Slow hydration gives a basic white suspension.',
    '#f1f5f9',
  ),
  reaction(
    'na2co3_hno3_first',
    [['Na2CO3'], ['HNO3']],
    [['NaNO3'], ['NaHCO3']],
    'Khi carbonate còn dư và trộn đều, tạo bicarbonate.',
    'In well mixed excess carbonate, bicarbonate forms first.',
  ),
  reaction(
    'nahco3_hno3',
    [['NaHCO3'], ['HNO3']],
    [['NaNO3'], co2, water],
    'Khí CO₂ không màu thoát ra.',
    'Carbon dioxide bubbles form.',
  ),

  reaction(
    'ch3cho_cuoh2_hot',
    [['CH3CHO'], ['Cu(OH)2', 2, 's'], ['NaOH']],
    [['CH3COONa'], ['Cu2O', 1, 's'], ['H2O', 3, 'l']],
    'Khi đun trong kiềm, Cu₂O đỏ gạch xuất hiện.',
    'Brick-red copper(I) oxide forms on heating in alkali.',
    '#b84326',
    60,
  ),
  reaction(
    'cuoh2_methylamine',
    [
      ['Cu(OH)2', 1, 's'],
      ['CH3NH2', 4],
    ],
    [['[Cu(CH3NH2)4](OH)2']],
    'Kết tủa tan dần trong methylamine dư tạo phức xanh đậm.',
    'Excess methylamine forms a deep blue complex.',
  ),
  reaction(
    'phenol_carbonate',
    [['C6H5OH'], ['Na2CO3']],
    [['C6H5ONa'], ['NaHCO3']],
    'Phenol tạo phenolate và bicarbonate, không sủi CO₂.',
    'Phenolate and bicarbonate form without carbon dioxide bubbles.',
  ),
];
const byId = new Map(manualPrograms.map((p) => [p.id, p]));
const chelates = ['glucose_cuoh2_complex', 'saccharose_cuoh2_complex', 'glycerol_cuoh2_complex', 'glycerol_aqueous_cuoh2'];
const heated = [
  'glucose_tollens_mirror',
  'ch3cho_tollens_mirror',
  'ch3cho_cuoh2_hot',
  'ethyl_acetate_saponification',
];
const extra = [
  'aniline_bromine',
  'acetic_carbonate',
  'acetic_bicarbonate',
  'phenol_naoh',
  'ch3cooh_mg',
  'methylamine_hcl',
];
export function pendingSilverMirror(v: VesselState, language: 'en' | 'vi') {
  if (!v.contents.some(c => c.formula === '[Ag(NH3)2]NO3' && c.moles > 1e-10)) return null;
  const program = manualCandidate(v, true, true);
  const minTemp_c = program?.chemistry.conditions?.minTemp_c;
  if (!program?.id.endsWith('_tollens_mirror') || !minTemp_c || v.temperature_c >= minTemp_c) return null;
  return {
    reactionId: program.id, minTemp_c, equation: program.chemistry.equation,
    reactants: program.chemistry.species.filter(s => s.role === 'reactant').map(s => s.formula),
    requiredCondition: language === 'vi'
      ? `Trong mô phỏng, làm ấm dung dịch đến ${minTemp_c} °C để thấy bạc bám trên thành bình.`
      : `In the simulation, warm the solution to ${minTemp_c} °C to see the silver mirror.`,
  };
}

export function manualCandidate(v: VesselState, followUp = false, previewMirror = false): ReactionProgram | undefined {
  if (v.isShattered || v.volume_ml <= 0 || !v.contents.length) return;
  const rows = v.contents.filter((c) => availableInBulk(c, 1e-10));
  const names = new Set(rows.map((c) => identifySpecies(c.formula).formula));
  if (!names.has('H2O')) return;
  const has = (f: string, phase = 'aq') => rows.some((c) => availableReagent(c, f, phase, 1e-10));
  // Change only the permanganate term, leaving all other phase checks in
  // discovery, the condition evaluator and the material ledger intact.
  if (names.has('KMnO4') && (has('KMnO4') || has('KMnO4', 's'))) {
    const acidIron = has('FeSO4') && has('H2SO4');
    if (acidIron || has('HCl (conc)')) {
      const source = getProgramById(acidIron ? 'feso4_kmno4_h2so4' : 'kmno4_hcl');
      const phase = has('KMnO4') ? 'aq' : 's';
      if (source && !residualContact(v, programInputs(source))) {
        const chemistry = source.chemistry;
        return { ...source, chemistry: { ...chemistry,
          equation: chemistry.equation.replace(/KMnO4\((aq|s)\)/, 'KMnO4(' + phase + ')'),
          species: chemistry.species.map(s => s.formula === 'KMnO4' ? { ...s, phase }
            : s.formula === 'HCl' ? { ...s, formula: 'HCl (conc)' } : s),
        }};
      }
    }
  }
  function pick(ids: string[], allowed: string[]) {
    if ([...names].some((f) => f !== 'H2O' && !allowed.includes(f))) return;
    for (const id of ids) {
      const p = byId.get(id) ?? getProgramById(id);
      if (
        !p ||
        v.temperature_c < (p.chemistry.conditions?.minTemp_c ?? 0) ||
        residualContact(v, programInputs(p))
      )
        continue;
      if (p.chemistry.species.every((t) => t.role !== 'reactant' || has(t.formula, t.phase))) return p;
    }
  }
  // Same illustrative cold emission as autoplay. The alkaline stock includes
  // the model's trace catalyst. Neither brightness nor time determines yield.
  if (!followUp && has('Luminol') && has('H2O2')) {
    return pick(['luminol_chemiluminescence'], ['Luminol', 'H2O2', 'NaOH', 'KOH', 'CuSO4', 'FeSO4', 'FeCl3']);
  }
  if (!v.isSealed && (names.has('AgNO3') || names.has('Ag2O') || names.has('[Ag(NH3)2]NO3'))) {
    const silverSystem = [
      'AgNO3',
      'NH3',
      'Ag2O',
      'NH4NO3',
      '[Ag(NH3)2]NO3',
      'C6H12O6',
      'CH3CHO',
      'HCHO',
      '(NH4)2CO3',
      'C6H11O7NH4',
      'CH3COONH4',
      'Ag',
    ];
    const amount = (f: string) => rows.reduce((s, c) => s + (availableReagent(c, f, 'aq') ? c.moles : 0), 0);
    const ligand = amount('NH3');
    const precursor = pick(
      ['silver_oxide_complex', ligand >= 2 * amount('AgNO3') ? 'silver_ammine' : 'silver_oxide_ammonia'],
      silverSystem,
    );
    if (precursor) return precursor;
    if (has('[Ag(NH3)2]NO3') && [...names].every((f) => silverSystem.includes(f) || f === 'H2O')) {
      // Crystal stock dissolves as it reacts in the aqueous silver complex.
      // Debit the actual stock phase so dry glucose cannot react on its own.
      const crystal = !has('C6H12O6') && has('C6H12O6', 's');
      const sugar = crystal || has('C6H12O6');
      const formalin = !sugar && has('HCHO');
      const base = getProgramById(formalin ? 'hcho_tollens_mirror' : sugar ? 'glucose_tollens_mirror' : 'ch3cho_tollens_mirror')!;
      if ((sugar || formalin || has('CH3CHO')) && (previewMirror || v.temperature_c >= (base.chemistry.conditions?.minTemp_c ?? 55))) {
        const redox = reaction(
          base.id,
          formalin ? [['HCHO'], ['[Ag(NH3)2]NO3', 4], ['H2O', 2, 'l']] :
          [[sugar ? 'C6H12O6' : 'CH3CHO', 1, crystal ? 's' : 'aq'], ['[Ag(NH3)2]NO3', 2], water],
          formalin ? [['(NH4)2CO3'], ['Ag', 4, 's'], ['NH4NO3', 4], ['NH3', 2]] :
          [[sugar ? 'C6H11O7NH4' : 'CH3COONH4'], ['Ag', 2, 's'], ['NH4NO3', 2], ['NH3']],
          base.explain.observation_vi,
          base.explain.observation_en,
          '#f1f5f9',
          base.chemistry.conditions?.minTemp_c,
        );
        return {
          ...base,
          chemistry: {
            ...base.chemistry,
            equation: redox.chemistry.equation,
            species: redox.chemistry.species,
            deltaH_kJ_per_mol: null,
          },
        };
      }
    }
  }
  // A short observation window represents negligible reaction in cold water.
  if (has('Mg', 's') && !v.isSealed && v.temperature_c < 100) {
    const hot = pick(['mg_hot_water'], ['Mg', 'Mg(OH)2', 'Phenolphthalein', 'H2']);
    if (hot) return hot;
  }
  if (has('CH3NH2') && has('CuSO4')) {
    const initial = pick(
      ['methylamine_copper_sulfate'],
      ['CuSO4', 'CH3NH2', '(CH3NH3)2SO4', 'Cu(OH)2', '[Cu(CH3NH2)4](OH)2'],
    );
    if (initial) return initial;
  }
  if (names.has('Cu(OH)2') && has('Cu(OH)2', 's')) {
    const p = pick(v.temperature_c <= 40 ? [...chelates, 'cuoh2_methylamine'] : ['ch3cho_cuoh2_hot'], [
      'CuSO4',
      'NaOH',
      'Na2SO4',
      'Cu(OH)2',
      'C6H12O6',
      'C12H22O11',
      'C3H5(OH)3',
      'CH3CHO',
      'CH3COONa',
      'Cu2O',
      '(C6H11O6)2Cu',
      '(C12H21O11)2Cu',
      '(C3H7O3)2Cu',
      'CH3NH2',
      '(CH3NH3)2SO4',
      '[Cu(CH3NH2)4](OH)2',
    ]);
    if (p) return p;
  }
  if (v.temperature_c >= 50 && !v.isSealed && (names.has('AgNO3') || names.has('CH3COOC2H5'))) {
    const p = pick(heated, [
      'AgNO3',
      'NH3',
      'C6H12O6',
      'CH3CHO',
      'NH4NO3',
      'Ag',
      'CH3COONH4',
      'C6H11O7NH4',
      'CH3COOC2H5',
      'NaOH',
      'CH3COONa',
      'C2H5OH',
    ]);
    if (p) return p;
  }
  if (has('HNO3') && (has('Na2CO3') || has('NaHCO3'))) {
    return pick(['na2co3_hno3_first', 'nahco3_hno3'], ['Na2CO3', 'NaHCO3', 'NaNO3', 'HNO3', 'CO2']);
  }
  if (followUp) return;
  if (has('MgO', 's')) return pick(['mgo_hydration'], ['MgO', 'Mg(OH)2', 'Litmus', 'Phenolphthalein']);
  const p = pick(extra, [
    'CH3COOH',
    'Na2CO3',
    'NaHCO3',
    'CH3COONa',
    'C6H5NH2',
    'Br2',
    'HBr',
    'C6H2Br3NH2',
    'C6H5OH',
    'C6H5ONa',
    'NaOH',
    'Mg',
    '(CH3COO)2Mg',
    'CH3NH2',
    'CH3NH3Cl',
    'HCl',
    'Phenolphthalein',
    'Litmus',
  ]);
  if (p) return p;
  for (const item of manualPrograms) {
    if (['cl2_koh','br2_naoh','br2_koh'].includes(item.id)) {
      const base = item.id.endsWith('naoh') ? 'NaOH' : 'KOH';
      const dissolved = rows.filter(c => availableReagent(c, base, 'aq')).reduce((n,c)=>n+c.moles,0);
      if (v.temperature_c > 30 || dissolved * 1000 / v.volume_ml > 1) continue;
    }
    if (item.id.startsWith('silver_') || item.chemistry.conditions || item.id === 'cuoh2_methylamine')
      continue;
    if (!item.chemistry.species.every((t) => t.role !== 'reactant' || names.has(t.formula))) continue;
    const allowed = item.chemistry.species.map((t) => t.formula);
    if (allowed.includes('I2')) allowed.push('Starch');
    const candidate = pick([item.id], allowed);
    if (candidate) return candidate;
  }
}
