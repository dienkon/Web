import { describe, expect, it } from 'vitest';
import { observations } from '../../../docs/plan-2026-12-14/lab-observations.json';
import { runSimulationCycle } from '../chemistry/reactions/engine';
import type { SubstanceQuantity } from '../types/chemistry';
import type { EquipmentState } from '../types/equipment';
import { stepLabWorld } from '../engine/labWorldStep';
import { DEFAULT_PPE_STATE } from '../engine/safetyEngine2D';

const aqueous = (formula: string, moles: number, molarMass: number): SubstanceQuantity =>
  ({ formula, moles, mass_g: moles * molarMass, state: 'aq' });
const water = (mass_g: number): SubstanceQuantity =>
  ({ formula: 'H2O', moles: mass_g / 18.015, mass_g, state: 'l' });
const molesOf = (contents: SubstanceQuantity[], name: string) =>
  contents.filter(c => c.formula === name).reduce((n, c) => n + c.moles, 0);

describe('2D replay of the recorded 3D practice inputs', () => {
  it.each(observations.hot_plate)('residual energy on an unpowered plate, contact=$contact', ({ contact, plate_c, delivered_J }) => {
    const plate: EquipmentState = {
      id:'plate', type:'hot_plate', name:'Plate', name_vi:'Bếp', isContainer:false,
      x:200, y:400, width:180, height:100, temperature_c:150, isOn:false, setPoint_c:150,
      capacity_ml:0, volume_ml:0, mass_g:0, contents:[], ph:7,
    };
    const vessel: EquipmentState = {
      ...plate, id:'sample', type:'beaker', isContainer:true, name:'Water', name_vi:'Nước',
      x:contact ? 220 : 800, y:240, width:140, height:160, temperature_c:25,
      capacity_ml:100, volume_ml:5, mass_g:55, tare_g:50, contents:[water(5)],
    };
    const { patch } = stepLabWorld({
      equipment:{plate,sample:vessel}, realtimeKinetics:true, simTimeScale:1,
      activePour:null, activePourVfx:null, activeExternalDoses:[], workbenchEscapedGas_g:{},
      spillPuddles:[], safetyAlerts:[], ppe:DEFAULT_PPE_STATE,
    }, .1);
    expect(patch.equipment.plate.temperature_c).toBeCloseTo(plate_c, 8);
    const cooled = 25 + 125 * Math.exp(-1.2 * .1 / 400);
    expect((cooled - patch.equipment.plate.temperature_c) * 400).toBeCloseTo(delivered_J, 8);
    expect(patch.equipment.sample.temperature_c > 25).toBe(contact);
    expect(patch.equipment.plate.isOn).toBe(false);
  });

  it.each(observations.acid_base_titration)('strong acid titration at $drops drops', ({ drops, pH, volume_ml }) => {
    const acid = .02 * .1;
    const base = drops * .00005 * .1;
    const volume = 20 + .1 + drops * .05;
    expect(volume).toBeCloseTo(volume_ml, 9);
    const result = runSimulationCycle([
      water(volume - acid * 36.46 - base * 40 - .0003),
      aqueous('phenolphthalein', 1e-6, 300),
      aqueous('HCl', acid, 36.46),
      ...(base ? [aqueous('NaOH', base, 40)] : []),
    ], volume, 25);
    const remaining = (acid - base) / (volume / 1000);
    const ideal = Math.abs(remaining) < 1e-12 ? 7
      : remaining > 0 ? -Math.log10(remaining) : 14 + Math.log10(-remaining);
    expect(result.finalPh).toBeCloseTo(ideal, 2);
    expect(Math.abs(result.finalPh - pH)).toBeLessThan(.02);
    expect(molesOf(result.updatedContents, 'HCl')).toBeCloseTo(Math.max(0, acid - base), 9);
    expect(molesOf(result.updatedContents, 'NaOH')).toBeCloseTo(Math.max(0, base - acid), 9);
    expect(molesOf(result.updatedContents, 'NaCl')).toBeCloseTo(Math.min(acid, base), 9);
    expect(result.hasPrecipitate).toBe(false);
  });

  it.each(observations.agcl_curdy_precipitation)('silver chloride with pour=$pour', ({ pour, solid_g }) => {
    const amount = .025 * .1;
    const silver = aqueous('AgNO3', amount, 169.87);
    const salt = aqueous('NaCl', amount, 58.44);
    const volume = pour ? 50 : 25;
    const result = runSimulationCycle([
      water(volume - silver.mass_g - (pour ? salt.mass_g : 0)), silver, ...(pour ? [salt] : []),
    ], volume, 25);
    const solid = result.updatedContents.find(c => c.formula === 'AgCl' && c.state === 's');
    expect(result.hasPrecipitate).toBe(pour);
    expect(solid?.moles ?? 0).toBeCloseTo(pour ? amount : 0, 8);
    expect(solid?.mass_g ?? 0).toBeCloseTo(solid_g, 3);
    expect(molesOf(result.updatedContents, 'AgNO3')).toBeCloseTo(pour ? 0 : amount, 9);
    expect(molesOf(result.updatedContents, 'NaNO3')).toBeCloseTo(pour ? amount : 0, 9);
  });
});
