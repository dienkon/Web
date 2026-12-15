// Numeric IDs were assigned by catalog position. Keep both observed sets
// resolvable even when a lab entry moves into the general reaction catalog.
export const previousStructures = new Map([
  ["lab3d-330", ["H2C2O4", "H2C2O4"]],
  ["lab3d-331", ["KIO3", "KIO3"]],
  ["lab3d-332", ["NaHSO3", "NaHSO3"]],
  ["lab3d-333", ["C6H10O5", "Starch"]],
  ["lab3d-334", ["CH3COCH3", "CH3COCH3"]],
  ["lab3d-335", ["C6H14", "Hexane"]],
  ["lab3d-336", ["CuSO4·5H2O", "CuSO4·5H2O"]],
  ["lab3d-337", ["CoCl2.6H2O", "CoCl2.6H2O"]],
  ["lab3d-338", ["NiSO4.6H2O", "NiSO4.6H2O"]],
  ["lab3d-339", ["FeSO4.7H2O", "FeSO4.7H2O"]],
  ["lab3d-340", ["C27H28Br2O5S", "Bromothymol_Blue"]],
  ["lab3d-341", ["K4[Fe(CN)6]", "K4[Fe(CN)6]"]],
  ["lab3d-342", ["K3[Fe(CN)6]", "K3[Fe(CN)6]"]],
  ["lab3d-343", ["CaC2", "CaC2"]],
  ["lab3d-344", ["NaClO", "NaClO"]],
  ["lab3d-345", ["KClO3", "KClO3"]],
  ["lab3d-346", ["(NH4)2Cr2O7", "(NH4)2Cr2O7"]],
  ["lab3d-347", ["C12H22O11", "C12H22O11"]],
  ["lab3d-348", ["HCHO", "HCHO"]],
  ["lab3d-475", ["C6H10O5", "Starch"]],
  ["lab3d-476", ["C6H14", "Hexane"]],
  ["lab3d-477", ["CoCl2.6H2O", "CoCl2.6H2O"]],
  ["lab3d-478", ["NiSO4.6H2O", "NiSO4.6H2O"]],
  ["lab3d-479", ["FeSO4.7H2O", "FeSO4.7H2O"]],
  ["lab3d-480", ["C27H28Br2O5S", "Bromothymol_Blue"]],
  ["lab3d-481", ["C12H22O11", "C12H22O11"]],
  ["lab3d-482", ["H2", "H2"]],
  ["lab3d-483", ["CH4", "CH4"]],
  ["lab3d-484", ["C2H2", "C2H2"]],
  ["lab3d-485", ["C2H4", "C2H4"]],
  ["lab3d-486", ["O2", "O2"]],
  ["lab3d-487", ["NO2", "NO2"]],
  ["lab3d-488", ["C17H35COONa", "C17H35COONa"]],
]);

export function resolveStructure(records, id) {
  const previous = previousStructures.get(id);
  if (!previous) return records.find(record => record.id === id);
  const [formula, label] = previous;
  const matches = records.filter(record => record.lab && record.formula === formula && record.aliases?.includes(label));
  return matches.length === 1 ? matches[0] : undefined;
}
