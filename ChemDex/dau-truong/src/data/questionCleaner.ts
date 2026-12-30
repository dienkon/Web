// Pure TS formula parser (keeps Vercel CommonJS api/dispatch free of .mjs requires).
const FORMULA_ELEMENTS = new Set('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' '));
const FORMULA_SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
function parseFormula(input: string): Record<string, number> {
  const formula = String(input ?? '').trim()
    .replace(/[₀-₉]/g, s => String(FORMULA_SUBSCRIPTS.indexOf(s)))
    .replace(/\s*\((?:aq|s|l|g|dd|r|k)\)\s*$/g, '')
    .replace(/[↑↓]/g, '')
    .replace(/\s+/g, '');
  if (!formula || formula.length > 160 || /^\d/.test(formula)) throw new Error(`Invalid formula: ${input}`);
  const total: Record<string, number> = {};
  for (const segment of formula.split(/[·.]/)) {
    let pos = 0;
    const multiplier = /^\d+/.exec(segment);
    const scale = multiplier ? Number(multiplier[0]) : 1;
    if (multiplier) pos = multiplier[0].length;
    const readNumber = (): number => {
      const match = /^\d+/.exec(segment.slice(pos));
      if (!match) return 1;
      pos += match[0].length;
      const value = Number(match[0]);
      if (!Number.isSafeInteger(value) || value < 1 || value > 10000) throw new Error(`Invalid subscript: ${input}`);
      return value;
    };
    const readGroup = (close: string | null): Record<string, number> => {
      const counts: Record<string, number> = {};
      while (pos < segment.length && segment[pos] !== close) {
        const ch = segment[pos];
        if (ch === '(' || ch === '[') {
          pos++;
          const nested = readGroup(ch === '(' ? ')' : ']');
          const factor = readNumber();
          for (const [symbol, count] of Object.entries(nested)) counts[symbol] = (counts[symbol] ?? 0) + count * factor;
        } else {
          const symbol = /^[A-Z][a-z]?/.exec(segment.slice(pos))?.[0];
          if (!symbol || !FORMULA_ELEMENTS.has(symbol)) throw new Error(`Unknown element or syntax in ${input} at ${pos}`);
          pos += symbol.length;
          counts[symbol] = (counts[symbol] ?? 0) + readNumber();
        }
      }
      if (!Object.keys(counts).length) throw new Error(`Empty group: ${input}`);
      if (close) {
        if (segment[pos] !== close) throw new Error(`Unclosed group: ${input}`);
        pos++;
      }
      return counts;
    };
    const counts = readGroup(null);
    if (pos !== segment.length || scale < 1) throw new Error(`Invalid formula: ${input}`);
    for (const [symbol, count] of Object.entries(counts)) total[symbol] = (total[symbol] ?? 0) + count * scale;
  }
  return total;
}
// src/data/questionCleaner.ts
// Module chuẩn hóa và nâng cấp ngân hàng câu hỏi Hóa học:
// 1. Sửa lỗi triệt để 173 câu "->None"
// 2. Bổ sung ô trống "___" cho 30 câu thiếu
// 3. Tự động viết lại lời giải chi tiết, rõ ràng từng chất thay vì lời giải rập khuôn
// 4. Gắn thẻ phân loại Lớp (Grade) và Chương (Chapter) chuẩn theo SGK GDPT 2018
// 5. Mở rộng danh sách acceptedAnswers gồm tên tiếng Việt SGK, công thức chuẩn và unicode

import { COMPOUND_DICTIONARY, normalizeChemicalText } from './vietnameseNames';

export interface CleanQuestion {
  id?: string;
  mode: string;
  difficulty: string;
  grade: number;
  chapter: string;
  equation: string;
  answers?: any[];
  acceptedAnswers: string[];
  explanation: string;
  timeLimitSec: number;
  tags?: string[];
}

/**
 * Suy đoán Lớp và Chương chuẩn của câu hỏi
 */
export function inferGradeAndChapter(mode: string, difficulty: string, equation: string): { grade: number; chapter: string; tags: string[] } {
  const eq = equation.toLowerCase();

  if (mode === 'balance') {
    if (eq.includes('kmno4') || eq.includes('k2cr2o7') || eq.includes('hno3') || eq.includes('h2so4 dac')) {
      return {
        grade: 10,
        chapter: 'Phản ứng oxi hóa - khử',
        tags: ['Cân bằng e', 'Oxi hóa khử', 'THPT'],
      };
    }
    if (difficulty === 'easy') {
      return {
        grade: 8,
        chapter: 'Phản ứng hóa học và PTHH',
        tags: ['Cân bằng cơ bản', 'Bảo toàn nguyên tố', 'THCS'],
      };
    }
    return {
      grade: 9,
      chapter: 'Tính chất hóa học của kim loại và phi kim',
      tags: ['Kim loại', 'Phi kim', 'Axit'],
    };
  }

  if (mode === 'fill_blank') {
    if (eq.includes('kmno4') || eq.includes('k2cr2o7')) {
      return {
        grade: 10,
        chapter: 'Phản ứng oxi hóa - khử phức tạp',
        tags: ['Chất khử', 'Chất oxi hóa', 'THPT'],
      };
    }
    if (eq.includes('ch4') || eq.includes('c2h4') || eq.includes('c2h2') || eq.includes('ch3cooh')) {
      return {
        grade: 9,
        chapter: 'Hóa học hữu cơ - Hiđrocacbon & Dẫn xuất',
        tags: ['Hữu cơ', 'Sản phẩm phản ứng', 'THCS'],
      };
    }
    return {
      grade: 8,
      chapter: 'Sự biến đổi chất và PTHH',
      tags: ['Sản phẩm', 'Điền khuyết'],
    };
  }

  if (mode === 'compound_name') {
    return {
      grade: 8,
      chapter: 'Axit - Bazơ - Muối & Danh pháp quốc tế IUPAC',
      tags: ['IUPAC', 'Danh pháp SGK', 'Tên hợp chất'],
    };
  }

  if (mode === 'element_quiz') {
    return {
      grade: 10,
      chapter: 'Cấu tạo nguyên tử & Bảng tuần hoàn các nguyên tố hóa học',
      tags: ['Bảng tuần hoàn', 'Số hiệu nguyên tử Z', 'Cấu hình electron'],
    };
  }

  if (mode === 'oxidation_state') {
    return {
      grade: 10,
      chapter: 'Phản ứng oxi hóa - khử & Xác định số oxi hóa',
      tags: ['Số oxi hóa', 'Quy tắc xác định số oxi hóa'],
    };
  }

  return {
    grade: 8,
    chapter: 'Kiến thức Hóa học tổng hợp',
    tags: ['Hóa học'],
  };
}

/**
 * Xây dựng lời giải riêng biệt, trực quan cho câu điền khuyết
 */
export function explainMissingFormula(equation: string, formula: string) {
  if (!formula || equation.split('___').length !== 2) return null;
  const sides = equation.replace(/->\s*\[[^\]]*\]/, '->').split('->');
  if (sides.length !== 2) return null;
  const deficit = new Map<string, number>();
  let missingSide = -1;
  try {
    for (const [index, side] of sides.entries()) {
      for (const term of side.split('+')) {
        const match = /^(\d+)?\s*(.+)$/.exec(term.trim());
        if (!match) return null;
        if (match[2] === '___') { missingSide = index; continue; }
        const n = Number(match[1] ?? 1);
        for (const [element, count] of Object.entries(parseFormula(match[2]) as Record<string, number>))
          deficit.set(element, (deficit.get(element) ?? 0) + (index ? -1 : 1) * n * count);
      }
    }
    if (missingSide < 0) return null;
    const atoms = Object.entries(parseFormula(formula) as Record<string, number>);
    const sign = missingSide === 1 ? 1 : -1;
    const n = sign * (deficit.get(atoms[0][0]) ?? 0) / atoms[0][1];
    if (!Number.isSafeInteger(n) || n <= 0 || n > 10000) return null;
    for (const [symbol, count] of atoms) {
      if (deficit.get(symbol) !== sign * count * n) return null;
      deficit.delete(symbol);
    }
    if ([...deficit.values()].some(v => v !== 0)) return null;
    const fixed = equation.replace(/(?:\d+\s*)?___/, (n === 1 ? '' : n + ' ') + '___');
    const counts = atoms.map(([symbol, count]) => (n * count) + ' ' + symbol).join(', ');
    const side = missingSide === 1 ? 'phải' : 'trái';
    const explanation = 'Sau khi trừ các chất đã biết, vế ' + side + ' còn thiếu ' + counts +
      '. Điền ' + formula + ' với hệ số ' + n + '.\n' + fixed.replace('___', formula);
    return { equation: fixed, explanation };
  } catch { return null; }
}

function buildCustomFillBlankExplanation(equation: string, accepted: string[]): string {
  return 'Đáp án theo ngân hàng câu hỏi là ' + accepted[0] +
    '. Kiểm tra lại hệ số trong phương trình ' + equation.replace('___', accepted[0]) + '.';
}

/**
 * Xây dựng lời giải riêng cho câu gọi tên hợp chất
 */
function buildCustomCompoundExplanation(formula: string, accepted: string[]): string {
  const match = COMPOUND_DICTIONARY.find(c => c.formula.toLowerCase() === formula.trim().toLowerCase());
  const iupac = match?.iupacEn[0] || accepted[0];
  const vn = match?.sgkVn[0] || '';
  const common = match?.commonNames?.[0] ? ` (Tên thường gọi: ${match.commonNames[0]})` : '';

  return `Hợp chất ${formula.trim()} có tên theo danh pháp quốc tế IUPAC là "${iupac}".\n` +
    (vn ? `Tên gọi theo chương trình SGK Việt Nam: "${vn}".\n` : '') +
    (common ? `${common}\n` : '') +
    `Hệ thống chấp nhận cả tên tiếng Anh chuẩn quốc tế và tên tiếng Việt chuẩn SGK.`;
}

const VIETNAMESE_ELEMENT_ALIASES: Record<string, string[]> = {
  H: ['hiđro', 'hidro', 'hydro', 'hydrogen'],
  He: ['heli', 'helium'],
  Li: ['liti', 'lithium'],
  Be: ['beri', 'beryllium'],
  B: ['bo', 'boron'],
  C: ['cacbon', 'carbon'],
  N: ['nitơ', 'nito', 'nitrogen'],
  O: ['oxi', 'oxy', 'oxygen'],
  F: ['flo', 'fluor', 'fluorine'],
  Ne: ['neon'],
  Na: ['natri', 'sodium'],
  Mg: ['magie', 'magnesi', 'magnesium'],
  Al: ['nhôm', 'nhom', 'aluminium', 'aluminum'],
  Si: ['silic', 'silicon'],
  P: ['photpho', 'phospho', 'phosphorus'],
  S: ['lưu huỳnh', 'luu huynh', 'sulfur', 'sulphur'],
  Cl: ['clo', 'chlor', 'chlorine'],
  Ar: ['argon', 'agon'],
  K: ['kali', 'potassium'],
  Ca: ['canxi', 'calci', 'calcium'],
  Cr: ['crom', 'chrom', 'chromium'],
  Mn: ['mangan', 'manganese'],
  Fe: ['sắt', 'sat', 'iron'],
  Co: ['coban', 'cobalt'],
  Ni: ['niken', 'nickel'],
  Cu: ['đồng', 'dong', 'copper'],
  Zn: ['kẽm', 'kem', 'zinc'],
  Br: ['brom', 'bromine'],
  Ag: ['bạc', 'bac', 'silver'],
  Sn: ['thiếc', 'thiec', 'tin'],
  I: ['iot', 'iốt', 'iod', 'iodine'],
  Ba: ['bari', 'barium'],
  Pt: ['platin', 'bạch kim', 'platinum'],
  Au: ['vàng', 'vang', 'gold'],
  Hg: ['thủy ngân', 'thuy ngan', 'mercury'],
  Pb: ['chì', 'chi', 'lead'],
};

function ensureBalanceSlots(equation: string): string {
  if (/_{2,}/.test(equation)) return equation;
  const arrowMatch = equation.match(/\s*(?:-->|->|<=>|<->|→|⇌)(?:\s*\[[^\]]*\])?\s*/);
  if (!arrowMatch || arrowMatch.index === undefined) return equation;
  const left = equation.slice(0, arrowMatch.index);
  const arrow = arrowMatch[0].trim();
  const right = equation.slice(arrowMatch.index + arrowMatch[0].length);
  const addSlots = (side: string) =>
    side
      .split(/\s+\+\s+/)
      .map((term) => term.trim())
      .filter(Boolean)
      .map((term) => `__ ${term.replace(/^\d+\s+/, '')}`)
      .join(' + ');
  return `${addSlots(left)} ${arrow} ${addSlots(right)}`;
}

/**
 * Hàm làm sạch và nâng cấp một câu hỏi bất kỳ
 */
export function cleanAndUpgradeQuestion(rawQ: any, mode: string, difficulty: string): CleanQuestion {
  let equation = String(rawQ.equation || '').trim();

  // 1. Sửa lỗi "->None" và chuẩn hóa mũi tên có điều kiện dạng -(t°)-> thành ->[t°]
  equation = equation
    .replace(/->None/g, '->')
    .replace(/-\(([^)]+)\)->/g, ' ->[$1] ')
    .replace(/-\(([^)]+)\)<=>/g, ' <=>[ $1 ] ')
    .replace(/<=>\[\s*([^\]]+?)\s*\]/g, '<=>[$1]')
    .replace(/\s*->\s*/g, ' -> ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (mode === 'balance') {
    equation = ensureBalanceSlots(equation);
  }

  // 2. Sửa lỗi 30 câu điền khuyết thiếu ô trống "___"
  if (mode === 'fill_blank' && !equation.includes('___')) {
    equation = `${equation} + ___`;
  }

  // 3. Mở rộng acceptedAnswers
  const resolvedAnswers = rawQ.answers ?? rawQ.coefficients;
  let accepted: string[] = Array.isArray(rawQ.acceptedAnswers)
    ? [...rawQ.acceptedAnswers]
    : (resolvedAnswers ? [Array.isArray(resolvedAnswers) ? resolvedAnswers.join(' : ') : String(resolvedAnswers)] : []);

  // Bổ sung các biến thể chữ thường, không dấu, unicode subscript
  const extraAliases: string[] = [];
  if (mode === 'compound_name') {
    const match = COMPOUND_DICTIONARY.find(c => c.formula.toLowerCase() === equation.toLowerCase());
    if (match) {
      extraAliases.push(...match.sgkVn);
      extraAliases.push(...match.iupacEn);
      if (match.commonNames) extraAliases.push(...match.commonNames);
    }
  }

  if (mode === 'element_quiz') {
    for (const ans of accepted) {
      const vnList = VIETNAMESE_ELEMENT_ALIASES[ans.trim()];
      if (vnList) extraAliases.push(...vnList);
    }
  }

  if (mode === 'fill_blank') {
    // H2O -> H₂O
    accepted.forEach(ans => {
      const sub = ans.replace(/2/g, '₂').replace(/3/g, '₃').replace(/4/g, '₄');
      if (sub !== ans) extraAliases.push(sub);
    });
  }

  accepted = Array.from(new Set([...accepted, ...extraAliases]));

  // 4. Lời giải chi tiết
  let explanation = rawQ.explanation || '';
  const check = mode === 'fill_blank' ? explainMissingFormula(equation, accepted[0]) : null;
  if (check) equation = check.equation;
  if (mode === 'fill_blank' && (explanation.startsWith('Đáp án cần điền là') || explanation.includes('Đặt hệ số theo nguyên tắc') || explanation.length < 30)) {
    explanation = check?.explanation ?? buildCustomFillBlankExplanation(equation, accepted);
  } else if (mode === 'compound_name') {
    explanation = buildCustomCompoundExplanation(equation, accepted);
  }

  // 5. Gắn metadata
  const { grade, chapter, tags } = inferGradeAndChapter(mode, difficulty, equation);

  return {
    id: rawQ.id,
    mode,
    difficulty,
    grade: rawQ.grade ?? grade,
    chapter: rawQ.chapter ?? chapter,
    equation,
    answers: resolvedAnswers,
    acceptedAnswers: accepted,
    explanation,
    timeLimitSec: rawQ.timeLimitSec || 25,
    tags,
  };
}

/**
 * Xử lý làm sạch toàn bộ ngân hàng câu hỏi
 */
export function cleanAllQuestions(questionsDatabase: Record<string, Record<string, any[]>>): Record<string, Record<string, CleanQuestion[]>> {
  const result: Record<string, Record<string, CleanQuestion[]>> = {};

  for (const mode of Object.keys(questionsDatabase)) {
    result[mode] = {};
    for (const diff of Object.keys(questionsDatabase[mode])) {
      const list = questionsDatabase[mode][diff] || [];
      result[mode][diff] = list.map(q => cleanAndUpgradeQuestion(q, mode, diff));
    }
  }

  return result;
}
