/**
 * index.ts — Master Reaction Programs Library
 * 
 * Aggregates all handcrafted programs and provides fast indexation
 * by canonical reaction keys and reactant pairs.
 */

import { ReactionProgram } from '../../../shared/programSchema';
import { buildIonGallery } from './ionGallery';
import { ironChlorine } from './materialDemonstrations';
import { ACID_BASE_PROGRAMS } from './acidBasePrograms';
import { PRECIPITATION_PROGRAMS } from './precipitationPrograms';
import { GAS_EVOLUTION_PROGRAMS } from './gasEvolutionPrograms';
import { REDOX_DISPLACEMENT_PROGRAMS } from './redoxDisplacementPrograms';
import { COMPLEXATION_EQUILIBRIA_PROGRAMS } from './complexationEquilibriaPrograms';
import { COMBUSTION_PYROTECHNIC_PROGRAMS } from './combustionPyrotechnicPrograms';
import { THERMAL_SAFETY_PROGRAMS } from './thermalDecompositionSafetyPrograms';
import { COORDINATION_PROGRAMS } from './coordinationPrograms';
import { INORGANIC_ANALYSIS_PROGRAMS } from './inorganicAnalysisPrograms';
import { REDOX_TITRATION_PROGRAMS } from './redoxTitrationPrograms';
import { GAS_GENERATION_PROGRAMS } from './gasGenerationPrograms';
import { PHYSICAL_SOLUTION_PROGRAMS } from './physicalSolutionPrograms';
import { LESSON_PROGRAMS } from '../../../lesson/programCompiler';
import { THIOSULFATE_ACID_PROGRAM } from './thiosulfateProgram';
import { FERRIC_HYDROXIDE_ACID_PROGRAM } from './ferricHydroxideAcidProgram';
import { ALUMINUM_HYDROXIDE_PROGRAMS } from './aluminumHydroxidePrograms';
import { CURRICULUM_EXPANDED_PROGRAMS } from './curriculumExpandedPrograms';
import { REAL_WORLD_ELEMENTS_HP_PROGRAMS } from './realWorldElementsHPPrograms';
import { sourceProgramThermochemistry } from '../../../science/formationEnthalpy';

// Net reaction after *two* equivalents of Cu(OH)2 have already bound
// four glucose molecules in the cold lesson. One glucose is oxidized and
// three return to solution. Keep the same heat and alkaline conditions.
const hotGlucose = LESSON_PROGRAMS.find(p => p.id === 'glucose_cuoh2_hot')!;
const warmCopperComplex: ReactionProgram = {
  ...hotGlucose,
  id: 'glucose_complex_alkaline',
  visual: { ...hotGlucose.visual, duration_s: 12 },
  chemistry: {
    ...hotGlucose.chemistry,
    equation: '2(C6H11O6)2Cu + NaOH + H2O -> C6H11O7Na + Cu2O + 3C6H12O6',
    species: [
      { formula: '(C6H11O6)2Cu', role: 'reactant', coeff: 2, phase: 'aq', colorHex: '#164ba5' },
      { formula: 'NaOH', role: 'reactant', coeff: 1, phase: 'aq' },
      { formula: 'H2O', role: 'reactant', coeff: 1, phase: 'l' },
      { formula: 'C6H11O7Na', role: 'product', coeff: 1, phase: 'aq' },
      { formula: 'Cu2O', role: 'product', coeff: 1, phase: 's', colorHex: '#b84326' },
      { formula: 'C6H12O6', role: 'product', coeff: 3, phase: 'aq' },
    ],
  },
};

export const ALL_HANDCRAFTED_PROGRAMS: ReactionProgram[] = [
  ...ACID_BASE_PROGRAMS,
  ...PRECIPITATION_PROGRAMS,
  ...GAS_EVOLUTION_PROGRAMS,
  ...REDOX_DISPLACEMENT_PROGRAMS,
  ...COMPLEXATION_EQUILIBRIA_PROGRAMS,
  ...COMBUSTION_PYROTECHNIC_PROGRAMS,
  ...THERMAL_SAFETY_PROGRAMS,
  ...COORDINATION_PROGRAMS,
  ...INORGANIC_ANALYSIS_PROGRAMS,
  ...REDOX_TITRATION_PROGRAMS,
  ...GAS_GENERATION_PROGRAMS,
  ...PHYSICAL_SOLUTION_PROGRAMS,
  ...LESSON_PROGRAMS,
  warmCopperComplex,
  THIOSULFATE_ACID_PROGRAM,
  FERRIC_HYDROXIDE_ACID_PROGRAM,
  ...ALUMINUM_HYDROXIDE_PROGRAMS,
  ...CURRICULUM_EXPANDED_PROGRAMS,
  ...REAL_WORLD_ELEMENTS_HP_PROGRAMS,
  ironChlorine,
];

// Keep comparison specimens out of automatic free-mixing resolution. A
// spectator-ion variant must never displace a calibrated manual program.
export const ION_GALLERY = buildIonGallery(ALL_HANDCRAFTED_PROGRAMS);
for (const program of ION_GALLERY) sourceProgramThermochemistry(program);

export const PROGRAMS_BY_ID = new Map<string, ReactionProgram>();
for (const p of ALL_HANDCRAFTED_PROGRAMS) {
  sourceProgramThermochemistry(p);
  PROGRAMS_BY_ID.set(p.id.toLowerCase().trim(), p);
}

export function getProgramById(id: string): ReactionProgram | undefined {
  if (!id) return undefined;
  const normalized = id.toLowerCase().trim().replace(/[\s\(\)]/g, '').replace(/\+/g, '_');
  if (PROGRAMS_BY_ID.has(normalized)) return PROGRAMS_BY_ID.get(normalized);

  // Exact ID check
  return PROGRAMS_BY_ID.get(id.toLowerCase().trim());
}

export function getAllHandcraftedPrograms(): ReactionProgram[] {
  return ALL_HANDCRAFTED_PROGRAMS;
}
