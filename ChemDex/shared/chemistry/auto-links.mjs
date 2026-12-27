import programs from './auto-links.generated.mjs';
import {parseStudyEquation} from './study-links.mjs';

// Preserve formula spelling (including structural isomers) and reaction direction.
function parse(equation) {
  const raw = String(equation);
  const parsed = parseStudyEquation(raw.replace(/\((conc|dil)\)/g, '(aq)'));
  if (!parsed) return null;
  const terms = raw.split(/(?:->|→|⟶|=|\+)/);
  parsed.flat().forEach((term,i) => {
    const phase = terms[i]?.match(/\((aq|s|l|g|conc|dil|dd|r|k)\)\s*[↑↓]?\s*$/)?.[1];
    term.phase = ({dd:'aq',r:'s',k:'g'})[phase] ?? phase;
  });
  return parsed;
}
function signature(parsed) {
  if (!parsed) return null;
  const sides = parsed.map(side => {
    const amounts = new Map();
    for (const term of side) amounts.set(term.formula, (amounts.get(term.formula) ?? 0) + term.coefficient);
    return [...amounts].sort(([a],[b]) => a.localeCompare(b));
  });
  const scale = sides[0][0][1];
  const [left,right] = sides.map(side => side.map(([f,n]) => (n/scale).toPrecision(12)+' '+f).join('+'));
  return left === right ? null : left+'->'+right;
}

const index = new Map();
for (const [id,equation] of programs) {
  const parsed = parse(equation);
  const key = signature(parsed);
  if (!key) continue;
  if (!index.has(key)) index.set(key, []);
  index.get(key).push({id,parsed});
}
function match(parsed) {
  const candidates = index.get(signature(parsed));
  if (!candidates) return null;
  const aqueous = phase => ['conc','dil','aq'].includes(phase);
  const compatible = (x,y) => !x || !y || x === y || (aqueous(x) && aqueous(y) && (x === 'aq' || y === 'aq'));
  const candidate = candidates.find(c => parsed.every((side,i) => side.every(t =>
    c.parsed[i].some(p => t.formula === p.formula && compatible(t.phase,p.phase)))));
  return candidate ? {id:candidate.id,href:'/lab-3d/?mode=auto&reaction='+encodeURIComponent(candidate.id)} : null;
}
export function resolveCatalogAuto(entry) {
  return entry.reversible ? null : match([entry.reactants, entry.products]);
}
export function resolveAutoExperiment(equation, kind = 'chemical') {
  if (kind && kind !== 'chemical') return null;
  return match(parse(equation));
}
