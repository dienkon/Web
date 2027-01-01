import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  analyzeChemicalEquation,
  computeLiveVesselStoichiometry,
  inferElementOxidationStates,
  tokenizeChemicalFormula,
} from '../src/science/equationAnalyzer';
import { ChemicalEquationCard, ChemicalFormula } from '../src/components/ChemicalEquationView';
import type { VesselState } from '../src/types/chemistry';

describe('Chemical Equation Analyzer, Ionic Derivation & Redox Electron Balance', () => {
  it('distinguishes peroxide disproportionation from thermal decomposition', () => {
    const peroxide = analyzeChemicalEquation('2H2O2(aq) -> 2H2O(l) + O2(g)', undefined, 'MnO2');
    expect(peroxide.classification_vi).toBe('Phản ứng tự oxi hóa – khử');
    expect(peroxide.classification_en).toBe('Disproportionation');
    const chlorate = '2KClO3(s) -> 2KCl(s) + 3O2(g)';
    expect(analyzeChemicalEquation(chlorate).classification_en).toBe('Redox Decomposition');
    expect(analyzeChemicalEquation(chlorate, undefined, 't°').classification_en).toBe('Redox Thermal Decomposition');
  });
  it('tokenizes subscripts, superscripts, hydrates, and complex ions while preserving ASCII text', () => {
    const hydrate = tokenizeChemicalFormula('CuSO4·5H2O');
    expect(hydrate.segments.some(s => s.kind === 'sub' && s.value === '4')).toBe(true);
    expect(hydrate.segments.some(s => s.kind === 'dot')).toBe(true);

    const complex = tokenizeChemicalFormula('[Fe(CN)6]^4-(aq)');
    expect(complex.phase).toBe('aq');
    expect(complex.segments.some(s => s.kind === 'sup' && s.value === '4-')).toBe(true);

    const html = renderToStaticMarkup(React.createElement(ChemicalFormula, { formula: 'CuSO4' }));
    expect(html).toContain('<sub');
    expect(html.replace(/<[^>]+>/g, '')).toBe('CuSO4');
  });

  it('infers textbook oxidation states across salts, oxyanions, peroxides, and elements', () => {
    expect(inferElementOxidationStates('Zn').Zn).toBe(0);
    expect(inferElementOxidationStates('KMnO4').Mn).toBe(7);
    expect(inferElementOxidationStates('K2Cr2O7').Cr).toBe(6);
    expect(inferElementOxidationStates('HNO3').N).toBe(5);
    expect(inferElementOxidationStates('NO2').N).toBe(4);
    expect(inferElementOxidationStates('NO').N).toBe(2);
    expect(inferElementOxidationStates('H2O2').O).toBe(-1);
  });

  it('automatically derives complete ionic, net ionic, and spectator ions for precipitation and neutralization', () => {
    const precip = analyzeChemicalEquation('BaCl2(aq) + Na2SO4(aq) -> BaSO4(s)↓ + 2NaCl(aq)');
    expect(precip.isRedox).toBe(false);
    expect(precip.netIonic).toBeTruthy();
    expect(precip.netIonic).toContain('Ba²⁺');
    expect(precip.netIonic).toContain('SO₄²⁻');
    expect(precip.netIonic).toContain('BaSO₄');
    expect(precip.spectatorIons).toEqual(expect.arrayContaining(['Na⁺', 'Cl⁻']));

    const neutral = analyzeChemicalEquation('HCl(aq) + NaOH(aq) -> NaCl(aq) + H2O(l)');
    expect(neutral.netIonic).toContain('H⁺');
    expect(neutral.netIonic).toContain('OH⁻');
    expect(neutral.netIonic).toContain('H₂O');
    expect(neutral.classification_vi.toLowerCase()).toContain('trung hòa');
  });

  it('identifies oxidizing/reducing agents and electron half-processes in redox equations', () => {
    const disp = analyzeChemicalEquation('Zn(s) + CuSO4(aq) -> ZnSO4(aq) + Cu(s)');
    expect(disp.isRedox).toBe(true);
    expect(disp.reducingAgent).toBe('Zn');
    expect(disp.oxidizingAgent).toBe('CuSO₄');
    expect(disp.redoxSteps.some(s => s.element === 'Zn' && s.fromOx === 0 && s.toOx === 2)).toBe(true);
    expect(disp.redoxSteps.some(s => s.element === 'Cu' && s.fromOx === 2 && s.toOx === 0)).toBe(true);

    const permanganate = analyzeChemicalEquation(
      '2KMnO4 + 5H2C2O4 + 3H2SO4 -> K2SO4 + 2MnSO4 + 10CO2↑ + 8H2O'
    );
    expect(permanganate.isRedox).toBe(true);
    expect(permanganate.oxidizingAgent).toBe('KMnO₄');
    expect(permanganate.redoxSteps.some(s => s.element === 'Mn' && s.fromOx === 7 && s.toOx === 2)).toBe(true);
  });

  it('extracts inline arrow conditions and exports clean LaTeX and Unicode strings', () => {
    const heated = analyzeChemicalEquation('Cu(OH)2 —(t°)→ CuO↓ + H2O');
    expect(heated.condition).toBe('t°');
    expect(heated.latexText).toContain('\\xrightarrow{t^\\circ}');
    expect(heated.unicodeText).toContain('Cu(OH)₂');

    const rev = analyzeChemicalEquation('FeCl3 + KSCN ⇌ [Fe(SCN)]Cl2 + KCl');
    expect(rev.isReversible).toBe(true);
    expect(rev.latexText).toContain('\\rightleftharpoons');
  });

  it('computes live stoichiometry rows from vessel ledger contents and renders ChemicalEquationCard cleanly', () => {
    const eq = analyzeChemicalEquation('AgNO3(aq) + NaCl(aq) -> AgCl(s)↓ + NaNO3(aq)');
    const mockVessel: Pick<VesselState, 'contents'> = {
      contents: [
        { formula: 'NaCl', phase: 'aq', moles: 0.002, mass_g: 0.1169 },
        { formula: 'AgCl', phase: 's', moles: 0.001, mass_g: 0.1433 },
      ],
    };
    const rows = computeLiveVesselStoichiometry(eq, mockVessel);
    expect(rows).toHaveLength(4);
    expect(rows.find(r => r.formula === 'AgCl')?.currentMoles).toBeCloseTo(0.001, 6);

    const cardHtml = renderToStaticMarkup(
      React.createElement(ChemicalEquationCard, {
        equation: 'Zn + CuSO4 -> ZnSO4 + Cu',
        deltaH_kJ: -218.7,
        vessel: mockVessel,
        language: 'vi',
      })
    );
    expect(cardHtml.toLowerCase()).toContain('oxi hóa');
    expect(cardHtml).toContain('-218.7');
  });
});

it('does not cross-pair spectator chloride and chlorate during precipitation', () => {
  const eq = 'AgClO3(aq) + CsCl(aq) → AgCl(s) + CsClO3(aq)';
  expect(analyzeChemicalEquation(eq).redoxSteps).toEqual([]);
  const result = analyzeChemicalEquation(eq, undefined, undefined, 'precipitation');
  expect(result.classification_en).toBe('Precipitation');
  expect(result.isRedox).toBe(false);
  expect(analyzeChemicalEquation('Cl2 + 2NaOH → NaCl + NaClO + H2O').isRedox).toBe(true);
});
