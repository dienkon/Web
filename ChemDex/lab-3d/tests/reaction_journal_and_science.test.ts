import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { lookupReactionScienceDetail, getSubstanceScienceSummary } from '../src/data/reactionScienceData';
import { parseEquationSides } from '../src/engine/reactionJournal';

describe('Multi-Reaction Chronological Journal & Scientific Data Enrichment', () => {
  beforeEach(() => {
    useAppStore.getState().resetWorkbench();
  });

  it('pushes multiple distinct reactions across vessels into reactionHistory with full scientific metadata', async () => {
    // Reaction #1 in beaker_1: Fe + CuSO4 -> FeSO4 + Cu
    await useAppStore.getState().mixSubstances('beaker_1', 'CuSO4', 40);
    await useAppStore.getState().mixSubstances('beaker_1', 'Fe', 1.0);

    // Reaction #2 in flask_1: Na + H2O -> NaOH + H2
    await useAppStore.getState().mixSubstances('flask_1', 'H2O', 60);
    await useAppStore.getState().mixSubstances('flask_1', 'Na', 0.15);

    const history = useAppStore.getState().reactionHistory;
    expect(history.length).toBeGreaterThanOrEqual(2);
    // Newest first (#2 then #1)
    expect(history[0].sequence).toBeGreaterThan(history[1].sequence);
    expect(history[0].vesselId).toBe('flask_1');
    expect(history[1].vesselId).toBe('beaker_1');

    // Enriched scientific data present
    const naEntry = history.find(e => e.vesselId === 'flask_1')!;
    expect(naEntry.deltaH_kJ).toBe(-368);
    expect(naEntry.mechanism_vi).toContain('Leidenfrost');
    expect(naEntry.reactants).toContain('Na');
    expect(naEntry.products).toContain('H2');

    const feEntry = history.find(e => e.vesselId === 'beaker_1')!;
    expect(feEntry.deltaH_kJ).toBe(-152);
    expect(feEntry.mechanism_vi).toContain('Cu²⁺');
  });

  it('parses balanced equations and supplies crystal/bond & physical constant summaries for species', () => {
    const sides = parseEquationSides('2Na(s) + 2H2O(l) -> 2NaOH(aq) + H2↑');
    expect(sides.reactants).toEqual(['Na', 'H2O']);
    expect(sides.products).toEqual(['NaOH', 'H2']);

    const naInfo = getSubstanceScienceSummary('Na');
    expect(naInfo.crystalOrBond_vi).toContain('BCC');
    expect(naInfo.physicalConstants_vi).toContain('Mohs 0.5');

    const cuInfo = getSubstanceScienceSummary('Cu');
    expect(cuInfo.crystalOrBond_vi).toContain('FCC');
    expect(cuInfo.physicalConstants_vi).toContain('1084.6');

    const pbi2Detail = lookupReactionScienceDetail('pbi2_golden_rain', 'Pb(NO3)2 + 2KI -> PbI2 + 2KNO3');
    expect(pbi2Detail?.mechanism_vi).toContain('lục phương');
  });

  it('clears reaction journal cleanly on clearReactionHistory and resetWorkbench', async () => {
    await useAppStore.getState().mixSubstances('beaker_1', 'H2O', 50);
    await useAppStore.getState().mixSubstances('beaker_1', 'Na', 0.1);
    expect(useAppStore.getState().reactionHistory.length).toBeGreaterThan(0);

    useAppStore.getState().clearReactionHistory();
    expect(useAppStore.getState().reactionHistory).toHaveLength(0);
  });
});
