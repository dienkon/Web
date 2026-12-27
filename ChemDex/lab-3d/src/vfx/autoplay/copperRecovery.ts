import type { VesselState } from '../../types/chemistry';

// Teixeira et al., Blues on the Rocks, appendix table 2, grams of
// anhydrous equivalent per 100 g total liquid water. No extrapolation.
const data = [[20,.207],[30,.250],[60,.400]];
export function copperSolubility(t: number) {
  if (!Number.isFinite(t) || t < 20 || t > 60) throw Error('Ngoài khoảng độ tan CuSO₄ đã chọn.');
  const i = t > 30 ? 1 : 0;
  const [a,x] = data[i], [b,y] = data[i+1];
  return x + (y-x)*(t-a)/(b-a);
}

// Ideal binary solution, no other solid phases. The trace of acid remaining
// at filtration is carried through, but its effect on activity is neglected.
export class CopperRecovery {
  readonly water;
  readonly salt;
  readonly others;
  readonly initialMass;
  readonly waterMW;
  readonly saltMW;
  readonly stopWater;
  readonly initialVolume;
  evaporated = 0;
  crystals = 0;
  waterLeft: number;
  saturation = 0;
  heat_J = 0;
  constructor(v: VesselState) {
    const water = v.contents.find(c=>c.formula==='H2O' && c.phase==='l');
    const salt = v.contents.find(c=>c.formula==='CuSO4' && c.phase==='aq');
    if (!water || !salt || !(water.moles>0 && salt.moles>0)) throw Error('Thiếu nước hoặc CuSO₄ trong dịch lọc.');
    this.water = {...water};
    this.salt = {...salt};
    this.initialMass = v.mass_g;
    this.initialVolume = v.volume_ml;
    this.others = v.contents.filter(c=>c!==water && c!==salt);
    this.waterMW = water.mass_g/water.moles;
    this.saltMW = salt.mass_g/salt.moles;
    this.waterLeft = water.mass_g;
    this.stopWater = salt.mass_g/copperSolubility(60);
    if (this.stopWater > this.waterLeft) throw Error('Dịch lọc đã quá bão hòa ở 60 °C.');
  }
  get crystalMg() { return this.crystals*(this.saltMW+5*this.waterMW)*1000; }
  get boundWater() { return this.crystals*5*this.waterMW; }
  get dissolved() { return this.salt.moles-this.crystals; }
  get concentrated() { return this.evaporated >= this.water.mass_g-this.stopWater; }
  get summary() {
    return 'CuSO₄·5H₂O ' + this.crystalMg.toFixed(1) + ' mg · CuSO₄ còn tan ' + (1000*this.dissolved).toFixed(3) + ' mmol';
  }
  advance(v: VesselState, dt: number, cooling: boolean, heater: boolean) {
    // Accelerated water bath. Effective heat input, not a measured rate.
    let t = v.temperature_c;
    if (!cooling && heater) {
      const capacity = this.initialMass*4.18 + 35;
      const supplied = 75*dt*40;
      const sensible = Math.min(Math.max(0,60-t)*capacity,supplied);
      t = Math.min(60,t+sensible/capacity);
      const old = this.evaporated;
      this.evaporated = Math.min(this.water.mass_g-this.stopWater, old+(supplied-sensible)/2358);
      this.heat_J += sensible+(this.evaporated-old)*2358;
    } else if (cooling) {
      t = 25+(t-25)*Math.exp(-dt/4);
      if (t<25.05) t=25;
    }
    const s = copperSolubility(t);
    const w = this.water.mass_g-this.evaporated;
    // (mSalt - n M_salt) / (mWater - 5 n M_water) = solubility.
    const n = (this.salt.mass_g-s*w)/(this.saltMW-5*s*this.waterMW);
    this.crystals = cooling ? Math.min(this.salt.moles,w/(5*this.waterMW),Math.max(0,n)) : 0;
    this.waterLeft = w-this.boundWater;
    this.saturation = this.dissolved*this.saltMW/(s*this.waterLeft);
    const contents = [...this.others,
      {...this.water,mass_g:this.waterLeft,moles:this.waterLeft/this.waterMW},
      {...this.salt,mass_g:this.dissolved*this.saltMW,moles:this.dissolved}];
    if (this.crystals>0) contents.push({formula:'CuSO4·5H2O', phase:'s', moles:this.crystals, mass_g:this.crystalMg/1000});
    const volume_ml = this.initialVolume * (this.initialMass-this.evaporated-this.crystalMg/1000)/this.initialMass;
    return {...v, temperature_c:t, mass_g:this.initialMass-this.evaporated, contents,
      substances: contents.map(c=>c.formula), volume_ml, volume:volume_ml/v.capacity_ml,
      liquidColor:this.saturation>.5 ? '#157cc5' : '#439cd7', name:'Chén kết tinh CuSO₄'};
  }
}
