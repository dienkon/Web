import { practicals, type PracticalKey } from '../data/schoolPracticals.ts';

// Each integer is a stable, inspectable bench state. Intermediate states
// represent the fraction of a physical operation, not elapsed SI seconds.
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export type BenchRun = { key: PracticalKey; cursor: number; goal: number; option: boolean };
export const startRun = (key: PracticalKey, option = true): BenchRun => ({ key, cursor: 0, goal: 0, option });
export function seekRun(run: BenchRun, x: number) {
  const cursor = Number.isFinite(x)
    ? Math.max(0, Math.min(practicals[run.key].actions.length, x))
    : run.cursor;
  return { ...run, cursor, goal: cursor };
}
export function playRun(run: BenchRun, all = false) {
  const n = practicals[run.key].actions.length;
  const cursor = run.cursor >= n ? 0 : run.cursor;
  return { ...run, cursor, goal: all ? n : Math.floor(cursor) + 1 };
}
export function advanceRun(run: BenchRun, dt: number) {
  if (!Number.isFinite(dt) || dt <= 0 || run.cursor >= run.goal) return run;
  const duration = ['column', 'rust', 'zinc', 'distill', 'brine'].includes(run.key) ? 3.2 : 2.2;
  return { ...run, cursor: Math.min(run.goal, run.cursor + dt / duration) };
}
export function switchRun(run: BenchRun, option: boolean) {
  // Replacing a reagent is a fresh comparison. Reversing voltmeter leads
  // or changing the series connection preserves the measuring stage.
  return run.key === 'reference' || run.key === 'lemon' ? { ...run, option } : startRun(run.key, option);
}
export type Sample = {
  name: string;
  fill: number;
  color: string;
  opacity: number;
  top?: { height: number; color: string; opacity: number };
  particles?: {
    kind: 'grain' | 'flake' | 'fiber' | 'crystal' | 'film' | 'rust';
    color: string;
    amount: number;
    settled: number;
  };
  foam?: number;
  paper?: string;
  rod?: 'Fe' | 'Zn' | 'Cu' | 'Pt';
  gas?: number;
  flame?: number;
  glow?: number;
};
export const clear = '#d5f3ff';
function tint(a: string, b: string, p: number) {
  const hex = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(hex(a, i) + (hex(b, i) - hex(a, i)) * clamp(p))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
const cup = (name: string, fill = 0.56, color = clear, opacity = 0.22): Sample => ({
  name,
  fill,
  color,
  opacity,
});
const layer = (height: number, color = clear, opacity = 0.3) => ({ height, color, opacity });
const solid = (
  kind: NonNullable<Sample['particles']>['kind'],
  color: string,
  amount: number,
  settled = 1,
) => ({ kind, color, amount: clamp(amount), settled: clamp(settled) });
const purple = '#771098',
  blue = '#1853c5',
  milk = '#fff9e8',
  pink = '#d71964',
  cream = '#ffe58b',
  brick = '#b53f18';
// Atmospheric ethanol-water VLE. Liquid mole fraction, equilibrium vapor
// fraction, boiling point in °C. Perry, Table 13-1, low-ethanol range.
// Integrate ideal differential distillation by withdrawing small portions
// of vapor. Neither azeotrope nor condenser losses are modeled here.
const vaporData = [
  [0, 0, 100],
  [0.019, 0.17, 95.5],
  [0.0721, 0.3891, 89],
  [0.0966, 0.4375, 86.7],
  [0.1238, 0.4704, 85.3],
  [0.1661, 0.5089, 84.1],
];
function interpolate(x: number, col: number) {
  for (let i = 1; i < vaporData.length; i++) {
    const left = vaporData[i - 1],
      right = vaporData[i];
    if (x <= right[0]) return left[col] + ((x - left[0]) * (right[col] - left[col])) / (right[0] - left[0]);
  }
  return vaporData[vaporData.length - 1][col];
}
export function distillation(take: number) {
  const removed = 24 * clamp(take / 24);
  let ethanol = 0;
  for (let n = 0; n < removed; n += 0.25) {
    const liquid = (15 - ethanol) / (100 - n);
    ethanol += interpolate(liquid, 1) * Math.min(0.25, removed - n);
  }
  const remainingFraction = (15 - ethanol) / (100 - removed);
  return { ethanol, distillate: removed, boiling: interpolate(remainingFraction, 2), remainingFraction };
}
export type Observation = {
  crystals_g?: number;
  dissolved_g?: number;
  hydrogen_mol?: number;
  samples: Sample[];
  reading: string;
  volts?: number;
  hours?: number;
  charge?: number;
  distillate?: number;
  ethanol?: number;
  bands?: number[];
  deposit?: number;
};
export function observe(run: BenchRun): Observation {
  const { cursor: x, key, option: on } = run;
  const stage = (i: number) => clamp(x - i);
  const a = stage(0),
    b = stage(1),
    c = stage(2),
    d = stage(3),
    e = stage(4);
  const pulse = (v: number) => 4 * v * (1 - v);
  const result = (reading: string, ...samples: Sample[]) => ({ reading, samples });
  switch (key) {
    case 'chlorine': {
      const fade = 1 - (1 - b) ** 2;
      return result(
        !a ? 'Hai dải giấy màu' : !on ? 'Hai dải khô, còn màu' : b ? 'Giấy ẩm nhạt dần' : 'Cl₂ vàng lục nhạt',
        { ...cup('Khô', 0), paper: pink },
        { ...cup(on ? 'Ẩm' : 'Khô', 0), paper: tint(pink, '#ffffff', on ? fade : 0) },
      );
    }
    case 'soil':
      return result(
        c > 0.8 ? 'pH 4,52 · mẫu đất trong bài' : 'Chưa đọc pH',
        {
          ...cup('Đất và nước', 0.6 * (1 - b), '#925724', 0.5 + 0.38 * a),
          particles: solid('grain', '#674128', 1, 1 - a + b),
        },
        cup('Dịch lọc', 0.6 * b, '#ede2b9', 0.31),
      );
    case 'cabbage':
      return result(
        a ? 'Giấm · muối ăn · ' + (on ? 'kiềm nhẹ' : 'trung tính') : 'Ba dung dịch chưa có chỉ thị',
        ...[pink, '#7037a8', on ? '#1b80b0' : '#7037a8'].map((color, i) =>
          cup(
            ['Giấm', 'NaCl', on ? 'Kiềm' : 'Nước'][i],
            0.48 + 0.05 * a,
            tint(clear, color, a * (0.55 + 0.45 * b)),
            0.22 + 0.48 * a,
          ),
        ),
      );
    case 'distill': {
      const state = distillation(12 * (c + d));
      const take = state.distillate;
      // Approximate additive volumes from pure component molar volumes.
      const portion = (58.4 * state.ethanol + 18.1 * (take - state.ethanol)) / (58.4 * 15 + 18.1 * 85);
      return {
        ...result(
          (b === 1 ? state.boiling.toFixed(1) + ' °C · ' : '') +
            (take
              ? 'Bình hứng · ' +
                take.toFixed(1) +
                ' mmol · ' +
                ((100 * state.ethanol) / take).toFixed(1) +
                '% mol ethanol'
              : 'Mẫu đầu · 15% mol ethanol'),
          { ...cup('Bình đun', 0.66 * (1 - portion)), foam: b * (1 - d) },
          cup('Bình hứng', 0.66 * portion),
        ),
        ...state,
      };
    }
    case 'carrot': {
      const transfer = b * (on ? 0.91 : 0.42),
        emulsion = b * (1 - c),
        drain = 0.37 * d;
      return result(
        d
          ? d === 1
            ? 'Đã thu pha nước'
            : 'Pha nước chảy qua khóa'
          : emulsion > 0.25
            ? 'Nhũ tương tạm thời'
            : a
              ? 'Hexane ở trên'
              : 'Dịch cà rốt',
        {
          ...cup('Phễu chiết', 0.37 - drain, tint('#ec7a13', '#fff3b0', transfer), 0.68 - 0.35 * transfer),
          top: layer(0.35 * a, tint(clear, '#f37005', transfer), 0.27 + 0.5 * transfer),
          foam: emulsion,
        },
        cup('Pha nước', drain, tint('#ec7a13', '#fff3b0', transfer), 0.68 - 0.35 * transfer),
      );
    }
    case 'sugar': {
      // 18 g sucrose in 10 g water before evaporation. Solubility at 20 °C is 2.039 g per gram of water.
      const water = 10 - (on ? 3 : 1) * c;
      const crystals = Math.max(0, 18 - 2.039 * water) * d * d;
      const crystal = crystals / (18 - 2.039 * 7);
      return {
        crystals_g: crystals,
        dissolved_g: 18 - crystals,
        ...result(
          d
            ? crystal
              ? d === 1
                ? 'Tinh thể ở 20 °C · ' + crystals.toFixed(2) + ' g'
                : 'Đang kết tinh'
              : 'Chưa bão hòa ở 20 °C'
            : b
              ? 'Dịch lọc nhạt màu'
              : 'Đường đỏ trong nước',
          {
            ...cup('Dung dịch', 0.68 - (10 - water) * 0.038, tint('#965125', clear, b), 0.59 - 0.34 * b),
            foam: pulse(c),
            particles:
              b < 1
                ? solid('grain', '#202226', a * (1 - b), b)
                : solid('crystal', '#fffdfa', crystal, 0.6 + 0.4 * d),
          },
        ),
      };
    }
    case 'column': {
      const travel = 0.42 * b + 0.31 * c + 0.27 * e;
      const fast = travel / 0.68,
        slow = travel / 0.965;
      return {
        ...result(
          e ? 'Thu dải xanh' : d ? 'Đổi bình hứng' : c ? 'Thu dải cam' : 'Hai dải có tốc độ khác nhau',
          cup('Phần 1', 0.38 * clamp((fast - 0.92) / 0.13), '#ff811f', 0.78),
          cup('Phần 2', 0.38 * clamp((slow - 0.92) / 0.11), '#307dc7', 0.78),
        ),
        bands: [fast, slow],
      };
    }
    case 'hexane':
      return result(
        !a ? 'Hexane lỏng' : b < 1 ? 'Hơi nhiên liệu đang cháy' : on ? 'Hết nhiên liệu' : 'Còn muội đen',
        {
          ...cup('Hexane', 0.23 * (1 - b)),
          flame: a * (1 - b ** 4),
          particles: solid('film', '#211f20', on ? 0 : b * 0.93),
          glow: (1 - c) * b * 0.18,
        },
      );
    case 'nitrobenzene':
      return result(
        b < 0.8 ? 'Hỗn hợp sau rửa' : 'Lớp nitrobenzene ở dưới',
        {
          ...cup('Sau rửa', 0.32 * (1 - c), '#efd67c', 0.65),
          top: layer(0.34, tint('#f8e8a9', clear, b), 0.6 - 0.36 * b),
          foam: a * (1 - b),
        },
        cup('Lớp dưới', 0.32 * c, '#efd67c', 0.65),
      );
    case 'addition':
      return result(!on ? 'Mẫu tối · không thấy lớp bám' : b ? 'Bột trắng bám thành' : 'Bình kín', {
        ...cup('Bình kín', 0.14),
        gas: 0.41 * (1 - (on ? a : 0)),
        particles: solid('film', '#fffefa', on ? a : 0, b),
      });
    case 'arene': {
      const oxidized = on ? c : 0;
      return result(
        !on ? 'Hai mẫu còn màu tím' : c ? 'Toluene làm nhạt màu thuốc tím' : 'KMnO₄ trong acid',
        { ...cup('Benzene', 0.45, purple, 0.79), top: layer(0.18) },
        {
          ...cup('Toluene', 0.45, tint(purple, '#f6eeef', oxidized), 0.79 - 0.53 * oxidized),
          top: layer(0.18 - 0.08 * oxidized),
        },
      );
    }
    case 'bromide':
      return result(
        e
          ? 'AgBr vàng kem'
          : d
            ? 'Đã trung hòa kiềm dư'
            : a
              ? 'Đối chứng trong, không thấy AgBr'
              : 'Hai mẫu riêng',
        cup('Nước rửa', 0.37 + 0.06 * a),
        { ...cup('Mẫu thử', 0.14 * (1 - b), clear, 0.34), top: layer(0.36 * (1 - c)), foam: pulse(b) },
        {
          ...cup('Pha nước', 0.36 * c + 0.06 * d + 0.04 * e, tint(clear, cream, e), 0.3 + 0.24 * pulse(e)),
          particles: solid('grain', cream, e, e ** 3),
        },
      );
    case 'phenol':
      return result(b ? 'Tinh thể vàng' : 'Mẫu sản phẩm ảo', {
        ...cup('Mẫu kín', 0.59, '#fff3a9', 0.41),
        particles: solid('crystal', '#ffcc00', b, 0.3 + 0.7 * b),
      });
    case 'soap':
      return result(!a ? 'Dầu nổi' : on && c ? 'Xà phòng tách lớp' : 'Hỗn hợp đục', {
        ...cup(
          'Hỗn hợp',
          0.39 + 0.14 * a + 0.15 * b - (on ? 0.14 * c : 0),
          tint(clear, milk, a * (1 - (on ? c : 0))),
          0.28 + 0.56 * a * (1 - (on ? c : 0)),
        ),
        top: on && c ? layer(0.14 * c, '#fffdf4', 0.95) : layer(0.14 * (1 - a), '#f5c855', 0.58),
        foam: pulse(a),
      });
    case 'hydrolysis':
      return result(
        d
          ? 'Cu₂O đỏ gạch'
          : c
            ? 'Phức Cu(II) trong kiềm'
            : b
              ? 'Trung hòa acid dư'
              : a
                ? 'Dịch thủy phân'
                : 'Sợi cellulose',
        {
          ...cup(
            'Mẫu thử',
            0.36 + 0.08 * b + 0.09 * c,
            tint(tint(clear, blue, c), tint(brick, clear, e), d),
            0.28 + 0.45 * c * (1 - e),
          ),
          foam: pulse(b),
          particles: a < 1 ? solid('fiber', milk, 1 - a, 0) : solid('grain', brick, d, e),
        },
      );
    case 'nitrate':
      return result(b === 1 ? 'Sau khi cháy' : b ? 'Cháy nhanh · chiếu chậm' : 'Sợi mẫu chuẩn bị sẵn', {
        ...cup('Mẫu kín', 0),
        particles: solid('fiber', milk, 1 - b, 1),
        flame: Math.sin(Math.PI * b) ** 2,
      });
    case 'schweizer':
      return result(
        c === 1
          ? 'Dung dịch phức xanh đậm, nhớt'
          : b
            ? 'Sợi bông trong dung dịch'
            : a
              ? 'Phức ammine'
              : 'Cu(OH)₂ xanh lam',
        {
          ...cup('Schweizer', 0.44 + 0.16 * a, tint('#a9e6ff', '#102dc0', a), 0.35 + 0.4 * a),
          particles: a < 1 ? solid('flake', '#49b9e7', 1 - a) : solid('fiber', '#fffdf8', b * (1 - c), 0.3),
          foam: pulse(c) * 0.45,
        },
      );
    case 'biuret':
      return result(
        on && c ? 'Phức tím trong ống protein' : 'So với mẫu trắng',
        ...[0, on ? c : 0].map((extent, i) => ({
          ...cup(
            i && on ? 'Protein' : 'Nước',
            0.36 + 0.06 * a + 0.12 * b,
            tint(clear, '#7935a4', extent),
            0.23 + 0.52 * extent,
          ),
          particles: solid('flake', '#41adf2', a * (1 - extent), 1 - 0.84 * pulse(c)),
        })),
      );
    case 'protein':
      return result(
        b ? 'Vàng ở ống thử nitric acid' : a ? 'Khối đông màu trắng' : 'Lòng trắng trứng pha loãng',
        ...[a, b].map((extent, i) => ({
          ...cup(
            i ? 'HNO₃' : 'Nhiệt',
            0.5,
            tint('#fffdf2', i ? '#ffe27e' : milk, extent),
            0.34 + 0.27 * extent,
          ),
          particles: solid('flake', i ? '#ffce27' : milk, extent, 0.15),
        })),
      );
    case 'daniell':
    case 'reference': {
      const ref = key === 'reference',
        bridge = ref || on;
      const volts = bridge && b === 1 ? (ref ? (on ? 0.34 : -0.34) : 1.1) : undefined;
      const extent = bridge ? c : 0;
      return {
        ...result(
          volts === undefined
            ? 'Chưa có số đo'
            : !ref && c && d < 1
              ? 'Mắc tải · e⁻ từ Zn sang Cu'
              : (volts > 0 ? '+' : '') + volts.toFixed(ref ? 3 : 2) + ' V',
          { ...cup(ref ? 'Pt / H₂' : 'Zn (−)', 0.57), rod: ref ? 'Pt' : 'Zn', foam: ref ? 0.5 : 0 },
          { ...cup('Cu (+)', 0.57, '#2780e2', 0.65 - 0.19 * extent), rod: 'Cu' },
        ),
        volts,
        deposit: extent,
      };
    }
    case 'lemon': {
      const volts = b === 1 && (c === 0 || c === 1) ? 0.88 * (1 + (on ? c : -c)) : undefined;
      return {
        ...result(
          volts === undefined ? 'Mạch hở' : volts.toFixed(2) + ' V · giá trị minh họa',
          cup('Pin A', 0),
          cup('Pin B', 0),
        ),
        volts,
      };
    }
    case 'brine': {
      const charge = on ? b * 10 : 0;
      return {
        ...result(
          d
            ? charge
              ? d > 0.54
                ? 'Cánh hoa nhạt màu'
                : 'Đưa cánh hoa vào dung dịch'
              : 'Cánh hoa còn màu'
            : charge
              ? 'Điện lượng ảo ' +
                charge.toFixed(1) +
                ' C · H₂ (−) ≈ ' +
                ((charge * 1e6) / (2 * 96485.33212)).toFixed(1) +
                ' µmol · Cl₂ (+)'
              : 'Dung dịch NaCl',
          {
            ...cup('Không màng ngăn', 0.56),
            foam: charge && c < 1 ? 1 - c : 0,
            paper: tint(pink, '#fff9ea', (clamp((d - 0.54) / 0.46) * charge) / 10),
          },
        ),
        charge,
        hydrogen_mol: charge / (2 * 96485.33212),
      };
    }
    case 'aluminium':
      return result(c === 1 ? 'Chất rắn đã nguội' : b ? 'Vùng nóng sáng' : 'Hai chất rắn', {
        ...cup('Al và S', 0),
        particles: solid('grain', tint('#e7cc42', '#d4c9aa', b), 1),
        glow: b * (1 - c),
      });
    case 'rust':
    case 'zinc': {
      const hours = b * 24 + c * 48;
      const corrosion = (hours / 72) ** 0.83;
      const nail = (name: string, factor: number): Sample => ({
        ...cup(name, key === 'rust' && !on ? 0 : 0.53),
        rod: 'Fe',
        particles: solid('rust', '#a34218', corrosion * factor),
      });
      const samples = [nail('Đinh Fe', key === 'rust' && !on ? 0 : 1)];
      if (key === 'zinc') samples.push(nail(on ? 'Fe nối Zn' : 'Fe rời Zn', on ? 0.018 : 1));
      return { ...result(Math.round(hours) + ' giờ mô phỏng', ...samples), hours };
    }
  }
}
