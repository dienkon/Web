import type { ChemicalDefinition, VesselType } from '../types/chemistry';

export const GLASS_SIZES: Partial<Record<VesselType, number[]>> = {
  beaker: [50, 100, 250, 500],
  flask: [100, 250, 500],
  test_tube: [10, 20, 50],
  cylinder: [10, 25, 50, 100, 250],
  volumetric_flask: [50, 100, 250, 500],
};

const aliases: Record<string, string> = {
  H2O: 'nước cất water', NaCl: 'muối ăn', NaHCO3: 'baking soda muối nở',
  'Ca(OH)2': 'nước vôi trong', KMnO4: 'thuốc tím', CuSO4: 'đồng sunfat phèn xanh',
  NaOH: 'xút', Na2CO3: 'soda', CH3COOH: 'giấm axit axetic',
  C2H5OH: 'cồn etanol', C12H22O11: 'đường mía', C6H12O6: 'đường nho glucozơ',
  Fe: 'sắt dây sắt', Cu: 'đồng dây đồng', Al: 'nhôm lá nhôm', Mg: 'dây magie',
  Au: 'vang gold', Ag: 'bac silver', Pb: 'chi lead', Sn: 'thiec tin', Pt: 'bach kim platin', Na: 'natri', K: 'kali', Zn: 'kẽm', S: 'lưu huỳnh', CaCO3: 'đá vôi',
};

export function inventoryText(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replaceAll('đ','d').replaceAll('_',' ').trim();
}

export function chemicalIndex(chemicals: ChemicalDefinition[]) {
  return chemicals.map(chemical => {
    const {formula,name_vi,name_en,name_search,category} = chemical;
    const base = formula.split(' ')[0];
    return {chemical, text: inventoryText([formula,name_vi,name_en,name_search,category,aliases[base]].join(' '))};
  });
}

export function searchChemicals(index: ReturnType<typeof chemicalIndex>, query: string) {
  const raw = query.normalize('NFKC').trim();
  const terms = inventoryText(raw).split(/\s+/);
  const matches = index.filter(row => terms.every(term => row.text.includes(term))).map(row => row.chemical);
  const rank = (c: ChemicalDefinition) => c.formula===raw ? 0 : c.formula.split(' ')[0]===raw ? 1
    : c.formula.toLowerCase()===raw.toLowerCase() ? 2 : 3;
  return raw ? matches.sort((a,b)=>rank(a)-rank(b)) : matches;
}
