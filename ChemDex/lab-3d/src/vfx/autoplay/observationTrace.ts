import { ironEquilibrium } from '../../science/indicatorExperiments';
import { goldenRainInventory } from '../../science/goldenRainProtocol';
import { cachedAqueousEquilibrium } from '../../science/aqueousEquilibrium';
import { gallerySaturation } from '../../science/gallerySaturation';
import type { AutoExperiment } from './AutoExperiment';

import { titrations as acidBase } from './wetProtocols';
export { acidBase };

const solids: Record<string, string> = {
  agno3_nacl: 'AgCl trắng, dạng bông',
  cuso4_naoh: 'Cu(OH)₂ xanh lam, dạng keo',
  fecl3_naoh: 'Fe(OH)₃ nâu đỏ',
  alcl3_naoh: 'Al(OH)₃ trắng, dạng keo',
  cuso4_nh3: 'Cu(OH)₂ xanh nhạt',
  fe_cuso4: 'đồng đỏ trên bề mặt sắt',
  cu_agno3: 'tinh thể bạc trên bề mặt đồng',
};

function solidLabel(e: AutoExperiment) {
  const pair = e.program.chemistry.ionPair;
  return pair ? e.program.chemistry.species[2].formula + ' ' + pair.appearance : solids[e.id];
}

export function observationTarget(e: AutoExperiment) {
  if (e.material) return e.material.focus.prompt;
  if (e.dissolution) return 'Theo dõi phần rắn còn lại và độ thay đổi nhiệt độ';
  if (acidBase.has(e.id)) return 'Đối chiếu pH ban đầu, lúc thêm một nửa và khi thêm hết bazơ';
  if (e.id === 'iodine_clock') return 'Đo từ lúc iodat tiếp xúc bisulfit đến khi mẫu xanh đen';
  if (e.id === 'fecl3_kscn') return 'So sánh màu dung dịch FeCl₃ với màu sau từng lần thêm SCN⁻';
  if (e.id === 'cuso4_nh3') return 'So sánh lượng keo trước và sau khi thêm NH₃ dư';
  if (e.program.chemistry.ionPair) return 'Phân biệt ' + solidLabel(e) + ' với màu dung dịch phía trên';
  if (solids[e.id]) return 'Tìm dấu hiệu tạo ' + solids[e.id];
  if (e.id === 'i2_starch') return 'Theo dõi màu phức iốt với hồ tinh bột';
  if (e.program.chemistry.representation === 'indicator') return 'Đối chiếu màu chỉ thị với pH của mẫu';
  if (e.acidDilution || e.program.chemistry.representation === 'dilution') return 'So sánh nhiệt độ và thể tích trước và sau khi pha loãng';
  if (e.coldLight) return 'Theo dõi ánh sáng xanh xuất hiện và tắt dần';
  const products = e.program.chemistry.species.filter(s => s.role === 'product');
  const phases = products.filter(s => s.phase === 's' || s.phase === 'g')
    .map(s => s.formula + (s.phase === 'g' ? ' (khí)' : ' (rắn)'));
  if (phases.length) return 'Theo dõi sự hình thành ' + phases.join(', ');
  if (e.flameTest) return 'Đối chiếu màu phát xạ của mẫu trong ngọn lửa';
  const reactants = e.program.chemistry.species.filter(s => s.role === 'reactant').map(s => s.formula);
  if (products.some(s => s.formula === 'H2O') && e.donors.some(d => d.row.phase === 'aq'))
    return 'Đối chiếu pH và nhiệt độ của mẫu sau khi trộn';
  return reactants.length ? 'Theo dõi biến đổi của ' + reactants.join(' và ') : 'Theo dõi màu mẫu sau khi trộn';
}

/** Record transitions on the simulation clock, independently of HUD refresh or playback speed. */
export class ObservationTrace {
  private solventTemperature?: number;
  dissolved_g = 0;
  private ironArrival?: { time: number; label: string };
  readonly indicatorSamples: { label: string; color: string; ph: number; appearance: string }[] = [];
  readonly phCurve: { fraction: number; volume_ml: number; ph: number }[] = [];
  readonly events: { time: number; text: string }[] = [];
  private readonly recorded = new Set<string>();
  private start?: number;
  private end?: number;
  private peak = 0;
  firstContact?: { q: number; ksp: number };
  firstDoseMass_g?: number;
  readonly drops: { time: number; volume_ml: number; ratio?: number; solid_g?: number }[] = [];

  private materialDrop?: { time: number; number: number; formula: string };

  // Sample after the liquid reaches the receiver, before any ion is consumed.
  beforeContact(e: AutoExperiment) {
    if (!e.dropperActive || e.donorIndex !== e.donors.length - 2) return;
    const d = e.donors[e.donorIndex];
    if (e.material && d.row.formula === e.donors.at(-1)?.row.formula)
      this.materialDrop = { time: e.elapsed, number: Math.round(d.fraction * (d.dropSchedule?.count ?? 0)), formula: d.row.formula };
    if (!e.assay) return;
    const state = e.program.chemistry.ionPair ? gallerySaturation(e.program, e.sample.contents, e.sample.volume_ml) : null;
    if (state && !this.firstContact) this.firstContact = { q: state.q, ksp: state.ksp };
    this.drops.push({ time: e.elapsed, volume_ml: d.solutionVolume_ml * d.fraction,
      ratio: state ? state.q / state.ksp : undefined });
  }

  private mark(e: AutoExperiment, key: string, text: string) {
    if (this.recorded.has(key)) return;
    this.recorded.add(key);
    this.events.push({ time: e.elapsed, text });
  }

  update(e: AutoExperiment) {
    e.procedure?.update(e);
    const v = e.sample;
    const d = e.donors[e.donorIndex];
    if (e.flameTest) {
      if (e.flame && e.phase === 'prepare') this.mark(e, 'blank', 'Vòng dây sạch · Màu nền của ngọn lửa');
      if (d.fraction === 1) this.mark(e, 'salt', 'Vòng dây đã lấy mẫu ' + d.row.formula);
      if (e.flameSignal > 0) this.mark(e, 'color', 'Màu phát xạ · ' + e.flameAppearance.observation);
      if (e.phase === 'observe') this.mark(e, 'off', 'Đã tắt đèn và kết thúc phát xạ');
      return;
    }
    if (d && d.fraction > 0 && !this.recorded.has('dose' + e.donorIndex)) {
      this.mark(e, 'dose' + e.donorIndex, 'Tiếp nhận ' + d.row.formula);
      if (e.id === 'iodine_clock' && d.row.formula === 'KIO3') this.start = e.elapsed;
    }
    if (e.material) {
      const m = e.material;
      m.update(e);
      const p = m.current;
      if (e.copperSalt) {
        const r = e.recovery;
        if (r && !this.recorded.has('basin')) this.mark(e,'basin','Chuyển dịch lọc vào chén cô cách thủy · Không đun cạn');
        if (r?.concentrated && !this.recorded.has('saturated'))
          this.mark(e,'saturated','Đạt bão hòa ở 60 °C · Tắt nhiệt · Đã bay hơi ' + r.evaporated.toFixed(2) + ' g nước');
        if (r && r.crystalMg >= 1 && !this.recorded.has('hydrate'))
          this.mark(e,'hydrate','Tinh thể xanh đạt 1 mg trong mô hình · ' + v.temperature_c.toFixed(1) + ' °C');
        if (r && e.phase === 'observe' && !this.recorded.has('harvest'))
          this.mark(e,'harvest',r.summary + ' · Nước trong tinh thể ' + (r.boundWater*1000).toFixed(1) + ' mg');
        if (e.phase === 'warm') this.mark(e, 'warming', 'Bắt đầu làm ấm dung dịch axit');
        if (e.phase === 'carry' && e.donorIndex === 2 && !this.recorded.has('warmed'))
          this.mark(e, 'warmed', 'Tắt đế điện ở ' + v.temperature_c.toFixed(1) + ' °C · Bắt đầu khuấy');
        if (e.phase === 'carry' && e.donorIndex > 2 && !this.recorded.has('clear' + e.donorIndex))
          this.mark(e, 'clear' + e.donorIndex, 'Phần ' + (e.donorIndex - 2) + ' đã tan gần hết · CuO còn dưới 0,01 mg');
        if (e.phase === 'filter' && !this.recorded.has('excess'))
          this.mark(e, 'excess', 'Bột đen còn dư sau khi khuấy · ' + m.inputText);
        if (e.filterCake && !this.recorded.has('cake'))
          this.mark(e, 'cake', 'Lọc lý tưởng · Giấy giữ ' + (e.filterCake.mass_g * 1000).toFixed(2) + ' mg CuO đen · Dịch lọc xanh');
      }
      if (e.esterConversion !== undefined && e.phase === 'react' && !this.recorded.has('warm'))
        this.mark(e, 'warm', 'Mẫu đạt ' + v.temperature_c.toFixed(1) + ' °C · Mức chuyển hóa minh họa ' + Math.round(100 * e.esterConversion) + '%');
      if (e.directAluminate && p.remaining + p.formed > 0 && !this.recorded.has('alkaline')) {
        const base = v.contents.find(c => c.formula === 'NaOH' && c.phase === 'aq');
        if (base && base.moles > 0 && e.stirringDrive > 0)
          this.mark(e, 'alkaline', 'Muối nhôm vào dung dịch kiềm đang khuấy · NaOH còn ' + (base.moles*1000).toPrecision(3) + ' mmol');
      }
      const dose = this.materialDrop;
      if (dose && e.elapsed - dose.time >= .5 - 1e-9) {
        this.mark(e, 'aliquot' + dose.number, 'Sau giọt ' + dose.number + ' ' + dose.formula + ' khoảng 0,5 s · ' + m.description);
        this.materialDrop = undefined;
      }
      if (p.solidMg > .001 && !this.recorded.has('stock')) this.mark(e, 'stock', m.inputText);
      if (p.formed >= .001 && !this.recorded.has('formed'))
        this.mark(e, 'formed', 'Mốc 1 µmol · ' + m.outputText);
      if (p.formed >= .5 * m.theoretical && !this.recorded.has('halfYield'))
        this.mark(e, 'halfYield', 'Đạt ít nhất một nửa lượng theo tỉ lượng · ' + m.description);
      if (e.phase === 'observe' && p.formed > 0 && !this.recorded.has('result'))
        this.mark(e, 'result', 'Kết quả mô hình · ' + m.description);
    }
    if (e.coldLight) {
      if (e.coldLightPower > .001) this.mark(e, 'lightOn', 'Bắt đầu phát sáng xanh trong mô phỏng');
      if (e.coldLightPower > .8) this.mark(e, 'bright', 'Ánh sáng vượt 80% thang hiển thị');
      if (this.recorded.has('lightOn') && e.coldLightPower <= .001) this.mark(e, 'lightOff', 'Ánh sáng đã tắt theo ngưỡng hiển thị');
    }
    if (e.id === 'i2_starch' && v.liquidColor === '#0f172a' && v.contents.some(c => c.formula === 'Starch' && c.moles > 0)
      && v.contents.some(c => c.formula === 'I2' && c.moles > 0))
      this.mark(e, 'starchColor', 'Iốt tiếp xúc hồ tinh bột · Mẫu chuyển xanh đen');
    if (e.oxalateTitration && e.phase==='carry' && d?.metering && !this.recorded.has('oxalateWarm'))
      this.mark(e,'oxalateWarm','Mẫu oxalat đã làm ấm · '+v.temperature_c.toFixed(1)+' °C · Mở buret sau khi tắt đế điện');
    if (e.id === 'iodine_clock' && this.start !== undefined && this.end === undefined && v.liquidColor === '#0f172a') {
      this.end = e.elapsed;
      this.mark(e, 'clock', this.clockText(e));
    }
    if (e.dissolution && e.donorIndex > 0) {
      const solid = e.donors[1];
      if (this.solventTemperature === undefined && e.phase === 'carry') {
        this.solventTemperature = v.temperature_c;
        this.mark(e, 'solvent', 'Trước khi thêm chất rắn · ' + v.temperature_c.toFixed(2) + ' °C');
      }
      this.dissolved_g = v.contents.reduce((sum,c) => c.formula === solid.row.formula && c.phase === 'aq'
        && (!c.location || c.location === 'bulk') ? sum + c.mass_g : sum, 0);
      const ratio = this.dissolved_g / solid.totalMass_g;
      if (ratio >= .5) this.mark(e, 'half', 'Đã tan ít nhất một nửa · ' + this.live(e));
      if (e.phase === 'observe') this.mark(e, 'end', 'Sau khi khuấy · ' + this.live(e));
    }
    if (e.id === 'fecl3_kscn' && d?.row.formula === 'KSCN') {
      const count = d.liquidDrops?.filter(drop => drop.arrived).length ?? 0;
      const label = count ? 'Giọt ' + count : d.fraction === 1 ? 'Sau phần KSCN còn lại' : '';
      if (label && this.ironArrival?.label !== label) this.ironArrival = { time: e.elapsed, label };
      if (label && this.ironArrival && e.elapsed - this.ironArrival.time >= .5 - 1e-9 && !this.recorded.has('iron' + label)) {
        const eq = ironEquilibrium(v);
        if (eq && eq.complex > 0) this.mark(e, 'iron' + label, label + ' (+0,5 s) · [FeSCN]²⁺ ≈ '
          + (eq.complex * 1e6 / v.volume_ml).toFixed(3) + ' mmol/L');
      }
    }
    if (e.dyeTest && d && v.phModel && v.liquidColor && e.donorIndex === e.donors.length - 1) {
      const n = d.liquidDrops?.filter(drop => drop.arrived).length ?? 0;
      if (n === this.indicatorSamples.length) {
        const [low, high, acidic, middle, basic] = e.dyeTest;
        const appearance = v.ph < low ? acidic : v.ph > high ? basic : middle;
        const label = n === 0 ? 'Trước khi thêm ' + d.row.formula : 'Giọt ' + n;
        this.indicatorSamples.push({ label, color: v.liquidColor, ph: v.ph, appearance });
        this.mark(e, 'dye' + n, label + ' · pH ≈ ' + v.ph.toFixed(2) + ' · ' + appearance);
      }
    }
    if (acidBase.has(e.id) && e.donorIndex === e.donors.length - 1 && d &&
      (e.phase === 'carry' || e.phase === 'dose' || e.phase === 'return')) {
      const last = this.phCurve.at(-1);
      if (!last || d.fraction > last.fraction) {
        const eq = cachedAqueousEquilibrium(v.contents, v.volume_ml, 25);
        if (eq) {
          const volume_ml = d.solutionVolume_ml * d.fraction;
          this.phCurve.push({ fraction: d.fraction, volume_ml, ph: eq.ph });
          const label = !last ? 'Trước khi thêm bazơ' : d.fraction === 1 ? 'Đã thêm hết bazơ'
            : last.fraction < .5 && d.fraction >= .5 ? 'Khoảng nửa lượng bazơ' : '';
          if (d.metering && last && d.fraction < 1) {
            const n = d.liquidDrops?.filter(x=>x.arrived).length ?? 0;
            if (n>=120) this.mark(e,'fine'+n,(n===120?'Chuyển sang nhỏ giọt':'Giọt tinh chỉnh '+(n-120)) + ' · ' + volume_ml.toFixed(3) + ' mL · pH ≈ '+eq.ph.toFixed(2));
            if(e.id==='h3po4_naoh') for(const part of [1,2]) if(last.fraction<part/3 && d.fraction>=part/3)
              this.mark(e,'phosphate'+part,'Gần nấc '+part+' · '+volume_ml.toFixed(3)+' mL · pH ≈ '+eq.ph.toFixed(2));
          }
          if (label) this.mark(e, label, label + ' · ' + volume_ml.toFixed(3) + ' mL · pH ở 25 °C ≈ ' + eq.ph.toFixed(2));
        }
      }
    }
    if (e.acidDilution && e.donorIndex === 1 && d) {
      const count = d.liquidDrops?.filter(drop => drop.arrived).length ?? 0;
      if (e.phase === 'carry' && e.stirringDrive > .29) this.mark(e, 'water', 'Nước trước khi thêm axit · ' + v.temperature_c.toFixed(2) + ' °C');
      if (count) this.mark(e, 'heat' + count, 'Giọt axit ' + count + ' · ' + v.temperature_c.toFixed(2) + ' °C');
    }
    const mass = v.precipitateAmount_g ?? 0;
    this.peak = Math.max(this.peak, mass);
    if (mass > 1e-6 && !this.recorded.has('solid')) {
      const label = solidLabel(e) ?? v.precipitateSubstance;
      if (label) this.mark(e, 'solid', 'Xuất hiện ' + label + ' · ' + (mass * 1000).toPrecision(3) + ' mg pha rắn');
      else this.mark(e, 'solid', 'Pha rắn ghi nhận trong mẫu · ' + (mass * 1000).toPrecision(3) + ' mg');
    }
    if (e.protocol === 'golden-rain' && this.recorded.has('solid')) {
      const rain = goldenRainInventory(v);
      if (e.phase === 'cool' && rain.clear)
        this.mark(e, 'clear', 'Tắt gia nhiệt, dung dịch trong theo ngưỡng mô hình · ' + v.temperature_c.toFixed(1) + ' °C');
      if (e.phase === 'cool' && rain.plates_g > 1e-6)
        this.mark(e, 'plates', 'PbI₂ tái kết tinh thành phiến khi nguội · ' + v.temperature_c.toFixed(1) + ' °C');
      if (e.phase === 'settle')
        this.mark(e, 'cold', 'Sau khi nguội · ' + (rain.plates_g * 1000).toPrecision(3) + ' mg phiến PbI₂ ở ' + v.temperature_c.toFixed(1) + ' °C');
    }
    // Compare each aliquot at the same age, before the next scheduled
    // drop (minimum period 0.6 s), including the last one during withdrawal.
    const drop = this.drops.at(-1);
    if (drop && drop.solid_g === undefined && e.elapsed - drop.time >= .5 - 1e-9) drop.solid_g = mass;
    if (drop?.solid_g !== undefined && e.phase === 'return' && e.donorIndex === e.donors.length - 2
      && this.firstDoseMass_g === undefined) {
      this.firstDoseMass_g = mass;
      this.mark(e, 'firstDose', 'Sau phần nhỏ giọt đầu · ' + (mass * 1000).toPrecision(3) + ' mg kết tủa.');
    }
    if (e.id === 'cuso4_nh3' && this.peak > 1e-5 && mass < 1e-7 && v.contents.some(c => c.formula === '[Cu(NH3)4]SO4' && c.moles > 0))
      this.mark(e, 'complex', 'Keo tan, dung dịch phức đồng(II) xanh đậm.');
    if (v.gasFlux) {
      for (const name in v.gasFlux.generated_mol_s) {
        if (v.gasFlux.generated_mol_s[name] > 1e-10)
          this.mark(e, 'gas:' + name, 'Bắt đầu sinh khí ' + name);
      }
    }
    if (e.phase === 'settle' && e.settledFraction >= 0.5) this.mark(e, 'bed', e.settlingScale > 1 ? 'Ít nhất một nửa lượng kết tủa đã lắng (tua nhanh).' : 'Ít nhất một nửa lượng kết tủa đã lắng.');
  }

  private clockText(e: AutoExperiment) {
    if (this.start === undefined) return 'Chuẩn bị bisulfit và hồ tinh bột trước khi thêm iodat.';
    const seconds = ((this.end ?? e.elapsed) - this.start).toFixed(2);
    return this.end === undefined ? 'Đã trộn ' + seconds + ' s · Theo dõi màu hồ tinh bột.'
      : 'Mẫu chuyển xanh đen sau ' + seconds + ' s kể từ lúc iodat tiếp xúc bisulfit.';
  }

  live(e: AutoExperiment) {
    if (e.recovery) return e.recovery.summary;
    if (e.material && e.material.current.formed > 0) return e.material.description;
    if (this.recorded.has('starchColor')) return 'Mẫu chứa iốt và hồ tinh bột đã chuyển xanh đen.';
    if (e.id === 'iodine_clock') return this.clockText(e);
    if (e.acidDilution) return e.donorIndex === 0 ? 'Cho nước vào bình trước. Không đổ nước vào axit đặc.'
      : 'Nhiệt độ trung bình của mẫu · ' + e.sample.temperature_c.toFixed(2) + ' °C.';
    if (e.id === 'fecl3_kscn') {
      const eq = ironEquilibrium(e.sample);
      if (eq && eq.complex > 0) return 'Phức đỏ [FeSCN]²⁺ · ' + (eq.complex * 1e6 / e.sample.volume_ml).toFixed(3) + ' mmol/L.';
    }
    if (e.dissolution && this.solventTemperature !== undefined) {
      const change = e.sample.temperature_c - this.solventTemperature;
      return (this.dissolved_g * 1000).toFixed(2) + ' mg đã tan · ' + e.sample.temperature_c.toFixed(2)
        + ' °C · ΔT ' + (change > 0 ? '+' : '') + change.toFixed(2) + ' °C.';
    }
    const dye = this.indicatorSamples.at(-1);
    if (dye) return 'pH ≈ ' + dye.ph.toFixed(2) + ' · Chỉ thị ' + dye.appearance + '.';
    if (acidBase.has(e.id) && this.phCurve.length) {
      const eq = cachedAqueousEquilibrium(e.sample.contents, e.sample.volume_ml, 25);
      if (eq) return 'pH ước tính ở 25 °C ≈ ' + eq.ph.toFixed(2) + ' · Nhiệt độ mẫu ' + e.sample.temperature_c.toFixed(1) + ' °C.';
    }
    if (this.recorded.has('complex')) return 'Keo đã tan, phức đồng(II) làm dung dịch xanh đậm.';
    const mass = e.sample.precipitateAmount_g ?? 0;
    const label = solidLabel(e);
    if (mass > 1e-6 && label) {
      if (e.id === 'cuso4_nh3' && mass < this.peak * 0.95) return 'Lượng keo giảm khi NH₃ tạo phức với đồng(II).';
      return 'Quan sát ' + label + ' · ' + (mass * 1000).toPrecision(3) + ' mg.';
    }
    if (e.program.chemistry.ionPair && this.firstContact && !this.recorded.has('solid'))
      return 'Đang theo dõi độ đục tại điểm tiếp xúc.';
    return '';
  }
}
