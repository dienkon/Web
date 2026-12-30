/**
 * Pure TypeScript runtime helpers for Vercel Serverless Functions.
 * Keeps `api/dispatch.ts` 100% free of CommonJS->ESM `.mjs` `require()` crashes
 * while staying mathematically identical to `shared/chemistry/*.mjs`.
 */
import fs from 'node:fs';
import path from 'node:path';

const ELEMENTS = new Set(
  'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ')
);
const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

export function readSharedJson<T = any>(relativePathFromRoot: string): T | null {
  const candidates = [
    path.resolve(process.cwd(), relativePathFromRoot),
    path.resolve(process.cwd(), 'ChemDex', relativePathFromRoot),
  ];
  if (typeof __dirname === 'string') {
    candidates.push(
      path.resolve(__dirname, '../../..', relativePathFromRoot),
      path.resolve(__dirname, '../..', relativePathFromRoot),
      path.resolve(__dirname, '..', relativePathFromRoot),
    );
  }
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return JSON.parse(fs.readFileSync(candidate, 'utf8')) as T;
      }
    } catch {
      // try next path
    }
  }
  return null;
}

export function normalizeFormula(value: unknown): string {
  return String(value ?? '')
    .trim()
    .replace(/[₀-₉]/g, (s) => String(SUBSCRIPTS.indexOf(s)))
    .replace(/\s*\((?:aq|s|l|g|dd|r|k)\)\s*$/g, '')
    .replace(/[↑↓]/g, '')
    .replace(/\s+/g, '');
}

export function parseFormula(input: string): Record<string, number> {
  const formula = normalizeFormula(input);
  if (!formula || formula.length > 160 || /^\d/.test(formula)) {
    throw new Error(`Invalid formula: ${input}`);
  }
  const total: Record<string, number> = {};
  for (const segment of formula.split(/[·.]/)) {
    let pos = 0;
    const multiplier = /^\d+/.exec(segment);
    const scale = multiplier ? Number(multiplier[0]) : 1;
    if (multiplier) pos = multiplier[0].length;
    const readNumber = () => {
      const match = /^\d+/.exec(segment.slice(pos));
      if (!match) return 1;
      pos += match[0].length;
      const value = Number(match[0]);
      if (!Number.isSafeInteger(value) || value < 1 || value > 10000) {
        throw new Error(`Invalid subscript: ${input}`);
      }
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
          for (const [symbol, count] of Object.entries(nested)) {
            counts[symbol] = (counts[symbol] ?? 0) + count * factor;
          }
        } else {
          const symbol = /^[A-Z][a-z]?/.exec(segment.slice(pos))?.[0];
          if (!symbol || !ELEMENTS.has(symbol)) {
            throw new Error(`Unknown element or syntax in ${input} at ${pos}`);
          }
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
    for (const [symbol, count] of Object.entries(counts)) {
      total[symbol] = (total[symbol] ?? 0) + count * scale;
    }
  }
  return total;
}

export function isLinkableStudyEquation(value: unknown): boolean {
  const raw = String(value ?? '').trim().replace(/[₀-₉]/g, (c) => String(SUBSCRIPTS.indexOf(c)));
  if (!raw || raw.length > 1200 || /[\r\n]/.test(raw)) return false;
  const sides = raw.split(/\s*(?:<=>|->|→|⟶|⇌|⇋|↔)\s*/);
  if (sides.length !== 2) return false;
  try {
    const totals = sides.map((side) => {
      const terms = side.split(/(?<!\^\d*)\+/);
      if (terms.length > 30) throw new Error('Too many terms');
      return terms.reduce(
        (out, term) => {
          let text = term.trim().replace(/\((?:aq|s|l|g)\)$/, '');
          const match = text.match(/^(\d+(?:\.\d+)?)?(.+)$/);
          if (!match) throw new Error('Empty species');
          const amount = Number(match[1] ?? 1);
          text = match[2];
          if (!(amount > 0 && amount <= 10000)) throw new Error('Invalid coefficient');
          const ion = text.match(/\^(\d*)([+-])$/);
          const charge = ion ? Number(ion[1] || 1) * (ion[2] === '+' ? 1 : -1) : 0;
          if (ion) text = text.slice(0, -ion[0].length);
          for (const [symbol, count] of Object.entries(parseFormula(text))) {
            out.atoms[symbol] = (out.atoms[symbol] ?? 0) + amount * count;
          }
          out.charge += amount * charge;
          return out;
        },
        { atoms: {} as Record<string, number>, charge: 0 }
      );
    });
    return (
      Math.abs(totals[0].charge - totals[1].charge) < 1e-8 &&
      Object.keys({ ...totals[0].atoms, ...totals[1].atoms }).every(
        (s) => Math.abs((totals[0].atoms[s] ?? 0) - (totals[1].atoms[s] ?? 0)) < 1e-8
      )
    );
  } catch {
    return false;
  }
}

export function conservedEquation(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const text = value
    .trim()
    .replace(/(?<![<>=])=(?![=>])/g, '->')
    .replace(/[↑↓]/g, '')
    .replace(/⟶/g, '→');
  if (!text || /(?:^|\+|->|→|⇌)\s*(?:0|\d+\.)/.test(text)) return false;
  const neutral = text.replace(/\^[1-9]?\d?[+-]/g, '');
  if (/[⁺⁻^]|-(?!>)|\+\s*(?:$|→|->|\+)/.test(neutral)) return false;
  if (/\^0|(?:^|[+=→⇌↔>])\s*\d+\.|[.]/.test(text)) return false;
  return isLinkableStudyEquation(text);
}

export function verifiedAnswer(data: any) {
  if (!data || typeof data !== 'object') return { source: 'fallback', balancedEquation: null };
  const fallback = data.source === 'fallback';
  const valid = conservedEquation(data.balancedEquation);
  const strings = (list: unknown) => (Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : []);
  const field = (key: string) => (typeof data[key] === 'string' ? data[key] : '');
  return {
    originalOCR: field('originalOCR'),
    correctedEquation: field('correctedEquation'),
    reactionType: field('reactionType'),
    reasoning: field('reasoning'),
    ionicEquation: field('ionicEquation'),
    redoxAnalysis: field('redoxAnalysis'),
    detailedMechanism: field('detailedMechanism'),
    practicalApplication: field('practicalApplication'),
    arrowConditions: strings(data.arrowConditions),
    corrections: strings(data.corrections),
    productsPredicted: strings(data.productsPredicted),
    source: fallback ? 'fallback' : 'ai',
    balancedEquation: valid ? data.balancedEquation : null,
    confidence: !fallback && Number.isFinite(data.confidence) ? Math.max(0, Math.min(80, data.confidence)) : null,
  };
}

export function youtubeURL(value: unknown): string | null {
  try {
    const url = new URL(String(value));
    if (url.protocol !== 'https:') return null;
    const id = ['youtube.com', 'www.youtube.com'].includes(url.hostname)
      ? url.searchParams.get('v')
      : url.hostname === 'youtu.be'
        ? url.pathname.slice(1)
        : null;
    return /^[\w-]{11}$/.test(id ?? '') ? `https://www.youtube.com/watch?v=${id}` : null;
  } catch {
    return null;
  }
}

export function validateVideoQuiz(value: any, sourceDurationSeconds?: number) {
  if (
    !value ||
    !Number.isFinite(value.durationSeconds) ||
    value.durationSeconds < 10 ||
    value.durationSeconds > 1800 ||
    !Array.isArray(value.cues)
  ) {
    throw new Error('Dữ liệu thời lượng video không hợp lệ.');
  }
  if (
    Number.isFinite(sourceDurationSeconds) &&
    Math.abs(value.durationSeconds - (sourceDurationSeconds as number)) >
      Math.max(3, (sourceDurationSeconds as number) * 0.02)
  ) {
    throw new Error('Thời lượng phân tích khác nguồn video; chưa sử dụng các mốc hỏi này.');
  }
  const cues = value.cues
    .filter(
      (c: any) =>
        c &&
        Number.isFinite(c.seconds) &&
        c.seconds >= 5 &&
        c.seconds < value.durationSeconds - 2 &&
        typeof c.question === 'string' &&
        c.question.length >= 10 &&
        c.question.length <= 600 &&
        Array.isArray(c.options) &&
        c.options.length === 4 &&
        c.options.every((o: unknown) => typeof o === 'string' && o.length > 0 && o.length <= 300) &&
        new Set(c.options.map((o: string) => o.trim().toLowerCase())).size === 4 &&
        Number.isInteger(c.answer) &&
        c.answer >= 0 &&
        c.answer < 4 &&
        typeof c.explain === 'string' &&
        c.explain.length > 10 &&
        c.explain.length <= 1200 &&
        typeof c.evidence === 'string' &&
        c.evidence.length >= 10 &&
        c.evidence.length <= 800
    )
    .sort((a: any, b: any) => a.seconds - b.seconds)
    .filter((c: any, i: number, all: any[]) => !i || c.seconds - all[i - 1].seconds >= 12)
    .slice(0, 6)
    .map((c: any, i: number) => ({
      id: `ai-${i}`,
      seconds: Math.round(c.seconds),
      at: Math.round(c.seconds),
      type: 'single',
      question: c.question,
      options: c.options,
      answer: c.answer,
      explain: c.explain,
      evidence: c.evidence,
    }));
  if (!cues.length) throw new Error('Chưa xác định được câu hỏi có mốc thời gian đáng tin cậy.');
  return { durationSeconds: value.durationSeconds, cues, generatedBy: 'AI', version: 1 };
}

// ============================================================
// Reaction Catalog Index & Chain Solver (Pure TS mirror)
// ============================================================

const latexEscape = (text: string) => String(text).replace(/[\\{}%#$&_]/g, (s) => `\\${s}`);
const latexFormula = (formula: string) => `\\mathrm{${formula.replace(/(\d+)/g, '_{$1}')}}`;

const entryCost = (entry: any) =>
  entry.reactants.reduce(
    (n: number, r: any) =>
      n + (/Li|Cd|Pb|Cr|Ba/.test(r.formula) ? 3 : 0) + (/KOH|KCl|KBr|KI/.test(r.formula) ? 1 : 0),
    0
  ) + (/đặc|rất cao|công nghiệp/.test(entry.conditions?.description_vi ?? '') ? 4 : 0);

function arrowCondition(entry: any): string {
  if (entry.conditions?.catalyst) {
    const catalyst = latexFormula(entry.conditions.catalyst);
    return entry.conditions.activation === 'heating' || entry.family === 'esterification' || entry.family === 'thermal'
      ? `${catalyst},\\;t^{\\circ}`
      : catalyst;
  }
  if (entry.conditions?.activation === 'light') return '\\text{ánh sáng}';
  if (entry.family === 'thermal') return '\\Delta';
  if (entry.family === 'precipitation') return entry.products.some((r: any) => r.formula === 'Ag2O') ? '\\text{dd kiềm}' : 'Q>K_{sp}';
  if (entry.family === 'metal_acid')
    return `${latexFormula(entry.reactants.find((r: any) => ['HCl', 'HBr', 'H2SO4'].includes(r.formula))?.formula ?? 'HCl')}\\;\\text{loãng}`;
  if (['carbonate_acid', 'oxide_acid'].includes(entry.family)) return '\\text{acid đủ}';
  if (entry.family === 'neutralization') return '\\text{tỉ lệ thích hợp}';
  if (['ammonium_base', 'saponification'].includes(entry.family)) return '\\text{kiềm, làm ấm}';
  if (entry.family === 'esterification') return '\\text{acid, làm ấm}';
  if (entry.family === 'combustion') return '\\text{mồi cháy, }O_2\\;\\text{dư}';
  return `\\text{${latexEscape('xem điều kiện')}}`;
}

export function createCatalogIndex(catalog: any) {
  if (catalog.schema !== 'chemdex.catalog/2') throw new Error('Unsupported catalog schema');
  const byId = new Map<string, any>();
  const byReactants = new Map<string, any[]>();
  const outgoing = new Map<string, any[]>();
  const speciesByFormula = new Map<string, any>((catalog.species ?? []).map((s: any) => [s.formula, s]));
  const formulas = new Set<string>((catalog.species ?? []).map((s: any) => s.formula));
  const folded = new Map<string, string[]>();
  for (const formula of formulas) {
    const key = formula.toLowerCase();
    folded.set(key, [...(folded.get(key) ?? []), formula]);
  }
  const aliases = new Map<string, string>([
    ['CH3CH2OH', 'C2H5OH'],
    ['NaCH3COO', 'CH3COONa'],
    ['KCH3COO', 'CH3COOK'],
    ['NaHCOO', 'HCOONa'],
    ['KHCOO', 'HCOOK'],
  ]);
  for (const entry of catalog.entries ?? []) {
    byId.set(entry.id, entry);
    const key = entry.reactants.map((r: any) => r.formula).sort().join('|');
    byReactants.set(key, [...(byReactants.get(key) ?? []), entry]);
    for (const transfer of entry.transfers ?? []) {
      const edges = outgoing.get(transfer.from) ?? [];
      edges.push({ ...transfer, reactionId: entry.id, entry, cost: entryCost(entry) });
      outgoing.set(transfer.from, edges);
    }
  }
  for (const [from, edges] of outgoing) {
    const selected = new Map<string, any>();
    for (const edge of edges.sort((a, b) => a.cost - b.cost || a.reactionId.localeCompare(b.reactionId))) {
      if (!selected.has(edge.to)) selected.set(edge.to, edge);
    }
    outgoing.set(from, [...selected.values()]);
  }
  const resolve = (value: unknown): string | null => {
    const text = normalizeFormula(value);
    if (formulas.has(text)) return text;
    if (aliases.has(text) && formulas.has(aliases.get(text)!)) return aliases.get(text)!;
    const candidates = folded.get(text.toLowerCase()) ?? [];
    return candidates.length === 1 ? candidates[0] : null;
  };
  return { catalog, byId, byReactants, outgoing, speciesByFormula, resolve };
}

function reactionStep(index: ReturnType<typeof createCatalogIndex>, edge: any) {
  const entry = edge.entry ?? index.byId.get(edge.reactionId);
  const side = (rows: any[], product: boolean) =>
    rows
      .map(
        (r) =>
          `${r.coefficient === 1 ? '' : r.coefficient}${latexFormula(r.formula)}${
            r.phase === 'g' ? (product ? '\\uparrow' : '\\,(g)') : r.phase === 's' ? '\\,(s)' : ''
          }`
      )
      .join(' + ');
  const left = side(entry.reactants, false);
  const right = side(entry.products, true);
  const arrow = entry.reversible ? '\\rightleftharpoons' : '\\rightarrow';
  const required = entry.reactants.filter((r: any) => r.formula !== edge.from).map((r: any) => r.formula);
  return {
    reactionId: entry.id,
    from: edge.from,
    to: edge.to,
    carrier: edge.carrier,
    equation: entry.equation,
    latex: `${left} ${arrow} ${right}`,
    latexWithCondition: `${left} ${
      entry.reversible
        ? `\\overset{${arrowCondition(entry)}}{\\rightleftharpoons}`
        : `\\xrightarrow{${arrowCondition(entry)}}`
    } ${right}`,
    condition: entry.conditions.description_vi,
    explanation: `${entry.explanation_vi} ${required.length ? `Chất bổ sung: ${required.join(', ')}. ` : ''}${edge.workup}`,
    workup: edge.workup,
    reagents: required,
    evidence: entry.evidence,
    sourceReferences: (entry.evidence?.sourceIds ?? []).map((id: string) => index.catalog.sources[id]),
  };
}

export function analyzeChain(index: ReturnType<typeof createCatalogIndex>, input: unknown) {
  const items = Array.isArray(input) ? input : String(input ?? '').split(/\s*(?:->|→|⇒|⟶)\s*/);
  if (items.length < 2 || items.length > 13 || items.some((item) => !String(item).trim())) {
    return { status: 'invalid', error: 'Nhập từ 2 đến 13 chất, ngăn bằng -> hoặc →.', steps: [] };
  }
  const substances = items.map(index.resolve);
  const unknown = items.filter((_, i) => !substances[i]);
  if (unknown.length) {
    return {
      status: 'not-found',
      error: `Chưa có danh tính rõ ràng trong kho: ${unknown.join(', ')}. Chưa đủ dữ liệu để xác nhận chuỗi, không kết luận là bất khả thi.`,
      steps: [],
    };
  }
  const edges: any[] = [];
  for (let i = 0; i < substances.length - 1; i++) {
    const edge = index.outgoing.get(substances[i]!)?.find((e: any) => e.to === substances[i + 1]);
    if (!edge) {
      return {
        status: 'not-found',
        error: `Chưa có bước đã lập dữ liệu từ ${substances[i]} đến ${substances[i + 1]}. Không tự ghép hai phản ứng không nối sản phẩm–chất tham gia.`,
        steps: [],
      };
    }
    edges.push(edge);
  }
  return { status: 'found', substances, steps: edges.map((edge) => reactionStep(index, edge)), requiresWorkup: true };
}

export function findChain(
  index: ReturnType<typeof createCatalogIndex>,
  startInput: unknown,
  endInput: unknown,
  { minSteps = 1, maxSteps = Math.min(10, Math.max(6, minSteps + 2)), maxVisited = 40000 } = {}
) {
  if (!Number.isInteger(minSteps) || minSteps < 1 || minSteps > 8 || !Number.isInteger(maxSteps) || maxSteps < minSteps || maxSteps > 10) {
    return { status: 'invalid', error: 'Số bước tối thiểu cần từ 1 đến 8; giới hạn tìm kiếm tối đa 10 bước.', steps: [] };
  }
  const start = index.resolve(startInput);
  const end = index.resolve(endInput);
  if (!start || !end) {
    return { status: 'not-found', error: 'Chất đầu/cuối chưa có danh tính rõ ràng trong kho; chưa thể xác nhận chuỗi.', steps: [] };
  }
  const reverse = new Map<string, string[]>();
  for (const [from, edges] of index.outgoing) {
    for (const edge of edges) {
      const previous = reverse.get(edge.to) ?? [];
      previous.push(from);
      reverse.set(edge.to, previous);
    }
  }
  const distances = new Map<string, number>([[end, 0]]);
  const queue = [end];
  for (let p = 0; p < queue.length; p++) {
    for (const previous of reverse.get(queue[p]) ?? []) {
      if (!distances.has(previous)) {
        distances.set(previous, distances.get(queue[p])! + 1);
        queue.push(previous);
      }
    }
  }
  if (!distances.has(start)) {
    return { status: 'not-found', error: 'Chưa tìm thấy đường nối trong kho hiện tại; đây không phải bằng chứng các chất không thể chuyển hóa.', steps: [] };
  }
  let visited = 0;
  let answer: any[] | null = null;
  for (let targetDepth = minSteps; targetDepth <= maxSteps && !answer && visited < maxVisited; targetDepth++) {
    const chainPath: any[] = [];
    const seenSpecies = new Set<string>([start]);
    const seenReactions = new Set<string>();
    const visit = (current: string): boolean => {
      if (++visited > maxVisited) return false;
      if (chainPath.length === targetDepth) {
        if (current === end) {
          answer = [...chainPath];
          return true;
        }
        return false;
      }
      if (!distances.has(current) || distances.get(current)! > targetDepth - chainPath.length) return false;
      const edges = [...(index.outgoing.get(current) ?? [])].sort(
        (a, b) => (distances.get(a.to) ?? 999) - (distances.get(b.to) ?? 999) || a.cost - b.cost || a.to.localeCompare(b.to)
      );
      for (const edge of edges) {
        if (seenReactions.has(edge.reactionId)) continue;
        const final = chainPath.length + 1 === targetDepth;
        if (edge.to === end && !final) continue;
        if (seenSpecies.has(edge.to) && !(final && edge.to === end && start === end)) continue;
        chainPath.push(edge);
        seenSpecies.add(edge.to);
        seenReactions.add(edge.reactionId);
        if (visit(edge.to)) return true;
        chainPath.pop();
        seenReactions.delete(edge.reactionId);
        seenSpecies.delete(edge.to);
        if (visited >= maxVisited) break;
      }
      return false;
    };
    visit(start);
  }
  if (!answer) {
    return {
      status: visited >= maxVisited ? 'limit' : 'not-found',
      visited,
      error:
        visited >= maxVisited
          ? 'Đã đạt giới hạn tìm kiếm; thử giảm số bước hoặc nêu chất trung gian.'
          : 'Chưa có chuỗi đáp ứng số bước trong giới hạn tìm kiếm; không tạo vòng lặp để đủ số bước.',
      steps: [],
    };
  }
  return {
    status: 'found',
    visited,
    substances: [start, ...answer.map((edge) => edge.to)],
    steps: answer.map((edge) => reactionStep(index, edge)),
    requiresWorkup: true,
  };
}

export function solveCatalogRequest(index: ReturnType<typeof createCatalogIndex>, body: any) {
  let result: any;
  if (body?.action === 'analyze') {
    result =
      typeof body.chain === 'string' && body.chain.trim()
        ? analyzeChain(index, body.chain)
        : { status: 'invalid', error: 'Chuỗi phản ứng cần là một chuỗi ký tự không rỗng.', steps: [] };
  } else if (body?.action === 'generate') {
    result =
      typeof body.start === 'string' && body.start.trim() && typeof body.end === 'string' && body.end.trim()
        ? findChain(index, body.start, body.end, { minSteps: Number(body.minSteps) })
        : { status: 'invalid', error: 'Chất đầu và chất cuối cần là công thức không rỗng.', steps: [] };
  } else {
    result = { status: 'invalid', error: 'action phải là analyze hoặc generate.', steps: [] };
  }
  return {
    ...result,
    source: 'catalog',
    catalogVersion: index.catalog.version,
    catalogCount: index.catalog.count,
    note: 'Chuỗi là các phản ứng nối tiếp có thể cần tách, rửa, đổi môi trường hoặc nguồn năng lượng; không mặc định thực hiện trong cùng một bình.',
  };
}

let cachedIndex: ReturnType<typeof createCatalogIndex> | null = null;
export function getSharedCatalogIndex() {
  if (!cachedIndex) {
    const raw = readSharedJson('shared/reaction-catalog.generated.json');
    if (raw) {
      cachedIndex = createCatalogIndex(raw);
    }
  }
  return cachedIndex;
}
